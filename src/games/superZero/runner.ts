/**
 * SuperZero runner: pure logic, no React or DOM, time always passed in (ms of play time).
 *
 * The hero moves forward only while the player types right keys: speed comes from the
 * right keys in the last SPEED_WINDOW_MS. Pits, traps and raised roads are jumped
 * automatically (a jump never fails, it is only faster when typing is faster). While the
 * road is clear the player types single letters to run; a ghost blocks the road until
 * its word is typed; then the hero attacks and runs on. The world is built ahead of the
 * hero as it goes, so the road never ends.
 */

export type Difficulty = 'easy' | 'normal' | 'hard';

export type TrapKind = 'spikes' | 'saw' | 'fire' | 'acid' | 'beartrap';
export const TRAP_KINDS: readonly TrapKind[] = ['spikes', 'saw', 'fire', 'acid', 'beartrap'];

/** Something on the road to jump over: a pit in the floor, or a trap on it. */
export interface Gap {
  x0: number;
  x1: number;
  kind: 'pit' | TrapKind;
}

/** A raised stretch of road, LEDGE_H above the floor: jumped up onto, then down from. */
export interface Ledge {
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
  /** Ground height (px above the floor) at the start and at the end. */
  y0: number;
  y1: number;
  ms: number;
}

export interface RunnerState {
  heroX: number;
  jump: Jump | null;
  /** Play times of recent right keys (for speed). */
  keyTimes: number[];
  /** Letters to type while the road is clear; the first is the current one. */
  road: string[];
  /** Code points of the current word typed so far. */
  typed: number;
  enemies: Enemy[];
  /** The ghost whose word is being typed. A ghost takes over only between words. */
  engaged: number | null;
  gaps: Gap[];
  ledges: Ledge[];
  /** World is built up to here. */
  builtTo: number;
  nextId: number;
  rightKeys: number;
  wrongKeys: number;
  /** Right characters typed (for WPM). */
  rightChars: number;
  /** Road letters typed. */
  letters: number;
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
/** Height of a raised road, and of a jump's arc, in px. */
export const LEDGE_H = 64;
export const JUMP_PX = 110;
const MIN_JUMP_SPEED = 160;
const FOOT = 30;
const ATTACK_MS = 420;
const BUILD_AHEAD = VIEW_W * 2;
const ROAD_LETTERS = 6;

interface Tuning {
  enemyChance: number;
  /** Chances, after each stretch of floor, of a pit, a trap or a raised road. */
  pitChance: number;
  trapChance: number;
  ledgeChance: number;
  gap: [number, number];
  maxLen: number;
}

const TUNING: Record<Difficulty, Tuning> = {
  easy: {
    enemyChance: 0.35,
    pitChance: 0.2,
    trapChance: 0.25,
    ledgeChance: 0.25,
    gap: [80, 110],
    maxLen: 4,
  },
  normal: {
    enemyChance: 0.5,
    pitChance: 0.25,
    trapChance: 0.3,
    ledgeChance: 0.25,
    gap: [100, 140],
    maxLen: 6,
  },
  hard: {
    enemyChance: 0.65,
    pitChance: 0.3,
    trapChance: 0.35,
    ledgeChance: 0.25,
    gap: [120, 170],
    maxLen: 99,
  },
};
const TRAP_W = 100;

export const codePoints = (s: string): string[] => Array.from(s.normalize('NFC'));

function pick(settings: Settings): string {
  const max = TUNING[settings.difficulty].maxLen;
  const pool = settings.words.filter((w) => codePoints(w).length <= max);
  const list = pool.length > 0 ? pool : settings.words;
  return list[Math.floor(settings.rng() * list.length)] ?? '';
}

/** A letter for the road: one key's worth, taken from the words taught so far (so only
 * taught keys come up). Marks (Khmer vowel signs, coeng) are left out: they need a base. */
function pickLetter(settings: Settings): string {
  for (let tries = 0; tries < 20; tries += 1) {
    const word = settings.words[Math.floor(settings.rng() * settings.words.length)] ?? '';
    const cps = codePoints(word).filter((c) => /^\p{L}$/u.test(c));
    const c = cps[Math.floor(settings.rng() * cps.length)];
    if (c) return c.toLowerCase();
  }
  return 'a';
}

const between = (rng: () => number, [a, b]: [number, number]) => a + rng() * (b - a);

/** Build floor, pits, traps, raised roads and ghosts until `to`. Each chunk: a stretch of
 * floor, maybe a ghost on it, then maybe a pit, a trap or a raised road. The first screen
 * is always clear. */
function build(state: RunnerState, to: number, settings: Settings): RunnerState {
  const tune = TUNING[settings.difficulty];
  let x = state.builtTo;
  let id = state.nextId;
  const gaps = [...state.gaps];
  const ledges = [...state.ledges];
  const enemies = [...state.enemies];
  while (x < to) {
    const floor = 520 + settings.rng() * 520;
    if (x > VIEW_W && settings.rng() < tune.enemyChance) {
      enemies.push({ id, x: x + floor * 0.55, word: pick(settings), beatenAt: null });
      id += 1;
    }
    x += floor;
    if (x <= VIEW_W) continue;
    const roll = settings.rng();
    if (roll < tune.pitChance) {
      const w = between(settings.rng, tune.gap);
      gaps.push({ x0: x, x1: x + w, kind: 'pit' });
      x += w;
    } else if (roll < tune.pitChance + tune.trapChance) {
      const kind = TRAP_KINDS[Math.floor(settings.rng() * TRAP_KINDS.length)] ?? 'spikes';
      gaps.push({ x0: x, x1: x + TRAP_W, kind });
      x += TRAP_W;
    } else if (roll < tune.pitChance + tune.trapChance + tune.ledgeChance) {
      const len = 360 + settings.rng() * 320;
      ledges.push({ x0: x, x1: x + len });
      x += len;
    }
  }
  return { ...state, builtTo: x, nextId: id, gaps, ledges, enemies };
}

export function createRunner(settings: Settings): RunnerState {
  const empty: RunnerState = {
    heroX: 0,
    jump: null,
    keyTimes: [],
    road: Array.from({ length: ROAD_LETTERS }, () => pickLetter(settings)),
    typed: 0,
    enemies: [],
    engaged: null,
    gaps: [],
    ledges: [],
    builtTo: 0,
    nextId: 1,
    rightKeys: 0,
    wrongKeys: 0,
    rightChars: 0,
    letters: 0,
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

/** What to type now: the engaged ghost's word, else the road's next letter. */
export function currentWord(state: RunnerState): string {
  return activeEnemy(state)?.word ?? state.road[0] ?? '';
}

/** Between words, the nearest ghost in range takes over the word to type. */
function engage(state: RunnerState): RunnerState {
  if (state.engaged !== null || state.typed > 0) return state;
  const near = nearEnemy(state);
  return near ? { ...state, engaged: near.id } : state;
}

/** Height of the road at x: LEDGE_H on a raised road, else 0. */
export function groundAt(state: RunnerState, x: number): number {
  return state.ledges.some((l) => x >= l.x0 && x < l.x1) ? LEDGE_H : 0;
}

/** The hero's feet, in px above the floor: the road's height, plus the arc of a jump. */
export function heroY(state: RunnerState, t: number): number {
  const j = state.jump;
  if (!j) return groundAt(state, state.heroX);
  const p = Math.min(1, (t - j.start) / j.ms);
  return j.y0 + (j.y1 - j.y0) * p + JUMP_PX * 4 * p * (1 - p);
}

interface JumpSpot {
  at: number;
  to: number;
  y0: number;
  y1: number;
}

/** Where jumps start: before each pit and trap, and at both ends of each raised road. */
function jumpSpots(state: RunnerState): JumpSpot[] {
  const spots: JumpSpot[] = state.gaps.map((g) => ({
    at: g.x0 - FOOT,
    to: g.x1 + FOOT,
    y0: 0,
    y1: 0,
  }));
  for (const l of state.ledges) {
    spots.push({ at: l.x0 - FOOT, to: l.x0 + FOOT * 2, y0: 0, y1: LEDGE_H });
    spots.push({ at: l.x1 - FOOT, to: l.x1 + FOOT * 2, y0: LEDGE_H, y1: 0 });
  }
  return spots;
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
    const spot = jumpSpots(state)
      .filter((j) => j.at >= heroX && j.at < next)
      .sort((a, b) => a.at - b.at)[0];
    if (spot && v > 0) {
      const ms = Math.min(
        900,
        Math.max(350, ((spot.to - spot.at) / Math.max(v, MIN_JUMP_SPEED)) * 1000),
      );
      jump = { start: t, fromX: spot.at, toX: spot.to, y0: spot.y0, y1: spot.y1, ms };
      next = spot.at;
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
    ledges: state.ledges.filter((l) => l.x1 > behind),
    enemies: state.enemies.filter((e) => e.x > behind),
  };
  if (moved.builtTo < heroX + BUILD_AHEAD) moved = build(moved, heroX + BUILD_AHEAD, settings);
  return engage(moved);
}

/** One key press that typed `text` (one or more code points). */
/** Every ghost's word ends with a Space, like real typing. */
export const SPACE = ' ';

/** The keys to type now: a ghost's word and then Space, or one road letter. */
export function currentKeys(state: RunnerState): string[] {
  const enemy = activeEnemy(state);
  return enemy ? [...codePoints(enemy.word), SPACE] : codePoints(state.road[0] ?? '');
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
    letters: state.letters + 1,
    road: [...state.road.slice(1), pickLetter(settings)],
  });
}

/** Words per minute: right characters ÷ 5 per minute of play. */
export function wpm(state: RunnerState, elapsedMs: number): number {
  return elapsedMs > 0 ? state.rightChars / 5 / (elapsedMs / 60000) : 0;
}

/** Distance in metres (50 px = 1 m), the score. */
export const metres = (state: RunnerState): number => Math.floor(state.heroX / 50);
