import type { ReactNode } from 'react';
import { Gauge, Keyboard, RotateCcw } from 'lucide-react';
import { useT } from '../../i18n/useT';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { GameTile } from '../../components/ui/GameTile';
import { TypingText } from '../../components/typing/TypingText';
import type { CharStatus } from '../../engine';
import { COLOR_TOKENS, SAMPLE_EN, SAMPLE_KM, THEMES, TYPE_SIZES } from './samples';
import { KeySamples } from './KeySamples';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="display text-40">{title}</h2>
      {children}
    </section>
  );
}

function Swatches() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {COLOR_TOKENS.map((token) => (
        <li key={token} className="flex items-center gap-3">
          <span
            className="size-10 shrink-0 rounded-key border border-control"
            style={{ background: `var(--${token})` }}
          />
          <code className="text-14 break-all">--{token}</code>
        </li>
      ))}
    </ul>
  );
}

const LETTERS = Array.from('typing here');
const LETTER_STATUS: CharStatus[] = LETTERS.map((_, i) =>
  i < 3 ? 'correct' : i === 3 ? 'incorrect' : i < 5 ? 'correct' : 'pending',
);

/** Every token and component, in both themes and both languages. Not linked from the app. */
export function StyleguidePage() {
  const t = useT();
  return (
    <div className="flex flex-col gap-16">
      <h1 className="display text-64">{t('styleguide.title')}</h1>

      <Section title={t('styleguide.colors')}>
        <div className="grid gap-4 lg:grid-cols-2">
          {THEMES.map((theme) => (
            <div key={theme} data-theme={theme} className="rounded-card bg-bg p-6 text-text">
              <p className="mb-4 font-semibold">
                {t(theme === 'dark' ? 'styleguide.dark' : 'styleguide.light')}
              </p>
              <Swatches />
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="primary" icon={Keyboard}>
                  {t('home.start')}
                </Button>
                <Button icon={RotateCcw}>{t('result.again')}</Button>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t('styleguide.type')}>
        <p lang="en" className="display text-64">
          TypingSpace
        </p>
        <p lang="km" className="display text-64">
          {SAMPLE_KM}
        </p>
        {TYPE_SIZES.map((size) => (
          <div key={size} className="flex flex-col gap-1 border-b border-border pb-3">
            <code className="text-14 text-muted">{`${size}px`}</code>
            <p lang="en" style={{ fontSize: size }}>
              {SAMPLE_EN}
            </p>
            <p lang="km" style={{ fontSize: size }}>
              {SAMPLE_KM}
            </p>
          </div>
        ))}
      </Section>

      <Section title={t('styleguide.buttons')}>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" icon={Keyboard}>
            {t('home.start')}
          </Button>
          <Button icon={Gauge}>{t('nav.test')}</Button>
          <Button variant="quiet" icon={RotateCcw}>
            {t('test.newTest')}
          </Button>
        </div>
      </Section>

      <Section title={t('styleguide.letters')}>
        <p className="text-14 text-muted">{t('styleguide.lettersHint')}</p>
        <div className="rounded-card bg-surface p-6">
          <TypingText target={LETTERS} status={LETTER_STATUS} position={5} lang="en" />
        </div>
      </Section>

      <Section title={t('styleguide.keys')}>
        <KeySamples />
      </Section>

      <Section title={t('styleguide.progress')}>
        <ProgressBar value={62} label={t('styleguide.progress')} />
      </Section>

      <Section title={t('styleguide.tiles')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <GameTile
            to="/play"
            name={t('game.keyGarden.name')}
            description={t('game.keyGarden.desc')}
            best={t('game.best', { n: 24 })}
          />
        </div>
      </Section>
    </div>
  );
}
