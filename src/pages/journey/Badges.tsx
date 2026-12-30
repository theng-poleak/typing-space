import {
  Award,
  CalendarCheck,
  Flame,
  Footprints,
  Gamepad2,
  Gauge,
  GraduationCap,
  Lock,
  Sparkles,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { lessonsFor } from '../../content';
import { useT } from '../../i18n/useT';
import { BADGES, earnedBadges, type BadgeId } from '../../lib/badges';
import { useProgress } from '../../store/progress';

const ICONS: Record<BadgeId, LucideIcon> = {
  firstLesson: Footprints,
  threeStars: Star,
  firstTest: Gauge,
  streak3: Flame,
  streak7: Flame,
  level5: Sparkles,
  allGames: Gamepad2,
  daily3: CalendarCheck,
  allLessons: GraduationCap,
};

/** Every badge: earned ones in full, the rest muted with a lock and how to get them. */
export function Badges() {
  const t = useT();
  const p = useProgress();
  const earned = earnedBadges({
    ...p,
    lessonIds: {
      en: lessonsFor('en').map((l) => l.id),
      km: lessonsFor('km').map((l) => l.id),
    },
  });
  return (
    <section aria-labelledby="badges-title" className="flex flex-col gap-4">
      <h2 id="badges-title" className="text-28 font-semibold">
        {t('badges.title')}
      </h2>
      <p className="text-16 text-muted">
        {t('badges.count', { n: earned.size, total: BADGES.length })}
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BADGES.map((id) => {
          const has = earned.has(id);
          const Icon = has ? ICONS[id] : Lock;
          return (
            <li
              key={id}
              data-badge={id}
              data-earned={has}
              className={`flex items-start gap-3 rounded-card p-5 ${has ? 'bg-surface' : 'border border-border text-muted'}`}
            >
              <Icon aria-hidden className={`size-8 shrink-0 ${has ? 'text-primary' : ''}`} />
              <span className="flex flex-col gap-1">
                <span className="text-16 font-semibold">{t(`badges.${id}.name`)}</span>
                <span className="text-14 text-muted">{t(`badges.${id}.how`)}</span>
                <span className="sr-only">{t(has ? 'badges.earned' : 'badges.notYet')}</span>
              </span>
              {has && <Award aria-hidden className="ml-auto size-5 text-primary" />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
