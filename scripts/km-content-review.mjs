// Writes docs/km-content-review.md: every Khmer lesson line, word and sentence that is still
// a draft, so the owner can check them in one place. Run: npm run content:review
import { readFileSync, writeFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const lessons = read('src/content/lessons/km.json').lessons;
const words = read('src/content/words/km.json').items;
const sentences = read('src/content/sentences/km.json').items;
const clusters = read('src/content/clusters/km.json').items;
const nida = read('src/layouts/khmer-nida.json').keys;

// Show the word mark (U+200B) as a thin "·" so word breaks are visible while reviewing.
const show = (text) => text.replaceAll('\u200B', '·').replaceAll('|', '\\|');
const keyName = (code) => {
  if (code.startsWith('Shift')) return code;
  const key = nida[code];
  return key ? `${code} (${key.normal} / ${key.shift})` : code;
};

const lessonParts = lessons
  .filter((l) => l.draft)
  .map((l) => {
    const index = lessons.indexOf(l) + 1;
    const keys = l.newKeys.length ? l.newKeys.map(keyName).join(', ') : 'review, no new keys';
    const lines = l.lines.map((line, n) => `| ${n + 1} | ${show(line)} |`).join('\n');
    return `### Lesson ${index}: \`${l.id}\`\n\nNew keys: ${keys}\n\n| Line | Khmer |\n|---|---|\n${lines}`;
  });

const itemRows = (items) =>
  items
    .filter((i) => i.draft)
    .map((i) => `| ${show(i.text)} | ${i.en ?? ''} | ${i.level + 1} |`)
    .join('\n');

const md = `# Khmer practice text — review list

Generated from \`src/content/*/km.json\` by \`npm run content:review\`.
Every item here is a **draft written by Claude** for the owner to check. Fix the text in the
JSON files, remove \`"draft": true\` from each piece once it is right, run
\`npm run content:check\` (keys taught so far) and then this script again.

"·" marks a word break (U+200B). It is invisible on screen and never has to be typed.
A plain space in a lesson line separates practice groups; plain Space or Shift+Space types it.

## Speed Test sentences

| Khmer | English meaning | From lesson |
|---|---|---|
${itemRows(sentences)}

## Words

| Khmer | English meaning | From lesson |
|---|---|---|
${itemRows(words)}

## Cluster Builder clusters

| Stack | With vowel | In the word | English meaning |
|---|---|---|---|
${clusters
  .filter((c) => c.draft)
  .map((c) => `| ${c.stack} | ${c.syllable} | ${c.word} | ${c.en} |`)
  .join('\n')}

## Lessons

${lessonParts.join('\n\n')}
`;
writeFileSync('docs/km-content-review.md', md);
const count =
  lessons.filter((l) => l.draft).length +
  words.filter((w) => w.draft).length +
  sentences.filter((s) => s.draft).length +
  clusters.filter((c) => c.draft).length;
console.log(`Wrote docs/km-content-review.md (${count} draft items)`);
