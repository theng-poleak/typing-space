import type { ReactNode } from 'react';
import type { MissedKey, ResolvedInput } from '../../engine';
import type { SoundName } from '../../lib/sound';

export interface GameResult {
  /** The number saved as best (e.g. seconds, lower is better). */
  score: number;
  /** The score as shown, big ("18.4"). */
  scoreText: string;
  /** Small label under the score ("seconds"). */
  scoreLabel: string;
  details: { label: string; value: string }[];
  missed: readonly MissedKey[];
  /** Extra XP on top of the usual game XP (e.g. the first Daily Sentence of the day). */
  bonusXp?: number;
  /** Extra content under the details (e.g. the Daily Sentence share grid). */
  extra?: ReactNode;
}

export interface GameApi {
  /** Active play time in ms (paused time not counted). */
  elapsedMs: number;
  /** Exact active play time right now (for drawing between ticks). */
  now: () => number;
  finish: (result: GameResult) => void;
  sound: (name: SoundName) => void;
}

/** A game's input handler: gets each resolved key while the game is running. */
export type GameInputHandler = (input: ResolvedInput, api: GameApi) => void;
