/**
 * The shareable result card (an image drawn with Canvas 2D). It shows only the score,
 * the level and typingspace.io: no name and nothing personal.
 */

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

export interface CardColors {
  bg: string;
  text: string;
  muted: string;
  primary: string;
}

export interface CardText {
  /** "42" */
  score: string;
  /** "WPM", "points" … */
  label: string;
  /** "Level 3" */
  level: string;
}

/** Token colours from the page (so the card matches the theme; no colours in code). */
export function readCardColors(el: Element): CardColors {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return { bg: v('--bg'), text: v('--text'), muted: v('--text-muted'), primary: v('--primary') };
}

/** Run of the slash for a given height: tan(28°). */
const SLASH = Math.tan((28 * Math.PI) / 180);

/** Largest font size (px) at which `text` fits in `maxWidth`. */
function fitSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (px: number) => string,
  start: number,
  maxWidth: number,
): number {
  let px = start;
  ctx.font = font(px);
  while (px > 24 && ctx.measureText(text).width > maxWidth) {
    px -= 8;
    ctx.font = font(px);
  }
  return px;
}

export function paintCard(ctx: CanvasRenderingContext2D, colors: CardColors, text: CardText) {
  const W = CARD_WIDTH;
  const H = CARD_HEIGHT;
  const pad = 80;
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, W, H);

  // The one decorative angle: a primary slash band on the right.
  const band = 90;
  const x = W - 260;
  ctx.fillStyle = colors.primary;
  ctx.beginPath();
  ctx.moveTo(x + H * SLASH, 0);
  ctx.lineTo(x + H * SLASH + band, 0);
  ctx.lineTo(x + band, H);
  ctx.lineTo(x, H);
  ctx.closePath();
  ctx.fill();

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colors.text;
  ctx.font = "400 56px 'Anton', sans-serif";
  ctx.fillText('TypingSpace'.toUpperCase(), pad, pad + 40);

  const maxW = x - pad - 40;
  const scoreFont = (px: number) => `400 ${String(px)}px 'Anton', sans-serif`;
  const px = fitSize(ctx, text.score, scoreFont, 240, maxW);
  ctx.fillStyle = colors.primary;
  ctx.font = scoreFont(px);
  ctx.fillText(text.score, pad, 390);

  const ui = (size: number) => `600 ${String(size)}px 'Kantumruy Pro', sans-serif`;
  ctx.fillStyle = colors.text;
  ctx.font = ui(fitSize(ctx, text.label, ui, 52, maxW));
  ctx.fillText(text.label, pad, 460);

  ctx.fillStyle = colors.muted;
  ctx.font = ui(40);
  ctx.fillText(text.level, pad, 530);
  ctx.fillText('typingspace.io', pad, H - 40);
}
