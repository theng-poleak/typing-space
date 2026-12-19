import { memo, useLayoutEffect, useRef } from 'react';
import type { CharStatus, LastError } from '../../engine';

interface TypingTextProps {
  target: readonly string[];
  status: readonly CharStatus[];
  position: number;
  /** In block mode, the letter at the error position shakes gently. */
  lastError?: LastError | null;
  lang: string;
}

const STATUS_CLASS: Record<CharStatus, string> = {
  pending: 'text-ink-soft',
  correct: 'text-good',
  corrected: 'text-good underline decoration-sea-500 decoration-dotted decoration-2',
  incorrect: 'rounded bg-oops-bg text-oops',
};

const Char = memo(function Char({
  char,
  status,
  current,
  shakeKey,
}: {
  char: string;
  status: CharStatus;
  current: boolean;
  shakeKey: number | null;
}) {
  // A wrong space is shown as a dot so the mistake is visible.
  const shown = status === 'incorrect' && char === ' ' ? '·' : char;
  const caret = current ? 'rounded bg-sky-100 border-b-4 border-sky-700' : '';
  const shake = shakeKey === null ? '' : 'inline-block motion-safe:animate-shake';
  return (
    <span
      key={shakeKey ?? undefined}
      data-current={current || undefined}
      className={`${STATUS_CLASS[status]} ${caret} ${shake}`}
    >
      {shown}
    </span>
  );
});

/**
 * Shows the practice text, colouring each character by status. The view keeps the line
 * with the cursor in sight (three lines tall, scrolling as the player types).
 */
export function TypingText({ target, status, position, lastError = null, lang }: TypingTextProps) {
  const boxRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const caret = box?.querySelector<HTMLElement>('[data-current]');
    if (!box || !caret) return;
    box.scrollTop = Math.max(0, caret.offsetTop - caret.offsetHeight);
  }, [position]);

  return (
    <div
      ref={boxRef}
      lang={lang}
      className="relative h-[7.5em] overflow-hidden text-2xl leading-[2.5em] whitespace-pre-wrap sm:text-3xl"
    >
      {target.map((char, i) => (
        <Char
          // Target characters never move, so the index is a stable key.
          key={i}
          char={char}
          status={status[i] ?? 'pending'}
          current={i === position}
          shakeKey={lastError?.position === i && i === position ? lastError.seq : null}
        />
      ))}
    </div>
  );
}
