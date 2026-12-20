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
