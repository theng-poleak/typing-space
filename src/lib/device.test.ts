import { describe, expect, it } from 'vitest';
import { isTouchOnly } from './device';

function fakeWindow(matches: Record<string, boolean>) {
  return { matchMedia: (q: string) => ({ matches: matches[q] ?? false }) as MediaQueryList };
}

describe('isTouchOnly', () => {
  it('is true for a phone (coarse pointer, no fine pointer)', () => {
    expect(isTouchOnly(fakeWindow({ '(pointer: coarse)': true }))).toBe(true);
  });

  it('is false for a laptop, or a touch laptop with a trackpad', () => {
    expect(isTouchOnly(fakeWindow({ '(any-pointer: fine)': true }))).toBe(false);
    expect(
      isTouchOnly(fakeWindow({ '(pointer: coarse)': true, '(any-pointer: fine)': true })),
    ).toBe(false);
  });

  it('is false when matchMedia is missing', () => {
    expect(isTouchOnly({})).toBe(false);
    expect(isTouchOnly(undefined)).toBe(false);
  });
});
