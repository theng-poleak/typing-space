import { Check, Flag, Gamepad2, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { lessonsFor } from '../../content';
import { useT } from '../../i18n/useT';
import { journeyStops, type JourneyStop } from '../../lib/journey';
import type { Lang } from '../../lib/lang';
import { currentLessonIndex, useProgress } from '../../store/progress';
import { GAME_PATHS } from '../../games/paths';
import { lessonSubtitle } from '../learn/lessonLabels';

const NODE = 'flex size-11 shrink-0 items-center justify-center rounded-full border-2';

function LessonStop({
  stop,
  lang,
}: {
  stop: Extract<JourneyStop, { kind: 'lesson' }>;
  lang: Lang;
}) {
  const t = useT();
  const lesson = lessonsFor(lang)[stop.index];
  if (!lesson) return null;
  const node =
    stop.state === 'done'
      ? `${NODE} border-primary bg-primary text-on-primary`
      : stop.state === 'current'
        ? `${NODE} border-primary text-primary`
        : `${NODE} border-border text-muted`;
  return (
    <li
      className="relative flex items-center gap-4"
      aria-current={stop.state === 'current' ? 'step' : undefined}
    >
      <span className={node}>
        {stop.state === 'done' ? (
          <Check aria-hidden className="size-5" />
        ) : stop.state === 'current' ? (
          <MapPin aria-hidden className="size-5" />
        ) : (
          <span className="text-14 font-semibold">{stop.index + 1}</span>
        )}
      </span>
      <span className="flex flex-col">
        <span className={`text-16 font-semibold ${stop.state === 'ahead' ? 'text-muted' : ''}`}>
          {t('learn.lesson', { n: stop.index + 1 })}
          <span className="sr-only">{` · ${t(`journey.state.${stop.state}`)}`}</span>
        </span>
        <span lang={lang} className="text-14 text-muted">
          {lessonSubtitle(t, lang, lesson)}
        </span>
      </span>
      {stop.state === 'current' && (
        <Link
          to={`/learn/${lang}/${stop.id}`}
          className="ml-auto inline-flex min-h-11 items-center rounded-btn px-3 text-16 font-semibold text-link underline"
        >
          {t('journey.youAreHere')}
        </Link>
      )}
    </li>
  );
}

function GameStop({ stop }: { stop: Extract<JourneyStop, { kind: 'game' }> }) {
  const t = useT();
  return (
    <li className="relative flex items-center gap-4 pl-3">
      <span
        className={`flex size-6 shrink-0 items-center justify-center rounded-key ${stop.reached ? 'bg-surface text-primary' : 'text-muted'}`}
      >
        <Gamepad2 aria-hidden className="size-5" />
      </span>
      <Link
        to={GAME_PATHS[stop.game]}
        className="inline-flex min-h-11 items-center gap-2 text-16 text-link underline"
      >
        {t(`game.${stop.game}.name`)}
      </Link>
      <span className="text-14 text-muted">
        {t(stop.reached ? 'journey.gameReached' : 'journey.gameAhead')}
      </span>
    </li>
  );
}

/** The path of lessons with games along the way. Games are always open to play. */
export function JourneyMap({ lang }: { lang: Lang }) {
  const t = useT();
  const progress = useProgress();
  const ids = lessonsFor(lang).map((l) => l.id);
  const current = currentLessonIndex(progress, lang, ids);
  const stops = journeyStops(
    lang,
    ids,
    (id) => (progress.lessons[lang][id]?.stars ?? 0) > 0,
    current,
  );
  return (
    <ol
      aria-label={t('journey.mapLabel', { lang: t(`lang.${lang}`) })}
      className="relative flex flex-col gap-3 before:absolute before:top-5 before:bottom-5 before:left-[21px] before:w-0.5 before:bg-border"
    >
      {stops.map((stop) =>
        stop.kind === 'lesson' ? (
          <LessonStop key={stop.id} stop={stop} lang={lang} />
        ) : (
          <GameStop key={stop.game} stop={stop} />
        ),
      )}
      <li className="relative flex items-center gap-4">
        <span className={`${NODE} border-border bg-bg text-muted`}>
          <Flag aria-hidden className="size-5" />
        </span>
        <span className="text-16 text-muted">{t('journey.end')}</span>
      </li>
    </ol>
  );
}
