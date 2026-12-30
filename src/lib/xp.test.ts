import { describe, expect, it } from 'vitest';
import { levelInfo, xpForGame, xpForLesson, xpForTest, xpToNext } from './xp';

describe('xp', () => {
  it('gives more XP for more stars, and some for trying', () => {
    expect(xpForLesson(0)).toBe(5);
    expect(xpForLesson(1)).toBe(15);
    expect(xpForLesson(3)).toBe(25);
  });

  it('gives speed-test XP by length', () => {
    expect(xpForTest(15)).toBe(5);
    expect(xpForTest(30)).toBe(10);
    expect(xpForTest(60)).toBe(20);
  });

  it('gives a bonus for a new best', () => {
    expect(xpForGame(false)).toBe(10);
    expect(xpForGame(true)).toBe(20);
    expect(xpForGame(false, 15)).toBe(25);
  });

  it('turns XP into levels', () => {
    expect(levelInfo(0)).toEqual({ level: 1, into: 0, needed: 100 });
    expect(levelInfo(99).level).toBe(1);
    expect(levelInfo(100)).toEqual({ level: 2, into: 0, needed: 150 });
    expect(levelInfo(100 + 150 + 10)).toEqual({ level: 3, into: 10, needed: 200 });
    expect(xpToNext(4)).toBe(250);
    expect(levelInfo(-5).level).toBe(1);
  });
});
