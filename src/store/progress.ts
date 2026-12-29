import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Lang } from '../lib/lang';
import type { Stars } from '../lib/lessonScore';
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

interface ProgressData {
  lessons: Record<Lang, Record<string, LessonRecord>>;
  /** Placement result: lessons up to this index are unlocked. Null = not taken. */
  placement: Record<Lang, number | null>;
  /** Newest first. */
  tests: TestRecord[];
}

export interface ProgressState extends ProgressData {
  recordLesson: (lang: Lang, id: string, run: LessonRun, at: number) => void;
  setPlacement: (lang: Lang, startIndex: number) => void;
  recordTest: (test: TestRecord) => void;
  reset: () => void;
}

export const EMPTY_PROGRESS: ProgressData = {
  lessons: { en: {}, km: {} },
  placement: { en: null, km: null },
  tests: [],
};

export const PROGRESS_KEY = 'typingspace.progress';

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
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
      reset: () => {
        set({
          lessons: { en: {}, km: {} },
          placement: { en: null, km: null },
          tests: [],
        });
      },
    }),
    {
      name: PROGRESS_KEY,
      version: 1,
      storage: createJSONStorage(() => storage),
      partialize: ({ lessons, placement, tests }) => ({ lessons, placement, tests }),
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
