import { Volume2, VolumeX } from 'lucide-react';
import { useSettings } from '../store/settings';
import { useT } from '../i18n/useT';
import { Button } from './ui/Button';

export function MuteButton() {
  const t = useT();
  const muted = useSettings((s) => s.muted);
  const toggleMuted = useSettings((s) => s.toggleMuted);
  return (
    <Button
      variant="quiet"
      icon={muted ? VolumeX : Volume2}
      aria-pressed={!muted}
      onClick={toggleMuted}
    >
      {t(muted ? 'settings.soundOff' : 'settings.soundOn')}
    </Button>
  );
}
