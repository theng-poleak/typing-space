import { describe, expect, it } from 'vitest';
import { applyEvent, applyInput, createSession } from './session';
import { createMapResolver, textResolver } from './resolvers';
import { getStats } from './stats';
import { replayLog } from './replay';
import type { CaptureEvent, ErrorMode, SessionState } from './types';
import { KHMER_NIDA, toKeyMap } from '../layouts';

const nida = createMapResolver(toKeyMap(KHMER_NIDA));

function km(target: string, errorMode: ErrorMode = 'advance'): SessionState {
  return createSession({ target, lang: 'km', errorMode });
}

/** Press physical keys on the built-in NiDA map: "KeyK" or "Shift+KeyK". */
function press(state: SessionState, keys: string[], start = 0, step = 100): SessionState {
  let s = state;
  keys.forEach((k, i) => {
    const shiftKey = k.startsWith('Shift+');
    const code = shiftKey ? k.slice(6) : k;
    const event: CaptureEvent = {
      type: 'key',
      code,
      key: '?',
      shiftKey,
      timestamp: start + i * step,
    };
    s = applyEvent(s, event, nida);
  });
  return s;
}

/** Committed text events, as the system keyboard / IME sends them. */
function commit(state: SessionState, chunks: string[], start = 0, step = 100): SessionState {
  let s = state;
  chunks.forEach((text, i) => {
    s = applyEvent(s, { type: 'text', text, timestamp: start + i * step }, textResolver);
  });
  return s;
}

describe('Khmer with the built-in NiDA map', () => {
  it('types a coeng subscript as three keys in stored order: ក្រ = K, J, R', () => {
    const s = press(km('ក្រ'), ['KeyK', 'KeyJ', 'KeyR']);
    expect(s.status).toEqual(['correct', 'correct', 'correct']);
    expect(s.endedAt).not.toBeNull();
  });

  it('a left-drawn vowel is typed after its consonant: កេ = K then E', () => {
    expect(press(km('កេ'), ['KeyK', 'KeyE']).status).toEqual(['correct', 'correct']);
    const wrongOrder = press(km('កេ'), ['KeyE', 'KeyK']);
    expect(wrongOrder.status).toEqual(['incorrect', 'incorrect']);
  });

  it('Shift gives the second consonant series: គ = Shift+K', () => {
    expect(press(km('គ'), ['Shift+KeyK']).status).toEqual(['correct']);
  });

  it('a two-character key (Shift+A = ាំ) is one keystroke covering two code points', () => {
    const s = press(km('កាំ'), ['KeyK', 'Shift+KeyA']);
    expect(s.position).toBe(3);
    expect(s.keystrokes).toBe(2);
    expect(s.correctKeystrokes).toBe(2);
    expect(s.status).toEqual(['correct', 'correct', 'correct']);
  });

  it('the same text typed with single keys is also right: ា then ំ', () => {
    // ំ (U+17C6) is Shift+M on NiDA.
    const s = press(km('កាំ'), ['KeyK', 'KeyA', 'Shift+KeyM']);
    expect(s.status).toEqual(['correct', 'correct', 'correct']);
    expect(s.keystrokes).toBe(3);
  });

  it('a two-character key is wrong if either part is wrong', () => {
    // Target ាហ, but Shift+A types ាំ: the first part matches, the second does not.
    const s = press(km('ាហ'), ['Shift+KeyA']);
    expect(s.status).toEqual(['correct', 'incorrect']);
    expect(s.correctKeystrokes).toBe(0);
  });

  it('Space types U+200B, which is optional and never counted', () => {
    const s = press(km('ខ្មែរ\u200Bភាសា'), ['Space']);
    expect(s.position).toBe(0);
    expect(s.keystrokes).toBe(0);
    expect(s.errors).toBe(0);
  });

  it('a visible space takes Shift+Space or plain Space', () => {
    const shifted = press(km('ក ក'), ['KeyK', 'Shift+Space', 'KeyK']);
    expect(shifted.status).toEqual(['correct', 'correct', 'correct']);
    const plain = press(km('ក ក', 'block'), ['KeyK', 'Space', 'KeyK']);
    expect(plain.status).toEqual(['correct', 'correct', 'correct']);
    expect(plain.keystrokes).toBe(3);
    expect(plain.errors).toBe(0);
  });

  it('plain Space is still ignored where the text has no space', () => {
    const s = press(km('កក', 'block'), ['KeyK', 'Space', 'KeyK']);
    expect(s.status).toEqual(['correct', 'correct']);
    expect(s.keystrokes).toBe(2);
  });

  it('block mode waits on a wrong key inside a cluster', () => {
    const s = press(km('ក្រ', 'block'), ['KeyK', 'KeyR', 'KeyJ', 'KeyR']);
    expect(s.position).toBe(3);
    expect(s.status).toEqual(['correct', 'corrected', 'correct']);
    expect(s.errors).toBe(1);
  });

  it('records the physical key of a wrong press for "missed keys"', () => {
    const s = press(km('ក'), ['KeyL']);
    expect(s.missedCodes).toEqual({ KeyL: 1 });
  });
});

