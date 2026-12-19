import { describe, expect, it } from 'vitest';
import {
  applyEvent,
  applyInput,
  extendTarget,
  finish,
  getElapsedMs,
  getProducedText,
  getRemainingMs,
  isFinished,
  pause,
  resume,
  tick,
} from './session';
import { keyResolver } from './resolvers';
import { backspace, session, typeText } from './testUtils';
import { BACKSPACE } from './types';

describe('createSession', () => {
  it('starts pending, unstarted and empty', () => {
    const s = session('cat');
    expect(s.target).toEqual(['c', 'a', 't']);
    expect(s.status).toEqual(['pending', 'pending', 'pending']);
    expect(s.position).toBe(0);
    expect(s.startedAt).toBeNull();
    expect(getElapsedMs(s, 5000)).toBe(0);
    expect(getProducedText(s)).toBe('');
  });

  it('normalises the target to NFC and drops zero-width spaces', () => {
    const s = session('cafe\u0301\u200B!');
    expect(s.target).toEqual(['c', 'a', 'f', 'é', '!']);
  });

  it('handles an empty target', () => {
    const s = session('');
    expect(s.target).toEqual([]);
    expect(typeText(s, 'a').keystrokes).toBe(0);
  });
});

describe('typing correctly', () => {
  it('advances, marks correct and finishes at the end', () => {
    const s = typeText(session('hi you'), 'hi you', 1000, 200);
    expect(s.status.every((x) => x === 'correct')).toBe(true);
    expect(s.position).toBe(6);
    expect(s.startedAt).toBe(1000);
    expect(s.endedAt).toBe(2000);
    expect(isFinished(s)).toBe(true);
    expect(getProducedText(s)).toBe('hi you');
    expect(s.keystrokes).toBe(6);
    expect(s.correctKeystrokes).toBe(6);
    expect(s.errors).toBe(0);
  });

  it('starts the clock on the first keystroke, not at creation', () => {
    const s = typeText(session('ab'), 'a', 7000);
    expect(s.startedAt).toBe(7000);
    expect(getElapsedMs(s, 7500)).toBe(500);
  });

  it('ignores input after finishing and does not mutate the old state', () => {
    const before = session('a');
    const done = typeText(before, 'a');
    expect(before.position).toBe(0);
    expect(typeText(done, 'zzz', 500)).toBe(done);
  });

  it('ignores "ignore" inputs', () => {
    const s = session('a');
    expect(applyInput(s, { kind: 'ignore' }, 0)).toBe(s);
  });
});

describe('advance mode (speed test)', () => {
  it('records a wrong letter and moves on', () => {
    const s = typeText(session('cat'), 'cut');
    expect(s.status).toEqual(['correct', 'incorrect', 'correct']);
    expect(s.typed).toEqual(['c', 'u', 't']);
    expect(getProducedText(s)).toBe('cut');
    expect(s.errors).toBe(1);
    expect(s.missed).toEqual({ a: 1 });
    expect(s.lastError).toEqual({ position: 1, expected: 'a', typed: 'u', seq: 1 });
    expect(isFinished(s)).toBe(true);
  });

  it('Backspace removes a wrong letter and counts a corrected error', () => {
    let s = typeText(session('cat'), 'cu');
    s = backspace(s, 300);
    expect(s.position).toBe(1);
    expect(s.status[1]).toBe('pending');
    expect(s.correctedErrors).toBe(1);
    s = typeText(s, 'at', 400);
    expect(s.status).toEqual(['correct', 'corrected', 'correct']);
    expect(s.errors).toBe(1);
    expect(isFinished(s)).toBe(true);
  });

  it('Backspace over a correct letter is allowed but is not a corrected error', () => {
    let s = typeText(session('cat'), 'ca');
    s = backspace(s, 300);
    expect(s.position).toBe(1);
    expect(s.correctedErrors).toBe(0);
    expect(s.backspaces).toBe(1);
    s = typeText(s, 'a', 400);
    expect(s.status[1]).toBe('correct');
  });

  it('Backspace at the start does nothing', () => {
    const s = session('cat');
    expect(backspace(s, 0)).toBe(s);
  });

  it('several Backspaces walk back across a space', () => {
    let s = typeText(session('a b'), 'a x');
    expect(isFinished(s)).toBe(true);
    s = session('a bc');
    s = typeText(s, 'a x');
    s = backspace(backspace(s, 400), 500);
    expect(s.position).toBe(1);
    expect(getProducedText(s)).toBe('a');
    expect(s.correctedErrors).toBe(1);
  });
});

