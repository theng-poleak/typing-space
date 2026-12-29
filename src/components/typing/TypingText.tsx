import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import type { CharStatus } from '../../engine';
import { clusterState, segmentClusters, type ClusterState } from '../../lib/khmer';
import { splitWords, type Word } from './words';

interface TypingTextProps {
  target: readonly string[];
  status: readonly CharStatus[];
  position: number;
  lang: 'en' | 'km';
  /** Khmer: target indices where a line may break (from U+200B in the source text). */
  breaks?: ReadonlySet<number> | undefined;
  /** Smaller text when the on-screen keyboard is shown, so both fit on one screen. */
  compact?: boolean;
}

/**
 * DESIGN.md letter states. Wrong = error colour AND underline (never colour alone).
 * Half-typed Khmer cluster = main text colour with a primary underline.
 * Nothing here animates: nothing moves near the text while someone types.
 */
const STATE_CLASS: Record<ClusterState, string> = {
  pending: 'text-muted',
  correct: 'text-text',
  incorrect:
    'typing-mark text-error underline decoration-error decoration-2 underline-offset-[6px]',
  current: 'rounded-[4px] bg-primary text-on-primary',
  progress:
    'typing-mark text-text underline decoration-primary decoration-4 underline-offset-[6px]',
};
/** A wrong space is shown as a middle dot so the mistake can be seen. */
const WRONG_SPACE = '\u00B7';

interface WordProps {
  word: Word;
  status: readonly CharStatus[];
  position: number;
}

function WordView({ word, status, position }: WordProps) {
  return (
    // A Khmer word never breaks inside; lines break between words only.
    <span className="inline-block whitespace-pre">
      {word.clusters.map((cluster) => {
        const state = clusterState(cluster, status, position);
        const marked = state === 'current' || state === 'progress';
        const shown = state === 'incorrect' && cluster.text === ' ' ? WRONG_SPACE : cluster.text;
        return (
          <span
            // Clusters never move inside a word, so the start index is a stable key.
            key={cluster.start}
            data-current={marked || undefined}
            data-state={state}
            className={STATE_CLASS[state]}
          >
            {shown}
          </span>
        );
      })}
    </span>
  );
}

/** Re-render a word only when one of its letters or the cursor inside it changed. */
const WordMemo = memo(WordView, (prev, next) => {
  const { start, end } = prev.word;
  const hadCursor = prev.position >= start && prev.position < end;
  const hasCursor = next.position >= start && next.position < end;
  if (prev.word !== next.word || hadCursor || hasCursor) return false;
  for (let i = start; i < end; i += 1) {
    if (prev.status[i] !== next.status[i]) return false;
  }
  return true;
});

/** The practice text. Shows three lines and keeps the cursor's line in view. */
export function TypingText({
  target,
  status,
  position,
  lang,
  breaks,
  compact = false,
}: TypingTextProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const words = useMemo(() => splitWords(segmentClusters(target), breaks), [target, breaks]);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const caret = box?.querySelector<HTMLElement>('[data-current]');
    // Each word is an inline block exactly one line tall: keep the cursor's line second
    // from the top, scrolling by whole lines so no line is ever cut in half.
    const word = caret?.parentElement;
    if (!box || !word) return;
    box.scrollTop = Math.max(0, word.offsetTop - word.offsetHeight);
  }, [position]);

  const font = lang === 'km' ? 'font-typing-km leading-[2]' : 'font-typing-en leading-[1.8]';
  return (
    <div
      ref={boxRef}
      lang={lang}
      data-testid="typing-text"
      className={`relative mx-auto h-[5.6em] max-w-[var(--typing-max)] overflow-hidden text-28 font-medium ${compact ? '' : 'md:text-36'} ${font}`}
    >
      {words.map((word) => (
        <WordMemo key={word.start} word={word} status={status} position={position} />
      ))}
    </div>
  );
}
