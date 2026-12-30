import { applyInput, BACKSPACE, createSession, isFinished } from '../../engine';
import type { ResolvedInput, SessionState } from '../../engine';
import type { Lang } from '../../lib/lang';
import type { ReverseMap } from '../../lib/keyHints';

/** One sentence to type in block mode (the cursor waits for the right key). */
export interface SentenceRun {
  /** The text as written (U+200B kept, for Khmer line breaks). */
  raw: string;
  session: SessionState;
}

export function startSentence(raw: string, lang: Lang): SentenceRun {
  return { raw, session: createSession({ target: raw, lang, errorMode: 'block' }) };
}

/** Types one resolved key at `t` active ms. Returns the same run if nothing changed. */
export function typeInto(run: SentenceRun, input: ResolvedInput, t: number): SentenceRun {
  if (input.kind === 'ignore' || isFinished(run.session)) return run;
  return { ...run, session: applyInput(run.session, input, t) };
}

/** The physical key last pressed by mistake (for the × on the keyboard), if any. */
export function wrongCodeOf(session: SessionState, reverse: ReverseMap): string | null {
  const last = session.log[session.log.length - 1];
  if (!last || last.ok || last.input === BACKSPACE) return null;
  return reverse.get(last.input)?.code ?? null;
}
