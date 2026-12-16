// Aggregates the panel into report.md and returns the gate verdict.
// usage: bun report.ts <runDir>
//   reads  <runDir>/panel/<persona>.json, <runDir>/panel/grades.json, <runDir>/panel/flaws-verified.json
//   writes <runDir>/report.md and <runDir>/gate.json; exits 0 when the gate passes, 2 when it does not
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const run = process.argv[2];
if (!run) {
  console.error("usage: bun report.ts <runDir>");
  process.exit(1);
}
const MIN = Number(process.env.PANEL_MIN_SCORE ?? 8);
const dir = join(run, "panel");
const read = (f: string) => JSON.parse(readFileSync(join(dir, f), "utf8"));
const skip = new Set(["grades.json", "flaws-verified.json", "flaws-merged.json"]);

type Persona = {
  persona: string;
  device: string;
  first_glance: { what_it_does: string; who_for: string; feeling: string };
  answers: { what_it_does: string; who_for: string; how_used: string; next_step: string };
  scores: Record<"clarity" | "excitement" | "beauty" | "trust", number>;
  confusions: { frame: string; what: string }[];
  flaws: { frame: string; where: string; issue: string; severity: string }[];
  sharpness: string;
  loved: string[];
  one_change: string;
};
type Grade = { persona: string; first_glance_pass: boolean; pass: boolean; missing_or_wrong: string };
type Flaw = { issue: string; frame: string; where: string; severity: string; verdict: string; note: string; reported_by: string[] };

const personas: Persona[] = readdirSync(dir)
  .filter((f) => f.endsWith(".json") && !skip.has(f))
  .map((f) => read(f));
for (const p of personas) {
  for (const k of ["persona", "answers", "scores", "flaws", "confusions"] as const) {
    if (!(k in p)) throw new Error(`${p.persona ?? "?"}: missing ${k}`);
  }
}
const grades: Grade[] = existsSync(join(dir, "grades.json")) ? read("grades.json") : [];
const flaws: Flaw[] = existsSync(join(dir, "flaws-verified.json")) ? read("flaws-verified.json") : [];
const confirmed = flaws.filter((f) => f.verdict === "confirmed");
const order = { blocker: 0, major: 1, minor: 2 } as Record<string, number>;
confirmed.sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3) || b.reported_by.length - a.reported_by.length);

const dims = ["clarity", "excitement", "beauty", "trust"] as const;
const low = personas.flatMap((p) => dims.filter((d) => p.scores[d] < MIN).map((d) => `${p.persona} ${d} ${p.scores[d]}`));
const failedComp = grades.filter((g) => !g.pass).map((g) => g.persona);
const ungraded = personas.filter((p) => !grades.some((g) => g.persona === p.persona)).map((p) => p.persona);
const reasons = [
  ...failedComp.map((p) => `${p} could not say what the company does`),
  ...ungraded.map((p) => `${p} not graded`),
  ...low.map((l) => `score under ${MIN}: ${l}`),
  ...(confirmed.length ? [`${confirmed.length} confirmed flaws`] : []),
  ...(flaws.length === 0 && personas.some((p) => p.flaws.length) ? ["flaws not verified yet"] : []),
];
const pass = reasons.length === 0;

const mean = (d: (typeof dims)[number]) => (personas.reduce((s, p) => s + p.scores[d], 0) / personas.length).toFixed(1);
const L: string[] = [];
L.push(`# Audience panel`, "", `**Gate: ${pass ? "PASS" : "FAIL"}**${pass ? "" : `: ${reasons.length} reasons`}`, "");
if (!pass) L.push(...reasons.map((r) => `- ${r}`), "");
L.push("## Scores", "", "| Persona | Device | Understood | 5 s test | Clarity | Excitement | Beauty | Trust |", "|---|---|---|---|---|---|---|---|");
for (const p of personas) {
  const g = grades.find((x) => x.persona === p.persona);
  const yn = (b?: boolean) => (b === undefined ? "?" : b ? "yes" : "no");
  L.push(`| ${p.persona} | ${p.device} | ${yn(g?.pass)} | ${yn(g?.first_glance_pass)} | ${dims.map((d) => p.scores[d]).join(" | ")} |`);
}
L.push(`| **mean** | | | | ${dims.map(mean).join(" | ")} |`, "");
L.push("## Confirmed flaws", "");
if (!confirmed.length) L.push("None.", "");
for (const [i, f] of confirmed.entries()) L.push(`${i + 1}. **${f.severity}** ${f.issue} (${f.frame}, ${f.where}; ${f.reported_by.join(", ")})`);
L.push("", "## What they understood", "");
for (const p of personas) {
  const g = grades.find((x) => x.persona === p.persona);
  L.push(`**${p.persona}**: ${p.answers.what_it_does}`, `First glance: ${p.first_glance.what_it_does}`);
  if (g && g.missing_or_wrong) L.push(`Grader: ${g.missing_or_wrong}`);
  L.push("");
}
L.push("## Where they got lost", "");
for (const p of personas) for (const c of p.confusions) L.push(`- ${p.persona}, ${c.frame}: ${c.what}`);
L.push("", "## Sharpness", "", ...personas.map((p) => `- ${p.persona}: ${p.sharpness}`));
L.push("", "## One change each", "", ...personas.map((p) => `- ${p.persona}: ${p.one_change}`));
L.push("", "## Loved", "", ...personas.map((p) => `- ${p.persona}: ${p.loved.join("; ")}`));
const rejected = flaws.filter((f) => f.verdict !== "confirmed");
if (rejected.length) L.push("", "## Reported but not confirmed", "", ...rejected.map((f) => `- (${f.verdict}) ${f.issue}, ${f.frame}: ${f.note}`));

writeFileSync(join(run, "report.md"), L.join("\n") + "\n");
writeFileSync(join(run, "gate.json"), JSON.stringify({ pass, reasons, confirmedFlaws: confirmed.length }, null, 2));
console.log(JSON.stringify({ pass, reasons: reasons.length, report: join(run, "report.md") }));
process.exit(pass ? 0 : 2);
