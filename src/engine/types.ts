import type { Lang } from '../lib/lang';

export type { Lang };

/** A physical key press, as reported by the capture layer. */
export interface KeyEvent {
  /** Physical key, e.g. "KeyA", "Space" (KeyboardEvent.code). */
  code: string;
  /** Character or key name the OS produced, e.g. "a", "A", "Backspace" (KeyboardEvent.key). */
  key: string;
  shiftKey: boolean;
  /** True when the OS repeats a held-down key. */
  repeat?: boolean;
  /** Milliseconds from an injected clock. The engine never reads the time itself. */
  timestamp: number;
}

/**
 * What the capture layer emits.
 * - `key`: a keydown (used by the built-in layouts, which map physical keys themselves)
 * - `text`: text committed by the system keyboard / IME (used by "system keyboard" mode)
 * - `delete`: a delete-backward from the input element (system keyboard mode)
 */
export type CaptureEvent =
  | ({ type: 'key' } & KeyEvent)
  | { type: 'text'; text: string; timestamp: number }
  | { type: 'delete'; timestamp: number };

/** A resolver's verdict on one capture event. */
export type ResolvedInput =
  { kind: 'text'; text: string; code?: string } | { kind: 'backspace' } | { kind: 'ignore' };

export type Resolver = (event: CaptureEvent) => ResolvedInput;

/**
 * - `advance`: a wrong character is recorded and the cursor moves on; Backspace fixes it
 *   (speed test).
 * - `block`: the cursor waits until the right key is pressed; the letter shakes
 *   (lessons and games).
 */
export type ErrorMode = 'advance' | 'block';

/** `corrected` = correct now, but was typed wrong at least once. */
export type CharStatus = 'pending' | 'correct' | 'incorrect' | 'corrected';

/** Marks a Backspace in the keystroke log. */
export const BACKSPACE = '\b';

/** One keystroke, compact enough to store hundreds of them for Ghost Race. */
export interface LogEntry {
  /** Active milliseconds since the first keystroke (paused time excluded). */
  t: number;
  /** Text the keystroke produced, or BACKSPACE. */
  input: string;
  /** Text: every character matched. Backspace: it removed a wrong character. */
  ok: boolean;
}

export interface SessionOptions {
  target: string;
  lang: Lang;
  errorMode: ErrorMode;
  /** Optional time limit (timed speed test). Typing stops counting once it is reached. */
  timeLimitMs?: number;
}

export interface LastError {
  position: number;
  expected: string;
  typed: string;
  /** Increments on every error, so the UI can re-trigger a shake animation. */
  seq: number;
}

export interface SessionState {
  readonly lang: Lang;
  readonly errorMode: ErrorMode;
  readonly timeLimitMs: number | null;
  /** Target text as NFC code points, with ignorable characters removed. */
  readonly target: readonly string[];
  /** What was typed at each position (only differs from target on errors). */
  readonly typed: readonly (string | null)[];
  readonly status: readonly CharStatus[];
  readonly everWrong: readonly boolean[];
  readonly position: number;
  /** Every wrong character typed, including ones later fixed. */
  readonly errors: number;
  /** Wrong characters removed with Backspace. */
  readonly correctedErrors: number;
  /** Text-producing keystrokes (Backspace not included). */
  readonly keystrokes: number;
  readonly correctKeystrokes: number;
  readonly backspaces: number;
  /** Expected character -> times it was missed. */
  readonly missed: Readonly<Record<string, number>>;
  /** Physical key code -> times it was pressed when it was the wrong key. */
  readonly missedCodes: Readonly<Record<string, number>>;
  readonly lastError: LastError | null;
  readonly log: readonly LogEntry[];
  readonly startedAt: number | null;
  readonly endedAt: number | null;
  readonly pausedAt: number | null;
  readonly pausedMs: number;
}
