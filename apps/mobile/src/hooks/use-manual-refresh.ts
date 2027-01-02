import { onlineManager } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { toast } from '@/lib/toast';

/**
 * Tracks only explicit pull-to-refresh gestures instead of background
 * TanStack Query refetches, preventing iOS UIRefreshControl from getting
 * stuck open when a screen mounts, regains focus, or refreshes while offline.
 */
export function useManualRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const onRefresh = useCallback(() => {
    if (!onlineManager.isOnline()) {
      toast.info('You are offline. Showing cached data.');
      setRefreshing(false);
      return;
    }

    setRefreshing(true);
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (mountedRef.current) setRefreshing(false);
    };

    const fallbackTimer = setTimeout(finish, 15_000);
    void refetch().finally(() => {
      clearTimeout(fallbackTimer);
      finish();
    });
  }, [refetch]);

  return { refreshing, onRefresh };
}
