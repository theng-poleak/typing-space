import { describe, expect, it } from 'vitest';
import { getStats } from './stats';
import { ghostPositionAt, ghostTimeline, replayLog } from './replay';
import { pause, resume } from './session';
import { backspace, session, typeText } from './testUtils';
import type { SessionOptions } from './types';

const options: SessionOptions = { target: 'the cat', lang: 'en', errorMode: 'advance' };

function recordRun() {
  let s = session(options.target);
  s = typeText(s, 'thw', 5000, 180);
  s = backspace(s, 5600);
  s = typeText(s, 'e', 5800);
  s = pause(s, 6000);
  s = resume(s, 20_000); // a 14 s pause must not appear in the replay
  s = typeText(s, ' cat', 20_100, 150);
  return s;
}

describe('replayLog (Ghost Race)', () => {
  it('rebuilds exactly the same result from the log alone', () => {
    const original = recordRun();
    const replayed = replayLog(options, original.log);
    expect(replayed.status).toEqual(original.status);
    expect(replayed.log).toEqual(original.log);
    expect(getStats(replayed, Infinity)).toEqual(getStats(original, Infinity));
    expect(replayed.startedAt).toBe(0);
  });

  it('the log is compact and JSON-safe', () => {
    const { log } = recordRun();
    const copy = JSON.parse(JSON.stringify(log)) as typeof log;
    expect(copy).toEqual(log);
    for (const entry of log) expect(Object.keys(entry).sort()).toEqual(['input', 'ok', 't']);
  });
});

describe('ghostTimeline / ghostPositionAt', () => {
  it('gives the ghost position at any moment', () => {
    const { log } = recordRun();
    const timeline = ghostTimeline(options, log);
    expect(timeline).toHaveLength(log.length);
    expect(ghostPositionAt(timeline, -1)).toBe(0);
    expect(ghostPositionAt(timeline, 0)).toBe(1);
    expect(ghostPositionAt(timeline, 360)).toBe(3); // "thw"
    expect(ghostPositionAt(timeline, 600)).toBe(2); // after Backspace
    expect(ghostPositionAt(timeline, 800)).toBe(3); // "the"
    expect(ghostPositionAt(timeline, 1_000_000)).toBe(7);
    expect(ghostPositionAt([], 100)).toBe(0);
  });
});
