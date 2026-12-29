import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../test/renderApp';
import { useProgress } from '../store/progress';
import { useSettings } from '../store/settings';
import { lessonsFor } from '../content';

const EN = lessonsFor('en');

describe('Progress page', () => {
  beforeEach(() => {
    useSettings.setState({ uiLang: 'en', typingLang: 'en' });
    useProgress.getState().reset();
  });

  it('shows empty states and links to learn and test', () => {
    renderApp('/progress');
    // English and Khmer both have 17 lessons, none passed yet.
    expect(screen.getAllByText(`0 of ${String(EN.length)} lessons passed`)).toHaveLength(2);
    expect(screen.getByText('No speed tests yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Take a speed test' })).toBeInTheDocument();
    // Khmer lessons have text now, so Khmer gets its own summary too.
    expect(screen.getByRole('heading', { name: 'ខ្មែរ' })).toBeInTheDocument();
  });

  it('summarises lessons and speed tests', () => {
    const p = useProgress.getState();
    p.recordLesson('en', EN[0]?.id ?? '', { stars: 3, speed: 12, accuracy: 99 }, 1);
    p.recordLesson('en', EN[1]?.id ?? '', { stars: 1, speed: 10, accuracy: 86 }, 2);
    p.recordTest({
      lang: 'en',
      duration: 30,
      speed: 21.6,
      accuracy: 94.4,
      at: Date.UTC(2026, 0, 2),
    });
    p.recordTest({ lang: 'en', duration: 15, speed: 25, accuracy: 90, at: Date.UTC(2026, 0, 3) });
    renderApp('/progress');
    expect(screen.getByText(`2 of ${String(EN.length)} lessons passed`)).toBeInTheDocument();
    expect(screen.getByText(`4 of ${String(EN.length * 3)} stars`)).toBeInTheDocument();
    expect(screen.getByText('Best (English)')).toBeInTheDocument();
    expect(screen.getAllByText('25 WPM')).toHaveLength(2); // best + table row
    expect(screen.getByRole('table', { name: 'Recent tests' })).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });

  it('clears progress only after a confirm', () => {
    useProgress.getState().recordTest({ lang: 'en', duration: 30, speed: 20, accuracy: 90, at: 1 });
    renderApp('/progress');
    fireEvent.click(screen.getByRole('button', { name: 'Clear my progress' }));
    expect(useProgress.getState().tests).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(useProgress.getState().tests).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Clear my progress' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, clear it' }));
    expect(useProgress.getState().tests).toHaveLength(0);
    expect(screen.getByText('Your progress was cleared.')).toBeInTheDocument();
  });
});
