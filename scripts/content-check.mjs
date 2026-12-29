// npm run content:check — validates every content file against the schema and reports any
// lesson line, word or sentence that uses a key not taught yet at its level.
// Loads the TypeScript checker through Vite (no extra dependencies).
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});
try {
  const { checkAllContent, contentSummary } = await server.ssrLoadModule('/src/content/index.ts');
  for (const line of contentSummary()) console.log(line);
  const problems = checkAllContent();
  if (problems.length === 0) {
    console.log('Content OK: no problems found.');
  } else {
    for (const p of problems) console.error(`${p.file} · ${p.where}: ${p.message}`);
    console.error(`\n${problems.length} problem(s).`);
    process.exitCode = 1;
  }
} finally {
  await server.close();
}
