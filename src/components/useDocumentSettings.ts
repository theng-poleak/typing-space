import { useEffect } from 'react';
import { useMatches } from 'react-router';
import { useT } from '../i18n/useT';
import { documentTitle, isPageHandle } from '../pageMeta';
import { useSettings } from '../store/settings';

/** Keep <html lang>, data-theme and the tab title in step with the settings and page. */
export function useDocumentSettings() {
  const t = useT();
  const matches = useMatches();
  const match = [...matches].reverse().find((m) => isPageHandle(m.handle));
  const handle = match && isPageHandle(match.handle) ? match.handle : null;
  const title = documentTitle(handle ? t(handle.title) : null, match?.pathname === '/');
  useEffect(() => {
    document.title = title;
  }, [title]);
  const uiLang = useSettings((s) => s.uiLang);
  const theme = useSettings((s) => s.theme);
  useEffect(() => {
    document.documentElement.lang = uiLang;
  }, [uiLang]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    // The browser UI colour follows the --bg token of the active theme.
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
  }, [theme]);
}
