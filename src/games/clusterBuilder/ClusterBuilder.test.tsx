import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { useSettings } from '../../store/settings';
import { useProgress } from '../../store/progress';
import { toCodePoints } from '../../engine';
import { REVERSE } from '../../components/typing/inputSetup';
import { CLUSTERS } from './logic';

const typingArea = () => screen.getByRole('textbox', { name: /typing area/i });

function wait(ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    act(() => {
      vi.advanceTimersByTime(Math.min(100, left));
    });
  }
}
/** Press the physical NiDA keys for one character. */
function pressChar(ch: string) {
  const press = REVERSE.km.get(ch);
  if (!press) throw new Error(`no key for ${ch}`);
  fireEvent.keyDown(typingArea(), { key: '?', code: press.code, shiftKey: press.shift });
}
const target = () => screen.getByTestId('cluster-target').textContent;

describe('Cluster Builder', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // English typing language on purpose: the game is always Khmer with built-in NiDA.
    useSettings.setState({ uiLang: 'en', typingLang: 'en', khmerInput: 'nida', muted: true });
    useProgress.getState().reset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('builds a cluster piece by piece; a wrong key waits', { timeout: 30_000 }, () => {
    renderApp('/play/cluster-builder');
    expect(screen.getByRole('button', { name: 'Stacks' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(3000);
    const first = target();
    const chars = toCodePoints(first);
    pressChar(chars[0] ?? '');
    expect(document.querySelectorAll('[data-piece="placed"]')).toHaveLength(1);
    expect(screen.getByTestId('cluster-built')).toHaveTextContent(chars[0] ?? '');
    // A consonant that is not next: nothing moves on.
    fireEvent.keyDown(typingArea(), { key: '?', code: 'KeyZ' });
    expect(document.querySelectorAll('[data-piece="placed"]')).toHaveLength(1);
    for (const ch of chars.slice(1)) pressChar(ch);
    expect(screen.getByText(`Cluster 2 of ${String(CLUSTERS)}`)).toBeInTheDocument();
  });

  it('after 10 clusters shows the time and saves the best', { timeout: 30_000 }, () => {
    renderApp('/play/cluster-builder');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(3000);
    for (let i = 0; i < CLUSTERS; i += 1) {
      for (const ch of toCodePoints(target())) pressChar(ch);
    }
    expect(screen.getByText('New best!')).toBeInTheDocument();
    expect(screen.getByText('seconds for 10 clusters')).toBeInTheDocument();
    expect(useProgress.getState().games.clusterBuilder?.plays).toBe(1);
  });
});
