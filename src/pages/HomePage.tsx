import { Link } from 'react-router';
import { Keyboard } from 'lucide-react';
import { useT } from '../i18n/useT';
import { useSettings } from '../store/settings';
import { MAIN_NAV } from '../components/navItems';

export function HomePage() {
  const t = useT();
  const typingLang = useSettings((s) => s.typingLang);

  return (
    <div className="flex flex-col items-center gap-8 text-center">
      <div>
        <h1 className="text-4xl font-bold text-sea-700 sm:text-5xl">{t('home.title')}</h1>
        <p className="mt-3 text-xl text-ink-soft">{t('home.subtitle')}</p>
      </div>

      <ul className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
        {MAIN_NAV.map(({ to, label, desc, icon: Icon, tone }) => (
          <li key={to}>
            <Link
              to={to}
              className={`flex min-h-32 items-center gap-4 rounded-3xl p-6 text-left shadow-sm transition-transform hover:scale-[1.02] motion-reduce:hover:scale-100 ${tone}`}
            >
              <Icon aria-hidden="true" className="size-12 shrink-0" />
              <span>
                <span className="block text-2xl font-bold">{t(label)}</span>
                <span className="block text-lg text-ink">{t(desc)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="flex items-center gap-2 text-lg text-ink-soft">
        <Keyboard aria-hidden="true" className="size-6" />
        {t('home.typingIn', { lang: t(typingLang === 'en' ? 'lang.en' : 'lang.km') })}
      </p>
    </div>
  );
}
