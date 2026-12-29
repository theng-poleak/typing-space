import { describe, expect, it } from 'vitest';
import {
  balloonAccuracy,
  createBalloons,
  heightOf,
  LANES,
  letGo,
  multiplier,
  ROUND_MS,
  settle,
  SPEEDS,
  typeKey,
  visibleBalloons,
  type BalloonState,
} from './logic';

const fixed = () => 0; // no shuffling surprises: decks come out in a known order

function typeWord(state: BalloonState, word: string, now: number): BalloonState {
  let s = state;
  for (const ch of word) s = typeKey(s, ch, null, now);
  return s;
}

describe('Balloon Pop logic', () => {
  it('schedules enough balloons for the round, lanes never clash', () => {
    const s = createBalloons(['cat', 'dog'], 'slow', fixed);
    expect(s.schedule).toHaveLength(Math.ceil(ROUND_MS / SPEEDS.slow.every));
    for (const speed of ['slow', 'normal'] as const) {
      expect(LANES * SPEEDS[speed].every).toBeGreaterThan(SPEEDS[speed].life);
    }
    const lanes = s.schedule.slice(0, LANES).map((b) => b.lane);
    expect(new Set(lanes).size).toBe(LANES);
  });

  it('shows balloons from their start until they fly away', () => {
    const s = createBalloons(['cat', 'dog'], 'slow', fixed);
    expect(visibleBalloons(s, 0)).toHaveLength(1);
    expect(visibleBalloons(s, SPEEDS.slow.every)).toHaveLength(2);
    const first = s.schedule[0];
    if (!first) throw new Error('no balloon');
    expect(heightOf(first, s.life, s.life / 2)).toBeCloseTo(0.5);
    expect(visibleBalloons(s, s.life).some((b) => b.id === 0)).toBe(false);
  });

  it('the first key picks a balloon; finishing the word pops it and scores', () => {
    const s0 = createBalloons(['cat'], 'slow', fixed);
    const s1 = typeKey(s0, 'c', 'KeyC', 100);
    expect(s1.targetId).toBe(0);
    expect(s1.typed).toBe(1);
    const s2 = typeWord(s1, 'at', 200);
    expect(s2.popped.has(0)).toBe(true);
    expect(s2.targetId).toBeNull();
    expect(s2.score).toBe(3);
    expect(s2.combo).toBe(1);
    expect(balloonAccuracy(s2)).toBe(100);
  });

  it('a wrong key is a miss that ends the combo, the word stays chosen', () => {
    let s = createBalloons(['cat'], 'slow', fixed);
    s = typeWord(s, 'cat', 100);
    s = typeKey(s, 'c', 'KeyC', SPEEDS.slow.every + 10);
    s = typeKey(s, 'x', 'KeyX', SPEEDS.slow.every + 20);
    expect(s.combo).toBe(0);
    expect(s.targetId).toBe(1);
    expect(s.wrongCode).toBe('KeyX');
    expect(s.missed).toEqual({ a: 1 });
    expect(balloonAccuracy(s)).toBe(80);
  });

  it('a key that starts no word is a miss too; Space does nothing', () => {
    const s0 = createBalloons(['cat'], 'slow', fixed);
    const s1 = typeKey(s0, 'z', 'KeyZ', 100);
    expect(s1.keystrokes).toBe(1);
    expect(s1.targetId).toBeNull();
    expect(typeKey(s1, ' ', 'Space', 200)).toBe(s1);
    expect(typeKey(s1, '\u200B', 'Space', 200)).toBe(s1);
  });

  it('combos multiply the points', () => {
    expect([1, 2, 3, 6, 10, 20].map(multiplier)).toEqual([1, 1, 2, 3, 4, 4]);
    let s = createBalloons(['ab'], 'slow', fixed);
    for (let i = 0; i < 3; i += 1) s = typeWord(s, 'ab', i * SPEEDS.slow.every + 10);
    expect(s.score).toBe(2 + 2 + 2 * 2);
    expect(s.bestCombo).toBe(3);
  });

  it('an escaped balloon ends the combo and drops the half-typed word', () => {
    let s = createBalloons(['cat'], 'slow', fixed);
    s = typeWord(s, 'cat', 100);
    s = typeKey(s, 'c', 'KeyC', SPEEDS.slow.every + 10);
    s = settle(s, SPEEDS.slow.every + s.life);
    expect(s.escaped).toBe(1);
    expect(s.combo).toBe(0);
    expect(s.targetId).toBeNull();
    // Counted once only.
    expect(settle(s, SPEEDS.slow.every + s.life + 50).escaped).toBe(1);
  });

  it('Backspace lets go of the word without a penalty', () => {
    let s = createBalloons(['cat'], 'slow', fixed);
    s = typeKey(s, 'c', 'KeyC', 100);
    s = letGo(s);
    expect(s.targetId).toBeNull();
    expect(s.keystrokes).toBe(1);
  });

  it('Khmer words are typed by code point; a two-character key counts once', () => {
    let s = createBalloons(['ដុំ'], 'slow', fixed);
    s = typeKey(s, 'ដ', 'KeyD', 100);
    s = typeKey(s, 'ុំ', 'Comma', 200); // NiDA Comma types ុ + ំ
    expect(s.popped.has(0)).toBe(true);
    expect(s.keystrokes).toBe(2);
    expect(s.score).toBe(3);
  });
});
