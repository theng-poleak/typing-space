import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Lang } from '../lib/lang';

export interface SettingsState {
  /** Language of the words on screen (globe icon). */
  uiLang: Lang;
  /** Language the player practises typing (keyboard icon). */
  typingLang: Lang;
  muted: boolean;
  setUiLang: (lang: Lang) => void;
  setTypingLang: (lang: Lang) => void;
  toggleMuted: () => void;
}

/** Small settings only, so localStorage is fine. Progress goes to IndexedDB (Phase 3). */
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      uiLang: 'en',
      typingLang: 'en',
      muted: false,
      setUiLang: (uiLang) => {
        set({ uiLang });
      },
      setTypingLang: (typingLang) => {
        set({ typingLang });
      },
      toggleMuted: () => {
        set((s) => ({ muted: !s.muted }));
      },
    }),
    {
      name: 'typingspace.settings',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ uiLang, typingLang, muted }) => ({ uiLang, typingLang, muted }),
    },
  ),
);
