import { beforeEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderApp } from '../test/renderApp';
import { useProgress } from '../store/progress';
import { useSettings } from '../store/settings';

describe('Games page', () => {
  beforeEach(() => {
    useSettings.setState({ uiLang: 'en', typingLang: 'en' });
    useProgress.getState().reset();
  });

  it('links to all six games', () => {
    renderApp('/play');
    for (const [name, href] of [
      [/Key Garden/, '/play/key-garden'],
      [/Letter Rain/, '/play/letter-rain'],
      [/Balloon Pop/, '/play/balloon-pop'],
      [/Cluster Builder/, '/play/cluster-builder'],
      [/Ghost Race/, '/play/ghost-race'],
      [/Daily Sentence/, '/play/daily-sentence'],
    ] as const) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
    }
    expect(screen.getAllByText('No best yet')).toHaveLength(6);
    expect(screen.queryByText('Coming soon')).toBeNull();
  });

  it('shows speed bests for the typing language only', () => {
    useProgress.getState().recordGame('ghostRace.en', 31, 'higher');
    useProgress.getState().recordGame('ghostRace.km', 120, 'higher');
    renderApp('/play');
    expect(screen.getByText('Best: 31 words per minute')).toBeInTheDocument();
    expect(screen.queryByText(/120/)).toBeNull();
  });

  it('shows the saved best time', () => {
    useProgress.getState().recordGame('keyGarden', 12.3, 'lower');
    renderApp('/play');
    expect(screen.getByText('Best: 12.3 sec')).toBeInTheDocument();
  });

  it('shows Balloon Pop best as points', () => {
    useProgress.getState().recordGame('balloonPop', 42, 'higher');
    renderApp('/play');
    expect(screen.getByText('Best: 42 points')).toBeInTheDocument();
  });
});
