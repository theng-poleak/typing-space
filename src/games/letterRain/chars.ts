import { layoutFor } from '../../layouts';
import type { Lang } from '../../lib/lang';
import { keysFor, type KeyRow } from '../keyGarden/logic';

/** Letters on a row's keys: one character each, no marks that need a letter before them. */
export function rainChars(lang: Lang, row: KeyRow): string[] {
  const layout = layoutFor(lang);
  const chars = keysFor(row)
    .map((code) => layout[code]?.normal ?? '')
    .filter((c) => c.length === 1 && !/\p{M}/u.test(c) && c.trim() !== '');
  return [...new Set(chars)];
}
