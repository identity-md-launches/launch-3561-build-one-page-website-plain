# Validation: hello

This is the worker's own report. It is not an independent certification.

## 1. Scope and assumptions

- Scope: the single page (`index.html` → `src/App.tsx`): the title, the paragraph, the click-count
  button and the live count. The export is `dist/`, served under the `/preview/` subpath during
  checks, so the relative asset URLs were exercised.
- Assumptions: "plain page" means minimal styling. That gives system fonts, one neutral background
  and one accent colour for the single action. The title stays lowercase `hello` as written in the
  brief. The paragraph is openly placeholder text. The share image `public/og.png` (copied to `dist/og.png`) is
  an earlier real 1024×1024 capture of the built page. `artifacts/card.png` is a fresh capture of the
  same export from this revision. It differs from `og.png` in 34,752 of 4,194,304 RGBA channel values
  (about 0.8%, anti-aliasing at glyph and button edges). Content and layout are the same.
- Variants: light theme only. There is no localisation and no routing.

## 2. Coverage (Better Interface, six domains)

| Domain | Status | Evidence |
| --- | --- | --- |
| Accessibility | Checked | Native `<button>`, one `<main>`, one `<h1>`, `lang="en"`. Keyboard: Tab focuses the button and `:focus-visible` gives `solid 2px rgb(45, 85, 200)` (seen in a screenshot). Enter and Space each count. The polite `role="status"` region exists before any update. The 44px target was measured at every width. Under reduced motion the transition is `0s` and there is no scale on press. Under forced colors the button border is painted (screenshot viewed). |
| Layout | Checked | No horizontal scroll at 320, 390, 768 and 1440. Title, text, button and count are all on the first screen at those widths (390: h1 top 306px, count bottom 528px of 844). Uses `margin-inline` and a wrapping counter row. DOM order matches reading order. |
| Writing | Checked (source) | Verb-first label "Count a click". Count strings are full and pluralised ("1 click", "N clicks"). Sentence case throughout. There are no error or empty states. |
| Typography | Checked | Three sizes (48, 18, 16px), descending from h1. Line-height 1.1 on the title, 1.6 on the body. Measure capped at 34rem. `balance` on the title and `pretty` on the paragraph. Tabular numbers on the count. Body text weight is 400 or more at 16px and above. |
| Colors | Checked | Semantic hex tokens. WCAG ratios computed from the token values: 16.45, 7.31, 6.47, 7.98 and 6.31 (focus ring). The probe's rendered contrast check passed. One filled action. |
| UI | Checked | `transition-property: transform, background-color` at 150ms (no `transition: all`). Press scale `0.96`. Hover gated by `(hover: hover)`. Flat surfaces, a single radius. There are no icons, loading, disabled or empty states, so those are Not applicable. |

Not performed: a real screen-reader session (a Playwright role query is not one); native 200%
browser zoom (only narrow viewports were tested); Firefox, Safari and physical devices; the RTL
mirror (the page is not localised).

## 3. Findings and fixes

| # | Severity | Location | Evidence | Change | Recheck |
| --- | --- | --- | --- | --- | --- |
| 1 | Medium | `src/styles.css:86` | The button had `border: 0` and an accent background only. In forced-colors mode backgrounds are replaced, so the button lost its visible edge. | `border: 1px solid transparent` | Forced-colors emulation: border computed as `solid 1px rgba(5, 0, 73, 0.8)` and visible in the screenshot. Layout is unchanged, and the button stays 44px tall (166×44). |
| 2 | Low (test, not product) | own e2e script | The reduced-motion check first read `transition-property`, which is `all` by default. That was a false failure. | The check now reads the duration (`0s`) and confirms there is no transform on press. | Passes |

No other findings. The design-critic probe reported no failures before or after the fix.

## 4. Verification (final source, final build)

| Command | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm test` | Vitest: 1 file, 3 tests passed (plural formatting, initial render, click counting) |
| `npm run build` | exit 0. `dist/index.html` 1.08 kB, `assets/index-*.css` 2.06 kB, `assets/index-*.js` 144.22 kB (46.37 kB gzip) |
| `node tests/browser-check.mjs` (Playwright 1.x, Chromium headless shell) | 33/33 passed: no console, page or resource errors and no horizontal overflow at 320, 390, 768 and 1440. First-screen placement and 44px target at each width. 0 → 1 click → 5 clicks with the mouse at each width. Tab focus ring, Enter and Space (count 2), reduced motion and forced colors at 390. |
| `node .imd/reads/skills/design-critic/scripts/taste.mjs --out test/scratch/taste` | exit 0, 16/16 passed (render, layout, targets, contrast, casing, tracking, eyebrows, type-sizes, type-faces, glyphs, slogans, repetition, copy-budget, chrome, motion, share). First screen at 390 confirmed on `shots/390.png`: title, paragraph, button and count are all visible. |
| `node tests/browser-check.mjs --card` → `artifacts/card.png` | Revision re-run: 33/33 passed again, then the card was saved. It is a Playwright viewport screenshot of the built `dist/` at 1024×1024, device scale 1, committed at `artifacts/card.png` (image/png). `file` reports `PNG image data, 1024 x 1024, 8-bit/color RGB`. Viewed: title, paragraph, button and `0 clicks` are visible. `npm ci && npm run build` left `dist/` byte-identical. |

Screenshots were viewed at 390 (focus state, forced colors, probe) and at 1024 (card). They were
written to the scratch area, which is not submitted.

Environment note: the downloaded Chromium needed system libraries the machine lacks (libatk,
libgbm, libasound, X11 libs). These were fetched with `apt-get download` and extracted into the
scratch area for `LD_LIBRARY_PATH`. Nothing was installed system-wide or committed.

## 5. Completion

Complete for the stated scope. Remaining limitations: only headless Chromium was used. Fonts are
`system-ui`, so other platforms render a different face (on this Linux machine the fallback
rendered 600 and 700 weights, and whether 600 was synthesised was not checked). The unperformed
checks are listed in section 2.
