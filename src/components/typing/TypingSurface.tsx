import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { MousePointerClick } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { useTypingCapture, type CaptureOptions } from './useTypingCapture';

interface TypingSurfaceProps extends CaptureOptions {
  /** The visible text (the textarea itself is hidden). */
  children: ReactNode;
  autoFocus?: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  /** Id of an element holding the plain target text, for screen readers. */
  describedBy?: string;
  className?: string;
}

/**
 * The typing area. A hidden, always-focused <textarea> receives every key (a real input
 * element is needed for IME composition). Clicking anywhere on the surface refocuses it.
 */
export function TypingSurface({
  children,
  autoFocus = true,
  inputRef,
  describedBy,
  className = '',
  ...capture
}: TypingSurfaceProps) {
  const t = useT();
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const ref = inputRef ?? ownRef;
  const [focused, setFocused] = useState(false);
  const handlers = useTypingCapture(ref, capture);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus, ref]);

  return (
    <div
      role="presentation"
      data-testid="typing-surface"
      onMouseDown={(e) => {
        // Keep focus in the textarea instead of letting the click blur it.
        e.preventDefault();
        ref.current?.focus();
      }}
      className={`relative cursor-text rounded-3xl border-4 bg-white p-6 transition-colors ${
        focused ? 'border-sky-700' : 'border-sea-100'
      } ${className}`}
    >
      <textarea
        ref={ref}
        aria-label={t('test.typingArea')}
        aria-describedby={describedBy}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        rows={1}
        className="absolute inset-0 h-full w-full resize-none opacity-0 outline-none"
        {...handlers}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
          handlers.onBlur();
        }}
      />
      <div aria-hidden="true">{children}</div>
      {!focused && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-3xl bg-white/80">
          <span className="flex items-center gap-2 rounded-2xl bg-sky-100 px-5 py-3 text-xl font-semibold text-sky-700">
            <MousePointerClick aria-hidden="true" className="size-6" />
            {t('test.focusHint')}
          </span>
        </div>
      )}
    </div>
  );
}
