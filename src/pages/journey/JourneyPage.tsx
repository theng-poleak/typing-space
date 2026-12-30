import { useState } from 'react';
import { useT } from '../../i18n/useT';
import { LANGS, type Lang } from '../../lib/lang';
import { useSettings } from '../../store/settings';
import { LevelStreak } from '../../components/LevelStreak';
import { Segmented } from '../../components/ui/Segmented';
import { Badges } from './Badges';
import { JourneyMap } from './JourneyMap';

export function JourneyPage() {
  const t = useT();
  const typingLang = useSettings((s) => s.typingLang);
  const [lang, setLang] = useState<Lang>(typingLang);
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="display text-64">{t('journey.title')}</h1>
        <p className="text-20 text-muted">{t('journey.intro')}</p>
      </header>
      <LevelStreak />
      <section aria-labelledby="journey-map" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="journey-map" className="text-28 font-semibold">
            {t('journey.map')}
          </h2>
          <Segmented
            label={t('journey.which')}
            value={lang}
            options={LANGS.map((l) => ({ value: l, label: t(`lang.${l}`), lang: l }))}
            onChange={setLang}
          />
        </div>
        <p className="text-16 text-muted">{t('journey.gamesOpen')}</p>
        <JourneyMap lang={lang} />
      </section>
      <Badges />
    </div>
  );
}
