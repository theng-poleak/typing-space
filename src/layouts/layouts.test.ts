import { describe, expect, it } from 'vitest';
import { ENGLISH_QWERTY, FINGERS, KHMER_NIDA, toKeyMap } from './index';
import { FUNCTION_KEYS, KEYBOARD_ROWS } from './keyboard';
import nida from './khmer-nida.json';

const ALL_SLOTS = KEYBOARD_ROWS.flat().map((k) => k.code);
const TYPING_SLOTS = ALL_SLOTS.filter((c) => !FUNCTION_KEYS.has(c) || c === 'Space');

describe('keyboard geometry and fingers', () => {
  it('has every key once', () => {
    expect(new Set(ALL_SLOTS).size).toBe(ALL_SLOTS.length);
  });

  it('gives every key a finger, and Space to the thumbs', () => {
    for (const code of ALL_SLOTS) expect(FINGERS[code], code).toBeDefined();
    expect(FINGERS.Space).toBe('thumb');
    expect(FINGERS.KeyF).toBe('L2');
    expect(FINGERS.KeyJ).toBe('R2');
  });

  it('both layouts cover exactly the typing keys of the keyboard picture', () => {
    expect(Object.keys(ENGLISH_QWERTY).sort()).toEqual([...TYPING_SLOTS].sort());
    expect(Object.keys(KHMER_NIDA).sort()).toEqual([...TYPING_SLOTS].sort());
  });
});

describe('khmer-nida.json (generated from XKB)', () => {
  it('records its sources and commits', () => {
    expect(nida.sources.xkb.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(nida.sources.compose.commit).toMatch(/^[0-9a-f]{40}$/);
  });

  it('has the NiDA home row from XKB', () => {
    const home = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL'];
    expect(home.map((c) => KHMER_NIDA[c]?.normal).join(' ')).toBe('ា ស ដ ថ ង ហ ្ ក ល');
  });

  it('types U+200B on Space and a visible space on Shift+Space', () => {
    expect(KHMER_NIDA.Space).toMatchObject({ normal: '\u200B', shift: ' ' });
  });

  it('expands the XKB digraph placeholders (no unassigned code points left)', () => {
    expect(KHMER_NIDA.KeyA?.shift).toBe('\u17B6\u17C6'); // ាំ
    expect(KHMER_NIDA.Semicolon?.shift).toBe('\u17C4\u17C7'); // ោះ
    expect(KHMER_NIDA.KeyV?.shift).toBe('\u17C1\u17C7'); // េះ
    expect(KHMER_NIDA.Comma?.normal).toBe('\u17BB\u17C6'); // ុំ
    expect(KHMER_NIDA.Comma?.shift).toBe('\u17BB\u17C7'); // ុះ
    for (const key of Object.values(KHMER_NIDA)) {
      for (const value of [key.normal, key.shift, key.altgr, key.altgrShift]) {
        for (const ch of value ?? '') expect(/\p{Cn}/u.test(ch), ch).toBe(false);
      }
    }
  });

  it('marks every digraph key and the unsure keys with verify and a note', () => {
    const verify = Object.entries(KHMER_NIDA)
      .filter(([, k]) => k.verify)
      .map(([c]) => c)
      .sort();
    expect(verify).toEqual(['Backquote', 'Comma', 'KeyA', 'KeyV', 'Minus', 'Semicolon', 'Space']);
    for (const c of verify) expect(KHMER_NIDA[c]?.note, c).toBeTruthy();
  });

  it('reaches all 33 Khmer consonants and the coeng with normal or Shift', () => {
    const typable = new Set(Object.values(KHMER_NIDA).flatMap((k) => [k.normal, k.shift]));
    // U+1780–U+17A2 minus the two obsolete letters ឝ (U+179D) and ឞ (U+179E), which
    // NiDA puts on AltGr.
    const consonants = Array.from({ length: 0x17a2 - 0x1780 + 1 }, (_, i) =>
      String.fromCodePoint(0x1780 + i),
    ).filter((c) => c !== '\u179D' && c !== '\u179E');
    expect(consonants).toHaveLength(33);
    expect(KHMER_NIDA.KeyK?.altgr).toBe('\u179D');
    expect(KHMER_NIDA.KeyB?.altgr).toBe('\u179E');
    for (const c of consonants) expect(typable.has(c), c).toBe(true);
    expect(typable.has('\u17D2')).toBe(true);
  });

  it('never types the same character from two keys on the same layer', () => {
    for (const layer of ['normal', 'shift'] as const) {
      const values = Object.values(KHMER_NIDA).map((k) => k[layer]);
      expect(new Set(values).size, layer).toBe(values.length);
    }
  });

  it('toKeyMap keeps only normal and Shift', () => {
    expect(toKeyMap(KHMER_NIDA).KeyK).toEqual({ normal: 'ក', shift: 'គ' });
  });
});
