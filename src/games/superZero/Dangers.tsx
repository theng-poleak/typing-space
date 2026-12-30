import { ENEMY, TRAPS } from './art';
import { Sprite } from './Sprite';
import { VIEW_W, codePoints, isEnemy, type Danger, type RunnerState } from './runner';

export type Lang = 'en' | 'km';

/** Stage numbers shared with the scene. */
export const FEET_Y = 307;
const CLEAR_FADE_MS = 500;
const STRIKE_MS = 700;
/** Frames are 300 × 300; the art fills these rows (top, bottom). */
const GHOST = { size: 190, top: 49 / 300, bottom: 259 / 300 };
const MONSTER = { size: 220, top: 27 / 300, bottom: 275 / 300 };
const FIREBALL_Y = FEET_Y - 80;

const typingFont = (lang: Lang) =>
  lang === 'km' ? 'font-typing-km leading-[1.7]' : 'font-typing-en leading-tight';

/** The word on a danger. The one being typed is big in a primary box, typed letters in
 * full colour and the next letter underlined; others are smaller and muted. A red
 * monster's second word waits, smaller, after the first. */
function WordTag({
  d,
  active,
  typed,
  lang,
  x,
  bottom,
}: {
  d: Danger;
  active: boolean;
  typed: number;
  lang: Lang;
  x: number;
  bottom: number;
}) {
  const word = d.words[d.done] ?? '';
  const later = d.words.slice(d.done + 1);
  return (
    <div
      lang={lang}
      className={`absolute flex -translate-x-1/2 -translate-y-full items-baseline gap-3 whitespace-nowrap ${typingFont(lang)}`}
      style={{ left: x, top: bottom }}
    >
      <p
        className={`rounded-btn bg-bg px-3 ${
          active ? 'border-4 border-primary text-64' : 'border-2 border-border text-40'
        }`}
      >
        {codePoints(word).map((c, i) => (
          <span
            key={i}
            className={
              !active || i > typed
                ? 'text-muted'
                : i < typed
                  ? 'text-text'
                  : 'text-text underline decoration-primary decoration-4 underline-offset-8'
            }
          >
            {c}
          </span>
        ))}
      </p>
      {later.length > 0 ? (
        <p className="rounded-btn bg-bg px-2 text-40 text-muted">{later.join(' ')}</p>
      ) : null}
    </div>
  );
}

/** How faded a danger is: whole while live, fading out after it was cleared or struck. */
function opacityOf(d: Danger, t: number): number {
  if (d.status === 'live' || d.at === null) return 1;
  const after = d.status === 'cleared' ? CLEAR_FADE_MS : STRIKE_MS + CLEAR_FADE_MS;
  const start = d.status === 'cleared' ? 0 : STRIKE_MS;
  return Math.max(0, Math.min(1, 1 - (t - d.at - start) / (after - start)));
}

/** An enemy, turned to face the hero: floating (ghost) or standing (red monster), throwing
 * its fireball when it comes into view, striking up close if its word was too late. */
function Enemy({ d, t, x }: { d: Danger; t: number; x: number }) {
  const ghost = d.kind === 'ghost';
  const art = ghost ? ENEMY.ghost : ENEMY.monster;
  const box = ghost ? GHOST : MONSTER;
  const striking = d.status === 'passed' && d.at !== null && t - d.at < STRIKE_MS;
  const throwing = d.thrownAt !== null && t - d.thrownAt < STRIKE_MS;
  const sheet = striking ? art.near : throwing ? art.long : art.idle;
  const once = striking || throwing;
  const top = (ghost ? FEET_Y - 14 : FEET_Y + 6) - box.size * box.bottom;
  return (
    <div className="absolute -scale-x-100" style={{ left: x - box.size / 2, top }}>
      <Sprite
        sheet={sheet}
        frames={4}
        fps={once ? 6 : ghost ? 6 : 0}
        size={box.size}
        loop={!once}
        playKey={striking ? (d.at ?? 0) : throwing ? (d.thrownAt ?? 0) : 0}
      />
    </div>
  );
}

/** Everything on the road with a word: traps (pits are drawn by the floor), enemies and
 * fireballs, each with its word over it. */
export function Dangers({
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
  // An enemy's word waits while its fireball is still flying: one word at a time.
  const waiting = new Set(
    state.dangers
      .filter((d) => d.kind === 'fireball' && d.status === 'live' && d.owner !== null)
      .map((d) => d.owner),
  );
  const out = [];
  for (const d of state.dangers) {
    const x0 = d.x - camX;
    if (x0 + d.w < -200 || x0 > VIEW_W + 200) continue;
    const alpha = opacityOf(d, t);
    if (alpha <= 0) continue;
    const active = state.target === d.id;
    let tag: number | null = null;
    let tagX = x0;
    let body = null;
    if (d.kind === 'pit') {
      tagX = x0 + d.w / 2;
      tag = FEET_Y - 60;
    } else if (d.w > 0 && d.kind !== 'ghost' && d.kind !== 'monster' && d.kind !== 'fireball') {
      const art = TRAPS[d.kind];
      const k = 0.85;
      const w = art.w * k;
      const h = art.h * k;
      tagX = x0 + d.w / 2;
      tag = FEET_Y + 14 - h - 10;
      body = (
        <img
          src={art.src}
          alt=""
          draggable={false}
          className="absolute max-w-none"
          style={{ left: tagX - w / 2, top: FEET_Y + 14 - h, width: w, height: h }}
        />
      );
    } else if (isEnemy(d)) {
      const box = d.kind === 'ghost' ? GHOST : MONSTER;
      const top = (d.kind === 'ghost' ? FEET_Y - 14 : FEET_Y + 6) - box.size * box.bottom;
      tag = top + box.size * box.top - 6;
      body = <Enemy d={d} t={t} x={x0} />;
    } else {
      const art = d.from === 'monster' ? ENEMY.monster.fireball : ENEMY.ghost.fireball;
      const w = art.w * 0.8;
      const h = art.h * 0.8;
      tag = FIREBALL_Y - h / 2 - 6;
      body = (
        <img
          src={art.src}
          alt=""
          draggable={false}
          className="absolute max-w-none -scale-x-100"
          style={{ left: x0 - w / 2, top: FIREBALL_Y - h / 2, width: w, height: h }}
        />
      );
    }
    out.push(
      <div key={d.id} className="absolute inset-0" style={{ opacity: alpha }}>
        {body}
        {d.status === 'live' && !waiting.has(d.id) ? (
          <WordTag d={d} active={active} typed={state.typed} lang={lang} x={tagX} bottom={tag} />
        ) : null}
      </div>,
    );
  }
  return <>{out}</>;
}
