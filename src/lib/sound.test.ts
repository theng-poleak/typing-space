import { afterEach, describe, expect, it, vi } from 'vitest';
import { playSound } from './sound';

describe('playSound', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('never creates audio while muted (sound is off by default)', () => {
    const ctor = vi.fn();
    vi.stubGlobal('AudioContext', ctor);
    playSound('good', true);
    expect(ctor).not.toHaveBeenCalled();
  });

  it('does nothing when the browser has no Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined);
    expect(() => {
      playSound('done', false);
    }).not.toThrow();
  });
});
