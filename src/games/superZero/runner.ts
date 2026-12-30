/**
 * SuperZero runner: pure logic, no React or DOM, time always passed in (ms of play time).
 *
 * The hero runs by itself and never stops; the speed is set by the difficulty and slowly
 * rises. Every danger on the road carries a word: a pit (typed in time: the hero jumps it),
 * a trap (typed in time: it is gone and the hero runs on), a ghost or a red monster (typed in time: the hero attacks and cancels its
 * attack). A monster may first throw a fireball with a short word, then attacks up close.
 * A danger not typed in time costs one heart, and the hero cannot be hurt for a few
 * seconds. The run ends when the hearts are gone. Raised roads are climbed by themselves.
 */

export type Difficulty = 'easy' | 'normal' | 'hard';
export type TrapKind = 'spikes' | 'saw' | 'fire' | 'acid' | 'beartrap';
export const TRAP_KINDS: readonly TrapKind[] = ['spikes', 'saw', 'fire', 'acid', 'beartrap'];
export type EnemyKind = 'ghost' | 'monster';
export type DangerKind = 'pit' | TrapKind | EnemyKind | 'fireball';

export interface Danger {
  id: number;
  kind: DangerKind;
  /** World x: the start of a pit or trap, where an enemy stands, where a fireball is now. */
  x: number;
  /** Width of a pit or trap; 0 for the others. */
  w: number;
  /** Words to type, in order (a red monster has two). */
  words: string[];
  /** Words typed so far. */
  done: number;
  /** live: can still hurt. cleared: its words were typed in time. passed: it struck, or it
   * was passed while the hero could not be hurt. */
  status: 'live' | 'cleared' | 'passed';
  /** Play time of the last change of status (for fades and attack animations). */
  at: number | null;
  /** Enemies: throws a fireball when it comes into view. */
  thrower: boolean;
  /** Enemies: play time of the throw. Fireballs: the enemy that threw it is `from`. */
  thrownAt: number | null;
  from: EnemyKind | null;
  /** Fireballs: the id of the enemy that threw it. */
  owner: number | null;
}

/** A raised stretch of road, LEDGE_H above the floor: jumped up onto, then down from. */
export interface Ledge {
  x0: number;
  x1: number;
}

