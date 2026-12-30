/** Calendar days as local "YYYY-MM-DD" keys (the player's own day, not UTC). */

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Noon UTC on that day: safe for day arithmetic (no daylight-saving edges). */
function toUtcNoon(day: string): number {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 12);
}

function fromUtcNoon(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getUTCFullYear())}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

const DAY_MS = 86_400_000;

export function addDays(day: string, n: number): string {
  return fromUtcNoon(toUtcNoon(day) + n * DAY_MS);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtcNoon(b) - toUtcNoon(a)) / DAY_MS);
}

/** The Monday that starts the week of `day`. */
export function weekStart(day: string): string {
  const weekday = new Date(toUtcNoon(day)).getUTCDay(); // 0 = Sunday
  return addDays(day, -((weekday + 6) % 7));
}
