import { useEffect, useRef } from 'react';
import { Gauge, RotateCcw, Sparkles, Target, type LucideIcon } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { formatPercent, roundStat } from '../../lib/scoring';
import { AdSlot } from '../../components/AdSlot';
import type { MissedKey, TypingStats } from '../../engine';

/** Ignore Enter for a moment, so a key pressed as time runs out doesn't skip the result. */
const ENTER_GRACE_MS = 800;

interface SpeedResultProps {
  stats: TypingStats;
  missed: readonly MissedKey[];
  onAgain: () => void;
}

function BigStat({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-3xl bg-sea-50 p-6">
      <Icon aria-hidden="true" className="size-10 text-sea-700" />
      <span className="text-6xl font-bold tabular-nums text-sea-700">{value}</span>
      <span className="text-lg font-semibold">{label}</span>
    </div>
  );
}

export function SpeedResult({ stats, missed, onAgain }: SpeedResultProps) {
  const t = useT();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
    const shownAt = performance.now();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && performance.now() - shownAt > ENTER_GRACE_MS) onAgain();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [onAgain]);

  return (
    <section className="flex flex-col gap-6">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="flex items-center justify-center gap-3 text-4xl font-bold text-sea-700 focus:outline-none"
      >
        <Sparkles aria-hidden="true" className="size-9 text-sun-400" />
        {t('result.title')}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <BigStat icon={Gauge} label={t('result.wpm')} value={String(roundStat(stats.wpm))} />
        <BigStat
          icon={Target}
          label={t('result.accuracy')}
          value={formatPercent(stats.netAccuracy)}
        />
      </div>

      <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-lg text-ink-soft">
        <li>{t('result.firstTry', { n: formatPercent(stats.rawAccuracy) })}</li>
        <li>{t('result.letters', { correct: stats.correctChars, typed: stats.typedChars })}</li>
        {stats.correctedErrors > 0 && <li>{t('result.fixed', { n: stats.correctedErrors })}</li>}
        <li>{t('result.time', { n: Math.round(stats.elapsedMs / 1000) })}</li>
      </ul>

      <div className="rounded-3xl bg-sun-100 p-6">
        <h3 className="mb-3 text-xl font-bold text-sun-700">{t('result.missed')}</h3>
        {missed.length === 0 ? (
          <p className="text-lg">{t('result.noMissed')}</p>
        ) : (
          <ul className="flex flex-wrap gap-3">
            {missed.map(({ char, count }) => (
              <li key={char} className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2">
                <kbd className="min-w-10 rounded-lg border-2 border-sun-400 px-2 text-center text-2xl font-bold">
                  {char === ' ' ? t('result.space') : char}
                </kbd>
                <span className="text-ink-soft">{t('result.missedCount', { n: count })}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={onAgain}
          className="flex min-h-16 items-center gap-3 rounded-2xl bg-sea-500 px-8 text-2xl font-bold text-white hover:bg-sea-700"
        >
          <RotateCcw aria-hidden="true" className="size-7" />
          {t('result.again')}
        </button>
        <span className="text-ink-soft">{t('result.againHint')}</span>
      </div>

      <AdSlot />
    </section>
  );
}
