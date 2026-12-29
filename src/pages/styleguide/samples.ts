/**
 * Sample text for the styleguide only (not practice content).
 * The Khmer examples are the clusters named in the owner's brief: they check that
 * subscripts and left-drawn vowels render correctly in Kantumruy Pro.
 */
export const SAMPLE_EN = 'The quick brown fox jumps over the lazy dog.';
export const SAMPLE_KM = 'ខ្មែរ ក្រ កេ ស្ត្រី';

export const COLOR_TOKENS = [
  'bg',
  'surface',
  'border',
  'control-border',
  'text',
  'text-muted',
  'primary',
  'on-primary',
  'link',
  'error',
  'reward',
] as const;

export const TYPE_SIZES = [14, 16, 20, 28, 40, 64, 96] as const;

export const THEMES = ['dark', 'light'] as const;
export const SAMPLE_KEYS = { plain: 'f', next: 'j', wrong: 'k', khmer: 'ក' } as const;
