/**
 * Content schema for lessons, words and sentences (both languages), plus the checks that
 * `npm run content:check` runs. Pure TS: no React, no DOM.
 *
 * Keys are physical key codes (KeyboardEvent.code), so English and Khmer share one schema:
 * a lesson teaches the keys at those positions, whatever they type in each layout.
 */
import type { LayoutKey } from '../layouts';
import type { Lang } from '../lib/lang';

export interface LessonDef {
  /** Stable id, used to save progress. Never change it once shipped. */
  id: string;
  /** Physical keys this lesson introduces (0–4; 0 only for a review lesson). */
  newKeys: string[];
  /** True once Shift is taught: the Shift layer of every taught key is allowed from here. */
  shift?: boolean;
  /** Practice lines, typed one after another. */
  lines: string[];
  placeholder?: boolean;
  /** Written by Claude, not yet checked by the owner (Khmer only). */
  draft?: boolean;
}

export interface LessonsFile {
  lang: Lang;
  lessons: LessonDef[];
}

export interface ItemDef {
  text: string;
  /** Index of the first lesson (0-based) after which every key in `text` is taught. */
  level: number;
  placeholder?: boolean;
  /** Written by Claude, not yet checked by the owner (Khmer only). */
  draft?: boolean;
  /** English meaning, for the owner's review list. */
  en?: string;
}

export interface ItemsFile {
  lang: Lang;
  items: ItemDef[];
}

export type Layout = Readonly<Record<string, LayoutKey>>;

/** Space is always allowed: ' ' (and U+200B, the optional Khmer word mark). */
const ALWAYS = new Set([' ', '\u200B']);
const SHIFT_CODES = new Set(['ShiftLeft', 'ShiftRight']);
export const PLACEHOLDER_PATTERN = /^\[KHMER TEXT: [^\]]+\]$/;

export interface TaughtKeys {
  codes: ReadonlySet<string>;
  shift: boolean;
}

/** Keys taught up to and including lesson `index`. */
export function taughtAt(lessons: readonly LessonDef[], index: number): TaughtKeys {
  const codes = new Set<string>(['Space']);
  let shift = false;
  lessons.slice(0, index + 1).forEach((lesson) => {
    for (const code of lesson.newKeys) codes.add(code);
    if (lesson.shift) shift = true;
  });
  return { codes, shift };
}

/** Every character the taught keys can type (normal layer, plus Shift layer once taught). */
export function allowedChars(layout: Layout, taught: TaughtKeys): Set<string> {
  const chars = new Set(ALWAYS);
  for (const code of taught.codes) {
    const key = layout[code];
    if (!key) continue;
    chars.add(key.normal);
    if (taught.shift) chars.add(key.shift);
  }
  return chars;
}

/** Characters of `text` (after NFC) that the allowed set does not cover. */
export function untaughtChars(text: string, allowed: ReadonlySet<string>): string[] {
  const out = new Set<string>();
  for (const ch of text.normalize('NFC')) if (!allowed.has(ch)) out.add(ch);
  return [...out];
}

/**
 * Multi-character keys (NiDA Shift+A = ាំ) are allowed when the whole key value is taught;
 * check them by removing taught multi-character values before looking at single characters.
 */
function stripMultiCharKeys(text: string, allowed: ReadonlySet<string>): string {
  let out = text.normalize('NFC');
  for (const value of allowed) if (Array.from(value).length > 1) out = out.split(value).join('');
  return out;
}

/** The earliest lesson index after which `text` can be typed, or -1 if never. */
export function levelOf(text: string, lessons: readonly LessonDef[], layout: Layout): number {
  for (let i = 0; i < lessons.length; i += 1) {
    const allowed = allowedChars(layout, taughtAt(lessons, i));
    if (untaughtChars(stripMultiCharKeys(text, allowed), allowed).length === 0) return i;
  }
  return -1;
}

export interface ContentProblem {
  file: string;
  where: string;
  message: string;
}

