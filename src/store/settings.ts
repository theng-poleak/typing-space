import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Lang } from '../lib/lang';
import { storage } from './storage';

export type Theme = 'dark' | 'light';

export interface SettingsState {
  /** Language of the words on screen (globe icon). */
  uiLang: Lang;
  /** Language the player practises typing (keyboard icon). */
  typingLang: Lang;
  theme: Theme;
  /** Sound is off until the player turns it on. */
  muted: boolean;
  /** Show the on-screen keyboard under the typing text. */
  showKeyboard: boolean;
  setUiLang: (lang: Lang) => void;
  setTypingLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
  toggleMuted: () => void;
  setShowKeyboard: (show: boolean) => void;
}

export const DEFAULT_SETTINGS = {
  uiLang: 'en',
  typingLang: 'en',
  theme: 'dark',
  muted: true,
  showKeyboard: true,
} as const satisfies Partial<SettingsState>;

export const SETTINGS_KEY = 'typingspace.settings';

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setUiLang: (uiLang) => {
        set({ uiLang });
      },
      setTypingLang: (typingLang) => {
        set({ typingLang });
      },
      setTheme: (theme) => {
        set({ theme });
      },
      toggleMuted: () => {
        set((s) => ({ muted: !s.muted }));
      },
      setShowKeyboard: (showKeyboard) => {
        set({ showKeyboard });
      },
    }),
    {
      name: SETTINGS_KEY,
      version: 2,
      storage: createJSONStorage(() => storage),
      partialize: ({ uiLang, typingLang, theme, muted, showKeyboard }) => ({
        uiLang,
        typingLang,
        theme,
        muted,
        showKeyboard,
      }),
      // v1 had sound on by default; v2 starts muted and adds theme + keyboard settings.
      migrate: (persisted) => ({ ...DEFAULT_SETTINGS, ...(persisted as object), muted: true }),
    },
  ),
);
