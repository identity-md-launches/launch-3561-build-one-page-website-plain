import http from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";

// Makes public/cards/3.png (1024x1024): a framed card around a real screenshot of the built page.
// The page in the middle is always captured from dist/; only the frame, header and captions are
// laid out here. Run `npm run build` first, and again afterwards to copy the card into dist/.
// Playwright is not a project dependency: point PLAYWRIGHT_MODULE at its index.mjs (see README).
// Usage: node scripts/make-card.mjs [output path]
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright"
);

const out = process.argv[2] || "public/cards/3.png";
const card = {
  name: "plain-page-test",
  number: "no. 3",
  captions: [
    ["a", "the button label changed"],
    ["b", "everything else stayed"],
  ],
};

// Geometry. Inside the 6px outline the card is 1012px square:
// 96 header + 6 line + 714 screenshot + 6 line + 190 captions = 1012.
const SIZE = 1024, LINE = 6, HEADER = 96, SHOT_H = 714;
const INNER = SIZE - 2 * LINE;
// The page is captured at 506x357 CSS px and device scale 2, which is exactly 1012x714 pixels: it
// fills the card's inner width without being resampled, and its text stays readable.
const SCALE = 2;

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
  if (errors.length || !fits) throw new Error(`page capture failed: ${errors.join("; ") || "page does not fit the capture"}`);
  const shot = await site.screenshot();

  // 2. Frame it.
  const captions = card.captions
    .map(([label, text]) => `<div><p class="label">${label}</p><p class="caption">${text}</p></div>`)
    .join("");
  const html = `<!doctype html><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; }
    body { width: ${SIZE}px; height: ${SIZE}px; background: #fff; color: #000;
      font-family: "DejaVu Sans Mono", ui-monospace, Menlo, Consolas, monospace; }
    .card { width: ${SIZE}px; height: ${SIZE}px; border: ${LINE}px solid #000; }
    header { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center;
      box-sizing: content-box; height: ${HEADER}px; padding: 0 32px; border-bottom: ${LINE}px solid #000;
      font-size: 32px; line-height: 1; }
    header b { font-weight: 700; }
    img { display: block; width: ${INNER}px; height: ${SHOT_H}px; }
    footer { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-content: center;
      height: ${INNER - HEADER - LINE - SHOT_H}px; padding: 0 32px; border-top: ${LINE}px solid #000; }
    .label { margin-bottom: 8px; color: #6b6b6b; font-size: 20px; line-height: 1.2; }
    .caption { padding: 24px 0; border: 4px solid #000; border-radius: 16px; background: #FFF27A;
      font-size: 26px; line-height: 1.2; text-align: center; white-space: nowrap; }
  </style><div class="card"><header><b>${card.name}</b><span>${card.number}</span></header>
  <img alt="" src="data:image/png;base64,${shot.toString("base64")}"><footer>${captions}</footer></div>`;
  const frame = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
  await frame.setContent(html, { waitUntil: "load" });
  await frame.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  const clipped = await frame.evaluate(() => [...document.querySelectorAll(".caption")].some((c) => c.scrollWidth > c.clientWidth) || document.documentElement.scrollHeight > innerHeight);
  if (clipped) throw new Error("the card's text does not fit");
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
    row(top, g.LINE, "header line"); row(low, g.LINE, "caption line");
    for (let y = 0; y < a.h; y++) for (let k = 0; k < g.LINE; k++) if (px(a, k, y) !== "0,0,0" || px(a, a.w - 1 - k, y) !== "0,0,0") { bad.push(`side outline broken at row ${y}`); y = a.h; break; }
    // just inside each line the card must be white again
    for (const [x, y] of [[g.LINE, g.LINE], [g.SIZE - g.LINE - 1, g.LINE], [g.LINE, top - 1], [g.LINE, low + g.LINE], [g.SIZE - g.LINE - 1, g.SIZE - g.LINE - 1]]) if (px(a, x, y) !== "255,255,255") bad.push(`expected white at ${x},${y}: ${px(a, x, y)}`);
    let diff = 0;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (px(a, x + g.LINE, y + shotTop) !== px(s, x, y)) diff++;
    if (diff) bad.push(`${diff} pixels differ between the capture and the card`);
    let yellow = 0;
    for (let i = 0; i < a.d.length; i += 4) if (a.d[i] === 255 && a.d[i + 1] === 242 && a.d[i + 2] === 122) yellow++;
    if (yellow < 40000) bad.push(`only ${yellow} pixels of #FFF27A`);
    return bad;
  }, [`data:image/png;base64,${png.toString("base64")}`, `data:image/png;base64,${shot.toString("base64")}`, { SIZE, LINE, HEADER, SHOT_H, INNER }]);
  if (problems.length) throw new Error(`card check failed: ${problems.join("; ")}`);

  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, png);
  console.log(`card saved: ${out} (${SIZE}x${SIZE}, ${png.length} bytes; pixel checks passed, capture embedded unchanged)`);
} finally {
  await browser.close();
  server.close();
}
