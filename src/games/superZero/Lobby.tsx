import { Crown, Lock } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { Segmented } from '../../components/ui/Segmented';
import { HEROES, type HeroId } from './art';
import type { Difficulty } from './runner';

export type Minutes = '5' | '10' | '15';

/** Levels 1 to 20; every fifth is a boss fight. */
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
const BOSS_EVERY = 5;

interface LobbyProps {
  hero: HeroId;
  onHero: (hero: HeroId) => void;
  difficulty: Difficulty;
  onDifficulty: (d: Difficulty) => void;
  minutes: Minutes;
  onMinutes: (m: Minutes) => void;
}

/** Before a run: pick a hero, see the levels (locked for now), set the endless run. */
export function Lobby({ hero, onHero, difficulty, onDifficulty, minutes, onMinutes }: LobbyProps) {
  const t = useT();
  return (
    // The owner's art stays in place: pictures cannot be dragged out of the page.
    <div
      className="flex flex-col gap-5"
      onDragStart={(e) => {
        e.preventDefault();
      }}
    >
      <section aria-labelledby="sz-heroes" className="flex flex-col gap-2">
        <h3 id="sz-heroes" className="text-16 font-semibold">
          {t('game.superZero.pickHero')}
        </h3>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {HEROES.map((h) => {
            const ready = h.sheets !== null;
            const chosen = h.id === hero;
            const name = t(`game.superZero.hero.${h.id}`);
            return (
              <button
                key={h.id}
                type="button"
                disabled={!ready}
                aria-pressed={chosen}
                onClick={() => {
                  onHero(h.id);
                }}
                className={`flex min-h-11 flex-col items-center gap-1 rounded-btn border-2 p-2 text-14 ${
                  chosen ? 'border-primary' : 'border-border'
                } ${ready ? '' : 'cursor-not-allowed text-muted'}`}
              >
                <span className="relative block w-full">
                  <img
                    src={h.portrait}
                    alt=""
                    draggable={false}
                    width={192}
                    height={192}
                    className={`aspect-square w-full rounded-key ${ready ? '' : 'opacity-40'}`}
                  />
                  {!ready ? (
                    <Lock aria-hidden className="absolute inset-0 m-auto size-6 text-text" />
                  ) : null}
                </span>
                <span className="font-semibold">{name}</span>
                {!ready ? <span className="text-14">{t('game.superZero.soon')}</span> : null}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="sz-levels" className="flex flex-col gap-2">
        <h3 id="sz-levels" className="text-16 font-semibold">
          {t('game.superZero.levels')}
        </h3>
        <ol className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {LEVELS.map((n) => {
            const boss = n % BOSS_EVERY === 0;
            return (
              <li
                key={n}
                aria-label={t(boss ? 'game.superZero.bossLevel' : 'game.superZero.levelN', { n })}
                className={`flex h-11 items-center justify-center gap-1 rounded-key border-2 text-14 text-muted ${
                  boss ? 'border-reward' : 'border-border'
                }`}
              >
                {boss ? <Crown aria-hidden className="size-4" /> : null}
                <span aria-hidden="true">{n}</span>
                <Lock aria-hidden className="size-3" />
              </li>
            );
          })}
        </ol>
        <p className="text-14 text-muted">{t('game.superZero.levelsSoon')}</p>
      </section>

      <section aria-labelledby="sz-endless" className="flex flex-col gap-2">
        <h3 id="sz-endless" className="text-16 font-semibold">
          {t('game.superZero.endless')}
        </h3>
        <div className="flex flex-wrap gap-4">
          <Segmented
            label={t('game.superZero.level')}
            value={difficulty}
            options={[
              { value: 'easy', label: t('game.superZero.easy') },
              { value: 'normal', label: t('game.superZero.normal') },
              { value: 'hard', label: t('game.superZero.hard') },
            ]}
            onChange={onDifficulty}
          />
          <Segmented
            label={t('game.superZero.length')}
            value={minutes}
            options={(['5', '10', '15'] as const).map((m) => ({
              value: m,
              label: t('game.superZero.minutes', { n: Number(m) }),
            }))}
            onChange={onMinutes}
          />
        </div>
        <p className="text-14 text-muted">{t('game.superZero.paceNote')}</p>
      </section>
    </div>
  );
}
