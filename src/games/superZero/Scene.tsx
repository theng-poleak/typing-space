import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { DECOR, ENEMY, FLOOR, PIT_SPIKES, TRAPS, WALLS, WALL_SIZE, type HeroSheets } from './art';
import { Sprite } from './Sprite';
import {
  HERO_SCREEN_X,
  LEDGE_H,
  VIEW_W,
  codePoints,
  heroY,
  poseAt,
  speedAt,
  type RunnerState,
} from './runner';

/** The stage is drawn at 960 × 400 and scaled evenly to the box's width. */
const VIEW_H = 400;
const FLOOR_TOP = 283;
const FLOOR_SCALE = 0.45;
/** Feet stand this far below the top edge of the floor tiles (on the slab, not its rim). */
const FEET_Y = FLOOR_TOP + 24;
const WALL_SCALE = 0.95;
const WALL_PARALLAX = 0.6;
const HERO_SIZE = 150;
/** Frames have about 7% empty space under the feet. */
const HERO_PAD = 0.07;
const GHOST_H = 130;
const BEATEN_FADE_MS = 500;
const COMBO_EVERY = 5;
const GHOST_KEY = 'ghost';

function useStageScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / VIEW_W);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, []);
  return { ref, scale };
}

const img = (src: string, w: number, h: number, x: number, y: number, key: string) => (
  <img
    key={key}
    src={src}
    alt=""
    draggable={false}
    width={w}
    height={h}
    className="absolute max-w-none select-none"
    style={{ left: x, top: y, width: w, height: h }}
  />
);

/** Back wall: wall pieces in a fixed order, moving slower than the floor (depth). */
function BackWall({ camX }: { camX: number }) {
  const w = WALL_SIZE.w * WALL_SCALE;
  const h = WALL_SIZE.h * WALL_SCALE;
  const shift = camX * WALL_PARALLAX;
  const first = Math.floor(shift / w);
  const pieces = [];
  for (let k = first; k <= first + Math.ceil(VIEW_W / w) + 1; k += 1) {
    const i = ((k % WALLS.length) + WALLS.length) % WALLS.length;
    const x = k * w - shift;
    pieces.push(img(WALLS[i] ?? WALLS[0], w, h, x, FLOOR_TOP - h + 6, `w${String(k)}`));
    if (i === 0 || i === 3) {
      const d = DECOR.torch;
      pieces.push(img(d.src, d.w * 0.6, d.h * 0.6, x + w / 2 - 20, 120, `t${String(k)}`));
    }
    if (k % 3 === 0) {
      const d =
        [DECOR.chandelier, DECOR.cage, DECOR.lantern][(((k / 3) % 3) + 3) % 3] ?? DECOR.cage;
      pieces.push(img(d.src, d.w * 0.6, d.h * 0.6, x + w - 40, 0, `h${String(k)}`));
    }
  }
  return <>{pieces}</>;
}

/** A stretch of road from a to b with its top at `top`: middle pieces lined up with the
 * world (so they do not slide), and an end piece at each edge that is in view. */
function RoadRun({ a, b, top, camX }: { a: number; b: number; top: number; camX: number }) {
  const s = FLOOR_SCALE;
  const h = FLOOR.mid.h * s;
  const view0 = camX - 200;
  const view1 = camX + VIEW_W + 200;
  if (b < view0 || a > view1) return null;
  const from = Math.max(a, view0);
  const to = Math.min(b, view1);
  const midW = FLOOR.mid.w * s;
  // Pieces overlap: each covers the dark wedge on the right edge of the one before.
  const step = FLOOR.mid.step * s;
  const k0 = Math.floor(from / step);
  const lw = FLOOR.left.w * s;
  const rw = FLOOR.right.w * s;
  return (
    <>
      <div
        className="absolute overflow-hidden"
        style={{ left: from - camX, top, width: to - from, height: h }}
      >
        {Array.from({ length: Math.ceil((to - from) / step) + 2 }, (_, i) =>
          img(FLOOR.mid.src, midW, h, (k0 + i) * step - from, 0, `m${String(k0 + i)}`),
        )}
      </div>
      {a > view0 ? img(FLOOR.left.src, lw, h, a - camX, top, `l${String(a)}`) : null}
      {b < view1 ? img(FLOOR.right.src, rw, h, b - camX - rw, top, `r${String(b)}`) : null}
    </>
  );
}

