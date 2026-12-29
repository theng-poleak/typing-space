import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { useSettings } from '../../store/settings';
import { useProgress } from '../../store/progress';
import { ENGLISH_QWERTY } from '../../layouts';
import { FLOWERS } from './logic';

function typingArea() {
  return screen.getByRole('textbox', { name: /typing area/i });
}
/** Let time pass in small steps, so effects that set new timers get to run. */
function wait(ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    act(() => {
      vi.advanceTimersByTime(Math.min(100, left));
    });
  }
}
/** The physical key Key Garden is asking for, read from the big key on screen. */
function targetCode(): string {
  const shown = screen.getByTestId('garden-target').textContent;
  const entry = Object.entries(ENGLISH_QWERTY).find(([, k]) => k.normal === shown.toLowerCase());
  if (!entry) throw new Error(`no key for ${shown}`);
  return entry[0];
}
function press(code: string) {
  const key = ENGLISH_QWERTY[code]?.normal ?? '';
  fireEvent.keyDown(typingArea(), { key, code });
}
function countdown() {
  return screen.queryByRole('status');
}
const adSlot = () => document.querySelector('[data-ad-slot]');
function startGame() {
  renderApp('/play/key-garden');
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  expect(countdown()).toHaveTextContent('3');
  wait(3000);
  expect(countdown()).toBeNull();
}

describe('Key Garden', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettings.setState({ uiLang: 'en', typingLang: 'en', showKeyboard: true, muted: true });
    useProgress.getState().reset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows how to play, the key choice and Start, with no ad', () => {
    renderApp('/play/key-garden');
    expect(screen.getByRole('heading', { name: 'Key Garden' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Home row' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(adSlot()).toBeNull();
  });

  it('keys pressed during the countdown do nothing', () => {
    renderApp('/play/key-garden');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    press(targetCode());
    wait(3000);
    expect(screen.getByText(/Garden: 0 of 10 flowers/)).toBeInTheDocument();
  });

  it('grows a flower per right key, marks wrong keys, and saves the best time', () => {
    startGame();
    const wrong = targetCode() === 'KeyA' ? 'KeyS' : 'KeyA';
    press(wrong);
    expect(screen.getByText(/Garden: 0 of 10 flowers/)).toBeInTheDocument();
    for (let i = 0; i < FLOWERS; i += 1) {
      wait(500);
      press(targetCode());
    }
    expect(screen.getByRole('heading', { name: 'Well done' })).toBeInTheDocument();
    expect(screen.getByText('New best!')).toBeInTheDocument();
    expect(screen.getByText('5.0')).toBeInTheDocument();
    expect(screen.getByText('90%')).toBeInTheDocument(); // 10 of 11 presses, rounded down
    expect(adSlot()).not.toBeNull();
    expect(useProgress.getState().games.keyGarden).toEqual({ best: 5, plays: 1 });
  });

  it('Esc pauses the clock; any key resumes without counting', () => {
    startGame();
    wait(1000);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByText('Paused')).toBeInTheDocument();
    wait(10_000);
    press(targetCode()); // resumes only
    expect(screen.queryByText('Paused')).toBeNull();
    expect(screen.getByText(/Garden: 0 of 10 flowers/)).toBeInTheDocument();
    for (let i = 0; i < FLOWERS; i += 1) press(targetCode());
    expect(screen.getByText('1.0')).toBeInTheDocument();
  });

  it('Play again starts a new round and keeps the better best', () => {
    useProgress.getState().recordGame('keyGarden', 3, 'lower');
    startGame();
    for (let i = 0; i < FLOWERS; i += 1) {
      wait(400);
      press(targetCode());
    }
    expect(screen.getByText('Best: 3.0 sec')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    expect(countdown()).toHaveTextContent('3');
    expect(useProgress.getState().games.keyGarden).toEqual({ best: 3, plays: 2 });
  });
});
