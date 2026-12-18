// Captures what a visitor sees, at the pixel density they see it, for the panel to judge.
// usage: bun capture.ts <url> <outDir> [--desktop-step 0.5] [--mobile-step 0.6] [--max 60] [--settle 900] [--stress 0]
//
// Writes:
//   desktop/f00.jpg ...   1440x900 at deviceScaleFactor 2, one frame per scroll step
//   mobile/f00.jpg ...    390x844 at deviceScaleFactor 3
//   opener/t0000.jpg ...  the first 3 s after load, desktop
//   crops/*.png           1:1 device-pixel crops (left, centre, right) of every 4th desktop frame, to judge sharpness
//   sheet-desktop.jpg, sheet-mobile.jpg   contact sheets for the overview pass
//   page.txt              the visible text in reading order
//   meta.json             scroll height, fonts in use, console errors, failed requests, frame list,
//                         softCanvasFrames (frames where a canvas renders below the device pixel ratio),
//                         stalls (3+ consecutive frames unchanged while scrolling: a frozen pinned story or dead space)
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";

const argv = process.argv.slice(2);
if (argv.length < 2 || argv.includes("-h") || argv.includes("--help")) {
  console.error("usage: bun capture.ts <url> <outDir> [--desktop-step 0.5] [--mobile-step 0.6] [--max 60] [--settle 900] [--stress 0]");
  process.exit(argv.length < 2 ? 1 : 0);
}
const [url, out] = argv;
const flag = (name: string, def: number) => {
  const i = argv.indexOf(`--${name}`);
  return i > 0 ? Number(argv[i + 1]) : def;
};
const DESKTOP_STEP = flag("desktop-step", 0.5);
const MOBILE_STEP = flag("mobile-step", 0.6);
const MAX = flag("max", 60);
const SETTLE = flag("settle", 900);
// --stress N keeps N CPU cores busy during the capture: frame-rate governors that lower resolution
// only kick in on a loaded machine, which is exactly what a visitor's laptop often is.
const STRESS = flag("stress", 0);

// Real Chrome with the GPU so WebGL pages render as they do for a visitor; the bundled Chromium is the fallback.
async function open(): Promise<{ browser: Browser; gpu: boolean }> {
  try {
    const browser = await chromium.launch({
      channel: "chrome",
      headless: true,
      timeout: 30_000,
      args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal", "--enable-webgl"],
    });
    return { browser, gpu: true };
  } catch {
    return { browser: await chromium.launch({ timeout: 30_000 }), gpu: false };
  }
}

// Playwright's screenshot keeps the device scale (2880 px wide at 1440@2x), which is what reveals blur.
// It waits for a quiet frame, so a page with a heavy render loop can time out: then fall back to CDP,
// which does not wait but captures at 1x, and record the frame so nobody judges sharpness from it.
const lowRes: string[] = [];
async function shot(page: Page, path: string) {
  const png = path.endsWith(".png");
  try {
    await page.screenshot({ path, type: png ? "png" : "jpeg", ...(png ? {} : { quality: 90 }), timeout: 30_000 });
  } catch {
    const cdp = await page.context().newCDPSession(page);
    const { data } = await cdp.send("Page.captureScreenshot", { format: png ? "png" : "jpeg", ...(png ? {} : { quality: 90 }) });
    await cdp.detach();
    writeFileSync(path, Buffer.from(data, "base64"));
    lowRes.push(path.slice(out.length + 1));
  }
}

// Wheel ticks rather than scrollTo, so smooth-scroll libraries and scroll timelines run as they do for a person.
async function wheelTo(page: Page, y: number) {
  for (let i = 0; i < 80; i++) {
    const now = await page.evaluate(() => scrollY);
    const d = y - now;
    if (Math.abs(d) < 4) break;
    await page.mouse.wheel(0, Math.sign(d) * Math.min(Math.abs(d), 120));
    await page.waitForTimeout(16);
  }
}

