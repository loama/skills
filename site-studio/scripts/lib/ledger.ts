import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { readJsonl } from "./util";

// USD per million tokens: input, cache write, cache read, output. Matched by substring, first hit wins.
export const PRICES: Record<string, [number, number, number, number]> = {
  opus: [4, 5, 0.2, 20],
  sonnet: [2, 2.5, 0.1, 10],
  fable: [8, 10, 0.2, 40],
  haiku: [0.1, 0.125, 0.01, 0.5],
};
export const DEFAULT_TOKENS_PER_PCT = 70_800_000;

export function priceFor(model: string): [number, number, number, number] {
  const m = (model || "").toLowerCase();
  for (const [key, p] of Object.entries(PRICES)) if (m.includes(key)) return p;
  return PRICES.opus;
}

export function defaultRoots(): string[] {
  const roots = [process.env.CLAUDE_CONFIG_DIR ? join(process.env.CLAUDE_CONFIG_DIR, "projects") : "", join(homedir(), ".claude-work/projects"), join(homedir(), ".claude/projects")];
  return [...new Set(roots.filter((r) => r && existsSync(r)))];
}

/** Most recently modified top-level session transcript under the given project roots. */
export function latestSession(roots: string[]): string | undefined {
  let best: { path: string; mtime: number } | undefined;
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const proj of readdirSync(root, { withFileTypes: true })) {
      if (!proj.isDirectory()) continue;
      const dir = join(root, proj.name);
      for (const f of readdirSync(dir)) {
        if (!f.endsWith(".jsonl")) continue;
        const path = join(dir, f);
        const mtime = statSync(path).mtimeMs;
        if (!best || mtime > best.mtime) best = { path, mtime };
      }
    }
  }
  return best?.path;
}

/** The session file plus every subagent transcript that belongs to it. */
export function sessionFiles(session: string): string[] {
  const files = [session];
  const subDir = join(session.replace(/\.jsonl$/, ""), "subagents");
  if (existsSync(subDir)) {
    for (const f of readdirSync(subDir)) if (/^agent-.*\.jsonl$/.test(f)) files.push(join(subDir, f));
  }
  return files;
}

export interface ModelUsage {
  input: number;
  cacheWrite: number;
  cacheRead: number;
  output: number;
  tokens: number;
  usd: number;
  messages: number;
}

export interface Spend {
  usd: number;
  tokens: number;
  claudeUsd: number;
  imageUsd: number;
  images: number;
  byModel: Record<string, ModelUsage>;
  session?: string;
}

export interface SpendOpts {
  runDir?: string;
  since: string;
  session?: string;
  roots?: string[];
}

/** Claude usage since `since` for a session and its subagents, plus codex-image entries in the run ledger. */
export function computeSpend(o: SpendOpts): Spend {
  const sinceMs = Date.parse(o.since);
  if (Number.isNaN(sinceMs)) throw new Error(`invalid --since timestamp: ${o.since}`);
  const session = o.session ?? latestSession(o.roots ?? defaultRoots());
  const byId = new Map<string, { model: string; u: any }>();
  if (session) {
    if (!existsSync(session)) throw new Error(`session file not found: ${session}`);
    for (const file of sessionFiles(session)) {
      let raw: string;
      try {
        raw = readFileSync(file, "utf8");
      } catch {
        continue;
      }
      for (const line of raw.split("\n")) {
        if (!line || !line.includes('"usage"')) continue;
        let d: any;
        try {
          d = JSON.parse(line);
        } catch {
          continue;
        }
        const msg = d.message;
        if (d.type !== "assistant" || !msg || typeof msg !== "object" || !msg.usage) continue;
        const t = Date.parse(d.timestamp);
        if (Number.isNaN(t) || t < sinceMs) continue;
        const key = msg.id || d.requestId || `${file}:${d.uuid}`;
        byId.set(key, { model: msg.model || "", u: msg.usage }); // last chunk per id wins
      }
    }
  }
  const byModel: Record<string, ModelUsage> = {};
  let claudeUsd = 0;
  let tokens = 0;
  for (const { model, u } of byId.values()) {
    if (model === "<synthetic>") continue;
    const input = u.input_tokens || 0;
    const cw = u.cache_creation_input_tokens || 0;
    const cr = u.cache_read_input_tokens || 0;
    const out = u.output_tokens || 0;
    const p = priceFor(model);
    const usd = (input * p[0] + cw * p[1] + cr * p[2] + out * p[3]) / 1e6;
    const m = (byModel[model || "unknown"] ??= { input: 0, cacheWrite: 0, cacheRead: 0, output: 0, tokens: 0, usd: 0, messages: 0 });
    m.input += input;
    m.cacheWrite += cw;
    m.cacheRead += cr;
    m.output += out;
    m.tokens += input + cw + cr + out;
    m.usd += usd;
    m.messages += 1;
    claudeUsd += usd;
    tokens += input + cw + cr + out;
  }
  let imageUsd = 0;
  let images = 0;
  if (o.runDir) {
    for (const e of readJsonl(join(o.runDir, "ledger.jsonl"))) {
      if (e.kind !== "codex-image") continue;
      const t = Date.parse(e.at);
      if (!Number.isNaN(t) && t < sinceMs) continue;
      images += 1;
      imageUsd += Number(e.usd) || 0;
    }
  }
  for (const m of Object.values(byModel)) m.usd = round(m.usd, 4);
  return { usd: round(claudeUsd + imageUsd, 4), tokens, claudeUsd: round(claudeUsd, 4), imageUsd: round(imageUsd, 4), images, byModel, session };
}

export const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export function tokensPerPct(flag?: string | boolean): number {
  const v = Number(typeof flag === "string" ? flag : process.env.SITE_STUDIO_TOKENS_PER_PCT);
  return v > 0 ? v : DEFAULT_TOKENS_PER_PCT;
}
