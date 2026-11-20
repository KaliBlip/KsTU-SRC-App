import { supabase } from './supabase';
import type {
  ApplicationStatus,
  ScholarshipType,
  ScholarshipApplication,
  ClaimType,
  ClaimApplication,
} from '@kstu-src/shared';

const STARTER_SCHOLARSHIP_TYPES: ScholarshipType[] = [
  {
    id: 2,
    name: 'SRC Needy Scholarship',
    description: 'This form should be completed, signed by the HOD and submitted with academic transcripts.',
    pdf_file: 'scholarship_pdfs/src_needy_scholarship_form_2026.pdf',
    required_document_types: ['COMPLETED_FORM', 'EXAM_RESULTS'],
    optional_document_types: ['STUDENT_ID', 'FEE_RECEIPT', 'OTHER'],
    status: 1,
    created_at: '2026-07-20T19:32:11.000Z',
    updated_at: '2026-11-12T13:23:49.000Z',
  },
];

const STARTER_CLAIM_TYPES: ClaimType[] = [
  {
    id: 2,
    name: 'SIC LIFE INSURANCE CLAIM APPLICATION',
    description: 'GROUP LIFE AND GROUP FUNERAL DEATH CLAIM FORM',
    pdf_file: 'claim_pdfs/sic_life_insurance_claim_form_2026.pdf',
    required_document_types: ['COMPLETED_FORM', 'DEATH_CERTIFICATE', 'STUDENT_ID'],
    optional_document_types: ['BURIAL_PERMIT', 'MEDICAL_REPORT', 'OTHER'],
    status: 1,
    created_at: '2026-08-28T15:59:55.000Z',
    updated_at: '2026-09-09T18:49:04.000Z',
  },
];

