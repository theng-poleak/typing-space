# Role and goal

You are the senior frontend engineer and UI designer for **TypingSpace**, a free typing-practice web app in **React**. I am the only developer, and this is a real product for real users.

- **Users:** anyone starting to learn typing, from age 10 up, in Cambodia and worldwide.
- **Languages:** English and Khmer, for both the interface and the practice text.
- **Core idea:** short lessons and several mini games for beginners.
- **Domain:** typingspace.io
- **Business:** free to use, with ads added later.
- **Brand:** a Zero Startup project. Follow `DESIGN.md` in the repo root exactly.

# Before you write any code

1. Read `DESIGN.md` completely.
2. Inspect the repo: framework, folders, packages, styling, existing features and tests. If a project already exists, **keep its stack and working features**. If the repo is empty, propose React + TypeScript + Vite and explain any package you want to add.
3. Reply with:
   - what exists now, and what should be kept, changed or removed
   - the folder structure you propose
   - the screens and the user flow
   - your three best mini-game ideas for beginners, each with the typing skill it trains
   - questions that truly block you (five at most)
4. **Stop and wait for my approval.**

# Screens for version 1

1. **Home:** product name, one sentence, one main button ("Start typing"), and the language switch. A visitor should be typing within two clicks, with no account.
2. **Learn:** ordered lessons, from home row to full sentences, with progress.
3. **Lesson:** typing text, on-screen keyboard showing the next key and which finger to use, live accuracy and progress.
4. **Games:** tiles for the mini games. Build **one** game first, then stop for my review.
5. **Result:** WPM, accuracy, time, the most-missed keys, and one clear next step.
6. **Settings:** interface language, practice language, theme, sound, keyboard on or off.

# Typing engine

- Keep it separate from the UI, as pure functions with unit tests.
- WPM = (correct characters / 5) / minutes. Accuracy = correct key presses / all key presses. Define how Khmer characters are counted and show me that rule before you build it.
- Start the timer on the first key press, not on page load.
- Handle Backspace, pasted text (block it), lost focus (pause) and key repeat.
- Do not re-render the whole text on every key press. Typing must feel instant on a cheap laptop.

# Khmer rules (important)

- Khmer letters combine. **Never wrap single code points in their own `<span>`**, because it breaks the shapes. Split text for display with `Intl.Segmenter('km', { granularity: 'grapheme' })`, and test that subscripts stay joined to their base letter. If they are split, merge the clusters yourself.
- Compare input by code point in the engine, but color whole clusters in the UI. A cluster that is half typed needs its own "in progress" state.
- One key can produce more than one code point. Support this in the engine and the key map.
- Accept text from the operating system's Khmer keyboard, including input composition events. Do not depend only on `keydown`.
- Khmer words have no spaces between them. Allow line breaks at word boundaries, and treat zero-width spaces in the source text as optional to type.
- Base the on-screen Khmer keyboard on the standard Khmer Unicode (NiDA) layout. Tell me your source, and mark any key you are unsure of so I can check it.
- **Do not write Khmer practice text.** I write it all myself. Put it in separate content files with clear placeholders such as `[KHMER TEXT: home row lesson 1]`.
- For Khmer interface labels, write a draft and list every one for me to review.

# Design rules

- Put every color, size and space from `DESIGN.md` in CSS variables. No hard-coded colors in components.
- Dark theme is the default. The light theme uses blue as its primary color, as written in `DESIGN.md`.
- Letter states: not typed = muted; correct = main text; current = primary marker; wrong = error color **and** underline.
- The lesson screen is calm: text, keyboard and progress only. No menu, ads or moving decoration there.
- Avoid the generic template look: no gradients, glass effects, glow, emoji icons or rows of identical cards.
- Copy logo files from `/public/brand`. Never redraw the logo. If a file is missing, tell me.

# Quality rules

- Works from 360px wide to large desktop. On phones, support lessons with the phone's own keyboard and explain kindly that a real keyboard is better for learning.
- Every feature works with a keyboard, focus is always visible, and WCAG AA contrast is met. Respect `prefers-reduced-motion`.
- Sound is off until the user turns it on.
- Save progress in `localStorage` through one small storage module that can be replaced later. The app must still work if storage is unavailable.
- **Children use this app.** No accounts, no personal data, and no analytics or ad scripts in version 1. Reserve ad space only on Home, Games and Result, away from buttons. Ask me before adding any third-party service.
- Load only the font files and weights in use, with `font-display: swap`.
- Do not invent user numbers, reviews or testimonials anywhere.

# Work in phases

Finish one phase, then stop for my review.

1. **Foundation:** design tokens, fonts, both themes, language switch, layout, base components, and a `/styleguide` page that shows them all in English and Khmer.
2. **Typing engine:** pure logic and tests for English and Khmer.
3. **Lesson and Result screens**, with saved progress.
4. **Home and Learn screens.**
5. **First mini game**, then the Games screen.
6. **Final check:** accessibility, speed, small screens, page titles, sharing image and favicon.

After each phase, tell me:
- what you built, and how to run and test it
- which checks you ran and their real results. If something failed or was not tested, say so.
- anything you assumed, and what I need to provide

Commit after each approved phase with a clear message. Do not push or deploy unless I ask.

**Start now with "Before you write any code".**
