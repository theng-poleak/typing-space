import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyInput,
  BACKSPACE,
  createAutoResolver,
  createMapResolver,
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
import { isTouchOnly } from '../../lib/device';
import { zwspBreakPoints } from '../../lib/khmer';
import { buildReverseMap, nextKeyHint } from '../../lib/keyHints';
import { ENGLISH_QWERTY, KHMER_NIDA, toKeyMap } from '../../layouts';
import type { KhmerInput } from '../../store/settings';
import type { Lang } from '../../lib/lang';
import type { CaptureMode } from './useTypingCapture';

export type TypingPhase = 'ready' | 'running' | 'paused' | 'done';

const TICK_MS = 100;
const REVERSE = { en: buildReverseMap(ENGLISH_QWERTY), km: buildReverseMap(KHMER_NIDA) };
const QWERTY_MAP = toKeyMap(ENGLISH_QWERTY);
const NIDA_MAP = toKeyMap(KHMER_NIDA);
const now = () => performance.now();
const never = () => false;

/** One typing run: the engine session plus the text as written (U+200B kept). */
export interface TypingRun {
  session: SessionState;
  raw: string;
}

export function phaseOf(state: SessionState): TypingPhase {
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

export interface TypingSessionOptions {
  lang: Lang;
  khmerInput: KhmerInput;
  /** Builds a fresh run (on mount and on restart). */
  create: () => TypingRun;
  /** Called after each key; may return a longer run (endless Speed Test text). */
  extend?: (run: TypingRun) => TypingRun;
}

/**
 * Shared driver for the Speed Test, lessons and the placement check: input setup,
 * pause / "press any key to keep going", timer ticks, next-key and wrong-key hints.
 * Remount (key) to change the language or Khmer input mode.
 */
export function useTypingSession({ lang, khmerInput, create, extend }: TypingSessionOptions) {
  const [run, setRun] = useState(create);
  const [clock, setClock] = useState(now);
  // Fixed for one mount; the resolver keeps its own small state (the QWERTY switch).
  const [input] = useState(() => pickInput(lang, khmerInput));
  const [usingQwertyMap, setUsingQwertyMap] = useState(false);
  const state = run.session;
  const phase = phaseOf(state);

  const restart = useCallback(() => {
    setRun(create());
    setClock(now());
  }, [create]);

  // While running, tick so timers move and timed runs end on time.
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
        const next = { ...r, session: applyInput(s, resolved, event.timestamp) };
        return extend ? extend(next) : next;
      });
      setClock(event.timestamp);
    },
    [input, extend],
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

  return {
    state,
    phase,
    stats: getStats(state, clock),
    breaks,
    hint,
    wrongCode,
    captureMode: input.captureMode,
    touch: input.touch,
    usingQwertyMap,
    onCapture,
    onFocusLost,
    restart,
  };
}
