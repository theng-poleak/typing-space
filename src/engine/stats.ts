import { getElapsedMs } from './session';
import type { SessionState } from './types';

export interface TypingStats {
  elapsedMs: number;
  /** Characters in the final text that are right (spaces included). */
  correctChars: number;
  /** Wrong characters still in the final text. */
  incorrectChars: number;
  /** Characters in the final text (right or wrong). */
  typedChars: number;
  keystrokes: number;
  correctKeystrokes: number;
  errors: number;
  correctedErrors: number;
  /** English main number: correctChars ÷ 5 ÷ minutes. */
  wpm: number;
  /** Khmer main number: correct keystrokes per minute. */
  kpm: number;
  /** Khmer secondary number: kpm ÷ 5 ("keystroke WPM"; label it clearly). */
  keystrokeWpm: number;
  /** Correct keystrokes ÷ all keystrokes, 0–100. Null before the first keystroke. */
  rawAccuracy: number | null;
  /** Correct characters ÷ characters in the final text, 0–100. Null if nothing is typed. */
  netAccuracy: number | null;
}

function perMinute(count: number, elapsedMs: number): number {
  return elapsedMs > 0 ? (count * 60_000) / elapsedMs : 0;
}

function percent(part: number, whole: number): number | null {
  return whole > 0 ? (part / whole) * 100 : null;
}

export function getStats(state: SessionState, now: number): TypingStats {
  const elapsedMs = getElapsedMs(state, now);
  let correctChars = 0;
  let incorrectChars = 0;
  for (let i = 0; i < state.position; i += 1) {
    const s = state.status[i];
    if (s === 'correct' || s === 'corrected') correctChars += 1;
    else if (s === 'incorrect') incorrectChars += 1;
  }
  const kpm = perMinute(state.correctKeystrokes, elapsedMs);
  return {
    elapsedMs,
    correctChars,
    incorrectChars,
    typedChars: state.position,
    keystrokes: state.keystrokes,
    correctKeystrokes: state.correctKeystrokes,
    errors: state.errors,
    correctedErrors: state.correctedErrors,
    wpm: perMinute(correctChars, elapsedMs) / 5,
    kpm,
    keystrokeWpm: kpm / 5,
    rawAccuracy: percent(state.correctKeystrokes, state.keystrokes),
    netAccuracy: percent(correctChars, state.position),
  };
}

export interface MissedKey {
  char: string;
  count: number;
}

/** Most-missed expected characters, most first (ties in text order of the character). */
export function getTopMissed(state: SessionState, limit = 5): MissedKey[] {
  return Object.entries(state.missed)
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count || (a.char < b.char ? -1 : a.char > b.char ? 1 : 0))
    .slice(0, limit);
}
