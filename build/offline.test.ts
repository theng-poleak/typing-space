import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  inlineScriptHashes,
  precacheList,
  serviceWorker,
  vercelConfig,
  vercelJson,
} from './offline';

describe('offline copy', () => {
  it('keeps the site files and leaves out host, crawler and preview files', () => {
    expect(
      precacheList([
        'index.html',
        'assets/index-abc.js',
        'assets/font.woff2',
        'sw.js',
        'robots.txt',
        'sitemap.xml',
        'og-image.png',
        'brand/zero-startup-cover-coming-soon.png',
        'brand/zero-startup-dark-icon.svg',
        'assets/index-abc.js.map',
      ]),
    ).toEqual([
      '/assets/font.woff2',
      '/assets/index-abc.js',
      '/brand/zero-startup-dark-icon.svg',
      '/index.html',
    ]);
  });

  it('writes a worker with a versioned cache and the file list', () => {
    const sw = serviceWorker(['/index.html', '/a.js'], 'v1');
    expect(sw).toContain("const CACHE = 'typingspace-v1';");
    expect(sw).toContain('const FILES = ["/index.html","/a.js"];');
    expect(sw).toContain("request.mode === 'navigate'");
  });

  it('allows only the page’s own inline script, by hash', () => {
    const body = 'var a = 1;';
    const hash = createHash('sha256').update(body).digest('base64');
    const html = `<head><script>${body}</script><script type="module" src="/a.js"></script></head>`;
    expect(inlineScriptHashes(html)).toEqual([`'sha256-${hash}'`]);
    const config = JSON.stringify(vercelConfig([`'sha256-${hash}'`]));
    expect(config).toContain(`script-src 'self' 'sha256-${hash}'`);
    expect(config).toContain("frame-ancestors 'none'");
    expect(config).toContain('public, max-age=31536000, immutable');
  });

  it('vercel.json is up to date with the page (run `npm run vercel:config` if not)', () => {
    const html = readFileSync('index.html', 'utf8');
    const have = readFileSync('vercel.json', 'utf8').replace(/\r\n/g, '\n');
    expect(have).toBe(vercelJson(inlineScriptHashes(html)));
  });

  it('sends every page path to the app, and no analytics or other hosts are allowed', () => {
    const config = vercelConfig([]);
    expect(config.rewrites).toEqual([{ source: '/(.*)', destination: '/index.html' }]);
    expect(JSON.stringify(config)).not.toMatch(/https?:\/\/(?!openapi\.vercel\.sh)/);
  });
});
