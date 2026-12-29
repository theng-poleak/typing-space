import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { useSettings } from '../../store/settings';
import { useProgress } from '../../store/progress';
import { lessonsFor } from '../../content';

const EN = lessonsFor('en');
const first = EN[0];
if (!first) throw new Error('no English lessons');

function typingArea() {
  return screen.getByRole('textbox', { name: /typing area/i });
}
function codeFor(ch: string): string {
  if (ch === ' ') return 'Space';
  if (ch === ';') return 'Semicolon';
  return `Key${ch.toUpperCase()}`;
}
/** Type `text` with real key events, `step` ms apart. */
function type(text: string, step = 150) {
  for (const ch of text) {
    act(() => {
      vi.advanceTimersByTime(step);
    });
    fireEvent.keyDown(typingArea(), { key: ch, code: codeFor(ch) });
  }
}

describe('Learn page', () => {
  beforeEach(() => {
    useSettings.setState({ uiLang: 'en', typingLang: 'en', showKeyboard: true, muted: true });
    useProgress.getState().reset();
  });

  it('lists every lesson; only the first is open at the start', () => {
    renderApp('/learn');
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(EN.length);
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(screen.getByText('New keys: F J')).toBeInTheDocument();
    expect(screen.getAllByText('Locked')).toHaveLength(EN.length - 1);
    const go = screen.getByRole('link', { name: /continue: lesson 1/i });
    expect(go.getAttribute('href')).toBe(`/learn/en/${first.id}`);
    expect(screen.getByRole('link', { name: /placement check/i })).toBeInTheDocument();
  });

  it('opens lessons up to the placement result', () => {
    useProgress.getState().setPlacement('en', 5);
    renderApp('/learn');
    expect(within(screen.getByRole('list')).getAllByRole('link')).toHaveLength(6);
    expect(screen.getByRole('link', { name: /continue: lesson 6/i })).toBeInTheDocument();
  });

  it('Khmer shows the plan with the first lesson open', () => {
    useSettings.setState({ typingLang: 'km' });
    renderApp('/learn');
    expect(screen.queryByText(/khmer lessons are still being written/i)).toBeNull();
    expect(within(screen.getByRole('list')).queryAllByRole('link').length).toBeGreaterThan(0);
  });
});

describe('Lesson', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettings.setState({ uiLang: 'en', typingLang: 'en', showKeyboard: true, muted: true });
    useProgress.getState().reset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is a calm screen: no top menu, an Exit link, progress, keyboard', () => {
    renderApp(`/learn/en/${first.id}`);
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.getByRole('link', { name: /exit lesson/i })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: /lesson progress/i })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /on-screen keyboard/i })).toBeInTheDocument();
    expect(screen.getByText(/the cursor waits for the right key/i)).toBeInTheDocument();
  });

  // Types a whole lesson (~170 key presses through the app): slow under a parallel run.
  it(
    'waits on a wrong key (block mode), then finishes with stars and a next step',
    { timeout: 20_000 },
    () => {
      renderApp(`/learn/en/${first.id}`);
      const text = first.lines.join(' ');
      type('k'); // wrong: the cursor waits
      expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
      type(text);
      expect(screen.getByRole('heading', { name: 'Lesson done' })).toHaveFocus();
      // 1 wrong key out of text.length + 1 presses is still above 97%: three stars.
      expect(screen.getByRole('img', { name: '3 of 3 stars' })).toBeInTheDocument();
      const next = screen.getByRole('link', { name: 'Next lesson' });
      expect(next.getAttribute('href')).toBe(`/learn/en/${EN[1]?.id ?? ''}`);
      expect(useProgress.getState().lessons.en[first.id]).toMatchObject({
        stars: 3,
        completions: 1,
      });
    },
  );

  // Types a whole lesson (~170 key presses through the app): slow under a parallel run.
  it('below the pass mark offers Try again as the main button', { timeout: 20_000 }, () => {
    renderApp(`/learn/en/${first.id}`);
    const text = first.lines.join(' ');
    // Many wrong keys before the real text: accuracy falls under 85%.
    type('k'.repeat(Math.ceil(text.length / 4)));
    type(text);
    expect(screen.getByRole('heading', { name: 'Almost there' })).toBeInTheDocument();
    expect(screen.getByText(/get 85% accuracy to pass/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Next lesson' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
  });

  it('a locked lesson explains how to open it', () => {
    renderApp(`/learn/en/${EN[3]?.id ?? ''}`);
    expect(screen.getByRole('heading', { name: /this lesson is locked/i })).toBeInTheDocument();
  });

  it('the first Khmer lesson opens with its practice text', () => {
    renderApp(`/learn/km/${first.id}`);
    expect(screen.queryByRole('heading', { name: /isn't ready yet/i })).toBeNull();
    expect(screen.getByTestId('typing-text')).toBeInTheDocument();
  });

  it('an unknown lesson is a 404', () => {
    renderApp('/learn/en/nope');
    expect(screen.getByText(/this page is lost/i)).toBeInTheDocument();
  });
});

describe('Placement check', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettings.setState({ uiLang: 'en', typingLang: 'en', muted: true });
    useProgress.getState().reset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('a slow first try starts at Lesson 1', { timeout: 20_000 }, () => {
    renderApp('/learn/placement');
    type('the'); // whatever it is, very little typed in 30 s
    act(() => {
      vi.advanceTimersByTime(31_000);
    });
    expect(screen.getByRole('heading', { name: /your starting point/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start at Lesson 1' })).toBeInTheDocument();
    expect(useProgress.getState().placement.en).toBe(0);
  });
});
