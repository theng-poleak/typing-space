import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { DECOR, ENEMY, FLOOR, HERO, WALLS, WALL_SIZE } from './art';
import { Sprite } from './Sprite';
import {
  HERO_SCREEN_X,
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
const JUMP_HEIGHT = 110;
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

/** The floor between gaps: an end piece at each edge and middle pieces between. */
function Floor({ state, camX }: { state: RunnerState; camX: number }) {
  const s = FLOOR_SCALE;
  const h = FLOOR.mid.h * s;
  const view0 = camX - 200;
  const view1 = camX + VIEW_W + 200;
  // Floor segments are the spaces between gaps.
  const segments: { a: number; b: number }[] = [];
  let a = -1e6;
  for (const g of [...state.gaps].sort((p, q) => p.x0 - q.x0)) {
    segments.push({ a, b: g.x0 });
    a = g.x1;
  }
  segments.push({ a, b: 1e9 });
  const out = [];
  for (const seg of segments) {
    if (seg.b < view0 || seg.a > view1) continue;
    const from = Math.max(seg.a, view0);
    const to = Math.min(seg.b, view1);
    const midW = FLOOR.mid.w * s;
    // Pieces overlap: each covers the dark wedge on the right edge of the one before.
    const step = FLOOR.mid.step * s;
    // Middle pieces line up with the world, so they do not slide when the view moves.
    const k0 = Math.floor(from / step);
    out.push(
      <div
        key={`s${String(seg.a)}`}
        className="absolute overflow-hidden"
        style={{ left: from - camX, top: FLOOR_TOP, width: to - from, height: h }}
      >
        {Array.from({ length: Math.ceil((to - from) / step) + 2 }, (_, i) =>
          img(FLOOR.mid.src, midW, h, (k0 + i) * step - from, 0, `m${String(k0 + i)}`),
        )}
      </div>,
    );
    // End pieces sit just inside the floor's edges, over the middle pieces.
    if (seg.a > view0) {
      const w = FLOOR.left.w * s;
      out.push(img(FLOOR.left.src, w, h, seg.a - camX, FLOOR_TOP, `l${String(seg.a)}`));
    }
    if (seg.b < view1) {
      const w = FLOOR.right.w * s;
      out.push(img(FLOOR.right.src, w, h, seg.b - camX - w, FLOOR_TOP, `r${String(seg.b)}`));
    }
  }
  return <>{out}</>;
}

function Ghosts({ state, camX, t }: { state: RunnerState; camX: number; t: number }) {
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
            style={{ left: x - w / 2, top: FEET_Y - GHOST_H - 44, width: w, opacity: fading }}
          >
            <p
              className={`mb-1 rounded-btn border-2 bg-bg px-2 font-typing-en text-20 leading-tight whitespace-nowrap ${
                engaged ? 'border-primary' : 'border-border'
              }`}
            >
              {letters.map((c, i) => (
                <span key={i} className={engaged && i < state.typed ? 'text-text' : 'text-muted'}>
                  {c}
                </span>
              ))}
            </p>
            {img(ENEMY.ghost, w, GHOST_H, 0, 36, GHOST_KEY)}
          </div>
        );
      })}
    </>
  );
}

function Hero({ state, t }: { state: RunnerState; t: number }) {
  const pose = poseAt(state, t);
  const speed = speedAt(state, t);
  const jump = state.jump;
  const combo = state.beaten > 0 && state.beaten % COMBO_EVERY === 0;
  const sheet =
    pose === 'jump'
      ? HERO.jump
      : pose === 'attack'
        ? combo
          ? HERO.combo
          : HERO.attack
        : pose === 'run'
          ? HERO.run
          : HERO.walk;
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
  const y = FEET_Y - HERO_SIZE * (1 - HERO_PAD) - heroY(state, t) * JUMP_HEIGHT;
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
  children,
}: {
  state: RunnerState;
  t: number;
  /** Shown over the top of the stage (the scores), at normal size. */
  children?: ReactNode;
}) {
  const { ref, scale } = useStageScale();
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
        <Floor state={state} camX={camX} />
        <Ghosts state={state} camX={camX} t={t} />
        <Hero state={state} t={t} />
      </div>
      {children ? (
        <div className="absolute inset-x-0 top-2 flex justify-center px-2">{children}</div>
      ) : null}
    </div>
  );
}
