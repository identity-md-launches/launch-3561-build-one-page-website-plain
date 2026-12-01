# Validation: hello

This is the worker's own report. It is not an independent certification.

## 1. Scope and assumptions

- This revision's request: change the paragraph to say "this page has been changed once", keep
  everything else as it is, and save a real 1024×1024 capture of the finished page at `cards/2.png`
  inside the published site.
- Change made: `src/App.tsx:13` now reads `This page has been changed once.` It starts with a capital
  letter because the page uses sentence case. Nothing else on the page changed. The title, button,
  count, styles, tokens, metadata and favicon are as they were. The unit test (`src/App.test.tsx`)
  and the browser check (`tests/browser-check.mjs`) now assert the new text. `--card` in the browser
  check now writes `public/cards/2.png` by default.
- `cards/2.png`: saved as `public/cards/2.png`, so Vite copies it to `dist/cards/2.png` (served at
  `/cards/2.png`, relative to the site root). It is a Playwright viewport screenshot of the built
  `dist/` served under `/preview/`, at 1024×1024 with device scale 1. `file` reports `PNG image data,
  1024 x 1024, 8-bit/color RGB`. I viewed it: title `hello`, "This page has been changed once.", the
  "Count a click" button and `0 clicks` are visible. `cmp` confirms `dist/cards/2.png` is
  byte-identical to `public/cards/2.png`.
- Kept as is: `public/og.png` (the `og:image`) and `artifacts/card.png` are earlier captures and still
  show the first paragraph text. They were left unchanged because the brief said to keep everything
  else as it is. To refresh the share image, point `og:image` at `./cards/2.png` or copy the new
  capture over `public/og.png`.

## 2. Coverage (Better Interface, six domains)

The change only touches copy, so the review rechecked every domain against the new text and found
nothing new.

| Domain | Status | Evidence |
| --- | --- | --- |
| Accessibility | Checked (rendered) | Native `<button>`, one `<main>`, one `<h1>`, `lang="en"`. Tab focuses the button with `solid 2px rgb(45, 85, 200)`. Enter and Space each count. Polite `role="status"` region is present from the first render. 44px target at every width. Reduced motion gives a `0s` transition and no scale on press. Forced colors paints the button border. |
| Layout | Checked (rendered) | No horizontal scroll at 320, 390, 768 or 1440. Title, text, button and count are all on the first screen (390: h1 top 335px, count bottom 499px of 844). The shorter paragraph is one line at every measured width. |
| Writing | Checked (source) | The new sentence is plain and in sentence case. The button label is verb-first. Count strings are full and pluralised. |
| Typography | Checked | Three sizes (48, 18, 16px). The paragraph keeps `--text-body`, `text-wrap: pretty` and the 34rem measure. |
| Colors | Checked | Tokens unchanged. Paragraph `#4f5560` on `#fcfcfd` is 7.31:1, computed from the token values. The probe's rendered contrast check passed. |
| UI | Checked | Unchanged: named transitions, press scale, hover only under `(hover: hover)`, flat surfaces. |

Not performed: a real screen-reader session, native 200% browser zoom, Firefox, Safari, physical
devices and an RTL mirror (the page is not localised).

## 3. Findings and fixes

| # | Severity | Location | Evidence | Change | Recheck |
| --- | --- | --- | --- | --- | --- |
| 1 | Low (test) | `src/App.test.tsx:18` | The test searched for the old placeholder text. | It now asserts the exact new sentence. | `npm test`: 3/3 pass |
| 2 | Low (tooling) | `tests/browser-check.mjs:90-99` | `--card` wrote the first job's `artifacts/card.png`. | It now writes `public/cards/2.png` by default, or the path given with `--card=path`. | The card was saved and copied to `dist/cards/2.png` |

There were no product findings. The design-critic probe reported no failures.

## 4. Verification (final source, final build)

| Command | Result |
| --- | --- |
| `npm ci` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm test` | Vitest: 1 file, 3 tests passed (plural formatting, initial render with the new paragraph, click counting) |
| `npm run build` | exit 0. `dist/index.html` 1.08 kB, `assets/index-*.css` 2.06 kB, `assets/index-D4RskZ7N.js` 144.17 kB (46.33 kB gzip) |
| `node tests/browser-check.mjs --card` (Playwright from a global `@playwright/mcp` install, Chromium headless shell) | 37/37 passed. No console, page or resource errors and no horizontal overflow at 320, 390, 768 and 1440. The paragraph reads exactly "This page has been changed once." at each width. First-screen placement and 44px target at each width. 0 → 1 click → 5 clicks with the mouse at each width. Tab focus ring, Enter and Space (count 2), reduced motion and forced colors at 390. Then `public/cards/2.png` was saved. |
| `npm run build` (again, so the card is in the export) | exit 0. `dist/cards/2.png` present, same bytes as the source. The page bundle hash did not change. |
| `node .imd/reads/skills/design-critic/scripts/taste.mjs --out test/scratch/taste` | exit 0, 16/16 passed (render, layout, targets, contrast, casing, tracking, eyebrows, type-sizes, type-faces, glyphs, slogans, repetition, copy-budget, chrome, motion, share). I confirmed the first screen at 390 on `shots/390.png`: title, paragraph, button and count are all visible. |

The probe and check screenshots were written to the scratch area, which is not submitted.

## 5. Completion

Complete for the stated scope. Remaining limitations: only headless Chromium was used. Fonts are
`system-ui`, so other platforms render a different face. The share image `og.png` still shows the
first version's text (see section 1). The unperformed checks are listed in section 2.
