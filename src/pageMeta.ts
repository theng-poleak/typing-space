import type { TKey } from './i18n/translate';

/** Route `handle`: the page's name, used for the browser tab title. */
export interface PageHandle {
  title: TKey;
}

export function page(title: TKey): PageHandle {
  return { title };
}

export function isPageHandle(handle: unknown): handle is PageHandle {
  return typeof handle === 'object' && handle !== null && 'title' in handle;
}

/** "Help – TypingSpace"; the home page reads "TypingSpace – Learn to type …". */
export function documentTitle(name: string | null, isHome: boolean): string {
  if (name === null) return 'TypingSpace';
  return isHome ? `TypingSpace – ${name}` : `${name} – TypingSpace`;
}
