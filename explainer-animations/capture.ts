#!/usr/bin/env bun
// Frame-exact capture of a seekable scene page, in parallel workers, then an mp4 and a contact sheet.
//
// Scene contract (the page sets this up):
//   window.scene = { duration: ms, ready: boolean, seek(ms): void | Promise<void> }
// seek(ms) draws the scene exactly as it is at time ms, with no dependence on wall-clock time.
// Return nothing or a real Promise from seek, never an anime.js timeline (it is a thenable that never settles while paused).
//
// Usage: bun capture.ts <page folder or file, relative to this folder> <out dir>
//        [--fps 60] [--w 1920] [--h 1080] [--scale 1] [--workers 6] [--from ms] [--to ms] [--audio file]
//        [--at 1000,3000,6900]   stills only: one PNG per time, no video
// Run it outside the Bash sandbox: headless Chromium needs GPU and Mach access.
import { chromium, type Browser } from "playwright";
import { mkdirSync, rmSync } from "node:fs";
import { resolve, join, extname } from "node:path";

const argv = process.argv.slice(2);
const [pagePath, outArg] = argv;
const arg = (k: string, d: string) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
if (!pagePath || !outArg || pagePath.startsWith("--")) {
  console.error("usage: bun capture.ts <page> <out> [--fps 60] [--w 1920] [--h 1080] [--scale 1] [--workers 6] [--audio file] [--at ms,ms]");
  process.exit(1);
}
const root = import.meta.dir;
const out = resolve(outArg);
const fps = Number(arg("fps", "60"));
const W = Number(arg("w", "1920")), H = Number(arg("h", "1080")), scale = Number(arg("scale", "1"));
const workers = Number(arg("workers", "6"));
const audio = arg("audio", "");
const at = arg("at", "");

// Static server for this folder, so pages can import from /node_modules.
const server = Bun.serve({
  port: 0,
  async fetch(req) {
    const p = decodeURIComponent(new URL(req.url).pathname);
    if (p.includes("..")) return new Response("bad path", { status: 400 });
    const file = Bun.file(join(root, extname(p) ? p : join(p, "index.html")));
    return (await file.exists()) ? new Response(file) : new Response("not found", { status: 404 });
  },
});
// Load index.html explicitly so the page's relative imports resolve inside its own folder.
const page0 = pagePath.replace(/^\/|\/$/g, "").replace(/^([^?]*?)(\?.*)?$/, (_, p, q = "") => (extname(p) ? p : `${p}/index.html`) + q);
const url = `http://localhost:${server.port}/${page0}${page0.includes("?") ? "&" : "?"}capture=1`;

const t0 = performance.now();
const browser: Browser = await chromium.launch({
  args: ["--use-angle=metal", "--enable-gpu-rasterization", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
});

async function openPage() {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale });
  page.on("pageerror", (e) => console.error("page error:", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
  page.on("response", (r) => r.status() >= 400 && console.error(`HTTP ${r.status()}:`, r.url()));
  await page.goto(url);
  await page.waitForFunction(() => (window as any).scene?.ready, null, { timeout: 60_000 });
  return page;
}

async function shoot(page: Awaited<ReturnType<typeof openPage>>, ms: number, path: string) {
  await page.evaluate(async (ms) => {
    const r = (window as any).scene.seek(ms);
    if (r instanceof Promise) await r;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, ms);
  await page.screenshot({ path, timeout: 90_000 });
}

if (at) {
  mkdirSync(out, { recursive: true });
  const page = await openPage();
  for (const t of at.split(",").map(Number)) await shoot(page, t, `${out}/t${t}.png`);
  await browser.close();
  server.stop(true);
  console.log(`stills in ${out} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  process.exit(0);
}

rmSync(`${out}/frames`, { recursive: true, force: true });
mkdirSync(`${out}/frames`, { recursive: true });

const probe = await openPage();
const duration: number = await probe.evaluate(() => (window as any).scene.duration);
await probe.close();
const from = Number(arg("from", "0")), to = Number(arg("to", String(duration)));
const total = Math.round(((to - from) / 1000) * fps);

let next = 0;
await Promise.all(
  Array.from({ length: Math.min(workers, total) }, async () => {
    const page = await openPage();
    while (next < total) {
      const n = next++;
      // t from the frame index, not by accumulation, so nothing drifts.
      await shoot(page, from + (n * 1000) / fps, `${out}/frames/f${String(n).padStart(5, "0")}.png`);
    }
    await page.close();
  }),
);
await browser.close();
server.stop(true);
const tFrames = performance.now();

const run = (args: string[]) => {
  const r = Bun.spawnSync(["ffmpeg", "-v", "error", "-y", ...args]);
  if (r.exitCode) console.error(r.stderr.toString());
};
const video = `${out}/${out.split("/").pop()}.mp4`;
run([
  "-framerate", String(fps), "-start_number", "0", "-i", `${out}/frames/f%05d.png`,
  ...(audio ? ["-i", audio, "-c:a", "aac", "-b:a", "192k", "-shortest"] : []),
  "-pix_fmt", "yuv420p", "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-movflags", "+faststart", video,
]);
// Contact sheet: 24 evenly spaced frames, 6 per row.
const step = Math.max(1, Math.floor(total / 24));
run(["-start_number", "0", "-i", `${out}/frames/f%05d.png`, "-vf", `select='not(mod(n\\,${step}))',scale=480:-1,tile=6x4:padding=6:color=white`, "-frames:v", "1", "-update", "1", `${out}/contact.png`]);
console.log(
  `${total} frames at ${fps} fps (${(duration / 1000).toFixed(2)} s) in ${((tFrames - t0) / 1000).toFixed(1)} s capture + ${((performance.now() - tFrames) / 1000).toFixed(1)} s encode\n` +
    `video ${video}\nsheet ${out}/contact.png`,
);
