import { NavLink, Link } from 'react-router';
import { Settings } from 'lucide-react';
import { useT } from '../i18n/useT';
import { MAIN_NAV } from './navItems';
import { TypingLanguageSwitch } from './LanguageSwitches';
import { MuteButton } from './MuteButton';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-2 rounded-btn px-3 font-semibold transition-colors duration-[var(--motion-fast)] ${
    isActive
      ? 'bg-surface text-text underline decoration-primary decoration-2 underline-offset-8'
      : 'text-muted hover:text-text'
  }`;

/** The screen language (Read in) lives in Settings only; the bar keeps Type in. */
export function TopBar() {
  const t = useT();
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-[var(--content-max)] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link to="/" aria-label={t('a11y.home')} lang="en" className="display text-28 text-text">
          TypingSpace
        </Link>

        <nav aria-label={t('a11y.mainMenu')} className="flex flex-wrap gap-1">
          {MAIN_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={navClass}>
              <Icon aria-hidden="true" className="size-5" />
              {t(label)}
            </NavLink>
          ))}
        </nav>

        <section
          aria-label={t('a11y.settings')}
          className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2"
        >
          <TypingLanguageSwitch />
          <MuteButton />
          <NavLink to="/settings" className={navClass}>
            <Settings aria-hidden="true" className="size-5" />
            {t('nav.settings')}
          </NavLink>
        </section>
      </div>
    </header>
  );
}
