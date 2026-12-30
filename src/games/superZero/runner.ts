/**
 * SuperZero runner: pure logic, no React or DOM, time always passed in (ms of play time).
 *
 * The hero moves forward only while the player types right keys: speed comes from the
 * right keys in the last SPEED_WINDOW_MS. Gaps in the floor are jumped automatically (the
 * jump never fails, it is only faster when typing is faster). A ghost blocks the road until
 * its word is typed; then the hero attacks and runs on. The world is built ahead of the
 * hero as it goes, so the road never ends.
 */

export type Difficulty = 'easy' | 'normal' | 'hard';

export interface Gap {
  x0: number;
  x1: number;
}

export interface Enemy {
  id: number;
  x: number;
  word: string;
  /** Play time when it was beaten, or null while it still blocks the road. */
  beatenAt: number | null;
}

export interface Jump {
  start: number;
  fromX: number;
  toX: number;
  ms: number;
}

export interface RunnerState {
  heroX: number;
  jump: Jump | null;
  /** Play times of recent right keys (for speed). */
  keyTimes: number[];
  /** Words to type while the road is clear; the first is the current one. */
  road: string[];
  /** Code points of the current word typed so far. */
  typed: number;
  enemies: Enemy[];
  /** The ghost whose word is being typed. A ghost takes over only between words. */
  engaged: number | null;
  gaps: Gap[];
  /** World is built up to here. */
  builtTo: number;
  nextId: number;
  rightKeys: number;
  wrongKeys: number;
  /** Right characters typed (for WPM). */
  rightChars: number;
  wordsTyped: number;
  beaten: number;
  /** Play time of the last attack (for the attack animation). */
  attackAt: number | null;
  missed: Record<string, number>;
  wrongCode: string | null;
  lastT: number;
}

export interface Settings {
  difficulty: Difficulty;
  /** Words to pick from (already filtered for the player's language). */
  words: readonly string[];
  rng: () => number;
}

/** World units are px of the 960 × 400 stage. */
export const HERO_SCREEN_X = 220;
export const VIEW_W = 960;
export const PX_PER_KEY = 34;
export const MAX_SPEED = 300;
export const RUN_SPEED = 110;
export const SPEED_WINDOW_MS = 1500;
/** The hero stops this far in front of a ghost. */
export const STOP_DIST = 110;
/** A ghost's word becomes the one to type from this far away. */
export const ENGAGE_DIST = 260;
const MIN_JUMP_SPEED = 160;
const FOOT = 30;
const ATTACK_MS = 420;
const BUILD_AHEAD = VIEW_W * 2;
const ROAD_WORDS = 4;

const TUNING: Record<
  Difficulty,
  { enemyChance: number; gapChance: number; gap: [number, number]; maxLen: number }
> = {
  easy: { enemyChance: 0.35, gapChance: 0.35, gap: [80, 110], maxLen: 4 },
  normal: { enemyChance: 0.5, gapChance: 0.45, gap: [100, 140], maxLen: 6 },
  hard: { enemyChance: 0.65, gapChance: 0.55, gap: [120, 170], maxLen: 99 },
};

export const codePoints = (s: string): string[] => Array.from(s.normalize('NFC'));

function pick(settings: Settings): string {
  const max = TUNING[settings.difficulty].maxLen;
  const pool = settings.words.filter((w) => codePoints(w).length <= max);
  const list = pool.length > 0 ? pool : settings.words;
  return list[Math.floor(settings.rng() * list.length)] ?? '';
}

const between = (rng: () => number, [a, b]: [number, number]) => a + rng() * (b - a);

/** Build floor, gaps and ghosts until `to`. Each chunk: a stretch of floor, maybe a ghost on
 * it, then maybe a gap. The first screen is always clear. */
function build(state: RunnerState, to: number, settings: Settings): RunnerState {
  const tune = TUNING[settings.difficulty];
  let x = state.builtTo;
  let id = state.nextId;
  const gaps = [...state.gaps];
  const enemies = [...state.enemies];
  while (x < to) {
    const floor = 520 + settings.rng() * 520;
    if (x > VIEW_W && settings.rng() < tune.enemyChance) {
      enemies.push({ id, x: x + floor * 0.55, word: pick(settings), beatenAt: null });
      id += 1;
    }
    x += floor;
    if (x > VIEW_W && settings.rng() < tune.gapChance) {
      const w = between(settings.rng, tune.gap);
      gaps.push({ x0: x, x1: x + w });
      x += w;
    }
  }
  return { ...state, builtTo: x, nextId: id, gaps, enemies };
}

export function createRunner(settings: Settings): RunnerState {
  const empty: RunnerState = {
    heroX: 0,
    jump: null,
    keyTimes: [],
    road: Array.from({ length: ROAD_WORDS }, () => pick(settings)),
    typed: 0,
    enemies: [],
    engaged: null,
    gaps: [],
    builtTo: 0,
    nextId: 1,
    rightKeys: 0,
    wrongKeys: 0,
    rightChars: 0,
    wordsTyped: 0,
    beaten: 0,
    attackAt: null,
    missed: {},
    wrongCode: null,
    lastT: 0,
  };
  return build(empty, BUILD_AHEAD, settings);
}

/** Forward speed in px/s from the right keys in the last moment. */
export function speedAt(state: RunnerState, t: number): number {
  const recent = state.keyTimes.filter((k) => t - k <= SPEED_WINDOW_MS).length;
  return Math.min(MAX_SPEED, (recent / (SPEED_WINDOW_MS / 1000)) * PX_PER_KEY);
}

