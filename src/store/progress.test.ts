import { beforeEach, describe, expect, it } from 'vitest';
import { currentLessonIndex, isUnlocked, MAX_TESTS, PROGRESS_KEY, useProgress } from './progress';
import { nextStep, placementStart, starsFor } from '../lib/lessonScore';

const IDS = ['a', 'b', 'c', 'd'];

describe('lesson scoring', () => {
  it('gives stars by accuracy; below 85% is not passed', () => {
    expect([null, 50, 84.9, 85, 92, 96.9, 97, 100].map(starsFor)).toEqual([0, 0, 0, 1, 2, 2, 3, 3]);
  });

  it('offers one next step', () => {
    expect(nextStep(0, true)).toBe('retry');
    expect(nextStep(2, true)).toBe('next');
    expect(nextStep(3, false)).toBe('test');
  });

  it('placement starts cautious: slow or inaccurate typists start at lesson 1', () => {
    const ids = ['home-f-j', 'top-e-i', 'bottom-v-m', 'shift-capitals'];
    expect(placementStart(40, 80, ids)).toBe(0);
    expect(placementStart(9, 99, ids)).toBe(0);
    expect(placementStart(12, 95, ids)).toBe(1);
    expect(placementStart(25, 95, ids)).toBe(2);
    expect(placementStart(45, 95, ids)).toBe(3);
    expect(placementStart(45, null, ids)).toBe(0);
  });
});

describe('progress store', () => {
  beforeEach(() => {
    useProgress.getState().reset();
  });

  it('keeps the best result of each lesson and counts completions', () => {
    const { recordLesson } = useProgress.getState();
    recordLesson('en', 'a', { stars: 2, speed: 10, accuracy: 93 }, 1);
    recordLesson('en', 'a', { stars: 1, speed: 14, accuracy: 88 }, 2);
    expect(useProgress.getState().lessons.en.a).toEqual({
      stars: 2,
      bestSpeed: 14,
      bestAccuracy: 93,
      completions: 2,
      lastAt: 2,
    });
    expect(useProgress.getState().lessons.km).toEqual({});
  });

  it('unlocks the next lesson once one is passed, per language', () => {
    const s = () => useProgress.getState();
    expect(isUnlocked(s(), 'en', IDS, 0)).toBe(true);
    expect(isUnlocked(s(), 'en', IDS, 1)).toBe(false);
    s().recordLesson('en', 'a', { stars: 0, speed: 5, accuracy: 70 }, 1);
    expect(isUnlocked(s(), 'en', IDS, 1)).toBe(false);
    s().recordLesson('en', 'a', { stars: 1, speed: 5, accuracy: 86 }, 2);
    expect(isUnlocked(s(), 'en', IDS, 1)).toBe(true);
    expect(isUnlocked(s(), 'km', IDS, 1)).toBe(false);
    expect(currentLessonIndex(s(), 'en', IDS)).toBe(1);
  });

  it('placement opens lessons up to its start and continues from there', () => {
    const s = () => useProgress.getState();
    s().setPlacement('en', 2);
    expect(isUnlocked(s(), 'en', IDS, 2)).toBe(true);
    expect(isUnlocked(s(), 'en', IDS, 3)).toBe(false);
    expect(currentLessonIndex(s(), 'en', IDS)).toBe(2);
    s().setPlacement('en', 1); // a lower result never locks lessons again
    expect(s().placement.en).toBe(2);
  });

  it('keeps the newest speed tests first, up to a limit, and saves through storage', () => {
    for (let i = 0; i < MAX_TESTS + 5; i += 1) {
      useProgress
        .getState()
        .recordTest({ lang: 'en', duration: 30, speed: i, accuracy: 90, at: i });
    }
    const { tests } = useProgress.getState();
    expect(tests).toHaveLength(MAX_TESTS);
    expect(tests[0]?.speed).toBe(MAX_TESTS + 4);
    expect(localStorage.getItem(PROGRESS_KEY)).toContain('"tests"');
  });

  it('keeps the best game score in the right direction and counts plays', () => {
    const { recordGame } = useProgress.getState();
    expect(recordGame('keyGarden', 30, 'lower')).toBe(true);
    expect(recordGame('keyGarden', 40, 'lower')).toBe(false);
    expect(recordGame('keyGarden', 25, 'lower')).toBe(true);
    expect(useProgress.getState().games.keyGarden).toEqual({ best: 25, plays: 3 });
    expect(recordGame('letterRain', 0, 'higher')).toBe(false);
    expect(useProgress.getState().games.letterRain).toEqual({ best: null, plays: 1 });
    expect(recordGame('letterRain', 4, 'higher')).toBe(true);
  });

  it('migrates v1 progress by adding game records', async () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ state: { tests: [], lessons: { en: {}, km: {} } }, version: 1 }),
    );
    await useProgress.persist.rehydrate();
    expect(useProgress.getState().games).toEqual({});
    expect(useProgress.getState().placement).toEqual({ en: null, km: null });
  });

  it('adds XP, marks practice days once and reports level changes', () => {
    const { earn } = useProgress.getState();
    const day = new Date(2026, 11, 30, 10).getTime();
    expect(earn(60, day)).toEqual({ amount: 60, levelBefore: 1, levelAfter: 1 });
    expect(earn(60, day + 1000)).toEqual({ amount: 60, levelBefore: 1, levelAfter: 2 });
    expect(useProgress.getState().xp).toBe(120);
    expect(useProgress.getState().activeDays).toEqual(['2026-12-30']);
    earn(5, new Date(2026, 11, 28, 10).getTime());
    expect(useProgress.getState().activeDays).toEqual(['2026-12-28', '2026-12-30']);
  });

  it('keeps only the first daily result of a day per language', () => {
    const { recordDaily } = useProgress.getState();
    const rec = { day: '2026-12-30', lang: 'en' as const, number: 30, speed: 20, accuracy: 90 };
    expect(recordDaily({ ...rec, grid: ['clean'] })).toBe(true);
    expect(recordDaily({ ...rec, speed: 40, grid: ['clean'] })).toBe(false);
    expect(recordDaily({ ...rec, lang: 'km', grid: ['slip'] })).toBe(true);
    expect(useProgress.getState().daily.map((d) => d.speed)).toEqual([20, 20]);
  });

  it('migrates v2 progress by adding XP, days, ghosts and daily results', async () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({
        state: { tests: [], games: { keyGarden: { best: 9, plays: 1 } } },
        version: 2,
      }),
    );
    await useProgress.persist.rehydrate();
    const p = useProgress.getState();
    expect(p.games.keyGarden?.best).toBe(9);
    expect([p.xp, p.activeDays, p.ghosts, p.daily]).toEqual([0, [], {}, []]);
  });

  it('reset clears everything', () => {
    useProgress.getState().recordLesson('en', 'a', { stars: 3, speed: 1, accuracy: 99 }, 1);
    useProgress.getState().reset();
    expect(useProgress.getState().lessons.en).toEqual({});
  });
});
