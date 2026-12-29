/**
 * Cluster Builder rules (pure). A round is CLUSTERS Khmer clusters; each is built one key
 * press at a time in stored order (ក, then ្, then រ for ក្រ). Wrong keys wait.
 */
import { toCodePoints } from '../../engine';
import type { ClusterDef } from '../../content';

export const CLUSTERS = 10;

export type ClusterKind = 'stacks' | 'syllables';

export interface BuildState {
  /** The clusters of this round, as code points. */
  targets: readonly (readonly string[])[];
  /** Where each target comes from (for "in the word ..."). */
  sources: readonly ClusterDef[];
  index: number;
  /** Code points of the current target already in place. */
  placed: number;
  keystrokes: number;
  correct: number;
  missed: Readonly<Record<string, number>>;
  wrongCode: string | null;
}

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

export function createBuild(
  list: readonly ClusterDef[],
  kind: ClusterKind,
  random: () => number = Math.random,
): BuildState {
  const sources = shuffle(list, random).slice(0, CLUSTERS);
  return {
    targets: sources.map((c) => toCodePoints(kind === 'stacks' ? c.stack : c.syllable)),
    sources,
    index: 0,
    placed: 0,
    keystrokes: 0,
    correct: 0,
    missed: {},
    wrongCode: null,
  };
}

export function currentTarget(state: BuildState): readonly string[] {
  return state.targets[state.index] ?? [];
}

export function isBuildDone(state: BuildState): boolean {
  return state.index >= state.targets.length;
}

/**
 * One key press. It is right when everything it types comes next in the cluster (a NiDA
 * key that types two code points, like Shift+A for ាំ, places both).
 */
export function placeKey(state: BuildState, text: string, code: string | null): BuildState {
  if (isBuildDone(state)) return state;
  const input = toCodePoints(text);
  if (input.length === 0 || input.every((c) => c === ' ')) return state;
  const target = currentTarget(state);
  const fits = input.every((c, i) => target[state.placed + i] === c);
  const pressed = { ...state, keystrokes: state.keystrokes + 1 };
  if (!fits) {
    const expected = target[state.placed] ?? '';
    return {
      ...pressed,
      missed: { ...state.missed, [expected]: (state.missed[expected] ?? 0) + 1 },
      wrongCode: code,
    };
  }
  const placed = state.placed + input.length;
  const ok = { ...pressed, correct: pressed.correct + 1, wrongCode: null };
  if (placed < target.length) return { ...ok, placed };
  return { ...ok, index: state.index + 1, placed: 0 };
}

export function buildAccuracy(state: BuildState): number {
  return state.keystrokes === 0 ? 100 : (state.correct / state.keystrokes) * 100;
}

/** How a single piece is shown on its tile: marks sit on a dotted circle (◌្). */
export function pieceLabel(char: string): string {
  return /\p{M}/u.test(char) ? `\u25CC${char}` : char;
}
