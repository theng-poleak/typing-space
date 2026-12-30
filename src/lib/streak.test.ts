import { describe, expect, it } from 'vitest';
import { addDays, dayKey, daysBetween, weekStart } from './days';
import { streakInfo } from './streak';

// 2026-12-30 is a Wednesday; its week starts Monday 2026-12-28.
const TODAY = '2026-12-30';
const back = (n: number) => addDays(TODAY, -n);

describe('days', () => {
  it('does day arithmetic across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(daysBetween('2026-12-01', TODAY)).toBe(29);
    expect(weekStart(TODAY)).toBe('2026-12-28');
    expect(weekStart('2027-01-03')).toBe('2026-12-28'); // a Sunday
    expect(dayKey(new Date(2026, 11, 30, 23, 59).getTime())).toBe(TODAY);
  });
});

describe('streakInfo', () => {
  it('is 0 with no practice', () => {
    expect(streakInfo([], TODAY)).toEqual({
      days: 0,
      frozen: [],
      doneToday: false,
      freezeLeft: true,
    });
  });

  it('counts days in a row, today included', () => {
    const s = streakInfo([TODAY, back(1), back(2), back(5)], TODAY);
    expect(s.days).toBe(3);
    expect(s.doneToday).toBe(true);
  });

  it('keeps yesterday’s streak alive until today ends', () => {
    const s = streakInfo([back(1), back(2)], TODAY);
    expect(s.days).toBe(2);
    expect(s.doneToday).toBe(false);
  });

  it('a freeze covers one missed day', () => {
    const s = streakInfo([TODAY, back(2), back(3)], TODAY);
    expect(s.days).toBe(4);
    expect(s.frozen).toEqual([back(1)]);
    expect(s.freezeLeft).toBe(false);
  });

  it('two missed days in a row break the streak', () => {
    expect(streakInfo([TODAY, back(3), back(4)], TODAY).days).toBe(1);
  });

  it('allows one freeze per week, Monday to Sunday', () => {
    // Missed back(1) (Tue, this week) and back(3) (Sun, last week): both covered.
    const days = [TODAY, back(2), back(4), back(5)];
    expect(streakInfo(days, TODAY).days).toBe(6);
    // Missed Thu 31 and Tue 29, the same week: the second miss breaks it.
    expect(streakInfo(['2027-01-01', '2026-12-30', '2026-12-28'], '2027-01-01').days).toBe(3);
  });

  it('does not freeze when nothing came before', () => {
    expect(streakInfo([back(5)], TODAY).days).toBe(0);
  });
});