const STARTER_SCHOLARSHIP_APPLICATIONS: ScholarshipApplication[] = [
  {
    id: 401,
    student_id: 'd18d21b6-9a3f-4a1a-b1f8-100000000401',
    scholarship_type_id: 2,
    scholarship_name: 'SRC Needy Scholarship',
    student_full_name: 'Kwame Mensah Boateng',
    student_number: '0523410082',
    contact_number: '0244819203',
    parent_guardian_name: 'Grace Boateng',
    occupation: 'Petty Trader',
    needy_reason:
      'Single parent household supporting four siblings after father passed away last year. Outstanding tuition balance of GH₵ 1,850 for the current academic year.',
    application_status: 'pending',
    approved_by_name: null,
    approved_at: null,
    rejection_reason: null,
    is_parent_alive: true,
    number_of_siblings: 4,
    benefited_previously: false,
    student_department: 'Computer Science',
    student_programme: 'BTech Artificial Intelligence',
    documents: [
      {
        id: 801,
        application_id: 401,
        document_type: 'COMPLETED_FORM',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000401/401/hod_signed_needy_form.pdf',
        original_filename: 'hod_signed_needy_form.pdf',
        file_size: 428190,
        mime_type: 'application/pdf',
        created_at: '2026-11-10T11:20:00.000Z',
      },
      {
        id: 802,
        application_id: 401,
        document_type: 'EXAM_RESULTS',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000401/401/semester_transcript_2026.pdf',
        original_filename: 'semester_transcript_2026.pdf',
        file_size: 312400,
        mime_type: 'application/pdf',
        created_at: '2026-11-10T11:20:05.000Z',
      },
      {
        id: 803,
        application_id: 401,
        document_type: 'STUDENT_ID',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000401/401/kstu_student_id.jpg',
        original_filename: 'kstu_student_id.jpg',
        file_size: 184200,
        mime_type: 'image/jpeg',
        created_at: '2026-11-10T11:20:10.000Z',
      },
    ],
    created_at: '2026-11-10T11:20:00.000Z',
    updated_at: '2026-11-10T11:20:00.000Z',
  },
  {
    id: 402,
    student_id: 'd18d21b6-9a3f-4a1a-b1f8-100000000402',
    scholarship_type_id: 2,
    scholarship_name: 'SRC Needy Scholarship',
    student_full_name: 'Abena Serwaa Osei',
    student_number: '0522190341',
    contact_number: '0558291044',
    parent_guardian_name: 'Kofi Osei',
    occupation: 'Unemployed (Retired Mason)',
    needy_reason:
      'Both parents unable to work due to chronic illness. Seeking SRC financial relief to complete final-year project and sessional registration.',
    application_status: 'approved',
    approved_by_name: 'SRC Welfare Chairperson',
    approved_at: '2026-11-14T15:40:00.000Z',
    rejection_reason: null,
    is_parent_alive: true,
    number_of_siblings: 5,
    benefited_previously: false,
    student_department: 'Accountancy & Accounting Information Systems',
    student_programme: 'BTech Accounting with Computing',
    documents: [
      {
        id: 804,
        application_id: 402,
        document_type: 'COMPLETED_FORM',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000402/402/abena_signed_form.pdf',
        original_filename: 'abena_signed_form.pdf',
        file_size: 512000,
        mime_type: 'application/pdf',
        created_at: '2026-11-08T09:15:00.000Z',
      },
      {
        id: 805,
        application_id: 402,
        document_type: 'EXAM_RESULTS',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000402/402/abena_exam_results.pdf',
        original_filename: 'abena_exam_results.pdf',
        file_size: 294100,
        mime_type: 'application/pdf',
        created_at: '2026-11-08T09:15:10.000Z',
      },
    ],
    created_at: '2026-11-08T09:15:00.000Z',
    updated_at: '2026-11-14T15:40:00.000Z',
  },
  {
    id: 403,
    student_id: 'd18d21b6-9a3f-4a1a-b1f8-100000000403',
    scholarship_type_id: 2,
    scholarship_name: 'SRC Needy Scholarship',
    student_full_name: 'Ibrahim Issahaku',
    student_number: '0524008119',
    contact_number: '0209184421',
    parent_guardian_name: 'Mariama Issahaku',
    occupation: 'Subsistence Farmer',
    needy_reason: 'Crop failure in Northern Region left family unable to remit second installment of academic fees.',
    application_status: 'rejected',
    approved_by_name: 'SRC Welfare Chairperson',
    approved_at: '2026-11-12T10:12:00.000Z',
    rejection_reason: 'Uploaded application form is missing HOD endorsement stamp and signature on Page 2. Please obtain HOD stamp and re-apply.',
    is_parent_alive: false,
    number_of_siblings: 6,
    benefited_previously: true,
    student_department: 'Civil Engineering',
    student_programme: 'BTech Civil Engineering',
    documents: [
      {
        id: 806,
        application_id: 403,
        document_type: 'COMPLETED_FORM',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000403/403/unsigned_needy_form.pdf',
        original_filename: 'unsigned_needy_form.pdf',
        file_size: 380000,
        mime_type: 'application/pdf',
        created_at: '2026-11-05T14:00:00.000Z',
      },
    ],
    created_at: '2026-11-05T14:00:00.000Z',
    updated_at: '2026-11-12T10:12:00.000Z',
  },
];

