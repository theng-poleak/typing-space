import { useEffect } from 'react';
import { Outlet, Link } from 'react-router';
import { useT } from '../i18n/useT';
import { useSettings } from '../store/settings';
import { TopBar } from './TopBar';

/** Keep <html lang> and data-theme in step with the settings. */
function useDocumentSettings() {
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

export function AppLayout() {
  const t = useT();
  const theme = useSettings((s) => s.theme);
  useDocumentSettings();

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <a
        href="#main"
        className="sr-only z-50 rounded-btn bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        {t('a11y.skipToContent')}
      </a>
      <TopBar />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[var(--content-max)] flex-1 px-4 py-8 focus:outline-none"
      >
        <Outlet />
      </main>
      <footer className="border-t border-border px-4 py-8 text-14 text-muted">
        <div className="mx-auto flex max-w-[var(--content-max)] flex-wrap items-center justify-between gap-6">
          <p className="flex items-center gap-3">
            <img
              src={`/brand/zero-startup-${theme}-one-line.svg`}
              alt="Zero Startup"
              className="h-4 w-auto"
            />
            <span>{t('footer.project')}</span>
          </p>
          <p>{t('footer.note')}</p>
          <p className="flex gap-4">
            <Link to="/help" className="underline hover:text-text">
              {t('nav.help')}
            </Link>
            <Link to="/about" className="underline hover:text-text">
              {t('nav.about')}
            </Link>
            <Link to="/privacy" className="underline hover:text-text">
              {t('nav.privacy')}
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
