import en from './en.json';
import km from './km.json';
import type { Lang } from '../lib/lang';

export type TKey = keyof typeof en;
export type TVars = Readonly<Record<string, string | number>>;

/** Prefix that marks a Khmer string the product owner has not written yet. */
export const PLACEHOLDER_PREFIX = '[placeholder]';

const dictionaries = { en, km };

export function isPlaceholder(value: string): boolean {
  return value.startsWith(PLACEHOLDER_PREFIX);
}

function interpolate(template: string, vars?: TVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

type Dictionaries = Record<Lang, Readonly<Record<string, string | undefined>>>;

/** Look-up against given dictionaries (exported for tests). */
export function translateFrom(dicts: Dictionaries, lang: Lang, key: TKey, vars?: TVars): string {
  const own = dicts[lang][key];
  const text = own === undefined || isPlaceholder(own) ? en[key] : own;
  return interpolate(text, vars);
}

/**
 * Look up a UI string. A Khmer string still marked "[placeholder]" (or missing) falls back
 * to English, so nobody ever sees "[placeholder]" on screen.
 */
export function translate(lang: Lang, key: TKey, vars?: TVars): string {
  return translateFrom(dictionaries, lang, key, vars);
}
