import { Gauge, Target, Timer, type LucideIcon } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { formatPercent, roundStat } from '../../lib/scoring';
import type { TypingStats } from '../../engine';

function Tile({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-sea-50 px-4 py-3">
      <Icon aria-hidden="true" className="size-7 text-sea-700" />
      <div>
        <div className="text-sm font-semibold text-ink-soft">{label}</div>
        <div className="text-2xl font-bold tabular-nums">{value}</div>
      </div>
    </div>
  );
}

export function LiveStats({ stats, remainingMs }: { stats: TypingStats; remainingMs: number }) {
  const t = useT();
  return (
    <div className="grid grid-cols-3 gap-3">
      <Tile icon={Timer} label={t('test.timeLeft')} value={String(Math.ceil(remainingMs / 1000))} />
      <Tile icon={Gauge} label={t('test.wpm')} value={String(roundStat(stats.wpm))} />
      <Tile icon={Target} label={t('test.accuracy')} value={formatPercent(stats.netAccuracy)} />
    </div>
  );
}
