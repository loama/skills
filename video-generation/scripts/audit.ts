import { resolve } from "node:path"

const paths = Bun.argv.slice(2)
if (!paths.length) throw Error("Usage: bun scripts/audit.ts video.mp4 [more.mp4]")

function run(args: string[]) {
  const res = Bun.spawnSync(args, { stdin: "ignore", stdout: "pipe", stderr: "pipe" })
  if (!res.success) throw Error(res.stderr.toString().slice(-800) || args[0] + " failed")
  return { out: res.stdout.toString(), log: res.stderr.toString() }
}

for (const path of paths) {
  try {
    const file = resolve(path)
    const info = JSON.parse(run(["ffprobe","-v","error","-show_streams","-of","json",file]).out)
    const [video, audio] = ["video","audio"].map(kind => info.streams.find((s: {codec_type:string}) => s.codec_type === kind))
    if (!video) throw Error("Missing video")
    const [n,d] = video.avg_frame_rate.split("/").map(Number)
    const report = run(["ffmpeg","-v","info","-nostats","-xerror","-nostdin","-i",file,"-map","0:v:0",
      ...(audio ? ["-map","0:a:0","-af","ebur128=peak=true:framelog=verbose"] : []),"-f","null","-"]).log
    const summary = report.split("Summary:").at(-1) || ""
    const integrated = summary.match(/I:\s*([-\d.]+) LUFS/)?.[1]
    const peak = summary.match(/Peak:\s*([-\d.]+|-inf) dBFS/)?.[1]
    const delta = Math.abs(Number(video.duration) - Number(audio?.duration))
    const review: string[] = []
    if (!audio) review.push("Silent file. Confirm intent.")
    if (audio && (!peak || !integrated)) review.push("Audio measurement unavailable")
    if (peak === "-inf" || Number(integrated) <= -70) review.push("Check for silence")
    if (Number(peak) >= 0) review.push("Check true peak after encoding")
    if (audio && (!Number.isFinite(delta) || delta > d/n)) review.push("Check stream lengths")
    const record = {path, width:video.width, height:video.height, fps:video.avg_frame_rate, frames:video.nb_frames,
      seconds:video.duration, audio:audio?.codec_name ?? null, integratedLUFS:integrated, truePeakDBTP:peak, review}
    console.log(JSON.stringify(record))
    if (Number(peak) >= 0) process.exitCode = 1
  } catch (error) {
    console.error(path, error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
