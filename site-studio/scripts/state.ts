import { die, helpIfAsked, run } from "./lib/util";
import { getPath, logState, patchState, setPath, updateState, readState } from "./lib/state";

const USAGE = `usage: bun state.ts <runDir> patch '<json>' | log "<text>" | get [dot.path] | set <dot.path> '<json>'`;

function parseJson(s: string | undefined, what: string): any {
  if (s === undefined) die(`${what} missing\n${USAGE}`);
  try {
    return JSON.parse(s);
  } catch (e: any) {
    die(`${what} is not valid JSON: ${e.message}`);
  }
}

run(() => {
  const argv = process.argv.slice(2);
  helpIfAsked(argv, USAGE);
  const [runDir, cmd, a, b] = argv;
  if (!runDir || !cmd) die(USAGE);
  switch (cmd) {
    case "patch": {
      const p = parseJson(a, "patch JSON");
      if (!p || typeof p !== "object" || Array.isArray(p)) die("patch must be a JSON object");
      patchState(runDir, p);
      break;
    }
    case "log":
      if (a === undefined) die(`log text missing\n${USAGE}`);
      logState(runDir, a);
      break;
    case "get":
      console.log(JSON.stringify(getPath(readState(runDir), a) ?? null, null, 2));
      break;
    case "set":
      if (!a) die(`path missing\n${USAGE}`);
      updateState(runDir, (s) => setPath(s, a, parseJson(b, "value JSON")));
      break;
    default:
      die(`unknown command "${cmd}"\n${USAGE}`);
  }
});
