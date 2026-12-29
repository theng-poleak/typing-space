/**
 * The one place TypingSpace saves data. localStorage today; swap the backend here later.
 * If storage is unavailable (private mode, blocked, full), the app keeps working with an
 * in-memory copy for this visit.
 */
export interface KeyValueStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

/** Wraps a storage so a failing read or write never throws into the app. */
export function createSafeStorage(
  getBackend: () => Storage | undefined,
  fallback: KeyValueStorage = createMemoryStorage(),
): KeyValueStorage & { readonly persistent: boolean } {
  let backend: Storage | undefined;
  try {
    backend = getBackend();
    const probe = '__typingspace_probe__';
    backend?.setItem(probe, probe);
    backend?.removeItem(probe);
  } catch {
    backend = undefined;
  }
  const active: KeyValueStorage = backend ?? fallback;
  return {
    persistent: backend !== undefined,
    getItem: (key) => {
      try {
        return active.getItem(key);
      } catch {
        return fallback.getItem(key);
      }
    },
    setItem: (key, value) => {
      try {
        active.setItem(key, value);
      } catch {
        fallback.setItem(key, value);
      }
    },
    removeItem: (key) => {
      try {
        active.removeItem(key);
      } catch {
        fallback.removeItem(key);
      }
    },
  };
}

export const storage = createSafeStorage(() =>
  typeof localStorage === 'undefined' ? undefined : localStorage,
);
