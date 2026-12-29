import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyInput,
  BACKSPACE,
  createAutoResolver,
  createMapResolver,
  createSession,
  extendTarget,
  getStats,
  isFinished,
  isPaused,
  pause,
  resume,
  textResolver,
  tick,
  type CaptureEvent,
  type Resolver,
  type SessionState,
} from '../../engine';
import { buildPracticeText } from '../../lib/speedText';
import { isTouchOnly } from '../../lib/device';
import { zwspBreakPoints } from '../../lib/khmer';
import { buildReverseMap, nextKeyHint } from '../../lib/keyHints';
import type { CaptureMode } from '../../components/typing/useTypingCapture';
import { ENGLISH_QWERTY, KHMER_NIDA, toKeyMap } from '../../layouts';
import type { KhmerInput } from '../../store/settings';
import type { Lang } from '../../lib/lang';
import enPool from '../../content/speedtest/en.json';
import kmPool from '../../content/speedtest/km.json';

export const DURATIONS = [15, 30, 60] as const;
export type Duration = (typeof DURATIONS)[number];
export type TestPhase = 'ready' | 'running' | 'paused' | 'done';

/** Keep at least this many characters ahead of the cursor. */
const LOOKAHEAD = 120;
const TICK_MS = 100;

const POOLS: Record<Lang, readonly string[]> = { en: enPool.sentences, km: kmPool.sentences };
/** True while the Khmer sentences are still the owner's placeholders. */
export const KHMER_PLACEHOLDER = kmPool.placeholder;

const REVERSE = { en: buildReverseMap(ENGLISH_QWERTY), km: buildReverseMap(KHMER_NIDA) };
const QWERTY_MAP = toKeyMap(ENGLISH_QWERTY);
const NIDA_MAP = toKeyMap(KHMER_NIDA);

const now = () => performance.now();

export interface SpeedTestOptions {
  duration: Duration;
  lang: Lang;
  khmerInput: KhmerInput;
}

interface Run {
  session: SessionState;
  /** The text as written, with U+200B kept, so Khmer lines can break between words. */
  raw: string;
}

function newRun({ duration, lang }: SpeedTestOptions): Run {
  const raw = buildPracticeText(POOLS[lang], 300);
  return {
    raw,
    session: createSession({
      target: raw,
      lang,
      errorMode: 'advance',
      timeLimitMs: duration * 1000,
    }),
  };
}

export function phaseOf(state: SessionState): TestPhase {
  if (isFinished(state)) return 'done';
  if (isPaused(state)) return 'paused';
  return state.startedAt === null ? 'ready' : 'running';
}

/**
 * How keys are read. Phones always use text events. English: "auto" (OS layout first,
 * QWERTY fallback). Khmer: the built-in NiDA map, or the computer's own Khmer keyboard
 * (text events after IME composition).
 */
interface InputSetup {
  captureMode: CaptureMode;
  /** Phones and tablets: no physical keys to point at. */
  touch: boolean;
  resolve: Resolver;
  /** English only: true once the QWERTY fallback took over. */
  usingMap: () => boolean;
}

const never = () => false;

function pickInput(lang: Lang, khmerInput: KhmerInput): InputSetup {
  const textMode = { captureMode: 'text', resolve: textResolver, usingMap: never } as const;
  if (isTouchOnly()) return { ...textMode, touch: true };
  if (lang === 'km') {
    if (khmerInput === 'system') return { ...textMode, touch: false };
    const nida = createMapResolver(NIDA_MAP);
    return { captureMode: 'keys', touch: false, resolve: nida, usingMap: never };
  }
  const auto = createAutoResolver(QWERTY_MAP);
  return {
    captureMode: 'keys',
    touch: false,
    resolve: auto.resolve,
    usingMap: () => auto.usingMap,
  };
}

/**
 * Runs one speed test on top of the typing engine. Remount (key) to change the duration,
 * language or Khmer input mode.
 */
export function useSpeedTest(options: SpeedTestOptions) {
  const { lang, khmerInput } = options;
  const [run, setRun] = useState(() => newRun(options));
  const [clock, setClock] = useState(now);
  // Fixed for one mount; the resolver keeps its own small state (the QWERTY switch).
  const [input] = useState(() => pickInput(lang, khmerInput));
  const { captureMode } = input;
  const [usingQwertyMap, setUsingQwertyMap] = useState(false);
  const state = run.session;
  const phase = phaseOf(state);

  const restart = useCallback(() => {
    setRun(newRun(options));
    setClock(now());
    // options is a fresh object each render; its fields are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.duration, options.lang]);

  // While running, tick so the timer moves and the test ends on time.
  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      const t = now();
      setClock(t);
      setRun((r) => ({ ...r, session: tick(r.session, t) }));
    }, TICK_MS);
    return () => {
      window.clearInterval(id);
    };
  }, [phase]);

  const onCapture = useCallback(
    (event: CaptureEvent) => {
      // Resolve outside the state updater: the auto resolver remembers the layout switch.
      const resolved = input.resolve(event);
      if (input.usingMap()) setUsingQwertyMap(true);
      setRun((r) => {
        const s = r.session;
        // "Press any key to keep going": the key that resumes is not typed.
        if (isPaused(s)) return { ...r, session: resume(s, event.timestamp) };
        if (isFinished(s)) return r;
        let next = applyInput(s, resolved, event.timestamp);
        let raw = r.raw;
        if (next.target.length - next.position < LOOKAHEAD) {
          const more = ' ' + buildPracticeText(POOLS[lang], LOOKAHEAD * 2);
          next = extendTarget(next, more);
          raw += more;
        }
        return { raw, session: next };
      });
      setClock(event.timestamp);
    },
    [input, lang],
  );

  // pause() does nothing before the first key or after the end.
  const onFocusLost = useCallback(() => {
    const t = now();
    setRun((r) => ({ ...r, session: pause(r.session, t) }));
    setClock(t);
  }, []);

  const breaks = useMemo(
    () => (lang === 'km' ? zwspBreakPoints(run.raw) : undefined),
    [lang, run.raw],
  );
  // Memoised so the keyboard (a memo component) skips the 10-per-second timer ticks.
  const hint = useMemo(
    () => nextKeyHint(state.target, state.position, REVERSE[lang]),
    [state.target, state.position, lang],
  );
  const last = state.log[state.log.length - 1];
  const wrongCode =
    last && !last.ok && last.input !== BACKSPACE
      ? (REVERSE[lang].get(last.input)?.code ?? null)
      : null;

  const stats = getStats(state, clock);
  return {
    state,
    phase,
    stats,
    breaks,
    hint,
    wrongCode,
    remainingMs: Math.max(0, options.duration * 1000 - stats.elapsedMs),
    captureMode,
    touch: input.touch,
    usingQwertyMap,
    onCapture,
    onFocusLost,
    restart,
  };
}
