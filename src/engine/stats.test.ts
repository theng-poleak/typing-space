import { describe, expect, it } from 'vitest';
import { applyInput, pause, resume } from './session';
import { getStats, getTopMissed } from './stats';
import { backspace, session, typeText } from './testUtils';

describe('getStats', () => {
  it('is all zeros / null before typing', () => {
    const stats = getStats(session('abc'), 10_000);
    expect(stats).toMatchObject({
      elapsedMs: 0,
      wpm: 0,
      kpm: 0,
      rawAccuracy: null,
      netAccuracy: null,
    });
  });

  it('WPM = correct characters (spaces included) ÷ 5 ÷ minutes', () => {
    // 10 characters, first at t=0 and last at t=6000 → 6 s = 0.1 min → (10/5)/0.1 = 20 WPM.
    const s = typeText(session('ab cd ef g'), 'ab cd ef g', 0, 6000 / 9);
    const stats = getStats(s, 99_999);
    expect(stats.correctChars).toBe(10);
    expect(stats.elapsedMs).toBeCloseTo(6000);
    expect(stats.wpm).toBeCloseTo(20);
  });

  it('only counts correct characters left in the final text', () => {
    // "cut" for "cat": 2 right, 1 wrong left in the text.
    const s = typeText(session('cat dog'), 'cut', 0, 1000);
    const stats = getStats(s, 2000);
    expect(stats.correctChars).toBe(2);
    expect(stats.incorrectChars).toBe(1);
    expect(stats.typedChars).toBe(3);
    expect(stats.netAccuracy).toBeCloseTo((2 / 3) * 100);
    expect(stats.wpm).toBeCloseTo(2 / 5 / (2 / 60));
  });

  it('net accuracy recovers after a fix, raw accuracy remembers the mistake', () => {
    let s = typeText(session('cat'), 'cu', 0, 100);
    s = backspace(s, 200);
    s = typeText(s, 'at', 300, 100);
    const stats = getStats(s, 400);
    expect(stats.netAccuracy).toBe(100);
    expect(stats.rawAccuracy).toBe(75); // 3 of 4 text keystrokes were right
    expect(stats.errors).toBe(1);
    expect(stats.correctedErrors).toBe(1);
    expect(stats.correctChars).toBe(3); // a "corrected" letter still counts as correct
  });

  it('KPM counts correct keystrokes per minute; keystroke WPM = KPM ÷ 5', () => {
    let s = session('abcd');
    s = applyInput(s, { kind: 'text', text: 'ab' }, 0); // one keystroke, two characters
    s = applyInput(s, { kind: 'text', text: 'c' }, 30_000);
    const stats = getStats(s, 30_000);
    expect(stats.kpm).toBeCloseTo(4); // 2 keystrokes in 0.5 min
    expect(stats.keystrokeWpm).toBeCloseTo(0.8);
    expect(stats.correctChars).toBe(3);
  });

  it('excludes paused time from speed', () => {
    let s = typeText(session('aaaaa'), 'aaa', 0, 1000); // 2 s active
    s = pause(s, 2000);
    s = resume(s, 60_000);
    expect(getStats(s, 60_000).elapsedMs).toBe(2000);
  });

  it('does not divide by zero when the only keystroke has zero elapsed time', () => {
    const stats = getStats(typeText(session('ab'), 'a', 500), 500);
    expect(stats.wpm).toBe(0);
    expect(stats.rawAccuracy).toBe(100);
  });
});

describe('getTopMissed', () => {
  it('sorts by count, then by character, and respects the limit', () => {
    const s = typeText(session('abcabca', 'block'), 'xa' + 'xxb' + 'xc' + 'xa', 0, 10);
    expect(s.missed).toEqual({ a: 2, b: 2, c: 1 });
    expect(getTopMissed(s)).toEqual([
      { char: 'a', count: 2 },
      { char: 'b', count: 2 },
      { char: 'c', count: 1 },
    ]);
    expect(getTopMissed(s, 1)).toEqual([{ char: 'a', count: 2 }]);
  });
});
