import { Clock } from 'lucide-react';
import { useT } from '../i18n/useT';
import { useProgress } from '../store/progress';
import { AdSlot } from '../components/AdSlot';
import { GameTile } from '../components/ui/GameTile';

/** Planned games (later phases): shown, but not playable yet. */
const SOON = ['balloonPop', 'clusterBuilder', 'letterRain', 'ghostRace', 'dailySentence'] as const;

export function GamesPage() {
  const t = useT();
  const gardenBest = useProgress((p) => p.games.keyGarden?.best ?? null);
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="display text-64">{t('games.title')}</h1>
        <p className="text-20 text-muted">{t('games.intro')}</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li className="flex">
          <GameTile
            to="/play/key-garden"
            name={t('game.keyGarden.name')}
            description={t('game.keyGarden.desc')}
            best={
              gardenBest === null
                ? t('games.noBest')
                : t('game.best', { n: t('game.keyGarden.seconds', { n: gardenBest.toFixed(1) }) })
            }
          />
        </li>
        {SOON.map((id) => (
          <li key={id} className="flex">
            <div className="flex w-full flex-col gap-2 rounded-card border border-border p-6 pl-10">
              <span className="display text-28 text-muted">{t(`game.${id}.name`)}</span>
              <span className="text-16 text-muted">{t(`game.${id}.desc`)}</span>
              <span className="flex items-center gap-2 text-14 text-muted">
                <Clock aria-hidden className="size-4" />
                {t('games.soon')}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div className="pt-8">
        <AdSlot />
      </div>
    </div>
  );
}
