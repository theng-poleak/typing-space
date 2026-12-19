import { useEffect } from 'react';
import { Outlet, Link } from 'react-router';
import { useT } from '../i18n/useT';
import { useSettings } from '../store/settings';
import { TopBar } from './TopBar';

export function AppLayout() {
  const t = useT();
  const uiLang = useSettings((s) => s.uiLang);

  useEffect(() => {
    document.documentElement.lang = uiLang;
  }, [uiLang]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-sea-700 px-4 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        {t('a11y.skipToContent')}
      </a>
      <TopBar />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t-2 border-sea-100 px-4 py-6 text-center text-sm text-ink-soft">
        <p>{t('footer.note')}</p>
        <p className="mt-2 flex justify-center gap-4">
          <Link to="/help" className="underline">
            {t('nav.help')}
          </Link>
          <Link to="/about" className="underline">
            {t('nav.about')}
          </Link>
          <Link to="/privacy" className="underline">
            {t('nav.privacy')}
          </Link>
        </p>
      </footer>
    </div>
  );
}
