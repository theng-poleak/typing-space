import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ghost } from 'lucide-react';
import { wordsUpTo, lessonsFor } from '../../content';
import { useT } from '../../i18n/useT';
import { nextKeyHint } from '../../lib/keyHints';
import { formatPercent, roundStat } from '../../lib/scoring';
import { useSettings } from '../../store/settings';
import { OnScreenKeyboard } from '../../components/keyboard/OnScreenKeyboard';
import { REVERSE } from '../../components/typing/inputSetup';
import { Segmented } from '../../components/ui/Segmented';
import { GameFrame } from '../frame/GameFrame';
import type { GameApi, GameInputHandler } from '../frame/types';
import { Scene } from './Scene';
import {
  activeEnemy,
  advance,
  codePoints,
  createRunner,
  currentKeys,
  currentWord,
  metres,
  nearEnemy,
  typeKey,
  wpm,
  type Difficulty,
  type RunnerState,
  type Settings,
} from './runner';

type Minutes = '10' | '20' | '30';

function toMissed(missed: Readonly<Record<string, number>>) {
  // The result screen lists letters; a missed Space would show as an empty box.
  return Object.entries(missed)
    .filter(([char]) => char !== ' ')
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

/** The word to type, big, under the stage: typed letters, the next one marked, the rest. */
function WordLine({ state, lang }: { state: RunnerState; lang: 'en' | 'km' }) {
  const t = useT();
  const letters = codePoints(currentWord(state));
  const ghost = activeEnemy(state) !== null;
  const coming = nearEnemy(state);
  const font = lang === 'km' ? 'font-typing-km leading-[1.7]' : 'font-typing-en';
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-center gap-x-6 gap-y-1">
      {ghost ? (
        <span className="flex items-center gap-2 text-16 text-muted">
          <Ghost aria-hidden className="size-5" />
          {t('game.superZero.beatGhost')}
        </span>
      ) : null}
      <p className={`text-36 ${font}`} lang={lang}>
        {letters.map((c, i) => (
          <span
            key={i}
            className={
              i < state.typed
                ? 'text-text'
                : i === state.typed
                  ? 'text-text underline decoration-primary decoration-4 underline-offset-8'
                  : 'text-muted'
            }
          >
            {c}
          </span>
        ))}
        {/* The Space after the word: a small mark that fills in when it is next. */}
        <span
          aria-hidden="true"
          className={`ml-1 inline-block h-2 w-8 rounded-key align-baseline ${
            state.typed === letters.length ? 'bg-primary' : 'bg-border'
          }`}
        />
      </p>
      {!ghost ? (
        <p className={`flex items-center gap-2 text-20 text-muted ${font}`} lang={lang}>
          {/* A ghost close by is the next word, so the preview never shows a word that
              will not come. */}
          {coming ? <Ghost aria-hidden className="size-5" /> : null}
          {coming ? coming.word : state.road.slice(1, 3).join('  ')}
        </p>
      ) : null}
    </div>
  );
}

