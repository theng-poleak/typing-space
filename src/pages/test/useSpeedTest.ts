import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyInput,
  createAutoResolver,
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
  type SessionState,
} from '../../engine';
import { buildPracticeText } from '../../lib/speedText';
import { isTouchOnly } from '../../lib/device';
import type { CaptureMode } from '../../components/typing/useTypingCapture';
import pool from '../../content/speedtest/en.json';
import qwerty from '../../layouts/english-qwerty.json';

export const DURATIONS = [15, 30, 60] as const;
export type Duration = (typeof DURATIONS)[number];
export type TestPhase = 'ready' | 'running' | 'paused' | 'done';

/** Keep at least this many characters ahead of the cursor. */
const LOOKAHEAD = 120;
const TICK_MS = 100;

const now = () => performance.now();

function newSession(duration: Duration): SessionState {
  return createSession({
    target: buildPracticeText(pool.sentences, 300),
    lang: 'en',
    errorMode: 'advance',
    timeLimitMs: duration * 1000,
  });
}

export function phaseOf(state: SessionState): TestPhase {
  if (isFinished(state)) return 'done';
  if (isPaused(state)) return 'paused';
  return state.startedAt === null ? 'ready' : 'running';
}

/** Runs one English speed test on top of the typing engine. Remount (key) to change duration. */
export function useSpeedTest(duration: Duration) {
  const [state, setState] = useState(() => newSession(duration));
  const [clock, setClock] = useState(now);
  // Phones and tablets: read the on-screen keyboard through input events.
  const [captureMode] = useState<CaptureMode>(() => (isTouchOnly() ? 'text' : 'keys'));
  const resolver = useRef(createAutoResolver(qwerty.keys));
  const [usingQwertyMap, setUsingQwertyMap] = useState(false);
  const phase = phaseOf(state);

  const restart = useCallback(() => {
    setState(newSession(duration));
    setClock(now());
  }, [duration]);

  // While running, tick so the timer moves and the test ends on time.
  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      const t = now();
      setClock(t);
      setState((s) => tick(s, t));
    }, TICK_MS);
    return () => {
      window.clearInterval(id);
    };
  }, [phase]);

  const onCapture = useCallback(
    (event: CaptureEvent) => {
      // Resolve outside the state updater: the auto resolver remembers the layout switch.
      const input = captureMode === 'text' ? textResolver(event) : resolver.current.resolve(event);
      if (resolver.current.usingMap) setUsingQwertyMap(true);
      setState((s) => {
        // "Press any key to keep going": the key that resumes is not typed.
        if (isPaused(s)) return resume(s, event.timestamp);
        if (isFinished(s)) return s;
        let next = applyInput(s, input, event.timestamp);
        if (next.target.length - next.position < LOOKAHEAD) {
          next = extendTarget(next, ' ' + buildPracticeText(pool.sentences, LOOKAHEAD * 2));
        }
        return next;
      });
      setClock(event.timestamp);
    },
    [captureMode],
  );

  // pause() does nothing before the first key or after the end.
  const onFocusLost = useCallback(() => {
    const t = now();
    setState((s) => pause(s, t));
    setClock(t);
  }, []);

  const stats = getStats(state, clock);
  return {
    state,
    phase,
    stats,
    remainingMs: Math.max(0, duration * 1000 - stats.elapsedMs),
    captureMode,
    usingQwertyMap,
    onCapture,
    onFocusLost,
    restart,
  };
}
