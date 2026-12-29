import { useState } from 'react';
import { useT } from '../../i18n/useT';
import { useSettings } from '../../store/settings';
import { KhmerInputSwitch } from '../../components/KhmerInputSwitch';
import { DurationPicker } from './DurationPicker';
import { SpeedTestRunner } from './SpeedTestRunner';
import type { Duration } from './useSpeedTest';

export function TestPage() {
  const t = useT();
  const typingLang = useSettings((s) => s.typingLang);
  const khmerInput = useSettings((s) => s.khmerInput);
  const [duration, setDuration] = useState<Duration>(30);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-40 md:text-64">{t('test.title')}</h1>
        <div className="flex flex-wrap items-end gap-4">
          {typingLang === 'km' && <KhmerInputSwitch />}
          <DurationPicker value={duration} onChange={setDuration} />
        </div>
      </div>
      {/* Any change remounts the runner, which starts a fresh test. */}
      <SpeedTestRunner
        key={`${typingLang}-${khmerInput}-${String(duration)}`}
        duration={duration}
        lang={typingLang}
        khmerInput={khmerInput}
      />
    </div>
  );
}
