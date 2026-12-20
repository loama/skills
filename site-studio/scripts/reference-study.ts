import {chromiumPath,serializeImages} from "./browser"
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Page } from "playwright";

const [input, output, hover] = Bun.argv.slice(2);
if (!input || !output) throw Error("Usage: bun reference-study.ts <page or HTML file> <new directory> [hover selector]");
const url = /^[a-z]+:/i.test(input) ? new URL(input) : pathToFileURL(resolve(input));
if (!["https:", "http:", "file:"].includes(url.protocol)) throw Error("Expected a web page or HTML file");
const { chromium } = await import("playwright");
const dir = resolve(output);
await mkdir(dir);
const browser = await chromium.launch({executablePath:chromiumPath});

async function sample(page: Page) {
  return page.evaluate(() => {
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight &&
        r.right > 0 && r.left < innerWidth && style.visibility === "visible" && Number(style.opacity) > 0;
    };
    const read = (el: Element) => {
      const s = getComputedStyle(el), r = el.getBoundingClientRect();
      const point = document.elementFromPoint(Math.max(0, Math.min(innerWidth - 1, r.left + r.width / 2)),
        Math.max(0, Math.min(innerHeight - 1, r.top + r.height / 2)));
      return {
        tag: el.tagName, text: el.textContent?.trim().replace(/\s+/g," ").slice(0,72),
        bounds: [r.x, r.y, r.width, r.height].map(Math.round),
        family: s.fontFamily, size: s.fontSize, weight: s.fontWeight,
        leading: s.lineHeight, tracking: s.letterSpacing, color: s.color,
        fill: s.backgroundColor, transform: s.transform, transition: s.transition,
        centerHit: point?.tagName, position: s.position,
        playing: el instanceof HTMLVideoElement ? !el.paused : undefined,
      };
    };
    const group = (selector: string, count: number) =>
      Array.from(document.querySelectorAll(selector)).filter(visible).slice(0, count).map(read);
    return {
      elapsed: Math.round(performance.now()), scroll: scrollY, width: innerWidth, height: innerHeight,
      fonts: [...new Set([...document.fonts].filter(f => f.status === "loaded").map(f => f.family))],
      headings: group("h1,h1 span,h1 em,h2,h2 span,[role=heading]", 12),
      large: Array.from(document.querySelectorAll("span,div,strong,p")).filter(e =>
        !e.childElementCount && e.textContent?.trim() && parseFloat(getComputedStyle(e).fontSize) >= 30 && visible(e)
      ).slice(0, 8).map(read),
      controls: group("a,button,[role=button],select", 32),
      media: group("img,video,canvas", 12),
      running: document.getAnimations().filter(a => a.playState === "running").slice(0, 24).map(a => ({
        tag: (a.effect as KeyframeEffect)?.target?.tagName, duration: String(a.effect?.getTiming().duration),
        property: a instanceof CSSTransition ? a.transitionProperty : undefined,
      })),
    };
  });
}

try {
  for (const [id,width,height,touch] of [["wide",1440,900,false], ["phone",390,844,true]] as const) {
    const page: Page = await browser.newPage({ viewport: {width,height}, isMobile: touch, hasTouch: touch });
    const data: Record<string,unknown> = { requested: url.href };
    try {
      await serializeImages(page)
      const res = await page.goto(url.href, { waitUntil: "domcontentloaded", timeout: 25000 });
      data.status = res?.status();
      data.final = page.url();
      data.early = await sample(page);
      if ((res?.status() ?? 200) >= 400) throw Error("Page returned " + res?.status());
      await page.waitForTimeout(2100);
      data.settled = await sample(page);
      await page.screenshot({path: resolve(dir,id+".jpg"),quality:84,timeout:7500});
      if (hover && !touch) {
        const el = page.locator(hover);
        if (await el.count() !== 1) throw Error("Choose one visible hover target");
        const box = await el.boundingBox();
        if (!box || box.y < 0 || box.y + box.height > height) throw Error("Hover target outside first screen");
        await el.hover({timeout:3000});
        await page.waitForTimeout(60);
        data.duringHover = await sample(page);
        await page.waitForTimeout(460);
        data.afterHover = await sample(page);
        await page.mouse.move(1,height - 2);
        await page.waitForTimeout(340);
      }
      await page.mouse.wheel(0,Math.round(height * .8));
      await page.waitForTimeout(120);
      data.duringScroll = await sample(page);
      await page.waitForTimeout(910);
      data.afterScroll = await sample(page);
      await page.screenshot({path:resolve(dir,id+"-scroll.jpg"),quality:84,timeout:7500});
    } catch (error) {
      data.error = String(error);
      process.exitCode = 1;
    } finally {
      console.log(id, data.status, data.error || "Sampled");
      await Bun.write(resolve(dir,id+".json"), JSON.stringify(data,null,2));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
