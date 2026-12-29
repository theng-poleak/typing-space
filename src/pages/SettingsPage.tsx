import type { ReactNode } from 'react';
import { Keyboard, Moon, Palette, Sun, Volume2, VolumeX } from 'lucide-react';
import { useT } from '../i18n/useT';
import { playSound } from '../lib/sound';
import { useSettings } from '../store/settings';
import { storage } from '../store/storage';
import { Segmented } from '../components/ui/Segmented';
import { TypingLanguageSwitch, UiLanguageSwitch } from '../components/LanguageSwitches';
import { KhmerInputSwitch } from '../components/KhmerInputSwitch';

function Row({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <li className="flex flex-col gap-2 border-b border-border py-5 last:border-b-0">
      {children}
      {hint && <p className="text-14 text-muted">{hint}</p>}
    </li>
  );
}

export function SettingsPage() {
  const t = useT();
  const { theme, setTheme, muted, toggleMuted, showKeyboard, setShowKeyboard } = useSettings();

  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <h1 className="display text-64">{t('settings.title')}</h1>
      <ul className="rounded-card bg-surface px-6">
        <Row hint={t('settings.uiLanguageHint')}>
          <UiLanguageSwitch />
        </Row>
        <Row hint={t('settings.typingLanguageHint')}>
          <TypingLanguageSwitch />
        </Row>
        <Row hint={t('settings.khmerInputHint')}>
          <KhmerInputSwitch />
        </Row>
        <Row>
          <Segmented
            label={t('settings.theme')}
            icon={Palette}
            value={theme}
            options={[
              { value: 'dark', label: t('settings.themeDark'), icon: Moon },
              { value: 'light', label: t('settings.themeLight'), icon: Sun },
            ]}
            onChange={setTheme}
          />
        </Row>
        <Row>
          <Segmented
            label={t('settings.sound')}
            icon={muted ? VolumeX : Volume2}
            value={muted ? 'off' : 'on'}
            options={[
              { value: 'off', label: t('settings.off'), icon: VolumeX },
              { value: 'on', label: t('settings.on'), icon: Volume2 },
            ]}
            onChange={(v) => {
              if ((v === 'off') !== muted) {
                toggleMuted();
                if (v === 'on') playSound('on', false);
              }
            }}
          />
        </Row>
        <Row hint={t('settings.keyboardHint')}>
          <Segmented
            label={t('settings.keyboard')}
            icon={Keyboard}
            value={showKeyboard ? 'show' : 'hide'}
            options={[
              { value: 'show', label: t('settings.show') },
              { value: 'hide', label: t('settings.hide') },
            ]}
            onChange={(v) => {
              setShowKeyboard(v === 'show');
            }}
          />
        </Row>
      </ul>
      {!storage.persistent && <p className="text-16 text-muted">{t('settings.notSaved')}</p>}
    </section>
  );
}
