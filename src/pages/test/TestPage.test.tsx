import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { useSettings } from '../../store/settings';

function typingArea() {
  return screen.getByRole('textbox', { name: /typing area/i });
}

function targetText(): string {
  const id = typingArea().getAttribute('aria-describedby') ?? '';
  return document.getElementById(id)?.textContent ?? '';
}

/** Press keys one by one, `stepMs` apart. */
function press(chars: string, stepMs = 200) {
  for (const key of chars) {
    act(() => {
      vi.advanceTimersByTime(stepMs);
    });
    fireEvent.keyDown(typingArea(), { key, code: key === ' ' ? 'Space' : `Key${key}` });
  }
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('Speed Test page', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettings.setState({ uiLang: 'en', typingLang: 'en', muted: false });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs a 15 second test and shows the result', () => {
    renderApp('/test');
    fireEvent.click(screen.getByRole('button', { name: '15 sec' }));
    expect(screen.getByText(/start typing to begin/i)).toBeInTheDocument();

    const text = targetText();
    press(text.slice(0, 20)); // 20 correct characters, 200 ms apart
    press('#'); // one mistake
    wait(15_000);

    expect(screen.getByRole('heading', { name: /time's up/i })).toHaveFocus();
    // The test lasts the full 15 s: (20 / 5) / 0.25 min = 16 WPM.
    expect(screen.getByText('16')).toBeInTheDocument();
    expect(screen.getByText('20 of 21 letters right')).toBeInTheDocument();
    expect(screen.getByText('15 sec', { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText('1 mistake. Try the', { exact: false })).toBeInTheDocument();
    expect(screen.getByText(/keys to practise/i)).toBeInTheDocument();
  });

  it('pauses when the window loses focus; the next key resumes without typing', () => {
    renderApp('/test');
    const text = targetText();
    press(text.slice(0, 3));
    fireEvent.blur(window);
    expect(screen.getByText('Paused')).toBeInTheDocument();
    expect(screen.getByText(/press any key to keep going/i)).toBeInTheDocument();

    const timeLeft = () => screen.getByText('Time left').nextElementSibling?.textContent;
    const before = timeLeft();
    wait(10_000);
    expect(timeLeft()).toBe(before); // the clock is stopped

    fireEvent.keyDown(typingArea(), { key: 'z', code: 'KeyZ' });
    expect(screen.queryByText('Paused')).not.toBeInTheDocument();
    // The resume key was not typed: typing the next correct letter still works.
    press(text.slice(3, 4));
    wait(30_000);
    expect(screen.getByText('4 of 4 letters right')).toBeInTheDocument();
  });

  it('"Start over" on the pause screen starts a fresh test', () => {
    renderApp('/test');
    press(targetText().slice(0, 3));
    fireEvent.blur(window);
    fireEvent.click(screen.getByRole('button', { name: /start over/i }));
    expect(screen.queryByText('Paused')).not.toBeInTheDocument();
    expect(screen.getByText(/start typing to begin/i)).toBeInTheDocument();
  });

  it('switches to the QWERTY map when the keyboard types Khmer, and says so', () => {
    renderApp('/test');
    const text = targetText();
    const first = text[0] ?? 'T';
    expect(screen.queryByText(/set to another language/i)).not.toBeInTheDocument();
    // A Khmer layout is active: the physical key for the first letter types Khmer.
    const code = `Key${first.toUpperCase()}`;
    fireEvent.keyDown(typingArea(), { key: 'ក', code, shiftKey: first !== first.toLowerCase() });
    expect(screen.getByText(/set to another language/i)).toBeInTheDocument();
    wait(30_000);
    expect(screen.getByText('1 of 1 letters right')).toBeInTheDocument();
  });

  it('ignores a held-down letter key (OS auto-repeat)', () => {
    renderApp('/test');
    const text = targetText();
    press(text.slice(0, 1));
    const key = text[1] ?? 'x';
    fireEvent.keyDown(typingArea(), { key, code: `Key${key}`, repeat: true });
    wait(30_000);
    expect(screen.getByText('1 of 1 letters right')).toBeInTheDocument();
  });

  it('does not pause before the first key', () => {
    renderApp('/test');
    fireEvent.blur(window);
    expect(screen.queryByText('Paused')).not.toBeInTheDocument();
  });

  it('blocks paste with a friendly message', () => {
    renderApp('/test');
    fireEvent.paste(typingArea());
    expect(screen.getByRole('status')).toHaveTextContent(/pasting is turned off/i);
    wait(3500);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('Enter on the result starts a new test (after a short grace period)', () => {
    renderApp('/test');
    fireEvent.click(screen.getByRole('button', { name: '15 sec' }));
    press(targetText().slice(0, 2));
    wait(15_000);
    fireEvent.keyDown(window, { key: 'Enter' }); // too soon: ignored
    expect(screen.getByRole('heading', { name: /time's up/i })).toBeInTheDocument();
    wait(1000);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.queryByRole('heading', { name: /time's up/i })).not.toBeInTheDocument();
    expect(typingArea()).toBeInTheDocument();
  });

  it('shows a friendly notice when the typing language is Khmer', () => {
    useSettings.setState({ typingLang: 'km' });
    renderApp('/test');
    expect(screen.getByText(/khmer test is coming soon/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /type in english/i }));
    expect(useSettings.getState().typingLang).toBe('en');
    expect(typingArea()).toBeInTheDocument();
  });
});
