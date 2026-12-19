/** Languages TypingSpace supports, both for the UI and for typing practice. */
export const LANGS = ['en', 'km'] as const;
export type Lang = (typeof LANGS)[number];

export function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'km';
}
