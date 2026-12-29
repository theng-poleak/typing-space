import { Gauge, Target, Timer, type LucideIcon } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { formatPercent, roundStat } from '../../lib/scoring';
import type { TypingStats } from '../../engine';

function Stat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <Icon aria-hidden="true" className="size-6 text-muted" />
      <div>
        <div className="text-14 text-muted">{label}</div>
        {/* Fixed width + tabular numbers: changing digits never shift the layout. */}
        <div className="min-w-[3ch] text-28 font-semibold tabular-nums">{value}</div>
      </div>
    </div>
  );
}

interface LiveStatsProps {
  lang: 'en' | 'km';
  stats: TypingStats;
  remainingMs: number;
}

/** English shows WPM; Khmer shows correct keys per minute (its main number). */
export function LiveStats({ lang, stats, remainingMs }: LiveStatsProps) {
  const t = useT();
  return (
    <div className="flex flex-wrap gap-x-10 gap-y-3">
      <Stat icon={Timer} label={t('test.timeLeft')} value={String(Math.ceil(remainingMs / 1000))} />
      {lang === 'km' ? (
        <Stat icon={Gauge} label={t('test.kpm')} value={String(roundStat(stats.kpm))} />
      ) : (
        <Stat icon={Gauge} label={t('test.wpm')} value={String(roundStat(stats.wpm))} />
      )}
      <Stat icon={Target} label={t('test.accuracy')} value={formatPercent(stats.rawAccuracy)} />
    </div>
  );
}
