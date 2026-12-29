import { Cpu, Monitor } from 'lucide-react';
import { useT } from '../i18n/useT';
import { useSettings } from '../store/settings';
import { Segmented } from './ui/Segmented';

/** Built-in NiDA map (any computer layout) or the computer's own Khmer keyboard. */
export function KhmerInputSwitch() {
  const t = useT();
  const khmerInput = useSettings((s) => s.khmerInput);
  const setKhmerInput = useSettings((s) => s.setKhmerInput);
  return (
    <Segmented
      label={t('settings.khmerInput')}
      hint={t('settings.khmerInputHint')}
      value={khmerInput}
      options={[
        { value: 'nida', label: t('settings.inputNida'), icon: Cpu },
        { value: 'system', label: t('settings.inputSystem'), icon: Monitor },
      ]}
      onChange={setKhmerInput}
    />
  );
}
