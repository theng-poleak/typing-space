import { describe, expect, it } from 'vitest';
import {
  LEDGE_H,
  STOP_DIST,
  activeEnemy,
  advance,
  createRunner,
  currentKeys,
  currentWord,
  heroY,
  poseAt,
  speedAt,
  typeKey,
  wpm,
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
  difficulty: 'normal',
  words: ['cat', 'sun', 'run'],
  rng: seeded(),
  ...over,
});

/** Type `n` right keys (default: what is to type now), `gap` ms apart, from time t. */
function typeWord(
  state: RunnerState,
  t: number,
  s: Settings,
  gap = 150,
  n = currentKeys(state).length - state.typed,
): [RunnerState, number] {
  let st = state;
  let time = t;
  for (let i = 0; i < n; i += 1) {
    st = advance(st, time, s);
    st = typeKey(st, currentKeys(st)[st.typed] ?? '', null, time, s);
    time += gap;
  }
  return [st, time];
}

/** A ghost right in front, already engaged, with this word. */
const facing = (st: RunnerState, word: string): RunnerState => ({
  ...st,
  gaps: [],
  ledges: [],
  enemies: [{ id: 1, x: 150, word, beatenAt: null }],
  engaged: 1,
});

describe('SuperZero runner', () => {
  it('starts still, with a clear first screen and words to type', () => {
    const st = createRunner(settings());
    expect(st.heroX).toBe(0);
    expect(st.road).toHaveLength(6);
    expect(st.gaps.every((g) => g.x0 > 960)).toBe(true);
    expect(st.enemies.every((e) => e.x > 960)).toBe(true);
    expect(poseAt(st, 0)).toBe('stand');
  });

  it('moves only while right keys come, faster when typing faster', () => {
    const s = settings({ words: ['planet'] });
    const st = createRunner(s);
    const [slow, slowEnd] = typeWord(st, 0, s, 400, 6);
    const [fast, fastEnd] = typeWord(st, 0, s, 100, 6);
    expect(speedAt(fast, fastEnd)).toBeGreaterThan(speedAt(slow, slowEnd));
    const later = advance(fast, 5000, s);
    expect(speedAt(later, 5000)).toBe(0);
    const still = advance(later, 6000, s);
    expect(still.heroX).toBe(later.heroX);
  });

  it('a wrong key does not move the hero and is counted as missed', () => {
    const s = settings({ words: ['ccc'] });
    let st = createRunner(s);
    st = typeKey(st, 'x', 'KeyX', 0, s);
    expect(st.wrongKeys).toBe(1);
    expect(st.missed).toEqual({ c: 1 });
    expect(st.wrongCode).toBe('KeyX');
    expect(speedAt(st, 10)).toBe(0);
  });

  it("a ghost's word needs its Space before it counts", () => {
    const s = settings({ words: ['ccc'] });
    let st = facing(createRunner(s), 'cat');
    for (const ch of 'cat') st = typeKey(st, ch, null, 0, s);
    expect(st.beaten).toBe(0);
    st = typeKey(st, 'x', 'KeyX', 0, s);
    expect(st.missed).toEqual({ ' ': 1 });
    st = typeKey(st, ' ', 'Space', 0, s);
    expect(st.beaten).toBe(1);
  });

  it('the road is single letters: each right one brings the next', () => {
    const s = settings({ words: ['ccc'] });
    let st = createRunner(s);
    expect(currentKeys(st)).toEqual(['c']);
    st = typeKey(st, 'c', 'KeyC', 0, s);
    expect(st.letters).toBe(1);
    expect(st.typed).toBe(0);
    expect(st.road).toEqual(['c', 'c', 'c', 'c', 'c', 'c']);
  });

  it('road letters leave out marks that need a base letter', () => {
    // ក + ា: only the consonant can come up on the road.
    const s = settings({ words: ['\u1780\u17B6'] });
    expect(new Set(createRunner(s).road)).toEqual(new Set(['\u1780']));
  });

  it('jumps gaps by itself and never falls', () => {
    const s = settings();
    let st = createRunner(s);
    const gap = st.gaps.find((g) => g.kind === 'pit');
    expect(gap).toBeDefined();
    if (!gap) return;
    // Put the hero just before the gap with no ghost in the way, typing steadily.
    st = { ...st, heroX: gap.x0 - 80, lastT: 0, enemies: [], ledges: [], engaged: null };
    let t = 0;
    let jumped = false;
    for (let i = 0; i < 40; i += 1) {
      st = typeKey(st, currentKeys(st)[st.typed] ?? '', null, t, s);
      st = advance(st, t, s);
      if (st.jump) jumped = true;
      t += 120;
    }
    expect(jumped).toBe(true);
    expect(st.heroX).toBeGreaterThan(gap.x1);
  });

  it('jumps up onto a raised road and down again', () => {
    const s = settings({ words: ['planet'] });
    let st = createRunner(s);
    st = { ...st, gaps: [], enemies: [], ledges: [{ x0: 200, x1: 500 }] };
    let t = 0;
    let onTop = false;
    for (let i = 0; i < 120 && st.heroX < 600; i += 1) {
      st = typeKey(st, currentKeys(st)[st.typed] ?? '', null, t, s);
      st = advance(st, t, s);
      if (!st.jump && st.heroX > 260 && st.heroX < 470) {
        onTop = true;
        expect(heroY(st, t)).toBe(LEDGE_H);
      }
      t += 100;
    }
    expect(onTop).toBe(true);
    expect(st.heroX).toBeGreaterThan(500);
    if (!st.jump) expect(heroY(st, t)).toBe(0);
  });

  it('builds pits, traps and raised roads', () => {
    const s = settings({ difficulty: 'hard' });
    let st = createRunner(s);
    const kinds = new Set<string>();
    let ledges = 0;
    for (let i = 0; i < 30; i += 1) {
      st = advance({ ...st, heroX: st.builtTo }, 0, s);
      for (const g of st.gaps) kinds.add(g.kind);
      ledges += st.ledges.length;
    }
    expect(kinds.has('pit')).toBe(true);
    expect([...kinds].some((k) => k !== 'pit')).toBe(true);
    expect(ledges).toBeGreaterThan(0);
  });

  it('a ghost stops the hero until its word is typed, then the hero attacks', () => {
    const s = settings({ words: ['cat'] });
    let st = createRunner(s);
    st = {
      ...st,
      gaps: [],
      ledges: [],
      enemies: [{ id: 99, x: 300, word: 'sun', beatenAt: null }],
    };
    let t = 0;
    for (let i = 0; i < 300 && st.engaged === null; i += 1) {
      [st, t] = typeWord(st, t, s);
      st = advance(st, t, s);
    }
    expect(activeEnemy(st)?.id).toBe(99);
    expect(st.heroX).toBeLessThanOrEqual(300 - STOP_DIST);
    expect(currentWord(st)).toBe('sun');
    [st, t] = typeWord(st, t, s);
    expect(st.beaten).toBe(1);
    expect(st.engaged).toBeNull();
    expect(poseAt(st, t - 100)).toBe('attack');
    // The road is open again.
    st = typeKey(advance(st, t + 500, s), currentWord(st)[0] ?? '', null, t + 500, s);
    const after = advance(st, t + 900, s);
    expect(after.heroX).toBeGreaterThan(300 - STOP_DIST);
  });

  it('a ghost in range becomes the thing to type; a second one waits its turn', () => {
    const s = settings({ words: ['ccc'] });
    let st = createRunner(s);
    st = {
      ...st,
      gaps: [],
      ledges: [],
      enemies: [
        { id: 5, x: 150, word: 'sun', beatenAt: null },
        { id: 6, x: 200, word: 'map', beatenAt: null },
      ],
    };
    st = advance(st, 0, s);
    expect(st.engaged).toBe(5);
    st = typeKey(st, 's', null, 10, s);
    st = advance(st, 20, s);
    expect(st.engaged).toBe(5);
    expect(currentWord(st)).toBe('sun');
  });

  it('builds the world ahead as the hero goes', () => {
    const s = settings();
    let st = createRunner(s);
    st = advance({ ...st, heroX: 5000, enemies: [], gaps: [], ledges: [] }, 0, s);
    expect(st.builtTo).toBeGreaterThan(5000 + 960);
  });

  it('works in Khmer: one key may type two code points', () => {
    const s = settings({ words: ['\u17A2\u17B6'] });
    let st = facing(createRunner(s), '\u17A2\u17B6');
    st = typeKey(st, '\u17A2\u17B6', 'KeyQ', 0, s);
    expect(st.beaten).toBe(0);
    // NiDA Space types U+200B: it counts as the Space after the word.
    st = typeKey(st, '\u200B', 'Space', 10, s);
    expect(st.beaten).toBe(1);
    expect(st.rightKeys).toBe(2);
  });

  it('WPM counts right characters', () => {
    const s = settings({ words: ['ccc'] });
    const [st] = typeWord(createRunner(s), 0, s, 150, 4);
    expect(wpm(st, 60000)).toBeCloseTo(4 / 5);
  });
});
