import type { Cluster } from '../../lib/khmer';

export interface Word {
  clusters: Cluster[];
  start: number;
  end: number;
}

/**
 * Group clusters into words. A word ends after a space and, for Khmer, at a U+200B break
 * point, so lines wrap between words and never inside a cluster.
 */
export function splitWords(
  clusters: readonly Cluster[],
  breaks?: ReadonlySet<number>,
): Word[] {
  const words: Word[] = [];
  let current: Cluster[] = [];
  const flush = () => {
    const first = current[0];
    const last = current[current.length - 1];
    if (first && last) words.push({ clusters: current, start: first.start, end: last.end });
    current = [];
  };
  for (const cluster of clusters) {
    if (breaks?.has(cluster.start)) flush();
    current.push(cluster);
    if (cluster.text === ' ') flush();
  }
  flush();
  return words;
}
