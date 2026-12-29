import { describe, expect, it } from 'vitest';
import en from './en.json';
import km from './km.json';
import { isPlaceholder, translate, translateFrom } from './translate';

describe('dictionaries', () => {
  it('km.json has exactly the same keys as en.json', () => {
    expect(Object.keys(km).sort()).toEqual(Object.keys(en).sort());
  });

  it('has no empty strings', () => {
    for (const dict of [en, km]) {
      for (const value of Object.values(dict)) expect(value.trim()).not.toBe('');
    }
  });

  it('keeps the same {placeholders} in both languages', () => {
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const [key, value] of Object.entries(en)) {
      expect(vars((km as Record<string, string>)[key] ?? ''), key).toEqual(vars(value));
    }
  });
});

describe('translate', () => {
  it('returns English text', () => {
    expect(translate('en', 'nav.learn')).toBe('Learn');
  });

  it('falls back to English for Khmer placeholders and missing keys', () => {
    expect(isPlaceholder('[placeholder] Learn')).toBe(true);
    const dicts = { en, km: { 'nav.learn': '[placeholder] Learn' } };
    expect(translateFrom(dicts, 'km', 'nav.learn')).toBe('Learn');
    expect(translateFrom(dicts, 'km', 'nav.play')).toBe('Games');
  });

  it('every Khmer label has a draft (no placeholders left)', () => {
    const left = Object.entries(km).filter(([, v]) => isPlaceholder(v));
    expect(left).toEqual([]);
  });

  it('uses real Khmer text when present', () => {
    expect(translate('km', 'lang.km')).toBe('ខ្មែរ');
    expect(translate('km', 'nav.learn')).toBe('រៀន');
  });

  it('fills in variables and leaves unknown ones alone', () => {
    expect(translate('en', 'test.seconds', { n: 30 })).toBe('30 sec');
    expect(translate('en', 'test.seconds')).toBe('{n} sec');
  });
});
