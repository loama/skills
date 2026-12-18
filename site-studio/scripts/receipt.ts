import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import type { Page } from "playwright";

type Expected =
  | { kind: "text"; check: (contents: string) => void | Promise<void> }
  | { kind: "text"; includes: string[]; excludes?: string[] }
  | { kind: "png"; width: number; height: number }
  | { kind: "wav"; rate: number; seconds: number; tolerance?: number };

export async function verifyDownload(page: Page, action: () => Promise<unknown>, expected: Expected) {
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), action()]);
  const path = await download.path();
  assert(path, "The browser did not save a file");
  const bytes = await readFile(path);
  assert(bytes.length > 0, "Empty file");
  if (expected.kind === "text") {
    const contents = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if ("check" in expected) {
      const result = await expected.check(contents);
      assert(result === undefined, "The receipt callback must throw on mismatch and return nothing");
    } else {
      assert(expected.includes.length > 0 && expected.includes.every(s => s.trim()), "Name an expected value");
      for (const word of expected.includes) assert(contents.includes(word), "Missing expected text: " + word);
      for (const word of expected.excludes ?? []) assert(!contents.includes(word), "Stale value: " + word);
    }
  } else if (expected.kind === "png") {
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(bytes.toString("ascii", 12, 16), "IHDR");
    assert.equal(bytes.readUInt32BE(16), expected.width);
    assert.equal(bytes.readUInt32BE(20), expected.height);
    assert.equal(bytes.toString("ascii", bytes.length - 8, bytes.length - 4), "IEND");
  } else {
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
    assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
    let stride = 0, start = 0, size = 0;
    for (let i = 12; i + 8 <= bytes.length;) {
      const id = bytes.toString("ascii", i, i + 4);
      const n = bytes.readUInt32LE(i + 4);
      i += 8;
      assert(i + n <= bytes.length, "Truncated audio chunk");
      if (id === "fmt ") {
        assert(n >= 16);
        assert.equal(bytes.readUInt16LE(i), 1, "Expected PCM audio");
        assert.equal(bytes.readUInt16LE(i + 14), 16, "Expected 16 bit samples");
        assert.equal(bytes.readUInt32LE(i + 4), expected.rate);
        stride = bytes.readUInt16LE(i + 12);
        assert.equal(stride, 2 * bytes.readUInt16LE(i + 2));
      }
      if (id === "data") { start = i; size = n; }
      i += n + (n % 2);
    }
    assert(stride && size && size % stride === 0, "Missing or incomplete samples");
    const seconds = size / stride / expected.rate;
    assert(Math.abs(seconds - expected.seconds) <= (expected.tolerance ?? 0.002), "Unexpected duration");
    assert(bytes.subarray(start, start + size).some(v => v !== 0), "All samples are silent");
  }
  return { name: download.suggestedFilename(), size: bytes.length };
}