/** The floor: road between the pits, then the raised roads on top. */
function Floor({ state, camX }: { state: RunnerState; camX: number }) {
  const pits = state.gaps.filter((g) => g.kind === 'pit').sort((p, q) => p.x0 - q.x0);
  const segments: { a: number; b: number }[] = [];
  let a = -1e6;
  for (const g of pits) {
    segments.push({ a, b: g.x0 });
    a = g.x1;
  }
  segments.push({ a, b: 1e9 });
  return (
    <>
      {segments.map((seg) => (
        <RoadRun key={`s${String(seg.a)}`} a={seg.a} b={seg.b} top={FLOOR_TOP} camX={camX} />
      ))}
      {state.ledges.map((l) => (
        <RoadRun key={`L${String(l.x0)}`} a={l.x0} b={l.x1} top={FLOOR_TOP - LEDGE_H} camX={camX} />
      ))}
    </>
  );
}

/** Inside a pit: the dungeon wall going down, and spikes at the bottom. */
function Pits({ state, camX }: { state: RunnerState; camX: number }) {
  const ww = WALL_SIZE.w * 0.6;
  const wh = WALL_SIZE.h * 0.6;
  const sw = PIT_SPIKES.w * 0.7;
  const sh = PIT_SPIKES.h * 0.7;
  return (
    <>
      {state.gaps.map((g) => {
        if (g.kind !== 'pit' || g.x1 < camX || g.x0 > camX + VIEW_W) return null;
        const w = g.x1 - g.x0;
        const h = VIEW_H - FLOOR_TOP;
        return (
          <div
            key={`p${String(g.x0)}`}
            className="absolute overflow-hidden"
            style={{ left: g.x0 - camX, top: FLOOR_TOP + 8, width: w, height: h }}
          >
            {Array.from({ length: Math.ceil(w / ww) + 1 }, (_, i) =>
              img(WALLS[0], ww, wh, i * ww - 20, -30, `pw${String(i)}`),
            )}
            {Array.from({ length: Math.ceil(w / (sw * 0.8)) + 1 }, (_, i) =>
              img(PIT_SPIKES.src, sw, sh, i * sw * 0.8 - 10, h - sh, `ps${String(i)}`),
            )}
          </div>
        );
      })}
    </>
  );
}

/** Traps standing on the road, each centred on its stretch. */
function Traps({ state, camX }: { state: RunnerState; camX: number }) {
  return (
    <>
      {state.gaps.map((g) => {
        if (g.kind === 'pit' || g.x1 < camX - 100 || g.x0 > camX + VIEW_W + 100) return null;
        const art = TRAPS[g.kind];
        const k = 0.85;
        const w = art.w * k;
        const h = art.h * k;
        const x = (g.x0 + g.x1) / 2 - w / 2 - camX;
        return img(art.src, w, h, x, FEET_Y + 14 - h, `t${String(g.x0)}`);
      })}
    </>
  );
}

type Lang = 'en' | 'km';
const typingFont = (lang: Lang) =>
  lang === 'km' ? 'font-typing-km leading-[1.7]' : 'font-typing-en leading-tight';

/** The letters to type, just in front of the hero at head height, where the eyes already
 * are: the next one big in a box, the ones after it smaller. Hidden while a ghost's word is
 * being typed (that word is over the ghost). */
function LetterTrail({ state, lang }: { state: RunnerState; lang: Lang }) {
  if (state.engaged !== null) return null;
  const [now, ...later] = state.road;
  return (
    <div
      className={`absolute flex items-center gap-4 ${typingFont(lang)}`}
      style={{ left: HERO_SCREEN_X + 90, top: 62 }}
      lang={lang}
    >
      <span className="flex h-24 min-w-24 items-center justify-center rounded-btn border-4 border-primary bg-bg px-3 text-64 text-text">
        {now}
      </span>
      {later.slice(0, 3).map((c, i) => (
        <span key={i} className="rounded-key bg-bg px-2 text-40 text-muted">
          {c}
        </span>
      ))}
    </div>
  );
}

