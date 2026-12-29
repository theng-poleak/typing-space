import { useEffect, useId } from 'react';
import { ArrowRight, Info, List, X } from 'lucide-react';
import { Link } from 'react-router';
import { lessonsFor } from '../../content';
import { useT } from '../../i18n/useT';
import { placementStart } from '../../lib/lessonScore';
import { formatPercent, roundStat } from '../../lib/scoring';
import { useProgress } from '../../store/progress';
import { useSettings } from '../../store/settings';
import { Notice } from '../../components/typing/Notice';
import { PauseOverlay } from '../../components/typing/PauseOverlay';
import { TypingSurface } from '../../components/typing/TypingSurface';
import { TypingText } from '../../components/typing/TypingText';
import { LinkButton } from '../../components/ui/Button';
import { LiveStats } from '../test/LiveStats';
import { useSpeedTest } from '../test/useSpeedTest';

const IDS = lessonsFor('en').map((l) => l.id);

/** 30-second English check that opens the lessons a player doesn't need. */
export function PlacementPage() {
  const t = useT();
  const textId = useId();
  const khmerInput = useSettings((s) => s.khmerInput);
  const typingLang = useSettings((s) => s.typingLang);
  const setPlacement = useProgress((p) => p.setPlacement);
  const test = useSpeedTest({ duration: 30, lang: 'en', khmerInput });
  const { state, phase, stats } = test;
  const start = placementStart(stats.wpm, stats.rawAccuracy, IDS);

  const done = phase === 'done';
  useEffect(() => {
    if (done) setPlacement('en', start);
    // Save once, when the check ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const exit = (
    <Link
      to="/learn"
      className="inline-flex min-h-11 items-center gap-1 rounded-btn px-3 text-16 font-semibold hover:bg-surface"
    >
      <X aria-hidden className="size-5" />
      {t('lesson.exit')}
    </Link>
  );

  if (done) {
    const startId = IDS[start] ?? IDS[0] ?? '';
    return (
      <section className="flex max-w-3xl flex-col gap-6">
        <h1 className="display text-40">{t('placement.resultTitle')}</h1>
        <p className="text-20">
          {t('placement.measured', {
            wpm: roundStat(stats.wpm),
            accuracy: formatPercent(stats.rawAccuracy),
          })}
        </p>
        <p className="text-20">
          {start === 0 ? t('placement.fromStart') : t('placement.skipped', { n: start })}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <LinkButton to={`/learn/en/${startId}`} variant="primary" size="lg" icon={ArrowRight}>
            {t('placement.startAt', { n: start + 1 })}
          </LinkButton>
          <LinkButton to="/learn" variant="quiet" icon={List}>
            {t('lesson.back')}
          </LinkButton>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex max-w-2xl flex-col gap-2">
          <h1 className="display text-40">{t('placement.title')}</h1>
          <p className="text-16 text-muted">{t('placement.intro')}</p>
          {typingLang === 'km' && <Notice icon={Info}>{t('placement.englishOnly')}</Notice>}
        </div>
        {exit}
      </header>
      <LiveStats lang="en" stats={stats} remainingMs={test.remainingMs} />
      <p id={textId} className="sr-only">
        {state.target.join('')}
      </p>
      <div className="relative">
        <TypingSurface
          mode={test.captureMode}
          onCapture={test.onCapture}
          onFocusLost={test.onFocusLost}
          describedBy={textId}
        >
          <TypingText
            target={state.target}
            status={state.status}
            position={state.position}
            lang="en"
          />
        </TypingSurface>
        {phase === 'paused' && <PauseOverlay onStartOver={test.restart} />}
      </div>
      {phase === 'ready' && <Notice icon={Info}>{t('test.startHint')}</Notice>}
      {test.usingQwertyMap && <Notice icon={Info}>{t('test.layoutFallback')}</Notice>}
    </div>
  );
}
