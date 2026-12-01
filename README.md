# hello again

A plain one-page website: the title `hello again`, one short paragraph ("This page has been changed once.")
and a button that counts clicks. It is built with Vite, React and TypeScript. The finished static export is
committed in `dist/` and uses relative asset URLs (`base: "./"`), so it works from any folder, an
IPFS gateway subpath or an ENS name.

## Install

Requires Node 18+ (built with Node 22.23.2, npm 10.9.8).

```sh
npm ci
```

## Preview

```sh
npm run dev        # development server with hot reload
npm run preview    # serves the built dist/ the way a static host would
```

You can also open `dist/` with any static file server. There is no backend and nothing to configure.

## Rebuild

```sh
npm run build      # runs tsc --noEmit, then vite build into dist/
```

Commit the regenerated `dist/` with the source. The publisher serves the committed export and does
not rebuild it.

Other scripts:

```sh
npm run typecheck  # tsc --noEmit
npm test           # vitest unit and interaction tests (jsdom)
```

## Project layout

| Path | Contents |
| --- | --- |
| `index.html` | Title, description, favicon, `og:title`, `og:image` |
| `src/App.tsx` | Page markup and click counter (`formatClicks`) |
| `src/styles.css` | Design tokens and all styles (see `DESIGN.md`) |
| `src/App.test.tsx` | Vitest tests for rendering and counting |
| `public/favicon.svg`, `public/og.png` | Favicon, and the share image (a real 1024×1024 capture of the first version of the page) |
| `public/cards/2.png` → `dist/cards/2.png` | A real 1024×1024 capture of the second version of the page, served at `/cards/2.png` (kept unchanged) |
| `public/cards/3.png` → `dist/cards/3.png` | The 1024×1024 preview card no. 3 for the third version, served at `/cards/3.png` (kept unchanged) |
| `public/cards/4.png` → `dist/cards/4.png` | The 1024×1024 preview card no. 4 for this version, served at `/cards/4.png`: a header, a real screenshot of the built page and five cut captions |
| `scripts/make-card.mjs` | Makes `public/cards/4.png` from the built page (optional, needs Playwright) |
| `artifacts/card.png` | The first job's deliverable: a 1024×1024 capture of the first version (kept unchanged) |
| `tests/browser-check.mjs` | Headless Chromium checks against `dist/` (optional, needs Playwright) |
| `dist/` | Committed production export |

## Browser checks (optional)

Playwright is not a project dependency. Install it outside the repository, then run:

```sh
npm install --prefix "$HOME/.pw" playwright@1 && "$HOME/.pw/node_modules/.bin/playwright" install chromium
PLAYWRIGHT_MODULE="$HOME/.pw/node_modules/playwright/index.mjs" node tests/browser-check.mjs
```

The script serves `dist/` under `/preview/` and checks console and resource errors, horizontal
overflow, first-screen placement and target size at 320, 390, 768 and 1440 wide. It counts mouse
clicks, then checks the keyboard path (Tab, visible focus ring, Enter and Space), reduced motion and
forced colors. It also checks the paragraph and button text. With `--card=path` it also saves a plain
1024×1024 viewport capture of the built page to that path.

To make the preview card again, build, run the card script, then build again so the card is copied
into `dist/cards/4.png`:

```sh
npm run build
PLAYWRIGHT_MODULE="$HOME/.pw/node_modules/playwright/index.mjs" node scripts/make-card.mjs
npm run build
```

The script captures `dist/` in headless Chromium, lays out the frame around that capture, cuts any
caption that does not fit on one line so it ends with `...`, and checks the result before saving it:
monospace font, one line per caption, size, outline, header line, five outlined yellow boxes, and that
the capture is embedded pixel for pixel. It prints the captions as drawn.

If Chromium fails to start with `error while loading shared libraries` and you cannot install system
packages, download the listed libraries with `apt-get download` (for example `libatk1.0-0t64
libatk-bridge2.0-0t64 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64
libatspi2.0-0t64`), unpack them with `dpkg-deb -x` into a folder outside the repository and point
`LD_LIBRARY_PATH` at its `usr/lib/x86_64-linux-gnu`. This is how the checks below were run.

If Playwright is already installed elsewhere (for example a global `@playwright/mcp`), point
`PLAYWRIGHT_MODULE` at its `playwright/index.mjs` and `PLAYWRIGHT_BROWSERS_PATH` at its browser cache.

## Validation results

These are the results recorded on the final build. Full details, the Better Interface review and the
limitations are in [`VALIDATION.md`](VALIDATION.md).

| Command | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm test` | 1 file, 3 tests passed |
| `npm run build` | exit 0. `dist/index.html` 1.09 kB, CSS 2.06 kB, JS 144.17 kB (46.33 kB gzip) |
| `node tests/browser-check.mjs` | 45/45 checks passed |
| `node scripts/make-card.mjs` | `public/cards/4.png` saved (1024×1024), layout and pixel checks passed |
| `node .imd/reads/skills/design-critic/scripts/taste.mjs --out test/scratch/taste` | 16/16 checks passed |

Limitations: these checks ran in headless Chromium only. Firefox, Safari, physical devices, native
200% browser zoom and a real screen-reader session were not tested.
