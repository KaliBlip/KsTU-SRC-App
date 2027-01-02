import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();

/**
 * Apple HIG: tapping the already-active tab scrolls its primary list back to top.
 */
export function emitTabScrollToTop(routeName: string): void {
  const set = listeners.get(routeName);
  if (!set) return;
  for (const fn of set) {
    fn();
  }
}

export function useTabScrollToTop(
  routeName: string | undefined,
  onScrollToTop: () => void,
): void {
  useFocusEffect(
    useCallback(() => {
      if (!routeName) return undefined;
      let set = listeners.get(routeName);
      if (!set) {
        set = new Set();
        listeners.set(routeName, set);
      }
      set.add(onScrollToTop);
      return () => {
        set?.delete(onScrollToTop);
        if (set && set.size === 0) {
          listeners.delete(routeName);
        }
      };
    }, [routeName, onScrollToTop]),
  );
}
