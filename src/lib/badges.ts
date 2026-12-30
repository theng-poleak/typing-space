/** Badges (pure): earned from what is saved on this device. Nothing is sent anywhere. */
import type { GameId, GameKey } from '../store/progress';
import type { Lang } from './lang';
import { dayKey } from './days';
import { streakInfo } from './streak';
import { levelInfo } from './xp';

export const BADGES = [
  'firstLesson',
  'threeStars',
  'firstTest',
  'streak3',
  'streak7',
  'level5',
  'allGames',
  'daily3',
  'allLessons',
] as const;
export type BadgeId = (typeof BADGES)[number];

export interface BadgeInput {
  lessons: Record<Lang, Record<string, { stars: number }>>;
  lessonIds: Record<Lang, readonly string[]>;
  tests: readonly unknown[];
  games: Partial<Record<GameKey, { plays: number }>>;
  xp: number;
  activeDays: readonly string[];
  daily: readonly unknown[];
}

export const ALL_GAMES: readonly GameId[] = [
  'keyGarden',
  'letterRain',
  'balloonPop',
  'clusterBuilder',
  'ghostRace',
  'dailySentence',
];

/** The longest streak ever (freezes included), checked at each practice day. */
export function bestStreak(activeDays: readonly string[]): number {
  const sorted = [...activeDays].sort();
  let best = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    const day = sorted[i];
    if (day === undefined) continue;
    best = Math.max(best, streakInfo(sorted.slice(0, i + 1), day).days);
  }
  return best;
}

export function earnedBadges(p: BadgeInput): Set<BadgeId> {
  const earned = new Set<BadgeId>();
  const records = [...Object.values(p.lessons.en), ...Object.values(p.lessons.km)];
  if (records.some((r) => r.stars > 0)) earned.add('firstLesson');
  if (records.some((r) => r.stars === 3)) earned.add('threeStars');
  if (p.tests.length > 0) earned.add('firstTest');
  const streak = bestStreak(p.activeDays);
  if (streak >= 3) earned.add('streak3');
  if (streak >= 7) earned.add('streak7');
  if (levelInfo(p.xp).level >= 5) earned.add('level5');
  const played = (g: GameId) =>
    (p.games[g]?.plays ?? 0) + (p.games[`${g}.en`]?.plays ?? 0) + (p.games[`${g}.km`]?.plays ?? 0) >
    0;
  if (ALL_GAMES.every(played)) earned.add('allGames');
  if (p.daily.length >= 3) earned.add('daily3');
  const finished = (lang: Lang) =>
    p.lessonIds[lang].length > 0 &&
    p.lessonIds[lang].every((id) => (p.lessons[lang][id]?.stars ?? 0) > 0);
  if (finished('en') || finished('km')) earned.add('allLessons');
  return earned;
}

/** Today's streak for the player, from the saved practice days. */
export function streakToday(activeDays: readonly string[], now = Date.now()) {
  return streakInfo(activeDays, dayKey(now));
}
