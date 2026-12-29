import { describe, expect, it } from 'vitest';
import { toCodePoints } from '../engine';
import type { CharStatus } from '../engine';
import {
  clusterState,
  segmentClusters,
  simpleGraphemes,
  zwspBreakPoints,
  type Cluster,
} from './khmer';
import { buildReverseMap, nextKeyHint, shiftFor } from './keyHints';
import { ENGLISH_QWERTY, KHMER_NIDA } from '../layouts';

const texts = (s: string, split?: (t: string) => string[]) =>
  segmentClusters(toCodePoints(s), split).map((c) => c.text);

describe('segmentClusters', () => {
  it('keeps a subscript joined to its base (Intl.Segmenter alone would split ក្រ)', () => {
    expect(new Intl.Segmenter('km', { granularity: 'grapheme' }).segment('ក្រ')).toBeDefined();
    expect(texts('ក្រ')).toEqual(['ក្រ']);
  });

  it('keeps double subscripts and vowels in one stack: ស្ត្រី', () => {
    expect(texts('ស្ត្រី')).toEqual(['ស្ត្រី']);
  });

  it('keeps a left-drawn vowel with its consonant: កេ, and splits separate clusters', () => {
    expect(texts('កេក')).toEqual(['កេ', 'ក']);
    expect(texts('កោះ')).toEqual(['កោះ']);
  });

  it('gives code point ranges matching the engine target', () => {
    const clusters = segmentClusters(toCodePoints('ខ្មែរ'));
    expect(clusters).toEqual<Cluster[]>([
      { text: 'ខ្មែ', start: 0, end: 4 },
      { text: 'រ', start: 4, end: 5 },
    ]);
  });

  it('treats spaces and Latin letters as their own clusters', () => {
    expect(texts('ក ab')).toEqual(['ក', ' ', 'a', 'b']);
  });

  it('the fallback (no Intl.Segmenter) gives the same clusters', () => {
    for (const s of ['ក្រ', 'ស្ត្រី', 'កេក', 'ខ្មែរ ភាសា', 'abc']) {
      expect(texts(s, simpleGraphemes), s).toEqual(texts(s));
    }
  });
});

describe('clusterState', () => {
  const c: Cluster = { text: 'ក្រ', start: 0, end: 3 };
  const st = (...s: CharStatus[]) => s;

  it('is correct only when every piece is correct', () => {
    expect(clusterState(c, st('correct', 'correct', 'correct'), 3)).toBe('correct');
    expect(clusterState(c, st('correct', 'corrected', 'correct'), 3)).toBe('correct');
  });

  it('is "progress" while half typed, "current" at its first piece', () => {
    expect(clusterState(c, st('pending', 'pending', 'pending'), 0)).toBe('current');
    expect(clusterState(c, st('correct', 'pending', 'pending'), 1)).toBe('progress');
    expect(clusterState(c, st('correct', 'correct', 'pending'), 2)).toBe('progress');
  });

  it('is wrong if any typed piece is wrong, pending when not reached', () => {
    expect(clusterState(c, st('correct', 'incorrect', 'pending'), 2)).toBe('incorrect');
    expect(clusterState(c, st('pending', 'pending', 'pending'), 5)).toBe('pending');
  });
});

describe('zwspBreakPoints', () => {
  it('maps each zero-width space to the target index where a line may break', () => {
    // ខ្ញុំ (5) ZWSP ទៅ (2) ZWSP សាលា (4)
    expect([...zwspBreakPoints('ខ្ញុំ\u200Bទៅ\u200Bសាលា')]).toEqual([5, 7]);
  });

  it('ignores a leading ZWSP and counts after NFC', () => {
    expect([...zwspBreakPoints('\u200Bab')]).toEqual([]);
    expect([...zwspBreakPoints('e\u0301\u200Bx')]).toEqual([1]);
  });
});

describe('nextKeyHint (stored order)', () => {
  const nida = buildReverseMap(KHMER_NIDA);

  it('for កេ asks for ក first, then េ, although េ is drawn on the left', () => {
    const target = toCodePoints('កេ');
    expect(nextKeyHint(target, 0, nida)).toMatchObject({ code: 'KeyK', shift: false });
    expect(nextKeyHint(target, 1, nida)).toMatchObject({ code: 'KeyE', shift: false });
  });

  it('for ក្រ asks for ក, then the coeng key (J), then រ', () => {
    const target = toCodePoints('ក្រ');
    expect([0, 1, 2].map((i) => nextKeyHint(target, i, nida)?.code)).toEqual([
      'KeyK',
      'KeyJ',
      'KeyR',
    ]);
  });

  it('asks for Shift+Space for a visible space and names the opposite Shift key', () => {
    expect(nextKeyHint([' '], 0, nida)).toMatchObject({ code: 'Space', shift: true });
    const ko = nextKeyHint(toCodePoints('គ'), 0, nida);
    expect(ko).toMatchObject({ code: 'KeyK', shift: true, shiftCode: 'ShiftLeft', finger: 'R3' });
  });

  it('uses single keys for ាំ (ា then ំ) rather than the digraph key', () => {
    expect(nextKeyHint(toCodePoints('ាំ'), 0, nida)).toMatchObject({ code: 'KeyA', length: 1 });
  });

  it('returns null at the end or for characters no key types', () => {
    expect(nextKeyHint(['ក'], 1, nida)).toBeNull();
    expect(nextKeyHint(['€'], 0, buildReverseMap(ENGLISH_QWERTY))).toBeNull();
  });

  it('English: capital letters need Shift on the other hand', () => {
    const en = buildReverseMap(ENGLISH_QWERTY);
    expect(nextKeyHint(['A'], 0, en)).toMatchObject({ code: 'KeyA', shiftCode: 'ShiftRight' });
    expect(shiftFor('KeyL')).toBe('ShiftLeft');
  });
});
