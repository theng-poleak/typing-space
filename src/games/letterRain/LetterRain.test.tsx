import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { codeFor, typingArea, wait } from '../../test/typeKeys';
import { useSettings } from '../../store/settings';
import { useProgress } from '../../store/progress';
import { rainChars } from './chars';

const announce = () => document.getElementById('letterRain-announce')?.textContent ?? '';

describe('Letter Rain', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettings.setState({ uiLang: 'en', typingLang: 'en', showKeyboard: true, muted: true });
    useProgress.getState().reset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses only letters a learner can type alone', () => {
    expect(rainChars('en', 'home')).toEqual(['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l']);
    const km = rainChars('km', 'home');
    expect(km.length).toBeGreaterThan(4);
    for (const c of km) expect(c).not.toMatch(/\p{M}/u);
  });

  it('catch a letter by typing it; three landed letters end the game', { timeout: 30_000 }, () => {
    renderApp('/play/letter-rain');
    expect(screen.getByRole('heading', { name: 'Letter Rain' })).toBeInTheDocument();
    expect(document.querySelector('[data-ad-slot]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(3200);
    const letter = /Press (.)\./.exec(announce())?.[1];
    if (!letter) throw new Error(`no letter: ${announce()}`);
    fireEvent.keyDown(typingArea(), { key: letter, code: codeFor(letter) });
    expect(screen.getByTestId('rain-score')).toHaveTextContent('1 letters');
    wait(15_000);
    expect(screen.getByText('letters caught')).toBeInTheDocument();
    expect(screen.getByText('New best!')).toBeInTheDocument();
    expect(screen.getByTestId('xp-earned')).toHaveTextContent('+20 XP');
    expect(useProgress.getState().games.letterRain?.best).toBe(1);
    expect(useProgress.getState().xp).toBe(20);
    expect(screen.getByRole('button', { name: 'Save image' })).toBeInTheDocument();
  });
});
