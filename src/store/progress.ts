import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { LogEntry } from '../engine';
import type { GridCell } from '../lib/daily';
import { dayKey } from '../lib/days';
import type { Lang } from '../lib/lang';
import type { Stars } from '../lib/lessonScore';
import { levelInfo } from '../lib/xp';
import { storage } from './storage';

export interface LessonRecord {
  /** Best stars so far (a worse run never lowers them). */
  stars: Stars;
  /** Best main speed: WPM for English, correct keys per minute for Khmer. */
  bestSpeed: number;
  bestAccuracy: number;
  completions: number;
  lastAt: number;
}

export interface LessonRun {
  stars: Stars;
  speed: number;
  accuracy: number;
}

export interface TestRecord {
  lang: Lang;
  duration: number;
  /** WPM (English) or correct keys per minute (Khmer). */
  speed: number;
  accuracy: number;
  at: number;
}

export const MAX_TESTS = 50;

export type GameId =
  | 'keyGarden'
  | 'balloonPop'
  | 'clusterBuilder'
  | 'letterRain'
  | 'ghostRace'
  | 'dailySentence'
  | 'superZero';

export interface GameRecord {
  /** Best score so far, or null before the first finished game. */
  best: number | null;
  plays: number;
}

/** Where a game's best is kept: per game, or per game and language for speed games. */
export type GameKey = GameId | `${GameId}.${Lang}`;

/** The best Ghost Race run, kept so the ghost car can replay it. */
export interface GhostRecord {
  text: string;
  /** Active ms from the start signal to the first key. */
  startMs: number;
  log: LogEntry[];
  /** WPM (English) or correct keys per minute (Khmer). */
  speed: number;
}

/** The first Daily Sentence result of a day (later tries are practice). */
export interface DailyRecord {
  day: string;
  lang: Lang;
  number: number;
  speed: number;
  accuracy: number;
  grid: GridCell[];
}

export interface XpGain {
  amount: number;
  levelBefore: number;
  levelAfter: number;
}

/** Expected character -> times it was missed, summed over lessons and speed tests. */
export type MissCounts = Record<string, number>;

export const MAX_DAYS = 400;
export const MAX_DAILY = 60;

/** Whether a lower score is better (time) or a higher one (points). */
export type ScoreOrder = 'lower' | 'higher';

interface ProgressData {
  lessons: Record<Lang, Record<string, LessonRecord>>;
  /** Placement result: lessons up to this index are unlocked. Null = not taken. */
  placement: Record<Lang, number | null>;
  /** Newest first. */
  tests: TestRecord[];
  games: Partial<Record<GameKey, GameRecord>>;
  xp: number;
  /** Local days ("YYYY-MM-DD") with any practice, oldest first. */
  activeDays: string[];
  ghosts: Partial<Record<Lang, GhostRecord>>;
  /** Newest first. */
  daily: DailyRecord[];
  missed: Record<Lang, MissCounts>;
}

export interface ProgressState extends ProgressData {
  recordLesson: (lang: Lang, id: string, run: LessonRun, at: number) => void;
  setPlacement: (lang: Lang, startIndex: number) => void;
  recordTest: (test: TestRecord) => void;
  /** Saves a finished game; returns true if it is a new best. */
  recordGame: (id: GameKey, score: number, order: ScoreOrder) => boolean;
  /** Adds XP and marks the day as a practice day (for the streak). */
  earn: (amount: number, at: number) => XpGain;
  saveGhost: (lang: Lang, ghost: GhostRecord) => void;
  /** Saves the day's first result; returns false if that day already has one. */
  recordDaily: (record: DailyRecord) => boolean;
  /** Adds one run's missed characters (for the missed-keys map). */
  addMisses: (lang: Lang, missed: Readonly<MissCounts>) => void;
  reset: () => void;
}

export const EMPTY_PROGRESS: ProgressData = {
  lessons: { en: {}, km: {} },
  placement: { en: null, km: null },
  tests: [],
  games: {},
  xp: 0,
  activeDays: [],
  ghosts: {},
  daily: [],
  missed: { en: {}, km: {} },
};

