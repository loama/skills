import { die, helpIfAsked, parseArgs, requireDir, run } from "./lib/util";
import { computeSpend, round, tokensPerPct } from "./lib/ledger";
import { readState, updateState } from "./lib/state";

const USAGE = `usage: bun ledger.ts <runDir> --since <ISO> [--session <file.jsonl>] [--roots <dir,dir>] [--tokens-per-pct <n>] [--write] [--phase <name> --phase-since <ISO>]`;

run(() => {
  const argv = process.argv.slice(2);
  helpIfAsked(argv, USAGE);
  const { pos, flags } = parseArgs(argv, { bools: ["write"] });
  const [runDir] = pos;
  if (!runDir) die(USAGE);
  requireDir(runDir, "run directory");
  let since = flags.since;
  if (since === true || since === undefined) {
    // Fall back to the run's creation time when state.json has one.
    since = readState(runDir).createdAt;
    if (!since) die(`--since <ISO> is required\n${USAGE}`);
  }
  const roots = typeof flags.roots === "string" ? flags.roots.split(",") : undefined;
  const session = typeof flags.session === "string" ? flags.session : undefined;
  const perPct = tokensPerPct(flags["tokens-per-pct"]);
  const spend = computeSpend({ runDir, since: since as string, session, roots });
  const out = {
    usd: spend.usd,
    tokens: spend.tokens,
    weeklyPct: round(spend.tokens / perPct, 2),
    images: spend.images,
    byModel: spend.byModel,
  };

  if (flags.write) {
    const phase = typeof flags.phase === "string" ? flags.phase : undefined;
    let phaseEntry: { phase: string; usd: number; tokens: number } | undefined;
    if (phase) {
      const ps = flags["phase-since"];
      if (typeof ps !== "string") die("--phase requires --phase-since <ISO>");
      const p = computeSpend({ runDir, since: ps, session, roots });
      phaseEntry = { phase, usd: p.usd, tokens: p.tokens };
    }
    updateState(runDir, (s) => {
      const byPhase: any[] = s.ledger?.byPhase ?? [];
      if (phaseEntry) {
        const i = byPhase.findIndex((x) => x.phase === phaseEntry!.phase);
        if (i >= 0) byPhase[i] = phaseEntry;
        else byPhase.push(phaseEntry);
      }
      s.ledger = { usd: out.usd, tokens: out.tokens, weeklyPct: out.weeklyPct, images: out.images, byPhase };
    });
  }
  console.log(JSON.stringify(out, null, 2));
});
