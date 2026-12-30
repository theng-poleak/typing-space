import { describe, expect, it } from 'vitest';
import { bestStreak, earnedBadges, type BadgeInput } from './badges';
import { journeyStops } from './journey';

const IDS = Array.from({ length: 10 }, (_, i) => `l${String(i)}`);

describe('journeyStops', () => {
  it('puts lessons in order with game stops between them', () => {
    const stops = journeyStops('en', IDS, (id) => id === 'l0' || id === 'l1', 2);
    const lessons = stops.filter((s) => s.kind === 'lesson');
    expect(lessons.map((s) => s.state)).toEqual([
      'done',
      'done',
      'current',
      ...Array<string>(7).fill('ahead'),
    ]);
    const games = stops.flatMap((s) => (s.kind === 'game' ? [s.game] : []));
    expect(games).toEqual(['keyGarden', 'letterRain', 'balloonPop', 'ghostRace', 'dailySentence']);
    // Key Garden right after lesson 1, reached because lesson 1 is passed.
    expect(stops[1]).toEqual({ kind: 'game', game: 'keyGarden', reached: true });
    expect(stops[stops.length - 1]).toEqual({
      kind: 'game',
      game: 'dailySentence',
      reached: false,
    });
  });

  it('adds Cluster Builder on the Khmer map only', () => {
    const has = (lang: 'en' | 'km') =>
      journeyStops(lang, IDS, () => false, 0).some(
        (s) => s.kind === 'game' && s.game === 'clusterBuilder',
      );
    expect(has('km')).toBe(true);
    expect(has('en')).toBe(false);
  });
});

const EMPTY: BadgeInput = {
  lessons: { en: {}, km: {} },
  lessonIds: { en: ['a', 'b'], km: ['x'] },
  tests: [],
  games: {},
  xp: 0,
  activeDays: [],
  daily: [],
};

describe('badges', () => {
  it('starts with none', () => {
    expect(earnedBadges(EMPTY).size).toBe(0);
  });

  it('earns badges from saved progress', () => {
    const got = earnedBadges({
      ...EMPTY,
      lessons: { en: { a: { stars: 3 }, b: { stars: 1 } }, km: {} },
      tests: [{}],
      xp: 100 + 150 + 200 + 250,
      activeDays: ['2026-12-28', '2026-12-29', '2026-12-30'],
      daily: [{}, {}, {}],
    });
    expect([...got].sort()).toEqual(
      [
        'allLessons',
        'daily3',
        'firstLesson',
        'firstTest',
        'level5',
        'streak3',
        'threeStars',
      ].sort(),
    );
  });

  it('needs every game played for the games badge', () => {
    const games = {
      keyGarden: { plays: 1 },
      letterRain: { plays: 1 },
      balloonPop: { plays: 1 },
      clusterBuilder: { plays: 1 },
      'ghostRace.en': { plays: 2 },
    };
    expect(earnedBadges({ ...EMPTY, games }).has('allGames')).toBe(false);
    expect(
      earnedBadges({ ...EMPTY, games: { ...games, 'dailySentence.km': { plays: 1 } } }).has(
        'allGames',
      ),
    ).toBe(true);
  });

  it('keeps the best streak even after it broke', () => {
    expect(bestStreak(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-20'])).toBe(3);
    expect(bestStreak([])).toBe(0);
  });
});
