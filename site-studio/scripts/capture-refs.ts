import { mkdirSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { Browser, Page } from "playwright";
import { die, helpIfAsked, pool, readJson, requireDir, run, sleep, withTimeout } from "./lib/util";
import { findFfmpeg, launch } from "./lib/browser";

const USAGE = `usage: bun capture-refs.ts <runDir> <refs.json> [--concurrency 4]   (refs.json: [{id, url}]; writes refs/<id>-desktop.jpg, -mobile.jpg, -scroll.mp4)`;
const SITE_TIMEOUT = 75_000;

const CONSENT_SELECTOR = [
  "[id*=cookie i]", "[class*=cookie i]", "[id*=consent i]", "[class*=consent i]", "[id*=onetrust i]",
  "[class*=cmp i]", "[id*=gdpr i]", "[class*=gdpr i]", "[id*=privacy i]", "[class*=privacy i]",
  "[role=dialog]", "[aria-modal=true]", "[class*=banner i]",
].join(",");

/** Best effort: click an accept-like button inside a consent-looking container. Never throws. */
async function dismissConsent(page: Page) {
  try {
    await page.evaluate((sel) => {
      const yes = /(accept|agree|allow|aceptar|akzeptieren|zustimmen|accepter|accetta|aceitar|^\s*ok(ay)?\s*$|got it|entendido)/i;
      const no = /(reject|decline|refuse|deny|only|necessary|essential|manage|settings|customi[sz]e|preferences|ablehnen|rechazar|refuser|configur|einstellungen)/i;
      const re = { test: (t: string) => t.length < 40 && yes.test(t) && !no.test(t) };
      const containers = Array.from(document.querySelectorAll(sel));
      for (const c of containers) {
        const buttons = Array.from(c.querySelectorAll("button, a[role=button], [role=button], input[type=button], input[type=submit]"));
        for (const b of buttons) {
          const text = ((b as HTMLElement).innerText || (b as HTMLInputElement).value || b.getAttribute("aria-label") || "").trim();
          const r = (b as HTMLElement).getBoundingClientRect();
          if (re.test(text) && r.width > 0 && r.height > 0) {
            (b as HTMLElement).click();
            return;
          }
        }
      }
    }, CONSENT_SELECTOR);
  } catch {}
}

async function gotoLoaded(page: Page, url: string) {
  try {
    await page.goto(url, { waitUntil: "load", timeout: 40_000 });
  } catch (e: any) {
    // Heavy sites may never fire load; settle for DOM content if we got that far.
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25_000 });
  }
  await sleep(2500);
  await dismissConsent(page);
  await sleep(400);
}

async function screenshots(browser: Browser, url: string, out: { desktop: string; mobile: string }) {
  const dctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
  try {
    const page = await dctx.newPage();
    await gotoLoaded(page, url);
    await page.screenshot({ path: out.desktop, type: "jpeg", quality: 80, timeout: 20_000 });
  } finally {
    await dctx.close().catch(() => {});
  }
  const mctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: "en-US" });
  try {
    const page = await mctx.newPage();
    await gotoLoaded(page, url);
    await page.screenshot({ path: out.mobile, type: "jpeg", quality: 80, timeout: 20_000 });
  } finally {
    await mctx.close().catch(() => {});
  }
}

async function scrollVideo(browser: Browser, url: string, outMp4: string, tmpDir: string) {
  mkdirSync(tmpDir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "en-US", recordVideo: { dir: tmpDir, size: { width: 1280, height: 800 } } });
  let webm: string | undefined;
  try {
    const created = Date.now();
    const page = await ctx.newPage();
    await gotoLoaded(page, url);
    // Recording started at page creation; the load phase is trimmed off below with -ss.
    const trimStart = Math.max(0, (Date.now() - created) / 1000 - 0.3);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          const dur = 7000;
          const target = Math.min(document.documentElement.scrollHeight - innerHeight, innerHeight * 2.5);
          const t0 = performance.now();
          const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
          const tick = (now: number) => {
            const t = Math.min(1, (now - t0) / dur);
            scrollTo(0, Math.max(0, target) * ease(t));
            if (t < 1) requestAnimationFrame(tick);
            else resolve();
          };
          requestAnimationFrame(tick);
        }),
    );
    await sleep(300);
    const vid = page.video();
    await ctx.close();
    webm = vid ? await vid.path() : undefined;
    if (!webm || !existsSync(webm)) throw new Error("no video recorded");
    const proc = Bun.spawn(
      [findFfmpeg(), "-y", "-loglevel", "error", "-ss", trimStart.toFixed(2), "-i", webm, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-preset", "fast", "-an", "-movflags", "+faststart", outMp4],
      { stdout: "ignore", stderr: "pipe" },
    );
    const killer = setTimeout(() => proc.kill(), 40_000);
    const code = await proc.exited;
    clearTimeout(killer);
    if (code !== 0) throw new Error(`ffmpeg failed: ${(await new Response(proc.stderr).text()).slice(0, 300)}`);
  } finally {
    await ctx.close().catch(() => {});
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function captureOne(browser: Browser, runDir: string, ref: { id: string; url: string }) {
  const dir = join(runDir, "refs");
  mkdirSync(dir, { recursive: true });
  const desktop = join(dir, `${ref.id}-desktop.jpg`);
  const mobile = join(dir, `${ref.id}-mobile.jpg`);
  const video = join(dir, `${ref.id}-scroll.mp4`);
  const result: any = { id: ref.id, ok: false };
  const errors: string[] = [];
  const work = (async () => {
    try {
      await screenshots(browser, ref.url, { desktop, mobile });
      result.desktop = `refs/${ref.id}-desktop.jpg`;
      result.mobile = `refs/${ref.id}-mobile.jpg`;
    } catch (e: any) {
      errors.push(`screenshots: ${e.message.split("\n")[0]}`);
      if (existsSync(desktop)) result.desktop = `refs/${ref.id}-desktop.jpg`;
    }
    try {
      await scrollVideo(browser, ref.url, video, join(dir, `.tmp-${ref.id}`));
      result.video = `refs/${ref.id}-scroll.mp4`;
    } catch (e: any) {
      errors.push(`video: ${e.message.split("\n")[0]}`);
    }
  })();
  try {
    await withTimeout(work, SITE_TIMEOUT, `site ${ref.id}`);
  } catch (e: any) {
    errors.push(e.message);
  }
  result.ok = !!result.desktop && !!result.mobile && !!result.video;
  if (errors.length) result.error = errors.join("; ");
  return result;
}

run(async () => {
  const argv = process.argv.slice(2);
  helpIfAsked(argv, USAGE);
  const pos = argv.filter((a) => !a.startsWith("--") && !/^\d+$/.test(a));
  const ci = argv.indexOf("--concurrency");
  const concurrency = ci >= 0 ? parseInt(argv[ci + 1], 10) || 4 : 4;
  const [runDir, refsFile] = pos;
  if (!runDir || !refsFile) die(USAGE);
  requireDir(runDir, "run directory");
  const refs = readJson<{ id: string; url: string }[]>(refsFile);
  if (!Array.isArray(refs) || refs.some((r) => !r?.id || !r?.url)) die("refs.json must be [{id, url}]");
  const browser = await launch();
  try {
    const results = await pool(refs, concurrency, (r) =>
      captureOne(browser, runDir, r).catch((e: any) => ({ id: r.id, ok: false, error: e.message })),
    );
    console.log(JSON.stringify(results, null, 2));
  } finally {
    await browser.close().catch(() => {});
  }
});
