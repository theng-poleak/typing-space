import { describe, expect, it } from 'vitest';
import { IGNORABLE, normalizeText, toCodePoints } from './text';

describe('text helpers', () => {
  it('composes to NFC (e + combining acute = é)', () => {
    expect(normalizeText('e\u0301')).toBe('é');
    expect(toCodePoints('e\u0301')).toEqual(['é']);
  });

  it('splits by code point, not UTF-16 unit', () => {
    expect(toCodePoints('a😀b')).toEqual(['a', '😀', 'b']);
  });

  it('keeps Khmer code points in stored (logical) order', () => {
    // កេ: consonant first, then the vowel that is drawn on the left.
    expect(toCodePoints('កេ')).toEqual(['\u1780', '\u17C1']);
    // ក្រ: consonant, coeng, subscript consonant.
    expect(toCodePoints('ក្រ')).toEqual(['\u1780', '\u17D2', '\u179A']);
  });

  it('removes zero-width spaces only', () => {
    expect(IGNORABLE.has('\u200B')).toBe(true);
    expect(normalizeText('ក\u200Bខ ក')).toBe('កខ ក');
  });
});
