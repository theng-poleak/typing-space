import type { LessonDef } from '../../content';
import type { TFunction } from '../../i18n/useT';
import { layoutFor } from '../../layouts';
import type { Lang } from '../../lib/lang';
import { capLabels } from '../../components/keyboard/keyCaps';

/** "New keys: F J", "Shift and capital letters" or "Full sentences". */
export function lessonSubtitle(t: TFunction, lang: Lang, lesson: LessonDef): string {
  if (lesson.shift) return t('learn.shift');
  if (lesson.newKeys.length === 0) return t('learn.review');
  const layout = layoutFor(lang);
  const keys = lesson.newKeys.map((code) => capLabels(layout[code], lang).main).join(' ');
  return t('learn.newKeys', { keys });
}