describe('Khmer with the system keyboard (IME / text events)', () => {
  it('each committed chunk is one keystroke, even when it holds several code points', () => {
    const s = commit(km('ក្រ'), ['ក', '្រ']);
    expect(s.status).toEqual(['correct', 'correct', 'correct']);
    expect(s.keystrokes).toBe(2);
    expect(s.correctKeystrokes).toBe(2);
  });

  it('compares after NFC: a decomposed commit matches a composed target', () => {
    // U+17C4 (ោ) has no canonical decomposition, so use a Latin check for NFC itself,
    // and a Khmer check that already-NFC text passes through unchanged.
    const latin = commit(createSession({ target: 'é', lang: 'km', errorMode: 'advance' }), [
      'e\u0301',
    ]);
    expect(latin.status).toEqual(['correct']);
    expect(commit(km('កោះ'), ['កោះ']).status).toEqual(['correct', 'correct', 'correct']);
  });

  it('a committed zero-width space is ignored', () => {
    const s = commit(km('ក\u200Bខ'), ['ក', '\u200B', 'ខ']);
    expect(s.status).toEqual(['correct', 'correct']);
    expect(s.keystrokes).toBe(2);
  });

  it('delete events act as Backspace', () => {
    let s = commit(km('កខគ'), ['ក', 'គ']);
    expect(s.status[1]).toBe('incorrect');
    s = applyEvent(s, { type: 'delete', timestamp: 300 }, textResolver);
    s = commit(s, ['ខ'], 400);
    expect(s.status).toEqual(['correct', 'corrected', 'pending']);
    expect(s.correctedErrors).toBe(1);
  });

  it('keydown events are ignored in this mode (the text event is the truth)', () => {
    const s = applyEvent(
      km('ក'),
      { type: 'key', code: 'KeyK', key: 'ក', shiftKey: false, timestamp: 0 },
      textResolver,
    );
    expect(s.position).toBe(0);
  });
});

describe('Khmer stats', () => {
  it('main number is correct keystrokes per minute; keystroke WPM = that ÷ 5', () => {
    // 6 keys, 5 right, over 1 minute of active time (first key at 0, last at 60 000).
    let s = press(km('ក្រុមហ៊ុន'), ['KeyK', 'KeyJ', 'KeyR', 'KeyU', 'KeyM'], 0, 15_000);
    s = press(s, ['KeyL'], 60_000);
    const stats = getStats(s, 60_000);
    expect(stats.correctKeystrokes).toBe(5);
    expect(stats.kpm).toBe(5);
    expect(stats.keystrokeWpm).toBe(1);
    expect(stats.rawAccuracy).toBeCloseTo((5 / 6) * 100);
  });

  it('the keystroke log replays a Khmer session exactly (Ghost Race)', () => {
    const s = press(km('កាំ ក្រ'), ['KeyK', 'Shift+KeyA', 'Shift+Space', 'KeyK', 'KeyL']);
    const replayed = replayLog({ target: 'កាំ ក្រ', lang: 'km', errorMode: 'advance' }, s.log);
    expect(replayed.status).toEqual(s.status);
    expect(replayed.correctKeystrokes).toBe(s.correctKeystrokes);
  });

  it('applyInput with a multi-code-point text counts once', () => {
    const s = applyInput(km('ាំ'), { kind: 'text', text: 'ាំ' }, 0);
    expect(s.keystrokes).toBe(1);
  });
});
