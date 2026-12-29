import { useCallback, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { clusterList } from '../../content';
import type { MissedKey } from '../../engine';
import { useT } from '../../i18n/useT';
import { nextKeyHint } from '../../lib/keyHints';
import { formatPercent } from '../../lib/scoring';
import { OnScreenKeyboard } from '../../components/keyboard/OnScreenKeyboard';
import { REVERSE } from '../../components/typing/inputSetup';
import { Segmented } from '../../components/ui/Segmented';
import { GameFrame } from '../frame/GameFrame';
import type { GameInputHandler } from '../frame/types';
import { gardenSeconds } from '../keyGarden/logic';
import {
  buildAccuracy,
  CLUSTERS,
  createBuild,
  currentTarget,
  isBuildDone,
  pieceLabel,
  placeKey,
  type BuildState,
  type ClusterKind,
} from './logic';

function toMissed(missed: Readonly<Record<string, number>>): MissedKey[] {
  return Object.entries(missed)
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

/** Khmer only: the typing language setting does not apply here. */
export function ClusterBuilder() {
  const t = useT();
  const list = useMemo(() => clusterList(), []);
  const [kind, setKind] = useState<ClusterKind>('stacks');
  const [build, setBuild] = useState(() => createBuild(list, 'stacks'));
  const buildRef = useRef<BuildState>(build);
  const update = (next: BuildState) => {
    buildRef.current = next;
    setBuild(next);
  };

  const onReset = useCallback(() => {
    const fresh = createBuild(list, kind);
    buildRef.current = fresh;
    setBuild(fresh);
  }, [list, kind]);

  const formatSeconds = useCallback(
    (s: number) => t('game.keyGarden.seconds', { n: s.toFixed(1) }),
    [t],
  );

  const onInput: GameInputHandler = (input, api) => {
    if (input.kind !== 'text') return;
    const before = buildRef.current;
    const next = placeKey(before, input.text, input.code ?? null);
    if (next === before) return;
    update(next);
    if (next.index > before.index) api.sound('good');
    else if (next.correct > before.correct) api.sound('key');
    else api.sound('miss');
    if (isBuildDone(next)) {
      const seconds = gardenSeconds(api.elapsedMs);
      api.finish({
        score: seconds,
        scoreText: seconds.toFixed(1),
        scoreLabel: t('game.clusterBuilder.scoreLabel'),
        details: [
          { label: t('result.accuracy'), value: formatPercent(buildAccuracy(next)) },
          { label: t('game.clusterBuilder.built'), value: String(CLUSTERS) },
        ],
        missed: toMissed(next.missed),
      });
    }
  };

  const target = currentTarget(build);
  const source = build.sources[build.index];
  const hint = nextKeyHint(target, build.placed, REVERSE.km);

  return (
    <GameFrame
      id="clusterBuilder"
      lang="km"
      title={t('game.clusterBuilder.name')}
      howTo={t('game.clusterBuilder.howTo')}
      order="lower"
      formatScore={formatSeconds}
      announce={t('game.clusterBuilder.announce', {
        cluster: target.join(''),
        n: build.index,
      })}
      onReset={onReset}
      onInput={onInput}
      options={
        <Segmented
          label={t('game.clusterBuilder.kind')}
          value={kind}
          options={[
            { value: 'stacks', label: t('game.clusterBuilder.stacks') },
            { value: 'syllables', label: t('game.clusterBuilder.syllables') },
          ]}
          onChange={setKind}
        />
      }
    >
      {() => (
        <div className="flex flex-col items-center gap-6 py-2">
          <p className="text-16 text-muted tabular-nums">
            {t('game.clusterBuilder.progress', { n: Math.min(build.index + 1, CLUSTERS) })}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8">
            <div className="flex flex-col items-center gap-2">
              <span
                lang="km"
                data-testid="cluster-target"
                className="font-typing-km text-64 leading-[1.7]"
              >
                {target.join('')}
              </span>
              {source && (
                <span className="text-16 text-muted">
                  {t('game.clusterBuilder.inWord', { word: source.word })}
                </span>
              )}
            </div>
            <div
              aria-hidden
              className="flex min-h-32 min-w-32 items-center justify-center rounded-card border-2 border-dashed border-border px-4"
            >
              {build.placed > 0 && (
                <span
                  key={build.placed}
                  lang="km"
                  data-testid="cluster-built"
                  className="grow-in font-typing-km text-64 leading-[1.7] text-primary"
                >
                  {target.slice(0, build.placed).join('')}
                </span>
              )}
            </div>
          </div>
          <ol className="flex flex-wrap justify-center gap-2" aria-hidden>
            {target.map((char, i) => {
              const done = i < build.placed;
              const next = i === build.placed;
              return (
                <li
                  key={`${String(build.index)}-${String(i)}`}
                  data-piece={done ? 'placed' : next ? 'next' : 'waiting'}
                  className={`flex min-h-16 min-w-16 items-center justify-center gap-1 rounded-key border-2 px-3 font-typing-km text-28 leading-[1.7] ${
                    done
                      ? 'border-primary bg-primary text-on-primary'
                      : next
                        ? 'border-primary'
                        : 'border-border text-muted'
                  }`}
                >
                  <span lang="km">{pieceLabel(char)}</span>
                  {done && <Check className="size-4" />}
                </li>
              );
            })}
          </ol>
          <OnScreenKeyboard lang="km" hint={hint} wrongCode={build.wrongCode} />
        </div>
      )}
    </GameFrame>
  );
}
