# Explainer animation: options

Goal: an agent writes a short animated explanation (optionally voiced with ElevenLabs) that looks like the animejs.com hero (technical exploded line art), plus other looks (low-poly, stop motion). Deterministic, fast to render, any device.

## The one contract every option is judged by

A scene is a pure function of time: `seek(ms)` draws the exact frame. That single property gives:
- frame-exact video capture at any fps, in parallel workers, identical on every machine;
- a live web version that plays on any device (the same page, driven by `requestAnimationFrame`);
- scrubbing, slow motion and stills for QA;
- sync to narration by putting word timestamps on the same clock.

`capture.ts` captures any page that exposes `window.scene = { duration, ready, seek(ms) }`.

## Rendering stacks considered

| Stack | Strength | Weakness | Verdict |
|---|---|---|---|
| **anime.js v4 + SVG** | `svg.createDrawable` (stroke draw-on), `morphTo`, motion paths, `stagger`, timelines that seek exactly. Tiny, any browser. The reference site uses it. | Every part is hand-authored 2D paths; 3D views and occlusion are drawn by hand. | Lane A |
| **three.js, real 3D, edge lines + hidden-line removal** | Parts built from primitives; feature edges + silhouettes give the technical-drawing look; occlusion, camera moves and new angles are free. | Curved-surface silhouettes need care; WebGL line width is 1 px unless fat lines (Line2). | Lane B |
| **three.js flat-shaded low poly** | Same parts list as B, different material. Polygon look for free. | Can look dated if lighting and palette are not curated. | Lane C |
| **Canvas/SVG stop motion** | Quantized time (12 poses/s), seeded boil, paper cutouts, grain. Charming, hides imperfection. | Needs restraint to look intentional. | Lane D |
| Remotion | Frame-exact React video, audio, captions; already used by the `making-explainer-videos` skill. Can host SVG and three (`@remotion/three`). | Heavier toolchain; renders only through its own pipeline. | Host for long explainers; style engines plug in |
| Motion Canvas | Generator-based, code-first explainer animation with a timeline editor and audio. | Its own scene graph; less flexible for 3D and SVG reuse. | Not chosen: overlaps Remotion |
| Manim | The 3Blue1Brown look for math. | Python, slow renders, narrow look. | Only for math |
| Blender (Freestyle line art, Grease Pencil) | Best possible line rendering and real stop-motion tooling. | Here it is an Intel build under Rosetta: slow. Not "any device". | Optional offline hero shots |
| Lottie / Rive | Small runtime files, designer tools. | Authored in a GUI, not by an agent. | No |

## Voice

ElevenLabs `text-to-speech/{voice}/with-timestamps` returns per-character timings, so a scene can cue visuals to spoken words (`cue("knobs")`) instead of hand-typed seconds. macOS `say` stays the free draft voice.
