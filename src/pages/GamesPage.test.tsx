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

  it('links to Key Garden; planned games are not links', () => {
    renderApp('/play');
    expect(screen.getByRole('link', { name: /Key Garden/ })).toHaveAttribute(
      'href',
      '/play/key-garden',
    );
    expect(screen.getByText('No best yet')).toBeInTheDocument();
    expect(screen.getByText('Letter Rain')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Letter Rain/ })).toBeNull();
    expect(screen.getAllByText('Coming soon')).toHaveLength(5);
  });

  it('shows the saved best time', () => {
    useProgress.getState().recordGame('keyGarden', 12.3, 'lower');
    renderApp('/play');
    expect(screen.getByText('Best: 12.3 sec')).toBeInTheDocument();
  });
});
