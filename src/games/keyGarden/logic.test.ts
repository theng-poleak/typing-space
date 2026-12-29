import { describe, expect, it } from 'vitest';
import { ENGLISH_QWERTY, KHMER_NIDA } from '../../layouts';
import {
  createGarden,
  FLOWERS,
  gardenAccuracy,
  isGardenDone,
  keysFor,
  pressKey,
  type GardenState,
} from './logic';

/** A random source that walks through fixed values. */
function seq(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
}
const typeTarget = (s: GardenState, layout = ENGLISH_QWERTY) =>
  pressKey(s, layout[s.target]?.normal ?? '', s.target, layout, seq(0.5));

describe('Key Garden rules', () => {
  it('starts with a key from the chosen row and nothing grown', () => {
    const s = createGarden(keysFor('home'), seq(0));
    expect(s.target).toBe('KeyA');
    expect(s.grown).toBe(0);
    expect(gardenAccuracy(s)).toBeNull();
  });

  it('the right key grows a flower and lights a different key', () => {
    const s = typeTarget(createGarden(keysFor('home'), seq(0)));
    expect(s.grown).toBe(1);
    expect(s.target).not.toBe('KeyA');
    expect(s.wrongCode).toBeNull();
  });

  it('a wrong key grows nothing, counts a miss of the expected key and marks the key', () => {
    const s = pressKey(createGarden(keysFor('home'), seq(0)), 'l', 'KeyL', ENGLISH_QWERTY);
    expect(s.grown).toBe(0);
    expect(s.target).toBe('KeyA');
    expect(s.missed).toEqual({ a: 1 });
    expect(s.wrongCode).toBe('KeyL');
    expect(gardenAccuracy(s)).toBe(0);
  });

  it(`finishes after ${String(FLOWERS)} flowers and ignores later keys`, () => {
    let s = createGarden(keysFor('all'), seq(0.1, 0.7, 0.3));
    for (let i = 0; i < FLOWERS; i += 1) s = typeTarget(s);
    expect(isGardenDone(s)).toBe(true);
    expect(gardenAccuracy(s)).toBe(100);
    expect(typeTarget(s)).toBe(s);
  });

  it('works with Khmer NiDA: the key shows its Khmer letter', () => {
    const s = createGarden(['KeyK'], seq(0));
    expect(pressKey(s, 'ក', 'KeyK', KHMER_NIDA).grown).toBe(1);
    expect(pressKey(s, 'k', 'KeyK', KHMER_NIDA).grown).toBe(0);
  });

  it('a one-key garden keeps that key', () => {
    expect(typeTarget(createGarden(['KeyF'])).target).toBe('KeyF');
  });
});