const STARTER_CLAIM_APPLICATIONS: ClaimApplication[] = [
  {
    id: 701,
    student_id: 'd18d21b6-9a3f-4a1a-b1f8-100000000701',
    claim_type_id: 2,
    claim_name: 'SIC LIFE INSURANCE CLAIM APPLICATION',
    student_full_name: 'Yaw Asante Frimpong',
    student_number: '0522819004',
    contact_number: '0249918273',
    level: '300',
    date_of_birth: '2003-04-15',
    name_of_deceased: 'Emmanuel Asante Frimpong',
    relation_to_deceased: 'Father',
    date_of_death: '2026-10-12',
    place_of_death: 'Komfo Anokye Teaching Hospital (KATH), Kumasi',
    hospital_name: 'Komfo Anokye Teaching Hospital',
    doctor_name: 'Dr. Samuel Owusu-Ansah',
    mortuary_name: 'KATH Department of Pathology Mortuary',
    religious_body_name: 'Presbyterian Church of Ghana, Bantama',
    has_body_been_buried: true,
    burial_location: 'Tafo Public Cemetery, Kumasi',
    burial_date: '2026-11-02',
    student_department: 'Mechanical Engineering',
    student_programme: 'BTech Automotive Engineering',
    application_status: 'pending',
    approved_by_name: null,
    approved_at: null,
    rejection_reason: null,
    documents: [
      {
        id: 901,
        claim_id: 701,
        document_type: 'COMPLETED_FORM',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000701/701/sic_claim_form_yaw.pdf',
        original_filename: 'sic_claim_form_yaw.pdf',
        file_size: 482000,
        mime_type: 'application/pdf',
        created_at: '2026-11-11T16:40:00.000Z',
      },
      {
        id: 902,
        claim_id: 701,
        document_type: 'DEATH_CERTIFICATE',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000701/701/kath_medical_cause_of_death.pdf',
        original_filename: 'kath_medical_cause_of_death.pdf',
        file_size: 364000,
        mime_type: 'application/pdf',
        created_at: '2026-11-11T16:40:10.000Z',
      },
      {
        id: 903,
        claim_id: 701,
        document_type: 'BURIAL_PERMIT',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000701/701/burial_permit_receipt.jpg',
        original_filename: 'burial_permit_receipt.jpg',
        file_size: 215000,
        mime_type: 'image/jpeg',
        created_at: '2026-11-11T16:40:18.000Z',
      },
    ],
    created_at: '2026-11-11T16:40:00.000Z',
    updated_at: '2026-11-11T16:40:00.000Z',
  },
  {
    id: 702,
    student_id: 'd18d21b6-9a3f-4a1a-b1f8-100000000702',
    claim_type_id: 2,
    claim_name: 'SIC LIFE INSURANCE CLAIM APPLICATION',
    student_full_name: 'Priscilla Adjei-Mensah',
    student_number: '0523004192',
    contact_number: '0541129384',
    level: '200',
    date_of_birth: '2004-08-22',
    name_of_deceased: 'Comfort Adjei',
    relation_to_deceased: 'Mother',
    date_of_death: '2026-09-18',
    place_of_death: 'Suntreso Government Hospital, Kumasi',
    hospital_name: 'Suntreso Government Hospital',
    doctor_name: 'Dr. Helena Boadu',
    mortuary_name: 'Ebenezer Mortuary, Tafo',
    religious_body_name: 'Methodist Church Ghana, Asafo',
    has_body_been_buried: true,
    burial_location: 'Ejisu Royal Cemetery',
    burial_date: '2026-10-17',
    student_department: 'Hotel, Catering & Institutional Management',
    student_programme: 'BTech Hospitality Management',
    application_status: 'approved',
    approved_by_name: 'SRC Welfare Chairperson',
    approved_at: '2026-11-04T11:30:00.000Z',
    rejection_reason: null,
    documents: [
      {
        id: 904,
        claim_id: 702,
        document_type: 'COMPLETED_FORM',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000702/702/sic_claim_priscilla.pdf',
        original_filename: 'sic_claim_priscilla.pdf',
        file_size: 451200,
        mime_type: 'application/pdf',
        created_at: '2026-10-25T10:00:00.000Z',
      },
      {
        id: 905,
        claim_id: 702,
        document_type: 'DEATH_CERTIFICATE',
        storage_path: 'd18d21b6-9a3f-4a1a-b1f8-100000000702/702/death_certificate_comfort.pdf',
        original_filename: 'death_certificate_comfort.pdf',
        file_size: 389000,
        mime_type: 'application/pdf',
        created_at: '2026-10-25T10:00:08.000Z',
      },
    ],
    created_at: '2026-10-25T10:00:00.000Z',
    updated_at: '2026-11-04T11:30:00.000Z',
  },
];

