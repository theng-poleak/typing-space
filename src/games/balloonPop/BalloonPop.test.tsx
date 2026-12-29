import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { useSettings } from '../../store/settings';
import { useProgress } from '../../store/progress';
import { ENGLISH_QWERTY } from '../../layouts';
import { ROUND_MS } from './logic';

const typingArea = () => screen.getByRole('textbox', { name: /typing area/i });
const CODE_OF = new Map(Object.entries(ENGLISH_QWERTY).map(([code, k]) => [k.normal, code]));

function wait(ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    act(() => {
      vi.advanceTimersByTime(Math.min(100, left));
    });
  }
}
function type(text: string) {
  for (const key of text) fireEvent.keyDown(typingArea(), { key, code: CODE_OF.get(key) ?? '' });
}
/** Words of the balloons in the sky right now. */
function skyWords(): string[] {
  return [...screen.getByTestId('balloon-sky').querySelectorAll('[data-word]')].map(
    (el) => el.getAttribute('data-word') ?? '',
  );
}
function startGame() {
  renderApp('/play/balloon-pop');
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  wait(3000);
  expect(screen.queryByRole('status')).toBeNull();
}

describe('Balloon Pop', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettings.setState({ uiLang: 'en', typingLang: 'en', showKeyboard: true, muted: true });
    useProgress.getState().reset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows how to play and the speed choice, with no ad', () => {
    renderApp('/play/balloon-pop');
    expect(screen.getByRole('heading', { name: 'Balloon Pop' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Slow' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('[data-ad-slot]')).toBeNull();
  });

  it(
    'typing a word pops its balloon and scores; the timer counts down',
    { timeout: 30_000 },
    () => {
      startGame();
      expect(screen.getByText('60 sec')).toBeInTheDocument();
      const [word] = skyWords();
      if (!word) throw new Error('no balloon');
      type(word);
      expect(skyWords()).not.toContain(word);
      expect(screen.getByTestId('balloon-score')).toHaveTextContent(
        `${String(word.length)} points`,
      );
      wait(1000);
      expect(screen.getByText('59 sec')).toBeInTheDocument();
    },
  );

  it('ends after 60 seconds with the score saved as best', { timeout: 30_000 }, () => {
    startGame();
    const [word] = skyWords();
    if (!word) throw new Error('no balloon');
    type(word);
    wait(ROUND_MS);
    expect(screen.getByText('New best!')).toBeInTheDocument();
    expect(screen.getByText('Balloons popped')).toBeInTheDocument();
    expect(useProgress.getState().games.balloonPop?.best).toBe(word.length);
    expect(document.querySelector('[data-ad-slot]')).not.toBeNull();
  });
});