/** The hero's attack flying to a monster or fireball: it lands at `at + ms`. */
export interface Shot {
  id: number;
  at: number;
  ms: number;
  fromX: number;
  toX: number;
  /** Every fifth monster gets the hero's combo skill. */
  combo: boolean;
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
  dangers: Danger[];
  ledges: Ledge[];
  /** The danger whose word is being typed. Changes only between words. */
  target: number | null;
  /** Code points of the current word typed so far. */
  typed: number;
  hearts: number;
  /** Play time until which the hero cannot be hurt. */
  safeUntil: number;
  hitAt: number | null;
  /** Speed multiplier: rises slowly, drops back a little after a lost heart. */
  pace: number;
  builtTo: number;
  nextId: number;
  rightKeys: number;
  wrongKeys: number;
  /** Right characters typed (for WPM). */
  rightChars: number;
  /** Dangers cleared in time, and enemies and fireballs among them. */
  cleared: number;
  beaten: number;
  /** Play time of the hero's last attack (for the attack animation). */
  attackAt: number | null;
  shots: Shot[];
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
export const HEARTS = 3;
export const SAFE_MS = 5000;
/** A danger's word becomes the one to type from this far ahead. */
export const TARGET_RANGE = 680;
/** Enemies throw their fireball when the hero comes this close (they are on screen). */
export const THROW_RANGE = 720;
/** An enemy strikes when the hero is this close. */
export const CONTACT = 70;
/** Height of a raised road, and of a jump's arc, in px. */
export const LEDGE_H = 64;
export const JUMP_PX = 110;
export const ATTACK_MS = 420;
/** Shots fly this fast (px/s), taking at least SHOT_MIN_MS. */
export const SHOT_SPEED = 650;
const SHOT_MIN_MS = 150;
export const COMBO_EVERY = 5;
const FOOT = 30;
const BUILD_AHEAD = VIEW_W * 2;
const TRAP_W = 100;
/** The run starts a little below the level's typing speed, reaches it after about two
 * minutes, and can go a little above it. A lost heart slows it down again. */
export const PACE_START = 0.85;
const PACE_PER_MIN = 0.075;
const PACE_MAX = 1.1;
const PACE_DROP = 0.1;
/** Fireballs carry a short word. */
const FIREBALL_LEN = 3;
/** Floor after a danger is never shorter than this (words must not overlap). */
const MIN_GAP = 140;

interface Tuning {
  /** The typing speed the level asks for, words per minute (5 key presses = 1 word). */
  wpm: number;
  /** Hero speed at pace 1, px/s. */
  speed: number;
  /** Chances of each thing on the road (they add up to 1). */
  pit: number;
  trap: number;
  ledge: number;
  ghost: number;
  monster: number;
  throwChance: number;
  /** Fireball speed, px/s (on top of the hero's own speed towards it). */
  fireball: number;
  /** Pit widths, px. */
  gap: [number, number];
  maxLen: number;
  /** Words on a pit or trap, a ghost and a red monster. */
  trapWords: number;
  ghostWords: number;
  monsterWords: number;
}

/** Easy fits 30 WPM, Normal 60, Hard 90. */
const TUNING: Record<Difficulty, Tuning> = {
  easy: {
    wpm: 30,
    speed: 140,
    pit: 0.17,
    trap: 0.25,
    ledge: 0.08,
    ghost: 0.35,
    monster: 0.15,
    throwChance: 0.3,
    fireball: 40,
    gap: [80, 110],
    maxLen: 4,
    trapWords: 1,
    ghostWords: 1,
    monsterWords: 2,
  },
  normal: {
    wpm: 60,
    speed: 220,
    pit: 0.15,
    trap: 0.25,
    ledge: 0.07,
    ghost: 0.33,
    monster: 0.2,
    throwChance: 0.5,
    fireball: 70,
    gap: [100, 140],
    maxLen: 6,
    trapWords: 1,
    ghostWords: 1,
    monsterWords: 2,
  },
  hard: {
    wpm: 90,
    speed: 280,
    pit: 0.15,
    trap: 0.23,
    ledge: 0.06,
    ghost: 0.31,
    monster: 0.25,
    throwChance: 0.7,
    fireball: 100,
    gap: [120, 170],
    maxLen: 99,
    trapWords: 2,
    ghostWords: 2,
    monsterWords: 3,
  },
};

/** The level's typing speed, words per minute. */
export const wpmOf = (difficulty: Difficulty) => TUNING[difficulty].wpm;

export const codePoints = (s: string): string[] => Array.from(s.normalize('NFC'));

function pick(settings: Settings, maxLen = TUNING[settings.difficulty].maxLen): string {
  const pool = settings.words.filter((w) => codePoints(w).length <= maxLen);
  const list = pool.length > 0 ? pool : settings.words;
  return list[Math.floor(settings.rng() * list.length)] ?? '';
}

const between = (rng: () => number, [a, b]: [number, number]) => a + rng() * (b - a);

export function makeDanger(
  id: number,
  kind: DangerKind,
  x: number,
  w: number,
  words: string[],
): Danger {
  return {
    id,
    kind,
    x,
    w,
    words,
    done: 0,
    status: 'live',
    at: null,
    thrower: false,
    thrownAt: null,
    from: null,
    owner: null,
  };
}

/** Key presses needed for a danger: each word and its Space, and a fireball's word. */
const keysFor = (d: Danger) =>
  d.words.reduce((n, w) => n + codePoints(w).length + 1, 0) + (d.thrower ? FIREBALL_LEN + 1 : 0);

/** Build the road until `to`. After each danger comes floor long enough to type the next
 * one at the level's speed: words arrive at exactly the level's WPM (at pace 1). The first
 * screen is always clear. */
function build(state: RunnerState, to: number, settings: Settings): RunnerState {
  const tune = TUNING[settings.difficulty];
  // px the hero runs while one key is typed at the level's speed.
  const pxPerKey = tune.speed / ((tune.wpm * 5) / 60);
  let x = Math.max(state.builtTo, VIEW_W + 100);
  let id = state.nextId;
  const dangers = [...state.dangers];
  const ledges = [...state.ledges];
  const words = (n: number) => Array.from({ length: n }, () => pick(settings));
  while (x < to) {
    const roll = settings.rng();
    const pitTo = tune.pit;
    const trapTo = pitTo + tune.trap;
    const ledgeTo = trapTo + tune.ledge;
    const ghostTo = ledgeTo + tune.ghost;
    let d: Danger;
    if (roll < pitTo) {
      d = makeDanger(id, 'pit', x, between(settings.rng, tune.gap), words(tune.trapWords));
    } else if (roll < trapTo) {
      const kind = TRAP_KINDS[Math.floor(settings.rng() * TRAP_KINDS.length)] ?? 'spikes';
      d = makeDanger(id, kind, x, TRAP_W, words(tune.trapWords));
    } else if (roll < ledgeTo) {
      // A short raised road: a breather with nothing to type.
      const len = 320 + settings.rng() * 120;
      ledges.push({ x0: x, x1: x + len });
      x += len + 2 * MIN_GAP;
      continue;
    } else {
      const monster = roll >= ghostTo;
      const n = monster ? tune.monsterWords : tune.ghostWords;
      d = makeDanger(id, monster ? 'monster' : 'ghost', x, 0, words(n));
      d.thrower = settings.rng() < tune.throwChance;
    }
    dangers.push(d);
    id += 1;
    const floor = keysFor(d) * pxPerKey * between(settings.rng, [0.9, 1.1]);
    x += Math.max(d.w + MIN_GAP, floor);
  }
  return { ...state, builtTo: x, nextId: id, dangers, ledges };
}

export function createRunner(settings: Settings): RunnerState {
  const empty: RunnerState = {
    heroX: 0,
    jump: null,
    dangers: [],
    ledges: [],
    target: null,
    typed: 0,
    hearts: HEARTS,
    safeUntil: 0,
    hitAt: null,
    pace: PACE_START,
    builtTo: 0,
    nextId: 1,
    rightKeys: 0,
    wrongKeys: 0,
    rightChars: 0,
    cleared: 0,
    beaten: 0,
    attackAt: null,
    shots: [],
    missed: {},
    wrongCode: null,
    lastT: 0,
  };
  return build(empty, BUILD_AHEAD, settings);
}

/** Forward speed in px/s. */
export function speedOf(state: RunnerState, settings: Settings): number {
  return TUNING[settings.difficulty].speed * state.pace;
}

export const isEnemy = (d: Danger) => d.kind === 'ghost' || d.kind === 'monster';

/** Where a danger meets the hero: the front edge of a pit or trap, an enemy's reach. */
const meetX = (d: Danger) =>
  isEnemy(d) ? d.x - CONTACT : d.kind === 'fireball' ? d.x : d.x - FOOT;

/** The danger whose word is being typed, if any. */
export function targetOf(state: RunnerState): Danger | null {
  return state.dangers.find((d) => d.id === state.target && d.status === 'live') ?? null;
}

/** Every word ends with a Space, like real typing. */
export const SPACE = ' ';

/** The keys to type now: the target's current word and then Space, or nothing. */
export function currentKeys(state: RunnerState): string[] {
  const d = targetOf(state);
  const word = d?.words[d.done];
  return word === undefined ? [] : [...codePoints(word), SPACE];
}

export function currentWord(state: RunnerState): string {
  const d = targetOf(state);
  return d?.words[d.done] ?? '';
}

/** Between words, the nearest live danger in range becomes the target. */
function retarget(state: RunnerState): RunnerState {
  if (targetOf(state) && state.typed > 0) return state;
  let best: Danger | null = null;
  for (const d of state.dangers) {
    if (d.status !== 'live') continue;
    const ahead = meetX(d) - state.heroX;
    if (ahead < 0 || ahead > TARGET_RANGE) continue;
    if (!best || meetX(d) < meetX(best)) best = d;
  }
  const target = best?.id ?? null;
  return target === state.target ? state : { ...state, target, typed: 0 };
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

export type Pose = 'walk' | 'run' | 'jump' | 'attack';

export function poseAt(state: RunnerState, t: number, settings: Settings): Pose {
  if (state.jump) return 'jump';
  if (state.attackAt !== null && t - state.attackAt < ATTACK_MS) return 'attack';
  return speedOf(state, settings) >= 100 ? 'run' : 'walk';
}

export const isSafe = (state: RunnerState, t: number) => t < state.safeUntil;

/** A danger reached before its words were typed: one heart, unless the hero is safe. */
function hit(state: RunnerState, id: number, t: number): RunnerState {
  const dangers = state.dangers.map((d) =>
    d.id === id ? { ...d, status: 'passed' as const, at: t } : d,
  );
  const wasTarget = state.target === id;
  const after = {
    ...state,
    dangers,
    target: wasTarget ? null : state.target,
    typed: wasTarget ? 0 : state.typed,
  };
  if (isSafe(state, t)) return after;
  return {
    ...after,
    hearts: Math.max(0, state.hearts - 1),
    safeUntil: t + SAFE_MS,
    hitAt: t,
    pace: Math.max(PACE_START, state.pace - PACE_DROP),
  };
}

interface JumpSpot {
  at: number;
  to: number;
  y0: number;
  y1: number;
}

/** Where jumps start: before each pit (a hole stays a hole), before each trap still there
 * (a trap whose word was typed is gone, so the hero runs straight on), and at both ends of
 * each raised road. */
function jumpSpots(state: RunnerState): JumpSpot[] {
  const spots: JumpSpot[] = [];
  for (const d of state.dangers) {
    if (d.w === 0 || (d.kind !== 'pit' && d.status === 'cleared')) continue;
    spots.push({ at: d.x - FOOT, to: d.x + d.w + FOOT, y0: 0, y1: 0 });
  }
  for (const l of state.ledges) {
    spots.push({ at: l.x0 - FOOT, to: l.x0 + FOOT * 2, y0: 0, y1: LEDGE_H });
    spots.push({ at: l.x1 - FOOT, to: l.x1 + FOOT * 2, y0: LEDGE_H, y1: 0 });
  }
  return spots;
}

/** Move everything to play time t: the hero runs and jumps, fireballs fly, dangers that
 * reach the hero strike, more road is built. */
export function advance(state: RunnerState, t: number, settings: Settings): RunnerState {
  const dt = Math.max(0, t - state.lastT) / 1000;
  let st: RunnerState = {
    ...state,
    lastT: t,
    pace: Math.min(PACE_MAX, state.pace + (PACE_PER_MIN / 60) * dt),
  };
  const v = speedOf(st, settings);
  let { heroX, jump } = st;
  if (jump) {
    const p = Math.min(1, (t - jump.start) / jump.ms);
    heroX = jump.fromX + (jump.toX - jump.fromX) * p;
    if (p >= 1) jump = null;
  } else {
    let next = heroX + v * dt;
    const spot = jumpSpots(st)
      .filter((j) => j.at >= heroX && j.at < next)
      .sort((a, b) => a.at - b.at)[0];
    if (spot) {
      const ms = Math.min(900, Math.max(400, ((spot.to - spot.at) / Math.max(v, 160)) * 1000));
      jump = { start: t, fromX: spot.at, toX: spot.to, y0: spot.y0, y1: spot.y1, ms };
      next = spot.at;
    }
    heroX = next;
  }
  st = { ...st, heroX, jump };

  // Enemies coming into view throw their fireball; fireballs fly towards the hero.
  const thrown: Danger[] = [];
  let id = st.nextId;
  const dangers = st.dangers.map((d) => {
    if (!isEnemy(d) || !d.thrower || d.thrownAt !== null || d.status !== 'live') return d;
    if (d.x - heroX > THROW_RANGE) return d;
    const ball = makeDanger(id, 'fireball', d.x - CONTACT - 20, 0, [pick(settings, FIREBALL_LEN)]);
    thrown.push({ ...ball, from: d.kind === 'monster' ? 'monster' : 'ghost', owner: d.id });
    id += 1;
    return { ...d, thrownAt: t };
  });
  st = {
    ...st,
    nextId: id,
    dangers: [...dangers, ...thrown].map((d) =>
      d.kind === 'fireball' && d.status === 'live'
        ? { ...d, x: d.x - TUNING[settings.difficulty].fireball * dt }
        : d,
    ),
  };

  // Live dangers the hero has reached strike now.
  for (const d of st.dangers) {
    if (d.status === 'live' && meetX(d) <= heroX) st = hit(st, d.id, t);
  }

  // Forget the road far behind the hero; build more ahead.
  const behind = heroX - VIEW_W;
  st = {
    ...st,
    dangers: st.dangers.filter((d) => d.x + d.w > behind),
    shots: st.shots.filter((s) => t < s.at + s.ms),
    ledges: st.ledges.filter((l) => l.x1 > behind),
  };
  if (st.builtTo < heroX + BUILD_AHEAD) st = build(st, heroX + BUILD_AHEAD, settings);
  return retarget(st);
}

/** On the Khmer NiDA keyboard Space types U+200B; it counts as the Space after a word. */
const asSpace = (c: string) => (c === '\u200B' || c === '\u00A0' ? SPACE : c);

/** One key press that typed `text` (one or more code points). Ignored with nothing to type. */
export function typeKey(
  state: RunnerState,
  text: string,
  code: string | null,
  t: number,
): RunnerState {
  const target = targetOf(state);
  const word = currentKeys(state);
  if (!target || word.length === 0) return state;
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
    wrongCode: null,
  };
  if (typed < word.length) return base;

  const done = target.done + 1;
  const finished = done >= target.words.length;
  // Enemies and fireballs are fought: the hero's attack flies to them, and they fall when it
  // lands (their `at`). Only enemies count as beaten.
  const fights = target.w === 0;
  const fromX = state.heroX + 40;
  const ms = Math.max(SHOT_MIN_MS, ((target.x - fromX) / SHOT_SPEED) * 1000);
  const shot: Shot = {
    id: state.nextId,
    at: t,
    ms,
    fromX,
    toX: target.x,
    combo: finished && isEnemy(target) && (state.beaten + 1) % COMBO_EVERY === 0,
  };
  const next: RunnerState = {
    ...base,
    typed: 0,
    nextId: fights ? state.nextId + 1 : state.nextId,
    shots: fights ? [...state.shots, shot] : state.shots,
    dangers: base.dangers.map((d) =>
      d.id === target.id
        ? {
            ...d,
            done,
            status: finished ? 'cleared' : d.status,
            at: finished ? t + (fights ? ms : 0) : d.at,
          }
        : d,
    ),
    target: finished ? null : target.id,
    cleared: finished ? state.cleared + 1 : state.cleared,
    beaten: finished && isEnemy(target) ? state.beaten + 1 : state.beaten,
    attackAt: fights ? t : state.attackAt,
  };
  return finished ? retarget(next) : next;
}

/** Words per minute: right characters ÷ 5 per minute of play. */
export function wpm(state: RunnerState, elapsedMs: number): number {
  return elapsedMs > 0 ? state.rightChars / 5 / (elapsedMs / 60000) : 0;
}

/** Distance in metres (50 px = 1 m), the score. */
export const metres = (state: RunnerState): number => Math.floor(state.heroX / 50);
