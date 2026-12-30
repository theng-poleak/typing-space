import { useCallback, useEffect, useId } from 'react';
import { Info, Smartphone, X } from 'lucide-react';
import { Link } from 'react-router';
import { createSession, getTopMissed } from '../../engine';
import type { LessonDef } from '../../content';
import { useT } from '../../i18n/useT';
import type { Lang } from '../../lib/lang';
import { starsFor } from '../../lib/lessonScore';
import { formatPercent } from '../../lib/scoring';
import { xpForLesson } from '../../lib/xp';
import { useProgress } from '../../store/progress';
import { useSettings } from '../../store/settings';
import { OnScreenKeyboard } from '../../components/keyboard/OnScreenKeyboard';
import { Notice } from '../../components/typing/Notice';
import { PauseOverlay } from '../../components/typing/PauseOverlay';
import { TypingSurface } from '../../components/typing/TypingSurface';
import { TypingText } from '../../components/typing/TypingText';
import { useTypingSession } from '../../components/typing/useTypingSession';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { LessonResult } from './LessonResult';
import { lessonSubtitle } from './lessonLabels';

/** Middle dot between the lesson number and its keys. */
const SEPARATOR = '\u00B7';

interface LessonPlayerProps {
  lang: Lang;
  lesson: LessonDef;
  index: number;
  nextLessonId: string | null;
  onRetry: () => void;
}

/** One lesson: block mode (the cursor waits for the right key), calm screen. */
export function LessonPlayer({ lang, lesson, index, nextLessonId, onRetry }: LessonPlayerProps) {
  const t = useT();
  const textId = useId();
  const khmerInput = useSettings((s) => s.khmerInput);
  const showKeyboard = useSettings((s) => s.showKeyboard);
  const recordLesson = useProgress((p) => p.recordLesson);
  const earn = useProgress((p) => p.earn);
  const addMisses = useProgress((p) => p.addMisses);
  const create = useCallback(() => {
    const raw = lesson.lines.join(' ');
    return { raw, session: createSession({ target: raw, lang, errorMode: 'block' }) };
  }, [lesson, lang]);
  const run = useTypingSession({ lang, khmerInput, create });
  const { state, phase, stats } = run;
  const stars = starsFor(stats.rawAccuracy);

  const done = phase === 'done';
  useEffect(() => {
    if (!done) return;
    recordLesson(
      lang,
      lesson.id,
      {
        stars,
        speed: lang === 'km' ? stats.kpm : stats.wpm,
        accuracy: stats.rawAccuracy ?? 0,
      },
      Date.now(),
    );
    addMisses(lang, state.missed);
    earn(xpForLesson(stars), Date.now());
    // Record once, when the lesson ends; stats are final at that point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (done) {
    return (
      <LessonResult
        lang={lang}
        stars={stars}
        xp={xpForLesson(stars)}
        stats={stats}
        missed={getTopMissed(state)}
        nextLessonId={nextLessonId}
        onRetry={onRetry}
      />
    );
  }

  const pct = state.target.length > 0 ? (state.position / state.target.length) * 100 : 0;
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-20">
            <span className="font-semibold">{t('learn.lesson', { n: index + 1 })}</span>
            <span className="px-2 text-muted">{SEPARATOR}</span>
            <span lang={lang}>{lessonSubtitle(t, lang, lesson)}</span>
          </p>
          <div className="flex items-center gap-6">
            <span className="text-16 text-muted tabular-nums">
              {t('test.accuracy')} {formatPercent(stats.rawAccuracy)}
            </span>
            <Link
              to="/learn"
              className="inline-flex min-h-11 items-center gap-1 rounded-btn px-3 text-16 font-semibold hover:bg-surface"
            >
              <X aria-hidden className="size-5" />
              {t('lesson.exit')}
            </Link>
          </div>
        </div>
        <ProgressBar value={pct} label={t('lesson.progress')} />
      </header>

      <p id={textId} className="sr-only">
        {state.target.join('')}
      </p>
      <div className="relative">
        <TypingSurface
          mode={run.captureMode}
          onCapture={run.onCapture}
          onFocusLost={run.onFocusLost}
          describedBy={textId}
        >
          <TypingText
            target={state.target}
            status={state.status}
            position={state.position}
            lang={lang}
            breaks={run.breaks}
            compact={showKeyboard && !run.touch}
          />
        </TypingSurface>
        {phase === 'paused' && <PauseOverlay onStartOver={onRetry} />}
      </div>

      {showKeyboard && !run.touch ? (
        <OnScreenKeyboard lang={lang} hint={run.hint} wrongCode={run.wrongCode} />
      ) : null}

      <div className="flex flex-col gap-2">
        {phase === 'ready' && <Notice icon={Info}>{t('lesson.startHint')}</Notice>}
        {run.usingQwertyMap && <Notice icon={Info}>{t('test.layoutFallback')}</Notice>}
        {run.touch && <Notice icon={Smartphone}>{t('test.phoneNote')}</Notice>}
      </div>
    </div>
  );
}
