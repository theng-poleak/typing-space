import { useT } from '../../i18n/useT';
import type { TKey } from '../../i18n/translate';
import { layoutFor } from '../../layouts';
import { FUNCTION_KEYS, KEYBOARD_ROWS } from '../../layouts/keyboard';
import { capLabels } from '../../components/keyboard/keyCaps';
import { REVERSE } from '../../components/typing/inputSetup';
import type { Lang } from '../../lib/lang';
import { heatLevel, missesByKey, topMissedKeys, type HeatLevel } from '../../lib/missMap';
import { useProgress } from '../../store/progress';

const FACE: Record<HeatLevel, string> = {
  0: 'bg-surface text-muted',
  1: 'bg-heat-1 text-heat-1-text',
  2: 'bg-heat-2 text-heat-2-text',
  3: 'bg-heat-3 text-heat-3-text',
  4: 'bg-heat-4 text-heat-4-text',
};

const FUNCTION_LABEL: Partial<Record<string, TKey>> = {
  Backspace: 'keyboard.backspace',
  Tab: 'keyboard.tab',
  CapsLock: 'keyboard.caps',
  Enter: 'keyboard.enter',
  ShiftLeft: 'keyboard.shift',
  ShiftRight: 'keyboard.shift',
  Space: 'keyboard.space',
};

const fontFor = (lang: Lang) => (lang === 'km' ? 'font-typing-km' : 'font-typing-en');

function useKeyName(lang: Lang) {
  const t = useT();
  return (code: string) => {
    const fn = FUNCTION_LABEL[code];
    return fn ? t(fn) : capLabels(layoutFor(lang)[code], lang).main;
  };
}

/**
 * The keyboard with each key shaded by how often it was the key to press when a wrong key
 * came instead (lessons and speed tests). One colour, four steps; the count is written on
 * the key and the most-missed keys are also listed as text, so colour is never the only cue.
 */
export function MissHeatmap({ lang }: { lang: Lang }) {
  const t = useT();
  const keyName = useKeyName(lang);
  const missed = useProgress((p) => p.missed[lang]);
  const byKey = missesByKey(missed, REVERSE[lang]);
  const top = topMissedKeys(byKey);
  const max = top[0]?.count ?? 0;
  const lastRow = KEYBOARD_ROWS.length - 1;

  return (
    <figure className="flex flex-col gap-4">
      <figcaption className="text-20 font-semibold">{t('progress.heatTitle')}</figcaption>
      {max === 0 ? (
        <p className="text-16 text-muted">{t('progress.heatNone')}</p>
      ) : (
        <>
          <p className="text-16 text-muted">{t('progress.heatIntro')}</p>
          <div
            aria-hidden="true"
            data-testid="heatmap"
            className="mx-auto flex w-full max-w-[var(--typing-max)] flex-col gap-1.5 select-none"
          >
            {KEYBOARD_ROWS.map((row, r) => (
              <div key={r} className="flex gap-1.5">
                {r === lastRow ? <div style={{ flexGrow: 4.375, flexBasis: 0 }} /> : null}
                {row.map((slot) => {
                  const count = byKey.get(slot.code) ?? 0;
                  const level = heatLevel(count, max);
                  const isFn = FUNCTION_KEYS.has(slot.code);
                  return (
                    <div
                      key={slot.code}
                      data-code={slot.code}
                      data-level={level}
                      title={
                        count > 0
                          ? t('progress.heatKey', { key: keyName(slot.code), n: count })
                          : undefined
                      }
                      style={{ flexGrow: slot.width ?? 1, flexBasis: 0 }}
                      className={`relative flex h-11 min-w-0 flex-col items-center justify-center overflow-hidden rounded-key md:h-13 ${FACE[level]}`}
                    >
                      <span
                        className={
                          isFn ? 'truncate px-1 text-14' : `text-16 leading-none ${fontFor(lang)}`
                        }
                      >
                        {keyName(slot.code)}
                      </span>
                      {count > 0 ? (
                        <span className="text-14 leading-none font-semibold tabular-nums">
                          {count}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
                {r === lastRow ? <div style={{ flexGrow: 4.375, flexBasis: 0 }} /> : null}
              </div>
            ))}
          </div>
          <div
            className="mx-auto flex w-full max-w-[var(--typing-max)] items-center gap-2 text-14 text-muted"
            aria-hidden="true"
          >
            {t('progress.heatFewer')}
            {([1, 2, 3, 4] as const).map((l) => (
              <span key={l} className={`h-3 w-6 rounded-key ${FACE[l]}`} />
            ))}
            {t('progress.heatMore')}
          </div>
          <div className="mx-auto w-full max-w-[var(--typing-max)]">
            <h4 className="pb-2 text-16 font-semibold">{t('progress.heatTop')}</h4>
            <ol className="flex flex-wrap gap-2">
              {top.map(({ code, count }) => (
                <li
                  key={code}
                  className="flex items-baseline gap-2 rounded-btn border border-border px-3 py-2 text-16"
                >
                  <span className={fontFor(lang)}>{keyName(code)}</span>
                  <span className="text-14 text-muted tabular-nums">
                    {t('progress.heatTimes', { n: count })}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
    </figure>
  );
}
