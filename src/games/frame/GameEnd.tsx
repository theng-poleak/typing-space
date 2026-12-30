import { useEffect, useRef } from 'react';
import { LayoutGrid, RotateCcw, Trophy } from 'lucide-react';
import { useT } from '../../i18n/useT';
import type { Lang } from '../../lib/lang';
import { AdSlot } from '../../components/AdSlot';
import { Button, LinkButton } from '../../components/ui/Button';
import { MissedKeys } from '../../pages/test/MissedKeys';
import { ShareCard } from '../../components/ShareCard';
import { XpEarned } from '../../components/XpEarned';
import type { GameResult } from './types';

/** Ignore Enter for a moment, so the last game key doesn't skip the result. */
const ENTER_GRACE_MS = 800;

interface GameEndProps {
  result: GameResult;
  isBest: boolean;
  /** XP this game earned. */
  xp: number;
  /** Best before this game, formatted; null on the first game. */
  bestText: string | null;
  lang: Lang;
  onAgain: () => void;
}

/** The game result: big score, best, details, missed keys, Play again. */
export function GameEnd({ result, isBest, xp, bestText, lang, onAgain }: GameEndProps) {
  const t = useT();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
    const shownAt = performance.now();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && performance.now() - shownAt > ENTER_GRACE_MS) onAgain();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [onAgain]);

  return (
    <section className="flex flex-col gap-8">
      <h2 ref={headingRef} tabIndex={-1} className="display text-40 focus:outline-none">
        {t('game.frame.done')}
      </h2>
      <div className="flex flex-wrap items-end gap-x-12 gap-y-6">
        <p className="flex flex-col">
          <span lang="en" className="display text-96 leading-none text-primary">
            {result.scoreText}
          </span>
          <span className="text-20 font-semibold">{result.scoreLabel}</span>
        </p>
        <p className="flex items-center gap-2 pb-2 text-20">
          <Trophy aria-hidden className="size-6 text-muted" />
          {isBest ? (
            <span className="font-semibold">{t('game.frame.newBest')}</span>
          ) : (
            <span>{bestText === null ? '' : t('game.best', { n: bestText })}</span>
          )}
        </p>
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-3 text-20">
        {result.details.map((d) => (
          <div key={d.label} className="flex items-center gap-2">
            <dt className="text-muted">{d.label}</dt>
            <dd className="font-semibold tabular-nums">{d.value}</dd>
          </div>
        ))}
      </dl>
      {result.extra}
      <XpEarned amount={xp} />
      {result.missed.length > 0 && (
        <div className="rounded-card bg-surface p-6">
          <MissedKeys lang={lang} missed={result.missed} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="primary" size="lg" icon={RotateCcw} onClick={onAgain}>
          {t('game.frame.again')}
        </Button>
        <span className="text-16 text-muted">{t('result.againHint')}</span>
        <LinkButton to="/play" variant="quiet" icon={LayoutGrid}>
          {t('game.frame.allGames')}
        </LinkButton>
      </div>
      <ShareCard score={result.scoreText} label={result.scoreLabel} />
      <div className="pt-12">
        <AdSlot />
      </div>
    </section>
  );
}
