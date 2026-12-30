import { useEffect, useRef } from 'react';
import { ArrowRight, Gauge, List, RotateCcw, Target, Timer } from 'lucide-react';
import { useT } from '../../i18n/useT';
import type { MissedKey, TypingStats } from '../../engine';
import type { Lang } from '../../lib/lang';
import { nextStep, PASS_ACCURACY, type Stars as StarCount } from '../../lib/lessonScore';
import { formatPercent, roundStat } from '../../lib/scoring';
import { AdSlot } from '../../components/AdSlot';
import { XpEarned } from '../../components/XpEarned';
import { Button, LinkButton } from '../../components/ui/Button';
import { MissedKeys } from '../test/MissedKeys';
import { Stars } from './Stars';

interface LessonResultProps {
  lang: Lang;
  stars: StarCount;
  xp: number;
  stats: TypingStats;
  missed: readonly MissedKey[];
  nextLessonId: string | null;
  onRetry: () => void;
}

/** WPM, accuracy, time, missed keys and one clear next step (one primary button). */
export function LessonResult({
  lang,
  stars,
  xp,
  stats,
  missed,
  nextLessonId,
  onRetry,
}: LessonResultProps) {
  const t = useT();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  const step = nextStep(stars, nextLessonId !== null);
  const speed =
    lang === 'km'
      ? t('lessonResult.kpm', { n: roundStat(stats.kpm) })
      : t('lessonResult.wpm', { n: roundStat(stats.wpm) });

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h1 ref={headingRef} tabIndex={-1} className="display text-40 focus:outline-none">
          {t(stars > 0 ? 'lessonResult.passed' : 'lessonResult.notPassed')}
        </h1>
        <Stars n={stars} size="lg" />
        {stars === 0 && (
          <p className="text-20">{t('lessonResult.passHint', { n: PASS_ACCURACY })}</p>
        )}
      </div>

      <dl className="flex flex-wrap gap-x-10 gap-y-3 text-20">
        <div className="flex items-center gap-2">
          <Target aria-hidden className="size-5 text-muted" />
          <dt className="text-muted">{t('result.accuracy')}</dt>
          <dd className="font-semibold tabular-nums">{formatPercent(stats.rawAccuracy)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <Gauge aria-hidden className="size-5 text-muted" />
          <dt className="text-muted">{t('lessonResult.speed')}</dt>
          <dd className="font-semibold tabular-nums">{speed}</dd>
        </div>
        <div className="flex items-center gap-2">
          <Timer aria-hidden className="size-5 text-muted" />
          <dt className="text-muted">{t('result.timeLabel')}</dt>
          <dd className="font-semibold tabular-nums">
            {t('result.seconds', { n: Math.round(stats.elapsedMs / 1000) })}
          </dd>
        </div>
      </dl>

      <XpEarned amount={xp} />

      {missed.length > 0 && (
        <div className="rounded-card bg-surface p-6">
          <MissedKeys lang={lang} missed={missed} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        {step === 'next' && nextLessonId && (
          <LinkButton
            to={`/learn/${lang}/${nextLessonId}`}
            variant="primary"
            size="lg"
            icon={ArrowRight}
          >
            {t('lessonResult.next')}
          </LinkButton>
        )}
        {step === 'test' && (
          <LinkButton to="/test" variant="primary" size="lg" icon={Gauge}>
            {t('lessonResult.test')}
          </LinkButton>
        )}
        <Button
          variant={step === 'retry' ? 'primary' : 'secondary'}
          size={step === 'retry' ? 'lg' : 'md'}
          icon={RotateCcw}
          onClick={onRetry}
        >
          {t('lessonResult.retry')}
        </Button>
        <LinkButton to="/learn" variant="quiet" icon={List}>
          {t('lesson.back')}
        </LinkButton>
      </div>

      <div className="pt-12">
        <AdSlot />
      </div>
    </section>
  );
}
