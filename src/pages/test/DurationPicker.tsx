import { Timer } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { DURATIONS, type Duration } from './useSpeedTest';

export function DurationPicker({
  value,
  onChange,
}: {
  value: Duration;
  onChange: (d: Duration) => void;
}) {
  const t = useT();
  return (
    <div role="group" aria-label={t('test.duration')} className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1 font-semibold text-ink-soft">
        <Timer aria-hidden="true" className="size-5" />
        {t('test.duration')}
      </span>
      {DURATIONS.map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={value === d}
          aria-label={t('test.secondsLong', { n: d })}
          onClick={() => {
            onChange(d);
          }}
          className={`min-h-12 rounded-2xl px-5 text-lg font-bold ${
            value === d ? 'bg-sea-500 text-white' : 'bg-sea-50 text-sea-700 hover:bg-sea-100'
          }`}
        >
          {t('test.seconds', { n: d })}
        </button>
      ))}
    </div>
  );
}