async function pass(browser: Browser, kind: "desktop" | "mobile", meta: Record<string, unknown>) {
  const mobile = kind === "mobile";
  const ctx = await browser.newContext(
    mobile
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
      : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  );
  const page = await ctx.newPage();
  const errors: string[] = [];
  const failed: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  page.on("requestfailed", (r) => failed.push(`${r.failure()?.errorText ?? "failed"} ${r.url().slice(0, 200)}`));
  // Desktop records the opener from the first paint, not from `load`: on a slow page the opener can be over before load fires.
  await page.goto(url, { waitUntil: mobile ? "load" : "commit", timeout: 90_000 });

  if (!mobile) {
    mkdirSync(join(out, "opener"), { recursive: true });
    const t0 = Date.now();
    for (const t of [300, 800, 1300, 1800, 2400, 3200, 4500]) {
      const wait = t - (Date.now() - t0);
      if (wait > 0) await page.waitForTimeout(wait);
      await shot(page, join(out, "opener", `t${String(t).padStart(4, "0")}.jpg`));
    }
  }
  if (!mobile) await page.waitForLoadState("load", { timeout: 90_000 });
  await page.waitForTimeout(2500);
  await page.mouse.move(mobile ? 195 : 720, mobile ? 420 : 450);

  const vh = mobile ? 844 : 900;
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.round(vh * (mobile ? MOBILE_STEP : DESKTOP_STEP));
  let ys: number[] = [];
  for (let y = 0; y <= H - vh; y += step) ys.push(y);
  if (ys[ys.length - 1] !== H - vh) ys.push(H - vh);
  if (ys.length > MAX) ys = Array.from({ length: MAX }, (_, i) => Math.round((i * (H - vh)) / (MAX - 1)));

  const dir = join(out, kind);
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(out, "crops"), { recursive: true });
  const frames: { file: string; y: number; pct: number; canvasRatio: number[]; visible: string[] }[] = [];
  for (const [i, y] of ys.entries()) {
    await wheelTo(page, y);
    await page.waitForTimeout(SETTLE);
    const file = `f${String(i).padStart(2, "0")}.jpg`;
    await shot(page, join(dir, file));
    const canvases = await page.evaluate(() =>
      [...document.querySelectorAll("canvas")]
        .filter((c) => c.clientWidth > 200 && getComputedStyle(c).visibility !== "hidden")
        .map((c) => +(c.width / c.clientWidth).toFixed(2)),
    );
    const visible = await page.evaluate(() =>
      [...document.querySelectorAll("h1, h2, h3")]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight && r.width > 0 && Number(getComputedStyle(e).opacity) > 0.5;
        })
        .map((e) => (e.textContent ?? "").trim().slice(0, 60)),
    );
    frames.push({ file: `${kind}/${file}`, y, pct: Math.round((y / Math.max(1, H - vh)) * 100), canvasRatio: canvases, visible });
  }

  if (!mobile) {
    await wheelTo(page, 0);
    meta.text = await page.evaluate(() => document.body.innerText);
    meta.fonts = await page.evaluate(() => {
      const pick = (sel: string) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const s = getComputedStyle(el);
        return { family: s.fontFamily, size: s.fontSize, weight: s.fontWeight, lineHeight: s.lineHeight, tracking: s.letterSpacing };
      };
      return { h1: pick("h1"), h2: pick("h2"), p: pick("p"), nav: pick("nav a"), button: pick("button, .button, a[class*=btn]"), footer: pick("footer") };
    });
  }
  meta[kind] = { scrollHeight: H, viewport: mobile ? "390x844@3x" : "1440x900@2x", frames, consoleErrors: errors, failedRequests: failed };
  await ctx.close();
}

const ffmpeg = ["/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg"].find(existsSync) ?? Bun.which("ffmpeg");

// 1:1 device-pixel crops (no downscaling) of the left, centre and right of every 4th desktop frame.
function crops(n: number) {
  if (!ffmpeg) return;
  for (let i = 0; i < n; i += 4) {
    const f = `f${String(i).padStart(2, "0")}`;
    for (const [name, x] of [["left", 80], ["centre", 1040], ["right", 1960]] as const) {
      Bun.spawnSync([ffmpeg, "-y", "-loglevel", "error", "-i", join(out, "desktop", `${f}.jpg`),
        "-vf", `crop=840:840:${x}:480`, join(out, "crops", `d-${f}-${name}.png`)]);
    }
  }
}

