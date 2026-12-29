import { useCallback, useEffect, useRef, useState } from 'react';

const TICK_MS = 100;
const now = () => performance.now();

/** Active-time clock: runs while `running`, keeps time across pauses. */
export function useGameClock(running: boolean) {
  const startedAt = useRef<number | null>(null);
  const banked = useRef(0);
  const [elapsedMs, setElapsed] = useState(0);

  useEffect(() => {
    if (!running) return;
    startedAt.current = now();
    const id = window.setInterval(() => {
      if (startedAt.current !== null) setElapsed(banked.current + now() - startedAt.current);
    }, TICK_MS);
    return () => {
      window.clearInterval(id);
      if (startedAt.current !== null) banked.current += now() - startedAt.current;
      startedAt.current = null;
      setElapsed(banked.current);
    };
  }, [running]);

  /** Exact time right now (not rounded to the last tick). */
  const read = useCallback(
    () => banked.current + (startedAt.current === null ? 0 : now() - startedAt.current),
    [],
  );
  const reset = useCallback(() => {
    banked.current = 0;
    startedAt.current = running ? now() : null;
    setElapsed(0);
  }, [running]);

  return { elapsedMs, read, reset };
}
