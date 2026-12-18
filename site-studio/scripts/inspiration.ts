import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launch } from "./lib/browser";
import { die, helpIfAsked, parseArgs, writeJsonAtomic } from "./lib/util";

const USAGE = `usage: bun inspiration.ts <runDir> "<query>" ["<query>" ...] [--per-query 12] [--width 1600]
Searches Dribbble for each query in a real browser, downloads the top shots at full width into
<runDir>/inspiration/ and writes inspiration/index.json ([{id, query, title, shot, file}]).`;

helpIfAsked(process.argv, USAGE);
const { pos: positional, flags } = parseArgs(process.argv.slice(2));
const [runDir, ...queries] = positional;
if (!runDir || queries.length === 0) die(USAGE);
const perQuery = parseInt(String(flags["per-query"] ?? 12), 10) || 12;
const width = parseInt(String(flags.width ?? 1600), 10) || 1600;
const outDir = join(runDir, "inspiration");
mkdirSync(outDir, { recursive: true });

interface Shot { id: string; query: string; title: string; shot: string; file: string }
const results: Shot[] = [];
const seen = new Set<string>();
const browser = await launch();
try {
  for (const query of queries) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    try {
      await page.goto(`https://dribbble.com/search/${encodeURIComponent(query)}`, { waitUntil: "domcontentloaded", timeout: 30_000 });
      await page.waitForTimeout(4000);
      for (let i = 0; i < 4; i++) {
        await page.mouse.wheel(0, 1600);
        await page.waitForTimeout(800);
      }
      const items: { img: string; href: string; title: string }[] = await page.evaluate(() =>
        [...document.querySelectorAll("img")]
          .filter((img) => (img.currentSrc || img.src).includes("userupload") && img.getBoundingClientRect().width > 200)
          .map((img) => {
            const card = img.closest("li") ?? img.parentElement;
            const a = card?.querySelector("a[href*='/shots/']") as HTMLAnchorElement | null;
            return { img: img.currentSrc || img.src, href: a?.href || "", title: img.alt || "" };
          }),
      );
      let taken = 0;
      for (const it of items) {
        if (taken >= perQuery) break;
        const base = it.img.split("?")[0];
        if (seen.has(base) || /\.(gif|mp4|webm)$/i.test(base)) continue;
        seen.add(base);
        const id = `d${String(results.length + 1).padStart(3, "0")}`;
        const ext = base.endsWith(".png") ? "png" : "jpg";
        const file = `inspiration/${id}.${ext}`;
        try {
          const res = await fetch(`${base}?resize=${width}x&vertical=center`, { signal: AbortSignal.timeout(30_000) });
          if (!res.ok) continue;
          writeFileSync(join(runDir, file), new Uint8Array(await res.arrayBuffer()));
          results.push({ id, query, title: it.title, shot: it.href, file });
          taken++;
        } catch {
          // a failed download just skips that shot
        }
      }
      console.error(`${query}: ${taken} shots`);
    } catch (e) {
      console.error(`${query}: ERR ${(e as Error).message.split("\n")[0]}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
const indexPath = join(outDir, "index.json");
const prior: Shot[] = existsSync(indexPath) ? (await Bun.file(indexPath).json()) : [];
writeJsonAtomic(indexPath, [...prior, ...results]);
console.log(JSON.stringify({ count: results.length, index: indexPath }));
