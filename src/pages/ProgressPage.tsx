import { useState } from 'react';
import { ArrowRight, Gauge, Map as MapIcon, Trash2 } from 'lucide-react';
import { useT } from '../i18n/useT';
import { lessonsFor } from '../content';
import { LANGS, type Lang } from '../lib/lang';
import { formatPercent, roundStat } from '../lib/scoring';
import { useProgress, type TestRecord } from '../store/progress';
import { useSettings } from '../store/settings';
import { storage } from '../store/storage';
import { Button, LinkButton } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { LevelStreak } from '../components/LevelStreak';
import { Segmented } from '../components/ui/Segmented';
import { BestChart } from './progress/BestChart';
import { MissHeatmap } from './progress/MissHeatmap';

const RECENT = 10;

function speedText(t: ReturnType<typeof useT>, lang: Lang, speed: number): string {
  return t(lang === 'km' ? 'lessonResult.kpm' : 'lessonResult.wpm', { n: roundStat(speed) });
}

function LessonSummary({ lang }: { lang: Lang }) {
  const t = useT();
  const records = useProgress((p) => p.lessons[lang]);
  const lessons = lessonsFor(lang);
  if (lessons.every((l) => l.placeholder)) return null;
  const done = lessons.filter((l) => (records[l.id]?.stars ?? 0) > 0).length;
  const stars = lessons.reduce((sum, l) => sum + (records[l.id]?.stars ?? 0), 0);
  return (
    <div className="flex flex-col gap-3 rounded-card bg-surface p-6">
      <h3 className="text-20 font-semibold">{t(`lang.${lang}`)}</h3>
      <p className="text-16">{t('progress.passed', { done, total: lessons.length })}</p>
      <ProgressBar value={(done / lessons.length) * 100} label={t('progress.lessonsBar')} />
      <p className="text-14 text-muted">
        {t('progress.starsTotal', { n: stars, max: lessons.length * 3 })}
      </p>
    </div>
  );
}

function TestTable({ tests }: { tests: readonly TestRecord[] }) {
  const t = useT();
  const uiLang = useSettings((s) => s.uiLang);
  const date = new Intl.DateTimeFormat(uiLang === 'km' ? 'km-KH' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[32rem] text-left text-16">
        <caption className="pb-3 text-left text-20 font-semibold">{t('progress.recent')}</caption>
        <thead className="text-14 text-muted">
          <tr>
            <th scope="col" className="py-2 font-normal">
              {t('progress.date')}
            </th>
            <th scope="col" className="py-2 font-normal">
              {t('progress.language')}
            </th>
            <th scope="col" className="py-2 font-normal">
              {t('progress.time')}
            </th>
            <th scope="col" className="py-2 font-normal">
              {t('progress.speed')}
            </th>
            <th scope="col" className="py-2 font-normal">
              {t('progress.accuracy')}
            </th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {tests.slice(0, RECENT).map((test) => (
            <tr key={`${String(test.at)}-${test.lang}`} className="border-t border-border">
              <td className="py-2">{date.format(test.at)}</td>
              <td className="py-2">{t(`lang.${test.lang}`)}</td>
              <td className="py-2">{t('result.seconds', { n: test.duration })}</td>
              <td className="py-2">{speedText(t, test.lang, test.speed)}</td>
              <td className="py-2">{formatPercent(test.accuracy)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The personal-best chart and the missed-keys map, for one language at a time. */
function Charts() {
  const t = useT();
  const typingLang = useSettings((s) => s.typingLang);
  const tests = useProgress((p) => p.tests);
  const [lang, setLang] = useState<Lang>(typingLang);
  return (
    <section aria-labelledby="p-charts" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="p-charts" className="text-28 font-semibold">
          {t('progress.charts')}
        </h2>
        <Segmented
          label={t('progress.chartLang')}
          value={lang}
          options={LANGS.map((l) => ({ value: l, label: t(`lang.${l}`), lang: l }))}
          onChange={setLang}
        />
      </div>
      <BestChart lang={lang} tests={tests} />
      <MissHeatmap lang={lang} />
    </section>
  );
}

function ClearProgress() {
  const t = useT();
  const reset = useProgress((p) => p.reset);
  const [step, setStep] = useState<'idle' | 'confirm' | 'cleared'>('idle');
  return (
    <section className="flex flex-col gap-3 border-t border-border pt-8">
      {step === 'confirm' ? (
        <div role="alertdialog" aria-labelledby="clear-q" className="flex flex-col gap-3">
          <p id="clear-q" className="text-16">
            {t('progress.clearConfirm')}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              icon={Trash2}
              onClick={() => {
                reset();
                setStep('cleared');
              }}
            >
              {t('progress.clearYes')}
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                setStep('idle');
              }}
            >
              {t('progress.clearNo')}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button
            variant="quiet"
            icon={Trash2}
            onClick={() => {
              setStep('confirm');
            }}
          >
            {t('progress.clear')}
          </Button>
        </div>
      )}
      <p role="status" className="text-14 text-muted">
        {step === 'cleared' ? t('progress.cleared') : ''}
      </p>
    </section>
  );
}

export function ProgressPage() {
  const t = useT();
  const tests = useProgress((p) => p.tests);
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="display text-64">{t('progress.title')}</h1>
        <p className="text-20 text-muted">{t('progress.intro')}</p>
        {!storage.persistent && <p className="text-16 text-error">{t('settings.notSaved')}</p>}
      </header>

      <section aria-labelledby="p-level" className="flex flex-col gap-4">
        <h2 id="p-level" className="text-28 font-semibold">
          {t('progress.level')}
        </h2>
        <LevelStreak />
        <div>
          <LinkButton to="/journey" icon={MapIcon}>
            {t('progress.journey')}
          </LinkButton>
        </div>
      </section>

      <section aria-labelledby="p-lessons" className="flex flex-col gap-4">
        <h2 id="p-lessons" className="text-28 font-semibold">
          {t('progress.lessons')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {LANGS.map((lang) => (
            <LessonSummary key={lang} lang={lang} />
          ))}
        </div>
        <div>
          <LinkButton to="/learn" variant="primary" icon={ArrowRight}>
            {t('progress.continue')}
          </LinkButton>
        </div>
      </section>

      <section aria-labelledby="p-tests" className="flex flex-col gap-4">
        <h2 id="p-tests" className="text-28 font-semibold">
          {t('progress.tests')}
        </h2>
        {tests.length === 0 ? (
          <div className="flex flex-wrap items-center gap-4">
            <p className="text-16 text-muted">{t('progress.noTests')}</p>
            <LinkButton to="/test" icon={Gauge}>
              {t('progress.takeTest')}
            </LinkButton>
          </div>
        ) : (
          <>
            <dl className="flex flex-wrap gap-x-10 gap-y-3 text-20">
              {LANGS.map((lang) => {
                const mine = tests.filter((x) => x.lang === lang);
                if (mine.length === 0) return null;
                const best = Math.max(...mine.map((x) => x.speed));
                return (
                  <div key={lang} className="flex items-baseline gap-2">
                    <dt className="text-muted">
                      {t('progress.best')} ({t(`lang.${lang}`)})
                    </dt>
                    <dd className="font-semibold tabular-nums">{speedText(t, lang, best)}</dd>
                  </div>
                );
              })}
            </dl>
            <TestTable tests={tests} />
          </>
        )}
      </section>

      <Charts />

      <ClearProgress />
    </div>
  );
}
