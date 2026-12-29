import { useCallback } from 'react';
import { useSettings } from '../store/settings';
import { translate, type TKey, type TVars } from './translate';

export type TFunction = (key: TKey, vars?: TVars) => string;

/** Returns a `t(key, vars?)` function for the current UI language. */
export function useT(): TFunction {
  const uiLang = useSettings((s) => s.uiLang);
  return useCallback((key: TKey, vars?: TVars) => translate(uiLang, key, vars), [uiLang]);
}
