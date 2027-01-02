import type {
  ApplicationDocument,
  ApplicationType,
  ClaimApplication,
  MessageResponse,
  ScholarshipApplication,
} from '@/api/types';
import type { PickedDocument, SubmissionFormData } from '@/lib/files';
import { formPdfUrl } from '@/lib/format';
import { supabase } from '@/lib/supabase';

function sanitizeStorageFilename(name: string): string {
  return (
    name
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/_{2,}/g, '_')
      .slice(0, 96) || `doc_${Date.now()}.pdf`
  );
}

async function uploadToPrivateBucket(
  bucket: 'scholarship_documents' | 'claim_documents',
  _userId: string,
  applicationId: number,
  file: PickedDocument,
): Promise<{ storagePath: string; fileSize: number }> {
  const contentType = file.mimeType || 'application/pdf';
  const fileRes = await fetch(file.uri);
  const arrayBuffer = await fileRes.arrayBuffer();
  const fileSize = file.size ?? arrayBuffer.byteLength;

  const { data: presign, error: presignErr } = await supabase.functions.invoke<{
    uploadUrl: string;
    objectKey: string;
    error?: string;
  }>('r2-presign-upload', {
    body: {
      folder: bucket,
      applicationId,
      fileName: sanitizeStorageFilename(file.name),
      contentType,
    },
  });

  if (presignErr || !presign?.uploadUrl || !presign?.objectKey) {
    throw new Error(
      presign?.error ||
        presignErr?.message ||
        `Failed to authorize upload for ${file.name}.`,
    );
  }

  const putRes = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: arrayBuffer,
  });

  if (!putRes.ok) {
    throw new Error(
      `Failed to upload ${file.name} to secure R2 vault (HTTP ${putRes.status}).`,
    );
  }

  return { storagePath: presign.objectKey, fileSize };
}

/**
 * Generates a 120-second expiring signed URL for a private scholarship or claim
 * document stored in Cloudflare R2 (`kstu-src-scholarships` / `kstu-src-claims`).
 */
export async function getPrivateDocumentSignedUrl(
  bucket: 'scholarship_documents' | 'claim_documents',
  storagePath: string,
): Promise<string> {
  const { data, error } = await supabase.functions.invoke<{
    signedUrl?: string;
    error?: string;
  }>('r2-presign-download', {
    body: { bucket, storagePath, expiresIn: 120 },
  });

  if (!error && data?.signedUrl) {
    return data.signedUrl;
  }

  // Fallback for any legacy documents stored in Supabase Storage prior to R2 migration
  const { data: legacy, error: legacyErr } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, 120);

  if (legacyErr || !legacy?.signedUrl) {
    throw new Error(
      data?.error ||
        error?.message ||
        legacyErr?.message ||
        'Could not generate document preview link.',
    );
  }
  return legacy.signedUrl;
}

/**
 * Generates (or re-stamps) the official filled application PDF for a submitted
 * Scholarship or Insurance Claim and returns a 300-second expiring R2 download URL.
 */
export async function generateFilledApplicationPdf(
  kind: 'scholarship' | 'claim',
  applicationId: number,
): Promise<{
  signedUrl: string;
  fileName: string;
  storagePath: string;
}> {
  const { data, error } = await supabase.functions.invoke<{
    success?: boolean;
    signedUrl?: string;
    fileName?: string;
    storagePath?: string;
    error?: string;
  }>('generate-application-pdf', {
    body: { kind, applicationId },
  });

  if (error || !data?.signedUrl) {
    throw new Error(
      data?.error ||
        error?.message ||
        'Could not generate filled application PDF.',
    );
  }

  return {
    signedUrl: data.signedUrl,
    fileName: data.fileName || `kstu_src_${kind}_${applicationId}.pdf`,
    storagePath: data.storagePath || '',
  };
}

async function cleanupPendingSubmission(
  kind: 'scholarship' | 'claim',
  applicationId: number,
): Promise<void> {
  const { data, error } = await supabase.functions.invoke<{ error?: string }>(
    'cleanup-pending-submission',
    { body: { kind, applicationId } },
  );
  if (error || data?.error) {
    throw new Error(data?.error || error?.message || 'Submission cleanup failed.');
  }
}

