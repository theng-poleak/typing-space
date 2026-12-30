import { useState } from 'react';
import { Copy } from 'lucide-react';
import { useT } from '../../i18n/useT';
import type { GridCell } from '../../lib/daily';
import { Button } from '../../components/ui/Button';

/**
 * One square per word: filled = no mistake, outlined = at least one mistake (shape, not
 * only colour). "Copy result" copies the same grid as text, with no name in it.
 */
export function WordGrid({ grid, text }: { grid: readonly GridCell[]; text: string }) {
  const t = useT();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const clean = grid.filter((c) => c === 'clean').length;
  const copy = () => {
    navigator.clipboard.writeText(text).then(
      () => {
        setStatus('copied');
      },
      () => {
        setStatus('failed');
      },
    );
  };
  return (
    <div className="flex flex-col gap-3 rounded-card bg-surface p-6">
      <p className="text-16" id="daily-grid-label">
        {t('game.dailySentence.gridLabel', { n: clean, total: grid.length })}
      </p>
      <div className="flex flex-wrap gap-2" role="img" aria-labelledby="daily-grid-label">
        {grid.map((cell, i) => (
          <span
            key={i}
            data-cell={cell}
            className={`size-8 rounded-key ${cell === 'clean' ? 'bg-primary' : 'border-2 border-control'}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button icon={Copy} onClick={copy}>
          {t('game.dailySentence.copy')}
        </Button>
        <span role="status" className="text-14 text-muted">
          {status === 'copied'
            ? t('game.dailySentence.copied')
            : status === 'failed'
              ? t('game.dailySentence.copyFailed')
              : ''}
        </span>
      </div>
    </div>
  );
}
