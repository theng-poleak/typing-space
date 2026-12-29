import { useState } from 'react';
import { Keyboard } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { useSettings } from '../../store/settings';
import { Button } from '../../components/ui/Button';
import { DurationPicker } from './DurationPicker';
import { SpeedTestRunner } from './SpeedTestRunner';
import type { Duration } from './useSpeedTest';

function KhmerComingSoon() {
  const t = useT();
  const setTypingLang = useSettings((s) => s.setTypingLang);
  return (
    <section className="flex max-w-2xl flex-col gap-4 rounded-card bg-surface p-8">
      <h2 className="text-28 font-semibold">{t('test.khmerSoon.title')}</h2>
      <p className="text-16 text-muted">{t('test.khmerSoon.body')}</p>
      <div>
        <Button
          variant="primary"
          icon={Keyboard}
          onClick={() => {
            setTypingLang('en');
          }}
        >
          {t('test.khmerSoon.cta')}
        </Button>
      </div>
    </section>
  );
}

export function TestPage() {
  const t = useT();
  const typingLang = useSettings((s) => s.typingLang);
  const [duration, setDuration] = useState<Duration>(30);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-64">{t('test.title')}</h1>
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
