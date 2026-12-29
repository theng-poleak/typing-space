import { describe, expect, it } from 'vitest';
import { createAutoResolver, createMapResolver, isNonLatinChar } from './resolvers';
import type { CaptureEvent } from './types';
import qwerty from '../layouts/english-qwerty.json';

const key = (k: string, code: string, shiftKey = false, repeat = false): CaptureEvent => ({
  type: 'key',
  key: k,
  code,
  shiftKey,
  repeat,
  timestamp: 0,
});

describe('isNonLatinChar', () => {
  it('accepts Latin letters (including accents), digits, punctuation and spaces', () => {
    for (const c of ['a', 'Z', 'é', 'ç', 'ß', 'ø', '1', '!', ' ', '€', '²', 'µ', '§']) {
      expect(isNonLatinChar(c), c).toBe(false);
    }
  });

  it('flags Khmer, Cyrillic, Greek and Thai letters and Khmer digits', () => {
    for (const c of ['ក', 'ា', '១', 'ж', 'λ', 'ก']) expect(isNonLatinChar(c), c).toBe(true);
  });
});

describe('english-qwerty.json', () => {
  it('covers all 26 letters, digits and the usual punctuation, with Shift', () => {
    expect(Object.keys(qwerty.keys)).toHaveLength(48);
    expect(qwerty.keys.KeyQ).toEqual({ normal: 'q', shift: 'Q' });
    expect(qwerty.keys.Digit2).toEqual({ normal: '2', shift: '@' });
    expect(qwerty.keys.Quote).toEqual({ normal: "'", shift: '"' });
    expect(qwerty.keys.Space).toEqual({ normal: ' ', shift: ' ' });
  });
});

describe('createMapResolver', () => {
  const resolve = createMapResolver(qwerty.keys);

  it('reads the physical key and Shift, whatever the OS produced', () => {
    expect(resolve(key('ក', 'KeyK'))).toEqual({ kind: 'text', text: 'k', code: 'KeyK' });
    expect(resolve(key('ឃ', 'KeyK', true))).toEqual({ kind: 'text', text: 'K', code: 'KeyK' });
  });

  it('handles Backspace, unknown keys, repeats and non-key events', () => {
    expect(resolve(key('Backspace', 'Backspace'))).toEqual({ kind: 'backspace' });
    expect(resolve(key('F1', 'F1'))).toEqual({ kind: 'ignore' });
    expect(resolve(key('k', 'KeyK', false, true))).toEqual({ kind: 'ignore' });
    expect(resolve({ type: 'text', text: 'a', timestamp: 0 })).toEqual({ kind: 'ignore' });
  });
});

describe('createAutoResolver (English "auto" layout)', () => {
  it('reads the OS layout for QWERTY', () => {
    const auto = createAutoResolver(qwerty.keys);
    expect(auto.resolve(key('a', 'KeyA'))).toMatchObject({ text: 'a' });
    expect(auto.usingMap).toBe(false);
  });

  it('keeps AZERTY working: the character typed wins over the physical key', () => {
    const auto = createAutoResolver(qwerty.keys);
    // On AZERTY the physical Q key types "a", and the digit row types accents.
    expect(auto.resolve(key('a', 'KeyQ'))).toMatchObject({ text: 'a' });
    expect(auto.resolve(key('é', 'Digit2'))).toMatchObject({ text: 'é' });
    expect(auto.usingMap).toBe(false);
  });

  it('switches to the QWERTY map for good once a Khmer layout types a letter', () => {
    const auto = createAutoResolver(qwerty.keys);
    expect(auto.resolve(key(' ', 'Space'))).toMatchObject({ text: ' ' });
    // The first Khmer key is read as English too, not lost.
    expect(auto.resolve(key('ហ', 'KeyH'))).toEqual({ kind: 'text', text: 'h', code: 'KeyH' });
    expect(auto.usingMap).toBe(true);
    // From now on the physical key decides, even for Latin-looking output.
    expect(auto.resolve(key('x', 'KeyI'))).toMatchObject({ text: 'i' });
    expect(auto.resolve(key('Backspace', 'Backspace'))).toEqual({ kind: 'backspace' });
  });

  it('switches when an IME swallows the key ("Process")', () => {
    const auto = createAutoResolver(qwerty.keys);
    expect(auto.resolve(key('Process', 'KeyJ'))).toMatchObject({ text: 'j' });
    expect(auto.usingMap).toBe(true);
  });

  it('a repeated non-Latin key does not trigger the switch', () => {
    const auto = createAutoResolver(qwerty.keys);
    expect(auto.resolve(key('ក', 'KeyK', false, true))).toEqual({ kind: 'ignore' });
    expect(auto.usingMap).toBe(false);
  });
});
