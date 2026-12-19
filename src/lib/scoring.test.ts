import { describe, expect, it } from 'vitest';
import { formatPercent, mainSpeed, roundStat } from './scoring';
import type { TypingStats } from '../engine';

describe('scoring helpers', () => {
  it('rounds speeds to whole numbers', () => {
    expect(roundStat(23.4)).toBe(23);
    expect(roundStat(23.6)).toBe(24);
  });

  it('floors accuracy so 99.9% never shows as 100%', () => {
    expect(formatPercent(99.9)).toBe('99%');
    expect(formatPercent(100)).toBe('100%');
    expect(formatPercent(null)).toBe('–');
  });

  it('uses WPM for English and KPM for Khmer', () => {
    const stats = { wpm: 20.2, kpm: 150.6 } as TypingStats;
    expect(mainSpeed(stats, 'en')).toBe(20);
    expect(mainSpeed(stats, 'km')).toBe(151);
  });
});
