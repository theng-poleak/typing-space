# TypingSpace — project rules

TypingSpace (typingspace.io) is a free web app where beginners (age 10+) learn to type in
**English and Khmer** through short mini games, then check progress with a speed test.
It is a real product for real children. Quality, tests and clean structure matter.

## Product rules (must always hold)

- **No backend.** Everything runs in the browser. Static build for Cloudflare Pages.
- **Child-safe.** No sign-up, email, real names, photos, chat or free text shared between
  players. **No analytics or third-party scripts.** Progress stays on the device.
- **No ads.** One empty `<AdSlot />` placeholder exists; use it only on result and help
  pages, **never inside a game**.
- **All UI strings come from `src/i18n/en.json` and `src/i18n/km.json`.** No hard-coded UI
  text in components (enforced by `i18next/no-literal-string`; the brand name
  "TypingSpace", numbers and punctuation are allowed).
- Khmer UI strings are written by the product owner. Never write Khmer UI copy or large
  amounts of Khmer content; use placeholders (`"[placeholder] English text"` in `km.json`,
  `"placeholder": true` in content files).
- **UI language** (globe icon) and **typing language** (keyboard icon) are two separate
  settings.
- Works offline as an installable PWA (Phase 7).
- Physical keyboard required; touch-only devices get a friendly notice (Phase 7).
- Kid-friendly: big buttons, short words, an icon next to every label, bright but calm
  colours, mutable sounds, gentle feedback (wrong key shakes the letter; never a red
  "FAIL" screen). Keyboard navigable, visible focus, good contrast, respect
  `prefers-reduced-motion`.
- Fonts are self-hosted (`@fontsource/*`), never a CDN.

## Stack

Vite + React + TypeScript (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`),
Tailwind CSS v4, React Router, Zustand, `idb-keyval` for progress (localStorage only for
small settings), Vitest + Testing Library, ESLint (typescript-eslint strict-type-checked,
jsx-a11y, react-hooks, i18next) + Prettier, `vite-plugin-pwa` (Phase 7), `lucide-react`
icons (bundled). Games: DOM + CSS by default; Canvas 2D only for Letter Rain. No game engine.

## Commands

```
npm run dev            # dev server
npm run build          # type-check + production build (dist/)
npm run lint           # ESLint, zero warnings allowed
npm run test           # Vitest once
npm run test:watch
npm run test:coverage  # coverage for src/engine and src/lib
npm run typecheck
npm run format         # Prettier
```

`lint`, `test` and `build` must all pass before every commit.

## Layout

```
src/engine/      typing engine: pure TS, no React/DOM, time always injected. Fully tested.
src/layouts/     keyboard layouts (english-qwerty.json, khmer-nida.json), finger map
src/content/     lessons, words, sentences (en, km) as JSON
src/games/       one folder per game, all using the shared GameFrame
src/components/  shared UI (TopBar, TypingSurface, AdSlot, ...)
src/pages/       route pages
src/store/       settings (localStorage) + progress (IndexedDB)
src/i18n/        en.json, km.json, useT()
src/lib/         scoring, capture helpers, Khmer helpers
public/          static assets, _redirects (SPA fallback)
```

## Typing engine contract (`src/engine`)

- Input pipeline: **capture layer → resolver → engine.** The capture layer (hidden,
  always-focused `<textarea>` in `TypingSurface`) emits `CaptureEvent`s: `key` events
  (`{ code, key, shiftKey, timestamp }`) or `text` events (committed text from input/IME
  composition). A resolver turns them into `text` / `backspace` / `ignore`. The engine
  never sees DOM events.
- Error modes: `advance` (speed test: cursor moves on, Backspace fixes) and `block`
  (lessons/games: cursor waits, letter shakes).
- English WPM = correct characters left in the final text (spaces included) ÷ 5 ÷ minutes.
- Khmer: keystrokes per minute is the main number; WPM = KPM ÷ 5, labelled clearly. Never
  count words by splitting on spaces. U+200B never counts. Normalise to NFC.
- Every keystroke is kept in a compact log (`{ t, input, ok }`) so Ghost Race can replay it.
- Fair play: paste/drop blocked in the typing area; hidden tab / window blur pauses timing.

## Quality bar

- Meaningful unit tests for the engine and Khmer helpers, including edge cases.
- No `any` without a comment explaining why.
- Small focused components; no file over ~300 lines without a reason.
- Commit after each working step with a clear message.
- Work in phases; stop for review at the end of each phase. In each summary list what was
  built, how to run it, what to test by hand, open questions, and NiDA keys needing
  verification (`"verify": true` in `khmer-nida.json`).

## Roadmap

1. Foundation (done when reviewed) · 2. Khmer (NiDA map, input modes, on-screen keyboard,
   font, Khmer speed test) · 3. Learning loop (content schema, `content:check`, lessons,
   placement, results, progress storage) · 4. GameFrame + Key Garden + Letter Rain ·
2. Balloon Pop + Cluster Builder · 6. XP, streaks, journey map, share card, Ghost Race,
   Daily Sentence · 7. Launch polish (PWA, Help/About/Privacy, SEO, Lighthouse 90+, touch
   notice, Cloudflare docs).