describe('block mode (lessons and games)', () => {
  it('waits on a wrong key and counts the miss', () => {
    const s = typeText(session('cat', 'block'), 'cx');
    expect(s.position).toBe(1);
    expect(s.status).toEqual(['correct', 'pending', 'pending']);
    expect(s.errors).toBe(1);
    expect(s.missed).toEqual({ a: 1 });
    expect(s.lastError?.position).toBe(1);
  });

  it('marks a letter "corrected" once it is finally right', () => {
    const s = typeText(session('cat', 'block'), 'cxxat');
    expect(s.status).toEqual(['correct', 'corrected', 'correct']);
    expect(s.errors).toBe(2);
    expect(s.missed).toEqual({ a: 2 });
    expect(s.lastError?.seq).toBe(2);
    expect(isFinished(s)).toBe(true);
  });

  it('ignores Backspace', () => {
    const s = typeText(session('cat', 'block'), 'c');
    expect(backspace(s, 500)).toBe(s);
  });
});

describe('multi-character keystrokes', () => {
  it('compares each code point in order; the keystroke is ok only if all match', () => {
    let s = applyInput(session('abc'), { kind: 'text', text: 'ab' }, 0);
    expect(s.position).toBe(2);
    expect(s.keystrokes).toBe(1);
    expect(s.correctKeystrokes).toBe(1);
    s = applyInput(session('abc'), { kind: 'text', text: 'ax' }, 0);
    expect(s.status).toEqual(['correct', 'incorrect', 'pending']);
    expect(s.correctKeystrokes).toBe(0);
  });

  it('in block mode stops at the first wrong code point', () => {
    const s = applyInput(session('abc', 'block'), { kind: 'text', text: 'axc' }, 0);
    expect(s.position).toBe(1);
  });

  it('stops at the end of the target', () => {
    const s = applyInput(session('ab'), { kind: 'text', text: 'abcd' }, 0);
    expect(s.position).toBe(2);
    expect(isFinished(s)).toBe(true);
  });
});

describe('zero-width space', () => {
  it('is never scored: no error, no keystroke, no movement', () => {
    const s = typeText(session('ab'), 'a');
    const after = applyInput(s, { kind: 'text', text: '\u200B' }, 500);
    expect(after).toBe(s);
  });
});

describe('missed keys by physical code', () => {
  it('counts the key that was pressed by mistake', () => {
    let s = session('ab');
    s = applyEvent(
      s,
      { type: 'key', code: 'KeyS', key: 's', shiftKey: false, timestamp: 0 },
      keyResolver,
    );
    s = applyEvent(
      s,
      { type: 'key', code: 'KeyS', key: 's', shiftKey: false, timestamp: 1 },
      keyResolver,
    );
    expect(s.missedCodes).toEqual({ KeyS: 2 });
    expect(s.missed).toEqual({ a: 1, b: 1 });
  });
});

