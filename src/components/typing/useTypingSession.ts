import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyInput,
  BACKSPACE,
  getStats,
  isFinished,
  isPaused,
  pause,
  resume,
  tick,
  type CaptureEvent,
  type SessionState,
} from '../../engine';
import { zwspBreakPoints } from '../../lib/khmer';
import { nextKeyHint } from '../../lib/keyHints';
import type { KhmerInput } from '../../store/settings';
import type { Lang } from '../../lib/lang';
import { pickInput, REVERSE } from './inputSetup';
import { playSound } from '../../lib/sound';
import { useSettings } from '../../store/settings';

export type TypingPhase = 'ready' | 'running' | 'paused' | 'done';

const TICK_MS = 100;
const now = () => performance.now();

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
  const muted = useSettings((st) => st.muted);
  // The key handler needs the newest session to know whether a key will be typed.
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  }, [run]);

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
      const live = runRef.current.session;
      if (resolved.kind !== 'ignore' && !isPaused(live) && !isFinished(live)) {
        playSound('key', muted);
      }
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
    [input, extend, muted],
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
