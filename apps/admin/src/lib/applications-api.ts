import { supabase } from './supabase';
import type {
  ScholarshipType,
  ScholarshipApplication,
  ClaimType,
  ClaimApplication,
  ApplicationStatus,
  PdfTemplateSchema,
} from '@kstu-src/shared';

export interface ApplicationsFilter {
  status?: ApplicationStatus | 'all';
  typeId?: number;
  query?: string;
}

// =========================================================
// 1. SCHOLARSHIP TYPES CRUD
// =========================================================
export async function getScholarshipTypes(): Promise<ScholarshipType[]> {
  try {
    const { data, error } = await supabase
      .from('scholarship_types')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.error('Failed to load scholarship types:', error.message);
      return [];
    }

    return data as ScholarshipType[];
  } catch (err) {
    console.error('Failed to load scholarship types:', err);
    return [];
  }
}

export interface SaveApplicationTypeInput {
  name: string;
  description: string;
  pdf_file?: string | null;
  pdf_template_schema?: PdfTemplateSchema | null;
  required_document_types: string[];
  optional_document_types: string[];
  status: number;
}

export async function saveScholarshipType(
  input: SaveApplicationTypeInput,
  existingId?: number,
): Promise<{ success: boolean; error?: string }> {
  try {
    const now = new Date().toISOString();
    if (existingId) {
      const { error } = await supabase
        .from('scholarship_types')
        .update({ ...input, updated_at: now })
        .eq('id', existingId);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from('scholarship_types').insert({
        ...input,
        created_at: now,
        updated_at: now,
      });
      if (error) return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save scholarship type',
    };
  }
}

export async function toggleScholarshipTypeStatus(
  id: number,
  currentStatus: number,
): Promise<number> {
  const nextStatus = currentStatus === 1 ? 0 : 1;
  const { error } = await supabase
    .from('scholarship_types')
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    console.error('Failed to update scholarship type status:', error.message);
    return currentStatus;
  }
  return nextStatus;
}

// =========================================================
// 2. SCHOLARSHIP APPLICATIONS QUEUE & REVIEW RPC
// =========================================================
export async function getScholarshipApplications(
  filter?: ApplicationsFilter,
): Promise<ScholarshipApplication[]> {
  try {
    let query = supabase
      .from('scholarship_applications')
      .select('*, scholarship_type:scholarship_types(name), documents:application_documents(*)')
      .order('created_at', { ascending: false });

    if (filter?.status && filter.status !== 'all') {
      query = query.eq('application_status', filter.status);
    }
    if (filter?.typeId) {
      query = query.eq('scholarship_type_id', filter.typeId);
    }

    const { data, error } = await query;

    if (error || !data) {
      if (error) console.error('Failed to load scholarship applications:', error.message);
      return [];
    }

    let mapped: ScholarshipApplication[] = data.map((row: Record<string, unknown>) => {
      const st = row.scholarship_type as { name?: string } | null;
      return {
        ...(row as unknown as ScholarshipApplication),
        scholarship_name: st?.name || (row.scholarship_name as string) || 'SRC Scholarship',
      };
    });

    if (filter?.query) {
      const q = filter.query.toLowerCase();
      mapped = mapped.filter(
        (i) =>
          i.student_full_name.toLowerCase().includes(q) ||
          i.student_number.toLowerCase().includes(q) ||
          i.student_department.toLowerCase().includes(q) ||
          i.student_programme.toLowerCase().includes(q),
      );
    }

    return mapped;
  } catch (err) {
    console.error('Failed to load scholarship applications:', err);
    return [];
  }
}

export async function reviewScholarshipApplication(
  id: number,
  status: ApplicationStatus,
  reason?: string | null,
  _reviewerName?: string | null,
): Promise<{ success: boolean; error?: string }> {
  void _reviewerName;
  try {
    const { error } = await supabase.rpc('review_scholarship_application', {
      p_id: id,
      p_status: status,
      p_reason: status === 'rejected' ? reason || null : null,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Re-stamp the official application PDF in R2 with the updated review status & reviewer name
    void supabase.functions.invoke('generate-application-pdf', {
      body: { kind: 'scholarship', applicationId: id },
    });

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to record scholarship review decision',
    };
  }
}

// =========================================================
// 3. CLAIM TYPES CRUD
// =========================================================
export async function getClaimTypes(): Promise<ClaimType[]> {
  try {
    const { data, error } = await supabase
      .from('claim_types')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.error('Failed to load claim types:', error.message);
      return [];
    }

    return data as ClaimType[];
  } catch (err) {
    console.error('Failed to load claim types:', err);
    return [];
  }
}

