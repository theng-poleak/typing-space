import { createAutoResolver, createMapResolver, textResolver, type Resolver } from '../../engine';
import { isTouchOnly } from '../../lib/device';
import { buildReverseMap } from '../../lib/keyHints';
import { ENGLISH_QWERTY, KHMER_NIDA, toKeyMap } from '../../layouts';
import type { KhmerInput } from '../../store/settings';
import type { Lang } from '../../lib/lang';
import type { CaptureMode } from './useTypingCapture';

/** Typed text -> physical key, per language (for next-key and wrong-key hints). */
export const REVERSE = {
  en: buildReverseMap(ENGLISH_QWERTY),
  // Plain Space also types a shown space on NiDA (the engine accepts it), so hint that.
  km: new Map([...buildReverseMap(KHMER_NIDA), [' ', { code: 'Space', shift: false }]]),
};
const QWERTY_MAP = toKeyMap(ENGLISH_QWERTY);
const NIDA_MAP = toKeyMap(KHMER_NIDA);
const never = () => false;

/**
 * How keys are read. Phones always use text events. English: "auto" (OS layout first,
 * QWERTY fallback). Khmer: the built-in NiDA map, or the computer's own Khmer keyboard
 * (text events after IME composition).
 */
export interface InputSetup {
  captureMode: CaptureMode;
  /** Phones and tablets: no physical keys to point at. */
  touch: boolean;
  resolve: Resolver;
  /** English only: true once the QWERTY fallback took over. */
  usingMap: () => boolean;
}

export function pickInput(lang: Lang, khmerInput: KhmerInput): InputSetup {
  const textMode = { captureMode: 'text', resolve: textResolver, usingMap: never } as const;
  if (isTouchOnly()) return { ...textMode, touch: true };
  if (lang === 'km') {
    if (khmerInput === 'system') return { ...textMode, touch: false };
    const nida = createMapResolver(NIDA_MAP);
    return { captureMode: 'keys', touch: false, resolve: nida, usingMap: never };
  }
  const auto = createAutoResolver(QWERTY_MAP);
  return {
    captureMode: 'keys',
    touch: false,
    resolve: auto.resolve,
    usingMap: () => auto.usingMap,
  };
}
