import { Sparkles } from 'lucide-react';
import { useT } from '../i18n/useT';
import { levelInfo } from '../lib/xp';
import { useProgress } from '../store/progress';
import { ProgressBar } from './ui/ProgressBar';

/**
 * "+15 XP" on a result screen, with the level bar. The XP is already saved by the screen;
 * this only shows it (and a level-up line when the XP crossed into a new level).
 */
export function XpEarned({ amount }: { amount: number }) {
  const t = useT();
  const xp = useProgress((p) => p.xp);
  const now = levelInfo(xp);
  const levelUp = levelInfo(xp - amount).level < now.level;
  return (
    <div className="flex max-w-md flex-col gap-2" data-testid="xp-earned">
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-20">
        <span className="flex items-center gap-2 font-semibold">
          <Sparkles aria-hidden className="size-5 text-primary" />
          {t('xp.earned', { n: amount })}
        </span>
        <span className="text-16 text-muted">
          {t('xp.levelProgress', { level: now.level, n: now.into, max: now.needed })}
        </span>
      </p>
      <ProgressBar value={(now.into / now.needed) * 100} label={t('xp.levelBar')} />
      {levelUp && (
        <p className="text-20 font-semibold text-primary">{t('xp.levelUp', { n: now.level })}</p>
      )}
    </div>
  );
}
