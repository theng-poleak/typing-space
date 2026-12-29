import { X } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { SAMPLE_KEYS } from './samples';

const KEY = 'flex size-14 items-center justify-center rounded-key text-20 font-typing-en';

/** DESIGN.md keyboard key states: plain, next key (primary fill), wrong key (error + ×). */
export function KeySamples() {
  const t = useT();
  return (
    <div className="flex flex-wrap gap-8">
      <figure className="flex flex-col items-center gap-2">
        <kbd className={`${KEY} bg-surface`}>{SAMPLE_KEYS.plain}</kbd>
        <figcaption className="text-14 text-muted">{t('styleguide.key')}</figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-2">
        <kbd className={`${KEY} bg-primary text-on-primary`}>{SAMPLE_KEYS.next}</kbd>
        <figcaption className="text-14 text-muted">{t('styleguide.keyNext')}</figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-2">
        <kbd className={`${KEY} relative border-2 border-error bg-surface`}>
          {SAMPLE_KEYS.wrong}
          <X
            aria-hidden="true"
            className="absolute -top-2 -right-2 size-4 rounded-full bg-error text-bg"
          />
        </kbd>
        <figcaption className="text-14 text-muted">{t('styleguide.keyWrong')}</figcaption>
      </figure>
      <figure lang="km" className="flex flex-col items-center gap-2">
        <kbd className={`${KEY} bg-surface font-typing-km`}>{SAMPLE_KEYS.khmer}</kbd>
        <figcaption className="text-14 text-muted">{t('styleguide.key')}</figcaption>
      </figure>
    </div>
  );
}