export async function fetchScholarshipTypes(): Promise<ApplicationType[]> {
  const { data, error } = await supabase
    .from('scholarship_types')
    .select('*')
    .eq('status', 1)
    .order('id', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Could not load scholarship programmes.');
  }

  return ((data ?? []) as Omit<ApplicationType, 'pdf_file_url'>[]).map(
    (row) => ({
      ...row,
      required_document_types: row.required_document_types ?? [],
      optional_document_types: row.optional_document_types ?? [],
      pdf_file_url: formPdfUrl(row.pdf_file),
    }),
  );
}

export async function fetchScholarshipApplications(): Promise<
  ScholarshipApplication[]
> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from('scholarship_applications')
    .select('*, scholarship_types(name), application_documents(*)')
    .eq('student_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(
      error.message || 'Could not load your scholarship applications.',
    );
  }

  return (data ?? []).map((row: Record<string, unknown>) => {
    const joinedType = row.scholarship_types as { name?: string } | null;
    const docs = (row.application_documents ?? []) as ApplicationDocument[];
    return {
      ...(row as unknown as ScholarshipApplication),
      scholarship_name:
        (row.scholarship_name as string | null) ?? joinedType?.name ?? null,
      department_name:
        (row.department_name as string | null) ??
        (row.student_department as string | null) ??
        null,
      program_name:
        (row.program_name as string | null) ??
        (row.student_programme as string | null) ??
        null,
      documents: docs,
    };
  });
}

export async function submitScholarshipApplication(
  formData: SubmissionFormData,
): Promise<MessageResponse> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to submit a scholarship application.');
  }

  const meta = formData._submissionMeta;
  if (!meta) {
    throw new Error('Invalid application payload.');
  }

  const f = meta.fields;
  const { data: insertedApp, error: insertError } = await supabase
    .from('scholarship_applications')
    .insert({
      student_id: user.id,
      scholarship_type_id: Number(f.scholarship_type_id),
      student_full_name: String(f.student_full_name ?? ''),
      student_number: String(f.student_number ?? ''),
      contact_number: String(f.contact_number ?? ''),
      parent_guardian_name: String(f.parent_guardian_name ?? ''),
      occupation: String(f.occupation ?? ''),
      needy_reason: String(f.needy_reason ?? ''),
      is_parent_alive: Boolean(f.is_parent_alive),
      number_of_siblings: Number(f.number_of_siblings ?? 0),
      benefited_previously: Boolean(f.benefited_previously),
      student_department: String(f.student_department ?? ''),
      student_programme: String(f.student_programme ?? ''),
    })
    .select('id')
    .single();

  if (insertError || !insertedApp) {
    throw new Error(
      insertError?.message || 'Failed to save scholarship application.',
    );
  }

  const appId = Number(insertedApp.id);

  try {
    for (const doc of meta.documents) {
      const { storagePath, fileSize } = await uploadToPrivateBucket(
        'scholarship_documents', user.id, appId, doc.file,
      );
      const { error: docError } = await supabase
        .from('application_documents')
        .insert({
          application_id: appId,
          document_type: doc.documentType,
          storage_path: storagePath,
          original_filename: doc.file.name,
          file_size: fileSize,
          mime_type: doc.file.mimeType || 'application/pdf',
        });
      if (docError) throw new Error(docError.message || 'Failed to register uploaded supporting document.');
    }
  } catch (error) {
    try {
      await cleanupPendingSubmission('scholarship', appId);
    } catch (cleanupError) {
      const detail = cleanupError instanceof Error ? cleanupError.message : 'Cleanup failed.';
      throw new Error(`${error instanceof Error ? error.message : 'Submission failed.'} ${detail}`);
    }
    throw error;
  }

  let generatedPdfUrl: string | null = null;
  let generatedPdfFileName: string | null = null;
  try {
    const pdfRes = await generateFilledApplicationPdf('scholarship', appId);
    generatedPdfUrl = pdfRes.signedUrl;
    generatedPdfFileName = pdfRes.fileName;
  } catch {
    // Non-blocking: student can also generate/download from the Application Status tab
  }

  return {
    message: 'Scholarship application submitted. Your filled PDF form is ready to download.',
    applicationId: appId,
    generatedPdfUrl,
    generatedPdfFileName,
  };
}

export async function fetchClaimTypes(): Promise<ApplicationType[]> {
  const { data, error } = await supabase
    .from('claim_types')
    .select('*')
    .eq('status', 1)
    .order('id', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Could not load insurance claim types.');
  }

  return ((data ?? []) as Omit<ApplicationType, 'pdf_file_url'>[]).map(
    (row) => ({
      ...row,
      required_document_types: row.required_document_types ?? [],
      optional_document_types: row.optional_document_types ?? [],
      pdf_file_url: formPdfUrl(row.pdf_file),
    }),
  );
}

