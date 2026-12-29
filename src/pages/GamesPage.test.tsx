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

  it('links to the three games; planned games are not links', () => {
    renderApp('/play');
    for (const [name, href] of [
      [/Key Garden/, '/play/key-garden'],
      [/Balloon Pop/, '/play/balloon-pop'],
      [/Cluster Builder/, '/play/cluster-builder'],
    ] as const) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
    }
    expect(screen.getAllByText('No best yet')).toHaveLength(3);
    expect(screen.getByText('Letter Rain')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Letter Rain/ })).toBeNull();
    expect(screen.getAllByText('Coming soon')).toHaveLength(3);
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
