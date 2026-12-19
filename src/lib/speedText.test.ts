import { describe, expect, it } from 'vitest';
import { buildPracticeText, shuffle } from './speedText';

/** Deterministic pseudo-random numbers for tests. */
function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

describe('shuffle', () => {
  it('keeps every item and does not change the input', () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffle(input, seeded(1));
    expect([...out].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });

  it('is deterministic for the same random source', () => {
    expect(shuffle([1, 2, 3, 4, 5], seeded(7))).toEqual(shuffle([1, 2, 3, 4, 5], seeded(7)));
  });
});

describe('buildPracticeText', () => {
  it('joins sentences with single visible spaces until long enough', () => {
    const text = buildPracticeText(['A b.', 'C d.'], 12, seeded(3));
    expect(text.length).toBeGreaterThanOrEqual(12);
    expect(text).not.toMatch(/\s{2}/);
    expect(text.split(' ').every((w) => w.length > 0)).toBe(true);
  });

  it('repeats a small pool', () => {
    expect(buildPracticeText(['Hi.'], 20, seeded(1))).toBe('Hi. Hi. Hi. Hi. Hi.');
  });

  it('returns empty text for an empty pool', () => {
    expect(buildPracticeText([], 100)).toBe('');
  });
});
