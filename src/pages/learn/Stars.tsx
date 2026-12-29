import { Star } from 'lucide-react';
import { useT } from '../../i18n/useT';
import type { Stars as StarCount } from '../../lib/lessonScore';

/** Three stars; the count is also given in words, never by colour alone. */
export function Stars({ n, size = 'sm' }: { n: StarCount; size?: 'sm' | 'lg' }) {
  const t = useT();
  const icon = size === 'lg' ? 'size-10' : 'size-5';
  return (
    <span role="img" aria-label={t('learn.stars', { n })} className="inline-flex gap-1">
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          aria-hidden
          strokeWidth={2}
          className={
            i <= n ? `${icon} fill-reward stroke-reward-outline text-reward` : `${icon} text-muted`
          }
        />
      ))}
    </span>
  );
}
