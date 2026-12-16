import {chromiumPath,serializeImages} from "./browser"
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Page } from "playwright";

type Journey = (page: Page, device: string) => Promise<void>;

const devices = [
  { id: "phone", width: 390, height: 844, touch: true, capture: true },
  { id: "wide", width: 1440, height: 900, touch: false, capture: true },
  { id: "narrow", width: 320, height: 640, touch: true, capture: false },
  { id: "tablet", width: 820, height: 1024, touch: true, capture: false },
];

export async function inspect(target: string, output: string, journey?: Journey) {
  const url = new URL(target);
  if (!["http:", "https:", "file:"].includes(url.protocol)) throw Error("Use a website or file URL");
  const { chromium } = await import("playwright");
  const dir = resolve(output);
  await mkdir(dir, { recursive: false });
  const browser = await chromium.launch({ executablePath:chromiumPath, timeout: 15000 });
  const results = [];
  try {
    for (const { id, width, height, touch, capture } of devices) {
      const page: Page = await browser.newPage({
        viewport: { width, height }, hasTouch: touch, isMobile: touch,
        deviceScaleFactor: capture ? 2 : 1,
        reducedMotion: id === "narrow" ? "reduce" : "no-preference",
      });
      page.setDefaultTimeout(6000);
      const issues: string[] = [];
      const states: object[] = [];
      page.on("pageerror", e => issues.push("Script error: " + e.message));
      page.on("response", r => {
        if (r.status() >= 400) issues.push(r.status() + " " + r.request().resourceType());
      });
      page.on("requestfailed", r => issues.push(r.resourceType() + " " + r.failure()?.errorText));
      async function record(state: string) {
        await page.waitForFunction(() => document.fonts.status === "loaded");
        const motion = await page.evaluate(async () => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const running = document.getAnimations().filter(a => a.playState === "running");
          const finite = running.filter(a => {
            const end = a.effect?.getComputedTiming().endTime;
            return typeof end === "number" && Number.isFinite(end);
          });
          const sample = running.slice(0, 12).map(a => ({
            target: (a.effect as KeyframeEffect)?.target?.tagName,
            properties: Object.keys((a.effect as KeyframeEffect)?.getKeyframes?.()[0] || {})
              .filter(k => !["offset", "computedOffset", "composite", "easing"].includes(k)),
            duration: String(a.effect?.getComputedTiming().duration),
          }));
          await Promise.race([
            Promise.allSettled(finite.map(a => a.finished)),
            new Promise(resolve => setTimeout(resolve, 1900)),
          ]);
          return { reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
            scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior, sample };
        });
        const info = await page.evaluate(() => ({
          width: innerWidth,
          contentWidth: document.documentElement.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
          brokenImages: [...document.images].filter(i => i.complete && !i.naturalWidth).length,
          missingAlt: document.querySelectorAll("img:not([alt])").length,
          title: document.title,
          headings: [...document.querySelectorAll("h1")].map(h => h.textContent?.trim()),
          typography: [...document.querySelectorAll("h1,h1 span,h1 em,h2,p,a,button")]
            .filter(el => {
              const b = el.getBoundingClientRect();
              return b.width > 5 && b.height > 5 && b.bottom > 0 && b.top < innerHeight;
            }).slice(0, 20).map(el => {
              const s = getComputedStyle(el);
              return { element: el.tagName, family: s.fontFamily, weight: s.fontWeight,
                size: s.fontSize, leading: s.lineHeight, tracking: s.letterSpacing, color: s.color };
            }),
        }));
        states.push({ state, motion, ...info });
        if (info.width > width + 1) issues.push(state + " check mobile viewport");
        if (info.contentWidth > info.viewportWidth + 1) issues.push(state + " horizontal overflow");
        if (info.brokenImages) issues.push(state + " broken image");
        if (info.missingAlt) issues.push(state + " missing image alternative");
        if (!info.title.trim()) issues.push(state + " missing document title");
        if (capture) await page.screenshot({path: resolve(dir, id + "-" + state + ".png")});
      }
      try {
        await serializeImages(page)
        await page.goto(url.href, { waitUntil: "load", timeout: 20000 });
        await record("start");
        if (journey) {
          await journey(page, id);
          await record("result");
        }
      } catch (e) {
        issues.push(String(e));
      } finally {
        await page.close();
      }
      results.push({ id, states, issues: [...new Set(issues)] });
    }
  } finally {
    await browser.close();
  }
  await Bun.write(resolve(dir, "report.json"), JSON.stringify(results, null, 2));
  for (const r of results) console.log(r.id, r.issues.length ? r.issues : "No automatic flags");
  if (results.some(r => r.issues.length)) process.exitCode = 1;
  return results;
}

if (import.meta.main) {
  const [target, output] = Bun.argv.slice(2);
  if (!target || !output) throw Error("Usage: bun inspect.ts <url or HTML path> <new directory>");
  await inspect(/^[a-z]+:/i.test(target) ? target : pathToFileURL(resolve(target)).href, output);
}
