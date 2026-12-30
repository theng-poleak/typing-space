import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { GraduationCap, Keyboard, Pause, Play, Timer, X } from 'lucide-react';
import { Link } from 'react-router';
import type { CaptureEvent } from '../../engine';
import { useT } from '../../i18n/useT';
import { isTouchOnly } from '../../lib/device';
import type { Lang } from '../../lib/lang';
import { playSound, type SoundName } from '../../lib/sound';
import { useProgress, type GameId, type GameKey, type ScoreOrder } from '../../store/progress';
import { useSettings } from '../../store/settings';
import { xpForGame } from '../../lib/xp';
import { MuteButton } from '../../components/MuteButton';
import { pickInput } from '../../components/typing/inputSetup';
import { TypingSurface } from '../../components/typing/TypingSurface';
import { Button, LinkButton } from '../../components/ui/Button';
import { GameEnd } from './GameEnd';
import type { GameApi, GameInputHandler, GameResult } from './types';
import { useGameClock } from './useGameClock';

/** Time left: "45 sec" in short games; "9:05" in games of 2 minutes or more. */
function clockText(t: ReturnType<typeof useT>, secs: number, limitMs: number): string {
  if (limitMs < 120_000 || secs < 60) return t('game.frame.secondsLeft', { n: secs });
  const m = Math.floor(secs / 60);
  const rest = String(secs % 60).padStart(2, '0');
  return t('game.frame.minSec', { m, s: rest });
}

export type FramePhase = 'intro' | 'countdown' | 'playing' | 'paused' | 'done';

const COUNTDOWN_FROM = 3;

interface GameFrameProps {
  id: GameId;
  lang: Lang;
  title: string;
  howTo: string;
  /** Lower or higher score is better (saved best). */
  order: ScoreOrder;
  formatScore: (score: number) => string;
  /** What a screen reader should hear about the play area right now ("Press F. ..."). */
  announce: string;
  /** Extra choices on the intro screen (e.g. which keys). */
  options?: ReactNode;
  /** Called on Start and Play again, before the countdown: reset the game state. */
  onReset: () => void;
  onInput: GameInputHandler;
  /** The play area. */
  children: (api: GameApi) => ReactNode;
  /** A timed round: the timer counts down from here, then `onTimeUp` must finish the game. */
  timeLimitMs?: number;
  onTimeUp?: (api: GameApi) => void;
  /** Called on every clock tick (100 ms) while playing: move things, check for the end. */
  onTick?: (api: GameApi) => void;
  /** Keep the best per typing language (speed games: WPM and Khmer keys/min differ). */
  perLanguage?: boolean;
}

/**
 * Shared frame for every game: intro, 3-2-1 countdown, timer, pause (Esc, or leaving the
 * window), mute, and the end screen with the saved best. A game brings only its play area,
 * its input rules and its result.
 */
