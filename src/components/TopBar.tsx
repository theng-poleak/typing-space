import { NavLink, Link } from 'react-router';
import { Globe, Keyboard } from 'lucide-react';
import { useT } from '../i18n/useT';
import { useSettings } from '../store/settings';
import { MAIN_NAV } from './navItems';
import { LanguageSwitch } from './LanguageSwitch';
import { MuteButton } from './MuteButton';

export function TopBar() {
  const t = useT();
  const { uiLang, typingLang, setUiLang, setTypingLang } = useSettings();

  return (
    <header className="border-b-2 border-sea-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link
          to="/"
          aria-label={t('a11y.home')}
          className="flex items-center gap-2 text-2xl font-bold text-sea-700"
        >
          <img src="/favicon.svg" alt="" className="size-9" />
          TypingSpace
        </Link>

        <nav aria-label={t('a11y.mainMenu')} className="flex flex-wrap gap-1">
          {MAIN_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold ${
                  isActive ? 'bg-sea-100 text-sea-700' : 'text-ink hover:bg-sea-50'
                }`
              }
            >
              <Icon aria-hidden="true" className="size-5" />
              {t(label)}
            </NavLink>
          ))}
        </nav>

        <section
          aria-label={t('a11y.settings')}
          className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2"
        >
          <LanguageSwitch
            icon={Globe}
            label="settings.uiLanguage"
            hint="settings.uiLanguageHint"
            value={uiLang}
            onChange={setUiLang}
          />
          <LanguageSwitch
            icon={Keyboard}
            label="settings.typingLanguage"
            hint="settings.typingLanguageHint"
            value={typingLang}
            onChange={setTypingLang}
          />
          <MuteButton />
        </section>
      </div>
    </header>
  );
}
