import { beforeEach, describe, expect, it } from 'vitest';
import { useSettings } from './settings';

describe('settings store', () => {
  beforeEach(() => {
    useSettings.setState({ uiLang: 'en', typingLang: 'en', muted: false });
  });

  it('keeps UI language and typing language separate', () => {
    useSettings.getState().setUiLang('km');
    expect(useSettings.getState()).toMatchObject({ uiLang: 'km', typingLang: 'en' });
    useSettings.getState().setTypingLang('km');
    useSettings.getState().setUiLang('en');
    expect(useSettings.getState()).toMatchObject({ uiLang: 'en', typingLang: 'km' });
  });

  it('toggles mute and saves settings to localStorage', () => {
    useSettings.getState().toggleMuted();
    expect(useSettings.getState().muted).toBe(true);
    const saved = JSON.parse(localStorage.getItem('typingspace.settings') ?? '{}') as {
      state: unknown;
    };
    expect(saved.state).toEqual({ uiLang: 'en', typingLang: 'en', muted: true });
  });
});
