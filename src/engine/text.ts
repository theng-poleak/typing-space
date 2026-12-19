/**
 * Characters that never count for or against the player. U+200B ZERO WIDTH SPACE is what
 * plain Space types on the Khmer NiDA layout; beginners must not be punished for it.
 */
export const IGNORABLE: ReadonlySet<string> = new Set(['\u200B']);

/** NFC-normalise and split into code points, dropping ignorable characters. */
export function toCodePoints(text: string): string[] {
  return Array.from(text.normalize('NFC')).filter((cp) => !IGNORABLE.has(cp));
}

export function normalizeText(text: string): string {
  return toCodePoints(text).join('');
}
