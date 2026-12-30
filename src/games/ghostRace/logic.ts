/** Ghost Race rules (pure): your typing drives your car; the ghost replays your best run. */
import { createSession, ghostPositionAt, ghostTimeline, type GhostPoint } from '../../engine';
import type { Lang } from '../../lib/lang';
import type { GhostRecord } from '../../store/progress';
import type { SentenceRun } from '../shared/sentence';

export interface GhostTrack {
  timeline: GhostPoint[];
  /** Characters in the ghost's sentence. */
  length: number;
  startMs: number;
  /** When the ghost crossed the line, in active ms from the start signal. */
  finishMs: number;
}

export function buildGhost(record: GhostRecord, lang: Lang): GhostTrack {
  const options = { target: record.text, lang, errorMode: 'block' as const };
  const timeline = ghostTimeline(options, record.log);
  const last = record.log[record.log.length - 1];
  return {
    timeline,
    length: createSession(options).target.length,
    startMs: record.startMs,
    finishMs: record.startMs + (last?.t ?? 0),
  };
}

/** How far along the ghost is at `t` ms after the start signal, 0–1. */
export function ghostProgress(track: GhostTrack, t: number): number {
  if (track.length === 0 || t < track.startMs) return 0;
  return Math.min(1, ghostPositionAt(track.timeline, t - track.startMs) / track.length);
}

/** How far along the player is, 0–1. */
export function playerProgress(run: SentenceRun): number {
  const { position, target } = run.session;
  return target.length > 0 ? position / target.length : 0;
}

export type RaceOutcome =
  | { kind: 'first' }
  | { kind: 'won'; byMs: number }
  | { kind: 'lost'; byMs: number }
  | { kind: 'tie' };

/** Compare finish times (ms from the start signal). Within 50 ms counts as a tie. */
export function raceOutcome(playerMs: number, ghost: GhostTrack | null): RaceOutcome {
  if (!ghost) return { kind: 'first' };
  const diff = ghost.finishMs - playerMs;
  if (Math.abs(diff) < 50) return { kind: 'tie' };
  return diff > 0 ? { kind: 'won', byMs: diff } : { kind: 'lost', byMs: -diff };
}

/** The finished run as a ghost record (only the compact keystroke log is kept). */
export function toGhostRecord(run: SentenceRun, speed: number): GhostRecord {
  return {
    text: run.raw,
    startMs: run.session.startedAt ?? 0,
    log: [...run.session.log],
    speed,
  };
}