describe('time limit', () => {
  const timed = () => session('a'.repeat(100), 'advance', { timeLimitMs: 15_000 });

  it('reports remaining time', () => {
    const s = typeText(timed(), 'a', 1000);
    expect(getRemainingMs(s, 6000)).toBe(10_000);
    expect(getRemainingMs(session('a'), 0)).toBeNull();
  });

  it('tick() ends the session when time runs out, at the exact limit', () => {
    let s = typeText(timed(), 'aaa', 1000);
    expect(tick(s, 10_000)).toBe(s);
    s = tick(s, 20_000);
    expect(isFinished(s)).toBe(true);
    expect(s.endedAt).toBe(16_000);
    expect(getElapsedMs(s, 99_999)).toBe(15_000);
  });

  it('a keystroke after the limit is dropped and finishes the session', () => {
    let s = typeText(timed(), 'aa', 0);
    s = applyInput(s, { kind: 'text', text: 'a' }, 15_000);
    expect(s.position).toBe(2);
    expect(isFinished(s)).toBe(true);
  });

  it('tick() before the first keystroke does nothing', () => {
    const s = timed();
    expect(tick(s, 60_000)).toBe(s);
  });
});

describe('pause and resume', () => {
  it('excludes paused time and ignores keys while paused', () => {
    let s = typeText(session('abc'), 'a', 1000);
    s = pause(s, 2000);
    expect(getElapsedMs(s, 9000)).toBe(1000);
    expect(applyInput(s, { kind: 'text', text: 'b' }, 3000)).toBe(s);
    s = resume(s, 5000);
    expect(getElapsedMs(s, 5500)).toBe(1500);
    s = typeText(s, 'b', 6000);
    expect(s.log.map((e) => e.t)).toEqual([0, 2000]);
  });

  it('pause before starting, twice, or after finishing does nothing', () => {
    const fresh = session('ab');
    expect(pause(fresh, 0)).toBe(fresh);
    const paused = pause(typeText(fresh, 'a'), 100);
    expect(pause(paused, 200)).toBe(paused);
    const done = typeText(fresh, 'ab');
    expect(pause(done, 500)).toBe(done);
    expect(resume(fresh, 0)).toBe(fresh);
  });

  it('paused time does not eat into a time limit', () => {
    let s = typeText(session('aaaa', 'advance', { timeLimitMs: 10_000 }), 'a', 0);
    s = pause(s, 5000);
    s = resume(s, 60_000);
    expect(tick(s, 61_000)).toBe(s);
    s = tick(s, 65_000);
    expect(s.endedAt).toBe(65_000);
  });
});

describe('finish', () => {
  it('can end an unstarted session', () => {
    const s = finish(session('ab'), 100);
    expect(isFinished(s)).toBe(true);
    expect(getElapsedMs(s, 999)).toBe(0);
  });

  it('ending while paused ends at the pause', () => {
    let s = typeText(session('abc'), 'a', 1000);
    s = finish(pause(s, 4000), 9000);
    expect(s.endedAt).toBe(4000);
    expect(s.pausedAt).toBeNull();
    expect(finish(s, 10_000)).toBe(s);
  });
});

describe('extendTarget', () => {
  it('appends normalised text with pending status', () => {
    let s = typeText(session('ab'), 'a');
    s = extendTarget(s, ' cd\u200B');
    expect(s.target.join('')).toBe('ab cd');
    expect(s.status.slice(2)).toEqual(['pending', 'pending', 'pending']);
    expect(typeText(s, 'b cd', 100).endedAt).not.toBeNull();
  });

  it('does nothing for empty text or a finished session', () => {
    const s = session('a');
    expect(extendTarget(s, '')).toBe(s);
    const done = typeText(s, 'a');
    expect(extendTarget(done, 'more')).toBe(done);
  });
});

describe('keystroke log', () => {
  it('keeps every keystroke with active time, produced text and correctness', () => {
    let s = typeText(session('cat'), 'cu', 1000, 250);
    s = backspace(s, 1600);
    s = backspace(s, 1700);
    s = typeText(s, 'cat', 2000, 100);
    expect(s.log).toEqual([
      { t: 0, input: 'c', ok: true },
      { t: 250, input: 'u', ok: false },
      { t: 600, input: BACKSPACE, ok: true },
      { t: 700, input: BACKSPACE, ok: false },
      { t: 1000, input: 'c', ok: true },
      { t: 1100, input: 'a', ok: true },
      { t: 1200, input: 't', ok: true },
    ]);
  });
});
