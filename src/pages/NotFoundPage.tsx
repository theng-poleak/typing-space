import { Link } from 'react-router';
import { House, MapPinX } from 'lucide-react';
import { useT } from '../i18n/useT';

export function NotFoundPage() {
  const t = useT();
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-5 text-center">
      <MapPinX aria-hidden="true" className="size-16 text-berry-600" />
      <h1 className="text-3xl font-bold">{t('notFound.title')}</h1>
      <p className="text-lg">{t('notFound.body')}</p>
      <Link
        to="/"
        className="flex min-h-14 items-center gap-2 rounded-2xl bg-sea-500 px-6 text-xl font-bold text-white hover:bg-sea-700"
      >
        <House aria-hidden="true" className="size-6" />
        {t('notFound.cta')}
      </Link>
    </section>
  );
}