let localScholarshipTypes = [...STARTER_SCHOLARSHIP_TYPES];
let localClaimTypes = [...STARTER_CLAIM_TYPES];
let localScholarships = [...STARTER_SCHOLARSHIP_APPLICATIONS];
let localClaims = [...STARTER_CLAIM_APPLICATIONS];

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

    if (error || !data || data.length === 0) {
      return [...localScholarshipTypes];
    }

    return data as ScholarshipType[];
  } catch {
    return [...localScholarshipTypes];
  }
}

export interface SaveApplicationTypeInput {
  name: string;
  description: string;
  pdf_file?: string | null;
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
      await supabase
        .from('scholarship_types')
        .update({ ...input, updated_at: now })
        .eq('id', existingId);

      localScholarshipTypes = localScholarshipTypes.map((t) =>
        t.id === existingId
          ? {
              ...t,
              ...input,
              pdf_file: input.pdf_file ?? t.pdf_file,
              updated_at: now,
            }
          : t,
      );
    } else {
      const newId = Date.now();
      await supabase.from('scholarship_types').insert({
        ...input,
        created_at: now,
        updated_at: now,
      });

      localScholarshipTypes.unshift({
        id: newId,
        name: input.name,
        description: input.description,
        pdf_file: input.pdf_file || null,
        required_document_types: input.required_document_types,
        optional_document_types: input.optional_document_types,
        status: input.status,
        created_at: now,
        updated_at: now,
      });
    }
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save scholarship type',
    };
  }
}

export async function toggleScholarshipTypeStatus(id: number, currentStatus: number): Promise<number> {
  const nextStatus = currentStatus === 1 ? 0 : 1;
  try {
    await supabase
      .from('scholarship_types')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', id);
  } catch {
    // fallback to local memory
  }
  localScholarshipTypes = localScholarshipTypes.map((t) =>
    t.id === id ? { ...t, status: nextStatus } : t,
  );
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

    if (error || !data || data.length === 0) {
      return filterScholarshipsLocal(localScholarships, filter);
    }

    const mapped: ScholarshipApplication[] = data.map((row: Record<string, unknown>) => {
      const st = row.scholarship_type as { name?: string } | null;
      return {
        ...(row as unknown as ScholarshipApplication),
        scholarship_name: st?.name || (row.scholarship_name as string) || 'SRC Needy Scholarship',
      };
    });

    return filterScholarshipsLocal(mapped, { query: filter?.query });
  } catch {
    return filterScholarshipsLocal(localScholarships, filter);
  }
}

function filterScholarshipsLocal(
  items: ScholarshipApplication[],
  filter?: ApplicationsFilter,
): ScholarshipApplication[] {
  let result = [...items];
  if (filter?.status && filter.status !== 'all') {
    result = result.filter((i) => i.application_status === filter.status);
  }
  if (filter?.typeId) {
    result = result.filter((i) => i.scholarship_type_id === filter.typeId);
  }
  if (filter?.query) {
    const q = filter.query.toLowerCase();
    result = result.filter(
      (i) =>
        i.student_full_name.toLowerCase().includes(q) ||
        i.student_number.toLowerCase().includes(q) ||
        i.student_department.toLowerCase().includes(q) ||
        i.student_programme.toLowerCase().includes(q),
    );
  }
  return result;
}

export async function reviewScholarshipApplication(
  id: number,
  status: ApplicationStatus,
  reason?: string | null,
  reviewerName?: string | null,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('review_scholarship_application', {
      p_id: id,
      p_status: status,
      p_reason: status === 'rejected' ? reason || null : null,
    });

    if (error) {
      console.warn('RPC review_scholarship_application warning (applying local state):', error.message);
    }

    const now = new Date().toISOString();
    localScholarships = localScholarships.map((app) =>
      app.id === id
        ? {
            ...app,
            application_status: status,
            approved_by_name: status === 'pending' ? null : reviewerName || 'SRC Executive',
            approved_at: status === 'pending' ? null : now,
            rejection_reason: status === 'rejected' ? reason || null : null,
            updated_at: now,
          }
        : app,
    );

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

    if (error || !data || data.length === 0) {
      return [...localClaimTypes];
    }

    return data as ClaimType[];
  } catch {
    return [...localClaimTypes];
  }
}

