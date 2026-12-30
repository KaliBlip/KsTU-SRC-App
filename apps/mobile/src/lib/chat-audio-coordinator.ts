/**
 * Lightweight coordinator ensuring only one chat voice note plays at a time
 * and that active playback stops when voice recording starts.
 */
type Listener = (activeKey: string | null) => void;

let currentActiveKey: string | null = null;
const listeners = new Set<Listener>();

export function getActiveChatAudioKey(): string | null {
  return currentActiveKey;
}

export function setActiveChatAudioKey(key: string | null): void {
  if (currentActiveKey === key) return;
  currentActiveKey = key;
  for (const listener of listeners) {
    listener(currentActiveKey);
  }
}

export function stopActiveChatAudio(): void {
  setActiveChatAudioKey(null);
}

export function subscribeActiveChatAudio(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
