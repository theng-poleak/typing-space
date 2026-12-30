import { describe, expect, it } from 'vitest';
import { bestSoFar, speedTicks } from './bestLine';

describe('personal-best line', () => {
  it('keeps the best so far, never lower', () => {
    expect(bestSoFar([12, 10, 18, 15, 20])).toEqual([12, 12, 18, 18, 20]);
    expect(bestSoFar([])).toEqual([]);
  });

  it('picks round gridlines with the top above the best', () => {
    expect(speedTicks(17)).toEqual([0, 5, 10, 15, 20]);
    expect(speedTicks(38)).toEqual([0, 10, 20, 30, 40]);
    expect(speedTicks(63)).toEqual([0, 20, 40, 60, 80]);
    expect(speedTicks(0)).toEqual([0, 5]);
  });
});
