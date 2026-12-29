import { beforeEach, describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../test/renderApp';
import { DEFAULT_SETTINGS, useSettings } from '../store/settings';

describe('Settings page', () => {
  beforeEach(() => {
    useSettings.setState(DEFAULT_SETTINGS);
  });

  it('changes theme, sound and on-screen keyboard', async () => {
    const user = userEvent.setup();
    renderApp('/settings');
    const main = screen.getByRole('main');

    await user.click(within(main).getByRole('button', { name: /light/i }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('img', { name: 'Zero Startup' })).toHaveAttribute(
      'src',
      '/brand/zero-startup-light-one-line.svg',
    );

    const sound = within(main).getByRole('group', { name: /^sound$/i });
    await user.click(within(sound).getByRole('button', { name: /on/i }));
    expect(useSettings.getState().muted).toBe(false);

    const keyboard = within(main).getByRole('group', { name: /on-screen keyboard/i });
    await user.click(within(keyboard).getByRole('button', { name: /hide/i }));
    expect(useSettings.getState().showKeyboard).toBe(false);
  });

  it('has both language switches', () => {
    renderApp('/settings');
    const main = screen.getByRole('main');
    expect(within(main).getByRole('group', { name: /read in/i })).toBeInTheDocument();
    expect(within(main).getByRole('group', { name: /type in/i })).toBeInTheDocument();
  });
});
