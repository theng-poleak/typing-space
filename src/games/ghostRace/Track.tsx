import { Car, Ghost } from 'lucide-react';
import { useT } from '../../i18n/useT';

interface TrackProps {
  you: number;
  /** Ghost progress 0–1, or null when there is no ghost yet. */
  ghost: number | null;
}

function Lane({ progress, label, ghost }: { progress: number; label: string; ghost: boolean }) {
  const Icon = ghost ? Ghost : Car;
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 text-14 text-muted">{label}</span>
      <div className="relative h-12 flex-1 border-b-2 border-dashed border-border">
        <div
          className="absolute bottom-1 -translate-x-1/2 transition-[left] duration-100 ease-linear"
          style={{ left: `${String(4 + progress * 92)}%` }}
        >
          <Icon aria-hidden className={`size-9 ${ghost ? 'text-muted' : 'text-primary'}`} />
        </div>
        {/* The finish line. */}
        <div className="absolute top-0 right-0 h-full w-1 bg-text" />
      </div>
    </div>
  );
}

/** Two lanes: your car and your ghost. Kept above the text, with room between. */
export function Track({ you, ghost }: TrackProps) {
  const t = useT();
  return (
    <div className="flex flex-col gap-2" aria-hidden="true" data-testid="race-track">
      <Lane progress={you} label={t('game.ghostRace.you')} ghost={false} />
      {ghost !== null && <Lane progress={ghost} label={t('game.ghostRace.ghost')} ghost />}
    </div>
  );
}
