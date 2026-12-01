# Validation: hello again

This is the worker's own report. It is not an independent certification.

## 1. Scope and assumptions

- This revision's request: change the page title to "hello again", keep everything else as it is,
  keep `cards/2.png` and `cards/3.png`, and add a framed 1024×1024 preview card at `cards/4.png`
  inside the published site.
- Title: the visible heading `src/App.tsx:12`, the document `<title>` `index.html:6` and `og:title`
  `index.html:9` now read `hello again`, in lowercase exactly as the brief writes it. The paragraph,
  button label, count, styles, tokens, spacing, description, favicon and share image are unchanged.
  The CSS bundle hash (`index-DI7yrZzu.css`) is the same as before this revision.
- Card: `public/cards/4.png`, copied by Vite to `dist/cards/4.png` (served at `/cards/4.png`). It is
  made by `scripts/make-card.mjs`. The middle is a real Chromium screenshot of the built `dist/`,
  taken at 506×279 CSS pixels and device scale 2, so it is 1012×558 pixels. It fills the width between
  the outlines without resampling and takes 558 of the card's 1024 rows (more than half).
- Choices the brief leaves open: the 96px header is measured inside the outline, with its 6px line
  below it. There is no line between the screenshot and the captions, since the brief does not ask for
  one. The "thin black outline" on each caption box is 2px. Captions are 20px DejaVu Sans Mono. A cut
  caption ends with three full stops (`...`), not the single `…` character, as the brief writes it.
- Captions as drawn (all five are too long for one line at this size, so all five are cut):
  1. `the title of this page should say hello again and nothing else should chan...`
  2. `keep the paragraph exactly as it is now, with the same words and the same...`
  3. `the button should stay blue and keep counting clicks the same way it did b...`
  4. `please leave the spacing around the title, the paragraph and the button un...`
  5. `nothing on this page should move, and no new parts should be added anywher...`
- Kept as is: `cards/2.png`, `cards/3.png`, `og.png` (the `og:image`) and `artifacts/card.png`.
  `cards/3.png` and the share image still show earlier versions of the page.

## 2. Coverage (Better Interface, six domains)

| Domain | Status | Evidence |
| --- | --- | --- |
| Accessibility | Checked (rendered) | The heading's accessible name is "hello again" (Vitest `getByRole("heading", { level: 1, name: "hello again" })`). One `<main>`, one `<h1>`, `lang="en"`. Tab focuses the button with `solid 2px rgb(45, 85, 200)`. Enter and Space each count. Reduced motion and forced colors checked at 390. |
| Layout | Checked (rendered) | No horizontal scroll at 320, 390, 768 or 1440. Title, text, button and count are on the first screen (390: h1 top 335px, count bottom 499px of 844; 320: h1 top 294px, count bottom 540px of 844). Viewed the 390 probe screenshot and the 320 check screenshot. |
| Writing | Checked | The title is the brief's exact wording. The document title and `og:title` match the heading, so a shared link names the page the same way. |
| Typography | Checked (rendered) | Three sizes (48, 18, 16px), one family, unchanged. At 320 the longer title wraps to two balanced lines ("hello" / "again"); at 390 and wider it is one line. |
| Colors | Checked | Tokens unchanged. The probe's rendered contrast check passed. |
| UI | Checked (source and rendered) | Unchanged: named transitions, press scale, hover only under `(hover: hover)`, flat surfaces. |

Not performed: a real screen-reader session, native 200% browser zoom, WebKit/Safari, Firefox,
physical devices and an RTL mirror (the page is not localised).

## 3. Findings and fixes

| # | Severity | Location | Evidence | Change | Recheck |
| --- | --- | --- | --- | --- | --- |
| 1 | Low (test) | `src/App.test.tsx:18`, `tests/browser-check.mjs:52` | The checks expected the old title or did not check it. | The unit test looks the heading up as "hello again"; the browser check asserts the h1 and `document.title` at each width. | 3/3 and 45/45 pass |
| 2 | Low (observation) | `src/styles.css:57-64` | At 320 wide the title takes two lines (h1 top moves from 335 to 294px against 390). | None: `text-wrap: balance` gives an even break, nothing overflows, and the brief says to keep everything else as it is. | 320 screenshot viewed |

There were no product findings. The design-critic probe reported no failures.

## 4. Verification (final source, final build)

Chromium (Playwright 1.x headless shell, installed outside the repository) first failed to start
with `libatk-1.0.so.0: cannot open shared object file`. The missing libraries were downloaded with
`apt-get download`, unpacked with `dpkg-deb -x` outside the repository, and loaded via
`LD_LIBRARY_PATH`. Nothing was installed system-wide.

| Command | Result |
| --- | --- |
| `npm ci` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm test` | Vitest: 1 file, 3 tests passed |
| `npm run build` | exit 0. `dist/index.html` 1.09 kB, CSS 2.06 kB (unchanged), `assets/index-BFp7i_0A.js` 144.17 kB (46.33 kB gzip) |
| `node tests/browser-check.mjs` | 45/45 passed at 320, 390, 768 and 1440: no console, page or resource errors, title "hello again" (h1 and document title), exact paragraph and label text, no overflow, first-screen placement, 44px target, 0 → 1 → 5 clicks; keyboard, reduced motion and forced colors at 390 |
| `node scripts/make-card.mjs` | `public/cards/4.png` saved, 82,556 bytes. Its checks passed: page title "hello again" in the capture source, no page errors, page fits the capture, monospace font (equal glyph widths), each caption on one line with no overflow, bold name at the left and "no. 4" at the right, 1024×1024, unbroken 6px outline, 6px header line, white inside the outline, five `#FFF27A` boxes each with a black top and bottom edge, 0 pixels differ between the page capture and the card |
| `npm run build` (again, so the card is in the export) | exit 0. `cmp` confirms `dist/cards/4.png` equals `public/cards/4.png` |
| `file dist/cards/4.png` | PNG image data, 1024 x 1024, 8-bit/color RGB |
| `sha256sum public/cards/2.png dist/cards/2.png` | both `ddd308cf7760e1548b1f28294b163d0f18883dc4f3e2a89e567eea979a18439c`, unchanged |
| `sha256sum public/cards/3.png dist/cards/3.png` | both `26ca2f9b91d9b784a15b7adf501ec38ca89a285373491ad4cff4b0f8c6a067ab`, unchanged |
| `node .imd/reads/skills/design-critic/scripts/taste.mjs --out test/scratch/taste` | exit 0, 16/16 passed (share: title "hello again", favicon, og:title, og:image, description) |

I viewed `dist/cards/4.png`, the probe's 390 screenshot and the 320 check screenshot. The title "hello
again", the paragraph, the "count again" button and "0 clicks" are visible in each. The screenshots
are in the scratch area, which is not submitted.

## 5. Completion

Complete for the stated scope. Limitations:

1. Only headless Chromium was used. Fonts are `system-ui`, so other platforms render another face,
   and the title may wrap at a different width.
2. The share image `og.png` still shows the first version of the page, and `cards/3.png` the third;
   both were kept as the brief asks.
3. The lowercase title and label sit beside a sentence-case paragraph. The brief's wording wins.
