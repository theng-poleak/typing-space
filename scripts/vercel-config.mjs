/** Writes vercel.json from index.html: its inline script hashes go into the CSP. */
import { readFileSync, writeFileSync } from 'node:fs';
import { inlineScriptHashes, vercelJson } from '../build/offline.ts';

writeFileSync('vercel.json', vercelJson(inlineScriptHashes(readFileSync('index.html', 'utf8'))));
console.log('Wrote vercel.json');
