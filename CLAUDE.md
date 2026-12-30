# TypingSpace — project rules

TypingSpace (typingspace.io) is a free web app where beginners (age 10+) learn to type in
**English and Khmer** through short lessons and mini games, then check progress with a
speed test. It is **a Zero Startup project**. It is a real product for real users,
including children. Quality, tests and clean structure matter.

**Read [DESIGN.md](DESIGN.md) before any UI work and follow it exactly.** The second brief
is in [docs/brief-v2.md](docs/brief-v2.md); resolved conflicts are in
[docs/decisions.md](docs/decisions.md).

## Product rules (must always hold)

- **No backend.** Everything runs in the browser. Static build hosted on Vercel (`vercel.json`; branch `prod` is the live site).
- **Child-safe.** No accounts, sign-up, email, real names, photos, chat or free text shared
  between players. **No analytics, ad scripts or third-party services** (ask the owner
  before adding any). Progress stays on the device.
- **No ads yet.** The empty `<AdSlot />` may only appear on **Home, Games and Result**,
  away from buttons. **Never in a lesson or a game.**
- **All UI strings come from `src/i18n/en.json` and `src/i18n/km.json`.** No hard-coded UI
  text in components (enforced by `i18next/no-literal-string`; "TypingSpace", numbers and
  punctuation are allowed).
- **Khmer UI labels:** Claude writes drafts in `km.json` and lists every one for the owner
  to review (`docs/km-ui-review.md`, regenerate with `npm run i18n:review`).
  Everything up to 2026-12-30 is approved (snapshot `src/i18n/km-approved.json`); new or
  changed labels show as drafts. After the owner checks them: `npm run i18n:review -- --approve`.
