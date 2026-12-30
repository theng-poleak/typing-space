import { describe, expect, it } from 'vitest';
import { startSentence, typeInto } from '../shared/sentence';
import { buildGhost, ghostProgress, playerProgress, raceOutcome, toGhostRecord } from './logic';

/** Types `text` one key every `gap` ms, starting at `from`. */
function typeAll(text: string, from: number, gap: number) {
  let run = startSentence(text, 'en');
  let t = from;
  for (const ch of text) {
    run = typeInto(run, { kind: 'text', text: ch }, t);
    t += gap;
  }
  return run;
}

describe('Ghost Race logic', () => {
  it('replays a saved run at the same pace', () => {
    const run = typeAll('cat', 1000, 200); // keys at 1000, 1200, 1400
    expect(playerProgress(run)).toBe(1);
    const ghost = buildGhost(toGhostRecord(run, 30), 'en');
    expect(ghost.startMs).toBe(1000);
    expect(ghost.finishMs).toBe(1400);
    expect(ghostProgress(ghost, 500)).toBe(0);
    expect(ghostProgress(ghost, 1000)).toBeCloseTo(1 / 3);
    expect(ghostProgress(ghost, 1300)).toBeCloseTo(2 / 3);
    expect(ghostProgress(ghost, 9999)).toBe(1);
  });

  it('keeps wrong keys out of the ghost’s progress (block mode)', () => {
    let run = startSentence('ab', 'en');
    run = typeInto(run, { kind: 'text', text: 'x' }, 0);
    run = typeInto(run, { kind: 'text', text: 'a' }, 100);
    run = typeInto(run, { kind: 'text', text: 'b' }, 200);
    const ghost = buildGhost(toGhostRecord(run, 10), 'en');
    expect(ghostProgress(ghost, 50)).toBe(0);
    expect(ghostProgress(ghost, 150)).toBe(0.5);
  });

  it('tells who won', () => {
    const ghost = buildGhost(toGhostRecord(typeAll('cat', 1000, 200), 30), 'en');
    expect(raceOutcome(1200, null)).toEqual({ kind: 'first' });
    expect(raceOutcome(1000, ghost)).toEqual({ kind: 'won', byMs: 400 });
    expect(raceOutcome(2000, ghost)).toEqual({ kind: 'lost', byMs: 600 });
    expect(raceOutcome(1420, ghost)).toEqual({ kind: 'tie' });
  });

  it('ignores keys after the end', () => {
    const run = typeAll('hi', 0, 100);
    expect(typeInto(run, { kind: 'text', text: 'x' }, 500)).toBe(run);
  });
});
