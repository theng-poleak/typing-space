import { applyInput, createSession } from './session';
import {
  BACKSPACE,
  type LogEntry,
  type ResolvedInput,
  type SessionOptions,
  type SessionState,
} from './types';

function toInput(entry: LogEntry): ResolvedInput {
  return entry.input === BACKSPACE ? { kind: 'backspace' } : { kind: 'text', text: entry.input };
}

/**
 * Rebuild a session from its keystroke log. Ghost Race uses this to replay a personal
 * best: feeding the same log with the same timings always gives the same result.
 * The replayed session starts at time 0.
 */
export function replayLog(options: SessionOptions, log: readonly LogEntry[]): SessionState {
  let state = createSession(options);
  for (const entry of log) {
    state = applyInput(state, toInput(entry), entry.t);
  }
  return state;
}

export interface GhostPoint {
  t: number;
  /** Characters typed (right or wrong) after this keystroke. */
  position: number;
}

/**
 * Precompute where a ghost is after each of its keystrokes, so a race can look up the
 * ghost's position every frame without replaying the whole log.
 */
export function ghostTimeline(options: SessionOptions, log: readonly LogEntry[]): GhostPoint[] {
  const points: GhostPoint[] = [];
  let state = createSession(options);
  for (const entry of log) {
    state = applyInput(state, toInput(entry), entry.t);
    points.push({ t: entry.t, position: state.position });
  }
  return points;
}

/** Ghost position at `t` active ms after its start (binary search over the timeline). */
export function ghostPositionAt(timeline: readonly GhostPoint[], t: number): number {
  let lo = 0;
  let hi = timeline.length - 1;
  let found = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const point = timeline[mid];
    if (point === undefined) break;
    if (point.t <= t) {
      found = point.position;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}