function Ghosts({
  state,
  camX,
  t,
  lang,
}: {
  state: RunnerState;
  camX: number;
  t: number;
  lang: Lang;
}) {
  const w = GHOST_H * (325 / 320);
  return (
    <>
      {state.enemies.map((e) => {
        const x = e.x - camX;
        if (x < -w || x > VIEW_W + w) return null;
        const fading = e.beatenAt === null ? 1 : 1 - (t - e.beatenAt) / BEATEN_FADE_MS;
        if (fading <= 0) return null;
        const engaged = state.engaged === e.id;
        const letters = codePoints(e.word);
        return (
          <div
            key={e.id}
            className="absolute flex flex-col items-center"
            style={{ left: x - w / 2, top: FEET_Y - GHOST_H - 80, width: w, opacity: fading }}
          >
            <p
              lang={lang}
              className={`mb-1 rounded-btn bg-bg px-3 text-40 whitespace-nowrap ${typingFont(lang)} ${
                engaged ? 'border-4 border-primary' : 'border-2 border-border'
              }`}
            >
              {letters.map((c, i) => (
                <span
                  key={i}
                  className={
                    !engaged
                      ? 'text-muted'
                      : i < state.typed
                        ? 'text-text'
                        : i === state.typed
                          ? 'text-text underline decoration-primary decoration-4 underline-offset-8'
                          : 'text-muted'
                  }
                >
                  {c}
                </span>
              ))}
            </p>
            {img(ENEMY.ghost, w, GHOST_H, 0, 72, GHOST_KEY)}
          </div>
        );
      })}
    </>
  );
}

function Hero({ state, t, sheets }: { state: RunnerState; t: number; sheets: HeroSheets }) {
  const pose = poseAt(state, t);
  const speed = speedAt(state, t);
  const jump = state.jump;
  const combo = state.beaten > 0 && state.beaten % COMBO_EVERY === 0;
  const sheet =
    pose === 'jump'
      ? sheets.jump
      : pose === 'attack'
        ? combo
          ? sheets.combo
          : sheets.attack
        : pose === 'run'
          ? sheets.run
          : sheets.walk;
  // Faster typing: faster steps. A jump plays its 4 frames over the jump's time.
  const fps =
    pose === 'stand'
      ? 0
      : pose === 'jump' && jump
        ? 4000 / jump.ms
        : pose === 'attack'
          ? 11
          : Math.max(5, Math.min(14, speed / 18));
  const playKey = pose === 'jump' ? jump?.start : pose === 'attack' ? (state.attackAt ?? 0) : pose;
  const y = FEET_Y - HERO_SIZE * (1 - HERO_PAD) - heroY(state, t);
  return (
    <div className="absolute" style={{ left: HERO_SCREEN_X - HERO_SIZE / 2, top: y }}>
      <Sprite
        sheet={sheet}
        frames={4}
        fps={fps}
        size={HERO_SIZE}
        loop={pose !== 'jump' && pose !== 'attack'}
        playKey={playKey ?? 0}
      />
    </div>
  );
}

/** The dungeon, the floor with its gaps, the ghosts and the hero, for play time t. */
export function Scene({
  state,
  t,
  hero,
  lang,
  children,
}: {
  state: RunnerState;
  t: number;
  hero: HeroSheets;
  lang: Lang;
  /** Shown over the top of the stage (the scores), at normal size. */
  children?: ReactNode;
}) {
  const { ref, scale } = useStageScale();
  // Load every pose before it is needed, so the hero never blinks out when the pose changes.
  useEffect(() => {
    for (const src of [hero.walk, hero.run, hero.jump, hero.attack, hero.combo]) {
      const pic = new Image();
      pic.src = src;
    }
  }, [hero]);
  const camX = state.heroX - HERO_SCREEN_X;
  return (
    <div
      ref={ref}
      data-testid="superzero-stage"
      className="relative w-full overflow-hidden rounded-card border border-border bg-bg"
      style={{ aspectRatio: `${String(VIEW_W)} / ${String(VIEW_H)}` }}
    >
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 origin-top-left"
        style={{ width: VIEW_W, height: VIEW_H, transform: `scale(${String(scale)})` }}
      >
        <BackWall camX={camX} />
        <Pits state={state} camX={camX} />
        <Floor state={state} camX={camX} />
        <Traps state={state} camX={camX} />
        <Ghosts state={state} camX={camX} t={t} lang={lang} />
        <Hero state={state} t={t} sheets={hero} />
        <LetterTrail state={state} lang={lang} />
      </div>
      {children ? (
        <div className="absolute inset-x-0 top-2 flex justify-center px-2">{children}</div>
      ) : null}
    </div>
  );
}
