/** Personal best after each run: never goes down. */
export function bestSoFar(speeds: readonly number[]): number[] {
  let best = 0;
  return speeds.map((s) => (best = Math.max(best, s)));
}

/** Top of the speed axis and its gridlines: steps of 5, 10, 20, 25 or 50, three or four lines. */
export function speedTicks(max: number): number[] {
  const steps = [5, 10, 20, 25, 50, 100];
  const step = steps.find((s) => Math.ceil(max / s) <= 4) ?? 100;
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return ticks;
}
