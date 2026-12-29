import { useState } from 'react';
import { List, Lock, PenLine } from 'lucide-react';
import { useParams } from 'react-router';
import { findLesson, lessonsFor } from '../../content';
import { useT } from '../../i18n/useT';
import { isLang } from '../../lib/lang';
import { isUnlocked, useProgress } from '../../store/progress';
import { LinkButton } from '../../components/ui/Button';
import { NotFoundPage } from '../NotFoundPage';
import { LessonPlayer } from './LessonPlayer';

function Message({ icon: Icon, title, body }: { icon: typeof Lock; title: string; body: string }) {
  const t = useT();
  return (
    <section className="flex max-w-2xl flex-col gap-4 rounded-card bg-surface p-8">
      <h1 className="flex items-center gap-3 text-28 font-semibold">
        <Icon aria-hidden className="size-7" />
        {title}
      </h1>
      <p className="text-16 text-muted">{body}</p>
      <div>
        <LinkButton to="/learn" variant="primary" icon={List}>
          {t('lesson.back')}
        </LinkButton>
      </div>
    </section>
  );
}

/** /learn/:lang/:lessonId */
export function LessonPage() {
  const t = useT();
  const { lang, lessonId } = useParams();
  const progress = useProgress();
  // A new attempt remounts the player, which starts the lesson fresh.
  const [attempt, setAttempt] = useState(0);
  const found = isLang(lang) && lessonId ? findLesson(lang, lessonId) : null;
  if (!isLang(lang) || !found) return <NotFoundPage />;

  const { lesson, index } = found;
  const ids = lessonsFor(lang).map((l) => l.id);
  if (lesson.placeholder) {
    return (
      <Message icon={PenLine} title={t('lesson.notReady.title')} body={t('lesson.notReady.body')} />
    );
  }
  if (!isUnlocked(progress, lang, ids, index)) {
    return <Message icon={Lock} title={t('lesson.locked.title')} body={t('lesson.locked.body')} />;
  }
  return (
    <LessonPlayer
      key={`${lesson.id}-${String(attempt)}`}
      lang={lang}
      lesson={lesson}
      index={index}
      nextLessonId={ids[index + 1] ?? null}
      onRetry={() => {
        setAttempt((a) => a + 1);
      }}
    />
  );
}