export const PROGRESS_KEY = 'typingspace.progress';

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...EMPTY_PROGRESS,
      recordLesson: (lang, id, run, at) => {
        set((s) => {
          const old = s.lessons[lang][id];
          const record: LessonRecord = {
            stars: Math.max(old?.stars ?? 0, run.stars) as Stars,
            bestSpeed: Math.max(old?.bestSpeed ?? 0, run.speed),
            bestAccuracy: Math.max(old?.bestAccuracy ?? 0, run.accuracy),
            completions: (old?.completions ?? 0) + 1,
            lastAt: at,
          };
          return { lessons: { ...s.lessons, [lang]: { ...s.lessons[lang], [id]: record } } };
        });
      },
      setPlacement: (lang, startIndex) => {
        set((s) => ({
          placement: { ...s.placement, [lang]: Math.max(s.placement[lang] ?? 0, startIndex) },
        }));
      },
      recordTest: (test) => {
        set((s) => ({ tests: [test, ...s.tests].slice(0, MAX_TESTS) }));
      },
      recordGame: (id, score, order) => {
        const old = get().games[id];
        const prevBest = old?.best ?? null;
        // A score of 0 is never a best when higher is better (nothing caught yet).
        const isBest =
          prevBest === null
            ? order === 'lower' || score > 0
            : order === 'lower'
              ? score < prevBest
              : score > prevBest;
        const best = isBest ? score : prevBest;
        set((s) => ({
          games: { ...s.games, [id]: { best, plays: (old?.plays ?? 0) + 1 } },
        }));
        return isBest;
      },
      earn: (amount, at) => {
        const before = get().xp;
        const day = dayKey(at);
        set((s) => ({
          xp: s.xp + amount,
          activeDays: s.activeDays.includes(day)
            ? s.activeDays
            : [...s.activeDays, day].sort().slice(-MAX_DAYS),
        }));
        return {
          amount,
          levelBefore: levelInfo(before).level,
          levelAfter: levelInfo(before + amount).level,
        };
      },
      saveGhost: (lang, ghost) => {
        set((s) => ({ ghosts: { ...s.ghosts, [lang]: ghost } }));
      },
      recordDaily: (record) => {
        const has = get().daily.some((d) => d.day === record.day && d.lang === record.lang);
        if (has) return false;
        set((s) => ({ daily: [record, ...s.daily].slice(0, MAX_DAILY) }));
        return true;
      },
      addMisses: (lang, missed) => {
        const entries = Object.entries(missed).filter(([, n]) => n > 0);
        if (entries.length === 0) return;
        set((s) => {
          const next = { ...s.missed[lang] };
          for (const [char, n] of entries) next[char] = (next[char] ?? 0) + n;
          return { missed: { ...s.missed, [lang]: next } };
        });
      },
      reset: () => {
        set({
          lessons: { en: {}, km: {} },
          placement: { en: null, km: null },
          tests: [],
          games: {},
          xp: 0,
          activeDays: [],
          ghosts: {},
          daily: [],
          missed: { en: {}, km: {} },
        });
      },
    }),
    {
      name: PROGRESS_KEY,
      version: 4,
      storage: createJSONStorage(() => storage),
      partialize: ({
        lessons,
        placement,
        tests,
        games,
        xp,
        activeDays,
        ghosts,
        daily,
        missed,
      }) => ({
        lessons,
        placement,
        tests,
        games,
        xp,
        activeDays,
        ghosts,
        daily,
        missed,
      }),
      // v2 adds game records; v3 adds XP, practice days, ghosts and daily results;
      // v4 adds missed keys.
      migrate: (persisted) => ({ ...EMPTY_PROGRESS, ...(persisted as object) }),
    },
  ),
);

/** A lesson is open if it is the first, placement reached it, or the one before is passed. */
export function isUnlocked(
  state: Pick<ProgressData, 'lessons' | 'placement'>,
  lang: Lang,
  ids: readonly string[],
  index: number,
): boolean {
  if (index <= 0) return true;
  if (index <= (state.placement[lang] ?? 0)) return true;
  const prev = ids[index - 1];
  return prev !== undefined && (state.lessons[lang][prev]?.stars ?? 0) > 0;
}

/** The lesson to continue with: the first open lesson not passed yet (or the last one). */
export function currentLessonIndex(
  state: Pick<ProgressData, 'lessons' | 'placement'>,
  lang: Lang,
  ids: readonly string[],
): number {
  const start = state.placement[lang] ?? 0;
  for (let i = start; i < ids.length; i += 1) {
    const id = ids[i];
    if (id !== undefined && (state.lessons[lang][id]?.stars ?? 0) === 0) return i;
  }
  return Math.max(0, ids.length - 1);
}
