import { useCallback } from 'react';
import { createSession, extendTarget } from '../../engine';
import { buildPracticeText } from '../../lib/speedText';
import { sentencePool } from '../../content';
import type { KhmerInput } from '../../store/settings';
import type { Lang } from '../../lib/lang';
import { useTypingSession, type TypingRun } from '../../components/typing/useTypingSession';

export { phaseOf, type TypingPhase as TestPhase } from '../../components/typing/useTypingSession';

export const DURATIONS = [15, 30, 60] as const;
export type Duration = (typeof DURATIONS)[number];

/** Keep at least this many characters ahead of the cursor. */
const LOOKAHEAD = 120;

const POOLS: Record<Lang, readonly string[]> = {
  en: sentencePool('en').sentences,
  km: sentencePool('km').sentences,
};
/** True while the Khmer sentences are still the owner's placeholders. */
export const KHMER_PLACEHOLDER = sentencePool('km').placeholder;

export interface SpeedTestOptions {
  duration: Duration;
  lang: Lang;
  khmerInput: KhmerInput;
}

export function newSpeedRun(duration: number, lang: Lang): TypingRun {
  const raw = buildPracticeText(POOLS[lang], 300);
  return {
    raw,
    session: createSession({
      target: raw,
      lang,
      errorMode: 'advance',
      timeLimitMs: duration * 1000,
    }),
  };
}

/** Endless text: add sentences when fewer than LOOKAHEAD characters are left. */
function extendRun(run: TypingRun, lang: Lang): TypingRun {
  const s = run.session;
  if (s.target.length - s.position >= LOOKAHEAD) return run;
  const more = ' ' + buildPracticeText(POOLS[lang], LOOKAHEAD * 2);
  return { raw: run.raw + more, session: extendTarget(s, more) };
}

/**
 * One speed test on top of the shared typing session. Remount (key) to change the
 * duration, language or Khmer input mode.
 */
export function useSpeedTest({ duration, lang, khmerInput }: SpeedTestOptions) {
  const create = useCallback(() => newSpeedRun(duration, lang), [duration, lang]);
  const extend = useCallback((run: TypingRun) => extendRun(run, lang), [lang]);
  const session = useTypingSession({ lang, khmerInput, create, extend });
  return {
    ...session,
    remainingMs: Math.max(0, duration * 1000 - session.stats.elapsedMs),
  };
}
