---
name: imprint-labels
description: Put a label, logo or small print on a product in AI-generated video so the text stays sharp and identical in every frame. Generate the product blank (Nano Banana 3 still, Muse Video 2 motion, e.g. on Higgsfield), track the face, then print the same artwork onto it with a GLSL shader. Use for product shots, packaging, ads and mockups where a video model would garble or drift the lettering.
---

# Imprint labels on AI product video

Method and shader by gokayfem ([post](https://x.com/gokayfem/status/2134361626182602796), [imprint-glsl](https://github.com/gokayfem/imprint-glsl)). His repo has no license file, so it is not copied here: `scripts/setup.sh` clones it at the tested commit. `scripts/quadtrack.py` (a generic flat-face tracker) and `scripts/foliage_mask.py` were written for this skill. Test log and proof: [TESTING.md](TESTING.md).

Video models redraw small text every frame, so it melts, drifts and misspells. Do not ask the model for the label. Generate the product **blank**, then project one fixed artwork onto the tracked surface; lighting, gloss and texture come from the moving plate.

## 1. Generate blank footage

- Still: Nano Banana 3, 4:3, 1K. Describe the product, light and set, put the face you will print large, flat, evenly lit and with all four corners visible, and end with: "An unbranded blank packaging prototype with absolutely nothing printed or embossed on the product. No letters, no label, no text, no logo, no watermark or graphics anywhere. One product only. No hands." More prompts that worked: `recipes/inputs.json` in the repo.
- Motion: Muse Video 2 image to video from that still, 5 s, 720p. Ask for a slow, smooth camera move or product turn, keep the face in frame, and repeat that the product stays blank. Avoid fast motion, the face turning edge-on, hands or objects crossing the face.
- On Higgsfield (Eduardo's account, Chrome on the Mac Studio, through a Computer Use worker): Nano Banana 3 cost 0.5 credits and Muse Video 2 was free on 2026-12-20. Read the cost on the Generate button and the balance before each run, log each spend, and stop at any payment, upgrade dialog or sign-in. The header's permanent "Upgrade" and "Offers" buttons are not prompts; never click them.
- Reject a take whose product shows any text or logo, or whose face leaves the frame.

## 2. Set up (once per machine)

```sh
IMPRINT=$(sh ~/github/skills/imprint-labels/scripts/setup.sh)   # ~/.cache/imprint-glsl, Python 3.12 venv
PY=$IMPRINT/.venv/bin/python
```

Needs `ffmpeg` with libx264 and an OpenGL 3.3 context (any Apple silicon Mac works). Check it with the repo's own examples: `cd $IMPRINT && $PY src/render.py --shots 3 && $PY src/check.py`.

## 3. Flat faces (boxes, cartons, drives, cards, bottles with a flat front)

1. Look at frame 0 (`ffmpeg -i clip.mp4 -frames:v 1 f0.png`), zoom in and read the front face corners in source pixels, ordered top left, top right, bottom right, bottom left. Use the face's real edges, not a lid flap or the shadow.
2. Track:
   ```sh
   $PY -I ~/github/skills/imprint-labels/scripts/quadtrack.py --video clip.mp4 \
     --quad '[[301,144],[587,153],[585,627],[305,596]]' --snap lrb \
     --out track.json --debug track-debug.mp4
   ```
   `--snap` moves the chosen edges (t, r, b, l) onto the image edge they sit on in frame 0; use it for low-texture faces and for AI video, which is never perfectly rigid. Watch `track-debug.mp4`: the quad must hug the face in every frame. A frame-to-frame inlier count under about 100 means the track is guessing.
3. Artwork: an 8-bit RGBA PNG with the face's aspect ratio, at least 1200 px on the long side. Transparent areas keep the plate.
4. If something passes in front of the face, make a mask video, white where printing is allowed (`foliage_mask.py clip.mp4 mask.mp4 preview.jpg` handles green leaves; retune its thresholds or use a segmentation model for other occluders). In the test the sprig only grazed the face's corner, so masking is lightly proven; check overlaps frame by frame.
5. Print:
   ```sh
   $PY $IMPRINT/src/pin.py --video clip.mp4 --track track.json --art label.png \
     [--mask mask.mp4] --scale 2 --out labeled.mp4
   ```
   Run `pin.py` without `-I` (it imports its sibling modules). Use a new output name each time.

## 4. Curved products (cans, tubes, bottles)

The repo's can and tube shots use shot-specific fits (`src/track.py`, `src/surface_fit.py`, normal and depth maps from Nano Banana 3 dense perception, SAM 3.1 masks). A new curved product needs its own calibration along those lines; budget real time for it and check each fit with `render.py --debug 6` (tracking grid).

## 5. Check before showing anyone

- Extract frames across the whole clip and a magnified crop of the smallest text. It must read the same in every frame, stay attached to the face, keep the right perspective and sit behind anything in front of it.
- Rectify the face back to the artwork with the track and compare (normalized cross-correlation of the small-text region per frame); a sudden drop marks a bad frame.
- Limits: the print does not change if the video model deforms the product; very glossy faces whose reflections should cross the print look flatter than real; occluders need a mask; the face must stay mostly visible.
