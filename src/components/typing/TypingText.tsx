import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import type { CharStatus } from '../../engine';

interface TypingTextProps {
  target: readonly string[];
  status: readonly CharStatus[];
  position: number;
  lang: 'en' | 'km';
}

/**
 * DESIGN.md letter states. Wrong = error colour AND underline (never colour alone).
 * Nothing here animates: nothing moves near the text while someone types.
 */
const STATUS_CLASS: Record<CharStatus, string> = {
  pending: 'text-muted',
  correct: 'text-text',
  corrected: 'text-text',
  incorrect: 'text-error underline decoration-error decoration-2 underline-offset-[6px]',
};
/** A wrong space is shown as a middle dot so the mistake can be seen. */
const WRONG_SPACE = '\u00B7';
const CURRENT_CLASS = 'rounded-[4px] bg-primary text-on-primary';

interface WordProps {
  chars: readonly string[];
  start: number;
  status: readonly CharStatus[];
  position: number;
}

function WordView({ chars, start, status, position }: WordProps) {
  return (
    <span>
      {chars.map((char, offset) => {
        const i = start + offset;
        const s = status[i] ?? 'pending';
        const current = i === position;
        const shown = s === 'incorrect' && char === ' ' ? WRONG_SPACE : char;
        return (
          <span
            // Characters never move inside a word, so the offset is a stable key.
            key={offset}
            data-current={current || undefined}
            className={current ? CURRENT_CLASS : STATUS_CLASS[s]}
          >
            {shown}
          </span>
        );
      })}
    </span>
  );
}

/** Re-render a word only when one of its letters or the cursor inside it changed. */
const Word = memo(WordView, (prev, next) => {
  const end = prev.start + prev.chars.length;
  const hadCursor = prev.position >= prev.start && prev.position < end;
  const hasCursor = next.position >= next.start && next.position < end;
  if (prev.chars !== next.chars || hadCursor || hasCursor) return false;
  for (let i = prev.start; i < end; i += 1) {
    if (prev.status[i] !== next.status[i]) return false;
  }
  return true;
});

/** Split into words that keep their trailing space, so lines break between words. */
function splitWords(target: readonly string[]): { chars: string[]; start: number }[] {
  const words: { chars: string[]; start: number }[] = [];
  let current: string[] = [];
  let start = 0;
  target.forEach((char, i) => {
    current.push(char);
    if (char === ' ') {
      words.push({ chars: current, start });
      current = [];
      start = i + 1;
    }
  });
  if (current.length > 0) words.push({ chars: current, start });
  return words;
}

/** The practice text. Shows three lines and keeps the cursor's line in view. */
export function TypingText({ target, status, position, lang }: TypingTextProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const words = useMemo(() => splitWords(target), [target]);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const caret = box?.querySelector<HTMLElement>('[data-current]');
    if (!box || !caret) return;
    box.scrollTop = Math.max(0, caret.offsetTop - caret.offsetHeight * 1.2);
  }, [position]);

  return (
    <div
      ref={boxRef}
      lang={lang}
      data-testid="typing-text"
      className={`relative mx-auto h-[5.4em] max-w-[var(--typing-max)] overflow-hidden text-28 leading-[1.8] whitespace-pre-wrap md:text-36 ${
        lang === 'km' ? 'font-typing-km font-medium' : 'font-typing-en font-medium'
      }`}
    >
      {words.map((word) => (
        <Word
          key={word.start}
          chars={word.chars}
          start={word.start}
          status={status}
          position={position}
        />
      ))}
    </div>
  );
}
