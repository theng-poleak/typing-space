import { Gauge, Hammer } from 'lucide-react';
import { useT } from '../i18n/useT';
import type { TKey } from '../i18n/translate';
import { LinkButton } from '../components/ui/Button';

/** Stand-in for pages built in later phases. */
export function ComingSoonPage({ title }: { title: TKey }) {
  const t = useT();
  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <h1 className="display text-64">{t(title)}</h1>
      <div className="flex flex-col gap-4 rounded-card bg-surface p-8">
        <p className="flex items-center gap-3 text-20 font-semibold">
          <Hammer aria-hidden="true" className="size-6 text-muted" />
          {t('comingSoon.title')}
        </p>
        <p className="text-16 text-muted">{t('comingSoon.body')}</p>
        <div>
          <LinkButton to="/test" variant="primary" icon={Gauge}>
            {t('comingSoon.cta')}
          </LinkButton>
        </div>
      </div>
    </section>
  );
}
