/**
 * True on phones and tablets with no mouse or trackpad: the player types with an on-screen
 * keyboard, so typing must be read from input events (text mode), not keydown.
 */
export function isTouchOnly(
  win: Partial<Pick<Window, 'matchMedia'>> | undefined = typeof window === 'undefined'
    ? undefined
    : window,
): boolean {
  const matchMedia = win?.matchMedia?.bind(win);
  if (!matchMedia) return false;
  return matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
}
