import { useEffect, useRef, type RefObject } from 'react';
import type { Lang } from '../../lib/lang';
import { heightOf, lowest, type RainState } from './logic';

interface RainCanvasProps {
  game: RefObject<RainState>;
  /** Exact active play time (keeps moving between the 100 ms ticks). */
  now: () => number;
  lang: Lang;
  /** Draw frozen (countdown, pause). */
  still: boolean;
}

const HEIGHT_PX = 384;

/**
 * The falling letters, drawn with Canvas 2D (many things move at once). Colours come from
 * the design tokens. The canvas is decoration for screen readers: the frame announces the
 * next letter instead.
 */
export function RainCanvas({ game, now, lang, still }: RainCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;
    const font =
      lang === 'km'
        ? "500 44px 'Kantumruy Pro', sans-serif"
        : "500 40px 'JetBrains Mono', monospace";
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      if (canvas.width !== Math.round(w * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(HEIGHT_PX * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const css = getComputedStyle(canvas);
      const color = (name: string) => css.getPropertyValue(name).trim();
      ctx.clearRect(0, 0, w, HEIGHT_PX);

      // The ground.
      const ground = HEIGHT_PX - 24;
      ctx.fillStyle = color('--border');
      ctx.fillRect(0, ground, w, 4);

      const t = now();
      const state = game.current;
      const next = lowest(state, t);
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      for (const d of state.drops) {
        const x = d.x * w;
        const y = 48 + heightOf(d, t) * (ground - 56);
        const isNext = d.id === next?.id;
        ctx.fillStyle = isNext ? color('--primary') : color('--text');
        ctx.fillText(d.char, x, y);
        if (isNext) {
          // Shape as well as colour: the next letter is underlined.
          ctx.fillRect(x - 16, y + 8, 32, 4);
        }
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [game, now, lang, still]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-testid="rain-canvas"
      className="block w-full rounded-card border border-border"
      style={{ height: `${String(HEIGHT_PX)}px` }}
    />
  );
}
