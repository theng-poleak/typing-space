import type { CharStatus } from '../engine';
import { IGNORABLE } from '../engine';

export const COENG = '\u17D2';
export const ZWSP = '\u200B';

/** One on-screen cluster: target code points [start, end). */
export interface Cluster {
  text: string;
  start: number;
  end: number;
}

type GraphemeSplitter = (text: string) => string[];

/** Grapheme clusters from Intl.Segmenter. */
function intlGraphemes(text: string): string[] {
  const segmenter = new Intl.Segmenter('km', { granularity: 'grapheme' });
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

/**
 * Fallback for browsers without Intl.Segmenter: a base character plus any following
 * combining marks (\p{M}, which includes the coeng and Khmer vowel signs).
 */
export function simpleGraphemes(text: string): string[] {
  const out: string[] = [];
  for (const ch of text) {
    const last = out.pop();
    if (last === undefined) out.push(ch);
    else if (/\p{M}/u.test(ch)) out.push(last + ch);
    else out.push(last, ch);
  }
  return out;
}

const defaultSplitter: GraphemeSplitter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl ? intlGraphemes : simpleGraphemes;

/**
 * Split text (already NFC, no ZWSP) into display clusters.
 * Intl.Segmenter splits subscripts away from their base: ក្រ comes back as "ក្" + "រ".
 * A piece that ends in a coeng is therefore joined with the next piece, so a whole stack
 * (consonant + coeng + subscript + vowels) is always one cluster.
 */
export function segmentClusters(
  codePoints: readonly string[],
  split: GraphemeSplitter = defaultSplitter,
): Cluster[] {
  const pieces = split(codePoints.join(''));
  const merged: string[] = [];
  for (const piece of pieces) {
    const last = merged.pop();
    if (last === undefined) merged.push(piece);
    else if (last.endsWith(COENG)) merged.push(last + piece);
    else merged.push(last, piece);
  }
  const clusters: Cluster[] = [];
  let start = 0;
  for (const text of merged) {
    const end = start + Array.from(text).length;
    clusters.push({ text, start, end });
    start = end;
  }
  return clusters;
}

export type ClusterState = 'pending' | 'current' | 'progress' | 'correct' | 'incorrect';

/**
 * A cluster is correct only when every piece is correct; wrong if any typed piece is wrong;
 * "progress" while the cursor is inside it (some pieces typed); "current" when the cursor
 * is at its first piece.
 */
export function clusterState(
  cluster: Cluster,
  status: readonly CharStatus[],
  position: number,
): ClusterState {
  let allCorrect = true;
  for (let i = cluster.start; i < cluster.end; i += 1) {
    const s = status[i];
    if (s === 'incorrect') return 'incorrect';
    if (s !== 'correct' && s !== 'corrected') allCorrect = false;
  }
  if (allCorrect) return 'correct';
  if (position === cluster.start) return 'current';
  if (position > cluster.start && position < cluster.end) return 'progress';
  return 'pending';
}

/**
 * Where a line may break: target indices (after NFC and dropping ZWSP) at which the source
 * text had a zero-width space. Khmer has no spaces between words; ZWSP marks the words.
 */
export function zwspBreakPoints(raw: string): Set<number> {
  const breaks = new Set<number>();
  let index = 0;
  for (const ch of raw.normalize('NFC')) {
    if (ch === ZWSP) breaks.add(index);
    else if (!IGNORABLE.has(ch)) index += 1;
  }
  breaks.delete(0);
  return breaks;
}
