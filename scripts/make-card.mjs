import http from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";

// Makes public/cards/4.png (1024x1024): a framed card around a real screenshot of the built page.
// The page in the middle is always captured from dist/; only the frame, header and captions are
// laid out here. Run `npm run build` first, and again afterwards to copy the card into dist/.
// Playwright is not a project dependency: point PLAYWRIGHT_MODULE at its index.mjs (see README).
// Usage: node scripts/make-card.mjs [output path]
// (cards/2.png and cards/3.png were made by earlier versions of this script; they are kept as is.)
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright"
);

const out = process.argv[2] || "public/cards/4.png";
const card = {
  name: "plain-page-test",
  number: "no. 4",
  captions: [
    "the title of this page should say hello again and nothing else should change here",
    "keep the paragraph exactly as it is now, with the same words and the same size as",
    "the button should stay blue and keep counting clicks the same way it did before.",
    "please leave the spacing around the title, the paragraph and the button unchanged",
    "nothing on this page should move, and no new parts should be added anywhere on it",
  ],
};

// Geometry. Inside the 6px outline the card is 1012px square:
// 96 header + 6 line + 558 screenshot + 352 captions = 1012.
// The screenshot keeps 558 of the card's 1024 rows, more than half.
const SIZE = 1024, LINE = 6, HEADER = 96, SHOT_H = 558;
const INNER = SIZE - 2 * LINE;
const FOOT = INNER - HEADER - LINE - SHOT_H; // 352
const BOX_H = 56, BOX_GAP = 10, BOX_BORDER = 2, PAD = 24; // 5*56 + 4*10 = 320, + 16 above and below
const YELLOW = "#FFF27A";
// The page is captured at 506x279 CSS px and device scale 2, which is exactly 1012x558 pixels: it
// fills the card's inner width without being resampled, and its text stays readable.
const SCALE = 2;
if (FOOT !== 5 * BOX_H + 4 * BOX_GAP + 32 || SHOT_H * 2 < SIZE) throw new Error("card geometry does not add up");

