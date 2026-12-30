import { useEffect, useRef, useState } from 'react';

interface SpriteProps {
  /** URL of a horizontal sprite sheet: all frames in one row, same size. */
  sheet: string;
  frames: number;
  fps: number;
  /** Shown size: px, or a CSS length such as '100%' to fill a square box (frames are square). */
  size: number | string;
  /** false = play once and stop on the last frame, then call onDone. */
  loop?: boolean;
  onDone?: () => void;
  /** Changing this restarts the animation (e.g. a new attack). */
  playKey?: number | string;
  label?: string;
}

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Plays the owner's frames exactly as drawn: one frame at a time from the sheet, never
 * redrawn, recoloured or stretched (square box, width and height the same).
 * With reduced motion it shows the first frame only.
 */
export function Sprite({
  sheet,
  frames,
  fps,
  size,
  loop = true,
  onDone,
  playKey,
  label,
}: SpriteProps) {
  // The frame belongs to one run (sheet + playKey): a new run starts at frame 0.
  const run = `${sheet}|${String(playKey ?? '')}`;
  const [shown, setShown] = useState({ run, frame: 0 });
  const frame = shown.run === run ? shown.frame : 0;

  // The speed may change on every render (a hero getting faster): read it from a ref, so a
  // new speed never restarts the run (that kept the run stuck on its first frame).
  const fpsRef = useRef(fps);
  useEffect(() => {
    fpsRef.current = fps;
  }, [fps]);
  const moving = fps > 0;

  useEffect(() => {
    // fps 0 = stand still on the first frame.
    if (!moving) return;
    if (reducedMotion()) {
      if (!loop) onDone?.();
      return;
    }
    let i = 0;
    let id = 0;
    const step = () => {
      i += 1;
      if (i >= frames) {
        if (!loop) {
          onDone?.();
          return;
        }
        i = 0;
      }
      setShown({ run, frame: i });
      id = window.setTimeout(step, 1000 / Math.max(1, fpsRef.current));
    };
    id = window.setTimeout(step, 1000 / Math.max(1, fpsRef.current));
    return () => {
      window.clearTimeout(id);
    };
    // onDone is read when the run ends; restarting on its identity would loop forever.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, frames, moving, loop]);

  return (
    <div
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-frame={frame}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${sheet})`,
        backgroundSize: `${String(frames * 100)}% 100%`,
        backgroundPosition: `${String(frames > 1 ? (frame * 100) / (frames - 1) : 0)}% 0`,
        backgroundRepeat: 'no-repeat',
      }}
    />
  );
}
