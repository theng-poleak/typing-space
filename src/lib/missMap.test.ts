import { describe, expect, it } from 'vitest';
import { ENGLISH_QWERTY, KHMER_NIDA } from '../layouts';
import { buildReverseMap } from './keyHints';
import { heatLevel, missesByKey, topMissedKeys } from './missMap';

const EN = buildReverseMap(ENGLISH_QWERTY);
const KM = buildReverseMap(KHMER_NIDA);

describe('missed-keys map', () => {
  it('adds upper and lower case on the same key', () => {
    const byKey = missesByKey({ a: 2, A: 1, ';': 4 }, EN);
    expect(byKey.get('KeyA')).toBe(3);
    expect(byKey.get('Semicolon')).toBe(4);
  });

  it('puts Khmer characters on their NiDA key and skips unknown ones', () => {
    const ka = [...KM].find(([, k]) => k.code === 'KeyK' && !k.shift)?.[0] ?? '';
    const byKey = missesByKey({ [ka]: 2, '\u2603': 5, x: 0 }, KM);
    expect(byKey.get('KeyK')).toBe(2);
    expect(byKey.size).toBe(1);
  });

  it('shades in four steps, with any miss at least level 1', () => {
    expect(heatLevel(0, 10)).toBe(0);
    expect(heatLevel(1, 100)).toBe(1);
    expect(heatLevel(50, 100)).toBe(2);
    expect(heatLevel(51, 100)).toBe(3);
    expect(heatLevel(100, 100)).toBe(4);
    expect(heatLevel(3, 0)).toBe(0);
  });

  it('lists the most-missed keys first, ties by key', () => {
    const top = topMissedKeys(
      new Map([
        ['KeyB', 2],
        ['KeyA', 2],
        ['KeyC', 5],
      ]),
      2,
    );
    expect(top).toEqual([
      { code: 'KeyC', count: 5 },
      { code: 'KeyA', count: 2 },
    ]);
  });
});
