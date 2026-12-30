// Renders public/og-image.png and the app icons from scripts/brand-images/*.html with a
// local Chrome or Edge in headless mode. Run: npm run images (set CHROME=path if needed).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const candidates = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) throw new Error('No Chrome or Edge found. Set CHROME to its path.');

const jobs = [
  { page: 'og.html', out: 'public/og-image.png', w: 1200, h: 630 },
  { page: 'icon.html', out: 'public/icon-512.png', w: 512, h: 512 },
  // Chrome has a minimum window width, so small icons are drawn at 512 and scaled down.
  { page: 'icon.html', out: 'public/icon-192.png', w: 512, h: 512, scale: 192 / 512 },
  { page: 'icon.html', out: 'public/apple-touch-icon.png', w: 512, h: 512, scale: 180 / 512 },
];

for (const job of jobs) {
  const url = pathToFileURL(resolve('scripts/brand-images', job.page)).href;
  execFileSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--allow-file-access-from-files',
    '--default-background-color=00000000',
    '--virtual-time-budget=3000',
    `--window-size=${job.w},${job.h}`,
    `--force-device-scale-factor=${job.scale ?? 1}`,
    `--screenshot=${resolve(job.out)}`,
    url,
  ]);
  console.log(`Wrote ${job.out}`);
}
