import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { useSettings } from '../../store/settings';

// Test fixture only (not practice content): short Khmer strings that cover a coeng stack,
// a left-drawn vowel, a visible space and a U+200B word break.
vi.mock('../../content/sentences/km.json', () => ({
  default: { lang: 'km', items: [{ text: 'ក្រ\u200Bកេ ក', level: 16 }] },
}));

function typingArea() {
  return screen.getByRole('textbox', { name: /typing area/i });
}
const key = (code: string) =>
  screen.getByTestId('keyboard').querySelector<HTMLElement>(`[data-code="${code}"]`);

/** Physical key presses on the built-in NiDA map (event.key is whatever the OS sends). */
function press(codes: string[]) {
  for (const c of codes) {
    act(() => {
      vi.advanceTimersByTime(200);
    });
    const shiftKey = c.startsWith('Shift+');
    const code = shiftKey ? c.slice(6) : c;
    fireEvent.keyDown(typingArea(), { key: 'x', code, shiftKey });
  }
}

describe('Khmer Speed Test', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettings.setState({ uiLang: 'en', typingLang: 'km', khmerInput: 'nida', muted: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the Khmer keys switch and the NiDA note (no placeholder notice for real text)', () => {
    renderApp('/test');
    expect(screen.getByRole('group', { name: 'Khmer keys' })).toBeInTheDocument();
    expect(screen.getByText(/Shift \+ Space for a real space/)).toBeInTheDocument();
    expect(screen.queryByText(/placeholder sentences/)).toBeNull();
  });

  it('shows the text as whole clusters and the next key on the keyboard', () => {
    renderApp('/test');
    const clusters = [...screen.getByTestId('typing-text').querySelectorAll('[data-state]')];
    expect(clusters.slice(0, 3).map((c) => c.textContent)).toEqual(['ក្រ', 'កេ', ' ']);
    expect(key('KeyK')?.dataset.next).toBe('true');
    expect(screen.getByText('Next: ក · right middle finger')).toBeInTheDocument();
  });

  it('types with physical NiDA keys, half-typed cluster first, then complete', () => {
    renderApp('/test');
    press(['KeyK', 'KeyJ']);
    const first = screen.getByTestId('typing-text').querySelector('[data-state]');
    expect(first?.getAttribute('data-state')).toBe('progress');
    expect(key('KeyR')?.dataset.next).toBe('true');
    press(['KeyR', 'KeyK', 'KeyE']);
    expect(first?.getAttribute('data-state')).toBe('correct');
    // A visible space is next: plain Space types it, so no Shift key is shown.
    expect(key('Space')?.dataset.next).toBe('true');
    expect(key('ShiftLeft')?.dataset.next).toBeUndefined();
  });

  it('marks the wrong key on the keyboard and shows keys per minute', () => {
    renderApp('/test');
    press(['KeyL']);
    expect(key('KeyL')?.dataset.wrong).toBe('true');
    expect(screen.getByText('Keys/min')).toBeInTheDocument();
  });

  it('system keyboard mode reads committed text, one keystroke per commit', () => {
    useSettings.setState({ khmerInput: 'system' });
    renderApp('/test');
    expect(screen.getByText(/computer's Khmer keyboard/)).toBeInTheDocument();
    const area = typingArea();
    act(() => {
      area.dispatchEvent(
        new InputEvent('beforeinput', {
          inputType: 'insertText',
          data: 'ក្រ',
          cancelable: true,
          bubbles: true,
        }),
      );
    });
    const first = screen.getByTestId('typing-text').querySelector('[data-state]');
    expect(first?.getAttribute('data-state')).toBe('correct');
    // Windows' Khmer keyboard is NiDA, so hints still show: next is ក of កេ.
    expect(key('KeyK')?.dataset.next).toBe('true');
    expect(screen.getByText('Next: ក · right middle finger')).toBeInTheDocument();
  });
});
