import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { typeText, wait } from '../../test/typeKeys';
import { dayKey } from '../../lib/days';
import { dailyNumber } from '../../lib/daily';
import { useSettings } from '../../store/settings';
import { useProgress } from '../../store/progress';
import { dailySentenceFor } from './logic';

describe('Daily Sentence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 30, 10));
    useSettings.setState({ uiLang: 'en', typingLang: 'en', showKeyboard: false, muted: true });
    useProgress.getState().reset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is the same sentence all day, for every language', () => {
    const day = dayKey(Date.now());
    expect(dailySentenceFor('en', day)).toBe(dailySentenceFor('en', day));
    expect(dailySentenceFor('en', day).length).toBeGreaterThan(5);
    expect(dailySentenceFor('km', day).length).toBeGreaterThan(5);
  });

  it(
    'the first try is today’s result, with a share grid; later tries are practice',
    { timeout: 60_000 },
    () => {
      renderApp('/play/daily-sentence');
      expect(
        screen.getByText(`Daily Sentence #${String(dailyNumber('2026-12-30'))}`),
      ).toBeInTheDocument();
      expect(screen.getByText('Not typed yet today.')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Start' }));
      wait(3000);
      typeText(dailySentenceFor('en', '2026-12-30'));
      expect(screen.getByText("Today's result")).toBeInTheDocument();
      const cells = document.querySelectorAll('[data-cell]');
      expect(cells.length).toBeGreaterThan(1);
      expect([...cells].every((c) => c.getAttribute('data-cell') === 'clean')).toBe(true);
      expect(screen.getByRole('button', { name: 'Copy result' })).toBeInTheDocument();
      // 10 for the game, 10 for a new best, 15 for the day's first try.
      expect(screen.getByTestId('xp-earned')).toHaveTextContent('+35 XP');
      expect(useProgress.getState().daily).toHaveLength(1);

      fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
      wait(3000);
      typeText(dailySentenceFor('en', '2026-12-30'));
      expect(screen.getByText('Practice')).toBeInTheDocument();
      expect(useProgress.getState().daily).toHaveLength(1);
    },
  );
});
