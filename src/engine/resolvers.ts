import type { CaptureEvent, ResolvedInput, Resolver } from './types';

const IGNORE: ResolvedInput = { kind: 'ignore' };
const BACK: ResolvedInput = { kind: 'backspace' };

/** Physical key code -> what it types without and with Shift. */
export type KeyMap = Readonly<Record<string, { readonly normal: string; readonly shift: string }>>;

function isSingleCharacter(key: string): boolean {
  return Array.from(key).length === 1;
}

/**
 * Held-down keys: the OS repeats keydown. Repeats never type text (a held "a" is one
 * key press), but a held Backspace keeps deleting.
 */
function isRepeatedTextKey(event: CaptureEvent): boolean {
  return event.type === 'key' && event.repeat === true && event.key !== 'Backspace';
}

/** True for a letter or digit from a non-Latin script (Khmer, Cyrillic, Thai, ...). */
export function isNonLatinChar(char: string): boolean {
  return /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(char);
}

/**
 * Reads `KeyboardEvent.key` from keydown events: whatever the OS layout produced.
 * Works with QWERTY, AZERTY, QWERTZ and other Latin layouts.
 */
export const keyResolver: Resolver = (event: CaptureEvent) => {
  if (event.type !== 'key' || isRepeatedTextKey(event)) return IGNORE;
  if (event.key === 'Backspace') return BACK;
  // "Process"/"Dead"/"Unidentified" and named keys (Shift, Tab, F1, ...) produce no text.
  if (!isSingleCharacter(event.key)) return IGNORE;
  return { kind: 'text', text: event.key, code: event.code };
};

/** Reads the physical key (`code` + Shift) through a key map, ignoring the OS layout. */
export function createMapResolver(map: KeyMap): Resolver {
  return (event) => {
    if (event.type !== 'key' || isRepeatedTextKey(event)) return IGNORE;
    if (event.key === 'Backspace') return BACK;
    const entry = map[event.code];
    if (!entry) return IGNORE;
    return { kind: 'text', text: event.shiftKey ? entry.shift : entry.normal, code: event.code };
  };
}

export interface AutoResolver {
  resolve: Resolver;
  /** True once the OS layout produced non-Latin text and the physical map took over. */
  readonly usingMap: boolean;
}

/**
 * English "auto" mode: read the OS layout (`event.key`) by default, so AZERTY and other
 * Latin layouts work. If a key produces a non-Latin character (e.g. a Khmer layout is
 * active) or the IME swallows it ("Process"), switch to the physical map for the rest of
 * this resolver's life. The key that triggered the switch is read from the map too.
 */
export function createAutoResolver(map: KeyMap): AutoResolver {
  const fromMap = createMapResolver(map);
  let usingMap = false;
  const resolve: Resolver = (event) => {
    if (usingMap) return fromMap(event);
    if (event.type === 'key' && !isRepeatedTextKey(event)) {
      const swallowed = event.key === 'Process' && event.code in map;
      if (swallowed || (isSingleCharacter(event.key) && isNonLatinChar(event.key))) {
        usingMap = true;
        return fromMap(event);
      }
    }
    return keyResolver(event);
  };
  return {
    resolve,
    get usingMap() {
      return usingMap;
    },
  };
}

/**
 * Reads committed text from the input element (system keyboard / IME composition /
 * phone keyboards). Keydown events are ignored, because the input element reports the
 * real result.
 */
export const textResolver: Resolver = (event: CaptureEvent) => {
  if (event.type === 'text') return event.text === '' ? IGNORE : { kind: 'text', text: event.text };
  if (event.type === 'delete') return BACK;
  return IGNORE;
};
