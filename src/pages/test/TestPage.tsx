import { useState } from 'react';
import { Gauge, Keyboard } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { useSettings } from '../../store/settings';
import { DurationPicker } from './DurationPicker';
import { SpeedTestRunner } from './SpeedTestRunner';
import type { Duration } from './useSpeedTest';

function KhmerComingSoon() {
  const t = useT();
  const setTypingLang = useSettings((s) => s.setTypingLang);
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-3xl bg-sun-100 p-10 text-center">
      <h2 className="text-2xl font-bold text-sun-700">{t('test.khmerSoon.title')}</h2>
      <p className="text-lg">{t('test.khmerSoon.body')}</p>
      <button
        type="button"
        onClick={() => {
          setTypingLang('en');
        }}
        className="flex min-h-14 items-center gap-2 rounded-2xl bg-sea-500 px-6 text-xl font-bold text-white hover:bg-sea-700"
      >
        <Keyboard aria-hidden="true" className="size-6" />
        {t('test.khmerSoon.cta')}
      </button>
    </section>
  );
}

export function TestPage() {
  const t = useT();
  const typingLang = useSettings((s) => s.typingLang);
  const [duration, setDuration] = useState<Duration>(30);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-3 text-4xl font-bold text-sea-700">
          <Gauge aria-hidden="true" className="size-10" />
          {t('test.title')}
        </h1>
        {typingLang === 'en' && <DurationPicker value={duration} onChange={setDuration} />}
      </div>
      {typingLang === 'en' ? (
        // A new duration remounts the runner, which starts a fresh test.
        <SpeedTestRunner key={duration} duration={duration} />
      ) : (
        <KhmerComingSoon />
      )}
    </div>
  );
}