const dist = join(process.cwd(), "dist");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
const server = http.createServer(async (req, res) => {
  const path = normalize(new URL(req.url, "http://x").pathname.replace(/^\/preview\//, "/"));
  try {
    const body = await readFile(join(dist, path === "/" ? "index.html" : path));
    res.writeHead(200, { "content-type": types[extname(path)] || "text/html" });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch();
try {
  // 1. Real capture of the built page.
  const site = await browser.newPage({ viewport: { width: INNER / SCALE, height: SHOT_H / SCALE }, deviceScaleFactor: SCALE });
  const errors = [];
  site.on("pageerror", (e) => errors.push(e.message));
  site.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await site.goto(`http://127.0.0.1:${server.address().port}/preview/`, { waitUntil: "networkidle" });
  await site.evaluate(() => document.fonts.ready);
  const fits = await site.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth);
  const title = await site.evaluate(() => [document.title, document.querySelector("h1").textContent]);
  if (errors.length || !fits) throw new Error(`page capture failed: ${errors.join("; ") || "page does not fit the capture"}`);
  if (title[0] !== "hello again" || title[1] !== "hello again") throw new Error(`unexpected title: ${title}`);
  const shot = await site.screenshot();

  // 2. Frame it. Captions are escaped and then cut to one line in the browser (step 2b).
  const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const captions = card.captions.map((text) => `<p class="caption" data-full="${esc(text)}">${esc(text)}</p>`).join("");
  const html = `<!doctype html><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; }
    body { width: ${SIZE}px; height: ${SIZE}px; background: #fff; color: #000;
      font-family: "DejaVu Sans Mono", "Liberation Mono", ui-monospace, Menlo, Consolas, monospace; }
    .card { width: ${SIZE}px; height: ${SIZE}px; border: ${LINE}px solid #000; background: #fff; }
    header { display: flex; justify-content: space-between; align-items: center;
      box-sizing: content-box; height: ${HEADER}px; padding: 0 32px; border-bottom: ${LINE}px solid #000;
      font-size: 32px; line-height: 1; }
    header b { font-weight: 700; }
    img { display: block; width: ${INNER}px; height: ${SHOT_H}px; }
    footer { display: grid; grid-template-rows: repeat(5, ${BOX_H}px); gap: ${BOX_GAP}px; align-content: center;
      height: ${FOOT}px; padding: 0 ${PAD}px; }
    .caption { display: flex; align-items: center; height: ${BOX_H}px; padding: 0 14px;
      border: ${BOX_BORDER}px solid #000; background: ${YELLOW};
      font-size: 20px; line-height: 1; white-space: nowrap; overflow: hidden; }
  </style><div class="card"><header><b>${card.name}</b><span>${card.number}</span></header>
  <img alt="" src="data:image/png;base64,${shot.toString("base64")}"><footer>${captions}</footer></div>`;
  const frame = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
  await frame.setContent(html, { waitUntil: "load" });
  await frame.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));

  // 2b. A caption that does not fit on one line is cut and ends with "..." (three full stops).
  const lines = await frame.evaluate(() => [...document.querySelectorAll(".caption")].map((c) => {
    const full = c.dataset.full;
    const room = c.clientWidth - parseFloat(getComputedStyle(c).paddingLeft) - parseFloat(getComputedStyle(c).paddingRight);
    const width = (s) => { c.textContent = s; const r = document.createRange(); r.selectNodeContents(c); return r.getBoundingClientRect().width; };
    if (width(full) <= room) return { full, shown: full, cut: false };
    let n = full.length;
    while (n > 0 && width(full.slice(0, n).trimEnd() + "...") > room) n--;
    const shown = full.slice(0, n).trimEnd() + "...";
    c.textContent = shown;
    return { full, shown, cut: true };
  }));

  // Monospace check, one-line check and fit check on the laid-out card.
  const layout = await frame.evaluate(() => {
    const probe = document.createElement("span");
    document.querySelector(".caption").append(probe);
    const w = (s) => { probe.textContent = s; return probe.getBoundingClientRect().width; };
    const mono = Math.abs(w("iiiiiiiiii") - w("MMMMMMMMMM")) < 0.5;
    probe.remove();
    const caps = [...document.querySelectorAll(".caption")];
    const oneLine = caps.every((c) => { const r = document.createRange(); r.selectNodeContents(c); return r.getClientRects().length === 1; });
    const overflow = caps.some((c) => c.scrollWidth > c.clientWidth) || document.documentElement.scrollHeight > innerHeight;
    const font = getComputedStyle(document.body).fontFamily;
    const left = document.querySelector("header b").getBoundingClientRect(), right = document.querySelector("header span").getBoundingClientRect();
    return { mono, oneLine, overflow, font, boldLeft: left.left < 100 && getComputedStyle(document.querySelector("header b")).fontWeight === "700", numberRight: right.right > innerWidth - 100 };
  });
  if (!layout.mono || !layout.oneLine || layout.overflow || !layout.boldLeft || !layout.numberRight) throw new Error(`card layout check failed: ${JSON.stringify(layout)}`);
  const png = await frame.screenshot();

  // 3. Check the pixels of the result before saving it.
  const problems = await frame.evaluate(async ([cardSrc, shotSrc, g]) => {
    const load = async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight);
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return { w: c.width, h: c.height, d: ctx.getImageData(0, 0, c.width, c.height).data };
    };
    const a = await load(cardSrc), s = await load(shotSrc), bad = [];
    const px = (i, x, y) => [...i.d.slice((y * i.w + x) * 4, (y * i.w + x) * 4 + 3)].join();
    const row = (y0, h, name) => { for (let y = y0; y < y0 + h; y++) for (let x = 0; x < a.w; x++) if (px(a, x, y) !== "0,0,0") return bad.push(`${name} broken at ${x},${y}`); };
    if (a.w !== g.SIZE || a.h !== g.SIZE) bad.push(`card is ${a.w}x${a.h}`);
    if (s.w !== g.INNER || s.h !== g.SHOT_H) bad.push(`capture is ${s.w}x${s.h}`);
    const top = g.LINE + g.HEADER, shotTop = top + g.LINE, low = shotTop + g.SHOT_H;
    row(0, g.LINE, "top outline"); row(g.SIZE - g.LINE, g.LINE, "bottom outline");
    row(top, g.LINE, "header line");
    for (let y = 0; y < a.h; y++) for (let k = 0; k < g.LINE; k++) if (px(a, k, y) !== "0,0,0" || px(a, a.w - 1 - k, y) !== "0,0,0") { bad.push(`side outline broken at row ${y}`); y = a.h; break; }
    // the rows just above and below the header line are not black: the line is exactly 6px
    if (px(a, g.SIZE / 2, top - 1) === "0,0,0" || px(a, g.SIZE / 2, top + g.LINE) === "0,0,0") bad.push("header line is not 6px");
    // white just inside the outline, in the header and around the captions
    for (const [x, y] of [[g.LINE, g.LINE], [g.SIZE - g.LINE - 1, g.LINE], [g.LINE, top - 1], [g.LINE, low], [g.LINE, g.SIZE - g.LINE - 1], [g.SIZE - g.LINE - 1, g.SIZE - g.LINE - 1]]) if (px(a, x, y) !== "255,255,255") bad.push(`expected white at ${x},${y}: ${px(a, x, y)}`);
    let diff = 0;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (px(a, x + g.LINE, y + shotTop) !== px(s, x, y)) diff++;
    if (diff) bad.push(`${diff} pixels differ between the capture and the card`);
    // five yellow boxes, each edged in black: walk down the middle of the left edge of the boxes
    const boxX = g.LINE + g.PAD + 6; // inside the box, left of the text
    let boxes = 0, inBox = false;
    for (let y = low; y < g.SIZE - g.LINE; y++) {
      const yellow = px(a, boxX, y) === "255,242,122";
      if (yellow && !inBox) { boxes++; if (px(a, boxX, y - 1) !== "0,0,0") bad.push(`box ${boxes} has no top edge`); }
      if (!yellow && inBox && px(a, boxX, y) !== "0,0,0") bad.push(`box ${boxes} has no bottom edge`);
      inBox = yellow;
    }
    if (boxes !== 5) bad.push(`found ${boxes} yellow boxes, expected 5`);
    return bad;
  }, [`data:image/png;base64,${png.toString("base64")}`, `data:image/png;base64,${shot.toString("base64")}`, { SIZE, LINE, HEADER, SHOT_H, INNER, PAD }]);
  if (problems.length) throw new Error(`card check failed: ${problems.join("; ")}`);

  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, png);
  console.log(`font: ${layout.font} (monospace check passed)`);
  for (const l of lines) console.log(`caption${l.cut ? " (cut)" : ""}: ${JSON.stringify(l.shown)}`);
  console.log(`card saved: ${out} (${SIZE}x${SIZE}, ${png.length} bytes; screenshot ${INNER}x${SHOT_H}; pixel checks passed, capture embedded unchanged)`);
} finally {
  await browser.close();
  server.close();
}
