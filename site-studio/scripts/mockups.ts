import { readFileSync, readdirSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { appendJsonl, die, helpIfAsked, nowIso, parseArgs, pool, readJson, requireDir, run } from "./lib/util";

const USAGE = `usage: bun mockups.ts <runDir> <jobs.json> [--concurrency 3] [--usd-per-image 0.25] [--model gpt-5.6-sol] [--timeout-min 8]   (jobs.json: [{id, prompt, images?}]; writes mockups/<id>.png)`;

interface Job {
  id: string;
  prompt: string;
  images?: string[];
}

function instruction(prompt: string): string {
  return [
    "Use your built-in image generation tool to create exactly ONE image from the brief below.",
    "Do not write code to draw it, and do not generate more than one image.",
    "Attached images (if any) are reference material for the brief.",
    "When it is done, copy the PNG that YOUR image generation call returned (use the exact path the tool gave you) into the current directory as out.png, and reply with its absolute path only.",
    "Never search a folder for the newest image: other jobs generate images at the same time and you would copy theirs.",
    "",
    "BRIEF:",
    prompt,
  ].join("\n");
}

async function codexOnce(job: Job, workDir: string, model: string, timeoutMs: number) {
  const args = ["exec", "--skip-git-repo-check"];
  for (const img of job.images ?? []) args.push("-i", resolve(img));
  // -i is variadic, so every other flag goes after it and the prompt is read from stdin ("-").
  args.push("--model", model, "-s", "workspace-write", "-C", workDir, "-");
  // Calls the binary directly, never the interactive shell function that wraps it.
  const bin = Bun.which("codex") ?? die("codex binary not found on PATH");
  const proc = Bun.spawn([bin, ...args], { stdin: new Blob([instruction(job.prompt)]), stdout: "pipe", stderr: "pipe", cwd: workDir });
  let timedOut = false;
  const killer = setTimeout(() => {
    timedOut = true;
    proc.kill();
  }, timeoutMs);
  const [stdout, stderr] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  const code = await proc.exited;
  clearTimeout(killer);
  return { code, stdout, stderr, timedOut };
}

/** "tokens used" followed by the number on the next line (also tolerates the same line). */
export function parseTokens(text: string): number | null {
  const m = text.match(/tokens used\s*:?\s*\n?\s*([\d,]+)/i);
  return m ? parseInt(m[1].replace(/,/g, ""), 10) : null;
}

run(async () => {
  const argv = process.argv.slice(2);
  helpIfAsked(argv, USAGE);
  const { pos, flags } = parseArgs(argv);
  const [runDir, jobsFile] = pos;
  if (!runDir || !jobsFile) die(USAGE);
  requireDir(runDir, "run directory");
  const jobs = readJson<Job[]>(jobsFile);
  if (!Array.isArray(jobs) || jobs.some((j) => !j?.id || !j?.prompt)) die("jobs.json must be [{id, prompt, images?}]");
  const concurrency = parseInt(String(flags.concurrency ?? 3), 10) || 3;
  const usdPerImage = parseFloat(String(flags["usd-per-image"] ?? process.env.SITE_STUDIO_USD_PER_IMAGE ?? 0.25));
  const model = String(flags.model ?? process.env.SITE_STUDIO_IMAGE_MODEL ?? "gpt-5.6-sol");
  const timeoutMs = (parseFloat(String(flags["timeout-min"] ?? 8)) || 8) * 60_000;
  for (const j of jobs) for (const img of j.images ?? []) if (!existsSync(resolve(img))) die(`image not found for job ${j.id}: ${img}`);

  const outDir = join(runDir, "mockups");
  mkdirSync(outDir, { recursive: true });

  // Parallel Codex sessions share one generated-images folder, so a job can pick up another job's image.
  // Every image a batch keeps must be unique; a duplicate counts as a failed attempt.
  const hashOf = (f: string) => new Bun.CryptoHasher("md5").update(readFileSync(f)).digest("hex");
  const seen = new Set<string>();
  for (const f of readdirSync(outDir)) if (f.endsWith(".png") && !jobs.some((j) => `${j.id}.png` === f)) seen.add(hashOf(join(outDir, f)));

  const results = await pool(jobs, concurrency, async (job) => {
    let lastErr = "";
    let tokens: number | null = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const workDir = mkdtempSync(join(tmpdir(), `site-studio-${job.id.replace(/[^\w-]/g, "_")}-`));
      try {
        const r = await codexOnce(job, workDir, model, timeoutMs);
        tokens = parseTokens(r.stdout + "\n" + r.stderr) ?? tokens;
        const out = join(workDir, "out.png");
        if (r.timedOut) lastErr = `timed out after ${timeoutMs / 60000} min`;
        else if (r.code !== 0) lastErr = `codex exit ${r.code}: ${(r.stderr || r.stdout).trim().slice(-300)}`;
        else if (!existsSync(out) || statSync(out).size < 1000) lastErr = `no out.png produced: ${r.stdout.trim().slice(-300)}`;
        else if (seen.has(hashOf(out))) lastErr = "duplicate of another job's image";
        else {
          seen.add(hashOf(out));
          const dest = join(outDir, `${job.id}.png`);
          try {
            renameSync(out, dest);
          } catch {
            copyFileSync(out, dest); // cross-device
          }
          appendJsonl(join(runDir, "ledger.jsonl"), { at: nowIso(), kind: "codex-image", id: job.id, tokens, usd: usdPerImage });
          return { id: job.id, ok: true, image: `mockups/${job.id}.png`, tokens, attempts: attempt };
        }
      } catch (e: any) {
        lastErr = e.message;
      } finally {
        rmSync(workDir, { recursive: true, force: true });
      }
    }
    return { id: job.id, ok: false, error: lastErr, tokens };
  });
  console.log(JSON.stringify(results, null, 2));
  if (results.some((r) => !r.ok)) process.exitCode = 1;
});
