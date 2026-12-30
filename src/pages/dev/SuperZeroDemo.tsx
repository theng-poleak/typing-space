/* eslint-disable i18next/no-literal-string -- Dev-only demo for the owner to test the
   SuperZero frames. It is left out of production builds (see routes.tsx), so its text is
   not translated. */
import { useRef, useState } from 'react';
import { Sprite } from '../../games/superZero/Sprite';
import attack from '../../games/superZero/art/reaper/attack_sheet.webp';
import combo from '../../games/superZero/art/reaper/combo_skill_sheet.webp';
import jump from '../../games/superZero/art/reaper/jump_sheet.webp';
import run from '../../games/superZero/art/reaper/run_sheet.webp';
import walk from '../../games/superZero/art/reaper/walk_sheet.webp';
import dungeon from '../../games/superZero/art/maps/dungeon.webp';

const SHEETS = { walk, run, jump, attack, combo } as const;
type Move = keyof typeof SHEETS;
const MOVES = Object.keys(SHEETS) as Move[];
const ONCE: ReadonlySet<Move> = new Set(['jump', 'attack', 'combo']);
const WORDS = ['zero', 'run', 'type', 'super', 'jump', 'reaper', 'ghost', 'star'];
/** Each right letter moves the reaper this share of the map's width; it wraps near the end. */
const STEP_PCT = 1.5;
const MAX_PCT = 84;
/** The map is 1493 × 640; the walkway the reaper stands on is about 29% up from the bottom. */
const MAP_RATIO = '1493 / 640';
const FLOOR_PCT = 29;
/** Frames have about 7% empty space under the feet. */
const SPRITE_PCT = 34;
const COMBO_EVERY = 5;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-14 text-muted">
      {label}
      {children}
    </label>
  );
}

/** Each frame set on its own, with speed, size and background controls. */
function Viewer() {
  const [move, setMove] = useState<Move>('run');
  const [fps, setFps] = useState(8);
  const [size, setSize] = useState(240);
  const [light, setLight] = useState(false);
  const [replay, setReplay] = useState(0);
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-28 font-semibold">Frames</h2>
      <div className="flex flex-wrap gap-2">
        {MOVES.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === move}
            onClick={() => {
              setMove(m);
              setReplay((r) => r + 1);
            }}
            className={`min-h-11 rounded-btn border-2 px-4 font-semibold ${
              m === move ? 'border-primary bg-primary text-on-primary' : 'border-control'
            }`}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-6">
        <Field label={`Speed: ${String(fps)} frames per second`}>
          <input
            type="range"
            min={2}
            max={16}
            value={fps}
            onChange={(e) => {
              setFps(Number(e.target.value));
            }}
          />
        </Field>
        <Field label={`Size: ${String(size)} px`}>
          <input
            type="range"
            min={100}
            max={400}
            step={20}
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
            }}
          />
        </Field>
        <label className="flex items-center gap-2 text-16">
          <input
            type="checkbox"
            checked={light}
            onChange={(e) => {
              setLight(e.target.checked);
            }}
          />
          Light background
        </label>
      </div>
      <div
        data-theme={light ? 'light' : 'dark'}
        className="flex min-h-[420px] items-end justify-center rounded-card border border-border bg-bg p-4"
      >
        <Sprite
          sheet={SHEETS[move]}
          frames={4}
          fps={fps}
          size={size}
          loop={!ONCE.has(move)}
          playKey={replay}
          onDone={() => {
            window.setTimeout(() => {
              setReplay((r) => r + 1);
            }, 600);
          }}
          label={`Reaper: ${move}`}
        />
      </div>
      <p className="text-14 text-muted">
        Jump, attack and combo play once, then repeat after a short pause.
      </p>
    </section>
  );
}

/** A tiny typing test: right letters make the reaper run, a whole word attacks. */
function TypingTest() {
  // Typing state lives in a ref so fast typing never checks a letter against an old copy.
  const game = useRef({ word: 0, typed: '', done: 0, misses: 0, attacking: false });
  const [view, setView] = useState({ word: 0, typed: '', done: 0, misses: 0 });
  const redraw = () => {
    const { word: w, typed: t, done: d, misses: m } = game.current;
    setView({ word: w, typed: t, done: d, misses: m });
  };
  const [x, setX] = useState(0);
  const [move, setMove] = useState<Move>('walk');
  const [play, setPlay] = useState(0);
  const idle = useRef<number | undefined>(undefined);
  const { word, typed, done, misses } = view;
  const target = WORDS[word % WORDS.length] ?? '';

  function onChar(ch: string) {
    const g = game.current;
    const want = WORDS[g.word % WORDS.length] ?? '';
    if (ch !== want[g.typed.length]) {
      g.misses += 1;
      redraw();
      return;
    }
    g.typed += ch;
    setX((v) => (v + STEP_PCT > MAX_PCT ? 0 : v + STEP_PCT));
    if (g.typed === want) {
      g.done += 1;
      g.typed = '';
      g.word += 1;
      g.attacking = true;
      setMove(g.done % COMBO_EVERY === 0 ? 'combo' : 'attack');
      setPlay((p) => p + 1);
    } else if (!g.attacking) {
      // Typing never waits for an animation; an attack just finishes before running again.
      setMove('run');
      window.clearTimeout(idle.current);
      idle.current = window.setTimeout(() => {
        setMove((m) => (m === 'run' ? 'walk' : m));
      }, 500);
    }
    redraw();
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-28 font-semibold">Typing test</h2>
      <p className="text-16 text-muted">
        Click the box and type the word. Right letters make the reaper run; a whole word attacks;
        every {COMBO_EVERY}th word is the combo skill.
      </p>
      <p className="font-typing-en text-40" aria-live="polite">
        <span>{typed}</span>
        <span className="text-muted underline decoration-primary decoration-2 underline-offset-8">
          {target.slice(typed.length, typed.length + 1)}
        </span>
        <span className="text-muted">{target.slice(typed.length + 1)}</span>
      </p>
      <input
        aria-label="Type here"
        autoComplete="off"
        spellCheck={false}
        value=""
        onChange={(e) => {
          // Read typed text (works for real keys, phone keyboards and test tools alike).
          for (const ch of e.target.value) onChar(ch);
        }}
        placeholder="Type here"
        className="min-h-11 w-64 rounded-btn border-2 border-control bg-surface px-3 text-16"
      />
      <p className="text-16 tabular-nums">
        Words: {done} · Misses: {misses}
      </p>
      <div
        className="relative w-full overflow-hidden rounded-card border border-border"
        style={{
          aspectRatio: MAP_RATIO,
          backgroundImage: `url(${dungeon})`,
          backgroundSize: '100% 100%',
        }}
      >
        <div
          className="absolute aspect-square"
          style={{
            left: `${String(x)}%`,
            bottom: `calc(${String(FLOOR_PCT)}% - ${String(SPRITE_PCT * 0.07)}%)`,
            height: `${String(SPRITE_PCT)}%`,
          }}
        >
          <Sprite
            sheet={SHEETS[move]}
            frames={4}
            fps={ONCE.has(move) ? 12 : 10}
            size="100%"
            loop={!ONCE.has(move)}
            playKey={play}
            onDone={() => {
              game.current.attacking = false;
              setMove('walk');
            }}
          />
        </div>
      </div>
    </section>
  );
}

export function SuperZeroDemo() {
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="display text-64">SuperZero demo</h1>
        <p className="text-16 text-muted">
          Dev only. The reaper frames exactly as drawn (sheets copied unchanged).
        </p>
      </header>
      <Viewer />
      <TypingTest />
    </div>
  );
}
