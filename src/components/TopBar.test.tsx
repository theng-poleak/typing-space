import { beforeEach, describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../test/renderApp';
import { DEFAULT_SETTINGS, useSettings } from '../store/settings';

describe('TopBar, layout and routing', () => {
  beforeEach(() => {
    useSettings.setState(DEFAULT_SETTINGS);
  });

  it('home has the product name, one sentence and one main button to start typing', () => {
    renderApp('/');
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1 })).toHaveTextContent('TypingSpace');
    expect(within(main).getByRole('link', { name: /start typing/i })).toHaveAttribute(
      'href',
      '/test',
    );
  });

  it('the bar has the typing language; the screen language is in Settings only', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const bar = screen.getByRole('banner');
    expect(within(bar).queryByRole('group', { name: /read in/i })).toBeNull();
    const typing = within(bar).getByRole('group', { name: /type in/i });

    await user.click(within(typing).getByRole('button', { name: 'ខ្មែរ' }));
    expect(useSettings.getState()).toMatchObject({ uiLang: 'en', typingLang: 'km' });
    expect(within(typing).getByRole('button', { name: 'ខ្មែរ' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(bar).getByRole('link', { name: /settings/i }));
    const ui = screen.getByRole('group', { name: /read in/i });
    await user.click(within(ui).getByRole('button', { name: 'ខ្មែរ' }));
    expect(useSettings.getState()).toMatchObject({ uiLang: 'km', typingLang: 'km' });
    expect(document.documentElement.lang).toBe('km');
  });

  it('sound starts off and can be turned on', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const button = screen.getByRole('button', { name: /sound off/i });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.click(button);
    expect(screen.getByRole('button', { name: /sound on/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('uses the dark theme by default and the matching Zero Startup logo', () => {
    renderApp('/');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('img', { name: 'Zero Startup' })).toHaveAttribute(
      'src',
      '/brand/zero-startup-dark-one-line.svg',
    );
    expect(screen.getByText('A Zero Startup project')).toBeInTheDocument();
  });

  it('shows a friendly page for unknown URLs', () => {
    renderApp('/nowhere');
    expect(screen.getByRole('heading', { name: /lost/i })).toBeInTheDocument();
  });
});
