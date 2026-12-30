import { daysBetween } from './days';

/** Daily Sentence #1 is this day; the number goes up by one every day. */
export const DAILY_EPOCH = '2026-12-01';

export function dailyNumber(day: string): number {
  return daysBetween(DAILY_EPOCH, day) + 1;
}

/** Small seeded random (mulberry32), so every device shuffles the same way. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Which sentence of a pool of `size` is today's. Every device gets the same answer for the
 * same day (no server): the pool is walked in a shuffled order, and each pass through the
 * pool uses a new order, so a sentence does not come back until all the others have.
 */
export function dailyIndex(day: string, size: number): number {
  if (size <= 0) return 0;
  const n = Math.max(0, dailyNumber(day) - 1);
  const pass = Math.floor(n / size);
  const order = Array.from({ length: size }, (_, i) => i);
  const random = seeded(pass + 1);
  for (let i = size - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = order[i] ?? 0;
    order[i] = order[j] ?? 0;
    order[j] = a;
  }
  return order[n % size] ?? 0;
}

/** One square per word: typed with no mistake, or with at least one. */
export type GridCell = 'clean' | 'slip';

/** Word ranges `[start, end)` over the target, e.g. from `splitWords`. */
export function wordGrid(
  words: readonly { start: number; end: number }[],
  everWrong: readonly boolean[],
): GridCell[] {
  return words.map(({ start, end }) =>
    everWrong.slice(start, end).some(Boolean) ? 'slip' : 'clean',
  );
}

const SQUARE: Record<GridCell, string> = { clean: '\u{1F7E9}', slip: '\u{1F7E8}' };

/** The text people can share: no name, no personal data, just the result. */
export function shareText(opts: {
  title: string;
  number: number;
  speed: string;
  accuracy: string;
  grid: readonly GridCell[];
}): string {
  const squares = opts.grid.map((c) => SQUARE[c]).join('');
  return `${opts.title} #${String(opts.number)}\n${opts.speed} · ${opts.accuracy}\n${squares}\ntypingspace.io`;
}
