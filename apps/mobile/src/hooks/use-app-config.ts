import { useQuery } from '@tanstack/react-query';

import { fetchReviewerSignInEnabled } from '@/api/app-config';

export function useReviewerSignInEnabled() {
  return useQuery({
    queryKey: ['app-config', 'reviewer-sign-in-enabled'],
    queryFn: fetchReviewerSignInEnabled,
    staleTime: 0,
    refetchInterval: 30_000,
    retry: 1,
  });
}
