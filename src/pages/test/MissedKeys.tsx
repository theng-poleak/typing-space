import { X } from 'lucide-react';
import type { MissedKey } from '../../engine';
import { useT } from '../../i18n/useT';
import { keyLabel } from '../../lib/keyLabel';
import { capText } from '../../components/keyboard/keyCaps';

/** Most-missed keys as keyboard keys: error border and a small × (DESIGN.md). */
export function MissedKeys({ lang, missed }: { lang: 'en' | 'km'; missed: readonly MissedKey[] }) {
  const t = useT();
  if (missed.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-16 text-muted">{t('result.missed')}</h3>
      <ul className="flex flex-wrap gap-3">
        {missed.map(({ char, count }) => (
          <li key={char} className="flex items-center gap-2">
            <kbd
              lang={lang}
              className={`relative flex min-h-12 min-w-12 items-center justify-center rounded-key border-2 border-error bg-bg px-3 text-20 ${lang === 'km' ? 'font-typing-km' : 'font-typing-en'}`}
            >
              {keyLabel(capText(char) || char, t)}
              <X
                aria-hidden="true"
                className="absolute -top-2 -right-2 size-4 rounded-full bg-error text-bg"
              />
            </kbd>
            <span className="text-14 text-muted">{t('result.missedCount', { n: count })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
