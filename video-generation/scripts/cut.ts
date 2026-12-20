import { existsSync, linkSync, mkdtempSync, rmdirSync, statSync, unlinkSync } from "node:fs"
import { dirname, join, resolve } from "node:path"

type Row = Record<string, unknown>

function requireThat(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message)
}

function fields(data: unknown, allowed: string, label: string): Row {
  requireThat(data && typeof data === "object" && !Array.isArray(data), `Expected object for ${label}`)
  for (const key of Object.keys(data)) {
    requireThat(allowed.split(" ").includes(key), `Unknown field ${label}.${key}`)
  }
  return data as Row
}

function count(n: unknown, label: string, min = 0): number {
  requireThat(typeof n === "number" && Number.isSafeInteger(n) && n >= min, `Invalid ${label}. Expected an integer of at least ${min}`)
  return n
}

function rows(value: unknown, label: string): unknown[] {
  requireThat(Array.isArray(value), `${label} must be an array`)
  return value
}

function run(cmd: string[]) {
  const result = Bun.spawnSync(cmd, { stdin: "ignore", stdout: "pipe", stderr: "pipe" })
  requireThat(result.success, result.stderr.toString().trim() || `${cmd[0]} failed`)
  return result.stdout.toString()
}

function probe(path: string) {
  return JSON.parse(run(["ffprobe", "-v", "error", "-protocol_whitelist", "file",
    "-show_entries", "stream=codec_type,duration,nb_frames,width,height,avg_frame_rate", "-of", "json", path])).streams
}

