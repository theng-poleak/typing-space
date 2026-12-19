import { useEffect, useId, useState } from 'react';
import { ClipboardX, Pause, RotateCcw } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { getTopMissed } from '../../engine';
import { TypingSurface } from '../../components/typing/TypingSurface';
import { TypingText } from '../../components/typing/TypingText';
import { LiveStats } from './LiveStats';
import { SpeedResult } from './SpeedResult';
import { useSpeedTest, type Duration } from './useSpeedTest';

const PASTE_NOTICE_MS = 3000;

export function SpeedTestRunner({ duration }: { duration: Duration }) {
  const t = useT();
  const textId = useId();
  const { state, phase, stats, remainingMs, onCapture, onFocusLost, restart } =
    useSpeedTest(duration);
  const [pasteNotice, setPasteNotice] = useState(false);

  useEffect(() => {
    if (!pasteNotice) return;
    const id = window.setTimeout(() => {
      setPasteNotice(false);
    }, PASTE_NOTICE_MS);
    return () => {
      window.clearTimeout(id);
    };
  }, [pasteNotice]);

  if (phase === 'done') {
    return <SpeedResult stats={stats} missed={getTopMissed(state)} onAgain={restart} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <LiveStats stats={stats} remainingMs={remainingMs} />

      <p id={textId} className="sr-only">
        {state.target.join('')}
      </p>
      <TypingSurface
        mode="keys"
        onCapture={onCapture}
        onFocusLost={onFocusLost}
        onPasteBlocked={() => {
          setPasteNotice(true);
        }}
        describedBy={textId}
      >
        <TypingText
          target={state.target}
          status={state.status}
          position={state.position}
          lang="en"
        />
        {phase === 'paused' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-3xl bg-sun-100/95">
            <Pause aria-hidden="true" className="size-12 text-sun-700" />
            <p className="text-3xl font-bold text-sun-700">{t('test.paused.title')}</p>
            <p className="text-xl">{t('test.paused.body')}</p>
          </div>
        )}
      </TypingSurface>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg text-ink-soft">{phase === 'ready' ? t('test.startHint') : ''}</p>
        <button
          type="button"
          onClick={restart}
          className="flex min-h-12 items-center gap-2 rounded-2xl bg-sky-100 px-5 text-lg font-semibold text-sky-700 hover:bg-sky-700 hover:text-white"
        >
          <RotateCcw aria-hidden="true" className="size-5" />
          {t('test.newTest')}
        </button>
      </div>

      <div role="status" className="min-h-8 text-center">
        {pasteNotice && (
          <span className="inline-flex items-center gap-2 rounded-2xl bg-oops-bg px-4 py-2 text-lg text-oops">
            <ClipboardX aria-hidden="true" className="size-5" />
            {t('test.pasteBlocked')}
          </span>
        )}
      </div>
    </div>
  );
}
