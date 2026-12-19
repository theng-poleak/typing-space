import { Link } from 'react-router';
import { Gauge, Hammer } from 'lucide-react';
import { useT } from '../i18n/useT';
import type { TKey } from '../i18n/translate';

/** Friendly stand-in for pages built in later phases. */
export function ComingSoonPage({ title }: { title: TKey }) {
  const t = useT();
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-5 rounded-3xl bg-sun-100 p-10 text-center">
      <Hammer aria-hidden="true" className="size-16 text-sun-700" />
      <h1 className="text-3xl font-bold">{t(title)}</h1>
      <p className="text-xl font-semibold text-sun-700">{t('comingSoon.title')}</p>
      <p className="text-lg">{t('comingSoon.body')}</p>
      <Link
        to="/test"
        className="flex min-h-14 items-center gap-2 rounded-2xl bg-sea-500 px-6 text-xl font-bold text-white hover:bg-sea-700"
      >
        <Gauge aria-hidden="true" className="size-6" />
        {t('comingSoon.cta')}
      </Link>
    </section>
  );
}
