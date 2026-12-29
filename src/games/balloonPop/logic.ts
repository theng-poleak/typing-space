/**
 * Balloon Pop rules (pure: no React, no DOM, time always passed in).
 *
 * Balloons follow a fixed schedule: balloon i rises from `i * every` ms and flies away
 * `life` ms later. Which balloons are on screen is worked out from the time, so the screen
 * only needs the clock; typing changes the state (popped balloons, score, combo).
 */
import { toCodePoints } from '../../engine';

export const ROUND_MS = 60_000;
export const LANES = 4;

export type BalloonSpeed = 'slow' | 'normal';

export const SPEEDS: Record<BalloonSpeed, { every: number; life: number }> = {
  // LANES * every > life, so a lane is always free when its next balloon starts.
  slow: { every: 2400, life: 9000 },
  normal: { every: 1800, life: 7000 },
};

export interface Balloon {
  id: number;
  word: string;
  /** The word as code points (NFC), compared one key press at a time. */
  chars: readonly string[];
  lane: number;
  start: number;
}

export interface BalloonState {
  schedule: readonly Balloon[];
  life: number;
  popped: ReadonlySet<number>;
  /** The balloon being typed, and how many of its code points are typed. */
  targetId: number | null;
  typed: number;
  score: number;
  combo: number;
  bestCombo: number;
  escaped: number;
  /** Escapes are counted up to this time. */
  settledAt: number;
  keystrokes: number;
  correct: number;
  /** Expected character -> times missed. */
  missed: Readonly<Record<string, number>>;
  wrongCode: string | null;
}

/** Fisher–Yates with an injected random source (tests pass a fixed one). */
function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

export function createBalloons(
  words: readonly string[],
  speed: BalloonSpeed,
  random: () => number = Math.random,
): BalloonState {
  const { every, life } = SPEEDS[speed];
  const count = Math.ceil(ROUND_MS / every);
  const pool = words.filter((w) => toCodePoints(w).length > 0);
  const schedule: Balloon[] = [];
  let deck: string[] = [];
  const lanes = shuffle([...Array(LANES).keys()], random);
  for (let i = 0; i < count && pool.length > 0; i += 1) {
    if (deck.length === 0) deck = shuffle(pool, random);
    const word = deck.pop() ?? '';
    schedule.push({
      id: i,
      word,
      chars: toCodePoints(word),
      lane: lanes[i % LANES] ?? 0,
      start: i * every,
    });
  }
  return {
    schedule,
    life,
    popped: new Set(),
    targetId: null,
    typed: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    escaped: 0,
    settledAt: 0,
    keystrokes: 0,
    correct: 0,
    missed: {},
    wrongCode: null,
  };
}

/** How far up a balloon is at `now`: 0 = just rising, 1 = flying away. */
export function heightOf(balloon: Balloon, life: number, now: number): number {
  return Math.min(1, Math.max(0, (now - balloon.start) / life));
}

/** Balloons in the air at `now`, oldest (highest) first. */
export function visibleBalloons(state: BalloonState, now: number): Balloon[] {
  return state.schedule.filter(
    (b) => b.start <= now && now < b.start + state.life && !state.popped.has(b.id),
  );
}

/** Points multiplier for the current combo (pops in a row). */
export function multiplier(combo: number): number {
  if (combo >= 10) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

/** Count balloons that flew away since the last check; any escape ends the combo. */
export function settle(state: BalloonState, now: number): BalloonState {
  const gone = state.schedule.filter((b) => {
    const end = b.start + state.life;
    return end > state.settledAt && end <= now && !state.popped.has(b.id);
  });
  if (gone.length === 0) return { ...state, settledAt: Math.max(state.settledAt, now) };
  const lostTarget = gone.some((b) => b.id === state.targetId);
  return {
    ...state,
    settledAt: now,
    escaped: state.escaped + gone.length,
    combo: 0,
    targetId: lostTarget ? null : state.targetId,
    typed: lostTarget ? 0 : state.typed,
  };
}

function bump(missed: Readonly<Record<string, number>>, char: string) {
  return { ...missed, [char]: (missed[char] ?? 0) + 1 };
}

function startsWithAt(chars: readonly string[], at: number, typed: readonly string[]) {
  return typed.every((c, i) => chars[at + i] === c);
}

/**
 * One key press. With no word chosen, the first key picks the oldest balloon whose word
 * starts with it. A wrong key is a miss and ends the combo; the word stays chosen.
 */
export function typeKey(
  before: BalloonState,
  text: string,
  code: string | null,
  now: number,
): BalloonState {
  const input = toCodePoints(text).filter((c) => c !== ' ');
  if (input.length === 0) return before; // Space and the Khmer word mark do nothing
  const state = settle(before, now);
  const pressed = { ...state, keystrokes: state.keystrokes + 1 };
  const target =
    state.targetId === null
      ? visibleBalloons(state, now).find((b) => startsWithAt(b.chars, 0, input))
      : state.schedule.find((b) => b.id === state.targetId);
  const at = state.targetId === null ? 0 : state.typed;

  if (!target || !startsWithAt(target.chars, at, input)) {
    const expected = target?.chars[at] ?? input[0] ?? '';
    return { ...pressed, combo: 0, missed: bump(state.missed, expected), wrongCode: code };
  }

  const typed = at + input.length;
  const ok = { ...pressed, correct: pressed.correct + 1, wrongCode: null };
  if (typed < target.chars.length) return { ...ok, targetId: target.id, typed };

  const combo = state.combo + 1;
  return {
    ...ok,
    popped: new Set([...state.popped, target.id]),
    targetId: null,
    typed: 0,
    combo,
    bestCombo: Math.max(state.bestCombo, combo),
    score: state.score + target.chars.length * multiplier(combo),
  };
}

/** Backspace lets go of the chosen word (no penalty). */
export function letGo(state: BalloonState): BalloonState {
  return { ...state, targetId: null, typed: 0, wrongCode: null };
}

export function balloonAccuracy(state: BalloonState): number {
  return state.keystrokes === 0 ? 100 : (state.correct / state.keystrokes) * 100;
}
