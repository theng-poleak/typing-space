import { Timer } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { Segmented } from '../../components/ui/Segmented';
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
    <Segmented
      label={t('test.duration')}
      icon={Timer}
      value={String(value)}
      options={DURATIONS.map((d) => ({ value: String(d), label: t('test.seconds', { n: d }) }))}
      onChange={(v) => {
        onChange(Number(v) as Duration);
      }}
    />
  );
}
