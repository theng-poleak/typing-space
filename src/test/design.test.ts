import { describe, expect, it } from 'vitest';

/** Every component and page source file (tests excluded), as text. */
const sources = Object.entries(
  import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
);

describe('design system guard (DESIGN.md)', () => {
  it('scans the source files', () => {
    expect(sources.length).toBeGreaterThan(20);
  });

  it('has no hard-coded hex colours in components', () => {
    for (const [file, text] of sources) expect(text, file).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('uses only token colours, no Tailwind palette, gradients or drop shadows', () => {
    const banned =
      /\b(?:bg|text|border|fill|stroke|ring|outline|decoration)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)\b|\bbg-gradient|\bshadow-(?:sm|md|lg|xl|2xl)\b/;
    for (const [file, text] of sources) expect(text, file).not.toMatch(banned);
  });
});
