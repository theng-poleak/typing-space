# TypingSpace

Free typing practice for beginners (age 10+) in English and Khmer: short games, then a
speed test. Runs entirely in the browser; no accounts, no tracking. See `CLAUDE.md` for the
product rules and architecture.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run test
npm run lint
npm run build      # static site in dist/
```

Requires Node 20+.

Other scripts: `npm run content:check` (practice text against the keys taught),
`npm run i18n:review` and `npm run content:review` (Khmer review lists), `npm run images`
(redraws `public/og-image.png` and the app icons with a local Chrome or Edge).

## Deploy to Cloudflare Pages

TypingSpace is a static site: no server code, no environment variables, no database.

1. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, and
   pick this repository.
2. Build settings:
   - Framework preset: **None** (or Vite)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable `NODE_VERSION` = `20` (or newer)
3. Deploy, then add the custom domain `typingspace.io` under **Custom domains**.

What the build puts in `dist/` for Cloudflare:

- `_headers` (written by `build/offline.ts`): a strict Content-Security-Policy that only
  allows the site's own files (plus a hash for the small theme script in `index.html`),
  `Referrer-Policy: no-referrer`, long caching for hashed files in `/assets/`, and no
  caching for `sw.js`.
- `sw.js`: the offline copy (service worker). It caches the site's own files on the first
  visit; a new deploy is picked up once all TypingSpace tabs are closed.
- No `_redirects` file is needed: with no `404.html`, Pages serves `index.html` for every
  page address, which is what the app's router expects.
- `robots.txt`, `sitemap.xml` and `og-image.png` (link previews) come from `public/`.

Before launch: check that Cloudflare Web Analytics and any other Cloudflare scripts stay
**off** for this site (no analytics or third-party scripts; see `CLAUDE.md`). Keep
"Rocket Loader" off too: it rewrites scripts, which the Content-Security-Policy blocks.

Check a build locally with `npm run build && npm run preview` (http://localhost:4173).
