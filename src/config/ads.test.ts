import { describe, expect, it } from 'vitest';
import { ADS_ENABLED, adSlotMode } from './ads';

describe('ad slot', () => {
  it('ads are off in this build', () => {
    expect(ADS_ENABLED).toBe(false);
  });

  it('shows visitors nothing while ads are off; only development sees an outline', () => {
    expect(adSlotMode(false, false)).toBe('hidden');
    expect(adSlotMode(false, true)).toBe('outline');
    expect(adSlotMode(true, false)).toBe('reserved');
  });
});
