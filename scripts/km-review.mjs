// Writes docs/km-ui-review.md: every UI string with its English text and Khmer draft,
// so the owner can review the Khmer labels in one place. Run: npm run i18n:review
import { readFileSync, writeFileSync } from 'node:fs';

const en = JSON.parse(readFileSync('src/i18n/en.json', 'utf8'));
const km = JSON.parse(readFileSync('src/i18n/km.json', 'utf8'));
// Labels the owner approved (snapshot). A label that is new or changed since is a draft again.
// After a review, run: npm run i18n:review -- --approve
const APPROVED = 'src/i18n/km-approved.json';
if (process.argv.includes('--approve')) writeFileSync(APPROVED, JSON.stringify(km, null, 2) + '\n');
const approved = JSON.parse(readFileSync(APPROVED, 'utf8'));
const cell = (s) => String(s ?? '').replaceAll('|', '\\|');

let drafts = 0;
const rows = Object.keys(en).map((key) => {
  const draft = km[key] ?? '';
  const status = draft.startsWith('[placeholder]')
    ? 'missing'
    : approved[key] === draft
      ? 'approved'
      : '**draft**';
  if (status !== 'approved') drafts += 1;
  return `| \`${key}\` | ${cell(en[key])} | ${cell(draft)} | ${status} |`;
});

const md = `# Khmer UI labels — review list

Generated from \`src/i18n/en.json\` and \`src/i18n/km.json\` by \`npm run i18n:review\`.
Khmer labels are written by Claude. **approved** = checked by the owner (snapshot in
\`src/i18n/km-approved.json\`); **draft** = new or changed since, still to check. Edit
\`src/i18n/km.json\` directly, then run the script again; after a review, run
\`npm run i18n:review -- --approve\`. Keep \`{placeholders}\` unchanged.

Drafts: ${drafts} of ${rows.length}.

| Key | English | Khmer draft | Status |
|---|---|---|---|
${rows.join('\n')}
`;
writeFileSync('docs/km-ui-review.md', md);
console.log(`Wrote docs/km-ui-review.md (${rows.length} labels, ${drafts} drafts)`);
