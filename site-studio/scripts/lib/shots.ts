import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { launch, lazyScroll } from "./browser";
import { routeSlug, sleep, withTimeout } from "./util";

export const SHOT_WIDTHS = [375, 1440];

/** Full-page JPEG q80 of each route at each width, after scrolling down and back up so lazy images load. */
export async function takeShots(baseUrl: string, outDir: string, routes: string[], widths = SHOT_WIDTHS): Promise<string[]> {
  mkdirSync(outDir, { recursive: true });
  const browser = await launch();
  const files: string[] = [];
  try {
    for (const route of routes) {
      for (const width of widths) {
        const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 812 : 900 }, deviceScaleFactor: 1 });
        try {
          await withTimeout(
            (async () => {
              const page = await ctx.newPage();
              await page.goto(new URL(route, baseUrl).toString(), { waitUntil: "load", timeout: 30_000 });
              await sleep(600);
              await lazyScroll(page);
              await page.evaluate(() => Promise.all(Array.from(document.images).map((i) => (i.complete ? 0 : i.decode().catch(() => 0))))).catch(() => {});
              const path = join(outDir, `${routeSlug(route)}-${width}.jpg`);
              await page.screenshot({ path, fullPage: true, type: "jpeg", quality: 80, timeout: 30_000 });
              files.push(path);
            })(),
            70_000,
            `shot ${route} @${width}`,
          );
        } finally {
          await ctx.close().catch(() => {});
        }
      }
    }
  } finally {
    await browser.close().catch(() => {});
  }
  return files;
}