export function SuperZero() {
  const t = useT();
  const lang = useSettings((s) => s.typingLang);
  const showKeyboard = useSettings((s) => s.showKeyboard);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [minutes, setMinutes] = useState<Minutes>('10');
  const words = useMemo(
    () => wordsUpTo(lang, lessonsFor(lang).length - 1).map((w) => w.text),
    [lang],
  );
  const settings = useMemo<Settings>(
    () => ({ difficulty, words, rng: Math.random }),
    [difficulty, words],
  );
  const [game, setGame] = useState(() => createRunner(settings));
  const [now, setNow] = useState(0);
  // Handlers read the newest state at once (fast typing never sees an old copy).
  const gameRef = useRef<RunnerState>(game);
  const update = (next: RunnerState) => {
    gameRef.current = next;
    setGame(next);
  };

  // Development only: lets the owner (and checks) move the hero next to a gap or a ghost.
  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as { superZero?: unknown }).superZero = gameRef;
  }, []);

  const onReset = useCallback(() => {
    const fresh = createRunner(settings);
    gameRef.current = fresh;
    setGame(fresh);
    setNow(0);
  }, [settings]);

  const onTick = useCallback(
    (api: GameApi) => {
      const time = api.now();
      const next = advance(gameRef.current, time, settings);
      gameRef.current = next;
      setGame(next);
      setNow(time);
    },
    [settings],
  );

  const onInput: GameInputHandler = (input, api) => {
    if (input.kind !== 'text') return;
    const before = gameRef.current;
    const next = typeKey(before, input.text, input.code ?? null, api.now(), settings);
    update(next);
    if (next.wrongKeys > before.wrongKeys) api.sound('miss');
    else if (next.beaten > before.beaten) api.sound('good');
  };

  const onTimeUp = useCallback(
    (api: GameApi) => {
      const st = gameRef.current;
      const all = st.rightKeys + st.wrongKeys;
      api.finish({
        score: metres(st),
        scoreText: String(metres(st)),
        scoreLabel: t('game.superZero.metres'),
        details: [
          { label: t('game.superZero.ghosts'), value: String(st.beaten) },
          { label: t('game.superZero.words'), value: String(st.wordsTyped) },
          { label: t('test.wpm'), value: String(roundStat(wpm(st, api.elapsedMs))) },
          {
            label: t('result.accuracy'),
            value: formatPercent(all > 0 ? (st.rightKeys / all) * 100 : 0),
          },
        ],
        missed: toMissed(st.missed),
      });
    },
    [t],
  );

  const hint = nextKeyHint(currentKeys(game), game.typed, REVERSE[lang]);
  const ghost = activeEnemy(game);

  return (
    <GameFrame
      id="superZero"
      lang={lang}
      title={t('game.superZero.name')}
      howTo={t('game.superZero.howTo')}
      order="higher"
      formatScore={(n) => t('game.superZero.distance', { n: Math.round(n) })}
      announce={
        ghost
          ? `${t('game.superZero.beatGhost')}: ${ghost.word}`
          : t('game.superZero.typeWord', { word: currentWord(game) })
      }
      onReset={onReset}
      onInput={onInput}
      onTick={onTick}
      timeLimitMs={Number(minutes) * 60000}
      onTimeUp={onTimeUp}
      perLanguage
      options={
        <div className="flex flex-wrap gap-4">
          <Segmented
            label={t('game.superZero.level')}
            value={difficulty}
            options={[
              { value: 'easy', label: t('game.superZero.easy') },
              { value: 'normal', label: t('game.superZero.normal') },
              { value: 'hard', label: t('game.superZero.hard') },
            ]}
            onChange={setDifficulty}
          />
          <Segmented
            label={t('game.superZero.length')}
            value={minutes}
            options={(['10', '20', '30'] as const).map((m) => ({
              value: m,
              label: t('game.superZero.minutes', { n: Number(m) }),
            }))}
            onChange={setMinutes}
          />
        </div>
      }
    >
      {(api) => (
        <div className="flex flex-col gap-2">
          {/* The whole game fits one screen: the dungeon takes the height that is left
              (about 524px go to the title, timer, word line and keyboard). */}
          <div
            className="mx-auto w-full"
            style={{ maxWidth: 'max(480px, calc((100svh - 524px) * 2.4))' }}
          >
            <Scene state={game} t={now}>
              <dl className="flex flex-wrap justify-center gap-x-6 gap-y-1 rounded-btn bg-bg px-3 py-1 text-16 tabular-nums">
                {[
                  [
                    t('game.superZero.distanceLabel'),
                    t('game.superZero.distance', { n: metres(game) }),
                  ],
                  [t('game.superZero.ghosts'), String(game.beaten)],
                  [t('test.wpm'), String(roundStat(wpm(game, api.elapsedMs)))],
                  [t('game.superZero.errors'), String(game.wrongKeys)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-baseline gap-2">
                    <dt className="text-14 text-muted">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </Scene>
          </div>
          <WordLine state={game} lang={lang} />
          {showKeyboard && (
            <OnScreenKeyboard lang={lang} hint={hint} wrongCode={game.wrongCode} compact />
          )}
        </div>
      )}
    </GameFrame>
  );
}
