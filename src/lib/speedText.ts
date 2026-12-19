/** Fisher–Yates shuffle with an injectable random source (for tests). */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

/**
 * Build practice text of at least `minChars` characters from a sentence pool, joined by
 * visible spaces. Sentences are shuffled; the pool repeats if it is too small.
 */
export function buildPracticeText(
  pool: readonly string[],
  minChars: number,
  random: () => number = Math.random,
): string {
  if (pool.length === 0) return '';
  const parts: string[] = [];
  let length = 0;
  while (length < minChars) {
    for (const sentence of shuffle(pool, random)) {
      parts.push(sentence);
      length += sentence.length + 1;
      if (length >= minChars) break;
    }
  }
  return parts.join(' ');
}
