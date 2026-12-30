/**
 * Ads are OFF. Turning them on needs the owner's written approval (CLAUDE.md: no ad scripts
 * or third-party services without asking) and a child-safe, non-personalised ad provider.
 * Until then the slot renders nothing for visitors.
 */
export const ADS_ENABLED = false;

export type AdSlotMode = 'hidden' | 'outline' | 'reserved';

/**
 * hidden   – visitors while ads are off: nothing on screen, no space taken.
 * outline  – development only: a dashed "Ad space" box so the owner can judge placement.
 * reserved – ads on: a fixed-size, labelled box, so the page never jumps when an ad loads.
 */
export function adSlotMode(enabled: boolean, dev: boolean): AdSlotMode {
  if (enabled) return 'reserved';
  return dev ? 'outline' : 'hidden';
}
