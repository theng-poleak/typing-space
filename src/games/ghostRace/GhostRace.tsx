import { useCallback, useMemo, useRef, useState } from 'react';
import { allSentences } from '../../content';
import { getStats, getTopMissed, isFinished } from '../../engine';
import { useT } from '../../i18n/useT';
import { formatPercent, mainSpeed, roundStat } from '../../lib/scoring';
import { useProgress } from '../../store/progress';
import { useSettings } from '../../store/settings';
import { GameFrame } from '../frame/GameFrame';
import type { GameInputHandler } from '../frame/types';
import { startSentence, typeInto, type SentenceRun } from '../shared/sentence';
import { SentenceView } from '../shared/SentenceView';
import {
  buildGhost,
  ghostProgress,
  playerProgress,
  raceOutcome,
  toGhostRecord,
  type RaceOutcome,
} from './logic';
import { Track } from './Track';

function pick(pool: readonly string[], not: string | null): string {
  const choices = pool.length > 1 ? pool.filter((s) => s !== not) : pool;
  return choices[Math.floor(Math.random() * choices.length)] ?? pool[0] ?? '';
}

const secs = (ms: number) => (ms / 1000).toFixed(1);

export function GhostRace() {
  const t = useT();
  const lang = useSettings((s) => s.typingLang);
  const saved = useProgress((p) => p.ghosts[lang] ?? null);
  const saveGhost = useProgress((p) => p.saveGhost);
  const pool = useMemo(() => allSentences(lang), [lang]);
  // The ghost of the race being run (a new best only races from the next race on).
  const [ghostRecord, setGhostRecord] = useState(saved);
  const ghost = useMemo(
    () => (ghostRecord ? buildGhost(ghostRecord, lang) : null),
    [ghostRecord, lang],
  );
  const [run, setRun] = useState(() => startSentence(pick(pool, null), lang));
  const runRef = useRef<SentenceRun>(run);
  const update = (next: SentenceRun) => {
    runRef.current = next;
    setRun(next);
  };

  const onReset = useCallback(() => {
    const fresh = startSentence(pick(pool, runRef.current.raw), lang);
    runRef.current = fresh;
    setRun(fresh);
    setGhostRecord(useProgress.getState().ghosts[lang] ?? null);
  }, [pool, lang]);

  const unit = t(lang === 'km' ? 'result.kpm' : 'result.wpm');
  const formatSpeed = useCallback((n: number) => `${String(roundStat(n))} ${unit}`, [unit]);

  const onInput: GameInputHandler = (input, api) => {
    const before = runRef.current;
    const next = typeInto(before, input, api.elapsedMs);
    if (next === before) return;
    update(next);
    const last = next.session.log[next.session.log.length - 1];
    api.sound(last?.ok === false ? 'miss' : 'key');
    if (!isFinished(next.session)) return;
    const stats = getStats(next.session, api.elapsedMs);
    const speed = mainSpeed(stats, lang);
    const outcome = raceOutcome(api.elapsedMs, ghost);
    if (speed > (useProgress.getState().ghosts[lang]?.speed ?? -1)) {
      saveGhost(lang, toGhostRecord(next, speed));
    }
    api.finish({
      score: speed,
      scoreText: String(roundStat(speed)),
      scoreLabel: unit,
      details: [
        { label: t('game.ghostRace.result'), value: outcomeText(outcome, t) },
        { label: t('result.accuracy'), value: formatPercent(stats.rawAccuracy) },
        {
          label: t('result.timeLabel'),
          value: t('game.ghostRace.secs', { n: secs(api.elapsedMs) }),
        },
      ],
      missed: getTopMissed(next.session),
    });
  };

  return (
    <GameFrame
      id="ghostRace"
      lang={lang}
      title={t('game.ghostRace.name')}
      howTo={t('game.ghostRace.howTo')}
      order="higher"
      perLanguage
      formatScore={formatSpeed}
      announce={run.session.target.join('')}
      onReset={onReset}
      onInput={onInput}
      options={
        <p className="text-16 text-muted">
          {saved
            ? t('game.ghostRace.hasGhost', { n: formatSpeed(saved.speed) })
            : t('game.ghostRace.noGhost')}
        </p>
      }
    >
      {(api) => (
        <div className="flex flex-col gap-10">
          <Track
            you={playerProgress(run)}
            ghost={ghost ? ghostProgress(ghost, api.elapsedMs) : null}
          />
          <SentenceView run={run} lang={lang} />
        </div>
      )}
    </GameFrame>
  );
}

function outcomeText(outcome: RaceOutcome, t: ReturnType<typeof useT>): string {
  switch (outcome.kind) {
    case 'first':
      return t('game.ghostRace.first');
    case 'tie':
      return t('game.ghostRace.tie');
    case 'won':
      return t('game.ghostRace.won', { n: secs(outcome.byMs) });
    case 'lost':
      return t('game.ghostRace.lost', { n: secs(outcome.byMs) });
  }
}
