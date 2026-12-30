import { Flame, Snowflake, Sparkles } from 'lucide-react';
import { useT } from '../i18n/useT';
import { streakToday } from '../lib/badges';
import { levelInfo } from '../lib/xp';
import { useProgress } from '../store/progress';
import { ProgressBar } from './ui/ProgressBar';

/** Level with its XP bar, and the daily streak with this week's freeze. */
export function LevelStreak() {
  const t = useT();
  const xp = useProgress((p) => p.xp);
  const activeDays = useProgress((p) => p.activeDays);
  const level = levelInfo(xp);
  const streak = streakToday(activeDays);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-3 rounded-card bg-surface p-6" data-testid="level-card">
        <p className="flex items-center gap-2 text-28 font-semibold">
          <Sparkles aria-hidden className="size-7 text-primary" />
          {t('xp.level', { n: level.level })}
        </p>
        <ProgressBar value={(level.into / level.needed) * 100} label={t('xp.levelBar')} />
        <p className="text-14 text-muted">
          {t('xp.toNext', { n: level.needed - level.into, level: level.level + 1, total: xp })}
        </p>
      </div>
      <div className="flex flex-col gap-3 rounded-card bg-surface p-6" data-testid="streak-card">
        <p className="flex items-center gap-2 text-28 font-semibold">
          <Flame
            aria-hidden
            className={`size-7 ${streak.days > 0 ? 'fill-reward stroke-reward-outline text-reward' : 'text-muted'}`}
          />
          {t('streak.days', { n: streak.days })}
        </p>
        <p className="text-16">
          {streak.days === 0
            ? t('streak.start')
            : streak.doneToday
              ? t('streak.doneToday')
              : t('streak.keepIt')}
        </p>
        <p className="flex items-center gap-2 text-14 text-muted">
          <Snowflake aria-hidden className="size-4" />
          {t(streak.freezeLeft ? 'streak.freezeReady' : 'streak.freezeUsed')}
        </p>
      </div>
    </div>
  );
}
