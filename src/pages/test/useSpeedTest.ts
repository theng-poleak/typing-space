import { useCallback, useEffect, useState } from 'react';
import {
  applyEvent,
  createSession,
  extendTarget,
  getStats,
  isFinished,
  isPaused,
  keyResolver,
  pause,
  resume,
  tick,
  type CaptureEvent,
  type SessionState,
} from '../../engine';
import { buildPracticeText } from '../../lib/speedText';
import pool from '../../content/speedtest/en.json';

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

  const onCapture = useCallback((event: CaptureEvent) => {
    setState((s) => {
      // "Press any key to restart": the key that resumes is not typed.
      if (isPaused(s)) return resume(s, event.timestamp);
      if (isFinished(s)) return s;
      let next = applyEvent(s, event, keyResolver);
      if (next.target.length - next.position < LOOKAHEAD) {
        next = extendTarget(next, ' ' + buildPracticeText(pool.sentences, LOOKAHEAD * 2));
      }
      return next;
    });
    setClock(event.timestamp);
  }, []);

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
    onCapture,
    onFocusLost,
    restart,
  };
}
