import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchCampusResources,
  incrementResourceDownloads,
  type CampusResource,
  type ResourcesQueryParams,
} from '@/api/resources';
import {
  listOfflineResources,
  removeOfflineResource,
  saveResourceOffline,
} from '@/lib/resource-cache';

export const resourcesKeys = {
  all: ['campus-resources'] as const,
  list: (params?: ResourcesQueryParams) =>
    ['campus-resources', 'list', params ?? {}] as const,
  offline: ['campus-resources', 'offline'] as const,
};

export function useCampusResources(params?: ResourcesQueryParams) {
  return useQuery({
    queryKey: resourcesKeys.list(params),
    queryFn: () => fetchCampusResources(params),
    staleTime: 60_000,
  });
}

export function useIncrementResourceDownload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => incrementResourceDownloads(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: resourcesKeys.all });
    },
  });
}

export function useOfflineResources() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: resourcesKeys.offline,
    queryFn: listOfflineResources,
    staleTime: 0,
  });

  const saveMutation = useMutation({
    mutationFn: (resource: CampusResource) => saveResourceOffline(resource),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: resourcesKeys.offline });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: number) => removeOfflineResource(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: resourcesKeys.offline });
    },
  });

  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
    saveResource: saveMutation.mutateAsync,
    removeResource: removeMutation.mutateAsync,
    savingId: saveMutation.isPending ? saveMutation.variables?.id ?? null : null,
  };
}
