import { House, RotateCcw, TriangleAlert } from 'lucide-react';
import { useRouteError } from 'react-router';
import { useT } from '../i18n/useT';
import { useDocumentSettings } from '../components/useDocumentSettings';
import { Button } from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonClass';

/**
 * Shown when a page breaks (instead of React Router's developer screen). Kind words, the
 * reassurance that progress is safe, and two ways out. The error goes to the console only.
 */
export function ErrorPage() {
  const t = useT();
  const error = useRouteError();
  useDocumentSettings();
  console.error(error);
  return (
    <div className="flex min-h-screen items-center bg-bg px-4 text-text">
      <main
        id="main"
        className="mx-auto flex w-full max-w-2xl flex-col gap-6 rounded-card bg-surface p-8"
      >
        <TriangleAlert aria-hidden className="size-10 text-error" />
        <h1 className="display text-40">{t('error.title')}</h1>
        <p className="text-20">{t('error.body')}</p>
        <div className="flex flex-wrap gap-4">
          <Button
            variant="primary"
            icon={RotateCcw}
            onClick={() => {
              window.location.reload();
            }}
          >
            {t('error.reload')}
          </Button>
          {/* A full page load, so a broken screen can't break the way home. */}
          <a href="/" className={buttonClass('quiet', 'md')}>
            <House aria-hidden className="size-5" />
            <span>{t('error.home')}</span>
          </a>
        </div>
      </main>
    </div>
  );
}
