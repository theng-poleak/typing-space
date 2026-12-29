import { describe, expect, it } from 'vitest';
import { keyResolver, textResolver } from './resolvers';
import type { CaptureEvent } from './types';

const key = (k: string, code = 'KeyA', shiftKey = false): CaptureEvent => ({
  type: 'key',
  key: k,
  code,
  shiftKey,
  timestamp: 0,
});

describe('keyResolver', () => {
  it('turns printable keys into text and keeps the physical code', () => {
    expect(keyResolver(key('a'))).toEqual({ kind: 'text', text: 'a', code: 'KeyA' });
    expect(keyResolver(key('A', 'KeyA', true))).toEqual({ kind: 'text', text: 'A', code: 'KeyA' });
    expect(keyResolver(key(' ', 'Space'))).toEqual({ kind: 'text', text: ' ', code: 'Space' });
  });

  it('turns Backspace into a backspace action', () => {
    expect(keyResolver(key('Backspace', 'Backspace'))).toEqual({ kind: 'backspace' });
  });

  it('ignores named keys, dead keys and IME processing', () => {
    for (const k of [
      'Shift',
      'Tab',
      'Enter',
      'F5',
      'ArrowLeft',
      'Dead',
      'Process',
      'Unidentified',
    ]) {
      expect(keyResolver(key(k))).toEqual({ kind: 'ignore' });
    }
  });

  it('accepts a single astral code point (one character, two UTF-16 units)', () => {
    expect(keyResolver(key('😀'))).toMatchObject({ kind: 'text', text: '😀' });
  });

  it('ignores text and delete events', () => {
    expect(keyResolver({ type: 'text', text: 'a', timestamp: 0 })).toEqual({ kind: 'ignore' });
    expect(keyResolver({ type: 'delete', timestamp: 0 })).toEqual({ kind: 'ignore' });
  });
});

describe('textResolver', () => {
  it('passes committed text through, including multi-character IME results', () => {
    expect(textResolver({ type: 'text', text: 'ក្រ', timestamp: 0 })).toEqual({
      kind: 'text',
      text: 'ក្រ',
    });
  });

  it('maps delete to backspace and ignores empty text and keydowns', () => {
    expect(textResolver({ type: 'delete', timestamp: 0 })).toEqual({ kind: 'backspace' });
    expect(textResolver({ type: 'text', text: '', timestamp: 0 })).toEqual({ kind: 'ignore' });
    expect(textResolver(key('a'))).toEqual({ kind: 'ignore' });
  });
});

describe('held-down keys (auto-repeat)', () => {
  const repeat = (k: string, code = 'KeyA'): CaptureEvent => ({
    type: 'key',
    key: k,
    code,
    shiftKey: false,
    repeat: true,
    timestamp: 0,
  });

  it('a repeated letter types nothing, a repeated Backspace still deletes', () => {
    expect(keyResolver(repeat('a'))).toEqual({ kind: 'ignore' });
    expect(keyResolver(repeat('Backspace', 'Backspace'))).toEqual({ kind: 'backspace' });
  });
});
