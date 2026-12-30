import { useCallback, useMemo, useRef, useState, type RefObject } from 'react';
import { Heart } from 'lucide-react';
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
import type { KeyRow } from '../keyGarden/logic';
import { rainChars } from './chars';
import {
  advance,
  createRain,
  isOver,
  LIVES,
  lowest,
  rainAccuracy,
  typeKey,
  type RainState,
} from './logic';
import { RainCanvas } from './RainCanvas';

function toMissed(missed: Readonly<Record<string, number>>): MissedKey[] {
  return Object.entries(missed)
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export function LetterRain() {
  const t = useT();
  const lang = useSettings((s) => s.typingLang);
  const [row, setRow] = useState<KeyRow>('home');
  const chars = useMemo(() => rainChars(lang, row), [lang, row]);
  const [game, setGame] = useState(createRain);
  // The canvas and the handlers read the newest state at once.
  const gameRef = useRef<RainState>(game);
  const update = (next: RainState) => {
    gameRef.current = next;
    setGame(next);
  };

  const onReset = useCallback(() => {
    const fresh = createRain();
    gameRef.current = fresh;
    setGame(fresh);
  }, []);

  const formatLetters = useCallback(
    (n: number) => t('game.letterRain.letters', { n: Math.round(n) }),
    [t],
  );

  const end = useCallback(
    (state: RainState, api: GameApi) => {
      api.finish({
        score: state.caught,
        scoreText: String(state.caught),
        scoreLabel: t('game.letterRain.scoreLabel'),
        details: [
          { label: t('result.accuracy'), value: formatPercent(rainAccuracy(state)) },
          {
            label: t('result.timeLabel'),
            value: t('result.seconds', { n: Math.round(api.elapsedMs / 1000) }),
          },
        ],
        missed: toMissed(state.missed),
      });
    },
    [t],
  );

  const onTick = useCallback(
    (api: GameApi) => {
      const before = gameRef.current;
      const next = advance(before, api.now(), chars, Math.random);
      if (next === before) return;
      update(next);
      if (next.lives < before.lives) api.sound('miss');
      if (isOver(next)) end(next, api);
    },
    [chars, end],
  );

  const onInput: GameInputHandler = (input, api) => {
    if (input.kind !== 'text') return;
    const before = gameRef.current;
    const next = typeKey(before, input.text, input.code ?? null, api.elapsedMs);
    update(next);
    api.sound(next.caught > before.caught ? 'good' : 'miss');
  };

  return (
    <GameFrame
      id="letterRain"
      lang={lang}
      title={t('game.letterRain.name')}
      howTo={t('game.letterRain.howTo')}
      order="higher"
      formatScore={formatLetters}
      announce={announceFor(game, t)}
      onReset={onReset}
      onInput={onInput}
      onTick={onTick}
      options={
        <Segmented
          label={t('game.keyGarden.keys')}
          value={row}
          options={[
            { value: 'home', label: t('game.keyGarden.rowHome') },
            { value: 'top', label: t('game.keyGarden.rowTop') },
            { value: 'bottom', label: t('game.keyGarden.rowBottom') },
            { value: 'all', label: t('game.keyGarden.rowAll') },
          ]}
          onChange={setRow}
        />
      }
    >
      {(api) => <Sky gameRef={gameRef} game={game} api={api} lang={lang} />}
    </GameFrame>
  );
}

function announceFor(game: RainState, t: ReturnType<typeof useT>): string {
  // Newest drops are added last; the oldest one still falling is lowest.
  const next = game.drops[0];
  const lives = t('game.letterRain.lives', { n: game.lives });
  return next ? `${t('game.keyGarden.press', { key: next.char })}. ${lives}` : lives;
}

interface SkyProps {
  gameRef: RefObject<RainState>;
  game: RainState;
  api: GameApi;
  lang: Lang;
}

function Sky({ gameRef, game, api, lang }: SkyProps) {
  const t = useT();
  const showKeyboard = useSettings((s) => s.showKeyboard);
  const next = lowest(game, api.elapsedMs);
  const hint = next ? nextKeyHint([next.char], 0, REVERSE[lang]) : null;
  // Before the first tick the clock stands still (countdown, pause): draw one still frame.
  const still = api.elapsedMs === 0;
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between gap-4 text-20 tabular-nums">
        <span className="font-semibold" data-testid="rain-score">
          {t('game.letterRain.letters', { n: game.caught })}
        </span>
        <span
          className="flex items-center gap-1"
          aria-label={t('game.letterRain.lives', { n: game.lives })}
        >
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart
              key={i}
              aria-hidden
              className={`size-6 ${i < game.lives ? 'fill-error text-error' : 'text-muted'}`}
            />
          ))}
        </span>
      </div>
      <RainCanvas game={gameRef} now={api.now} lang={lang} still={still} />
      {showKeyboard && <OnScreenKeyboard lang={lang} hint={hint} wrongCode={game.wrongCode} />}
    </div>
  );
}