function show(chars: string[]): string {
  return chars
    .map((c) => `"${c}" (U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')})`)
    .join(', ');
}

function checkPlaceholder(
  file: string,
  where: string,
  text: string,
  placeholder: boolean | undefined,
  lang: Lang,
): ContentProblem | null {
  const looksLikePlaceholder = PLACEHOLDER_PATTERN.test(text);
  if (placeholder && !looksLikePlaceholder) {
    return { file, where, message: `marked placeholder but text is not "[KHMER TEXT: …]"` };
  }
  if (!placeholder && looksLikePlaceholder) {
    return { file, where, message: 'placeholder text without "placeholder": true' };
  }
  if (lang === 'en' && placeholder) {
    return { file, where, message: 'English content should not be a placeholder' };
  }
  return null;
}

export function checkLessons(file: string, data: LessonsFile, layout: Layout): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const seenIds = new Set<string>();
  const taughtSoFar = new Set<string>(['Space']);
  data.lessons.forEach((lesson, i) => {
    const where = `lesson ${String(i + 1)} (${lesson.id})`;
    const add = (message: string) => problems.push({ file, where, message });
    if (!/^[a-z0-9-]+$/.test(lesson.id)) add('id must be lowercase letters, digits and "-"');
    if (seenIds.has(lesson.id)) add('duplicate id');
    seenIds.add(lesson.id);
    if (lesson.newKeys.length > 4) add('teaches more than 4 new keys');
    if (lesson.newKeys.length === 0 && !lesson.shift && i === 0)
      add('first lesson teaches nothing');
    for (const code of lesson.newKeys) {
      if (!layout[code] && !SHIFT_CODES.has(code)) add(`unknown key "${code}"`);
      if (taughtSoFar.has(code)) add(`key "${code}" was already taught`);
      taughtSoFar.add(code);
    }
    if (lesson.lines.length === 0) add('no practice lines');
    const allowed = allowedChars(layout, taughtAt(data.lessons, i));
    lesson.lines.forEach((line, n) => {
      const lineWhere = `${where}, line ${String(n + 1)}`;
      const p = checkPlaceholder(file, lineWhere, line, lesson.placeholder, data.lang);
      if (p) problems.push(p);
      if (lesson.placeholder || PLACEHOLDER_PATTERN.test(line)) return;
      if (line.trim() === '') problems.push({ file, where: lineWhere, message: 'empty line' });
      const bad = untaughtChars(stripMultiCharKeys(line, allowed), allowed);
      if (bad.length > 0) {
        problems.push({
          file,
          where: lineWhere,
          message: `uses keys not taught yet: ${show(bad)}`,
        });
      }
    });
  });
  return problems;
}

export function checkItems(
  file: string,
  data: ItemsFile,
  lessons: readonly LessonDef[],
  layout: Layout,
): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const seen = new Set<string>();
  data.items.forEach((item, i) => {
    const where = `item ${String(i + 1)} ("${item.text}")`;
    const add = (message: string) => problems.push({ file, where, message });
    const p = checkPlaceholder(file, where, item.text, item.placeholder, data.lang);
    if (p) problems.push(p);
    if (seen.has(item.text)) add('duplicate');
    seen.add(item.text);
    if (!Number.isInteger(item.level) || item.level < 0 || item.level >= lessons.length) {
      add(`level ${String(item.level)} is not a lesson index (0–${String(lessons.length - 1)})`);
      return;
    }
    // Placeholder text is reported above; checking its keys would only add noise.
    if (item.placeholder || PLACEHOLDER_PATTERN.test(item.text)) return;
    const allowed = allowedChars(layout, taughtAt(lessons, item.level));
    const bad = untaughtChars(stripMultiCharKeys(item.text, allowed), allowed);
    if (bad.length > 0) {
      add(`level ${String(item.level)} has not taught: ${show(bad)}`);
    }
  });
  return problems;
}
