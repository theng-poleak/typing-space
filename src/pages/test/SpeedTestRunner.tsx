import { useEffect, useId, useState } from 'react';
import { ClipboardX, Info, Keyboard, RotateCcw, Smartphone } from 'lucide-react';
import { Notice } from '../../components/typing/Notice';
import { PauseOverlay } from '../../components/typing/PauseOverlay';
import { useT } from '../../i18n/useT';
import { getTopMissed } from '../../engine';
import { TypingSurface } from '../../components/typing/TypingSurface';
import { TypingText } from '../../components/typing/TypingText';
import { Button } from '../../components/ui/Button';
import { LiveStats } from './LiveStats';
import { SpeedResult } from './SpeedResult';
import { KHMER_PLACEHOLDER, useSpeedTest, type SpeedTestOptions } from './useSpeedTest';
import { OnScreenKeyboard } from '../../components/keyboard/OnScreenKeyboard';
import { useSettings } from '../../store/settings';
import { useProgress } from '../../store/progress';
import { xpForTest } from '../../lib/xp';

const PASTE_NOTICE_MS = 3000;

export function SpeedTestRunner(options: SpeedTestOptions) {
  const t = useT();
  const textId = useId();
  const { lang } = options;
  const test = useSpeedTest(options);
  const showKeyboard = useSettings((s) => s.showKeyboard);
  const { state, phase, stats, remainingMs, restart } = test;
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

  // Save the finished test once (a test that ends before any key press is not saved).
  const recordTest = useProgress((p) => p.recordTest);
  const earn = useProgress((p) => p.earn);
  const addMisses = useProgress((p) => p.addMisses);
  const saved = phase === 'done' && stats.keystrokes > 0;
  useEffect(() => {
    if (!saved) return;
    recordTest({
      lang,
      duration: options.duration,
      speed: lang === 'km' ? stats.kpm : stats.wpm,
      accuracy: stats.rawAccuracy ?? 0,
      at: Date.now(),
    });
    addMisses(lang, state.missed);
    earn(xpForTest(options.duration), Date.now());
    // Record once, when the test ends; stats are final at that point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  if (phase === 'done') {
    return (
      <SpeedResult
        lang={lang}
        stats={stats}
        missed={getTopMissed(state)}
        xp={saved ? xpForTest(options.duration) : null}
        onAgain={restart}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <LiveStats lang={lang} stats={stats} remainingMs={remainingMs} />

      <p id={textId} className="sr-only">
        {state.target.join('')}
      </p>
      <div className="relative">
        <TypingSurface
          mode={test.captureMode}
          onCapture={test.onCapture}
          onFocusLost={test.onFocusLost}
          onPasteBlocked={() => {
            setPasteNotice(true);
          }}
          describedBy={textId}
        >
          <TypingText
            target={state.target}
            status={state.status}
            position={state.position}
            lang={lang}
            breaks={test.breaks}
            compact={showKeyboard && !test.touch}
          />
        </TypingSurface>
        {phase === 'paused' && <PauseOverlay onStartOver={restart} />}
      </div>

      {showKeyboard && !test.touch ? (
        <OnScreenKeyboard lang={lang} hint={test.hint} wrongCode={test.wrongCode} />
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          {phase === 'ready' && <Notice icon={Info}>{t('test.startHint')}</Notice>}
          {test.usingQwertyMap && <Notice icon={Info}>{t('test.layoutFallback')}</Notice>}
          {test.touch && <Notice icon={Smartphone}>{t('test.phoneNote')}</Notice>}
          {lang === 'km' && (
            <Notice icon={Keyboard}>
              {t(options.khmerInput === 'nida' ? 'test.nidaNote' : 'test.systemNote')}
            </Notice>
          )}
          {lang === 'km' && KHMER_PLACEHOLDER && (
            <Notice icon={Info}>{t('test.placeholderNote')}</Notice>
          )}
        </div>
        <Button icon={RotateCcw} onClick={restart}>
          {t('test.newTest')}
        </Button>
      </div>

      <div role="status" className="min-h-8">
        {pasteNotice && (
          <span className="inline-flex items-center gap-2 text-16 text-error">
            <ClipboardX aria-hidden="true" className="size-5" />
            {t('test.pasteBlocked')}
          </span>
        )}
      </div>
    </div>
  );
}
