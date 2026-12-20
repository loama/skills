import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Browser, Page } from "playwright";
import { die, helpIfAsked, parseArgs, routeSlug, run, sleep, withTimeout } from "./lib/util";
import { launch, lazyScroll } from "./lib/browser";

const USAGE = `usage: bun sitecheck.ts <baseUrl> <routes...> [--out <dir>]   (overflow at 375/768/1280/1536, header height, mobile menu reachability, console errors, broken images; JSON, exit 1 on any failure)`;

const WIDTHS = [375, 768, 1280, 1536];
const MENU_WIDTHS = [375, 768];
const MOBILE_HEADER_MAX = 64;
const DESKTOP_HEADER_MAX = 80;

const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p) || "/";
const routePath = (r: string) => norm(new URL(r, "http://x").pathname);

async function open(page: Page, baseUrl: string, route: string) {
  await page.goto(new URL(route, baseUrl).toString(), { waitUntil: "load", timeout: 30_000 });
  await sleep(500);
}

/** Runs in the page: a short selector for an element. */
const SELECTOR_FN = `(el) => {
  const parts = [];
  while (el && el.nodeType === 1 && parts.length < 5) {
    let s = el.tagName.toLowerCase();
    if (el.id) { parts.unshift(s + '#' + el.id); break; }
    const cls = (typeof el.className === 'string' ? el.className : '').trim().split(/\\s+/).filter(Boolean).slice(0, 2);
    if (cls.length) s += '.' + cls.join('.');
    const sib = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.tagName === el.tagName) : [];
    if (sib.length > 1) s += ':nth-of-type(' + (sib.indexOf(el) + 1) + ')';
    parts.unshift(s);
    el = el.parentElement;
  }
  return parts.join(' > ');
}`;

async function checkOverflow(page: Page) {
  return page.evaluate((selSrc) => {
    const selector = eval(selSrc) as (el: Element) => string;
    const de = document.documentElement;
    const scrollWidth = de.scrollWidth;
    const clientWidth = de.clientWidth;
    if (scrollWidth <= clientWidth) return { scrollWidth, clientWidth, offender: null as null | { selector: string; right: number } };
    let worst: Element | null = null;
    let worstRight = clientWidth;
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > worstRight) {
        worstRight = r.right;
        worst = el;
      }
    }
    return { scrollWidth, clientWidth, offender: worst ? { selector: selector(worst), right: Math.round(worstRight) } : null };
  }, SELECTOR_FN);
}

async function headerHeight(page: Page): Promise<number | null> {
  return page.evaluate(() => {
    const h = document.querySelector("header, [role=banner]");
    return h ? Math.round(h.getBoundingClientRect().height) : null;
  });
}

const MENU_SELECTORS = [
  "header button[aria-controls]",
  "header button[aria-label*='menu' i]",
  "header button[aria-label*='navigation' i]",
  "button[aria-controls]",
  "button[aria-label*='menu' i]",
  "[role=banner] button",
  "header button",
];

/** Links that are in the viewport and actually receive a click at their center. Returns normalized pathnames. */
async function hitTestableLinks(page: Page): Promise<{ text: string; path: string }[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll("a[href]"))
      .filter((a) => {
        const r = a.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
        const cs = getComputedStyle(a);
        if (cs.visibility === "hidden" || cs.display === "none" || cs.pointerEvents === "none") return false;
        const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!el && (a === el || a.contains(el));
      })
      .map((a) => {
        let path = "";
        try {
          const u = new URL((a as HTMLAnchorElement).href);
          if (u.origin === location.origin) path = u.pathname;
        } catch {}
        return { text: (a.textContent || a.getAttribute("aria-label") || "").trim().slice(0, 30), path };
      }),
  );
}

async function checkMenu(browser: Browser, baseUrl: string, route: string, routes: string[], width: number, scrolled: boolean, outDir: string) {
  const state = scrolled ? "scrolled" : "top";
  const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 812 : 1024 }, deviceScaleFactor: 1 });
  const result: any = { width, state, pass: false };
  try {
    const page = await ctx.newPage();
    await open(page, baseUrl, route);
    if (scrolled) {
      await page.evaluate(() => scrollTo(0, Math.min(700, Math.max(0, document.documentElement.scrollHeight - innerHeight))));
      await sleep(500);
    }
    let btn = null;
    for (const sel of MENU_SELECTORS) {
      const loc = page.locator(sel).filter({ visible: true } as any);
      const n = await loc.count();
      if (n) {
        btn = loc.first();
        result.button = sel;
        break;
      }
    }
    if (btn) {
      await btn.click({ timeout: 5000 });
      await sleep(900);
    } else {
      result.note = "no menu button visible; checking inline nav links";
    }
    const links = await hitTestableLinks(page);
    const reachable = new Set(links.map((l) => norm(l.path)).filter(Boolean));
    const missing = routes.map(routePath).filter((p) => !reachable.has(p));
    result.links = links.length;
    result.missing = missing;
    result.pass = links.length > 0 && missing.length === 0;
    if (!btn && links.length === 0) result.error = "no menu button and no visible links";
    await page.screenshot({ path: join(outDir, `menu-${routeSlug(route)}-${width}-${state}.png`), timeout: 15_000 });
    result.screenshot = `menu-${routeSlug(route)}-${width}-${state}.png`;
  } catch (e: any) {
    result.error = e.message.split("\n")[0];
  } finally {
    await ctx.close().catch(() => {});
  }
  return result;
}

