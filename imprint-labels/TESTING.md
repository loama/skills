# Testing log: imprint labels (gokayfem post, 2026-12-19)

## Source

- Post: https://x.com/gokayfem/status/2134361626182602796 (gokayfem, 2026-12-19)
- Repo: https://github.com/gokayfem/imprint-glsl at `4d7ddd14f5de55e08efa7b182e1498d461faee08`. No license file, so this skill does not copy its code; it clones the repo at that commit.

## What it claims

AI video models cannot keep small text on a product stable from frame to frame. Instead of asking the model to draw the label, generate the product blank and print the label afterwards:

1. Nano Banana 3 makes a blank (unprinted) product still, plus normal and depth maps.
2. Muse Video 2 animates the still.
3. SAM 3.1 gives a per-frame product mask.
4. Tracking (edges, optical flow, rotation) gives the surface position in every frame.
5. A GLSL fragment shader projects the same label artwork onto the surface in every frame, with curvature, lighting, gloss and texture taken from the moving plate.

The repo's own generations ran on fal.ai (`google/nano-banana-3`, `meta/muse-video-2/image-to-video`, `fal-ai/sam-3-1/video-rle`). The repo ships the five blank plates, masks, maps and tracks, so the shader stage runs locally with no keys.

## Plan

1. Reproduce the five examples locally (free).
2. Build a generic tracker for a flat face, since the repo's trackers are calibrated per shot.
3. New footage from Higgsfield (at most 100 credits): one blank product still and one short image-to-video, then label it with the pipeline.
4. Independent check of the result, then the skill.

## Log

- 2026-12-20 Higgsfield sign-in found in Chrome on the Mac Studio (main relayed Eduardo). Earlier: no signed-in browser on any Mac and no API key; asked main for a sign-in (Higgsfield's API also bills a separate dollar balance, not plan credits).
- 2026-12-20 Local reproduction on the Mac Studio (M1 Max): unit tests pass (6), all five films render in 14 s, `check.py` small-line correlation (min / median): Riva 0.77 / 0.83, Veil 0.89 / 0.96, Relay 0.98 / 0.98, Nival 0.84 / 0.93, Oru 0.96 / 0.97. By eye the lettering stays sharp and attached to the can, tube and carton through each shot.

## Higgsfield credit log

Opening balance 2,718 credits (Eduardo's account, driven in Chrome on the Mac Studio by a Codex Computer Use worker).

| When (UTC) | Credits | What | Result |
|---|---|---|---|
| 2026-12-20 09:47 | 1 (0.5 shown, balance 2718 to 2717) | Nano Banana 3, 4:3, 1K, 1 image, blank cream tea box prompt | `still.png`, blank box, no text |
| 2026-12-20 09:51 | 0 (free) | Muse Video 2, image to video from that still, 5 s, 4:3, 720p | `video.mp4`, 960x720, 24 fps, 120 frames, smooth orbit, box stays blank |

- 2026-12-20 Generic flat-face tracker (`quadtrack.py`, LK flow plus homography re-anchored to frame 0): on the repo's shot 3 it matches the repo's hand-made track to 0.27 px mean, 0.70 px max; on shot 5 within 1.2 px mean of the repo's track. Labels by eye stay locked.
- 2026-12-20 Fresh Higgsfield footage (blank tea box, Muse Video 2 orbit): `quadtrack.py --snap lrb`, `foliage_mask.py`, then the repo's `pin.py --scale 2` with a label carrying a brand, three ingredient lines, a barcode and `LOT 12-20 / 0417`. By eye the small text reads the same in all 120 frames and stays on the face through the orbit ([frames](proof/hf-compare.jpg), [small text crops](proof/hf-crops.jpg), [occlusion](proof/hf-occlusion.jpg)). Re-run from a clean command line: same result, track within 0.7 px mean of the first run.

## Verdict: works

Checked by an independent verifier (a separate agent that did not build any of it), 2026-12-20:

- The source clip is blank in every sampled frame; the labeled clip is the same footage (46.5 dB or better outside the label).
- Face rectified back to the artwork, small-text region, correlation against the artwork blurred to each frame's size: min 0.825, median 0.844; the blank source scores about 0; shifting the track 3 px drops it to 0.32. Each frame against frame 0: min 0.941.
- The track sits on the box's own edges: left edge 0.30 px median (1.64 worst), right edge 0.57 px median (3.94 worst, frames 100 to 110 where the faces have little contrast).
- Spend: 1 credit of the 100 allowed.
- Limits it named: a flat rigid face and slow motion are the easy case; curved or deforming products, edge-on faces, fast motion and hands across the label need more work; the sprig barely overlapped the face, so occlusion is lightly tested; small text stays sharp partly because the output is rendered at 2x.

## Install status (2026-12-20)

- Mac Studio: linked in `~/.claude/skills`, `~/.codex/skills`, `~/.agents/skills` (and `~/.claude-work/skills`); Claude and Codex list it.
- M5 Mac Studio: fresh clone, three links; Claude lists it. ffmpeg is not installed there yet.
- MacBook: its `~/github/skills` has unpushed local work, so the links point at a separate checkout of main, `~/github/skills-published`. Codex lists it; Claude's login there had expired, so the Claude listing was not checked.
