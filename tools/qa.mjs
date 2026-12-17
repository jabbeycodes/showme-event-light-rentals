// QA: screenshots at desktop + mobile, overflowX, console errors, reduced-motion check.
import { createRequire } from "module";
const require = createRequire("/home/hatch/workspace/astryx-spike/package.json");
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8765";
const out = new URL("../shots/", import.meta.url).pathname;
const sizes = [["desktop", 1440, 900], ["mobile", 390, 844]];
const pages = [["index", "/"], ["404", "/404.html"]];
import fs from "fs";
const fc = new URL("./fontcache/", import.meta.url).pathname;
const fmap = Object.fromEntries(fs.readFileSync(fc + "map.txt", "utf8").trim().split("\n").map((l) => l.split(" ")));
const browser = await chromium.launch();
const results = [];
for (const [pname, path] of pages) for (const [sname, w, h] of sizes) for (const motion of ["no-preference", "reduce"]) {
  if (pname === "404" && motion === "reduce") continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: sname === "mobile" ? 2 : 1, reducedMotion: motion });
  // QA-only: the VM proxy blocks Chrome's TLS to Google Fonts, so serve the same files cached via curl.
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (route) => {
    const u = route.request().url();
    if (u.includes("googleapis")) return route.fulfill({ path: fc + "fonts.css", contentType: "text/css" });
    const f = fmap[u]; return f ? route.fulfill({ path: fc + f, contentType: "font/woff2" }) : route.abort();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("requestfailed", (r) => errors.push("requestfailed " + r.url() + " " + (r.failure()?.errorText || "")));
  const resp = await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(1800);
  const tag = `${pname}-${sname}${motion === "reduce" ? "-reduced" : ""}`;
  await page.screenshot({ path: `${out}${tag}-hero.png` });
  // scroll through to trigger reveals, then full page
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += Math.round(h * 0.6)) { await page.evaluate((yy) => scrollTo(0, yy), y); await page.waitForTimeout(120); }
  await page.waitForTimeout(900);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  if (pname === "index" && motion !== "reduce") {
    await page.evaluate(() => document.querySelector("#rates").scrollIntoView({ behavior: "instant" })); await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}${tag}-scrolled.png` });
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  }
  await page.screenshot({ path: `${out}${tag}-full.png`, fullPage: true });
  const m = await page.evaluate(() => {
    const de = document.documentElement;
    const small = [...document.querySelectorAll("a, button, summary")].filter((el) => {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      return r.width > 0 && cs.visibility !== "hidden" && cs.display !== "none" && (r.height < 44 || r.width < 44) && !el.classList.contains("skip");
    }).map((el) => `${el.tagName}.${el.className}:${el.textContent.trim().slice(0,30)} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    const hidden = [...document.querySelectorAll(".reveal")].filter((el) => getComputedStyle(el).opacity !== "1").length;
    return { overflowX: de.scrollWidth - de.clientWidth, small, hiddenReveals: hidden, wa: document.querySelectorAll('a[href="https://wa.me/233542087876?s=p"]').length };
  });
  results.push({ tag, status: resp.status(), ...m, errors });
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(results, null, 1));
