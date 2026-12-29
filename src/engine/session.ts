import { toCodePoints } from './text';

const WORD_MARK = '\u200B';
import {
  BACKSPACE,
  type CaptureEvent,
  type CharStatus,
  type LogEntry,
  type ResolvedInput,
  type Resolver,
  type SessionOptions,
  type SessionState,
} from './types';

/**
 * The typing engine. Every function is pure: it takes a state and returns a new one.
 * Time is always passed in; nothing here reads a clock.
 */

export function createSession(options: SessionOptions): SessionState {
  const target = toCodePoints(options.target);
  return {
    lang: options.lang,
    errorMode: options.errorMode,
    timeLimitMs: options.timeLimitMs ?? null,
    target,
    typed: target.map(() => null),
    status: target.map((): CharStatus => 'pending'),
    everWrong: target.map(() => false),
    position: 0,
    errors: 0,
    correctedErrors: 0,
    keystrokes: 0,
    correctKeystrokes: 0,
    backspaces: 0,
    missed: {},
    missedCodes: {},
    lastError: null,
    log: [],
    startedAt: null,
    endedAt: null,
    pausedAt: null,
    pausedMs: 0,
  };
}

export function isFinished(state: SessionState): boolean {
  return state.endedAt !== null;
}

export function isPaused(state: SessionState): boolean {
  return state.pausedAt !== null;
}

/** Active (unpaused) milliseconds since the first keystroke, capped at the time limit. */
export function getElapsedMs(state: SessionState, now: number): number {
  if (state.startedAt === null) return 0;
  const end = state.endedAt ?? state.pausedAt ?? now;
  const elapsed = Math.max(0, end - state.startedAt - state.pausedMs);
  return state.timeLimitMs === null ? elapsed : Math.min(elapsed, state.timeLimitMs);
}

export function getRemainingMs(state: SessionState, now: number): number | null {
  if (state.timeLimitMs === null) return null;
  return state.timeLimitMs - getElapsedMs(state, now);
}

function isTimeUp(state: SessionState, now: number): boolean {
  return (
    state.timeLimitMs !== null &&
    state.startedAt !== null &&
    getElapsedMs(state, now) >= state.timeLimitMs
  );
}

/** End the session now (or at the moment the time limit ran out, if that was earlier). */
export function finish(state: SessionState, now: number): SessionState {
  if (isFinished(state)) return state;
  if (state.startedAt === null) return { ...state, endedAt: now, pausedAt: null };
  const end = state.startedAt + state.pausedMs + getElapsedMs(state, now);
  return { ...state, endedAt: end, pausedAt: null };
}

/** Call regularly (e.g. every 100 ms) so a timed session ends even if nobody types. */
export function tick(state: SessionState, now: number): SessionState {
  return !isFinished(state) && !isPaused(state) && isTimeUp(state, now)
    ? finish(state, now)
    : state;
}

export function pause(state: SessionState, now: number): SessionState {
  if (state.startedAt === null || isFinished(state) || isPaused(state)) return state;
  return { ...state, pausedAt: now };
}

export function resume(state: SessionState, now: number): SessionState {
  if (state.pausedAt === null) return state;
  return { ...state, pausedMs: state.pausedMs + Math.max(0, now - state.pausedAt), pausedAt: null };
}

/** Append more target text (timed tests extend the text as the player nears the end). */
export function extendTarget(state: SessionState, more: string): SessionState {
  if (isFinished(state)) return state;
  const extra = toCodePoints(more);
  if (extra.length === 0) return state;
  return {
    ...state,
    target: [...state.target, ...extra],
    typed: [...state.typed, ...extra.map(() => null)],
    status: [...state.status, ...extra.map((): CharStatus => 'pending')],
    everWrong: [...state.everWrong, ...extra.map(() => false)],
  };
}

function activeTime(state: SessionState, timestamp: number): number {
  return state.startedAt === null ? 0 : timestamp - state.startedAt - state.pausedMs;
}

function bump(record: Readonly<Record<string, number>>, key: string): Record<string, number> {
  return { ...record, [key]: (record[key] ?? 0) + 1 };
}

function applyBackspace(state: SessionState, timestamp: number): SessionState {
  // In block mode the cursor only ever sits after correct text, so there is nothing to fix.
  if (state.errorMode === 'block' || state.position === 0) {
    return state;
  }
  const at = state.position - 1;
  const removedError = state.status[at] === 'incorrect';
  const typed = [...state.typed];
  const status = [...state.status];
  typed[at] = null;
  status[at] = 'pending';
  const entry: LogEntry = { t: activeTime(state, timestamp), input: BACKSPACE, ok: removedError };
  return {
    ...state,
    typed,
    status,
    position: at,
    backspaces: state.backspaces + 1,
    correctedErrors: state.correctedErrors + (removedError ? 1 : 0),
    log: [...state.log, entry],
  };
}

function applyText(
  state: SessionState,
  text: string,
  code: string | undefined,
  timestamp: number,
): SessionState {
  // Plain Space on Khmer NiDA types U+200B. Where the text shows a real space, accept it,
  // so beginners are never stuck on a gap (Shift+Space still works too).
  const chars =
    text === WORD_MARK && state.target[state.position] === ' ' ? [' '] : toCodePoints(text);
  // Nothing scorable (e.g. a lone zero-width space): not a keystroke at all.
  if (chars.length === 0 || state.position >= state.target.length) return state;

  const startedAt = state.startedAt ?? timestamp;
  const typed = [...state.typed];
  const status = [...state.status];
  const everWrong = [...state.everWrong];
  let { position, errors, missed, missedCodes, lastError } = state;
  let ok = true;

  for (const char of chars) {
    const expected = state.target[position];
    if (expected === undefined) break;
    if (char === expected) {
      typed[position] = char;
      status[position] = everWrong[position] ? 'corrected' : 'correct';
      position += 1;
      continue;
    }
    ok = false;
    errors += 1;
    everWrong[position] = true;
    missed = bump(missed, expected);
    lastError = { position, expected, typed: char, seq: errors };
    if (state.errorMode === 'block') break;
    typed[position] = char;
    status[position] = 'incorrect';
    position += 1;
  }
  if (!ok && code !== undefined) missedCodes = bump(missedCodes, code);

  const started = { ...state, startedAt };
  const entry: LogEntry = { t: activeTime(started, timestamp), input: text, ok };
  return {
    ...started,
    typed,
    status,
    everWrong,
    position,
    errors,
    missed,
    missedCodes,
    lastError,
    keystrokes: state.keystrokes + 1,
    correctKeystrokes: state.correctKeystrokes + (ok ? 1 : 0),
    log: [...state.log, entry],
    endedAt: position >= state.target.length ? timestamp : null,
  };
}

/** Apply one resolved input at the given time. */
export function applyInput(
  state: SessionState,
  input: ResolvedInput,
  timestamp: number,
): SessionState {
  if (isFinished(state) || isPaused(state)) return state;
  if (isTimeUp(state, timestamp)) return finish(state, timestamp);
  switch (input.kind) {
    case 'ignore':
      return state;
    case 'backspace':
      return applyBackspace(state, timestamp);
    case 'text':
      return applyText(state, input.text, input.code, timestamp);
  }
}

/** Convenience: resolve a capture event and apply it. */
export function applyEvent(
  state: SessionState,
  event: CaptureEvent,
  resolver: Resolver,
): SessionState {
  return applyInput(state, resolver(event), event.timestamp);
}

/** The text the player has produced so far. */
export function getProducedText(state: SessionState): string {
  return state.typed.slice(0, state.position).join('');
}
