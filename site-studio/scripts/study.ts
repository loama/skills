// Records how a reference site behaves: a scroll video, timed frames, and what it is built with.
// Usage: bun study.ts <outDir> <url> [<url> ...] [--parallel 3] [--steps 28] [--timeout 180]
// Per site writes <outDir>/<slug>/{video.webm, f00.jpg.., hero-0ms.jpg, hero-1500ms.jpg, meta.json}
import { mkdirSync, writeFileSync, readdirSync, renameSync } from "fs";
import { join } from "path";
import { launchGpu as launch } from "./lib/browser";
import { parseArgs } from "./lib/util";

const { pos, flags } = parseArgs(process.argv.slice(2));
const [outDir, ...urls] = pos;
const parallel = Number(flags.parallel ?? 3);
const steps = Number(flags.steps ?? 28);
if (!outDir || !urls.length) {
  console.error("usage: bun study.ts <outDir> <url> ... [--parallel 3] [--steps 28] [--timeout 180]");
  process.exit(1);
}

const slug = (u: string) => new URL(u).hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/gi, "-") + new URL(u).pathname.replace(/[^a-z0-9]+/gi, "-").replace(/-$/, "");

async function study(url: string) {
  const dir = join(outDir, slug(url));
  mkdirSync(dir, { recursive: true });
  // one browser per site, so a heavy WebGL page that crashes takes down only its own study
  const browser = await launch();
  const kill = setTimeout(() => browser.close().catch(() => {}), Number(flags.timeout ?? 180) * 1000);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir, size: { width: 1440, height: 900 } } });
  const page = await ctx.newPage();
  const t0 = Date.now();
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.screenshot({ path: join(dir, "hero-0ms.jpg"), type: "jpeg", quality: 75 }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(dir, "hero-1500ms.jpg"), type: "jpeg", quality: 75 }).catch(() => {});
    await page.waitForTimeout(3500);
    // dismiss common consent buttons
    for (const re of [/^accept( all)?$/i, /^agree$/i, /^ok$/i, /^got it$/i, /^allow all$/i, /^enter$/i]) {
      const b = page.getByRole("button", { name: re }).first();
      if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(800); }
    }
    await page.mouse.move(720, 450);
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    const per = Math.max(400, Math.round(H / steps));
    for (let i = 0; i < steps; i++) {
      await page.screenshot({ path: join(dir, `f${String(i).padStart(2, "0")}.jpg`), type: "jpeg", quality: 70 }).catch(() => {});
      // wheel in small ticks so smooth-scroll libraries (Lenis, Locomotive) advance like a real reader
      for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, per / 6); await page.waitForTimeout(90); }
      await page.waitForTimeout(700);
    }
    const meta = await page.evaluate(() => {
      const w = window as any;
      const scripts = [...document.scripts].map((s) => s.src).filter(Boolean);
      const has = (re: RegExp) => scripts.some((s) => re.test(s));
      const cs = (sel: string) => { const el = document.querySelector(sel); if (!el) return null; const c = getComputedStyle(el); return { font: c.fontFamily, size: c.fontSize, weight: c.fontWeight, lh: c.lineHeight, ls: c.letterSpacing, color: c.color }; };
      const fonts = [...new Set([...(document as any).fonts].filter((f: any) => f.status === "loaded").map((f: any) => `${f.family} ${f.weight} ${f.style}`))];
      const canvases = [...document.querySelectorAll("canvas")].map((c) => ({ w: c.clientWidth, h: c.clientHeight }));
      return {
        title: document.title,
        height: document.documentElement.scrollHeight,
        bg: getComputedStyle(document.body).backgroundColor,
        libs: {
          gsap: !!w.gsap || has(/gsap/i), scrollTrigger: !!w.ScrollTrigger || has(/scrolltrigger/i),
          lenis: !!w.lenis || !!w.Lenis || document.documentElement.classList.contains("lenis") || has(/lenis/i),
          locomotive: document.documentElement.classList.contains("has-scroll-smooth") || has(/locomotive/i),
          three: !!w.THREE || has(/three/i), webglCanvas: canvases.length > 0,
          framer: has(/framer/i) || !!document.querySelector("[data-framer-name]"), webflow: !!document.querySelector("html[data-wf-site]"),
          barba: !!w.barba || has(/barba/i), splitText: has(/split/i),
          next: !!document.querySelector("#__next, script[src*='_next']"), nuxt: !!document.querySelector("#__nuxt"),
        },
        canvases,
        type: { h1: cs("h1"), h2: cs("h2"), p: cs("p"), a: cs("nav a, header a"), button: cs("button, .button, [class*='btn']") },
        fonts: fonts.slice(0, 20),
        cursorCustom: getComputedStyle(document.body).cursor === "none" || !!document.querySelector("[class*='cursor']"),
      };
    });
    writeFileSync(join(dir, "meta.json"), JSON.stringify({ url, ms: Date.now() - t0, ...meta }, null, 1));
    console.log(`ok ${url}`);
  } catch (e) {
    writeFileSync(join(dir, "meta.json"), JSON.stringify({ url, error: String(e).slice(0, 300) }, null, 1));
    console.log(`fail ${url} ${String(e).slice(0, 120)}`);
  } finally {
    await page.close().catch(() => {});
    await ctx.close().catch(() => {});
    clearTimeout(kill);
    await browser.close().catch(() => {});
    const v = readdirSync(dir).find((f) => f.endsWith(".webm") && f !== "video.webm");
    if (v) renameSync(join(dir, v), join(dir, "video.webm"));
  }
}

const queue = [...urls];
await Promise.all(Array.from({ length: parallel }, async () => { while (queue.length) await study(queue.shift()!).catch((e) => console.log(`fail ${e}`)); }));