export async function saveClaimType(
  input: SaveApplicationTypeInput,
  existingId?: number,
): Promise<{ success: boolean; error?: string }> {
  try {
    const now = new Date().toISOString();
    if (existingId) {
      const { error } = await supabase
        .from('claim_types')
        .update({ ...input, updated_at: now })
        .eq('id', existingId);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from('claim_types').insert({
        ...input,
        created_at: now,
        updated_at: now,
      });
      if (error) return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save claim type',
    };
  }
}

export async function toggleClaimTypeStatus(id: number, currentStatus: number): Promise<number> {
  const nextStatus = currentStatus === 1 ? 0 : 1;
  const { error } = await supabase
    .from('claim_types')
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    console.error('Failed to update claim type status:', error.message);
    return currentStatus;
  }
  return nextStatus;
}

// =========================================================
// 4. CLAIMS QUEUE & REVIEW RPC
// =========================================================
export async function getClaimApplications(
  filter?: ApplicationsFilter,
): Promise<ClaimApplication[]> {
  try {
    let query = supabase
      .from('claims')
      .select('*, claim_type:claim_types(name), documents:claim_documents(*)')
      .order('created_at', { ascending: false });

    if (filter?.status && filter.status !== 'all') {
      query = query.eq('application_status', filter.status);
    }
    if (filter?.typeId) {
      query = query.eq('claim_type_id', filter.typeId);
    }

    const { data, error } = await query;

    if (error || !data) {
      if (error) console.error('Failed to load claims:', error.message);
      return [];
    }

    let mapped: ClaimApplication[] = data.map((row: Record<string, unknown>) => {
      const ct = row.claim_type as { name?: string } | null;
      return {
        ...(row as unknown as ClaimApplication),
        claim_name: ct?.name || (row.claim_name as string) || 'SIC LIFE INSURANCE CLAIM APPLICATION',
      };
    });

    if (filter?.query) {
      const q = filter.query.toLowerCase();
      mapped = mapped.filter(
        (i) =>
          i.student_full_name.toLowerCase().includes(q) ||
          i.student_number.toLowerCase().includes(q) ||
          i.name_of_deceased.toLowerCase().includes(q) ||
          i.student_department.toLowerCase().includes(q),
      );
    }

    return mapped;
  } catch (err) {
    console.error('Failed to load claims:', err);
    return [];
  }
}

export async function reviewClaimApplication(
  id: number,
  status: ApplicationStatus,
  reason?: string | null,
  _reviewerName?: string | null,
): Promise<{ success: boolean; error?: string }> {
  void _reviewerName;
  try {
    const { error } = await supabase.rpc('review_claim', {
      p_id: id,
      p_status: status,
      p_reason: status === 'rejected' ? reason || null : null,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // Re-stamp the official claim PDF in R2 with the updated review status & reviewer name
    void supabase.functions.invoke('generate-application-pdf', {
      body: { kind: 'claim', applicationId: id },
    });

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to record claim review decision',
    };
  }
}

// =========================================================
// 4B. OFFICIAL FILLED APPLICATION PDF GENERATOR & DOWNLOADER
// =========================================================
export async function generateAndGetFilledApplicationPdf(
  kind: 'scholarship' | 'claim',
  applicationId: number,
): Promise<{
  signedUrl: string | null;
  fileName?: string;
  storagePath?: string;
  error?: string;
}> {
  try {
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
      return {
        signedUrl: null,
        error:
          data?.error ||
          error?.message ||
          'Could not generate filled application PDF.',
      };
    }

    return {
      signedUrl: data.signedUrl,
      fileName: data.fileName,
      storagePath: data.storagePath,
    };
  } catch (err: unknown) {
    return {
      signedUrl: null,
      error:
        err instanceof Error
          ? err.message
          : 'Could not generate filled application PDF.',
    };
  }
}

