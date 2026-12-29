import { Clock } from 'lucide-react';
import { useT } from '../i18n/useT';
import { useProgress, type GameId } from '../store/progress';
import { AdSlot } from '../components/AdSlot';
import { GameTile } from '../components/ui/GameTile';

/** Planned games (later phases): shown, but not playable yet. */
const SOON = ['letterRain', 'ghostRace', 'dailySentence'] as const;

/** Playable games: where they live and how their best score reads. */
const GAMES: readonly { id: GameId; to: string; best: 'seconds' | 'points' }[] = [
  { id: 'keyGarden', to: '/play/key-garden', best: 'seconds' },
  { id: 'balloonPop', to: '/play/balloon-pop', best: 'points' },
  { id: 'clusterBuilder', to: '/play/cluster-builder', best: 'seconds' },
];

export function GamesPage() {
  const t = useT();
  const games = useProgress((p) => p.games);
  const bestText = (id: GameId, kind: 'seconds' | 'points') => {
    const best = games[id]?.best ?? null;
    if (best === null) return t('games.noBest');
    const n =
      kind === 'seconds'
        ? t('game.keyGarden.seconds', { n: best.toFixed(1) })
        : t('game.balloonPop.points', { n: best });
    return t('game.best', { n });
  };
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="display text-64">{t('games.title')}</h1>
        <p className="text-20 text-muted">{t('games.intro')}</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((g) => (
          <li key={g.id} className="flex">
            <GameTile
              to={g.to}
              name={t(`game.${g.id}.name`)}
              description={t(`game.${g.id}.desc`)}
              best={bestText(g.id, g.best)}
            />
          </li>
        ))}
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
