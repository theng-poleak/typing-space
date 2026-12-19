import { Volume2, VolumeX } from 'lucide-react';
import { useSettings } from '../store/settings';
import { useT } from '../i18n/useT';

export function MuteButton() {
  const t = useT();
  const muted = useSettings((s) => s.muted);
  const toggleMuted = useSettings((s) => s.toggleMuted);
  const Icon = muted ? VolumeX : Volume2;
  return (
    <button
      type="button"
      aria-pressed={muted}
      onClick={toggleMuted}
      className="flex min-h-10 items-center gap-2 rounded-xl bg-sun-100 px-3 font-semibold text-sun-700 hover:bg-sun-400/40"
    >
      <Icon aria-hidden="true" className="size-5" />
      {t(muted ? 'settings.soundOff' : 'settings.soundOn')}
    </button>
  );
}
