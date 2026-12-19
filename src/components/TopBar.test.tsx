import { beforeEach, describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../test/renderApp';
import { useSettings } from '../store/settings';

describe('TopBar and routing', () => {
  beforeEach(() => {
    useSettings.setState({ uiLang: 'en', typingLang: 'en', muted: false });
  });

  it('shows the home page with the four big buttons', () => {
    renderApp('/');
    const main = screen.getByRole('main');
    for (const name of [/learn/i, /play/i, /speed test/i, /progress/i]) {
      expect(within(main).getByRole('link', { name })).toBeInTheDocument();
    }
  });

  it('has separate switches for UI language and typing language', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const ui = screen.getByRole('group', { name: /read in/i });
    const typing = screen.getByRole('group', { name: /type in/i });

    await user.click(within(typing).getByRole('button', { name: 'ខ្មែរ' }));
    expect(useSettings.getState()).toMatchObject({ uiLang: 'en', typingLang: 'km' });
    expect(within(typing).getByRole('button', { name: 'ខ្មែរ' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(ui).getByRole('button', { name: 'ខ្មែរ' }));
    expect(useSettings.getState()).toMatchObject({ uiLang: 'km', typingLang: 'km' });
    expect(document.documentElement.lang).toBe('km');
  });

  it('toggles sound', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.click(screen.getByRole('button', { name: /sound on/i }));
    expect(screen.getByRole('button', { name: /sound off/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('shows a friendly page for unknown URLs', () => {
    renderApp('/nowhere');
    expect(screen.getByRole('heading', { name: /lost/i })).toBeInTheDocument();
  });
});
