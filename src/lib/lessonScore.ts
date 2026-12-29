/**
 * Lesson scoring. Accuracy is the main number (correct key presses ÷ all key presses):
 * beginners should learn to be right first and fast later.
 */
export type Stars = 0 | 1 | 2 | 3;

export const PASS_ACCURACY = 85;

export function starsFor(accuracy: number | null): Stars {
  if (accuracy === null) return 0;
  if (accuracy >= 97) return 3;
  if (accuracy >= 92) return 2;
  if (accuracy >= PASS_ACCURACY) return 1;
  return 0;
}

export type NextStep = 'retry' | 'next' | 'test';

/** One clear next step for the result screen. */
export function nextStep(stars: Stars, hasNextLesson: boolean): NextStep {
  if (stars === 0) return 'retry';
  return hasNextLesson ? 'next' : 'test';
}

/**
 * Placement check (30 s, English): where to start. Lessons before the start are unlocked
 * but not marked done. Bands are deliberately cautious, so nobody skips what they need.
 */
export const PLACEMENT_BANDS: readonly { minWpm: number; startAt: string }[] = [
  { minWpm: 30, startAt: 'shift-capitals' },
  { minWpm: 20, startAt: 'bottom-v-m' },
  { minWpm: 10, startAt: 'top-e-i' },
];

export function placementStart(
  wpm: number,
  accuracy: number | null,
  lessonIds: readonly string[],
): number {
  if (accuracy === null || accuracy < PASS_ACCURACY) return 0;
  const band = PLACEMENT_BANDS.find((b) => wpm >= b.minWpm);
  if (!band) return 0;
  return Math.max(0, lessonIds.indexOf(band.startAt));
}
