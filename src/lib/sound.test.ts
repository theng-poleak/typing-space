import { afterEach, describe, expect, it, vi } from 'vitest';
import { playSound, TONES } from './sound';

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

describe('tones', () => {
  // Regression: the first tones were 5–8 % volume and faded from the start, so players
  // could not hear them on laptop speakers.
  it('are loud enough to hear but never at full volume', () => {
    for (const tones of Object.values(TONES)) {
      for (const tone of tones) {
        expect(tone.gain).toBeGreaterThanOrEqual(0.2);
        expect(tone.gain).toBeLessThanOrEqual(0.4);
        expect(tone.ms).toBeGreaterThanOrEqual(40);
      }
    }
  });
});
