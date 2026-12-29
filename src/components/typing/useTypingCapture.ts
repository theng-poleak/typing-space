import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react';
import type { CaptureEvent } from '../../engine';

/**
 * - `keys`: read keydown events (code, key, Shift). The built-in layouts use this; the
 *   textarea is kept empty and no OS text is used.
 * - `text`: read what the system keyboard / IME commits to the textarea (Phase 2's
 *   "Use my system keyboard" mode for Khmer). Key events are still emitted so pages can
 *   react to Enter/Escape, but the text resolver ignores them.
 */
export type CaptureMode = 'keys' | 'text';

export interface CaptureOptions {
  mode: CaptureMode;
  onCapture: (event: CaptureEvent) => void;
  /** Tab hidden, window blurred or typing area left: pause any running timer. */
  onFocusLost?: () => void;
  /** The player tried to paste or drop text. */
  onPasteBlocked?: () => void;
  /** Injected clock, for tests. Defaults to performance.now(). */
  now?: () => number;
}

const defaultNow = () => performance.now();

/** Keys the browser should keep handling (focus moves, shortcuts). */
function isPassThrough(e: KeyboardEvent): boolean {
  return e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey;
}

export function useTypingCapture(
  inputRef: RefObject<HTMLTextAreaElement | null>,
  options: CaptureOptions,
) {
  // Keep the latest callbacks without re-binding DOM listeners on every render.
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  // Text mode: listen to native input events (React's onBeforeInput lacks inputType).
  useEffect(() => {
    const el = inputRef.current;
    if (!el || options.mode !== 'text') return;
    const stamp = () => (latest.current.now ?? defaultNow)();
    const emit = (event: CaptureEvent) => {
      latest.current.onCapture(event);
    };
    const clear = () => {
      el.value = '';
    };

    const onBeforeInput = (e: InputEvent) => {
      switch (e.inputType) {
        case 'insertText':
          e.preventDefault();
          if (e.data) emit({ type: 'text', text: e.data, timestamp: stamp() });
          return;
        case 'deleteContentBackward':
          e.preventDefault();
          emit({ type: 'delete', timestamp: stamp() });
          return;
        case 'insertCompositionText':
        case 'insertFromComposition':
        case 'deleteCompositionText':
          return; // the IME is still working; compositionend reports the result
        default:
          // Paste, drop, line breaks, other deletions: not allowed in the typing area.
          e.preventDefault();
      }
    };
    const onCompositionEnd = (e: CompositionEvent) => {
      if (e.data) emit({ type: 'text', text: e.data, timestamp: stamp() });
      clear();
    };

    el.addEventListener('beforeinput', onBeforeInput);
    el.addEventListener('compositionend', onCompositionEnd);
    el.addEventListener('input', clear);
    return () => {
      el.removeEventListener('beforeinput', onBeforeInput);
      el.removeEventListener('compositionend', onCompositionEnd);
      el.removeEventListener('input', clear);
    };
  }, [inputRef, options.mode]);

  // Hidden tab or blurred window pauses the game.
  useEffect(() => {
    const lost = () => latest.current.onFocusLost?.();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') lost();
    };
    window.addEventListener('blur', lost);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', lost);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isPassThrough(e) || e.nativeEvent.isComposing) return;
    const { mode, now = defaultNow } = latest.current;
    // In keys mode we decide what every key types, so the textarea never receives text.
    if (mode === 'keys') e.preventDefault();
    latest.current.onCapture({
      type: 'key',
      code: e.code,
      key: e.key,
      shiftKey: e.shiftKey,
      repeat: e.repeat,
      timestamp: now(),
    });
  };

  const block = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    latest.current.onPasteBlocked?.();
  };

  return {
    onKeyDown,
    onPaste: block,
    onDrop: block,
    onDragOver: (e: { preventDefault: () => void }) => {
      e.preventDefault();
    },
    onCut: (e: { preventDefault: () => void }) => {
      e.preventDefault();
    },
    onBlur: () => latest.current.onFocusLost?.(),
  };
}
