import { applyInput, createSession } from './session';
import type { ErrorMode, SessionOptions, SessionState } from './types';

export function session(
  target: string,
  errorMode: ErrorMode = 'advance',
  extra: Partial<SessionOptions> = {},
): SessionState {
  return createSession({ target, lang: 'en', errorMode, ...extra });
}

/** Type each code point of `text`, one keystroke every `step` ms starting at `start`. */
export function typeText(state: SessionState, text: string, start = 0, step = 100): SessionState {
  let s = state;
  Array.from(text).forEach((char, i) => {
    s = applyInput(s, { kind: 'text', text: char }, start + i * step);
  });
  return s;
}

export function backspace(state: SessionState, timestamp: number): SessionState {
  return applyInput(state, { kind: 'backspace' }, timestamp);
}
