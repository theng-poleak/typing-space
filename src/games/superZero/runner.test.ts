import { describe, expect, it } from 'vitest';
import {
  HEARTS,
  LEDGE_H,
  SAFE_MS,
  advance,
  createRunner,
  currentKeys,
  currentWord,
  heroY,
  makeDanger,
  poseAt,
  speedOf,
  wpmOf,
  targetOf,
  typeKey,
  wpm,
  type Danger,
  type RunnerState,
  type Settings,
} from './runner';

/** A fixed random sequence, so the world is the same every run. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const settings = (over: Partial<Settings> = {}): Settings => ({
  difficulty: 'easy',
  words: ['cat', 'sun', 'run'],
  rng: seeded(),
  ...over,
});

/** A clean road with only these dangers on it (and no world built ahead to surprise us). */
const only = (st: RunnerState, dangers: Danger[]): RunnerState => ({
  ...st,
  dangers,
  ledges: [],
  builtTo: 1e9,
  target: null,
  typed: 0,
});

/** Run the clock from t to `until` in 50 ms steps. */
function runTo(st: RunnerState, t: number, until: number, s: Settings): [RunnerState, number] {
  let state = st;
  let time = t;
  while (time < until) {
    time += 50;
    state = advance(state, time, s);
  }
  return [state, time];
}

/** Type what is to type now (word and Space), all at time t. */
function typeAll(st: RunnerState, t: number): RunnerState {
  let state = st;
  for (const ch of currentKeys(st)) state = typeKey(state, ch, null, t);
  return state;
}

