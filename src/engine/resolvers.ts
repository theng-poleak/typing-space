import type { CaptureEvent, ResolvedInput, Resolver } from './types';

const IGNORE: ResolvedInput = { kind: 'ignore' };

function isSingleCharacter(key: string): boolean {
  return Array.from(key).length === 1;
}

/**
 * Reads `KeyboardEvent.key` from keydown events: whatever character the OS layout produced.
 * Used for English. (Phase 2 adds a NiDA resolver that maps `code` + Shift itself.)
 */
export const keyResolver: Resolver = (event: CaptureEvent) => {
  if (event.type !== 'key') return IGNORE;
  if (event.key === 'Backspace') return { kind: 'backspace' };
  // "Process"/"Dead"/"Unidentified" and named keys (Shift, Tab, F1, ...) produce no text.
  if (!isSingleCharacter(event.key)) return IGNORE;
  return { kind: 'text', text: event.key, code: event.code };
};

/**
 * Reads committed text from the input element (system keyboard / IME composition).
 * Keydown events are ignored, because the input element reports the real result.
 */
export const textResolver: Resolver = (event: CaptureEvent) => {
  if (event.type === 'text') return event.text === '' ? IGNORE : { kind: 'text', text: event.text };
  if (event.type === 'delete') return { kind: 'backspace' };
  return IGNORE;
};