async function main() {
  const [recipe, output, flag, solo, ...extra] = Bun.argv.slice(2)
  requireThat(recipe && (!output || /\.mp4$/i.test(output)) && (flag === undefined || (flag === "--solo" && solo)) && !extra.length,
    "Usage: bun cut.ts recipe.json [output.mp4 [--solo track]]")
  const data = fields(await Bun.file(recipe).json(), "fps width height frames shots overlays audio", "recipe")
  const fps = count(data.fps, "fps", 1)
  const width = count(data.width, "width", 2)
  const height = count(data.height, "height", 2)
  const frames = count(data.frames, "frames", 1)
  requireThat(width % 2 === 0 && height % 2 === 0, "Both output dimensions must be even")
  const samples = (frame: number) => Math.round(frame * 48000 / fps)
  const args = ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-n"]
  const filters: string[] = []
  const timeline: Row[] = []
  let inputs = 0

  function input(row: Row, kind: "still" | "video" | "audio" | "art", end: number, label: string) {
    requireThat(typeof row.file === "string" && row.file.length, `Missing file for ${label}`)
    const path = resolve(dirname(recipe), row.file)
    if (output) {
      requireThat(statSync(path).isFile(), `Expected a file for ${label}`)
      const stream = probe(path).find((s: Row) => s.codec_type === (kind === "audio" ? "audio" : "video"))
      requireThat(stream, `No ${kind} in ${row.file}`)
      if (kind === "art") requireThat(stream.width === width && stream.height === height, `${row.file} must be ${width} by ${height}`)
      if (kind === "video" || kind === "audio") {
        const duration = Number(stream.duration)
        requireThat(Number.isFinite(duration) && duration * fps + (kind === "video" ? 0.5 : 0.001) >= end,
          `${label} needs ${end} source frames at ${fps} fps. Check duration in ${row.file}`)
      }
    }
    if (kind === "still" || kind === "art") args.push("-f", "image2", "-pattern_type", "none", "-framerate", String(fps))
    args.push("-protocol_whitelist", "file", "-i", path)
    return inputs++
  }

  let start = 0
  const shots = rows(data.shots, "shots")
  shots.forEach((value, i) => {
    const label = `shot ${i + 1}`
    const row = fields(value, "file frames from sync still", label)
    const length = count(row.frames, label + " frames", 1)
    requireThat(row.still === undefined || typeof row.still === "boolean", `Invalid still flag on ${label}`)
    let from = row.from === undefined ? 0 : count(row.from, label + " from")
    if (row.sync !== undefined) {
      requireThat(row.from === undefined && !row.still, `Use sync only on moving shots without from in ${label}`)
      const sync = fields(row.sync, "source at", label + " sync")
      const at = count(sync.at, label + " sync.at")
      requireThat(at >= start && at < start + length, `Sync target falls outside ${label}`)
      from = count(sync.source, label + " sync.source") - (at - start)
      requireThat(from >= 0, `${label} needs ${-from} more frames before the event`)
    }
    requireThat(!row.still || from === 0, `Cannot trim into a still in ${label}`)
    const index = input(row, row.still ? "still" : "video", from + length, label)
    const normalize = row.still ? "loop=loop=-1:size=1:start=0" : `setpts=PTS-STARTPTS,fps=${fps}`
    filters.push(`[${index}:v:0]${normalize},trim=start_frame=${from}:end_frame=${from + length},setpts=N/(${fps}*TB),` +
      `scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2:reset_sar=1,` +
      `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,format=yuv420p[v${i}]`)
    timeline.push({ label, file: row.file, start, end: start + length, from, sync: row.sync })
    start += length
  })
  requireThat(start === frames, `Shots total ${start} frames. Expected ${frames}`)
  filters.push(shots.map((_, i) => `[v${i}]`).join("") + `concat=n=${shots.length}:v=1:a=0,setpts=N/(${fps}*TB)[cut0]`)
  const overlays = rows(data.overlays === undefined ? [] : data.overlays, "overlays")
  overlays.forEach((value, i) => {
    const label = `overlay ${i + 1}`
    const row = fields(value, "file at frames", label)
    const at = count(row.at, label + " at")
    const end = at + count(row.frames, label + " frames", 1)
    requireThat(end <= frames, `${label} extends past the picture`)
    const index = input(row, "art", 1, label)
    filters.push(`[cut${i}][${index}:v:0]overlay=eof_action=repeat:enable='between(n,${at},${end - 1})'[cut${i + 1}]`)
    timeline.push({ label, file: row.file, start: at, end })
  })

  const mix: string[] = []
  rows(data.audio, "audio").forEach((value, i) => {
    const label = `sound ${i + 1}`
    const row = fields(value, "file track at frames from gainDb fadeIn fadeOut", label)
    requireThat(typeof row.track === "string" && row.track.trim(), `Missing track for ${label}`)
    const from = row.from === undefined ? 0 : count(row.from, label + " from")
    const at = count(row.at, label + " at")
    const length = count(row.frames, label + " frames", 1)
    const fadeIn = count(row.fadeIn === undefined ? 0 : row.fadeIn, label + " fadeIn")
    const fadeOut = count(row.fadeOut === undefined ? 0 : row.fadeOut, label + " fadeOut")
    requireThat(at + length <= frames && fadeIn + fadeOut <= length, `Check duration and fades on ${label}`)
    const gain = row.gainDb === undefined ? 0 : row.gainDb
    requireThat(typeof gain === "number" && Number.isFinite(gain), `Invalid gain on ${label}`)
    if (solo && solo !== row.track) return
    const index = input(row, "audio", from + length, label)
    const size = samples(at + length) - samples(at)
    const effects = [`[${index}:a:0]aresample=48000`, "aformat=sample_fmts=fltp:channel_layouts=stereo",
      `atrim=start_sample=${samples(from)}:end_sample=${samples(from) + size}`, "asetpts=N/SR/TB", `volume=${gain}dB`]
    if (fadeIn) effects.push(`afade=t=in:ss=0:ns=${samples(fadeIn)}`)
    if (fadeOut) effects.push(`afade=t=out:ss=${size - samples(fadeOut)}:ns=${samples(fadeOut)}`)
    filters.push(effects.join(",") + `,adelay=${samples(at)}S:all=1[a${i}]`)
    mix.push(`[a${i}]`)
    timeline.push({ label, file: row.file, track: row.track, start: at, end: at + length, from, gainDb: gain })
  })
  requireThat(!solo || mix.length, `No audio for track ${solo}`)
  if (!output) {
    console.log(JSON.stringify({ fps, frames, seconds: frames / fps, timeline }, null, 2))
    return
  }
  requireThat(!existsSync(output), `Choose a new file. ${output} exists`)
  if (mix.length) filters.push(mix.join("") + `amix=inputs=${mix.length}:normalize=0,apad=whole_len=${samples(frames)},atrim=end_sample=${samples(frames)}[mix]`)
  args.push("-filter_complex", filters.join(";"), "-map", `[cut${overlays.length}]`, "-r", String(fps),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-movflags", "+faststart")
  if (mix.length) args.push("-map", "[mix]", "-c:a", "aac", "-b:a", "192k")
  const folder = mkdtempSync(join(dirname(output), ".cut-"))
  const temp = join(folder, "render.mp4")
  try {
    run([...args, temp])
    const streams = probe(temp)
    const picture = streams.find((s: Row) => s.codec_type === "video")
    const audio = streams.find((s: Row) => s.codec_type === "audio")
    requireThat(Number(picture?.nb_frames) === frames && picture.width === width && picture.height === height &&
      Math.abs(Number(picture.duration) - frames / fps) < 0.5 / fps, "Export frame count, duration or size mismatch")
    requireThat(mix.length ? audio && Math.abs(Number(audio.duration) - frames / fps) < 0.03 : !audio, "Export audio mismatch")
    linkSync(temp, output)
    console.log(`${output} · ${frames} frames · ${fps} fps · ${mix.length} sound clips`)
  } finally {
    if (existsSync(temp)) unlinkSync(temp)
    rmdirSync(folder)
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
