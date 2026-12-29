import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { toCodePoints } from '../../engine';
import { KHMER_NIDA, ENGLISH_QWERTY } from '../../layouts';
import { buildReverseMap, nextKeyHint } from '../../lib/keyHints';
import { capLabels, capText } from './keyCaps';
import { OnScreenKeyboard } from './OnScreenKeyboard';

const nida = buildReverseMap(KHMER_NIDA);
const keyEl = (code: string) =>
  screen.getByTestId('keyboard').querySelector<HTMLElement>(`[data-code="${code}"]`);

describe('key caps', () => {
  it('puts combining marks on a dotted circle and hides spaces', () => {
    expect(capText('\u17C1')).toBe('\u25CC\u17C1'); // េ
    expect(capText('ក')).toBe('ក');
    expect(capText('\u200B')).toBe('');
  });

  it('English letters show one capital; Khmer keys show both layers', () => {
    expect(capLabels(ENGLISH_QWERTY.KeyA, 'en')).toEqual({ main: 'A', corner: '' });
    expect(capLabels(ENGLISH_QWERTY.Digit1, 'en')).toEqual({ main: '1', corner: '!' });
    expect(capLabels(KHMER_NIDA.KeyK, 'km')).toEqual({ main: 'ក', corner: 'គ' });
  });
});

describe('OnScreenKeyboard', () => {
  it('fills the next key and names the finger', () => {
    const hint = nextKeyHint(toCodePoints('ក'), 0, nida);
    render(<OnScreenKeyboard lang="km" hint={hint} wrongCode={null} />);
    expect(keyEl('KeyK')?.dataset.next).toBe('true');
    expect(keyEl('KeyJ')?.dataset.next).toBeUndefined();
    expect(screen.getByText('Next: ក · right middle finger')).toBeTruthy();
  });

  it('also fills the Shift key on the other hand when Shift is needed', () => {
    const hint = nextKeyHint(toCodePoints('គ'), 0, nida);
    render(<OnScreenKeyboard lang="km" hint={hint} wrongCode={null} />);
    expect(keyEl('ShiftLeft')?.dataset.next).toBe('true');
    expect(keyEl('ShiftRight')?.dataset.next).toBeUndefined();
    expect(screen.getByText('Next: Shift + ក · right middle finger')).toBeTruthy();
  });

  it('marks a wrong key with an error border and an ×, not by colour alone', () => {
    render(<OnScreenKeyboard lang="en" hint={null} wrongCode="KeyL" />);
    const wrong = keyEl('KeyL');
    expect(wrong?.dataset.wrong).toBe('true');
    expect(wrong?.className).toContain('border-error');
    expect(wrong?.querySelector('svg')).not.toBeNull();
  });

  it('hides the key picture from screen readers and labels the region', () => {
    render(<OnScreenKeyboard lang="en" hint={null} wrongCode={null} />);
    expect(screen.getByTestId('keyboard').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('region', { name: 'On-screen keyboard' })).toBeTruthy();
  });
});
