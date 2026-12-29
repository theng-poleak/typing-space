import { Link } from 'react-router';
import { Keyboard } from 'lucide-react';
import { useT } from '../i18n/useT';
import { LinkButton } from '../components/ui/Button';
import { AdSlot } from '../components/AdSlot';
import { MAIN_NAV } from '../components/navItems';

/** Home: product name, one sentence, one main button. Typing is one click away. */
export function HomePage() {
  const t = useT();
  const others = MAIN_NAV.filter((item) => item.to !== '/test');

  return (
    <div className="flex flex-col gap-24">
      <section className="relative flex min-h-[60vh] flex-col justify-center gap-8 overflow-hidden">
        {/* The slash of the zero: the only decoration, pointing up and right. */}
        <div
          aria-hidden="true"
          className="slash pointer-events-none absolute top-0 right-[12%] hidden h-full w-12 bg-primary md:block"
        />
        <h1 lang="en" className="display text-64 sm:text-96">
          TypingSpace
        </h1>
        <p className="max-w-xl text-20 text-muted">{t('home.sentence')}</p>
        <div>
          <LinkButton to="/test" variant="primary" size="lg" icon={Keyboard}>
            {t('home.start')}
          </LinkButton>
        </div>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-16 text-muted">
          <span>{t('home.orTry')}</span>
          {others.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="flex items-center gap-1 underline hover:text-text">
              <Icon aria-hidden="true" className="size-4" />
              {t(label)}
            </Link>
          ))}
        </p>
      </section>
      <AdSlot />
    </div>
  );
}
