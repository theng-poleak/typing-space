import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Lang } from '../lib/lang';
import { storage } from './storage';

export type Theme = 'dark' | 'light';
/**
 * How Khmer keys are read: 'nida' = built-in NiDA map from the physical key (works with any
 * computer layout); 'system' = the text the computer's own Khmer keyboard types.
 */
export type KhmerInput = 'nida' | 'system';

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
  khmerInput: KhmerInput;
  setUiLang: (lang: Lang) => void;
  setTypingLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
  toggleMuted: () => void;
  setShowKeyboard: (show: boolean) => void;
  setKhmerInput: (mode: KhmerInput) => void;
}

export const DEFAULT_SETTINGS = {
  uiLang: 'en',
  typingLang: 'en',
  theme: 'dark',
  muted: true,
  showKeyboard: true,
  khmerInput: 'nida',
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
      setKhmerInput: (khmerInput) => {
        set({ khmerInput });
      },
    }),
    {
      name: SETTINGS_KEY,
      version: 3,
      storage: createJSONStorage(() => storage),
      partialize: ({ uiLang, typingLang, theme, muted, showKeyboard, khmerInput }) => ({
        uiLang,
        typingLang,
        theme,
        muted,
        showKeyboard,
        khmerInput,
      }),
      // v1 had sound on by default; v2 starts muted and adds theme + keyboard settings;
      // v3 adds khmerInput (default NiDA).
      migrate: (persisted, version) => ({
        ...DEFAULT_SETTINGS,
        ...(persisted as object),
        ...(version < 2 ? { muted: true } : {}),
      }),
    },
  ),
);
