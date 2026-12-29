import { Volume2, VolumeX } from 'lucide-react';
import { useSettings } from '../store/settings';
import { useT } from '../i18n/useT';
import { playSound } from '../lib/sound';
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
      onClick={() => {
        toggleMuted();
        // Turning sound on plays a short ding, so the player hears that it works.
        if (muted) playSound('on', false);
      }}
    >
      {t(muted ? 'settings.soundOff' : 'settings.soundOn')}
    </Button>
  );
}
