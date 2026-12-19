import { useId } from 'react';
import type { LucideIcon } from 'lucide-react';
import { LANGS, type Lang } from '../lib/lang';
import { useT } from '../i18n/useT';
import type { TKey } from '../i18n/translate';

interface LanguageSwitchProps {
  icon: LucideIcon;
  label: TKey;
  hint: TKey;
  value: Lang;
  onChange: (lang: Lang) => void;
}

/** A two-button toggle (English / ខ្មែរ) with an icon and a plain-words label. */
export function LanguageSwitch({ icon: Icon, label, hint, value, onChange }: LanguageSwitchProps) {
  const t = useT();
  const labelId = useId();
  const hintId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={hintId}
      className="flex items-center gap-2"
    >
      <span id={labelId} className="flex items-center gap-1 text-sm font-semibold text-ink-soft">
        <Icon aria-hidden="true" className="size-5" />
        {t(label)}
      </span>
      <span id={hintId} className="sr-only">
        {t(hint)}
      </span>
      <div className="flex rounded-xl bg-sea-50 p-1">
        {LANGS.map((lang) => (
          <button
            key={lang}
            type="button"
            lang={lang}
            aria-pressed={value === lang}
            onClick={() => {
              onChange(lang);
            }}
            className={`min-h-10 rounded-lg px-3 text-base font-semibold transition-colors ${
              value === lang ? 'bg-sea-500 text-white shadow-sm' : 'text-sea-700 hover:bg-sea-100'
            }`}
          >
            {t(lang === 'en' ? 'lang.en' : 'lang.km')}
          </button>
        ))}
      </div>
    </div>
  );
}
