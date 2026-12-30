import { addDays, weekStart } from './days';

export interface StreakInfo {
  /** Days in a row with practice, frozen days included. */
  days: number;
  /** Missed days that a freeze covered. */
  frozen: string[];
  /** Practised today already. */
  doneToday: boolean;
  /** This week's freeze is still unused. */
  freezeLeft: boolean;
}

/**
 * The daily streak. A missed day is covered by a freeze (one per week, Monday to Sunday)
 * when the day before it was a practice day, so one missed day does not break the streak.
 * Today counts once you practise; until then the streak from yesterday is still alive.
 */
export function streakInfo(activeDays: Iterable<string>, today: string): StreakInfo {
  const active = new Set(activeDays);
  const usedWeeks = new Set<string>();
  const frozen: string[] = [];
  const doneToday = active.has(today);
  let day = doneToday ? today : addDays(today, -1);
  let days = 0;
  // A streak can't be longer than the practice days plus one freeze per week.
  for (let guard = 0; guard < active.size * 2 + 2; guard += 1) {
    if (active.has(day)) {
      days += 1;
    } else {
      const week = weekStart(day);
      const before = addDays(day, -1);
      if (usedWeeks.has(week) || !active.has(before)) break;
      usedWeeks.add(week);
      frozen.push(day);
      days += 1;
    }
    day = addDays(day, -1);
  }
  if (days === frozen.length) {
    // Only frozen days: no real streak.
    return { days: 0, frozen: [], doneToday, freezeLeft: true };
  }
  return { days, frozen, doneToday, freezeLeft: !usedWeeks.has(weekStart(today)) };
}
