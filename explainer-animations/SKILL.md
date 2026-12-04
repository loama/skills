---
name: explainer-animations
description: Makes procedural, frame-exact explainer animations in the browser in three looks, a 3D technical line drawing (the animejs.com exploded-view style), a realistic or low-poly product render, and a paper-cutout stop motion, then captures them to MP4 identically on any machine. Use when asked for an animated explanation of how something works, an exploded view, a product breakdown, a technical illustration that moves, or a "make it look like the animejs.com hero" piece, with or without a voiceover.
---

# Explainer animations

Three looks, one contract. Every scene is a web page whose frame at time `t` is a pure function of `t`, so the same file plays live in any browser and captures to video frame-exact, in parallel, the same on every machine.

| Look | Folder | What it is | Capture cost (8 s, 1080p, 60 fps, 6 workers) |
|---|---|---|---|
| **Line drawing** | `looks/line/` | Real 3D parts from primitives, drawn as feature edges and silhouettes with hidden lines removed, on warm paper. The animejs.com hero is built the same way (three.js plus an outline pass). | ~21 s |
| **Realistic** | `looks/realistic/` | The same kind of parts list rendered high-poly with PBR materials, a procedural studio environment, soft shadows and a scan-line reveal. | ~52 s |
| **Low poly** | `looks/lowpoly/` | Faceted flat shading with a triangle flip-in. | ~22 s |
| **Stop motion** | `looks/stopmotion/` | Canvas 2D paper cutouts at 12 poses per second, with seeded line boil, grain and handmade landings. | ~64 s at 24 fps (identical to 60 fps, since poses hold 2 frames at 24) |

Each look ships the same worked example: the Duo device as an exploded view that assembles, then three callouts and a blink. Open `looks/<look>/subject.js` to see a full subject.

## Setup

```bash
cd <skill dir> && bun install
```

Run captures outside the Bash sandbox: headless Chromium needs GPU and Mach access.

## Workflow

1. **Pick the look.** Mechanisms, optics and anything with internal parts: line drawing. Product and hero shots: realistic. Playful stories, abstract steps (sound, words, intent), and social posts: stop motion. Low poly when a stylized 3D look is wanted.
2. **Copy the look** into the work folder inside the skill dir (`cp -R looks/line work/lens`), since the capture server serves this folder and pages import `/node_modules/three`.
3. **Write the subject**, a declarative parts list:
   - **Line**: `parts: [{ id, at, explode, shapes: [...] }]` with primitives `box`, `roundedBox`, `roundedRing`, `cylinder` (`r2` for a cone or chamfer), `tube`, `knurl` (teeth, depth: gears and knurled rings), `lathe` (any turned profile: lenses, barrels, knobs), `sphere`, plus `grid` and `ring` repeaters. `callouts: [{ part, anchor: [x, y, z], label }]` are 3D points projected each frame, and label rows are assigned so leaders never cross. `camera` sets the exploded and assembled framing and a slow orbit.
   - **Realistic and low poly**: `parts: [{ id, z, extra, appear, assemble, build(h) }]`, where `build(h)` adds geometry with `h.add(geometry, material, position)` from `h.slab`, `h.box`, `h.cylZ`, `h.cylX` and `h.group`. Realistic adds `h.knob`, `h.inst` (instancing) and PBR materials `h.M.titanium`, `h.M.metal`, `h.M.anodized`, `h.M.glass`, `h.M.pcb`, `h.M.matte` and `h.M.glow`. Low poly uses flat materials from `h.mat`.
   - **Stop motion**: `parts: [{ id, ex, arrive: [start, dur], asm: [start, dur], ops }]` with ops `rr` (rounded rect), `ci` (circle), `ln` (polyline) and `fn` (custom canvas drawing that receives the pose index).
4. **Check stills while building**, which takes seconds: `bun capture.ts work/lens out/lens-stills --at 800,2500,5200,7600`. Read the PNGs.
5. **Capture**: `bun capture.ts work/lens out/lens --fps 60` (iterate at `--fps 24`). It writes `out/lens/lens.mp4` and `out/lens/contact.png`. Read the contact sheet and 3 full frames (`out/lens/frames/f00000.png`, numbered by frame) before calling it done.
6. **Voice (optional).** Generate narration per beat with ElevenLabs `text-to-speech/{voice}/with-timestamps`; it returns character timings, so you can put cue times in the subject's timing from the words. Mux with `--audio narration.mp3`. For longer, multi-beat explainers, host the look inside the `making-explainer-videos` Remotion template, which already handles beats, narration timing and captions.

## Rules that keep it looking premium

- **Deterministic or it is broken.** No `Date.now()`, `performance.now()` or unseeded `Math.random()` in a scene. Use the look's seeded `rng`/`hash`, keyed by part id and, in stop motion, by pose index.
- **Never return an anime.js timeline from `seek`.** Timelines are thenables that never settle while paused, so the capture would hang. Return nothing or a real Promise.
- **One lead at a time.** Stagger parts back to front, overlap their tails, decelerate into place, no bounce. Camera moves stay to a few degrees of orbit over the whole piece.
- **Labels are readable**: at least 26 px at 1080p, short (4 words or fewer), and in a pill tag with a numbered dot as in `looks/realistic`. Leader lines must never cross parts or each other.
- **Keep the subject big in frame** during callouts, and frame the exploded state so nothing in flight is cropped.
- **Ship only watched renders.** Read the contact sheet and full frames, fix, and recapture.

## Going further: AI restyle and live-action looks

For looks that procedural rendering cannot reach (photoreal footage, claymation, a creature in a real room), use these renders as motion and structure control for a video-to-video model. Restyle frame 0 with an image model first (cheap), then run one video pass. Models, prices and the recommended order are in `references/ai-restyle.md`. Other rendering stacks considered are in `references/options.md`.

For a live-action film with people and an exact product (script, voices, keyframes, a free animatic, then one paid render), follow `references/ai-film.md`: its gates, the techniques that hold up, and direction notes from real reviews.

## Files

- `capture.ts`: frame-exact parallel capture, stills mode, mp4 and contact sheet.
- `looks/*/engine.js`: the reusable engine for each look. Change it only to add a primitive or effect, never for one subject.
- `looks/*/subject.js`: the example subject, the file you replace.
- Geist (`looks/*/Geist-SemiBold.woff2`) is under the SIL Open Font License.
