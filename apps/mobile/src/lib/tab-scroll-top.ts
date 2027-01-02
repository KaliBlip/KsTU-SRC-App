import { useIsFocused } from '@react-navigation/native';
import { useEffect } from 'react';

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
  const isFocused = useIsFocused();

  useEffect(() => {
    if (!routeName || !isFocused) return;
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
  }, [isFocused, routeName, onScrollToTop]);
}
