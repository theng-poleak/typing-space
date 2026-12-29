import type { TKey, TVars } from '../i18n/translate';

/** How a missed character is named on screen ("Space" for a space). */
export function keyLabel(char: string, t: (key: TKey, vars?: TVars) => string): string {
  return char === ' ' ? t('result.space') : char;
}
