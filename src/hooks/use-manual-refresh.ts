import { useCallback, useState } from 'react';

/**
 * Tracks only explicit pull-to-refresh gestures instead of background
 * TanStack Query refetches, preventing iOS UIRefreshControl from getting
 * stuck open when a screen mounts or regains focus.
 */
export function useManualRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refetch().finally(() => {
      setRefreshing(false);
    });
  }, [refetch]);

  return { refreshing, onRefresh };
}
