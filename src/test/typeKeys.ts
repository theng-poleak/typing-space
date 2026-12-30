import { act, fireEvent, screen } from '@testing-library/react';
import { vi } from 'vitest';

const NAMED: Record<string, string> = {
  ' ': 'Space',
  ';': 'Semicolon',
  ',': 'Comma',
  '.': 'Period',
  '/': 'Slash',
  '?': 'Slash',
  "'": 'Quote',
  '!': 'Digit1',
  '-': 'Minus',
};

/** The physical key for an English character (US QWERTY). */
export function codeFor(ch: string): string {
  if (/^[a-z]$/i.test(ch)) return `Key${ch.toUpperCase()}`;
  if (/^[0-9]$/.test(ch)) return `Digit${ch}`;
  return NAMED[ch] ?? '';
}

export function typingArea() {
  return screen.getByRole('textbox', { name: /typing area/i });
}

/** Move fake time on in 100 ms steps, so 100 ms ticks run one by one. */
export function wait(ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    act(() => {
      vi.advanceTimersByTime(Math.min(100, left));
    });
  }
}

/** Type English text with real key events, `step` ms apart. */
export function typeText(text: string, step = 120) {
  for (const ch of text) {
    act(() => {
      vi.advanceTimersByTime(step);
    });
    fireEvent.keyDown(typingArea(), {
      key: ch,
      code: codeFor(ch),
      shiftKey: ch !== ch.toLowerCase(),
    });
  }
}