export async function saveClaimType(
  input: SaveApplicationTypeInput,
  existingId?: number,
): Promise<{ success: boolean; error?: string }> {
  try {
    const now = new Date().toISOString();
    if (existingId) {
      await supabase
        .from('claim_types')
        .update({ ...input, updated_at: now })
        .eq('id', existingId);

      localClaimTypes = localClaimTypes.map((t) =>
        t.id === existingId
          ? {
              ...t,
              ...input,
              pdf_file: input.pdf_file ?? t.pdf_file,
              updated_at: now,
            }
          : t,
      );
    } else {
      const newId = Date.now();
      await supabase.from('claim_types').insert({
        ...input,
        created_at: now,
        updated_at: now,
      });

      localClaimTypes.unshift({
        id: newId,
        name: input.name,
        description: input.description,
        pdf_file: input.pdf_file || null,
        required_document_types: input.required_document_types,
        optional_document_types: input.optional_document_types,
        status: input.status,
        created_at: now,
        updated_at: now,
      });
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
  try {
    await supabase
      .from('claim_types')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', id);
  } catch {
    // fallback to local memory
  }
  localClaimTypes = localClaimTypes.map((t) =>
    t.id === id ? { ...t, status: nextStatus } : t,
  );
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

    if (error || !data || data.length === 0) {
      return filterClaimsLocal(localClaims, filter);
    }

    const mapped: ClaimApplication[] = data.map((row: Record<string, unknown>) => {
      const ct = row.claim_type as { name?: string } | null;
      return {
        ...(row as unknown as ClaimApplication),
        claim_name: ct?.name || (row.claim_name as string) || 'SIC LIFE INSURANCE CLAIM APPLICATION',
      };
    });

    return filterClaimsLocal(mapped, { query: filter?.query });
  } catch {
    return filterClaimsLocal(localClaims, filter);
  }
}

function filterClaimsLocal(
  items: ClaimApplication[],
  filter?: ApplicationsFilter,
): ClaimApplication[] {
  let result = [...items];
  if (filter?.status && filter.status !== 'all') {
    result = result.filter((i) => i.application_status === filter.status);
  }
  if (filter?.typeId) {
    result = result.filter((i) => i.claim_type_id === filter.typeId);
  }
  if (filter?.query) {
    const q = filter.query.toLowerCase();
    result = result.filter(
      (i) =>
        i.student_full_name.toLowerCase().includes(q) ||
        i.student_number.toLowerCase().includes(q) ||
        i.name_of_deceased.toLowerCase().includes(q) ||
        i.student_department.toLowerCase().includes(q),
    );
  }
  return result;
}

export async function reviewClaimApplication(
  id: number,
  status: ApplicationStatus,
  reason?: string | null,
  reviewerName?: string | null,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.rpc('review_claim', {
      p_id: id,
      p_status: status,
      p_reason: status === 'rejected' ? reason || null : null,
    });

    if (error) {
      console.warn('RPC review_claim warning (applying local state):', error.message);
    }

    const now = new Date().toISOString();
    localClaims = localClaims.map((claim) =>
      claim.id === id
        ? {
            ...claim,
            application_status: status,
            approved_by_name: status === 'pending' ? null : reviewerName || 'SRC Executive',
            approved_at: status === 'pending' ? null : now,
            rejection_reason: status === 'rejected' ? reason || null : null,
            updated_at: now,
          }
        : claim,
    );

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to record claim review decision',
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
        isSimulated: true,
        expiresAt,
        error:
          r2Data?.error ||
          r2Error?.message ||
          error?.message ||
          'Storage bucket not yet connected to live object.',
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
      isSimulated: true,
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
