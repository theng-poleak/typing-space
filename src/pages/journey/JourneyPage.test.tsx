import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { lessonsFor } from '../../content';
import { useProgress } from '../../store/progress';
import { useSettings } from '../../store/settings';

describe('Journey page', () => {
  beforeEach(() => {
    useSettings.setState({ uiLang: 'en', typingLang: 'en' });
    useProgress.getState().reset();
  });

  it('starts at level 1, no streak, lesson 1 next and no badges', () => {
    renderApp('/journey');
    expect(screen.getByRole('heading', { name: 'Journey' })).toBeInTheDocument();
    expect(screen.getByTestId('level-card')).toHaveTextContent('Level 1');
    expect(screen.getByTestId('streak-card')).toHaveTextContent('0-day streak');
    expect(screen.getByRole('link', { name: 'You are here' })).toHaveAttribute(
      'href',
      `/learn/en/${lessonsFor('en')[0]?.id ?? ''}`,
    );
    expect(screen.getByText('0 of 9 badges')).toBeInTheDocument();
    expect(document.querySelector('[data-ad-slot]')).toBeNull();
  });

  it('shows passed lessons, earned XP, the streak and badges', () => {
    const first = lessonsFor('en')[0]?.id ?? '';
    const p = useProgress.getState();
    p.recordLesson('en', first, { stars: 3, speed: 20, accuracy: 99 }, Date.now());
    p.earn(120, Date.now());
    renderApp('/journey');
    expect(screen.getByTestId('level-card')).toHaveTextContent('Level 2');
    expect(screen.getByTestId('streak-card')).toHaveTextContent('1-day streak');
    expect(screen.getByText('You practised today. See you tomorrow!')).toBeInTheDocument();
    expect(document.querySelector('[data-badge="threeStars"]')).toHaveAttribute(
      'data-earned',
      'true',
    );
    expect(screen.getByText('2 of 9 badges')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'You are here' })).toHaveAttribute(
      'href',
      `/learn/en/${lessonsFor('en')[1]?.id ?? ''}`,
    );
  });

  it('shows the Khmer map, with Cluster Builder', () => {
    renderApp('/journey');
    expect(screen.queryByRole('link', { name: 'Cluster Builder' })).toBeNull();
    const map = screen.getByRole('region', { name: 'Journey map' });
    fireEvent.click(within(map).getByRole('button', { name: 'ខ្មែរ' }));
    expect(screen.getByRole('link', { name: 'Cluster Builder' })).toHaveAttribute(
      'href',
      '/play/cluster-builder',
    );
  });
});
