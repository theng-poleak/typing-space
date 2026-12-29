import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { renderApp } from '../../test/renderApp';
import { useSettings } from '../../store/settings';
import { playSound } from '../../lib/sound';

vi.mock('../../lib/sound', () => ({ playSound: vi.fn() }));

function press(key: string, code: string) {
  fireEvent.keyDown(screen.getByRole('textbox', { name: /typing area/i }), { key, code });
}

describe('key sound while typing', () => {
  beforeEach(() => {
    useSettings.setState({ uiLang: 'en', typingLang: 'en', muted: true });
  });
  afterEach(() => {
    vi.mocked(playSound).mockClear();
  });

  it('asks for the same key click on every key, right or wrong, passing the mute setting', () => {
    useSettings.setState({ muted: false });
    renderApp('/test');
    press('q', 'KeyQ');
    press('z', 'KeyZ');
    expect(vi.mocked(playSound).mock.calls).toEqual([
      ['key', false],
      ['key', false],
    ]);
  });

  it('passes muted = true while Sound is off (playSound then stays silent)', () => {
    renderApp('/test');
    press('q', 'KeyQ');
    expect(vi.mocked(playSound)).toHaveBeenCalledWith('key', true);
  });

  it('keys that type nothing make no click', () => {
    useSettings.setState({ muted: false });
    renderApp('/test');
    press('Shift', 'ShiftLeft');
    expect(vi.mocked(playSound)).not.toHaveBeenCalled();
  });
});
