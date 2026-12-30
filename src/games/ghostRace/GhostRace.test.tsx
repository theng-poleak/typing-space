import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { typeText, wait } from '../../test/typeKeys';
import { useSettings } from '../../store/settings';
import { useProgress } from '../../store/progress';

const sentence = () => document.getElementById('ghostRace-announce')?.textContent ?? '';
const lanes = () => screen.getByTestId('race-track').children.length;

describe('Ghost Race', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettings.setState({ uiLang: 'en', typingLang: 'en', showKeyboard: false, muted: true });
    useProgress.getState().reset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('the first race becomes the ghost; the next race has a ghost car', { timeout: 60_000 }, () => {
    renderApp('/play/ghost-race');
    expect(screen.getByText(/no ghost yet/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(3000);
    expect(lanes()).toBe(1);
    typeText(sentence());
    expect(screen.getByText('This race is now your ghost')).toBeInTheDocument();
    const ghost = useProgress.getState().ghosts.en;
    expect(ghost?.log.length).toBeGreaterThan(5);
    expect(useProgress.getState().games['ghostRace.en']?.best).toBe(ghost?.speed);

    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    wait(3000);
    expect(lanes()).toBe(2);
    // Much slower than the ghost.
    typeText(sentence(), 400);
    expect(screen.getByText(/your ghost was .* sec faster/i)).toBeInTheDocument();
    expect(useProgress.getState().ghosts.en).toEqual(ghost);
  });
});
