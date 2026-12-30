import { useEffect, useRef } from 'react';
import { RotateCcw, Target, Timer } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { formatPercent, roundStat } from '../../lib/scoring';
import { AdSlot } from '../../components/AdSlot';
import { ShareCard } from '../../components/ShareCard';
import { XpEarned } from '../../components/XpEarned';
import { Button } from '../../components/ui/Button';
import type { MissedKey, TypingStats } from '../../engine';
import { MissedKeys } from './MissedKeys';
import { keyLabel } from '../../lib/keyLabel';
import { capText } from '../../components/keyboard/keyCaps';

/** Ignore Enter for a moment, so a key pressed as time runs out doesn't skip the result. */
const ENTER_GRACE_MS = 800;

interface SpeedResultProps {
  lang: 'en' | 'km';
  stats: TypingStats;
  missed: readonly MissedKey[];
  /** XP saved for this test, or null if it was not saved (no key pressed). */
  xp: number | null;
  onAgain: () => void;
}

export function SpeedResult({ lang, stats, missed, xp, onAgain }: SpeedResultProps) {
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

  const top = missed[0];
  const advice =
    stats.errors === 0 || !top
      ? t('result.noMistakes')
      : t(stats.errors === 1 ? 'result.oneMistake' : 'result.mistakes', {
          n: stats.errors,
          key: keyLabel(capText(top.char) || top.char, t),
        });

  return (
    <section className="flex flex-col gap-10">
      <h2 ref={headingRef} tabIndex={-1} className="display text-40 focus:outline-none">
        {t('result.title')}
      </h2>

      <div className="flex flex-wrap items-end gap-x-12 gap-y-6">
        <p className="flex flex-col">
          <span lang="en" className="display text-96 leading-none text-primary">
            {roundStat(lang === 'km' ? stats.kpm : stats.wpm)}
          </span>
          <span className="text-20 font-semibold">
            {t(lang === 'km' ? 'result.kpm' : 'result.wpm')}
          </span>
          {lang === 'km' && (
            <span className="text-16 text-muted">
              {t('result.keystrokeWpm', { n: roundStat(stats.keystrokeWpm) })}
            </span>
          )}
        </p>
        <dl className="flex flex-wrap gap-x-10 gap-y-3 pb-2 text-20">
          <div className="flex items-center gap-2">
            <Target aria-hidden="true" className="size-5 text-muted" />
            <dt className="text-muted">{t('result.accuracy')}</dt>
            <dd className="font-semibold tabular-nums">{formatPercent(stats.rawAccuracy)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Timer aria-hidden="true" className="size-5 text-muted" />
            <dt className="text-muted">{t('result.timeLabel')}</dt>
            <dd className="font-semibold tabular-nums">
              {t('result.seconds', { n: Math.round(stats.elapsedMs / 1000) })}
            </dd>
          </div>
        </dl>
      </div>

      {xp !== null && <XpEarned amount={xp} />}

      <div className="flex flex-col gap-4 rounded-card bg-surface p-6">
        <p className="text-20 font-semibold">{advice}</p>
        <MissedKeys lang={lang} missed={missed} />
        <p className="text-14 text-muted">
          {t('result.letters', { correct: stats.correctChars, typed: stats.typedChars })}
          {stats.correctedErrors > 0 && ` · ${t('result.fixed', { n: stats.correctedErrors })}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button variant="primary" size="lg" icon={RotateCcw} onClick={onAgain}>
          {t('result.again')}
        </Button>
        <span className="text-16 text-muted">{t('result.againHint')}</span>
      </div>

      {xp !== null && (
        <ShareCard
          score={String(roundStat(lang === 'km' ? stats.kpm : stats.wpm))}
          label={t(lang === 'km' ? 'result.kpm' : 'result.wpm')}
        />
      )}

      <div className="pt-12">
        <AdSlot />
      </div>
    </section>
  );
}