describe('SuperZero runner', () => {
  it('starts with 3 hearts, a clear first screen and nothing to type', () => {
    const st = createRunner(settings());
    expect(st.hearts).toBe(HEARTS);
    expect(st.dangers.every((d) => d.x > 960)).toBe(true);
    expect(currentKeys(st)).toEqual([]);
  });

  it('runs by itself, and keys do nothing with no danger in range', () => {
    const s = settings();
    let st = only(createRunner(s), []);
    st = typeKey(st, 'x', 'KeyX', 0);
    expect(st.wrongKeys).toBe(0);
    [st] = runTo(st, 0, 2000, s);
    expect(st.heroX).toBeCloseTo(speedOf(st, s) * 2, -1);
    expect(poseAt(st, 2000, s)).toBe('run');
  });

  it('gets slowly faster', () => {
    const s = settings();
    const st = only(createRunner(s), []);
    const [later] = runTo(st, 0, 60000, s);
    expect(speedOf(later, s)).toBeGreaterThan(speedOf(st, s));
  });

  it('a danger in range gets its word; typed in time, a trap is gone: no jump', () => {
    const s = settings();
    let st = only(createRunner(s), [makeDanger(1, 'spikes', 300, 100, ['cat'])]);
    st = advance(st, 50, s);
    expect(targetOf(st)?.id).toBe(1);
    expect(currentKeys(st)).toEqual(['c', 'a', 't', ' ']);
    st = typeAll(st, 60);
    expect(st.dangers[0]?.status).toBe('cleared');
    let jumped = false;
    let t = 60;
    while (st.heroX < 450) {
      t += 50;
      st = advance(st, t, s);
      if (st.jump) jumped = true;
    }
    expect(jumped).toBe(false);
    expect(st.hearts).toBe(HEARTS);
  });

  it('a pit typed in time is jumped (a hole stays a hole)', () => {
    const s = settings();
    let st = advance(only(createRunner(s), [makeDanger(1, 'pit', 300, 100, ['cat'])]), 50, s);
    st = typeAll(st, 60);
    let jumped = false;
    let t = 60;
    while (st.heroX < 450) {
      t += 50;
      st = advance(st, t, s);
      if (st.jump) jumped = true;
    }
    expect(jumped).toBe(true);
    expect(st.hearts).toBe(HEARTS);
  });

  it('a word needs its Space', () => {
    const s = settings();
    let st = advance(only(createRunner(s), [makeDanger(1, 'pit', 300, 100, ['cat'])]), 50, s);
    for (const ch of 'cat') st = typeKey(st, ch, null, 60);
    expect(st.dangers[0]?.status).toBe('live');
    st = typeKey(st, 'x', 'KeyX', 60);
    expect(st.missed).toEqual({ ' ': 1 });
    st = typeKey(st, ' ', 'Space', 60);
    expect(st.dangers[0]?.status).toBe('cleared');
  });

  it('not typed in time: one heart lost, then 5 seconds safe, and the hero runs on', () => {
    const s = settings();
    let st = only(createRunner(s), [
      makeDanger(1, 'ghost', 300, 0, ['cat']),
      makeDanger(2, 'fire', 420, 100, ['sun']),
    ]);
    let t = 0;
    [st, t] = runTo(st, t, 4500, s);
    expect(st.hearts).toBe(HEARTS - 1);
    expect(st.dangers.find((d) => d.id === 1)?.status).toBe('passed');
    // The trap right after is passed while safe: no second heart lost.
    [st, t] = runTo(st, t, 4500 + SAFE_MS - 100, s);
    expect(st.dangers.find((d) => d.id === 2)?.status).toBe('passed');
    expect(st.hearts).toBe(HEARTS - 1);
    expect(st.heroX).toBeGreaterThan(520);
  });

  it('a ghost typed in time is beaten: the hero attacks and loses nothing', () => {
    const s = settings();
    let st = advance(only(createRunner(s), [makeDanger(1, 'ghost', 400, 0, ['sun'])]), 50, s);
    st = typeAll(st, 100);
    expect(st.beaten).toBe(1);
    expect(poseAt(st, 200, s)).toBe('attack');
    [st] = runTo(st, 100, 8000, s);
    expect(st.hearts).toBe(HEARTS);
  });

  it("the hero's attack flies to a far monster, which falls when it lands", () => {
    const s = settings();
    let st = advance(only(createRunner(s), [makeDanger(1, 'ghost', 600, 0, ['sun'])]), 50, s);
    st = typeAll(st, 100);
    const shot = st.shots[0];
    expect(shot).toBeDefined();
    if (!shot) return;
    expect(shot.toX).toBe(600);
    expect(shot.ms).toBeGreaterThan(400);
    // The ghost cannot hurt any more, and falls only when the shot lands.
    expect(st.dangers[0]?.status).toBe('cleared');
    expect(st.dangers[0]?.at).toBeCloseTo(100 + shot.ms);
    [st] = runTo(st, 100, 100 + shot.ms + 100, s);
    expect(st.shots).toHaveLength(0);
  });

  it('every fifth monster gets the combo shot', () => {
    const s = settings();
    let st = advance(
      { ...only(createRunner(s), [makeDanger(1, 'ghost', 400, 0, ['sun'])]), beaten: 4 },
      50,
      s,
    );
    st = typeAll(st, 100);
    expect(st.shots[0]?.combo).toBe(true);
  });

  it('a red monster needs both its words', () => {
    const s = settings();
    let st = advance(
      only(createRunner(s), [makeDanger(1, 'monster', 400, 0, ['cat', 'sun'])]),
      50,
      s,
    );
    st = typeAll(st, 100);
    expect(st.beaten).toBe(0);
    expect(currentWord(st)).toBe('sun');
    st = typeAll(st, 200);
    expect(st.beaten).toBe(1);
    expect(st.dangers[0]?.status).toBe('cleared');
  });

  it('a monster throws a fireball first: its short word comes before the monster', () => {
    const s = settings();
    const ghost = { ...makeDanger(1, 'ghost', 600, 0, ['sun']), thrower: true };
    let st = only(createRunner(s), [ghost]);
    st = advance(st, 50, s);
    const ball = st.dangers.find((d) => d.kind === 'fireball');
    expect(ball).toBeDefined();
    expect(targetOf(st)?.kind).toBe('fireball');
    st = typeAll(st, 100);
    expect(st.dangers.find((d) => d.kind === 'fireball')?.status).toBe('cleared');
    expect(targetOf(st)?.id).toBe(1);
  });

  it('a fireball not typed in time hits', () => {
    const s = settings();
    const ghost = { ...makeDanger(1, 'ghost', 700, 0, ['sun']), thrower: true };
    let st = only(createRunner(s), [ghost]);
    [st] = runTo(st, 0, 7000, s);
    expect(st.dangers.find((d) => d.kind === 'fireball')?.status).toBe('passed');
    expect(st.hearts).toBe(HEARTS - 1);
  });

  it('the target changes only between words', () => {
    const s = settings({ difficulty: 'normal' });
    const start = only(createRunner(s), [
      makeDanger(1, 'ghost', 500, 0, ['cat']),
      makeDanger(2, 'fireball', 560, 0, ['sun']),
    ]);
    let st = advance(start, 50, s);
    expect(targetOf(st)?.id).toBe(1);
    // The fireball flies closer than the ghost; with nothing typed it takes over…
    const [idle] = runTo(st, 50, 2100, s);
    expect(targetOf(idle)?.id).toBe(2);
    // …but not while "cat" is half typed.
    st = typeKey(st, 'c', null, 60);
    [st] = runTo(st, 60, 2100, s);
    expect(targetOf(st)?.id).toBe(1);
  });

  it.each(['easy', 'normal', 'hard'] as const)(
    'the %s road asks for its typing speed (30, 60, 90 WPM)',
    (difficulty) => {
      // Count the keys on many roads, against the time to run them at pace 1.
      const keys = (d: Danger) =>
        d.words.reduce((n, w) => n + w.length + 1, 0) + (d.thrower ? 4 : 0);
      let total = 0;
      let px = 0;
      let speed = 0;
      for (let seed = 1; seed <= 40; seed += 1) {
        const s = settings({
          difficulty,
          words: ['river', 'house', 'green', 'table', 'apple', 'sun', 'cat', 'water'],
          rng: seeded(seed),
        });
        const st = createRunner(s);
        speed = speedOf({ ...st, pace: 1 }, s);
        const last = st.dangers.at(-1);
        const first = st.dangers[0];
        if (!last || !first) continue;
        total += st.dangers.filter((d) => d !== last).reduce((n, d) => n + keys(d), 0);
        px += last.x - first.x;
      }
      const wpm = total / 5 / (px / speed / 60);
      const want = wpmOf(difficulty);
      expect(wpm).toBeGreaterThan(want * 0.75);
      expect(wpm).toBeLessThan(want * 1.15);
    },
  );

  it('jumps up onto a raised road and down again', () => {
    const s = settings();
    let st = { ...only(createRunner(s), []), ledges: [{ x0: 200, x1: 500 }] };
    let t = 0;
    let onTop = false;
    while (st.heroX < 600) {
      t += 50;
      st = advance(st, t, s);
      if (!st.jump && st.heroX > 260 && st.heroX < 470) {
        onTop = true;
        expect(heroY(st, t)).toBe(LEDGE_H);
      }
    }
    expect(onTop).toBe(true);
    if (!st.jump) expect(heroY(st, t)).toBe(0);
  });

  it('builds pits, traps, raised roads, ghosts and red monsters', () => {
    const s = settings({ difficulty: 'hard' });
    let st = createRunner(s);
    const kinds = new Set<string>();
    let ledges = 0;
    for (let i = 0; i < 40; i += 1) {
      st = { ...st, heroX: st.builtTo, lastT: 0 };
      st = advance(st, 0, s);
      for (const d of st.dangers) kinds.add(d.kind);
      ledges += st.ledges.length;
    }
    expect(kinds.has('pit')).toBe(true);
    expect(kinds.has('ghost')).toBe(true);
    expect(kinds.has('monster')).toBe(true);
    expect([...kinds].some((k) => ['spikes', 'saw', 'fire', 'acid', 'beartrap'].includes(k))).toBe(
      true,
    );
    expect(ledges).toBeGreaterThan(0);
  });

  it('works in Khmer: one key may type two code points; NiDA Space counts', () => {
    const s = settings({ words: ['\u17A2\u17B6'] });
    let st = advance(
      only(createRunner(s), [makeDanger(1, 'pit', 300, 100, ['\u17A2\u17B6'])]),
      50,
      s,
    );
    st = typeKey(st, '\u17A2\u17B6', 'KeyQ', 60);
    st = typeKey(st, '\u200B', 'Space', 70);
    expect(st.dangers[0]?.status).toBe('cleared');
    expect(st.rightKeys).toBe(2);
  });

  it('WPM counts right characters', () => {
    const s = settings();
    let st = advance(only(createRunner(s), [makeDanger(1, 'pit', 300, 100, ['cat'])]), 50, s);
    st = typeAll(st, 60);
    // "cat" + Space = 4 right characters.
    expect(wpm(st, 60000)).toBeCloseTo(4 / 5);
  });
});
