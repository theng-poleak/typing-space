import { Pause, RotateCcw } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { Button } from '../ui/Button';

/**
 * "Paused. Press any key to keep going." with a small Start over button. Place it next to
 * the typing surface (not inside), so the button is reachable and announced.
 */
export function PauseOverlay({ onStartOver }: { onStartOver: () => void }) {
  const t = useT();
  return (
    <div
      role="status"
      className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-card bg-bg/95"
    >
      <p className="display flex items-center gap-3 text-40">
        <Pause aria-hidden="true" className="size-9" />
        {t('test.paused.title')}
      </p>
      <p className="text-20">{t('test.paused.body')}</p>
      <Button icon={RotateCcw} onClick={onStartOver}>
        {t('test.startOver')}
      </Button>
    </div>
  );
}
