import { beforeEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import en from '../../i18n/en.json';
import km from '../../i18n/km.json';
import { renderApp } from '../../test/renderApp';
import { useSettings } from '../../store/settings';
import { INFO_KEYS } from './sections';

describe('Help, About and Privacy', () => {
  beforeEach(() => {
    useSettings.setState({ uiLang: 'en', typingLang: 'en' });
  });

  it('has every text in English and Khmer', () => {
    for (const key of INFO_KEYS) {
      expect(en, key).toHaveProperty([key]);
      expect(km, key).toHaveProperty([key]);
    }
  });

  it.each([
    ['/help', 'Help', 'Where to start'],
    ['/about', 'About', 'Who makes it'],
    ['/privacy', 'Privacy', 'The short version'],
  ])('%s shows its sections and a tab title', (path, title, section) => {
    renderApp(path);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: section })).toBeInTheDocument();
    expect(document.title).toBe(`${title} – TypingSpace`);
  });

  it('the privacy page says plainly that no personal data is collected', () => {
    renderApp('/privacy');
    expect(screen.getByText(/does not collect personal data/i)).toBeInTheDocument();
    expect(screen.getByText(/no analytics, no ads/i)).toBeInTheDocument();
  });

  it('the home page title leads with the product name', () => {
    renderApp('/');
    expect(document.title).toBe('TypingSpace – Learn to type in English and Khmer');
  });

  it('reads in Khmer too', () => {
    useSettings.setState({ uiLang: 'km' });
    renderApp('/help');
    expect(screen.getByRole('heading', { level: 2, name: km['help.start'] })).toBeInTheDocument();
  });
});
