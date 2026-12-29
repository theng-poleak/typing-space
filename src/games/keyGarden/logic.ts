/**
 * Key Garden rules (pure, no React): a key lights up; pressing it grows a flower; ten
 * flowers finish the garden. A wrong key grows nothing and is counted as a miss.
 */
import type { LayoutKey } from '../../layouts';

export const FLOWERS = 10;

export const KEY_ROWS = {
  home: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL'],
  top: ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'],
  bottom: ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'],
} as const;
export type KeyRow = keyof typeof KEY_ROWS | 'all';

export function keysFor(row: KeyRow): readonly string[] {
  return row === 'all' ? [...KEY_ROWS.home, ...KEY_ROWS.top, ...KEY_ROWS.bottom] : KEY_ROWS[row];
}

export interface GardenState {
  keys: readonly string[];
  /** Physical key to press now. */
  target: string;
  grown: number;
  presses: number;
  correct: number;
  /** Expected character -> times missed. */
  missed: Readonly<Record<string, number>>;
  /** Physical key last pressed by mistake (for the × on the keyboard), if any. */
  wrongCode: string | null;
}

export type Random = () => number;

function pickTarget(keys: readonly string[], previous: string | null, random: Random): string {
  const choices = keys.length > 1 ? keys.filter((k) => k !== previous) : keys;
  return choices[Math.floor(random() * choices.length)] ?? keys[0] ?? 'KeyF';
}

export function createGarden(keys: readonly string[], random: Random = Math.random): GardenState {
  return {
    keys,
    target: pickTarget(keys, null, random),
    grown: 0,
    presses: 0,
    correct: 0,
    missed: {},
    wrongCode: null,
  };
}

export function isGardenDone(state: GardenState): boolean {
  return state.grown >= FLOWERS;
}

/**
 * One key press. `typed` is the text the key produced (through the active layout);
 * `typedCode` is the physical key that typed it, when known.
 */
export function pressKey(
  state: GardenState,
  typed: string,
  typedCode: string | null,
  layout: Readonly<Record<string, LayoutKey>>,
  random: Random = Math.random,
): GardenState {
  if (isGardenDone(state)) return state;
  const expected = layout[state.target]?.normal ?? '';
  const presses = state.presses + 1;
  if (typed === expected) {
    const grown = state.grown + 1;
    return {
      ...state,
      presses,
      correct: state.correct + 1,
      grown,
      wrongCode: null,
      target: grown >= FLOWERS ? state.target : pickTarget(state.keys, state.target, random),
    };
  }
  return {
    ...state,
    presses,
    wrongCode: typedCode,
    missed: { ...state.missed, [expected]: (state.missed[expected] ?? 0) + 1 },
  };
}

/** Correct presses ÷ all presses, 0–100 (null before any press). */
export function gardenAccuracy(state: GardenState): number | null {
  return state.presses === 0 ? null : (state.correct / state.presses) * 100;
}

/** Seconds with one decimal: the Key Garden score (lower is better). */
export function gardenSeconds(ms: number): number {
  return Math.round(ms / 100) / 10;
}
