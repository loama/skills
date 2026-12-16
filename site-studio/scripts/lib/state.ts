import { join } from "node:path";
import { existsSync } from "node:fs";
import { die, nowIso, readJson, writeJsonAtomic } from "./util";

export const statePath = (runDir: string) => join(runDir, "state.json");

const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);

/** Objects merge recursively, arrays and scalars replace. null deletes the key. */
export function deepMerge(base: any, patch: any): any {
  if (!isObj(base) || !isObj(patch)) return patch;
  const out: Record<string, any> = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) delete out[k];
    else out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k], v) : v;
  }
  return out;
}

export function readState(runDir: string): any {
  const p = statePath(runDir);
  if (!existsSync(p)) die(`no state.json in ${runDir}`);
  return readJson(p);
}

export function writeState(runDir: string, state: any) {
  state.updatedAt = nowIso();
  writeJsonAtomic(statePath(runDir), state);
}

/** Read-modify-write. Returns the new state. */
export function updateState(runDir: string, fn: (s: any) => any | void): any {
  const s = readState(runDir);
  const next = fn(s) ?? s;
  writeState(runDir, next);
  return next;
}

export function patchState(runDir: string, patch: any) {
  return updateState(runDir, (s) => deepMerge(s, patch));
}

export function logState(runDir: string, text: string) {
  return updateState(runDir, (s) => {
    (s.log ??= []).push({ at: nowIso(), text });
  });
}

export function splitPath(path: string): string[] {
  return path.split(".").filter((x) => x !== "");
}

export function getPath(obj: any, path?: string): any {
  if (!path) return obj;
  let cur = obj;
  for (const key of splitPath(path)) {
    if (cur == null) return undefined;
    cur = cur[key];
  }
  return cur;
}

/** Sets a dot path; numeric segments index arrays. Missing containers are created. */
export function setPath(obj: any, path: string, value: any) {
  const keys = splitPath(path);
  if (!keys.length) die("empty path");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (cur[k] == null || typeof cur[k] !== "object") cur[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
}
