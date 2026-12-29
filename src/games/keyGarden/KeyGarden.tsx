import { useCallback, useRef, useState } from 'react';
import { FINGERS, layoutFor } from '../../layouts';
import { useT } from '../../i18n/useT';
import { formatPercent } from '../../lib/scoring';
import type { KeyHint } from '../../lib/keyHints';
import type { MissedKey } from '../../engine';
import { useSettings } from '../../store/settings';
import { capLabels } from '../../components/keyboard/keyCaps';
import { OnScreenKeyboard } from '../../components/keyboard/OnScreenKeyboard';
import { REVERSE } from '../../components/typing/inputSetup';
import { Segmented } from '../../components/ui/Segmented';
import { GameFrame } from '../frame/GameFrame';
import type { GameInputHandler } from '../frame/types';
import { Flower } from './Flower';
import {
  createGarden,
  FLOWERS,
  gardenAccuracy,
  gardenSeconds,
  isGardenDone,
  keysFor,
  pressKey,
  type GardenState,
  type KeyRow,
} from './logic';

function toMissed(missed: Readonly<Record<string, number>>): MissedKey[] {
  return Object.entries(missed)
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export function KeyGarden() {
  const t = useT();
  const lang = useSettings((s) => s.typingLang);
  const layout = layoutFor(lang);
  const [row, setRow] = useState<KeyRow>('home');
  const [garden, setGarden] = useState(() => createGarden(keysFor('home')));
  // The input handler needs the newest state at once (to play a sound and finish).
  const gardenRef = useRef<GardenState>(garden);
  const update = (next: GardenState) => {
    gardenRef.current = next;
    setGarden(next);
  };

  const onReset = useCallback(() => {
    const fresh = createGarden(keysFor(row));
    gardenRef.current = fresh;
    setGarden(fresh);
  }, [row]);

  const formatSeconds = useCallback(
    (s: number) => t('game.keyGarden.seconds', { n: s.toFixed(1) }),
    [t],
  );

  const onInput: GameInputHandler = (input, api) => {
    if (input.kind !== 'text') return;
    const before = gardenRef.current;
    const code = input.code ?? REVERSE[lang].get(input.text)?.code ?? null;
    const next = pressKey(before, input.text, code, layout);
    update(next);
    api.sound(next.grown > before.grown ? 'good' : 'miss');
    if (isGardenDone(next)) {
      const seconds = gardenSeconds(api.elapsedMs);
      api.finish({
        score: seconds,
        scoreText: seconds.toFixed(1),
        scoreLabel: t('game.keyGarden.scoreLabel'),
        details: [
          { label: t('result.accuracy'), value: formatPercent(gardenAccuracy(next)) },
          { label: t('game.keyGarden.flowers'), value: String(FLOWERS) },
        ],
        missed: toMissed(next.missed),
      });
    }
  };

  const target = capLabels(layout[garden.target], lang).main;
  const hint: KeyHint = {
    code: garden.target,
    shift: false,
    shiftCode: null,
    finger: FINGERS[garden.target] ?? null,
    length: 1,
  };

  return (
    <GameFrame
      id="keyGarden"
      lang={lang}
      title={t('game.keyGarden.name')}
      howTo={t('game.keyGarden.howTo')}
      order="lower"
      formatScore={formatSeconds}
      announce={`${t('game.keyGarden.press', { key: target })}. ${t('game.keyGarden.garden', { n: garden.grown })}`}
      onReset={onReset}
      onInput={onInput}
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
      {() => (
        <div className="flex flex-col items-center gap-6 py-2">
          <div
            lang={lang}
            data-testid="garden-target"
            className={`flex size-24 items-center justify-center rounded-key bg-primary text-64 text-on-primary ${lang === 'km' ? 'font-typing-km' : 'font-typing-en'}`}
          >
            {target}
          </div>
          <div className="flex flex-wrap justify-center gap-1">
            {Array.from({ length: FLOWERS }, (_, i) => (
              <Flower key={i} grown={i < garden.grown} />
            ))}
          </div>
          <OnScreenKeyboard lang={lang} hint={hint} wrongCode={garden.wrongCode} />
        </div>
      )}
    </GameFrame>
  );
}
