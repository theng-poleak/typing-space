import { X } from 'lucide-react';
import { memo } from 'react';
import { FINGERS, layoutFor, type Finger } from '../../layouts';
import { FUNCTION_KEYS, HOME_BUMPS, KEYBOARD_ROWS } from '../../layouts/keyboard';
import type { KeyHint } from '../../lib/keyHints';
import { useT } from '../../i18n/useT';
import type { TKey } from '../../i18n/translate';
import { capLabels } from './keyCaps';

type KbLang = 'en' | 'km';

interface OnScreenKeyboardProps {
  lang: KbLang;
  hint: KeyHint | null;
  /** Physical key last pressed by mistake: error border and a small ×. */
  wrongCode: string | null;
  /** Shorter keys and caption, for game screens that must fit without scrolling. */
  compact?: boolean;
}

/** Same stripe colour for the same finger on both hands (decisions.md #10). */
const FINGER_STRIPE: Record<Finger, string> = {
  L5: 'bg-finger-little',
  R5: 'bg-finger-little',
  L4: 'bg-finger-ring',
  R4: 'bg-finger-ring',
  L3: 'bg-finger-middle',
  R3: 'bg-finger-middle',
  L2: 'bg-finger-index',
  R2: 'bg-finger-index',
  thumb: 'bg-finger-thumb',
};

const FINGER_NAME: Record<Finger, TKey> = {
  L5: 'finger.L5',
  L4: 'finger.L4',
  L3: 'finger.L3',
  L2: 'finger.L2',
  R2: 'finger.R2',
  R3: 'finger.R3',
  R4: 'finger.R4',
  R5: 'finger.R5',
  thumb: 'finger.thumb',
};

const FUNCTION_LABEL: Record<string, TKey> = {
  Backspace: 'keyboard.backspace',
  Tab: 'keyboard.tab',
  CapsLock: 'keyboard.caps',
  Enter: 'keyboard.enter',
  ShiftLeft: 'keyboard.shift',
  ShiftRight: 'keyboard.shift',
  Space: 'keyboard.space',
};

const fontFor = (lang: KbLang) => (lang === 'km' ? 'font-typing-km' : 'font-typing-en');

interface KeyCapProps {
  code: string;
  width: number;
  lang: KbLang;
  next: boolean;
  wrong: boolean;
  compact: boolean;
}

const KeyCap = memo(function KeyCap({ code, width, lang, next, wrong, compact }: KeyCapProps) {
  const t = useT();
  const fnLabel = FUNCTION_KEYS.has(code) ? FUNCTION_LABEL[code] : undefined;
  const labels = capLabels(layoutFor(lang)[code], lang);
  const finger = FINGERS[code];
  let face = 'bg-surface text-text border-transparent';
  if (next) face = 'bg-primary text-on-primary border-primary';
  else if (wrong) face = 'bg-surface text-text border-error';
  return (
    <div
      data-code={code}
      data-next={next || undefined}
      data-wrong={wrong || undefined}
      style={{ flexGrow: width, flexBasis: 0 }}
      className={`relative flex min-w-0 items-center justify-center overflow-hidden rounded-key border-2 ${
        compact ? 'h-9 md:h-10' : 'h-11 md:h-13'
      } ${face}`}
    >
      {fnLabel ? (
        <span className="truncate px-1 text-14 font-semibold">{t(fnLabel)}</span>
      ) : (
        <span className={`text-20 ${fontFor(lang)}`}>{labels.main}</span>
      )}
      {!fnLabel && labels.corner ? (
        <span className={`absolute top-0.5 left-1.5 text-14 leading-none ${fontFor(lang)}`}>
          {labels.corner}
        </span>
      ) : null}
      {HOME_BUMPS.has(code) ? (
        <span className="absolute bottom-2.5 h-0.5 w-3 rounded-key bg-current" />
      ) : null}
      {wrong && !next ? (
        <X aria-hidden className="absolute top-0.5 right-0.5 size-3.5 text-error" strokeWidth={3} />
      ) : null}
      {finger ? (
        <span className={`absolute inset-x-0 bottom-0 h-1 ${FINGER_STRIPE[finger]}`} />
      ) : null}
    </div>
  );
});

function NextKeyCaption({
  lang,
  hint,
  compact,
}: {
  lang: KbLang;
  hint: KeyHint | null;
  compact: boolean;
}) {
  const t = useT();
  let text = '';
  if (hint) {
    const key =
      hint.code === 'Space'
        ? t('keyboard.space')
        : capLabels(layoutFor(lang)[hint.code], lang).main;
    const finger = t(FINGER_NAME[hint.finger ?? 'thumb']);
    text = t(hint.shift ? 'keyboard.nextShift' : 'keyboard.next', { key, finger });
  }
  return (
    <p
      aria-live="polite"
      className={`text-center text-muted ${compact ? 'mt-1 min-h-6 text-14' : 'mt-3 min-h-7 text-16'}`}
    >
      {text}
    </p>
  );
}

/**
 * Picture of the keyboard: the next key (and the Shift key to hold, when needed) fills with
 * primary; a wrong key gets an error border and a small ×. Nothing moves or animates.
 * Screen readers get the next key as one sentence instead of 60 keys.
 */
export const OnScreenKeyboard = memo(function OnScreenKeyboard({
  lang,
  hint,
  wrongCode,
  compact = false,
}: OnScreenKeyboardProps) {
  const t = useT();
  const nextCodes = new Set<string>();
  if (hint) {
    nextCodes.add(hint.code);
    if (hint.shiftCode) nextCodes.add(hint.shiftCode);
  }
  const lastRow = KEYBOARD_ROWS.length - 1;
  return (
    <section aria-label={t('keyboard.label')} className="mx-auto w-full max-w-[var(--typing-max)]">
      <div
        aria-hidden
        data-testid="keyboard"
        className={`flex flex-col select-none ${compact ? 'gap-1' : 'gap-1.5'}`}
      >
        {KEYBOARD_ROWS.map((row, r) => (
          <div key={r} className={`flex ${compact ? 'gap-1' : 'gap-1.5'}`}>
            {r === lastRow ? <div style={{ flexGrow: 4.375, flexBasis: 0 }} /> : null}
            {row.map((slot) => (
              <KeyCap
                key={slot.code}
                code={slot.code}
                width={slot.width ?? 1}
                lang={lang}
                next={nextCodes.has(slot.code)}
                wrong={slot.code === wrongCode}
                compact={compact}
              />
            ))}
            {r === lastRow ? <div style={{ flexGrow: 4.375, flexBasis: 0 }} /> : null}
          </div>
        ))}
      </div>
      <NextKeyCaption lang={lang} hint={hint} compact={compact} />
    </section>
  );
});
