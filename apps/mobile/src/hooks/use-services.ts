import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as servicesApi from '@/api/services';

export const serviceKeys = {
  scholarshipTypes: ['scholarships', 'types'] as const,
  scholarshipApps: ['scholarships', 'applications'] as const,
  claimTypes: ['claims', 'types'] as const,
  claimApps: ['claims', 'applications'] as const,
};

export function useScholarshipTypes() {
  return useQuery({
    queryKey: serviceKeys.scholarshipTypes,
    queryFn: servicesApi.fetchScholarshipTypes,
  });
}

export function useScholarshipApplications() {
  return useQuery({
    queryKey: serviceKeys.scholarshipApps,
    queryFn: servicesApi.fetchScholarshipApplications,
  });
}

export function useSubmitScholarship() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) =>
      servicesApi.submitScholarshipApplication(formData),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: serviceKeys.scholarshipApps }),
  });
}

export function useClaimTypes() {
  return useQuery({
    queryKey: serviceKeys.claimTypes,
    queryFn: servicesApi.fetchClaimTypes,
  });
}

export function useClaimApplications() {
  return useQuery({
    queryKey: serviceKeys.claimApps,
    queryFn: servicesApi.fetchClaimApplications,
  });
}

export function useSubmitClaim() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) =>
      servicesApi.submitClaimApplication(formData),
    onSuccess: () => qc.invalidateQueries({ queryKey: serviceKeys.claimApps }),
  });
}
