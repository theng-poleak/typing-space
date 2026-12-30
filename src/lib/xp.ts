import type { Stars } from './lessonScore';

/** XP for one finished lesson: a little for trying, more for each star. */
export function xpForLesson(stars: Stars): number {
  return stars === 0 ? 5 : 10 + 5 * stars;
}

/** XP for a finished speed test: one point for every 3 seconds (15 s → 5, 60 s → 20). */
export function xpForTest(durationSec: number): number {
  return Math.max(1, Math.round(durationSec / 3));
}

/** XP for a finished game, with a bonus for a new best and any game-specific bonus. */
export function xpForGame(isBest: boolean, bonus = 0): number {
  return 10 + (isBest ? 10 : 0) + bonus;
}

/** XP needed to go from `level` to the next one: 100, 150, 200, … */
export function xpToNext(level: number): number {
  return 50 + 50 * level;
}

export interface LevelInfo {
  /** Starts at 1. */
  level: number;
  /** XP earned inside this level. */
  into: number;
  /** XP this level needs in total. */
  needed: number;
}

export function levelInfo(xp: number): LevelInfo {
  let level = 1;
  let left = Math.max(0, Math.floor(xp));
  while (left >= xpToNext(level)) {
    left -= xpToNext(level);
    level += 1;
  }
  return { level, into: left, needed: xpToNext(level) };
}
