import { useT } from '../i18n/useT';
import { roundStat } from '../lib/scoring';
import { useProgress, type GameId, type GameKey } from '../store/progress';
import { useSettings } from '../store/settings';
import { AdSlot } from '../components/AdSlot';
import { GameTile } from '../components/ui/GameTile';
import { GAME_PATHS } from '../games/paths';

type BestKind = 'seconds' | 'points' | 'letters' | 'speed';

/** Every game and how its best score reads. Speed bests are kept per typing language. */
const GAMES: readonly { id: GameId; best: BestKind }[] = [
  { id: 'keyGarden', best: 'seconds' },
  { id: 'letterRain', best: 'letters' },
  { id: 'balloonPop', best: 'points' },
  { id: 'clusterBuilder', best: 'seconds' },
  { id: 'ghostRace', best: 'speed' },
  { id: 'dailySentence', best: 'speed' },
];

export function GamesPage() {
  const t = useT();
  const lang = useSettings((s) => s.typingLang);
  const games = useProgress((p) => p.games);
  const bestText = (id: GameId, kind: BestKind) => {
    const key: GameKey = kind === 'speed' ? `${id}.${lang}` : id;
    const best = games[key]?.best ?? null;
    if (best === null) return t('games.noBest');
    const n =
      kind === 'seconds'
        ? t('game.keyGarden.seconds', { n: best.toFixed(1) })
        : kind === 'points'
          ? t('game.balloonPop.points', { n: best })
          : kind === 'letters'
            ? t('game.letterRain.letters', { n: best })
            : `${String(roundStat(best))} ${t(lang === 'km' ? 'result.kpm' : 'result.wpm')}`;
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
              to={GAME_PATHS[g.id]}
              name={t(`game.${g.id}.name`)}
              description={t(`game.${g.id}.desc`)}
              best={bestText(g.id, g.best)}
            />
          </li>
        ))}
      </ul>
      <div className="pt-8">
        <AdSlot />
      </div>
    </div>
  );
}