async function checkRoute(browser: Browser, baseUrl: string, route: string, routes: string[], outDir: string) {
  const res: any = { route, overflow: [], header: [], menu: [], console: { pass: true, errors: [] }, images: { pass: true, failed: [] } };
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 812 : 900 }, deviceScaleFactor: 1 });
    try {
      const page = await ctx.newPage();
      const errors: string[] = [];
      const failedImgReqs: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message.slice(0, 300)}`));
      page.on("requestfailed", (r) => r.resourceType() === "image" && failedImgReqs.push(r.url()));
      page.on("response", (r) => r.request().resourceType() === "image" && r.status() >= 400 && failedImgReqs.push(`${r.status()} ${r.url()}`));
      await open(page, baseUrl, route);
      const ov = await checkOverflow(page);
      res.overflow.push({ width, pass: ov.scrollWidth <= ov.clientWidth, ...ov });
      const h = await headerHeight(page);
      const max = width <= 768 ? (width === 375 ? MOBILE_HEADER_MAX : null) : DESKTOP_HEADER_MAX;
      if (max !== null) res.header.push({ width, height: h, max, pass: h !== null && h <= max, ...(h === null ? { note: "no <header> or [role=banner]" } : {}) });
      if (width === 1280) {
        await lazyScroll(page, 15_000);
        await sleep(500);
        const broken: string[] = await page.evaluate(() =>
          Array.from(document.images)
            .filter((i) => i.currentSrc && !i.currentSrc.startsWith("data:") && i.complete && i.naturalWidth === 0)
            .map((i) => i.currentSrc),
        );
        const allFailed = [...new Set([...broken, ...failedImgReqs])];
        res.images = { pass: allFailed.length === 0, failed: allFailed };
        res.console = { pass: errors.length === 0, errors };
      }
    } catch (e: any) {
      res.error = `${width}px: ${e.message.split("\n")[0]}`;
      res.overflow.push({ width, pass: false, error: e.message.split("\n")[0] });
    } finally {
      await ctx.close().catch(() => {});
    }
  }
  for (const width of MENU_WIDTHS) {
    for (const scrolled of [false, true]) {
      res.menu.push(await withTimeout(checkMenu(browser, baseUrl, route, routes, width, scrolled, outDir), 60_000, `menu ${route} @${width}`).catch((e) => ({ width, state: scrolled ? "scrolled" : "top", pass: false, error: e.message })));
    }
  }
  res.pass = res.overflow.every((o: any) => o.pass) && res.header.every((h: any) => h.pass) && res.menu.every((m: any) => m.pass) && res.console.pass && res.images.pass && !res.error;
  return res;
}

run(async () => {
  const argv = process.argv.slice(2);
  helpIfAsked(argv, USAGE);
  const { pos, flags } = parseArgs(argv);
  const [baseUrl, ...routes] = pos;
  if (!baseUrl || !routes.length) die(USAGE);
  try {
    new URL(baseUrl);
  } catch {
    die(`invalid baseUrl: ${baseUrl}`);
  }
  const outDir = typeof flags.out === "string" ? flags.out : mkdtempSync(join(tmpdir(), "site-studio-check-"));
  mkdirSync(outDir, { recursive: true });
  const browser = await launch();
  try {
    const results = [];
    for (const r of routes) results.push(await checkRoute(browser, baseUrl, r, routes, outDir));
    const failures: string[] = [];
    for (const r of results) {
      for (const o of r.overflow) if (!o.pass) failures.push(`${r.route} overflow @${o.width}: ${o.offender?.selector ?? o.error ?? "?"}`);
      for (const h of r.header) if (!h.pass) failures.push(`${r.route} header @${h.width}: ${h.height} > ${h.max}`);
      for (const m of r.menu) if (!m.pass) failures.push(`${r.route} menu @${m.width} ${m.state}: ${m.error ?? `missing ${JSON.stringify(m.missing)}`}`);
      if (!r.console.pass) failures.push(`${r.route} console errors: ${r.console.errors.length}`);
      if (!r.images.pass) failures.push(`${r.route} broken images: ${r.images.failed.length}`);
      if (r.error) failures.push(`${r.route}: ${r.error}`);
    }
    const out = { baseUrl, pass: failures.length === 0, outDir, failures, routes: results };
    console.log(JSON.stringify(out, null, 2));
    if (!out.pass) process.exitCode = 1;
  } finally {
    await browser.close().catch(() => {});
  }
});
