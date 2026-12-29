import { House } from 'lucide-react';
import { useT } from '../i18n/useT';
import { LinkButton } from '../components/ui/Button';

export function NotFoundPage() {
  const t = useT();
  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <p lang="en" aria-hidden="true" className="display text-96 text-muted">
        404
      </p>
      <h1 className="display text-40">{t('notFound.title')}</h1>
      <p className="text-20 text-muted">{t('notFound.body')}</p>
      <div>
        <LinkButton to="/" variant="primary" icon={House}>
          {t('notFound.cta')}
        </LinkButton>
      </div>
    </section>
  );
}
