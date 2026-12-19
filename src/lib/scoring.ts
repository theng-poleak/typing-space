import type { TypingStats } from '../engine';

/** Whole numbers for children: 23.6 WPM shows as 24. */
export function roundStat(value: number): number {
  return Math.round(value);
}

/** Accuracy as a whole percent; "–" before anything is typed. */
export function formatPercent(value: number | null): string {
  return value === null ? '–' : `${Math.floor(value)}%`;
}

/** The main speed number for a language: WPM for English, keystrokes/min for Khmer. */
export function mainSpeed(stats: TypingStats, lang: 'en' | 'km'): number {
  return roundStat(lang === 'en' ? stats.wpm : stats.kpm);
}
