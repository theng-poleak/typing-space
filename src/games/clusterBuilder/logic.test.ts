import { describe, expect, it } from 'vitest';
import { clusterList } from '../../content';
import { toCodePoints } from '../../engine';
import { KHMER_NIDA } from '../../layouts';
import { segmentClusters } from '../../lib/khmer';
import {
  buildAccuracy,
  CLUSTERS,
  createBuild,
  currentTarget,
  isBuildDone,
  pieceLabel,
  placeKey,
} from './logic';

const fixed = () => 0;
const typeable = new Set(Object.values(KHMER_NIDA).flatMap((k) => [k.normal, k.shift]));

describe('Cluster Builder clusters', () => {
  it('has enough clusters, each one shape on screen and typeable on NiDA', () => {
    const list = clusterList();
    expect(list.length).toBeGreaterThanOrEqual(CLUSTERS);
    for (const c of list) {
      expect(c.syllable.startsWith(c.stack)).toBe(true);
      expect(c.word.startsWith(c.syllable)).toBe(true);
      for (const text of [c.stack, c.syllable]) {
        expect(segmentClusters(toCodePoints(text)), text).toHaveLength(1);
        for (const ch of toCodePoints(text)) expect(typeable.has(ch), `${text}: ${ch}`).toBe(true);
      }
    }
  });
});

describe('Cluster Builder logic', () => {
  const list = [{ stack: 'ក្រ', syllable: 'ក្រុ', word: 'ក្រុង', en: 'city' }];

  it('builds a stack key by key, in stored order', () => {
    let s = createBuild(list, 'stacks', fixed);
    expect(currentTarget(s)).toEqual(['ក', '្', 'រ']);
    s = placeKey(s, 'ក', 'KeyK');
    s = placeKey(s, '្', 'KeyJ');
    expect(s.placed).toBe(2);
    s = placeKey(s, 'រ', 'KeyR');
    expect(isBuildDone(s)).toBe(true);
    expect(buildAccuracy(s)).toBe(100);
  });

  it('a wrong key waits and is shown on the keyboard', () => {
    let s = createBuild(list, 'syllables', fixed);
    s = placeKey(s, 'រ', 'KeyR');
    expect(s.placed).toBe(0);
    expect(s.wrongCode).toBe('KeyR');
    expect(s.missed).toEqual({ ក: 1 });
    s = placeKey(s, 'ក', 'KeyK');
    expect(s.wrongCode).toBeNull();
    expect(buildAccuracy(s)).toBe(50);
  });

  it('a two-character key places both pieces', () => {
    let s = createBuild([{ stack: 'ខ្ញ', syllable: 'ខ្ញុំ', word: 'ខ្ញុំ', en: 'I' }], 'syllables');
    for (const [text, code] of [
      ['ខ', 'KeyX'],
      ['្', 'KeyJ'],
      ['ញ', 'KeyJ'],
      ['ុំ', 'Comma'],
    ] as const) {
      s = placeKey(s, text, code);
    }
    expect(isBuildDone(s)).toBe(true);
    expect(s.keystrokes).toBe(4);
  });

  it('takes 10 different clusters per round', () => {
    const s = createBuild(clusterList(), 'stacks');
    expect(s.targets).toHaveLength(CLUSTERS);
    expect(new Set(s.sources.map((c) => c.stack)).size).toBe(CLUSTERS);
  });

  it('shows marks on a dotted circle, consonants as they are', () => {
    expect(pieceLabel('ក')).toBe('ក');
    expect(pieceLabel('្')).toBe('\u25CC្');
    expect(pieceLabel('ុ')).toBe('\u25CCុ');
  });
});
