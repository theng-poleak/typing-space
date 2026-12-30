/**
 * The journey map (pure): lessons are stops along a path, with game stops between them.
 * Finished lessons reach the next stop. Games stay playable at any time (so nobody is
 * locked out of play); on the map they show where they fit best.
 */
import type { GameId } from '../store/progress';
import type { Lang } from './lang';

export type StopState = 'done' | 'current' | 'ahead';

export type JourneyStop =
  | { kind: 'lesson'; index: number; id: string; state: StopState }
  | { kind: 'game'; game: GameId; reached: boolean };

/** After which lesson (as a share of all lessons) each game appears on the map. */
const GAME_PLACES: readonly { game: GameId; at: number; only?: Lang }[] = [
  { game: 'keyGarden', at: 0 },
  { game: 'letterRain', at: 0.15 },
  { game: 'balloonPop', at: 0.3 },
  { game: 'clusterBuilder', at: 0.5, only: 'km' },
  { game: 'ghostRace', at: 0.65 },
  { game: 'dailySentence', at: 1 },
];

/**
 * @param passed  which lessons have at least one star
 * @param current the lesson to continue with
 */
export function journeyStops(
  lang: Lang,
  ids: readonly string[],
  passed: (id: string) => boolean,
  current: number,
): JourneyStop[] {
  const stops: JourneyStop[] = [];
  const n = ids.length;
  const games = GAME_PLACES.filter((g) => g.only === undefined || g.only === lang).map((g) => ({
    game: g.game,
    // The lesson the game comes after (0-based).
    after: Math.min(n - 1, Math.max(0, Math.ceil(g.at * n) - 1)),
  }));
  ids.forEach((id, index) => {
    const done = passed(id);
    const state: StopState = done ? 'done' : index === current ? 'current' : 'ahead';
    stops.push({ kind: 'lesson', index, id, state });
    for (const g of games) {
      if (g.after === index) stops.push({ kind: 'game', game: g.game, reached: done });
    }
  });
  return stops;
}