function sheet(kind: string, n: number) {
  if (!ffmpeg || !n) return;
  const cols = kind === "mobile" ? 8 : 5;
  const rows = Math.ceil(n / cols);
  const w = kind === "mobile" ? 260 : 576;
  Bun.spawnSync([ffmpeg, "-y", "-loglevel", "error", "-framerate", "1", "-start_number", "0", "-i", join(out, kind, "f%02d.jpg"), "-fps_mode", "passthrough",
    "-vf", `scale=${w}:-1,tile=${cols}x${rows}:padding=6:color=white`, "-frames:v", "1", "-q:v", "3", join(out, `sheet-${kind}.jpg`)]);
}

mkdirSync(out, { recursive: true });
const burners = Array.from({ length: STRESS }, () => Bun.spawn(["yes"], { stdout: "ignore" }));
const { browser, gpu } = await open();
const meta: Record<string, unknown> = { url, capturedAt: new Date().toISOString(), gpu };
try {
  await pass(browser, "desktop", meta);
  await pass(browser, "mobile", meta);
} finally {
  await browser.close();
  for (const b of burners) b.kill();
}
writeFileSync(join(out, "page.txt"), String(meta.text ?? ""));
delete meta.text;
meta.lowResFrames = lowRes;
meta.stress = STRESS;
// A canvas rendering below the device pixel ratio is upscaled by the browser: soft or pixelated lines.
const soft: string[] = [];
for (const [k, dpr] of [["desktop", 2], ["mobile", 3]] as const) {
  for (const f of ((meta[k] as { frames: { file: string; canvasRatio: number[] }[] })?.frames ?? [])) {
    if (f.canvasRatio.some((r) => r < dpr - 0.05)) soft.push(`${f.file} (canvas at ${f.canvasRatio.join(", ")}x, screen ${dpr}x)`);
  }
}
meta.softCanvasFrames = soft;
// Three or more consecutive frames that look the same while the page scrolled: a pinned story that
// stopped following scroll (a stalled render loop), or a dead stretch of scroll. Either way, look at it.
// Frames are compared as 48x30 greyscale thumbnails; a mean difference under 1.5 levels counts as unchanged.
function thumb(path: string): Uint8Array | null {
  if (!ffmpeg) return null;
  const r = Bun.spawnSync([ffmpeg, "-loglevel", "error", "-i", path, "-vf", "scale=48:30,format=gray", "-f", "rawvideo", "-"]);
  return r.exitCode === 0 ? new Uint8Array(r.stdout) : null;
}
const stalls: string[] = [];
for (const k of ["desktop", "mobile"]) {
  const fr = ((meta[k] as { frames: { file: string }[] })?.frames ?? []);
  const th = fr.map((f) => thumb(join(out, f.file)));
  const same = (a: Uint8Array | null, b: Uint8Array | null) => {
    if (!a || !b || a.length !== b.length) return false;
    let d = 0;
    for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
    return d / a.length < 1.5;
  };
  let start = 0;
  for (let i = 1; i <= fr.length; i++) {
    if (i < fr.length && same(th[i], th[i - 1])) continue;
    if (i - start >= 3) stalls.push(`${fr[start].file} to ${fr[i - 1].file}: ${i - start} frames unchanged`);
    start = i;
  }
}
meta.stalls = stalls;
writeFileSync(join(out, "meta.json"), JSON.stringify(meta, null, 2));
crops(((meta.desktop as { frames: unknown[] })?.frames ?? []).length);
for (const k of ["desktop", "mobile"]) sheet(k, ((meta[k] as { frames: unknown[] })?.frames ?? []).length);
console.log(JSON.stringify({ out, gpu, softCanvasFrames: soft.length, stalls: stalls.length, desktop: (meta.desktop as any)?.frames.length, mobile: (meta.mobile as any)?.frames.length }));