- **Khmer practice text:** Claude drafts it (owner's decision, 2026-12-29), marked
  `"draft": true`, and lists every piece for the owner to review (`docs/km-content-review.md`,
  regenerate with `npm run content:review`). Keep it simple, everyday and child-safe. The
  owner removes `"draft"` once a piece is checked. `[KHMER TEXT: …]` placeholders
  (`"placeholder": true`) are still supported for text not written yet.
- **UI language** (globe icon, in Settings only) and **typing language** (keyboard icon, in the
  top bar and Settings) are separate settings.
- **Sound is off** until the user turns it on.
- Never invent user numbers, reviews or testimonials.
- Phones: lessons work with the phone's own keyboard, with a kind note that a real
  keyboard is better. Games may require a physical keyboard.
- Works offline as an installable PWA (later phase).

## Design rules (summary — DESIGN.md is the source)

- Every colour, size, radius and font comes from CSS variables in `src/styles/tokens.css`,
  exposed to Tailwind in `src/index.css`. Tailwind's own palette, type scale, radii and
  shadows are switched off (those classes produce no CSS), and `src/test/design.test.ts`
  fails on hex colours or palette classes in components. **No hard-coded colours.**
- Dark theme is the default (green `--primary`); light theme uses blue `--primary`.
- Fonts (self-hosted `@fontsource`, only weights in use): Anton 400 uppercase for English
  display (28px+ only, few words); Kantumruy Pro for UI and all Khmer (Khmer display = 700);
  JetBrains Mono 500 for English typing text; Khmer typing text Kantumruy Pro 500.
  Khmer line height ≥ 1.7, never letter-spacing on Khmer.
- Letter states: not typed = muted; correct = main text; current = primary marker;
  wrong = error colour **and** underline. Never right/wrong by colour alone.
- **Nothing moves near the text while someone is typing** (no shake, no blinking caret).
  Wrong keys are shown on the on-screen keyboard (error border + small ×).
- Flat: no gradients, glows, glass, drop shadows or emoji icons; one outline icon set
  (`lucide-react`). The slash angle (28° from vertical) is the only decorative angle.
- One primary button per screen. Lesson screen is calm: text, keyboard, progress only.
- Logos live in `public/brand` (copied from the owner's pack). Never redraw, recolour,
  stretch or rotate them. Product name leads; footer says "A Zero Startup project".
- 360px to large desktop; touch targets ≥ 44px; WCAG AA; visible focus (3px `--link`
  outline, 2px gap); respect `prefers-reduced-motion`.

## Stack

Vite + React + TypeScript (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`),
Tailwind CSS v4, React Router, Zustand, Vitest + Testing Library, ESLint
(typescript-eslint strict-type-checked, jsx-a11y, react-hooks, i18next) + Prettier,
`lucide-react` icons, `@fontsource/*` fonts. Persistence goes through **one small storage
module** (`src/store/storage.ts`, localStorage with an in-memory fallback, so the app works
when storage is unavailable). Games: DOM + CSS by default; Canvas 2D only where many
objects move at once. No game engine.

## Commands

```
npm run dev            # dev server (http://localhost:5173)
npm run build          # type-check + production build (dist/)
npm run lint           # ESLint, zero warnings allowed
npm run test           # Vitest once
npm run test:watch
npm run test:coverage  # coverage for src/engine and src/lib
npm run typecheck
npm run format         # Prettier
npm run i18n:review    # regenerate docs/km-ui-review.md
npm run content:review # regenerate docs/km-content-review.md
npm run layouts:nida   # regenerate src/layouts/khmer-nida.json from scripts/data (XKB)
npm run content:check  # validate lessons/words/sentences against the keys taught so far
```

`lint`, `test` and `build` must all pass before every commit. Do not push or deploy unless
the owner asks.

## Layout

```
src/engine/      typing engine: pure TS, no React/DOM, time always injected. Fully tested.
src/layouts/     keyboard layouts (english-qwerty.json, khmer-nida.json), finger map
src/content/     lessons, words, sentences (en, km) as JSON
src/games/       one folder per game, all using the shared GameFrame
src/components/  shared UI (ui/ primitives, TopBar, typing/, AdSlot, ...)
src/pages/       route pages
src/store/       storage module, settings, progress
src/styles/      design tokens (tokens.css), fonts
src/i18n/        en.json, km.json, useT()
src/lib/         scoring, Khmer helpers, small utilities
public/brand/    Zero Startup logo files (do not edit)
docs/            briefs, decisions, Khmer UI review list
```

## Typing engine contract (`src/engine`)

- Input pipeline: **capture layer → resolver → engine.** The capture layer (hidden,
  always-focused `<textarea>` in `TypingSurface`) emits `CaptureEvent`s: `key` events
  (`{ code, key, shiftKey, repeat, timestamp }`), `text` events (committed text from
  input/IME composition) or `delete`. A resolver turns them into `text` / `backspace` /
  `ignore`. The engine never sees DOM events.
- Held-down keys: auto-repeat is ignored for text keys; Backspace may repeat.
- English input: "auto" — read `event.key`; if a key produces a non-Latin character, switch
  to the physical `english-qwerty.json` map for the session and tell the player kindly.
- Error modes: `advance` (speed test: cursor moves on, Backspace fixes) and `block`
  (lessons/games: cursor waits).
- English WPM = correct characters left in the final text (spaces included) ÷ 5 ÷ minutes.
- **Accuracy (main number) = correct key presses ÷ all key presses** (`rawAccuracy`).
- Khmer: compare by code point after NFC; one key press = one keystroke even if it types
  several code points (correct only if all match). Main number = correct keystrokes per
  minute; WPM = that ÷ 5, labelled "keystrokes ÷ 5". U+200B never counts (optional to type)
  but marks allowed line breaks. Display whole clusters (Intl.Segmenter + coeng merge),
  never single code points in their own element; half-typed clusters have their own state.
- Every keystroke is kept in a compact log (`{ t, input, ok }`) so Ghost Race can replay it.
- Fair play: paste/drop blocked; hidden tab / window blur pauses timing.
- Performance: typing must feel instant on a cheap laptop. Do not re-render the whole text
  per key press (words are memoised components).

## Quality bar

- Meaningful unit tests for the engine and Khmer helpers, including edge cases.
- No `any` without a comment explaining why.
- Small focused components; no file over ~300 lines without a reason.
- Commit after each working step with a clear message.
- Work in phases; stop for review at the end of each phase. Each summary says what was
  built, how to run and test it, which checks ran and their real results, assumptions,
  what the owner must provide, and NiDA keys needing verification (`"verify": true`).

## Roadmap

1. Foundation ✅ · 1.5 Zero Startup design refresh · 2. Khmer (NiDA map from XKB,
   `/dev/keymap`, both input modes, on-screen keyboard, Khmer speed test) · 3. Learning loop
   (content schema, `content:check`, lessons, placement, results, progress) · 4. First game
   (Key Garden) + Games screen, review · 5. Balloon Pop + Cluster Builder · 6. Letter Rain,
   Ghost Race, Daily Sentence, XP, streaks, journey map, share card · 7. Launch polish
   (PWA, Help/About/Privacy, SEO, Lighthouse 90+, hosting docs).
