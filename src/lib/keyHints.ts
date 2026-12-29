import { FINGERS, type Finger, type LayoutKey } from '../layouts';

export interface KeyPress {
  code: string;
  shift: boolean;
}

export interface KeyHint extends KeyPress {
  /** Which Shift key to hold: the one on the other hand. */
  shiftCode: 'ShiftLeft' | 'ShiftRight' | null;
  finger: Finger | null;
  /** How many target code points this key press types (2 for NiDA digraph keys). */
  length: number;
}

/** text typed by one key press -> that key press (normal and Shift layers only). */
export type ReverseMap = ReadonlyMap<string, KeyPress>;

export function buildReverseMap(layout: Readonly<Record<string, LayoutKey>>): ReverseMap {
  const map = new Map<string, KeyPress>();
  for (const [code, key] of Object.entries(layout)) {
    // Normal first, so a character on both layers prefers the unshifted key.
    if (!map.has(key.normal)) map.set(key.normal, { code, shift: false });
    if (!map.has(key.shift)) map.set(key.shift, { code, shift: true });
  }
  return map;
}

/** Touch typing: hold the Shift key on the opposite hand to the key you press. */
export function shiftFor(code: string): 'ShiftLeft' | 'ShiftRight' {
  return FINGERS[code]?.startsWith('L') ? 'ShiftRight' : 'ShiftLeft';
}

/**
 * The next key to press, always in stored (logical) order: for កេ that is ក first, then េ,
 * even though េ is drawn on the left. Single-character keys win; a two-character NiDA key
 * (e.g. Shift+A for ាំ) is suggested only when no single key types the next character.
 */
export function nextKeyHint(
  target: readonly string[],
  position: number,
  reverse: ReverseMap,
): KeyHint | null {
  const next = target[position];
  if (next === undefined) return null;
  const pair = next + (target[position + 1] ?? '');
  const single = reverse.get(next);
  const press = single ?? reverse.get(pair);
  if (!press) return null;
  return {
    ...press,
    shiftCode: press.shift ? shiftFor(press.code) : null,
    finger: FINGERS[press.code] ?? null,
    length: single ? 1 : 2,
  };
}
