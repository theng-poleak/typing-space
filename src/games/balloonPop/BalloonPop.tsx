import { useCallback, useMemo, useRef, useState } from 'react';
import { lessonsFor, wordsUpTo } from '../../content';
import type { MissedKey } from '../../engine';
import { useT } from '../../i18n/useT';
import { nextKeyHint } from '../../lib/keyHints';
import type { Lang } from '../../lib/lang';
import { formatPercent } from '../../lib/scoring';
import { useSettings } from '../../store/settings';
import { OnScreenKeyboard } from '../../components/keyboard/OnScreenKeyboard';
import { REVERSE } from '../../components/typing/inputSetup';
import { Segmented } from '../../components/ui/Segmented';
import { GameFrame } from '../frame/GameFrame';
import type { GameApi, GameInputHandler } from '../frame/types';
import { Balloon } from './Balloon';
import {
  balloonAccuracy,
  createBalloons,
  heightOf,
  LANES,
  letGo,
  multiplier,
  ROUND_MS,
  settle,
  typeKey,
  visibleBalloons,
  type BalloonSpeed,
  type BalloonState,
} from './logic';

/** Short words for beginners: English 3–6 letters; every Khmer word (they are short). */
function wordPool(lang: Lang): string[] {
  const words = wordsUpTo(lang, lessonsFor(lang).length - 1).map((w) => w.text);
  if (lang === 'km') return words;
  return words.filter((w) => w.length >= 3 && w.length <= 6);
}

function toMissed(missed: Readonly<Record<string, number>>): MissedKey[] {
  return Object.entries(missed)
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export function BalloonPop() {
  const t = useT();
  const lang = useSettings((s) => s.typingLang);
  const showKeyboard = useSettings((s) => s.showKeyboard);
  const words = useMemo(() => wordPool(lang), [lang]);
  const [speed, setSpeed] = useState<BalloonSpeed>('slow');
  const [game, setGame] = useState(() => createBalloons(words, 'slow'));
  // Input and time-up handlers need the newest state at once.
  const gameRef = useRef<BalloonState>(game);
  const update = (next: BalloonState) => {
    gameRef.current = next;
    setGame(next);
  };

  const onReset = useCallback(() => {
    const fresh = createBalloons(words, speed);
    gameRef.current = fresh;
    setGame(fresh);
  }, [words, speed]);

  const formatPoints = useCallback(
    (n: number) => t('game.balloonPop.points', { n: Math.round(n) }),
    [t],
  );

  const onInput: GameInputHandler = (input, api) => {
    const before = gameRef.current;
    if (input.kind === 'backspace') {
      update(letGo(before));
      return;
    }
    if (input.kind !== 'text') return;
    const next = typeKey(before, input.text, input.code ?? null, api.elapsedMs);
    if (next === before) return;
    update(next);
    if (next.popped.size > before.popped.size) api.sound('good');
    else if (next.correct > before.correct) api.sound('key');
    else api.sound('miss');
  };

  const onTimeUp = useCallback(
    (api: GameApi) => {
      const end = settle(gameRef.current, ROUND_MS);
      update(end);
      api.finish({
        score: end.score,
        scoreText: String(end.score),
        scoreLabel: t('game.balloonPop.scoreLabel'),
        details: [
          { label: t('game.balloonPop.popped'), value: String(end.popped.size) },
          { label: t('game.balloonPop.bestCombo'), value: String(end.bestCombo) },
          { label: t('result.accuracy'), value: formatPercent(balloonAccuracy(end)) },
        ],
        missed: toMissed(end.missed),
      });
    },
    [t],
  );

  return (
    <GameFrame
      id="balloonPop"
      lang={lang}
      title={t('game.balloonPop.name')}
      howTo={t('game.balloonPop.howTo')}
      order="higher"
      formatScore={formatPoints}
      announce={announceFor(game, t)}
      onReset={onReset}
      onInput={onInput}
      timeLimitMs={ROUND_MS}
      onTimeUp={onTimeUp}
      options={
        <Segmented
          label={t('game.balloonPop.speed')}
          value={speed}
          options={[
            { value: 'slow', label: t('game.balloonPop.slow') },
            { value: 'normal', label: t('game.balloonPop.normal') },
          ]}
          onChange={setSpeed}
        />
      }
    >
      {(api) => <Sky game={game} now={api.elapsedMs} lang={lang} showKeyboard={showKeyboard} />}
    </GameFrame>
  );
}

function announceFor(game: BalloonState, t: ReturnType<typeof useT>): string {
  const chosen = game.schedule.find((b) => b.id === game.targetId);
  if (chosen) return t('game.balloonPop.typing', { word: chosen.word });
  return t('game.balloonPop.scoreNow', { n: game.score });
}

interface SkyProps {
  game: BalloonState;
  now: number;
  lang: Lang;
  showKeyboard: boolean;
}

function Sky({ game, now, lang, showKeyboard }: SkyProps) {
  const t = useT();
  const balloons = visibleBalloons(game, now);
  const chosen = game.schedule.find((b) => b.id === game.targetId) ?? null;
  const hint = chosen ? nextKeyHint(chosen.chars, game.typed, REVERSE[lang]) : null;
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between gap-4 text-20 tabular-nums">
        <span className="font-semibold" data-testid="balloon-score">
          {t('game.balloonPop.points', { n: game.score })}
        </span>
        {game.combo >= 2 && (
          <span className="rounded-btn bg-surface px-3 text-16 font-semibold">
            {t('game.balloonPop.combo', { n: multiplier(game.combo) })}
          </span>
        )}
      </div>
      <div
        className="relative h-72 w-full overflow-hidden rounded-card border border-border md:h-96"
        data-testid="balloon-sky"
      >
        {balloons.map((b) => (
          <div
            key={b.id}
            data-word={b.word}
            className="absolute -translate-x-1/2 transition-[bottom] duration-100 ease-linear"
            style={{
              left: `${String(((b.lane + 0.5) / LANES) * 100)}%`,
              bottom: `${String(heightOf(b, game.life, now) * 78)}%`,
            }}
          >
            <Balloon
              chars={b.chars}
              typed={b.id === game.targetId ? game.typed : 0}
              chosen={b.id === game.targetId}
              lang={lang}
            />
          </div>
        ))}
      </div>
      <p className="text-14 text-muted">{t('game.balloonPop.letGoHint')}</p>
      {showKeyboard && <OnScreenKeyboard lang={lang} hint={hint} wrongCode={game.wrongCode} />}
    </div>
  );
}
