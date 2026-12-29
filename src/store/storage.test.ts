import { describe, expect, it } from 'vitest';
import { createMemoryStorage, createSafeStorage } from './storage';

function brokenStorage(): Storage {
  const fail = () => {
    throw new Error('blocked');
  };
  return {
    length: 0,
    clear: fail,
    key: fail,
    getItem: fail,
    setItem: fail,
    removeItem: fail,
  };
}

describe('storage module', () => {
  it('uses localStorage when it works', () => {
    const s = createSafeStorage(() => localStorage);
    expect(s.persistent).toBe(true);
    s.setItem('k', 'v');
    expect(localStorage.getItem('k')).toBe('v');
    expect(s.getItem('k')).toBe('v');
    s.removeItem('k');
    expect(s.getItem('k')).toBeNull();
  });

  it('falls back to memory when storage is blocked, without throwing', () => {
    const s = createSafeStorage(brokenStorage);
    expect(s.persistent).toBe(false);
    s.setItem('k', 'v');
    expect(s.getItem('k')).toBe('v');
    s.removeItem('k');
    expect(s.getItem('k')).toBeNull();
  });

  it('falls back to memory when there is no storage at all', () => {
    const s = createSafeStorage(() => {
      throw new Error('SecurityError');
    });
    s.setItem('a', '1');
    expect(s.getItem('a')).toBe('1');
  });

  it('keeps working if storage starts failing later (e.g. quota full)', () => {
    let fail = false;
    const flaky = createMemoryStorage();
    const backend: Storage = {
      length: 0,
      clear: () => undefined,
      key: () => null,
      getItem: (k: string) => {
        if (fail) throw new Error('blocked');
        return flaky.getItem(k);
      },
      setItem: (k: string, v: string) => {
        if (fail) throw new Error('QuotaExceeded');
        flaky.setItem(k, v);
      },
      removeItem: (k: string) => {
        flaky.removeItem(k);
      },
    };
    const s = createSafeStorage(() => backend);
    fail = true;
    expect(() => {
      s.setItem('k', 'v');
    }).not.toThrow();
    expect(s.getItem('k')).toBe('v');
  });
});
