import { useCallback, useMemo, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { getStats, getTopMissed, isFinished } from '../../engine';
import { useT } from '../../i18n/useT';
import { dailyNumber, shareText, wordGrid } from '../../lib/daily';
import { dayKey } from '../../lib/days';
import { segmentClusters, zwspBreakPoints } from '../../lib/khmer';
import type { Lang } from '../../lib/lang';
import { formatPercent, mainSpeed, roundStat } from '../../lib/scoring';
import { useProgress } from '../../store/progress';
import { useSettings } from '../../store/settings';
import { splitWords } from '../../components/typing/words';
import { GameFrame } from '../frame/GameFrame';
import type { GameInputHandler } from '../frame/types';
import { startSentence, typeInto, type SentenceRun } from '../shared/sentence';
import { SentenceView } from '../shared/SentenceView';
import { DAILY_BONUS_XP, dailySentenceFor } from './logic';
import { WordGrid } from './WordGrid';

function gridOf(run: SentenceRun, lang: Lang) {
  const breaks = lang === 'km' ? zwspBreakPoints(run.raw) : undefined;
  const words = splitWords(segmentClusters(run.session.target), breaks);
  return wordGrid(words, run.session.everWrong);
}

export function DailySentence() {
  const t = useT();
  const lang = useSettings((s) => s.typingLang);
  // The day is fixed when the page opens, so a race past midnight stays on one sentence.
  const [day] = useState(() => dayKey(Date.now()));
  const number = dailyNumber(day);
  const raw = useMemo(() => dailySentenceFor(lang, day), [lang, day]);
  const today = useProgress((p) => p.daily.find((d) => d.day === day && d.lang === lang));
  const recordDaily = useProgress((p) => p.recordDaily);
  const [run, setRun] = useState(() => startSentence(raw, lang));
  const runRef = useRef<SentenceRun>(run);
  const update = (next: SentenceRun) => {
    runRef.current = next;
    setRun(next);
  };

  const onReset = useCallback(() => {
    const fresh = startSentence(raw, lang);
    runRef.current = fresh;
    setRun(fresh);
  }, [raw, lang]);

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
    const accuracy = stats.rawAccuracy ?? 0;
    const grid = gridOf(next, lang);
    const first = recordDaily({ day, lang, number, speed, accuracy, grid });
    const share = shareText({
      title: t('game.dailySentence.shareTitle'),
      number,
      speed: formatSpeed(speed),
      accuracy: formatPercent(accuracy),
      grid,
    });
    api.finish({
      score: speed,
      scoreText: String(roundStat(speed)),
      scoreLabel: unit,
      details: [
        { label: t('result.accuracy'), value: formatPercent(stats.rawAccuracy) },
        {
          label: t('game.dailySentence.counts'),
          value: t(first ? 'game.dailySentence.todays' : 'game.dailySentence.practice'),
        },
      ],
      missed: getTopMissed(next.session),
      ...(first ? { bonusXp: DAILY_BONUS_XP } : {}),
      extra: <WordGrid grid={grid} text={share} />,
    });
  };

  return (
    <GameFrame
      id="dailySentence"
      lang={lang}
      title={t('game.dailySentence.name')}
      howTo={t('game.dailySentence.howTo')}
      order="higher"
      perLanguage
      formatScore={formatSpeed}
      announce={run.session.target.join('')}
      onReset={onReset}
      onInput={onInput}
      options={
        <p className="flex items-center gap-2 text-16">
          <CalendarDays aria-hidden className="size-5 text-muted" />
          <span className="font-semibold">{t('game.dailySentence.number', { n: number })}</span>
          <span className="text-muted">
            {today
              ? t('game.dailySentence.doneToday', { n: formatSpeed(today.speed) })
              : t('game.dailySentence.notYet')}
          </span>
        </p>
      }
    >
      {() => <SentenceView run={run} lang={lang} />}
    </GameFrame>
  );
}
