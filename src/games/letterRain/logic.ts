/** Letter Rain rules (pure): letters fall; type each before it lands; it gets faster. */

export const LIVES = 3;
/** Every this many letters caught, the rain speeds up one step. */
export const CATCHES_PER_STEP = 8;

export interface Drop {
  id: number;
  char: string;
  /** Across the sky, 0–1. */
  x: number;
  bornAt: number;
  fallMs: number;
}

export interface RainState {
  drops: Drop[];
  nextId: number;
  nextAt: number;
  caught: number;
  landed: number;
  lives: number;
  keys: number;
  correct: number;
  /** Letter -> times it was missed (landed, or a wrong key while it was lowest). */
  missed: Record<string, number>;
  wrongCode: string | null;
}

export function createRain(): RainState {
  return {
    drops: [],
    nextId: 1,
    nextAt: 0,
    caught: 0,
    landed: 0,
    lives: LIVES,
    keys: 0,
    correct: 0,
    missed: {},
    wrongCode: null,
  };
}

export function stepOf(caught: number): number {
  return Math.floor(caught / CATCHES_PER_STEP);
}
/** Time between new letters: 1.7 s, getting shorter, never under 0.6 s. */
export function spawnEvery(step: number): number {
  return Math.max(600, Math.round(1700 * 0.88 ** step));
}
/** Time a letter takes to fall: 6.5 s, getting shorter, never under 2.6 s. */
export function fallTime(step: number): number {
  return Math.max(2600, Math.round(6500 * 0.9 ** step));
}

/** How far down a drop is, 0 (top) to 1 (ground). */
export function heightOf(drop: Drop, now: number): number {
  return Math.min(1, Math.max(0, (now - drop.bornAt) / drop.fallMs));
}

/** The drop closest to the ground (the one to type first), if any. */
export function lowest(state: RainState, now: number): Drop | null {
  let best: Drop | null = null;
  for (const d of state.drops) {
    if (!best || heightOf(d, now) > heightOf(best, now)) best = d;
  }
  return best;
}

const bump = (missed: Record<string, number>, char: string) => ({
  ...missed,
  [char]: (missed[char] ?? 0) + 1,
});

/** Move time on: letters that reached the ground cost a life; new letters start falling. */
export function advance(
  state: RainState,
  now: number,
  chars: readonly string[],
  random: () => number,
): RainState {
  if (state.lives <= 0) return state;
  let { lives, landed, missed, nextAt, nextId } = state;
  const drops: Drop[] = [];
  for (const d of state.drops) {
    if (now - d.bornAt >= d.fallMs) {
      lives -= 1;
      landed += 1;
      missed = bump(missed, d.char);
    } else {
      drops.push(d);
    }
  }
  const step = stepOf(state.caught);
  while (lives > 0 && now >= nextAt && chars.length > 0) {
    const char = chars[Math.floor(random() * chars.length)] ?? chars[0] ?? '';
    drops.push({
      id: nextId,
      char,
      x: 0.08 + random() * 0.84,
      bornAt: nextAt,
      fallMs: fallTime(step),
    });
    nextId += 1;
    nextAt += spawnEvery(step);
  }
  if (lives === state.lives && drops.length === state.drops.length && nextId === state.nextId) {
    return state;
  }
  return { ...state, drops, lives: Math.max(0, lives), landed, missed, nextAt, nextId };
}

/** A typed letter catches the lowest falling drop with that letter; otherwise it's a miss. */
export function typeKey(
  state: RainState,
  text: string,
  code: string | null,
  now: number,
): RainState {
  if (state.lives <= 0) return state;
  let target: Drop | null = null;
  for (const d of state.drops) {
    if (d.char !== text) continue;
    if (!target || heightOf(d, now) > heightOf(target, now)) target = d;
  }
  if (target) {
    const id = target.id;
    return {
      ...state,
      drops: state.drops.filter((d) => d.id !== id),
      caught: state.caught + 1,
      keys: state.keys + 1,
      correct: state.correct + 1,
      wrongCode: null,
    };
  }
  const low = lowest(state, now);
  return {
    ...state,
    keys: state.keys + 1,
    wrongCode: code,
    missed: low ? bump(state.missed, low.char) : state.missed,
  };
}

export function isOver(state: RainState): boolean {
  return state.lives <= 0;
}

export function rainAccuracy(state: RainState): number | null {
  return state.keys > 0 ? (state.correct / state.keys) * 100 : null;
}
