import { describe, expect, it } from 'vitest';
import {
  advance,
  createRain,
  fallTime,
  heightOf,
  isOver,
  LIVES,
  lowest,
  rainAccuracy,
  spawnEvery,
  typeKey,
} from './logic';

/** Always the same "random" number, so tests know which letter falls. */
const fixed = (n: number) => () => n;
const CHARS = ['a', 's', 'd', 'f'];

describe('Letter Rain logic', () => {
  it('drops the first letter at once, then one every 1.7 s', () => {
    let s = advance(createRain(), 0, CHARS, fixed(0));
    expect(s.drops.map((d) => d.char)).toEqual(['a']);
    s = advance(s, 1699, CHARS, fixed(0.3));
    expect(s.drops).toHaveLength(1);
    s = advance(s, 1700, CHARS, fixed(0.3));
    expect(s.drops.map((d) => d.char)).toEqual(['a', 's']);
  });

  it('catches the lowest drop with the typed letter', () => {
    let s = advance(createRain(), 0, CHARS, fixed(0));
    s = advance(s, 1700, CHARS, fixed(0));
    const [first] = s.drops;
    s = typeKey(s, 'a', 'KeyA', 2000);
    expect(s.drops.map((d) => d.id)).not.toContain(first?.id);
    expect(s.drops).toHaveLength(1);
    expect(s.caught).toBe(1);
    expect(rainAccuracy(s)).toBe(100);
  });

  it('a wrong key is a miss, but costs no life', () => {
    let s = advance(createRain(), 0, CHARS, fixed(0));
    s = typeKey(s, 'k', 'KeyK', 100);
    expect(s.lives).toBe(LIVES);
    expect(s.wrongCode).toBe('KeyK');
    expect(s.missed).toEqual({ a: 1 });
    expect(rainAccuracy(s)).toBe(0);
  });

  it('a letter that lands costs a life; no lives left ends the game', () => {
    let s = advance(createRain(), 0, CHARS, fixed(0));
    s = advance(s, fallTime(0), CHARS, fixed(0));
    expect(s.lives).toBe(LIVES - 1);
    expect(s.landed).toBe(1);
    for (let t = fallTime(0); !isOver(s) && t < 60_000; t += 100)
      s = advance(s, t, CHARS, fixed(0));
    expect(isOver(s)).toBe(true);
    expect(s.lives).toBe(0);
    expect(advance(s, 99_999, CHARS, fixed(0))).toBe(s);
    expect(typeKey(s, 'a', 'KeyA', 99_999)).toBe(s);
  });

  it('gets faster as you catch letters, with limits', () => {
    expect(spawnEvery(0)).toBe(1700);
    expect(spawnEvery(3)).toBeLessThan(spawnEvery(1));
    expect(spawnEvery(50)).toBe(600);
    expect(fallTime(2)).toBeLessThan(fallTime(0));
    expect(fallTime(50)).toBe(2600);
  });

  it('knows how far down a drop is and which is lowest', () => {
    let s = advance(createRain(), 0, CHARS, fixed(0));
    s = advance(s, 1700, CHARS, fixed(0.5));
    const now = 2000;
    expect(lowest(s, now)?.char).toBe('a');
    const [a] = s.drops;
    if (!a) throw new Error('no drop');
    expect(heightOf(a, now)).toBeCloseTo(2000 / fallTime(0));
    expect(lowest(createRain(), now)).toBeNull();
  });
});
