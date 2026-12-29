import type { KeyMap } from '../engine';
import qwerty from './english-qwerty.json';
import nida from './khmer-nida.json';
import fingers from './fingers.json';
import type { Lang } from '../lib/lang';

export type Finger = 'L5' | 'L4' | 'L3' | 'L2' | 'R2' | 'R3' | 'R4' | 'R5' | 'thumb';
export type Layer = 'normal' | 'shift' | 'altgr' | 'altgrShift';

export interface LayoutKey {
  normal: string;
  shift: string;
  altgr?: string;
  altgrShift?: string;
  verify?: boolean;
  note?: string;
  xkb?: string;
}

export const ENGLISH_QWERTY: Readonly<Record<string, LayoutKey>> = qwerty.keys;
export const KHMER_NIDA: Readonly<Record<string, LayoutKey>> = nida.keys;
export const NIDA_META = { name: nida.name, sources: nida.sources, notes: nida.notes };

export const FINGERS = fingers.keys as Readonly<Record<string, Finger>>;

export function layoutFor(lang: Lang): Readonly<Record<string, LayoutKey>> {
  return lang === 'km' ? KHMER_NIDA : ENGLISH_QWERTY;
}

/** Only normal + Shift: what the engine's map resolver types (lessons never use AltGr). */
export function toKeyMap(layout: Readonly<Record<string, LayoutKey>>): KeyMap {
  return Object.fromEntries(
    Object.entries(layout).map(([code, k]) => [code, { normal: k.normal, shift: k.shift }]),
  );
}
