import type { TKey } from '../../i18n/translate';
import type { InfoSection } from './InfoPage';

/** Sections named `prefix.name`, each with paragraphs `prefix.name.1`, `.2`, … */
function sections(prefix: string, list: readonly [string, number][]): InfoSection[] {
  return list.map(([name, count]) => ({
    title: `${prefix}.${name}` as TKey,
    paragraphs: Array.from(
      { length: count },
      (_, i) => `${prefix}.${name}.${String(i + 1)}` as TKey,
    ),
  }));
}

export const HELP = sections('help', [
  ['start', 1],
  ['lessons', 2],
  ['games', 1],
  ['test', 1],
  ['khmer', 3],
  ['phone', 1],
  ['sound', 1],
  ['xp', 2],
  ['offline', 2],
  ['clear', 1],
]);

export const ABOUT = sections('about', [
  ['what', 2],
  ['who', 1],
  ['free', 2],
  ['khmer', 1],
]);

export const PRIVACY = sections('privacy', [
  ['short', 2],
  ['device', 2],
  ['tracking', 1],
  ['children', 1],
  ['sharing', 1],
  ['offline', 1],
  ['hosting', 1],
  ['delete', 1],
  ['changes', 1],
]);

/** Every text key these pages use (checked by a test, so none is missing). */
export const INFO_KEYS: readonly TKey[] = [HELP, ABOUT, PRIVACY].flatMap((list) =>
  list.flatMap((s) => [s.title, ...s.paragraphs]),
);
