import { useEffect } from 'react';
import { useSettings } from '../store/settings';

/** Keep <html lang> and data-theme in step with the settings. */
export function useDocumentSettings() {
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
