import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser } from "playwright";

function browserRoots(): string[] {
  const roots = [process.env.PLAYWRIGHT_BROWSERS_PATH, join(homedir(), "Library/Caches/ms-playwright"), join(homedir(), ".cache/ms-playwright")];
  return roots.filter((r): r is string => !!r && r !== "0" && existsSync(r));
}

function newestDirs(root: string, prefix: string): string[] {
  return readdirSync(root)
    .filter((n) => n.startsWith(prefix + "-"))
    .sort((a, b) => parseInt(b.split("-").pop()!, 10) - parseInt(a.split("-").pop()!, 10))
    .map((n) => join(root, n));
}

/**
 * Finds an installed Chromium so the playwright package version does not have to match the
 * installed browser revision. Override with SITE_STUDIO_CHROME. Returns undefined to let
 * playwright use its own default.
 */
export function findChromium(): string | undefined {
  if (process.env.SITE_STUDIO_CHROME) return process.env.SITE_STUDIO_CHROME;
  for (const root of browserRoots()) {
    for (const dir of newestDirs(root, "chromium_headless_shell")) {
      for (const sub of ["chrome-headless-shell-mac-arm64", "chrome-headless-shell-mac-x64", "chrome-headless-shell-linux64", "chrome-linux"]) {
        const p = join(dir, sub, "chrome-headless-shell");
        if (existsSync(p)) return p;
      }
    }
    for (const dir of newestDirs(root, "chromium")) {
      const candidates = [
        "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
        "chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
        "chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium",
        "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
        "chrome-linux/chrome",
      ];
      for (const c of candidates) if (existsSync(join(dir, c))) return join(dir, c);
    }
  }
  return undefined;
}

export function launch(): Promise<Browser> {
  return chromium.launch({ executablePath: findChromium(), timeout: 30_000 });
}

export function findFfmpeg(): string {
  for (const p of ["/usr/local/bin/ffmpeg", "/opt/homebrew/bin/ffmpeg", "/usr/bin/ffmpeg"]) if (existsSync(p)) return p;
  const w = Bun.which("ffmpeg");
  if (w) return w;
  throw new Error("ffmpeg not found (install it or add it to PATH)");
}

/**
 * Scrolls to the bottom in steps and back to the top so lazy images load. Bounded by `maxMs`.
 */
export async function lazyScroll(page: import("playwright").Page, maxMs = 20_000) {
  await page
    .evaluate(async (limit: number) => {
      const start = Date.now();
      const step = Math.max(300, Math.floor(innerHeight * 0.6));
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      let y = 0;
      while (y < document.documentElement.scrollHeight && Date.now() - start < limit / 2) {
        y += step;
        scrollTo(0, y);
        await wait(120);
      }
      await wait(400);
      while (y > 0 && Date.now() - start < limit) {
        y -= step * 2;
        scrollTo(0, Math.max(0, y));
        await wait(40);
      }
      scrollTo(0, 0);
      await wait(300);
    }, maxMs)
    .catch(() => {});
}

// Real Chrome with the GPU on, for reference sites that need WebGL2 (the headless shell has none).
export function launchGpu(): Promise<Browser> {
  return chromium.launch({
    channel: "chrome", headless: true, timeout: 30_000,
    args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal", "--enable-webgl", "--enable-unsafe-swiftshader"],
  });
}