export async function fetchClaimApplications(): Promise<ClaimApplication[]> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) return [];

  const { data, error } = await supabase
    .from('claims')
    .select('*, claim_types(name), claim_documents(*)')
    .eq('student_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Could not load your insurance claims.');
  }

  return (data ?? []).map((row: Record<string, unknown>) => {
    const joinedType = row.claim_types as { name?: string } | null;
    const docs = (row.claim_documents ?? []) as ApplicationDocument[];
    return {
      ...(row as unknown as ClaimApplication),
      claim_name: (row.claim_name as string | null) ?? joinedType?.name ?? null,
      department_name:
        (row.department_name as string | null) ??
        (row.student_department as string | null) ??
        null,
      program_name:
        (row.program_name as string | null) ??
        (row.student_programme as string | null) ??
        null,
      documents: docs,
    };
  });
}

export async function submitClaimApplication(
  formData: SubmissionFormData,
): Promise<MessageResponse> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to submit an insurance claim.');
  }

  const meta = formData._submissionMeta;
  if (!meta) {
    throw new Error('Invalid claim payload.');
  }

  const f = meta.fields;
  const dob = String(f.date_of_birth ?? '').trim() || null;
  const dod = String(f.date_of_death ?? '').trim() || null;
  const burialDate = String(f.burial_date ?? '').trim() || null;

  const { data: insertedClaim, error: insertError } = await supabase
    .from('claims')
    .insert({
      student_id: user.id,
      claim_type_id: Number(f.claim_type_id),
      student_full_name: String(f.student_full_name ?? ''),
      student_number: String(f.student_number ?? ''),
      contact_number: String(f.contact_number ?? ''),
      level: String(f.level ?? ''),
      date_of_birth: dob,
      name_of_deceased: String(f.name_of_deceased ?? ''),
      relation_to_deceased: String(f.relation_to_deceased ?? ''),
      date_of_death: dod,
      place_of_death: String(f.place_of_death ?? ''),
      hospital_name: String(f.hospital_name ?? ''),
      doctor_name: String(f.doctor_name ?? ''),
      mortuary_name: String(f.mortuary_name ?? ''),
      religious_body_name: String(f.religious_body_name ?? ''),
      has_body_been_buried: Boolean(f.has_body_been_buried),
      burial_location: String(f.burial_location ?? ''),
      burial_date: burialDate,
      student_department: String(f.student_department ?? ''),
      student_programme: String(f.student_programme ?? ''),
    })
    .select('id')
    .single();

  if (insertError || !insertedClaim) {
    throw new Error(insertError?.message || 'Failed to save insurance claim.');
  }

  const claimId = Number(insertedClaim.id);

  try {
    for (const doc of meta.documents) {
      const { storagePath, fileSize } = await uploadToPrivateBucket(
        'claim_documents', user.id, claimId, doc.file,
      );
      const { error: docError } = await supabase.from('claim_documents').insert({
        claim_id: claimId,
        document_type: doc.documentType,
        storage_path: storagePath,
        original_filename: doc.file.name,
        file_size: fileSize,
        mime_type: doc.file.mimeType || 'application/pdf',
      });
      if (docError) throw new Error(docError.message || 'Failed to register uploaded claim document.');
    }
  } catch (error) {
    try {
      await cleanupPendingSubmission('claim', claimId);
    } catch (cleanupError) {
      const detail = cleanupError instanceof Error ? cleanupError.message : 'Cleanup failed.';
      throw new Error(`${error instanceof Error ? error.message : 'Submission failed.'} ${detail}`);
    }
    throw error;
  }

  let generatedPdfUrl: string | null = null;
  let generatedPdfFileName: string | null = null;
  try {
    const pdfRes = await generateFilledApplicationPdf('claim', claimId);
    generatedPdfUrl = pdfRes.signedUrl;
    generatedPdfFileName = pdfRes.fileName;
  } catch {
    // Non-blocking: student can also generate/download from the Application Status tab
  }

  return {
    message: 'Insurance claim submitted. Your filled PDF form is ready to download.',
    applicationId: claimId,
    generatedPdfUrl,
    generatedPdfFileName,
  };
}
