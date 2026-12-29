# Zero Startup design system

The shared look for every Zero Startup product. First product: TypingSpace.

## 1. Idea

**Start from zero, go up.** Bold, flat, direct. Black space, one bright green, big block letters.

- The **slashed zero** is the symbol. Its slash points up and right: progress.
- The **slash angle** (about 28° from vertical) is the only decorative angle. Use it for a panel edge, a progress marker or a transition.
- One strong thing per screen. Everything else stays quiet.

## 2. Color

Green means "go": the main action, the current position, success. If everything is green, nothing is.
Aim for about 75% background and surfaces, 15% text, 10% green.

### Dark theme (default)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#121412` | Page background |
| `--surface` | `#1C1F1C` | Cards, panels, keyboard keys |
| `--border` | `#343934` | Decorative dividers |
| `--control-border` | `#6E766B` | Edges of inputs and outline buttons |
| `--text` | `#F4F6F1` | Main text |
| `--text-muted` | `#A3AA9F` | Secondary text, letters not typed yet |
| `--primary` | `#C8F135` | Main button, current key, progress |
| `--on-primary` | `#121412` | Text and icons on green |
| `--link` | `#C8F135` | Links, focus ring |
| `--error` | `#FF7A6B` | Mistakes |
| `--reward` | `#FFD21F` | Stars, streaks, new record only |

### Light theme

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F4F6F1` | Page background |
| `--surface` | `#FFFFFF` | Cards, panels, keyboard keys |
| `--border` | `#D5DAD0` | Decorative dividers |
| `--control-border` | `#7E867A` | Edges of inputs and outline buttons |
| `--text` | `#121412` | Main text |
| `--text-muted` | `#5A6157` | Secondary text, letters not typed yet |
| `--primary` | `#1B34E8` | Main button, current key, progress |
| `--on-primary` | `#FFFFFF` | Text and icons on blue |
| `--link` | `#1B34E8` | Links, focus ring |
| `--error` | `#C22A1C` | Mistakes |
| `--reward` | `#FFD21F` | Star fill, always with a dark outline |

### Color rules

- Never put green text or green icons on white or off-white. Contrast is only 1.3:1. The light theme uses blue instead.
- Never put blue `#1B34E8` text on black. Contrast is only 2.4:1.
- Text on green is always `#121412`, never white.
- Never show right or wrong by color alone. Add an underline, icon or shape.
- Flat color only: no gradients, glows or glass effects.

## 3. Type

| Role | English | Khmer |
|---|---|---|
| Display: page titles, scores, game names | Anton 400, uppercase | Kantumruy Pro 700 |
| Interface and body | Kantumruy Pro 400 / 600 | Kantumruy Pro 400 / 600 |
| Typing text | JetBrains Mono 500 | Kantumruy Pro 500 |

- Anton has **no Khmer letters**. Khmer headings must use Kantumruy Pro 700, never a system fallback.
- Use Anton only at 28px or larger, and only for a few words. Never for paragraphs or buttons.
- Khmer line height is at least 1.7, because vowels and subscripts sit above and below the line.
- Never add letter spacing to Khmer. It breaks the words visually.
- Sizes (px): 14, 16, 20, 28, 40, 64, 96. Body is at least 16. Typing text is 28 on phones and 36 on computers.
- Numbers that change live (WPM, timer) use `font-variant-numeric: tabular-nums`, or a fixed-width box if the font lacks it.

## 4. Space and shape

- Spacing (px): 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Corners (px): 8 for keys and inputs, 12 for buttons, 20 for cards and game tiles.
- Separate things with surface color and space. No drop shadows.
- Content is at most 1120px wide. The typing text is at most 820px wide.
- Touch targets are at least 44 x 44px.

## 5. Components

- **Primary button:** `--primary` fill, `--on-primary` text, 600 weight, 48px tall. One per screen.
- **Secondary button:** transparent, 1px `--control-border`, `--text` label.
- **Focus:** 3px solid `--link` outline with a 2px gap, on every control.
- **Game tile:** `--surface`, Anton name, one-line description, best score. On hover or focus, a slash-angled `--primary` edge slides in.
- **Keyboard key:** `--surface` with 8px corners. The next key fills with `--primary`. A wrong key shows an `--error` border and a small x.
- **Progress bar:** 8px tall, flat, `--primary` fill, with its leading end cut at the slash angle.
- **Result:** one huge Anton number (WPM), then accuracy and time in smaller text.
- **Icons:** simple 2px outline icons, one set. No emoji as icons.

## 6. Motion

- 120-200ms for small changes, up to 400ms for a result or level change. Ease out.
- Signature moment: the green slash shoots up through the zero when a level is completed.
- Nothing moves near the text while someone is typing.
- With `prefers-reduced-motion`, show the final state with no movement.

## 7. Logo

| Place | File from the logo pack |
|---|---|
| Dark background | `zero-startup-dark-one-line.svg` |
| Light background | `zero-startup-light-one-line.svg` |
| Small square places | `zero-startup-dark-icon.svg` |

- Never redraw, recolor, stretch or rotate it. Keep clear space of about half its height on each side.
- Inside a product, the **product name leads**. Zero Startup appears small in the footer: "A Zero Startup project".

## 8. Voice

- Short, friendly and direct, for someone aged 10 or an adult beginner.
- Encourage without fake praise: "3 mistakes. Try the K key again."
- Buttons say what happens: "Start typing", "Play again", "Next lesson".
