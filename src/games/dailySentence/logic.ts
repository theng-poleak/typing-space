import { allSentences } from '../../content';
import { dailyIndex } from '../../lib/daily';
import type { Lang } from '../../lib/lang';

/** Extra XP for the day's first Daily Sentence. */
export const DAILY_BONUS_XP = 15;

/** Today's sentence: the same on every device for the same day and language. */
export function dailySentenceFor(lang: Lang, day: string): string {
  const pool = allSentences(lang);
  return pool[dailyIndex(day, pool.length)] ?? '';
}
