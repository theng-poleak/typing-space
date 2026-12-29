# Decisions

Where the first brief and the second brief (`brief-v2.md`) or `DESIGN.md` disagreed. Approved
by the owner on 2026-12-29.

| #   | Topic                              | Decision                                                                                                                                                                                                                                                         |
| --- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Wrong key feedback                 | No shake. Error colour + underline in the text; on the on-screen keyboard the wrong key gets an error border and a small ×. Nothing moves near the text while typing.                                                                                            |
| 2   | Main accuracy number               | Correct key presses ÷ all key presses (`rawAccuracy`). Net accuracy stays available.                                                                                                                                                                             |
| 3   | Sound                              | Off by default.                                                                                                                                                                                                                                                  |
| 4   | Progress storage                   | `localStorage` through one small module with an in-memory fallback. `idb-keyval` removed.                                                                                                                                                                        |
| 5   | Ad slot                            | Home, Games and Result only, away from buttons. Never in lessons or games.                                                                                                                                                                                       |
| 6   | Phones                             | Allowed: lessons use the phone keyboard (text input mode) with a kind note that a real keyboard is better. Games may still need a keyboard.                                                                                                                      |
| 7   | Khmer UI labels                    | Claude drafts them in `km.json` and lists each one in `km-ui-review.md`. Khmer practice text stays the owner's (`[KHMER TEXT: …]` placeholders).                                                                                                                 |
| 8   | Scope and phases                   | Original 6-game scope kept; build and review one game (Key Garden) first.                                                                                                                                                                                        |
| 9   | Khmer font                         | Kantumruy Pro (per DESIGN.md).                                                                                                                                                                                                                                   |
| 10  | Finger colours (proposed, Phase 2) | DESIGN.md has no finger colours. Four soft tokens (`--finger-*`, same colour for the same finger on both hands) appear only as a thin stripe at the bottom of each on-screen key; the next key's finger is also named in words. **Owner to approve or replace.** |
| 11  | Khmer Space (proposed, Phase 2)    | Built-in NiDA follows XKB: Space types U+200B (optional, never counted) and Shift+Space a visible space. Hints ask for Shift+Space where the text has a space. **Owner to confirm against Windows NiDA.**                                                        |

Earlier decisions (Phase 1 review): UI and typing language are separate switches; speed test
uses "advance" mode, lessons and games "block" mode; English WPM counts correct characters
left in the final text, spaces included; pause resumes ("Press any key to keep going") with a
"Start over" button; Khmer KPM counts correct keystrokes only; English input is "auto"
(OS layout first, physical QWERTY fallback when the OS produces non-Latin characters).
