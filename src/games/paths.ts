import type { GameId } from '../store/progress';

/** Where each game lives. */
export const GAME_PATHS: Record<GameId, string> = {
  keyGarden: '/play/key-garden',
  letterRain: '/play/letter-rain',
  balloonPop: '/play/balloon-pop',
  clusterBuilder: '/play/cluster-builder',
  ghostRace: '/play/ghost-race',
  dailySentence: '/play/daily-sentence',
  superZero: '/superzero',
};
