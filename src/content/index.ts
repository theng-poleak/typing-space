import type { Lang } from '../lib/lang';
import { layoutFor } from '../layouts';
import enLessons from './lessons/en.json';
import kmLessons from './lessons/km.json';
import enWords from './words/en.json';
import kmWords from './words/km.json';
import enSentences from './sentences/en.json';
import kmSentences from './sentences/km.json';
import kmClusters from './clusters/km.json';
import {
  allowedChars,
  checkItems,
  checkLessons,
  taughtAt,
  type ContentProblem,
  type ItemDef,
  type ItemsFile,
  type LessonDef,
  type LessonsFile,
} from './schema';

export type { ItemDef, LessonDef } from './schema';

const LESSONS: Record<Lang, LessonsFile> = {
  en: enLessons as LessonsFile,
  km: kmLessons as LessonsFile,
};
const WORDS: Record<Lang, ItemsFile> = { en: enWords as ItemsFile, km: kmWords as ItemsFile };
const SENTENCES: Record<Lang, ItemsFile> = {
  en: enSentences as ItemsFile,
  km: kmSentences as ItemsFile,
};

export function lessonsFor(lang: Lang): readonly LessonDef[] {
  return LESSONS[lang].lessons;
}

export function findLesson(lang: Lang, id: string): { lesson: LessonDef; index: number } | null {
  const index = lessonsFor(lang).findIndex((l) => l.id === id);
  const lesson = lessonsFor(lang)[index];
  return lesson ? { lesson, index } : null;
}

/** Words / sentences that use only keys taught up to lesson `level` (placeholders left out). */
export function wordsUpTo(lang: Lang, level: number): readonly ItemDef[] {
  return WORDS[lang].items.filter((w) => !w.placeholder && w.level <= level);
}
export function sentencesUpTo(lang: Lang, level: number): readonly ItemDef[] {
  return SENTENCES[lang].items.filter((s) => !s.placeholder && s.level <= level);
}

/** Every real sentence (no placeholders), for the Speed Test and placement check. */
export function allSentences(lang: Lang): readonly string[] {
  return SENTENCES[lang].items.filter((s) => !s.placeholder).map((s) => s.text);
}

/** Sentences to show, falling back to placeholders while none are written yet. */
export function sentencePool(lang: Lang): { sentences: readonly string[]; placeholder: boolean } {
  const real = allSentences(lang);
  if (real.length > 0) return { sentences: real, placeholder: false };
  return { sentences: SENTENCES[lang].items.map((s) => s.text), placeholder: true };
}

/** The characters lesson `index` lets the player type (used by games in Phase 4). */
export function allowedCharsAt(lang: Lang, index: number): ReadonlySet<string> {
  return allowedChars(layoutFor(lang), taughtAt(lessonsFor(lang), index));
}

/** Every check `npm run content:check` reports, for all files. */
export function checkAllContent(): ContentProblem[] {
  return (['en', 'km'] as const).flatMap((lang) => {
    const layout = layoutFor(lang);
    const lessons = LESSONS[lang].lessons;
    return [
      ...checkLessons(`lessons/${lang}.json`, LESSONS[lang], layout),
      ...checkItems(`words/${lang}.json`, WORDS[lang], lessons, layout),
      ...checkItems(`sentences/${lang}.json`, SENTENCES[lang], lessons, layout),
    ];
  });
}

/** Counts for the check report. */
export function contentSummary(): string[] {
  return (['en', 'km'] as const).map((lang) => {
    const lessons = LESSONS[lang].lessons;
    const placeholders =
      lessons.filter((l) => l.placeholder).length +
      WORDS[lang].items.filter((w) => w.placeholder).length +
      SENTENCES[lang].items.filter((s) => s.placeholder).length;
    return `${lang}: ${String(lessons.length)} lessons, ${String(WORDS[lang].items.length)} words, ${String(SENTENCES[lang].items.length)} sentences, ${String(placeholders)} placeholder items`;
  });
}

export interface ClusterDef {
  /** Consonant + coeng + subscript, e.g. ក្រ. */
  stack: string;
  /** The stack with its vowel, as it starts `word`, e.g. ក្រុ. */
  syllable: string;
  word: string;
  /** English meaning, for the owner's review list. */
  en: string;
  draft?: boolean;
}

/** Khmer clusters for Cluster Builder. */
export function clusterList(): readonly ClusterDef[] {
  return (kmClusters as { items: ClusterDef[] }).items;
}
