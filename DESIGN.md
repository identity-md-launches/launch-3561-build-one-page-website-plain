# DESIGN.md: hello again

Facts below are taken from the final source (`src/styles.css`, `src/App.tsx`, `index.html`,
`public/`) and confirmed against the built export in headless Chromium (see `VALIDATION.md`).

## Overview

A plain, single-screen page: a lowercase `hello again` title, one short paragraph ("This page has been
changed once.") and a button that counts clicks, with the running count beside it. The brief asked for a plain page, so
the system is deliberately small. It has one neutral background, dark text, one filled accent
action, no imagery, no cards and no decoration. Hierarchy comes from size and weight alone. The
content sits in a single left-aligned column, centred in the viewport on every width.

System-wide rules: one filled action per view, every colour comes from a role token, and all type
sizes come from the three-step scale. The vertically centred, single-column arrangement belongs to
this page and is not a rule for future pages.

## Colors

Hex notation. All tokens are defined on `:root` in `src/styles.css:2-9`, and components reference
only these names.

| Token | Value | Role |
| --- | --- | --- |
| `--color-bg` | `#fcfcfd` | Page background (`body`), also `theme-color` in `index.html` |
| `--color-text` | `#1b1d22` | Primary text: title, click count |
| `--color-text-secondary` | `#4f5560` | Supporting prose: the paragraph |
| `--color-accent-solid` | `#2d55c8` | Fill of the one primary action (`.button`) |
| `--color-accent-solid-hover` | `#2449ad` | Fill of the primary action on hover (pointer devices only) |
| `--color-on-accent` | `#ffffff` | Text on the accent fill |
| `--color-focus` | `#2d55c8` | Keyboard focus ring |

Contrast ratios, computed with the WCAG formula from these exact token values (which the browser
renders unmodified, with no alpha or overlays): text on bg 16.45:1, secondary on bg 7.31:1, white
on accent 6.47:1, white on hover 7.98:1, focus ring on bg 6.31:1. The design-critic probe's
rendered contrast check also passed. The favicon (`public/favicon.svg`) reuses the accent and white
values as literals because SVG files cannot read CSS tokens.

There is no dark theme and no status colours, because nothing on the page needs them.

## Typography

- Family: `--font-sans` = `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
  (`src/styles.css:11`). No web fonts are loaded, so each platform renders its own UI face.
- Scale (`src/styles.css:12-14`), three sizes:

| Token | Size | Used by | Weight | Line-height | Tracking |
| --- | --- | --- | --- | --- | --- |
| `--text-title` | 3rem (48px) | `.page-title` (h1) | 700 | 1.1 | -0.02em |
| `--text-body` | 1.125rem (18px) | `.page-text` | 400 | 1.6 | normal |
| `--text-ui` | 1rem (16px) | `body`, `.button` (600), `.counter-value` | 400 / 600 | 1.5 | normal |

- Wrapping: the heading uses `text-wrap: balance`, the paragraph uses `text-wrap: pretty` and a
  `--measure` cap of 34rem (about 60 to 65 characters at 18px). The button label is `nowrap`.
- The changing count uses `font-variant-numeric: tabular-nums`, so the text beside it does not shift.
- Font smoothing is set once on `:root`.
- Copy is sentence case. Two strings are lowercase exactly as the briefs requested them: the title
  `hello again` (also the document `<title>` and `og:title`) and the button label `count again`.
- At 320 wide the 48px title wraps to two balanced lines ("hello" / "again"); at 390, 768 and
  1440 wide (the widths measured) it sits on one line. Nothing else changes.

## Layout

- Spacing tokens (`src/styles.css:16-20`): `--space-2` 0.5rem, `--space-3` 0.75rem, `--space-4` 1rem,
  `--space-6` 1.5rem, `--space-8` 2rem.
- `.page` (`src/styles.css:45-55`) is the only layout primitive. It is a grid with a `--space-6` gap
  between title, paragraph and counter, with `min-height: 100svh` (falling back to `100vh`) and
  `align-content: center`. Its width is capped at `--measure` plus the inline padding, it is centred
  with `margin-inline: auto`, and its padding is `--space-8` block and `--space-6` inline.
- `.counter` is a wrapping flex row (gap `--space-3` row and `--space-4` column) that keeps the count
  next to the button and lets it drop below the button if space runs out.
- Responsive behaviour: there are no breakpoints. The column narrows with the viewport and the text
  rewraps. Measured at 320, 390, 768 and 1440 wide: there is no horizontal scroll, and the whole
  page, including the button and the count, sits on the first screen. The capture in
  `public/cards/4.png` (served at `/cards/4.png`) shows the same layout at 506 CSS pixels wide.

## Elevation & Depth

Flat. There are no shadows and no layered surfaces. The button's only edge is a 1px transparent
border, which stays invisible normally and is painted by the system in forced-colors mode.

## Shapes

One radius: `--radius-control` 0.5rem (8px), used on `.button`. Nothing else has a radius.

## Components

### Primary button: `.button` (`src/styles.css:82-118`, used in `src/App.tsx:15`)

- A native `<button type="button">` with a verb-first label ("count again"). It is
  lowercase exactly as the brief requested, like the title.
- At least 44px tall (`min-height: 2.75rem`), with padding `--space-2` / `--space-6`.
- States: hover darkens to `--color-accent-solid-hover` inside `@media (hover: hover)`. The
  `:focus-visible` state draws a 2px solid `--color-focus` outline offset 2px. `:active` scales to
  `0.96` with a 150ms `ease-out` transition on `transform, background-color`, and only under
  `prefers-reduced-motion: no-preference`.
- Keyboard: Tab reaches it first; Enter and Space activate it (native behaviour).

### Click count: `.counter-value` (`src/App.tsx:18`)

- A `<p role="status" aria-live="polite">`. It is present with "0 clicks" on first render, so later
  updates are announced politely.
- Text comes from `formatClicks(count)` in `src/App.tsx`: "1 click" for one and "N clicks" otherwise.
  These are full strings, not fragments joined around the number.

## Assets

- `public/favicon.svg`: accent square favicon. `public/og.png`: the `og:image` share card, a real
  1024×1024 capture of the first version of the page (it still shows the first paragraph text).
- `public/cards/2.png`: a real 1024×1024 viewport capture of the second version of the page, copied to
  `dist/cards/2.png` and served at `/cards/2.png`. It is not shown on the page.
- `public/cards/3.png`: the preview card for the third version ("no. 3"), copied to `dist/cards/3.png`
  and served at `/cards/3.png`. It is kept byte for byte as delivered and still shows the title `hello`.
- `public/cards/4.png`: the preview card for this version, made by `scripts/make-card.mjs`, copied to
  `dist/cards/4.png` and served at `/cards/4.png`. It is not shown on the page. The card has its own
  look, set by the brief and not part of the page's tokens: 1024×1024, white, 6px black outline, all
  text monospace (DejaVu Sans Mono). From the top, inside the outline:
  - a 96px header with 32px text, "plain-page-test" bold at the left and "no. 4" at the right
    (32px side padding), then a 6px black line;
  - a 1012×558 real screenshot of the built page, edge to edge (captured at 506×279 CSS pixels,
    device scale 2, embedded without resampling). It takes 558 of the card's 1024 rows, more than half;
  - a 352px caption band: five 56px-tall boxes, 10px apart, 24px from the outline at each side, each
    with a `#FFF27A` fill, a 2px black outline and square corners, holding one line of 20px text with
    14px padding. A caption that does not fit is cut at the widest prefix that fits and ends with
    three full stops `...` (measured in the browser, not CSS `text-overflow`). All five brief captions
    are cut at this size.

## Do's and Don'ts

- Do take every colour, size, space and radius from the tokens in `src/styles.css`. Add a role token
  rather than reusing one for a different job.
- Do keep one filled `.button` per view. A secondary action should be an unfilled control, not a
  second accent fill.
- Do keep sizes on the three-step scale. A new heading level should sit between `--text-title` and
  `--text-body`.
- Don't remove the transparent border or the focus outline from `.button`.
- Don't add motion outside `prefers-reduced-motion: no-preference`, and always name the transitioned
  properties.
- To add a page: wrap its content in `<main className="page">`, give it one `h1.page-title`, use
  `p.page-text` for prose and `.button` for its single main action. Keep hash routing or a separate
  HTML entry, because the export is served statically with relative URLs.
