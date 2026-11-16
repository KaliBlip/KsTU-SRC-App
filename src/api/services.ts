import { apiRequest } from '@/api/client';
import type {
  ApplicationsEnvelope,
  ApplicationType,
  ApplicationTypesEnvelope,
  ClaimApplication,
  MessageResponse,
  ScholarshipApplication,
} from '@/api/types';

export async function fetchScholarshipTypes(): Promise<ApplicationType[]> {
  const res = await apiRequest<ApplicationTypesEnvelope>('/scholarships/types');
  return res.data?.data ?? [];
}

export async function fetchScholarshipApplications(): Promise<
  ScholarshipApplication[]
> {
  const res = await apiRequest<ApplicationsEnvelope<ScholarshipApplication>>(
    '/scholarships/applications',
  );
  return res.data?.data ?? [];
}

export function submitScholarshipApplication(formData: FormData) {
  return apiRequest<MessageResponse>('/scholarships/apply', {
    method: 'POST',
    body: formData,
    timeoutMs: 60_000,
  });
}

export async function fetchClaimTypes(): Promise<ApplicationType[]> {
  const res = await apiRequest<ApplicationTypesEnvelope>('/claims/types');
  return res.data?.data ?? [];
}

export async function fetchClaimApplications(): Promise<ClaimApplication[]> {
  const res = await apiRequest<ApplicationsEnvelope<ClaimApplication>>(
    '/claims/applications',
  );
  return res.data?.data ?? [];
}

export function submitClaimApplication(formData: FormData) {
  return apiRequest<MessageResponse>('/claims/apply', {
    method: 'POST',
    body: formData,
    timeoutMs: 60_000,
  });
}