export function GameFrame(props: GameFrameProps) {
  const { id, lang, title, howTo, order, formatScore, announce, options } = props;
  const { onReset, onInput, children, timeLimitMs, onTimeUp, onTick, perLanguage } = props;
  const bestKey: GameKey = perLanguage ? `${id}.${lang}` : id;
  const t = useT();
  const muted = useSettings((s) => s.muted);
  const khmerInput = useSettings((s) => s.khmerInput);
  const recordGame = useProgress((p) => p.recordGame);
  const earn = useProgress((p) => p.earn);
  const bestBefore = useProgress((p) => p.games[bestKey]?.best ?? null);
  const [phase, setPhase] = useState<FramePhase>('intro');
  const [count, setCount] = useState(COUNTDOWN_FROM);
  const [result, setResult] = useState<{ game: GameResult; isBest: boolean; xp: number } | null>(
    null,
  );
  const [touch] = useState(isTouchOnly);
  // Fixed for one mount, like the typing sessions.
  const [input] = useState(() => pickInput(lang, khmerInput));
  const clock = useGameClock(phase === 'playing');

  const start = useCallback(() => {
    onReset();
    clock.reset();
    setResult(null);
    setCount(COUNTDOWN_FROM);
    setPhase('countdown');
  }, [onReset, clock]);

  // 3, 2, 1, then play. The numbers change in place; nothing moves.
  useEffect(() => {
    if (phase !== 'countdown') return;
    const id = window.setTimeout(() => {
      if (count <= 1) setPhase('playing');
      else setCount((c) => c - 1);
    }, 1000);
    return () => {
      window.clearTimeout(id);
    };
  }, [phase, count]);

  // Esc pauses (and resumes).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setPhase((p) => (p === 'playing' ? 'paused' : p === 'paused' ? 'playing' : p));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const sound = useCallback(
    (name: SoundName) => {
      playSound(name, muted);
    },
    [muted],
  );

  const finish = useCallback(
    (game: GameResult) => {
      const isBest = recordGame(bestKey, game.score, order);
      const xp = xpForGame(isBest, game.bonusXp ?? 0);
      earn(xp, Date.now());
      setResult({ game, isBest, xp });
      setPhase('done');
      playSound('done', muted);
    },
    [recordGame, earn, bestKey, order, muted],
  );

  const api: GameApi = useMemo(
    () => ({ elapsedMs: clock.elapsedMs, now: clock.read, finish, sound }),
    [clock.elapsedMs, clock.read, finish, sound],
  );
  // Input handlers read the exact clock, not the last 100 ms tick.
  const liveApi = useRef(api);
  useEffect(() => {
    liveApi.current = api;
  });

  // A timed round ends once, when the clock reaches the limit.
  const timeUpFired = useRef(false);
  useEffect(() => {
    if (phase !== 'playing') return;
    if (timeLimitMs === undefined || clock.elapsedMs < timeLimitMs) {
      timeUpFired.current = false;
      return;
    }
    if (timeUpFired.current) return;
    timeUpFired.current = true;
    onTimeUp?.({ ...liveApi.current, elapsedMs: timeLimitMs });
  }, [phase, clock.elapsedMs, timeLimitMs, onTimeUp]);

  // Games that move on their own get every tick.
  useEffect(() => {
    if (phase === 'playing') onTick?.(liveApi.current);
  }, [phase, clock.elapsedMs, onTick]);

  // Event handlers read the phase from a ref: calling the game from inside a state
  // updater could run it twice (React may call updaters twice in development).
  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const onCapture = useCallback(
    (event: CaptureEvent) => {
      if (event.type === 'key' && event.key === 'Escape') return; // handled above
      const p = phaseRef.current;
      // "Press any key to keep going": the key that resumes does not count.
      if (p === 'paused') {
        setPhase('playing');
        return;
      }
      if (p !== 'playing') return;
      const resolved = input.resolve(event);
      if (resolved.kind !== 'ignore') {
        onInput(resolved, { ...liveApi.current, elapsedMs: clock.read() });
      }
    },
    [input, onInput, clock],
  );

  const onFocusLost = useCallback(() => {
    setPhase((p) => (p === 'playing' ? 'paused' : p));
  }, []);

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="display text-40">{title}</h1>
      <div className="flex items-center gap-2">
        <MuteButton />
        <Link
          to="/play"
          className="inline-flex min-h-11 items-center gap-1 rounded-btn px-3 text-16 font-semibold hover:bg-surface"
        >
          <X aria-hidden className="size-5" />
          {t('game.frame.quit')}
        </Link>
      </div>
    </header>
  );

  if (phase === 'intro') {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <section className="flex max-w-3xl flex-col gap-5 rounded-card bg-surface p-8">
          <h2 className="text-20 font-semibold">{t('game.frame.howTo')}</h2>
          <p className="text-20">{howTo}</p>
          {touch ? (
            <>
              <p className="flex items-center gap-2 text-16 text-muted">
                <Keyboard aria-hidden className="size-5 shrink-0" />
                {t('game.frame.keyboardNeeded')}
              </p>
              <div>
                <LinkButton to="/learn" variant="primary" icon={GraduationCap}>
                  {t('game.frame.toLessons')}
                </LinkButton>
              </div>
            </>
          ) : (
            <>
              {options}
              <p className="text-14 text-muted">{t('game.frame.pauseHint')}</p>
              <div>
                <Button variant="primary" size="lg" icon={Play} onClick={start}>
                  {t('game.frame.start')}
                </Button>
              </div>
            </>
          )}
        </section>
      </div>
    );
  }

  if (phase === 'done' && result) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <GameEnd
          result={result.game}
          isBest={result.isBest}
          xp={result.xp}
          bestText={bestBefore === null ? null : formatScore(bestBefore)}
          lang={lang}
          onAgain={start}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {header}
      <div className="flex items-center gap-2 text-20 tabular-nums">
        <Timer aria-hidden className="size-5 text-muted" />
        <span className="sr-only">
          {t(timeLimitMs === undefined ? 'game.frame.time' : 'test.timeLeft')}
        </span>
        <span className="font-semibold">
          {timeLimitMs === undefined
            ? t('game.frame.elapsed', { n: (clock.elapsedMs / 1000).toFixed(1) })
            : clockText(
                t,
                Math.max(0, Math.ceil((timeLimitMs - clock.elapsedMs) / 1000)),
                timeLimitMs,
              )}
        </span>
      </div>
      <div className="relative">
        <p id={`${id}-announce`} className="sr-only" aria-live="polite">
          {phase === 'playing' ? announce : ''}
        </p>
        <TypingSurface
          describedBy={`${id}-announce`}
          mode={input.captureMode}
          onCapture={onCapture}
          onFocusLost={onFocusLost}
        >
          {children(api)}
        </TypingSurface>
        {phase === 'countdown' && (
          <div
            role="status"
            aria-live="assertive"
            className="absolute inset-0 flex items-center justify-center rounded-card bg-bg/95"
          >
            <span lang="en" className="display text-96 text-primary">
              {count}
            </span>
          </div>
        )}
        {phase === 'paused' && (
          <div
            role="status"
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-card bg-bg/95"
          >
            <p className="display flex items-center gap-3 text-40">
              <Pause aria-hidden className="size-9" />
              {t('test.paused.title')}
            </p>
            <p className="text-20">{t('test.paused.body')}</p>
            <Button
              variant="primary"
              icon={Play}
              onClick={() => {
                setPhase('playing');
              }}
            >
              {t('game.frame.resume')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
