# hello

A plain one-page website: the title `hello`, one short paragraph ("This page has been changed once.")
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
| `public/cards/2.png` → `dist/cards/2.png` | A real 1024×1024 capture of the current built page, served at `/cards/2.png` |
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
forced colors. It also checks the paragraph text. With `--card` it saves `public/cards/2.png`, a 1024×1024
viewport capture of the built page (`--card=path` picks another file). Run `npm run build` afterwards
so the capture is copied into `dist/cards/2.png`.

If Playwright is already installed elsewhere (for example a global `@playwright/mcp`), point
`PLAYWRIGHT_MODULE` at its `playwright/index.mjs` and `PLAYWRIGHT_BROWSERS_PATH` at its browser cache.

## Validation results

These are the results recorded on the final build. Full details, the Better Interface review and the
limitations are in [`VALIDATION.md`](VALIDATION.md).

| Command | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm test` | 1 file, 3 tests passed |
| `npm run build` | exit 0. `dist/index.html` 1.08 kB, CSS 2.06 kB, JS 144.17 kB (46.33 kB gzip) |
| `node tests/browser-check.mjs --card` | 37/37 checks passed, `public/cards/2.png` saved (1024×1024) |
| `node .imd/reads/skills/design-critic/scripts/taste.mjs --out test/scratch/taste` | 16/16 checks passed |

Limitations: these checks ran in headless Chromium only. Firefox, Safari, physical devices, native
200% browser zoom and a real screen-reader session were not tested.