// =========================================================
// 5. PRIVATE STORAGE SIGNED URL GENERATOR (120s TTL via R2)
// =========================================================
export async function getPrivateDocumentSignedUrl(
  bucket: 'scholarship_documents' | 'claim_documents',
  storagePath: string,
): Promise<{ signedUrl: string | null; isSimulated: boolean; expiresAt: string; error?: string }> {
  const expiresAt = new Date(Date.now() + 120 * 1000).toLocaleTimeString();
  try {
    const { data: r2Data, error: r2Error } = await supabase.functions.invoke<{
      signedUrl?: string;
      error?: string;
    }>('r2-presign-download', {
      body: { bucket, storagePath, expiresIn: 120 },
    });

    if (!r2Error && r2Data?.signedUrl) {
      return {
        signedUrl: r2Data.signedUrl,
        isSimulated: false,
        expiresAt,
      };
    }

    // Fallback for any legacy documents stored in Supabase Storage prior to R2 migration
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, 120);

    if (error || !data?.signedUrl) {
      return {
        signedUrl: null,
        isSimulated: false,
        expiresAt,
        error:
          r2Data?.error ||
          r2Error?.message ||
          error?.message ||
          'Storage object not found.',
      };
    }

    return {
      signedUrl: data.signedUrl,
      isSimulated: false,
      expiresAt,
    };
  } catch (err: unknown) {
    return {
      signedUrl: null,
      isSimulated: false,
      expiresAt,
      error: err instanceof Error ? err.message : 'Unable to generate signed URL',
    };
  }
}

// =========================================================
// 6. CSV EXPORT HELPERS (UTF-8 BOM FOR EXCEL)
// =========================================================
function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename: string, headers: string[], rows: unknown[][]): void {
  if (typeof window === 'undefined') return;
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const csvContent = '\uFEFF' + csvLines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportScholarshipsToCsv(items: ScholarshipApplication[]): void {
  const headers = [
    'Application ID',
    'Scheme',
    'Student Full Name',
    'Student Number',
    'Contact Number',
    'Department',
    'Programme',
    'Parent/Guardian Name',
    'Parent Occupation',
    'Parent Alive',
    'Siblings Count',
    'Benefited Previously',
    'Reason for Need',
    'Status',
    'Reviewed By',
    'Reviewed At',
    'Rejection Reason',
    'Submitted At',
  ];

  const rows = items.map((app) => [
    app.id,
    app.scholarship_name || 'SRC Needy Scholarship',
    app.student_full_name,
    app.student_number,
    app.contact_number,
    app.student_department,
    app.student_programme,
    app.parent_guardian_name,
    app.occupation,
    app.is_parent_alive ? 'Yes' : 'No',
    app.number_of_siblings,
    app.benefited_previously ? 'Yes' : 'No',
    app.needy_reason,
    app.application_status.toUpperCase(),
    app.approved_by_name || '',
    app.approved_at ? new Date(app.approved_at).toLocaleString() : '',
    app.rejection_reason || '',
    new Date(app.created_at).toLocaleString(),
  ]);

  const dateTag = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`kstu-src-scholarships-${dateTag}.csv`, headers, rows);
}

export function exportClaimsToCsv(items: ClaimApplication[]): void {
  const headers = [
    'Claim ID',
    'Policy / Scheme',
    'Student Full Name',
    'Student Number',
    'Contact Number',
    'Level',
    'Department',
    'Programme',
    'Name of Deceased',
    'Relation to Deceased',
    'Date of Death',
    'Place of Death',
    'Hospital Name',
    'Doctor Name',
    'Mortuary Name',
    'Religious Body',
    'Body Buried',
    'Burial Location',
    'Burial Date',
    'Status',
    'Reviewed By',
    'Reviewed At',
    'Rejection Reason',
    'Submitted At',
  ];

  const rows = items.map((claim) => [
    claim.id,
    claim.claim_name || 'SIC LIFE INSURANCE CLAIM APPLICATION',
    claim.student_full_name,
    claim.student_number,
    claim.contact_number,
    claim.level,
    claim.student_department,
    claim.student_programme,
    claim.name_of_deceased,
    claim.relation_to_deceased,
    claim.date_of_death || '',
    claim.place_of_death,
    claim.hospital_name,
    claim.doctor_name,
    claim.mortuary_name,
    claim.religious_body_name,
    claim.has_body_been_buried ? 'Yes' : 'No',
    claim.burial_location,
    claim.burial_date || '',
    claim.application_status.toUpperCase(),
    claim.approved_by_name || '',
    claim.approved_at ? new Date(claim.approved_at).toLocaleString() : '',
    claim.rejection_reason || '',
    new Date(claim.created_at).toLocaleString(),
  ]);

  const dateTag = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`kstu-src-insurance-claims-${dateTag}.csv`, headers, rows);
}
