// Writes docs/km-ui-review.md: every UI string with its English text and Khmer draft,
// so the owner can review the Khmer labels in one place. Run: npm run i18n:review
import { readFileSync, writeFileSync } from 'node:fs';

const en = JSON.parse(readFileSync('src/i18n/en.json', 'utf8'));
const km = JSON.parse(readFileSync('src/i18n/km.json', 'utf8'));
const cell = (s) => String(s ?? '').replaceAll('|', '\\|');

const rows = Object.keys(en).map((key) => {
  const draft = km[key] ?? '';
  const status = draft.startsWith('[placeholder]') ? 'missing' : 'draft';
  return `| \`${key}\` | ${cell(en[key])} | ${cell(draft)} | ${status} |`;
});

const md = `# Khmer UI labels — review list

Generated from \`src/i18n/en.json\` and \`src/i18n/km.json\` by \`npm run i18n:review\`.
Every Khmer label is a **draft written by Claude** for the owner to check. Edit
\`src/i18n/km.json\` directly, then run the script again. Keep \`{placeholders}\` unchanged.

| Key | English | Khmer draft | Status |
|---|---|---|---|
${rows.join('\n')}
`;
writeFileSync('docs/km-ui-review.md', md);
console.log(`Wrote docs/km-ui-review.md (${rows.length} labels)`);
