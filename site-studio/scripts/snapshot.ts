import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { die, helpIfAsked, nowIso, parseArgs, requireDir, run, withTimeout } from "./lib/util";
import { serveStatic } from "./lib/server";
import { takeShots } from "./lib/shots";
import { computeSpend } from "./lib/ledger";
import { readState, updateState } from "./lib/state";

const USAGE = `usage: bun snapshot.ts <runDir> "<note>" [--routes / /about ...] [--session <file.jsonl>] [--roots <dir,dir>]   (lint + build <runDir>/site, copy out/ to versions/v<n>/, screenshots to versions/v<n>-shots/, append build.versions to state.json)`;

async function sh(label: string, cmd: string[], cwd: string, timeoutMs: number) {
  const proc = Bun.spawn(cmd, { cwd, stdout: "pipe", stderr: "pipe", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", CI: "1" } });
  let timedOut = false;
  const killer = setTimeout(() => {
    timedOut = true;
    proc.kill();
  }, timeoutMs);
  const [out, err] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  const code = await proc.exited;
  clearTimeout(killer);
  if (timedOut) die(`${label} timed out after ${Math.round(timeoutMs / 60000)} min`);
  if (code !== 0) {
    const tail = (out + "\n" + err).trim().split("\n").slice(-40).join("\n");
    die(`${label} failed (exit ${code}), no version created:\n${tail}`);
  }
}

function nextVersion(runDir: string): number {
  const dir = join(runDir, "versions");
  let max = 0;
  if (existsSync(dir)) for (const n of readdirSync(dir)) {
    const m = n.match(/^v(\d+)(-shots)?$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  const fromState = (readState(runDir).build?.versions ?? []).reduce((a: number, v: any) => Math.max(a, v.n || 0), 0);
  return Math.max(max, fromState) + 1;
}

run(async () => {
  const argv = process.argv.slice(2);
  helpIfAsked(argv, USAGE);
  const { pos, flags, multi } = parseArgs(argv, { multi: ["routes"] });
  const [runDir, note] = pos;
  if (!runDir || note === undefined) die(USAGE);
  requireDir(runDir, "run directory");
  const siteDir = join(runDir, "site");
  requireDir(siteDir, "site directory");
  const routes = multi.routes?.length ? multi.routes : ["/"];
  const bun = process.execPath;

  await sh("bun run lint", [bun, "run", "lint"], siteDir, 5 * 60_000);
  await sh("bun run build", [bun, "run", "build"], siteDir, 10 * 60_000);
  const outDir = join(siteDir, "out");
  if (!existsSync(join(outDir, "index.html"))) die(`build produced no ${outDir}/index.html (is next.config set to output: "export"?)`);

  const n = nextVersion(runDir);
  const versionsDir = join(runDir, "versions");
  mkdirSync(versionsDir, { recursive: true });
  const tmpSite = join(versionsDir, `.v${n}-tmp`);
  const tmpShots = join(versionsDir, `.v${n}-shots-tmp`);
  rmSync(tmpSite, { recursive: true, force: true });
  rmSync(tmpShots, { recursive: true, force: true });
  cpSync(outDir, tmpSite, { recursive: true });

  const server = serveStatic(tmpSite);
  let files: string[];
  try {
    files = await withTimeout(takeShots(server.url, tmpShots, routes), 10 * 60_000, "screenshots");
  } catch (e) {
    rmSync(tmpSite, { recursive: true, force: true });
    rmSync(tmpShots, { recursive: true, force: true });
    throw e;
  } finally {
    server.stop();
  }

  // Spend since the previous version (or the run start for the first one).
  const state = readState(runDir);
  const prev = (state.build?.versions ?? []).at(-1);
  const since = prev?.at ?? state.createdAt ?? new Date(0).toISOString();
  const roots = typeof flags.roots === "string" ? flags.roots.split(",") : undefined;
  const session = typeof flags.session === "string" ? flags.session : undefined;
  const spend = computeSpend({ runDir, since, session, roots });

  const finalSite = join(versionsDir, `v${n}`);
  const finalShots = join(versionsDir, `v${n}-shots`);
  renameSync(tmpSite, finalSite);
  renameSync(tmpShots, finalShots);
  const entry = {
    n,
    note,
    at: nowIso(),
    usd: spend.usd,
    shots: files.map((f) => `versions/v${n}-shots/${f.split("/").pop()}`),
  };
  updateState(runDir, (s) => {
    s.build ??= { versions: [] };
    (s.build.versions ??= []).push(entry);
  });
  console.log(JSON.stringify(entry, null, 2));
});
