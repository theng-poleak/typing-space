import type { ReverseMap } from './keyHints';

/** How strongly a key is shaded on the missed-keys map: 0 = never missed, 4 = most. */
export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export interface MissedKeyTotal {
  code: string;
  count: number;
}

/**
 * Missed characters -> misses per physical key. Upper and lower case (and the two layers
 * of a Khmer key) add up on the same key. Characters no single key types are left out.
 */
export function missesByKey(
  missed: Readonly<Record<string, number>>,
  reverse: ReverseMap,
): Map<string, number> {
  const byKey = new Map<string, number>();
  for (const [char, count] of Object.entries(missed)) {
    const code = reverse.get(char)?.code;
    if (code === undefined || count <= 0) continue;
    byKey.set(code, (byKey.get(code) ?? 0) + count);
  }
  return byKey;
}

/** Four even steps from the most-missed key down; any miss at all is at least level 1. */
export function heatLevel(count: number, max: number): HeatLevel {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / max) * 4))) as HeatLevel;
}

/** Most-missed keys first (ties by key code, so the order is stable). */
export function topMissedKeys(byKey: ReadonlyMap<string, number>, limit = 5): MissedKeyTotal[] {
  return [...byKey]
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => b.count - a.count || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0))
    .slice(0, limit);
}
