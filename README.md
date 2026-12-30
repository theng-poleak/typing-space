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

## Deploy to Vercel

TypingSpace is a static site: no server code, no environment variables, no database.

1. In Vercel: **Add New → Project**, import the GitHub repository `typing-space`.
   `vercel.json` already sets the framework (Vite), build command (`npm run build`) and
   output folder (`dist`); `engines` in `package.json` sets Node 22.
2. In the project's **Settings → Environments → Production**, set the branch to `prod`.
   `prod` is the live site; every other branch (such as `main`) gets a preview address.
3. Add the custom domain `typingspace.io` under **Settings → Domains**.

To release: move `prod` up to `main` and push it.

What `vercel.json` sets (written by `npm run vercel:config`; the build fails if it no longer
matches the page):

- A strict Content-Security-Policy that only allows the site's own files (plus a hash for
  the small theme script in `index.html`), `Referrer-Policy: no-referrer`, long caching for
  hashed files in `/assets/`, and no caching for `sw.js`. If you change that inline script,
  run `npm run vercel:config`.
- Every page address is served by `index.html` (files that exist are served first), which
  is what the app's router expects.

The build also writes `sw.js`, the offline copy (service worker). It caches the site's own
files on the first visit; a new deploy is picked up once all TypingSpace tabs are closed.
`robots.txt`, `sitemap.xml` and `og-image.png` (link previews) come from `public/`.

Keep Vercel **Web Analytics** and **Speed Insights** off for this project (no analytics or
third-party scripts; see `CLAUDE.md`).

Check a build locally with `npm run build && npm run preview` (http://localhost:4173).
