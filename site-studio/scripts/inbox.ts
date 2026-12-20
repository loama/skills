import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { die, helpIfAsked, requireDir, run, sleep } from "./lib/util";

const USAGE = `usage: bun inbox.ts next|watch <runsDir>   (prints unconsumed inbox entries as JSON lines, with runId)`;

interface Entry {
  runId: string;
  [k: string]: unknown;
}

/** Collect unconsumed entries for every run. Cursors are only advanced when `commit` is true. */
function collect(runsDir: string, commit: boolean): Entry[] {
  const out: Entry[] = [];
  for (const d of readdirSync(runsDir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const runDir = join(runsDir, d.name);
    const inbox = join(runDir, "inbox.jsonl");
    if (!existsSync(inbox)) continue;
    const cursorPath = join(runDir, ".inbox-cursor");
    let consumed = 0;
    if (existsSync(cursorPath)) consumed = parseInt(readFileSync(cursorPath, "utf8").trim(), 10) || 0;
    const raw = readFileSync(inbox, "utf8");
    // Only complete lines count: a partially written last line waits for its newline.
    const lines = raw.split("\n");
    if (!raw.endsWith("\n")) lines.pop();
    const all = lines.filter((l) => l.trim() !== "");
    if (all.length <= consumed) continue;
    for (const line of all.slice(consumed)) {
      try {
        out.push({ runId: d.name, ...JSON.parse(line) });
      } catch {
        out.push({ runId: d.name, type: "invalid", raw: line });
      }
    }
    if (commit) writeFileSync(cursorPath, String(all.length));
  }
  return out;
}

const print = (entries: Entry[]) => entries.forEach((e) => console.log(JSON.stringify(e)));

run(async () => {
  const argv = process.argv.slice(2);
  helpIfAsked(argv, USAGE);
  const [cmd, runsDir] = argv;
  if (!cmd || !runsDir) die(USAGE);
  requireDir(runsDir, "runs directory");
  if (cmd === "next") return print(collect(runsDir, true));
  if (cmd === "watch") {
    for (;;) {
      const entries = collect(runsDir, true);
      if (entries.length) return print(entries);
      await sleep(2000);
    }
  }
  die(`unknown command "${cmd}"\n${USAGE}`);
});
