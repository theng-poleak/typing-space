import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { toCodePoints, type CharStatus } from '../../engine';
import { segmentClusters, zwspBreakPoints } from '../../lib/khmer';
import { TypingText } from './TypingText';
import { splitWords } from './words';

const pending = (n: number): CharStatus[] => Array<CharStatus>(n).fill('pending');

describe('splitWords', () => {
  it('ends English words after a space', () => {
    const words = splitWords(segmentClusters(toCodePoints('ab cd')));
    expect(words.map((w) => w.clusters.map((c) => c.text).join(''))).toEqual(['ab ', 'cd']);
  });

  it('ends Khmer words at U+200B break points', () => {
    const raw = 'ខ្ញុំ\u200Bទៅ\u200Bសាលា';
    const target = toCodePoints(raw.replaceAll('\u200B', ''));
    const words = splitWords(segmentClusters(target), zwspBreakPoints(raw));
    expect(words.map((w) => w.clusters.map((c) => c.text).join(''))).toEqual(['ខ្ញុំ', 'ទៅ', 'សាលា']);
  });
});

describe('TypingText (Khmer)', () => {
  const target = toCodePoints('ក្រកេ');

  it('renders whole clusters, never a lone coeng or vowel in its own element', () => {
    render(<TypingText target={target} status={pending(5)} position={0} lang="km" />);
    const spans = [...screen.getByTestId('typing-text').querySelectorAll('[data-state]')];
    expect(spans.map((s) => s.textContent)).toEqual(['ក្រ', 'កេ']);
  });

  it('shows a half-typed cluster as "progress" and the next cluster as pending', () => {
    const status: CharStatus[] = ['correct', 'correct', 'pending', 'pending', 'pending'];
    render(<TypingText target={target} status={status} position={2} lang="km" />);
    const spans = [...screen.getByTestId('typing-text').querySelectorAll('[data-state]')];
    expect(spans.map((s) => s.getAttribute('data-state'))).toEqual(['progress', 'pending']);
  });

  it('marks a cluster wrong if any part is wrong, with an underline (not colour alone)', () => {
    const status: CharStatus[] = ['correct', 'incorrect', 'correct', 'pending', 'pending'];
    render(<TypingText target={target} status={status} position={3} lang="km" />);
    const wrong = screen.getByText('ក្រ');
    expect(wrong.getAttribute('data-state')).toBe('incorrect');
    expect(wrong.className).toContain('underline');
  });

  it('sets lang="km" for the Khmer font and line height', () => {
    render(<TypingText target={target} status={pending(5)} position={0} lang="km" />);
    expect(screen.getByTestId('typing-text').getAttribute('lang')).toBe('km');
  });
});

describe('TypingText line wrapping', () => {
  it('makes every word an inline block, so long text wraps between words', () => {
    // Regression: no-wrap word spans side by side gave the browser no place to break, so
    // the whole text ran on one line and the cursor went off the screen.
    render(
      <TypingText
        target={toCodePoints('one two three')}
        status={pending(13)}
        position={0}
        lang="en"
      />,
    );
    const words = Array.from(screen.getByTestId('typing-text').children);
    expect(words).toHaveLength(3);
    for (const w of words) expect(w).toHaveClass('inline-block', 'whitespace-pre');
  });
});
