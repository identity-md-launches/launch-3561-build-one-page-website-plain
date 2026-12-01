# Validation: hello

This is the worker's own report. It is not an independent certification.

## 1. Scope and assumptions

- This revision's request: change the button label to "count again", keep everything else as it is,
  keep `cards/2.png`, and add a framed 1024×1024 preview card at `cards/3.png` inside the published
  site.
- Label: `src/App.tsx:16` now reads `count again`, in lowercase exactly as the brief writes it. The
  title, paragraph, count, styles, tokens, metadata, favicon and share image are unchanged.
- Card: `public/cards/3.png`, copied by Vite to `dist/cards/3.png` (served at `/cards/3.png`). It is
  made by `scripts/make-card.mjs`. The middle is a real Chromium screenshot of the built `dist/`,
  taken at 506×357 CSS pixels and device scale 2, so it is 1012×714 pixels and fills the width
  between the outlines without resampling. The frame, header and captions are laid out in HTML and
  captured at 1024×1024.
- Choices the brief leaves open: the 96px header is measured inside the outline with its 6px line
  below it, the captions sit side by side, and the small labels are `#6b6b6b`.
- Kept as is: `cards/2.png`, `og.png` (the `og:image`) and `artifacts/card.png`. The share image
  still shows the first version of the page.

## 2. Coverage (Better Interface, six domains)

| Domain | Status | Evidence |
| --- | --- | --- |
| Accessibility | Checked (rendered) | Native `<button>` whose accessible name is its label, "count again". One `<main>`, one `<h1>`, `lang="en"`. Tab focuses the button with `solid 2px rgb(45, 85, 200)`. Enter and Space each count. `role="status"` is present from the first render. Reduced motion and forced colors checked at 390. |
| Layout | Checked (rendered) | No horizontal scroll at 320, 390, 768 or 1440. Title, text, button and count are on the first screen (390: h1 top 335px, count bottom 499px of 844). The button is 156×44px at every width. |
| Writing | Checked (rendered) | The label is verb-first and requested by the brief. See limitation 1. |
| Typography | Checked (rendered) | Three sizes (48, 18, 16px), one family, unchanged. The label stays on one line. |
| Colors | Checked | Tokens unchanged. The probe's rendered contrast check passed. Card label `#6b6b6b` on white is 5.33:1, computed from the values. |
| UI | Checked (source and rendered) | Unchanged: named transitions, press scale, hover only under `(hover: hover)`, flat surfaces. |

Not performed: a real screen-reader session, native 200% browser zoom, WebKit/Safari (Playwright's
WebKit could not start here for missing system libraries), Firefox, physical devices and an RTL
mirror (the page is not localised).

## 3. Findings and fixes

| # | Severity | Location | Evidence | Change | Recheck |
| --- | --- | --- | --- | --- | --- |
| 1 | Low (test) | `src/App.test.tsx:25`, `tests/browser-check.mjs:58` | The checks looked the button up by its old label. | They now use `count again`, and the browser check asserts the exact text at each width. | 3/3 and 41/41 pass |
| 2 | Low (tooling) | `tests/browser-check.mjs:92` | `--card` without a path would overwrite `public/cards/2.png`, which must be kept. | `--card` now needs a path. | `cards/2.png` unchanged (section 4) |

There were no product findings. The design-critic probe reported no failures.

## 4. Verification (final source, final build)

| Command | Result |
| --- | --- |
| `npm ci` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm test` | Vitest: 1 file, 3 tests passed |
| `npm run build` | exit 0. `dist/index.html` 1.08 kB, CSS 2.06 kB, `assets/index-BOwuy8yz.js` 144.17 kB (46.33 kB gzip). CSS bundle unchanged from the previous version. |
| `node tests/browser-check.mjs` (Playwright, Chromium headless shell) | 41/41 passed at 320, 390, 768 and 1440: no console, page or resource errors, no overflow, exact paragraph and label text, first-screen placement, 44px target, 0 → 1 → 5 clicks; keyboard, reduced motion and forced colors at 390 |
| `node scripts/make-card.mjs` | `public/cards/3.png` saved. Its pixel checks passed: 1024×1024, unbroken 6px outline and both 6px lines, white inside them, `#FFF27A` present, 0 pixels differ between the page capture and the card |
| `npm run build` (again, so the card is in the export) | exit 0. `cmp` confirms `dist/cards/3.png` equals `public/cards/3.png` |
| `file dist/cards/3.png` | PNG image data, 1024 x 1024, 8-bit/color RGB |
| `sha256sum public/cards/2.png dist/cards/2.png` | both `ddd308cf7760e1548b1f28294b163d0f18883dc4f3e2a89e567eea979a18439c`, the same as before this revision |
| `node .imd/reads/skills/design-critic/scripts/taste.mjs --out test/scratch/taste` | exit 0, 16/16 passed |

I viewed `dist/cards/3.png` and the probe's 390 screenshot: the title, paragraph, "count again" button
and "0 clicks" are visible in both. The screenshots are in the scratch area, which is not submitted.

## 5. Completion

Complete for the stated scope. Limitations:

1. The lowercase label sits beside a sentence-case paragraph. The brief's wording wins over the
   sentence-case rule.
2. Only headless Chromium was used. Fonts are `system-ui`, so other platforms render another face.
3. The share image `og.png` still shows the first version of the page.