/** The nearest ghost not beaten yet within ENGAGE_DIST ahead (it may not be engaged yet). */
export function nearEnemy(state: RunnerState): Enemy | null {
  let best: Enemy | null = null;
  for (const e of state.enemies) {
    if (e.beatenAt !== null || e.x < state.heroX) continue;
    if (e.x - state.heroX <= ENGAGE_DIST && (!best || e.x < best.x)) best = e;
  }
  return best;
}

/** The ghost whose word is being typed, if any. */
export function activeEnemy(state: RunnerState): Enemy | null {
  return state.enemies.find((e) => e.id === state.engaged && e.beatenAt === null) ?? null;
}

/** The word to type now: the engaged ghost's word, else the road's. */
export function currentWord(state: RunnerState): string {
  return activeEnemy(state)?.word ?? state.road[0] ?? '';
}

/** Between words, the nearest ghost in range takes over the word to type. */
function engage(state: RunnerState): RunnerState {
  if (state.engaged !== null || state.typed > 0) return state;
  const near = nearEnemy(state);
  return near ? { ...state, engaged: near.id } : state;
}

export function heroY(state: RunnerState, t: number): number {
  const j = state.jump;
  if (!j) return 0;
  const p = Math.min(1, (t - j.start) / j.ms);
  return 4 * p * (1 - p);
}

export type Pose = 'stand' | 'walk' | 'run' | 'jump' | 'attack';

export function poseAt(state: RunnerState, t: number): Pose {
  if (state.jump) return 'jump';
  if (state.attackAt !== null && t - state.attackAt < ATTACK_MS) return 'attack';
  const v = speedAt(state, t);
  if (v <= 0) return 'stand';
  return v >= RUN_SPEED ? 'run' : 'walk';
}

/** Move the hero to play time t: run, stop at ghosts, jump gaps; build more world. */
export function advance(state: RunnerState, t: number, settings: Settings): RunnerState {
  const dt = Math.max(0, t - state.lastT) / 1000;
  let { heroX, jump } = state;
  if (jump) {
    const p = Math.min(1, (t - jump.start) / jump.ms);
    heroX = jump.fromX + (jump.toX - jump.fromX) * p;
    if (p >= 1) jump = null;
  } else {
    const v = speedAt(state, t);
    let next = heroX + v * dt;
    const enemy = state.enemies.find(
      (e) => e.beatenAt === null && e.x >= heroX && e.x - STOP_DIST < next,
    );
    if (enemy) next = Math.max(heroX, enemy.x - STOP_DIST);
    const gap = state.gaps.find((g) => g.x0 - FOOT >= heroX && g.x0 - FOOT < next);
    if (gap && v > 0) {
      const fromX = gap.x0 - FOOT;
      const toX = gap.x1 + FOOT;
      const ms = Math.min(900, Math.max(350, ((toX - fromX) / Math.max(v, MIN_JUMP_SPEED)) * 1000));
      jump = { start: t, fromX, toX, ms };
      next = fromX;
    }
    heroX = next;
  }
  const keyTimes = state.keyTimes.filter((k) => t - k <= SPEED_WINDOW_MS);
  // Forget world far behind the hero.
  const behind = heroX - VIEW_W;
  let moved: RunnerState = {
    ...state,
    heroX,
    jump,
    keyTimes,
    lastT: t,
    gaps: state.gaps.filter((g) => g.x1 > behind),
    enemies: state.enemies.filter((e) => e.x > behind),
  };
  if (moved.builtTo < heroX + BUILD_AHEAD) moved = build(moved, heroX + BUILD_AHEAD, settings);
  return engage(moved);
}

/** One key press that typed `text` (one or more code points). */
/** Every word ends with a Space, like real typing. */
export const SPACE = ' ';

/** The keys to type for the current word: its letters, then Space. */
export function currentKeys(state: RunnerState): string[] {
  return [...codePoints(currentWord(state)), SPACE];
}

/** On the Khmer NiDA keyboard Space types U+200B; it counts as the Space after a word. */
const asSpace = (c: string) => (c === '\u200B' || c === '\u00A0' ? SPACE : c);

export function typeKey(
  state: RunnerState,
  text: string,
  code: string | null,
  t: number,
  settings: Settings,
): RunnerState {
  const word = currentKeys(state);
  const got = codePoints(text).map(asSpace);
  const want = word.slice(state.typed, state.typed + got.length);
  const ok = got.length > 0 && got.every((c, i) => c === want[i]);
  if (!ok) {
    const expected = word[state.typed] ?? '';
    return {
      ...state,
      wrongKeys: state.wrongKeys + 1,
      wrongCode: code,
      missed: expected
        ? { ...state.missed, [expected]: (state.missed[expected] ?? 0) + 1 }
        : state.missed,
    };
  }
  const typed = state.typed + got.length;
  const base: RunnerState = {
    ...state,
    typed,
    rightKeys: state.rightKeys + 1,
    rightChars: state.rightChars + got.length,
    keyTimes: [...state.keyTimes, t],
    wrongCode: null,
  };
  if (typed < word.length) return base;

  const enemy = activeEnemy(state);
  if (enemy) {
    return {
      ...base,
      typed: 0,
      engaged: null,
      beaten: state.beaten + 1,
      attackAt: t,
      enemies: state.enemies.map((e) => (e.id === enemy.id ? { ...e, beatenAt: t } : e)),
    };
  }
  return engage({
    ...base,
    typed: 0,
    wordsTyped: state.wordsTyped + 1,
    road: [...state.road.slice(1), pick(settings)],
  });
}

/** Words per minute: right characters ÷ 5 per minute of play. */
export function wpm(state: RunnerState, elapsedMs: number): number {
  return elapsedMs > 0 ? state.rightChars / 5 / (elapsedMs / 60000) : 0;
}

/** Distance in metres (50 px = 1 m), the score. */
export const metres = (state: RunnerState): number => Math.floor(state.heroX / 50);
