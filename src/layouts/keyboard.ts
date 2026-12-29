/**
 * Physical keyboard shape (ANSI) for the on-screen keyboard and the keymap page.
 * Widths are in key units (1 = a letter key).
 */
export interface KeySlot {
  code: string;
  width?: number;
}

export const KEYBOARD_ROWS: readonly (readonly KeySlot[])[] = [
  [
    { code: 'Backquote' },
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => ({ code: `Digit${d}` })),
    { code: 'Minus' },
    { code: 'Equal' },
    { code: 'Backspace', width: 2 },
  ],
  [
    { code: 'Tab', width: 1.5 },
    ...'QWERTYUIOP'.split('').map((c) => ({ code: `Key${c}` })),
    { code: 'BracketLeft' },
    { code: 'BracketRight' },
    { code: 'Backslash', width: 1.5 },
  ],
  [
    { code: 'CapsLock', width: 1.75 },
    ...'ASDFGHJKL'.split('').map((c) => ({ code: `Key${c}` })),
    { code: 'Semicolon' },
    { code: 'Quote' },
    { code: 'Enter', width: 2.25 },
  ],
  [
    { code: 'ShiftLeft', width: 2.25 },
    ...'ZXCVBNM'.split('').map((c) => ({ code: `Key${c}` })),
    { code: 'Comma' },
    { code: 'Period' },
    { code: 'Slash' },
    { code: 'ShiftRight', width: 2.75 },
  ],
  [{ code: 'Space', width: 6.25 }],
];

/** Keys that type nothing themselves: shown with a name instead of a character. */
export const FUNCTION_KEYS = new Set([
  'Backspace',
  'Tab',
  'CapsLock',
  'Enter',
  'ShiftLeft',
  'ShiftRight',
  'Space',
]);

/** Home row keys get a small bump, like F and J on a real keyboard. */
export const HOME_BUMPS = new Set(['KeyF', 'KeyJ']);
