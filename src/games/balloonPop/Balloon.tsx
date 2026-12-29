import { memo } from 'react';
import { segmentClusters } from '../../lib/khmer';
import type { Lang } from '../../lib/lang';

interface BalloonProps {
  chars: readonly string[];
  /** Code points typed so far (0 unless this is the chosen balloon). */
  typed: number;
  chosen: boolean;
  lang: Lang;
}

/**
 * A flat balloon with its word underneath. The word is drawn whole clusters at a time
 * (never single Khmer code points): typed = main text, the next cluster = primary
 * underline, the rest = muted.
 */
export const Balloon = memo(function Balloon({ chars, typed, chosen, lang }: BalloonProps) {
  const clusters = segmentClusters(chars);
  return (
    <div className="flex flex-col items-center gap-1" data-chosen={chosen || undefined}>
      <svg viewBox="0 0 48 64" aria-hidden className="h-14 w-11 md:h-16 md:w-12">
        <ellipse
          cx="24"
          cy="24"
          rx="20"
          ry="23"
          fill={chosen ? 'var(--primary)' : 'var(--reward)'}
        />
        <path d="M20 46 L28 46 L24 51 Z" fill={chosen ? 'var(--primary)' : 'var(--reward)'} />
        <path d="M24 51 C 20 56, 28 58, 24 64" stroke="var(--border)" strokeWidth="2" fill="none" />
      </svg>
      <span
        lang={lang}
        className={`rounded-btn border-2 bg-bg px-2 text-20 whitespace-nowrap ${chosen ? 'border-primary' : 'border-border'} ${lang === 'km' ? 'font-typing-km leading-[1.7]' : 'font-typing-en'}`}
      >
        {clusters.map((c) => (
          <span
            key={c.start}
            className={
              c.end <= typed
                ? 'text-text'
                : c.start <= typed && chosen
                  ? 'text-text underline decoration-primary decoration-4 underline-offset-[6px]'
                  : 'text-muted'
            }
          >
            {c.text}
          </span>
        ))}
      </span>
    </div>
  );
});
