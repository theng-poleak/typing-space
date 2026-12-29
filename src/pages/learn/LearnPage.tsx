import { ArrowRight, Gauge, Lock } from 'lucide-react';
import { Link } from 'react-router';
import { useT } from '../../i18n/useT';
import { useSettings } from '../../store/settings';
import { currentLessonIndex, isUnlocked, useProgress } from '../../store/progress';
import { lessonsFor } from '../../content';
import { PASS_ACCURACY } from '../../lib/lessonScore';
import { formatPercent, roundStat } from '../../lib/scoring';
import { LinkButton } from '../../components/ui/Button';
import { Stars } from './Stars';
import { lessonSubtitle } from './lessonLabels';

const CARD = 'flex h-full min-h-28 flex-col gap-2 rounded-card border-2 p-5';

export function LearnPage() {
  const t = useT();
  const lang = useSettings((s) => s.typingLang);
  const progress = useProgress();
  const lessons = lessonsFor(lang);
  const ids = lessons.map((l) => l.id);
  const current = currentLessonIndex(progress, lang, ids);
  const currentLesson = lessons[current];
  const placeholder = lessons.every((l) => l.placeholder);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="display text-64">{t('learn.title')}</h1>
        <p className="max-w-2xl text-20 text-muted">{t('learn.intro', { n: PASS_ACCURACY })}</p>
      </header>

      {placeholder ? (
        <p className="rounded-card bg-surface p-6 text-16">{t('learn.khmerPlaceholder')}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-6">
          {currentLesson && (
            <LinkButton
              to={`/learn/${lang}/${currentLesson.id}`}
              variant="primary"
              size="lg"
              icon={ArrowRight}
            >
              {t('learn.continue', { n: current + 1 })}
            </LinkButton>
          )}
          {lang === 'en' && (
            <div className="flex flex-col gap-1">
              <p className="text-16 font-semibold">{t('learn.placementTitle')}</p>
              <p className="text-14 text-muted">{t('learn.placementBody')}</p>
              <Link
                to="/learn/placement"
                className="inline-flex min-h-11 items-center gap-2 text-16 text-link underline"
              >
                <Gauge aria-hidden className="size-5" />
                {t('learn.placementCta')}
              </Link>
            </div>
          )}
        </div>
      )}

      <section aria-labelledby="lesson-list" className="flex flex-col gap-3">
        <h2 id="lesson-list" className="text-28 font-semibold">
          {t('learn.list')}
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lessons.map((lesson, i) => {
            const open = !placeholder && isUnlocked(progress, lang, ids, i);
            const record = progress.lessons[lang][lesson.id];
            const body = (
              <>
                <span className="flex items-center justify-between gap-2">
                  <span className="text-16 font-semibold">{t('learn.lesson', { n: i + 1 })}</span>
                  {open ? (
                    <Stars n={record?.stars ?? 0} />
                  ) : (
                    <span className="inline-flex items-center gap-1 text-14 text-muted">
                      <Lock aria-hidden className="size-4" />
                      {t('learn.locked')}
                    </span>
                  )}
                </span>
                <span lang={lang} className="text-20">
                  {lessonSubtitle(t, lang, lesson)}
                </span>
                {record && (
                  <span className="text-14 text-muted">
                    {t('learn.best', {
                      speed: t(lang === 'km' ? 'lessonResult.kpm' : 'lessonResult.wpm', {
                        n: roundStat(record.bestSpeed),
                      }),
                      accuracy: formatPercent(record.bestAccuracy),
                    })}
                  </span>
                )}
              </>
            );
            return (
              <li key={lesson.id} aria-current={i === current && open ? 'step' : undefined}>
                {open ? (
                  <Link
                    to={`/learn/${lang}/${lesson.id}`}
                    className={`${CARD} bg-surface ${i === current ? 'border-primary' : 'border-transparent hover:border-control'}`}
                  >
                    {body}
                  </Link>
                ) : (
                  <div className={`${CARD} border-border text-muted`}>{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
