import { describe, expect, it } from 'vitest';
import { addDays } from './days';
import { DAILY_EPOCH, dailyIndex, dailyNumber, shareText, wordGrid } from './daily';

describe('daily sentence', () => {
  it('numbers the days from the start', () => {
    expect(dailyNumber(DAILY_EPOCH)).toBe(1);
    expect(dailyNumber('2026-12-30')).toBe(30);
  });

  it('gives the same sentence for the same day, every time', () => {
    expect(dailyIndex('2026-12-30', 8)).toBe(dailyIndex('2026-12-30', 8));
  });

  it('uses every sentence once before any comes back', () => {
    for (const start of [0, 8, 16]) {
      const seen = new Set<number>();
      for (let i = 0; i < 8; i += 1) seen.add(dailyIndex(addDays(DAILY_EPOCH, start + i), 8));
      expect(seen.size).toBe(8);
    }
  });

  it('stays inside the pool', () => {
    for (let i = 0; i < 40; i += 1) {
      const idx = dailyIndex(addDays(DAILY_EPOCH, i), 5);
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(5);
    }
    expect(dailyIndex('2026-01-01', 5)).toBeLessThan(5); // before the first day
    expect(dailyIndex('2026-12-30', 0)).toBe(0);
  });

  it('marks words with a mistake', () => {
    const words = [
      { start: 0, end: 4 },
      { start: 4, end: 7 },
    ];
    const wrong = [false, false, false, false, false, true, false];
    expect(wordGrid(words, wrong)).toEqual(['clean', 'slip']);
  });

  it('builds share text with only the result', () => {
    const text = shareText({
      title: 'TypingSpace Daily',
      number: 30,
      speed: '24 WPM',
      accuracy: '96%',
      grid: ['clean', 'slip', 'clean'],
    });
    expect(text).toBe('TypingSpace Daily #30\n24 WPM · 96%\n🟩🟨🟩\ntypingspace.io');
  });
});
