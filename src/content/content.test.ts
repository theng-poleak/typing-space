import { describe, expect, it } from 'vitest';
import { ENGLISH_QWERTY, KHMER_NIDA } from '../layouts';
import { checkAllContent, lessonsFor, sentencePool, wordsUpTo } from './index';
import {
  allowedChars,
  checkItems,
  checkLessons,
  levelOf,
  taughtAt,
  type LessonDef,
} from './schema';

const lessons: LessonDef[] = [
  { id: 'one', newKeys: ['KeyF', 'KeyJ'], lines: ['fj jf'] },
  { id: 'two', newKeys: ['KeyD', 'KeyK'], lines: ['dk fj'] },
  { id: 'caps', newKeys: ['ShiftLeft'], shift: true, lines: ['Fj'] },
];

describe('content files', () => {
  it('pass every check (same as npm run content:check)', () => {
    expect(checkAllContent()).toEqual([]);
  });

  it('English lessons go from the home row to full sentences', () => {
    const en = lessonsFor('en');
    expect(en[0]?.newKeys).toEqual(['KeyF', 'KeyJ']);
    expect(en.at(-1)?.id).toBe('sentences');
    expect(wordsUpTo('en', 3).every((w) => /^[asdfjkl; ]+$/.test(w.text))).toBe(true);
  });

  it('Khmer content is real text (Claude drafts for review), not placeholders', () => {
    expect(lessonsFor('km').some((l) => l.placeholder)).toBe(false);
    expect(sentencePool('km').placeholder).toBe(false);
    expect(sentencePool('en').placeholder).toBe(false);
    expect(wordsUpTo('km', 16).length).toBeGreaterThan(0);
  });
});

describe('schema checks', () => {
  it('taughtAt and allowedChars add keys lesson by lesson, Shift layer once taught', () => {
    const at1 = allowedChars(ENGLISH_QWERTY, taughtAt(lessons, 1));
    expect([...at1].sort().join('')).toBe(' dfjk\u200B'.split('').sort().join(''));
    expect(allowedChars(ENGLISH_QWERTY, taughtAt(lessons, 2)).has('F')).toBe(true);
  });

  it('levelOf finds the first lesson that can type a text', () => {
    expect(levelOf('jj', lessons, ENGLISH_QWERTY)).toBe(0);
    expect(levelOf('kid', lessons, ENGLISH_QWERTY)).toBe(-1);
    expect(levelOf('Dk', lessons, ENGLISH_QWERTY)).toBe(2);
  });

  it('reports a lesson line that uses an untaught key', () => {
    const bad = { lang: 'en' as const, lessons: [{ id: 'one', newKeys: ['KeyF'], lines: ['fx'] }] };
    expect(checkLessons('l.json', bad, ENGLISH_QWERTY)[0]?.message).toMatch(/"x" \(U\+0078\)/);
  });

  it('reports duplicate ids, re-taught keys, unknown keys and too many keys', () => {
    const bad = {
      lang: 'en' as const,
      lessons: [
        { id: 'a', newKeys: ['KeyF', 'KeyJ', 'KeyD', 'KeyK', 'KeyS'], lines: ['f'] },
        { id: 'a', newKeys: ['KeyF', 'KeyNope'], lines: ['f'] },
      ],
    };
    const messages = checkLessons('l.json', bad, ENGLISH_QWERTY).map((p) => p.message);
    expect(messages).toEqual(
      expect.arrayContaining([
        'teaches more than 4 new keys',
        'duplicate id',
        'key "KeyF" was already taught',
        'unknown key "KeyNope"',
      ]),
    );
  });

  it('reports a word whose level is too early, and bad placeholders', () => {
    const words = {
      lang: 'km' as const,
      items: [
        { text: 'ក', level: 0 },
        { text: '[KHMER TEXT: x]', level: 0 },
        { text: 'oops', level: 0, placeholder: true },
        { text: 'ក', level: 9 },
      ],
    };
    const km: LessonDef[] = [{ id: 'one', newKeys: ['KeyF'], lines: ['x'] }];
    const messages = checkItems('w.json', words, km, KHMER_NIDA).map((p) => p.message);
    expect(messages).toEqual([
      expect.stringMatching(/level 0 has not taught: "ក"/),
      'placeholder text without "placeholder": true',
      'marked placeholder but text is not "[KHMER TEXT: …]"',
      'duplicate',
      'level 9 is not a lesson index (0–0)',
    ]);
  });

  it('accepts a two-character NiDA key value once its key is taught', () => {
    const km: LessonDef[] = [{ id: 'a', newKeys: ['KeyA'], shift: true, lines: ['x'] }];
    expect(levelOf('ាំ', km, KHMER_NIDA)).toBe(0);
  });
});
