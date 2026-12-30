import { useMemo } from 'react';
import { zwspBreakPoints } from '../../lib/khmer';
import { nextKeyHint } from '../../lib/keyHints';
import type { Lang } from '../../lib/lang';
import { useSettings } from '../../store/settings';
import { OnScreenKeyboard } from '../../components/keyboard/OnScreenKeyboard';
import { REVERSE } from '../../components/typing/inputSetup';
import { TypingText } from '../../components/typing/TypingText';
import { wrongCodeOf, type SentenceRun } from './sentence';

/** The sentence and, when it is on, the on-screen keyboard with the next key. */
export function SentenceView({ run, lang }: { run: SentenceRun; lang: Lang }) {
  const showKeyboard = useSettings((s) => s.showKeyboard);
  const { session } = run;
  const breaks = useMemo(
    () => (lang === 'km' ? zwspBreakPoints(run.raw) : undefined),
    [lang, run.raw],
  );
  const hint = useMemo(
    () => nextKeyHint(session.target, session.position, REVERSE[lang]),
    [session.target, session.position, lang],
  );
  return (
    <div className="flex flex-col gap-6">
      <TypingText
        target={session.target}
        status={session.status}
        position={session.position}
        lang={lang}
        breaks={breaks}
        compact={showKeyboard}
      />
      {showKeyboard && (
        <OnScreenKeyboard lang={lang} hint={hint} wrongCode={wrongCodeOf(session, REVERSE[lang])} />
      )}
    </div>
  );
}
