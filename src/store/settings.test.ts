import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_KEY, useSettings } from './settings';

describe('settings store', () => {
  beforeEach(() => {
    useSettings.setState(DEFAULT_SETTINGS);
  });

  it('starts dark, muted, English, with the on-screen keyboard shown', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      uiLang: 'en',
      typingLang: 'en',
      theme: 'dark',
      muted: true,
      showKeyboard: true,
      khmerInput: 'nida',
    });
  });

  it('keeps UI language and typing language separate', () => {
    useSettings.getState().setUiLang('km');
    expect(useSettings.getState()).toMatchObject({ uiLang: 'km', typingLang: 'en' });
    useSettings.getState().setTypingLang('km');
    useSettings.getState().setUiLang('en');
    expect(useSettings.getState()).toMatchObject({ uiLang: 'en', typingLang: 'km' });
  });

  it('saves every setting through the storage module', () => {
    const s = useSettings.getState();
    s.toggleMuted();
    s.setTheme('light');
    s.setShowKeyboard(false);
    s.setKhmerInput('system');
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as {
      state: unknown;
      version: number;
    };
    expect(saved.version).toBe(3);
    expect(saved.state).toEqual({
      uiLang: 'en',
      typingLang: 'en',
      theme: 'light',
      muted: false,
      showKeyboard: false,
      khmerInput: 'system',
    });
  });

  it('migrates v1 settings: keeps languages, turns sound off, adds new defaults', async () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ state: { uiLang: 'km', typingLang: 'km', muted: false }, version: 1 }),
    );
    await useSettings.persist.rehydrate();
    expect(useSettings.getState()).toMatchObject({
      uiLang: 'km',
      typingLang: 'km',
      muted: true,
      theme: 'dark',
      showKeyboard: true,
      khmerInput: 'nida',
    });
  });

  it('migrates v2 settings: keeps a sound choice, adds the Khmer input default', async () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ state: { muted: false, theme: 'light' }, version: 2 }),
    );
    await useSettings.persist.rehydrate();
    expect(useSettings.getState()).toMatchObject({
      muted: false,
      theme: 'light',
      khmerInput: 'nida',
    });
  });
});
