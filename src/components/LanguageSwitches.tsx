import { Globe, Keyboard } from 'lucide-react';
import { useT } from '../i18n/useT';
import { useSettings } from '../store/settings';
import type { Lang } from '../lib/lang';
import { Segmented, type SegmentOption } from './ui/Segmented';

function useLangOptions(): SegmentOption<Lang>[] {
  const t = useT();
  return [
    { value: 'en', label: t('lang.en'), lang: 'en' },
    { value: 'km', label: t('lang.km'), lang: 'km' },
  ];
}

/** Globe = language of the screen. */
export function UiLanguageSwitch({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const uiLang = useSettings((s) => s.uiLang);
  const setUiLang = useSettings((s) => s.setUiLang);
  return (
    <Segmented
      label={t('settings.uiLanguage')}
      hint={t('settings.uiLanguageHint')}
      icon={Globe}
      value={uiLang}
      options={useLangOptions()}
      onChange={setUiLang}
      compact={compact}
    />
  );
}

/** Keyboard = language you practise. */
export function TypingLanguageSwitch({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const typingLang = useSettings((s) => s.typingLang);
  const setTypingLang = useSettings((s) => s.setTypingLang);
  return (
    <Segmented
      label={t('settings.typingLanguage')}
      hint={t('settings.typingLanguageHint')}
      icon={Keyboard}
      value={typingLang}
      options={useLangOptions()}
      onChange={setTypingLang}
      compact={compact}
    />
  );
}
