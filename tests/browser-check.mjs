import http from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";

// Browser checks for the built export. Playwright is not a project dependency; install it
// outside the repository and point PLAYWRIGHT_MODULE at its index.mjs (see README).
// Usage: node tests/browser-check.mjs [--card=path]
//   --card=path saves a 1024x1024 viewport capture of the built page. The path is required so a run
//   cannot overwrite an earlier card by accident. The framed card no. 3 comes from scripts/make-card.mjs.
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright"
);

const root = process.cwd();
const dist = join(root, "dist");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (!url.pathname.startsWith("/preview/")) { res.writeHead(404); return res.end(); }
  let p = normalize(url.pathname.slice("/preview/".length) || "index.html");
  if (p.endsWith("/") || p === ".") p = join(p, "index.html");
  try { const body = await readFile(join(dist, p)); res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/preview/`;
const shots = join(root, process.env.SHOTS_DIR || "test/scratch/shots");
await mkdir(shots, { recursive: true });
const browser = await chromium.launch();
const results = [];
const ok = (name, pass, detail = "") => { results.push({ name, pass, detail }); console.log(`${pass ? "PASS" : "FAIL"} ${name} ${detail}`); };

for (const width of [320, 390, 768, 1440]) {
  const height = width >= 1024 ? 900 : 844;
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("requestfailed", (r) => errors.push(`failed ${r.url()}`));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.goto(base, { waitUntil: "networkidle" });
  ok(`${width}: no console/resource errors`, errors.length === 0, errors.join("; "));
  const m = await page.evaluate(() => {
    const b = document.querySelector("button").getBoundingClientRect();
    const h = document.querySelector("h1").getBoundingClientRect();
    const s = document.querySelector('[role="status"]').getBoundingClientRect();
    const text = document.querySelector(".page-text").textContent;
    const label = document.querySelector("button").textContent;
    return { h1: document.querySelector("h1").textContent, text, label, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, btnBottom: b.bottom, btnH: b.height, btnW: b.width, h1Top: h.top, statusBottom: s.bottom, vh: innerHeight, title: document.title };
  });
  ok(`${width}: title reads "hello again" (h1 and document title)`, m.h1 === "hello again" && m.title === "hello again", JSON.stringify([m.h1, m.title]));
  ok(`${width}: paragraph reads "This page has been changed once."`, m.text === "This page has been changed once.", JSON.stringify(m.text));
  ok(`${width}: button reads "count again"`, m.label === "count again", JSON.stringify(m.label));
  ok(`${width}: no horizontal overflow`, m.sw <= m.cw, `scrollWidth=${m.sw} clientWidth=${m.cw}`);
  ok(`${width}: title, text, button and count on first screen`, m.h1Top >= 0 && m.statusBottom <= m.vh && m.btnBottom <= m.vh, `h1Top=${m.h1Top.toFixed(0)} statusBottom=${m.statusBottom.toFixed(0)} vh=${m.vh}`);
  ok(`${width}: button target >= 44px tall`, m.btnH >= 44, `${m.btnW.toFixed(0)}x${m.btnH.toFixed(0)}`);
  await page.screenshot({ path: join(shots, `initial-${width}.png`) });
  const btn = page.getByRole("button", { name: "count again", exact: true });
  const status = page.getByRole("status");
  ok(`${width}: starts at 0 clicks`, (await status.textContent()) === "0 clicks");
  await btn.click();
  ok(`${width}: one mouse click -> "1 click"`, (await status.textContent()) === "1 click");
  for (let i = 0; i < 4; i++) await btn.click();
  ok(`${width}: five mouse clicks -> "5 clicks"`, (await status.textContent()) === "5 clicks");
  if (width === 390) {
    // keyboard path: Tab reaches the button first, Enter and Space each count
    await page.reload({ waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => ({ tag: document.activeElement.tagName, fv: document.activeElement.matches(":focus-visible"), outline: getComputedStyle(document.activeElement).outlineStyle + " " + getComputedStyle(document.activeElement).outlineWidth + " " + getComputedStyle(document.activeElement).outlineColor }));
    ok("390: Tab focuses the button with a visible ring", focused.tag === "BUTTON" && focused.fv && focused.outline.startsWith("solid 2px"), JSON.stringify(focused));
    await page.screenshot({ path: join(shots, "focus-390.png") });
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    ok("390: Enter and Space count -> \"2 clicks\"", (await status.textContent()) === "2 clicks");
    // reduced motion: no transform transition on the button
    await page.emulateMedia({ reducedMotion: "reduce" });
    const tr = await page.evaluate(() => { const c = getComputedStyle(document.querySelector("button")); return { p: c.transitionProperty, d: c.transitionDuration }; });
    ok("390: reduced motion removes the press transition", tr.d.split(",").every((d) => parseFloat(d) === 0), `transition=${tr.p} ${tr.d}`);
    const tf = await (async () => { await page.mouse.move(0, 0); const b = await btn.boundingBox(); await page.mouse.move(b.x + 5, b.y + 5); await page.mouse.down(); const t = await page.evaluate(() => getComputedStyle(document.querySelector("button")).transform); await page.mouse.up(); return t; })();
    ok("390: reduced motion keeps the button unscaled on press", tf === "none", `transform=${tf}`);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.emulateMedia({ forcedColors: "active" });
    const fc = await page.evaluate(() => { const c = getComputedStyle(document.querySelector("button")); return c.borderTopStyle + " " + c.borderTopWidth + " " + c.borderTopColor; });
    ok("390: forced colors keeps a visible button border", fc.startsWith("solid 1px") && !fc.includes("rgba(0, 0, 0, 0)"), fc);
    await page.screenshot({ path: join(shots, "forced-colors-390.png") });
    await page.emulateMedia({ forcedColors: "none" });
  }
  await page.screenshot({ path: join(shots, `after-${width}.png`) });
  await page.close();
}

const cardArg = process.argv.find((a) => a.startsWith("--card="));
if (cardArg) {
  const out = cardArg.slice("--card=".length);
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
  await page.goto(base, { waitUntil: "networkidle" });
  await mkdir(dirname(join(root, out)), { recursive: true });
  await page.screenshot({ path: join(root, out) });
  console.log(`card saved: ${out} (1024x1024 viewport capture of the built page)`);
  await page.close();
}
await browser.close();
server.close();
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
