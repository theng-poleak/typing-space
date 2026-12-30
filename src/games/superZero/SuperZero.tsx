import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { wordsUpTo, lessonsFor } from '../../content';
import { useT } from '../../i18n/useT';
import { nextKeyHint } from '../../lib/keyHints';
import { formatPercent, roundStat } from '../../lib/scoring';
import { useSettings } from '../../store/settings';
import { OnScreenKeyboard } from '../../components/keyboard/OnScreenKeyboard';
import { REVERSE } from '../../components/typing/inputSetup';
import { GameFrame } from '../frame/GameFrame';
import type { GameApi, GameInputHandler } from '../frame/types';
import { HEROES, REAPER, type HeroId } from './art';
import { Lobby, type Minutes } from './Lobby';
import { Scene } from './Scene';
import {
  HEARTS,
  advance,
  createRunner,
  currentKeys,
  currentWord,
  metres,
  typeKey,
  wpm,
  type Difficulty,
  type RunnerState,
  type Settings,
} from './runner';

function toMissed(missed: Readonly<Record<string, number>>) {
  // The result screen lists letters; a missed Space would show as an empty box.
  return Object.entries(missed)
    .filter(([char]) => char !== ' ')
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export function SuperZero() {
  const t = useT();
  const lang = useSettings((s) => s.typingLang);
  const showKeyboard = useSettings((s) => s.showKeyboard);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [minutes, setMinutes] = useState<Minutes>('10');
  const [hero, setHero] = useState<HeroId>('reaper');
  const sheets = HEROES.find((h) => h.id === hero)?.sheets ?? REAPER;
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

  // The run ends once, at time up or when the last heart is gone.
  const endedRef = useRef(false);

  const endRun = useCallback(
    (api: GameApi) => {
      if (endedRef.current) return;
      endedRef.current = true;
      const st = gameRef.current;
      const all = st.rightKeys + st.wrongKeys;
      api.finish({
        score: metres(st),
        scoreText: String(metres(st)),
        scoreLabel: t('game.superZero.metres'),
        details: [
          { label: t('game.superZero.ghosts'), value: String(st.beaten) },
          { label: t('game.superZero.cleared'), value: String(st.cleared) },
          { label: t('game.superZero.hearts'), value: `${String(st.hearts)}/${String(HEARTS)}` },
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

  const onReset = useCallback(() => {
    endedRef.current = false;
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
      if (next.hearts === 0) endRun(api);
    },
    [settings, endRun],
  );

  const onInput: GameInputHandler = (input, api) => {
    if (input.kind !== 'text') return;
    const before = gameRef.current;
    const next = typeKey(before, input.text, input.code ?? null, api.now());
    update(next);
    if (next.wrongKeys > before.wrongKeys) api.sound('miss');
    else if (next.beaten > before.beaten) api.sound('good');
  };

  const hint = nextKeyHint(currentKeys(game), game.typed, REVERSE[lang]);
  const word = currentWord(game);

  return (
    <GameFrame
      id="superZero"
      lang={lang}
      title={t('game.superZero.name')}
      howTo={t('game.superZero.howTo')}
      order="higher"
      formatScore={(n) => t('game.superZero.distance', { n: Math.round(n) })}
      announce={word ? t('game.superZero.typeWord', { word }) : ''}
      onReset={onReset}
      onInput={onInput}
      onTick={onTick}
      timeLimitMs={Number(minutes) * 60000}
      onTimeUp={endRun}
      perLanguage
      options={
        <Lobby
          hero={hero}
          onHero={setHero}
          difficulty={difficulty}
          onDifficulty={setDifficulty}
          minutes={minutes}
          onMinutes={setMinutes}
        />
      }
    >
      {(api) => (
        <div className="flex flex-col gap-2">
          {/* The whole game fits one screen: the dungeon takes the height that is left
              (about 470px go to the title, timer and keyboard). */}
          <div
            className="mx-auto w-full"
            style={{ maxWidth: 'max(480px, calc((100svh - 470px) * 2.4))' }}
          >
            <Scene state={game} t={now} hero={sheets} lang={lang} settings={settings}>
              <dl className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 rounded-btn bg-bg px-3 py-1 text-16 tabular-nums">
                <div className="flex items-center gap-2">
                  <dt className="sr-only">{t('game.superZero.hearts')}</dt>
                  <dd
                    className="flex gap-1"
                    aria-label={t('game.superZero.heartsLeft', { n: game.hearts, all: HEARTS })}
                  >
                    {Array.from({ length: HEARTS }, (_, i) => (
                      <Heart
                        key={i}
                        aria-hidden
                        className={`size-5 ${i < game.hearts ? 'fill-current text-error' : 'text-muted'}`}
                      />
                    ))}
                  </dd>
                </div>
                {[
                  [
                    t('game.superZero.distanceLabel'),
                    t('game.superZero.distance', { n: metres(game) }),
                  ],
                  [t('game.superZero.ghosts'), String(game.beaten)],
                  [t('test.wpm'), String(roundStat(wpm(game, api.elapsedMs)))],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-baseline gap-2">
                    <dt className="text-14 text-muted">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </Scene>
          </div>
          {showKeyboard && (
            <OnScreenKeyboard lang={lang} hint={hint} wrongCode={game.wrongCode} compact />
          )}
        </div>
      )}
    </GameFrame>
  );
}
