import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync, appendFileSync } from "node:fs";
import { dirname } from "node:path";

export function die(msg: string, code = 1): never {
  console.error(`error: ${msg}`);
  process.exit(code);
}

/** Print usage and exit 0 when --help or -h is present. */
export function helpIfAsked(argv: string[], usage: string) {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(usage);
    process.exit(0);
  }
}

export interface Parsed {
  pos: string[];
  flags: Record<string, string | boolean>;
  /** Flags that may repeat or take several values (names passed to parseArgs as multi). */
  multi: Record<string, string[]>;
}

/**
 * Minimal argv parser. `--k v` and `--k=v` are string flags, a bare `--k` followed by another
 * flag or nothing is boolean. Names listed in `multi` consume every following non-flag token.
 * Names listed in `bools` never consume a value.
 */
export function parseArgs(argv: string[], opts: { multi?: string[]; bools?: string[] } = {}): Parsed {
  const pos: string[] = [];
  const flags: Record<string, string | boolean> = {};
  const multi: Record<string, string[]> = {};
  const multiSet = new Set(opts.multi ?? []);
  const boolSet = new Set(opts.bools ?? []);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--") && a.length > 2) {
      let name = a.slice(2);
      let val: string | undefined;
      const eq = name.indexOf("=");
      if (eq >= 0) {
        val = name.slice(eq + 1);
        name = name.slice(0, eq);
      }
      if (multiSet.has(name)) {
        const list = (multi[name] ??= []);
        if (val !== undefined) list.push(val);
        while (i + 1 < argv.length && !argv[i + 1].startsWith("--")) list.push(argv[++i]);
      } else if (boolSet.has(name)) {
        flags[name] = true;
      } else if (val !== undefined) {
        flags[name] = val;
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) {
        flags[name] = argv[++i];
      } else {
        flags[name] = true;
      }
    } else pos.push(a);
  }
  return { pos, flags, multi };
}

export const nowIso = () => new Date().toISOString();
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function readJson<T = any>(path: string, fallback?: T): T {
  if (!existsSync(path)) {
    if (fallback !== undefined) return fallback;
    die(`file not found: ${path}`);
  }
  try {
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch (e: any) {
    die(`invalid JSON in ${path}: ${e.message}`);
  }
}

/** Atomic write: temp file in the same directory, then rename. */
export function writeJsonAtomic(path: string, data: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n");
  renameSync(tmp, path);
}

export function appendJsonl(path: string, obj: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, JSON.stringify(obj) + "\n");
}

export function readJsonl(path: string): any[] {
  if (!existsSync(path)) return [];
  const out: any[] = [];
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line));
    } catch {}
  }
  return out;
}

/** Reject if the promise does not settle in `ms`. */
export function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, rej) => {
    t = setTimeout(() => rej(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(t));
}

/** Run `fn` over items with at most `n` in flight; results keep input order. */
export async function pool<T, R>(items: T[], n: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.max(1, Math.min(n, items.length)) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

export function routeSlug(route: string): string {
  const s = route.replace(/^https?:\/\/[^/]+/, "").replace(/[?#].*$/, "").replace(/^\/+|\/+$/g, "");
  return s ? s.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "page" : "home";
}

export function requireDir(path: string, what = "directory") {
  if (!existsSync(path)) die(`${what} not found: ${path}`);
}

/** Entry-point guard: run main() and turn any thrown error into a clear non-zero exit. */
export function run(main: () => Promise<void> | void) {
  Promise.resolve()
    .then(main)
    .catch((e: any) => die(e?.message ?? String(e)));
}
