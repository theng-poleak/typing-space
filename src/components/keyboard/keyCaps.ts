import type { LayoutKey } from '../../layouts';
import { ZWSP } from '../../lib/khmer';

const DOTTED_CIRCLE = '\u25CC';

/** How a character is drawn on a key cap: combining marks sit on a dotted circle. */
export function capText(char: string | undefined): string {
  if (char === undefined || char === ZWSP || char === ' ' || char === '') return '';
  return /^\p{M}/u.test(char) ? DOTTED_CIRCLE + char : char;
}

export interface CapLabels {
  main: string;
  /** Small label in the corner (the Shift character), or '' when not shown. */
  corner: string;
}

/** English letters show one capital; everything else shows normal + Shift characters. */
export function capLabels(key: LayoutKey | undefined, lang: 'en' | 'km'): CapLabels {
  if (!key) return { main: '', corner: '' };
  if (lang === 'en' && /^[a-z]$/.test(key.normal)) return { main: key.shift, corner: '' };
  return { main: capText(key.normal), corner: capText(key.shift) };
}
