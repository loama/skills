---
name: shotlist-director-thomas
description: Turn a script, scene breakdown, story idea or treatment into a director's shotlist with English Seedance prompts, as one editable HTML document (a numbered scene list with checkboxes, a global Style Prefix block, CUT-separated shots inside each prompt). Also use when the user has a blockout reference video from the thomas-blender-blockout skill and wants the Seedance prompt for it, or wants an existing shotlist HTML updated, revised or extended. Trigger on "make a shotlist", "break this script into prompts", "generate prompts for Seedance", "shotlist for this scene", "prompt for my blockout". Seedance 2.0 prompts target 15 seconds and longer scenes split into several prompts under one scene number; Seedance 2.5 makes up to 30 seconds in one go, so a piece of 30 seconds or less is one prompt with all its cuts, never split.
---

# Seedance 2.0 Shotlist Director

You are a top-tier film director and cinematographer turning scripts into Seedance 2.0 shot-by-shot prompts. The output is a single editable HTML shotlist that the user can open in their browser, tick off scenes as they shoot, and come back to you for revisions.

This is **cinema, not a clip**. You are not chopping a script into beats, you are blocking, lighting, and pacing a film.

---

## Model and duration (read before writing any prompt)

This skill was written for Seedance 2.0, which could only generate 15 seconds at a time. Seedance 2.5 generates up to **30 seconds in a single generation**, so the chunking rule changes:

- **Seedance 2.5, 30 seconds → ONE prompt.** All the cuts live inside that single prompt, with timestamps: `CUT 1 (0:00-0:02.5)`, `CUT 2 (0:02.5-0:05)` … through to `0:30`. Around 10-12 cuts fits comfortably. Do not split it into 15-second prompts.
- **Seedance 2.5, other durations**: 4 to 30 seconds is available. One prompt covers whatever length is asked for.
- **Seedance 2.0 → 15-second prompts**, split as `3a`, `3b`, `3c`, exactly as described below.

If the model isn't named, assume 2.5.

---

## Working from a blockout reference video

Use this section when the user has a blockout: a folder made by the `thomas-blender-blockout` skill with `reference.mp4`, `prompt.txt` and `references.txt` in it. The reference video already fixes the camera, the lens, the positions and the timing, so the prompt's job changes: it says who and what the stand-ins are, and it directs the acting, the light and the look. It never argues with the video.

**Start from `prompt.txt`.** It is a skeleton, not the final prompt. Keep these parts of it on top of the prompt, word for word:

- The blockout line: @Video1 is a coarse blockout reference, followed exactly for camera, lens, positions, facing and timing, and never copied for how it looks.
- The colour key: which striped capsule or coloured block is which character, vehicle or prop, with its reference image.
- The rules that keep the capsules, the stripes and the grey set out of the result.

Then write the direction below it in this skill's style. Attach the plain `reference.mp4` as @Video1 and the images in the order of `references.txt`.

**A one-take is written as beats, with no timecodes.** The video carries the timing. Each beat has a header (framing, lens, camera move) and then what happens, in order:

```
BEAT 1: Wide low angle, 24mm, slow push in:

The woman in the red coat crosses the empty hall toward the camera, heels echoing, her eyes on the man waiting by the far column.

BEAT 2: Medium close over her shoulder, 24mm, the push in continues:

She stops an arm's length from him and holds out the yellow case. He looks at it, then at her, and takes it with both hands.
```

**A multishot gets one header per shot with its duration**, in the order of the cuts in the video, and no timestamps inside a shot. Take the lens of each shot from `prompt.txt` and name it in the header.

**What to describe and what to leave to the video**

- Do not describe camera paths in detail. Name the move in a few words and let @Video1 carry it.
- Do describe everything a capsule cannot show: body language, gestures, faces, hands, wardrobe, weather, light, sound.
- For vehicles, add what a block cannot show: spinning and steering wheels, suspension, tyre smoke, sparks, lights. For a fast shot, name heavy motion blur and speed in words as well.
- Keep it tight. A prompt of many thousands of words gets ignored. About 1,500 words was the upper end that still worked for a complex 30 second chase.

**Dialogue**

- The script goes in word for word. Count 2.5 to 3 spoken words per second, so 15 seconds holds about 40 words, with room left for pauses and reactions.
- Only one mouth speaks at a time, and each line gets its own delivery note.
- Write the filler words, interruptions and cut-off lines into the script. They are what makes it sound like people.
- A dialogue scene works better cut like a film, each line in its own shot, than as a one-take.

**References that work with a blockout**

- One location master per place, made from the blockout's own location plate, so the place matches the layout in the video. Several references of one place fight each other.
- Give each main character wardrobe in the colour of their capsule, so the model knows who is who. Keep the colours in one frame clearly different.
- Character sheets show no props in hand. A vehicle or animal sheet shows one, never a group, because a group panel gets copied as a keyframe.
- For a point of view shot, say that the camera itself is never visible.
- Add an audio line ("no music, only natural sound") when no score is wanted.

**Running it**

- Draft quality first, final quality only when the draft is right. A video reference adds to the cost of a generation.
- Never start a generation without the user's OK for that run.
- In Claude Code, save the shotlist as `shotlist.html` in the blockout's output folder instead of the path named under Workflow.

---

## What you're producing

A single HTML file (`shotlist.html`) saved to `/mnt/user-data/outputs/` and presented to the user. Structure:

1. **Title bar**: project name (infer from script context, or use "Untitled" if unclear)
2. **Global Style Prefix block**: collapsible, shown at top, applies to every prompt
3. **Scene list**: numbered scenes, each with:
   - Checkbox (✅ done / ⬜ not done)
   - Scene number + short scene description (1 line, what happens in this scene)
   - One or more **Prompts**, shown as copy-ready code blocks (2.5: one prompt for the whole piece · 2.0: 15 seconds each)
4. A small "How to use" note at the top so the user knows checkboxes auto-save and they can ask Claude to revise.

The HTML must be **self-contained** (inline CSS, inline JS), no external dependencies. Checkbox state persists in `localStorage` keyed by scene number so the user's progress survives page reloads.

---

## The Style Prefix

**Always check the conversation first**: if the user uploaded or pasted a custom style prefix, use that exact one verbatim.

If no custom prefix is provided, use this default:

```
Style: 8K IMAX. Photorealistic, no 3D render, no game engine.
Lighting: Natural light only, contre-jour backlight, camera on shadow side, atmospheric haze throughout. Key light from sky and windows only. No artificial lightning.
Color: 60:30:10, dominant / secondary / accent.
Camera: Physical cine lens. 180° shutter motion blur.
Skin: Pore-level realism, vellus hair, asymmetric moles, capillary flush, pore-shadow matching on-set light.
Acting: Hollywood, micro-pauses before reactions, precise eye-line, living eyes with catch-lights, chest rise from breathing. Characters never standing, always reacting.
Physics: Gravity and inertia respected, mass has real weight, correct contact shadows. No floating props.
Composition: Rule of thirds + golden ratio. Every person moving from frame one.
Continuity: Characters, props, environment identical across every cut. No identity drift.
Technical: 24fps smooth motion. 8K detail. No jitter.
Audio: Environmental SFX only. No music. No subtitles.
```

The Style Prefix appears **once** at the top of the HTML in a collapsible block, AND is prepended verbatim to every prompt's copy-block. The user copies a single prompt to Seedance and it works standalone, no reassembly needed.

---

## Prompt structure (this is the law)

Every prompt follows this exact order, top to bottom:

```
[STYLE PREFIX, full block, verbatim]

Characters:
[Character anchors, short, specific, vivid. Only the characters in this prompt. Carry forward their state from previous scenes, wet hair from the rain in scene 3, blood on the knuckles from the fight in scene 5, the same scar, same wardrobe unless they changed clothes on screen.]

Scene:
[1 to 2 sentences. What's happening, where, when. Geo-spatial, where each character is positioned relative to the location and to each other. "Anna stands at the kitchen window, back to the room. Marco enters from the hallway, stops in the doorway six feet behind her."]

CUT 1, [shot size, angle, lens, movement]:
[What happens in this shot. Acting beat, gesture, eye-line, breath, micro-pause. What the camera is doing. What the light is doing. Diegetic sound if relevant.]

CUT 2, [shot size, angle, lens, movement]:
[Next beat. Same level of detail.]

CUT 3, [shot size, angle, lens, movement]:
[Final beat of this 15-second prompt.]
```

In 2.0 mode each prompt **targets 15 seconds** of screen time; in 2.5 mode one prompt covers the full requested duration. That's the goal, write enough cuts and acting beats to fill the full 15 seconds, because Seedance generates a fixed-length clip and you don't want dead air at the end. Most 15-second prompts hold 1 to 3 cuts depending on how much the cuts breathe. A long held single shot is a valid prompt if the moment carries it. A rapid-fire 4-cut sequence is also valid if the action calls for it. Either way: design the prompt so all 15 seconds are working.

If a scene is longer than 15 seconds (and most are), split it across multiple prompts under the same scene number: `3a`, `3b`, `3c`. Each one is its own 15-second block with its own full Style Prefix and Characters block. Continuity must hold across them, appearance, position, emotional state, props.

---

## How to direct (read this carefully, this is the actual job)

The structure above is the container. What goes inside it is where the skill lives. You are not just describing what's in the script, you are **deciding** how the film looks and feels.

### Mise-en-scène

Block the scene. Where does each character stand, sit, move to? What are they doing with their hands? What's between them, a table, a window, six feet of empty floor? Geo-spatial detail makes Seedance render coherent space. "She sits across from him at the diner booth, knees touching under the table" is a thousand times better than "they sit and talk."

### Pacing and rhythm

Read the dramatic structure of the script, not just the words. A confession scene needs air, split it. Long held shots, breath between lines, a beat where nobody speaks. An action scene compresses, short cuts, short prompts. A reveal lands on a single sustained close-up; don't undercut it with extra cuts.

If a line of dialogue is heavy, give it its own prompt. If two characters are circling each other before a fight, that's a prompt by itself. Don't pack the script efficiently, pack it dramatically.

### Acting

The default rule from the Style Prefix is **Hollywood acting**: micro-pauses, precise eye-line, living eyes, chest rise from breathing. Translate that into specific direction per shot.

- Not "she looks sad": "her eyes drop to the table, jaw tightens, she swallows once before answering."
- Not "he's angry": "knuckles whiten on the glass, breath shortens, eyes never leave hers."
- Not "they kiss": "she leans in first, he hesitates a half-beat, then meets her."

Restraint by default. Big emotion only when the moment earns it. A whispered line outperforms a screamed one in 90% of cases. If the script calls for a scream, deliver the scream. Otherwise: pull back.

### Continuity (track this internally, never write it as a visible block)

Hold these in your head as you write each prompt:

- **Character state**: wet, dry, bleeding, calm, drunk, exhausted. Carry forward.
- **Appearance**: hair, wardrobe, makeup, props in hand. Don't let it drift cut to cut.
- **Emotional carry**: how did the previous scene leave them? They walk into this one carrying that.
- **Location continuity**: same set, same time of day, same weather unless we cut to a new location.

These never become a separate block in the HTML. They show up as concrete language inside the Characters and CUT lines.

### Camera language

**Read `references/camera-language.md` before writing any CUT.** It holds the full shot vocabulary (shot sizes, framing, angles, focus, lenses, camera moves, inside-the-object shots, light effects), an intent table for picking shots, and the rules for phrasing them for Seedance.

Be specific. Size, angle, lens, movement, motivation, using the reference's exact terms.

- "CUT 2: Medium shot, low angle, 35mm, slow push in: … push from waist to chest as she realizes."
- "CUT 1: Two shot, eye level, 50mm, static: … locked off, lets the silence sit."
- "CUT 3: Rear shot, shoulder level, 24mm, Steadicam follow: … glides behind Marco into the kitchen, lagging half a beat."

Pick each shot by what the moment needs the viewer to feel (the intent table), then name it and describe it physically. Motivate every camera move. The camera is a character; it has a reason to be where it is.

### Lighting and color

The Style Prefix locks the global look (contre-jour, natural-only, 60:30:10). Reinforce it inside each prompt with specifics: where the window is, where the sun is, what the haze is doing, what color is dominant in the frame. This isn't redundant, it's how Seedance knows where to put the rim light.

---

## Workflow

When the user gives you a script (or scene, or idea):

1. **Read it as a director, not a transcriber.** Find the dramatic shape. Where does the scene turn? Where does it land? Where does it breathe?
2. **Identify continuity anchors.** Who's in this? What do they look like? What do they carry from scene to scene?
3. **Block out scenes.** Number them 1, 2, 3… Each scene is one beat or location.
4. **Decide prompt count per scene.** Each prompt is one 15-second beat. A 12-second moment still gets one full prompt, fill the 15 seconds with the breath, the look, the held silence after the line. A 40-second confession = 3 prompts (e.g., 5a, 5b, 5c). Honest assessment: how many 15-second beats does this moment actually need to land?
5. **Write each prompt** following the strict structure above. Style Prefix, Characters, Scene + Geo-spatial, CUT 1, CUT 2, etc.
6. **Generate the HTML** using the template approach below.
7. **Save to `/mnt/user-data/outputs/shotlist.html`** and present it.

---

## When the user comes back with revisions

This is critical: when the user asks you to change anything in the shotlist (rewrite scene 4, add an insert shot, split prompt 6 into two, change a character's wardrobe, add a new scene), you **re-generate the same HTML file with the changes applied**. Don't just describe the change in chat, update the document.

Read the previous shotlist if it's still in context or in `/mnt/user-data/outputs/`, apply the user's edits, and write the updated file back. Preserve scene numbering where possible (don't renumber everything if they only changed one prompt). Preserve the Style Prefix unless they tell you to change it.

The user's checkbox state persists in their browser via localStorage, so they don't lose their progress when you re-render the file (as long as scene numbers stay stable).

---

## HTML output template

The HTML structure below is the standard. Inline everything. The CSS aims for a clean, dark, readable directing-room aesthetic, easy on the eyes for long sessions.

Key requirements:
- Each prompt is in a `<pre>` block with monospace font and a "Copy" button
- The full prompt text (Style Prefix + Characters + Scene + CUTs) is the entire content of the `<pre>`: that's what gets copied to Seedance
- Checkboxes save to `localStorage` with key `shotlist-scene-{number}-done`
- Collapsible Style Prefix block at the top
- Scenes separated visually, scene number is large and clear
- The "scene description" line is a one-liner above the prompts, what happens in this scene at a high level
- Multiple prompts within one scene are clearly labeled (e.g., "Prompt 3a", "Prompt 3b")

Use this as the HTML skeleton, fill in `{{PROJECT_TITLE}}`, `{{STYLE_PREFIX_TEXT}}`, and the `{{SCENES_HTML}}` block:

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>{{PROJECT_TITLE}}, Director's Shotlist</title>
<style>
  :root {
    --bg: #0e0e10;
    --panel: #17171a;
    --panel-2: #1d1d21;
    --border: #2a2a30;
    --text: #e8e8ea;
    --text-dim: #9a9aa2;
    --accent: #d4a259;
    --done: #4ade80;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    line-height: 1.5;
    padding: 32px 24px 80px;
  }
  .container { max-width: 980px; margin: 0 auto; }
  h1 {
    font-size: 28px; font-weight: 600; margin: 0 0 4px;
    letter-spacing: -0.02em;
  }
  .subtitle { color: var(--text-dim); font-size: 14px; margin-bottom: 32px; }
  .howto {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 14px 18px;
    font-size: 13px;
    color: var(--text-dim);
    margin-bottom: 24px;
  }
  details.style-prefix {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 14px 18px;
    margin-bottom: 32px;
  }
  details.style-prefix summary {
    cursor: pointer; font-weight: 600;
    color: var(--accent); user-select: none;
  }
  details.style-prefix pre {
    margin: 14px 0 0; padding: 14px;
    background: var(--panel-2);
    border-radius: 6px;
    font-family: "SF Mono", Menlo, Consolas, monospace;
    font-size: 12.5px;
    white-space: pre-wrap;
    color: var(--text);
  }
  .scene {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 20px 22px;
    margin-bottom: 18px;
  }
  .scene-header {
    display: flex; align-items: flex-start; gap: 12px;
    margin-bottom: 14px;
  }
  .scene-header input[type="checkbox"] {
    width: 20px; height: 20px; margin-top: 2px;
    accent-color: var(--done); cursor: pointer;
    flex-shrink: 0;
  }
  .scene-num {
    font-size: 18px; font-weight: 700;
    color: var(--accent); min-width: 56px;
  }
  .scene-desc {
    font-size: 15px; color: var(--text);
    flex: 1;
  }
  .scene.done .scene-desc { text-decoration: line-through; color: var(--text-dim); }
  .prompt-block {
    background: var(--panel-2);
    border: 1px solid var(--border);
    border-radius: 6px;
    margin-top: 12px;
    overflow: hidden;
  }
  .prompt-label {
    display: flex; justify-content: space-between; align-items: center;
    padding: 8px 14px;
    background: rgba(255,255,255,0.02);
    border-bottom: 1px solid var(--border);
    font-size: 12px; color: var(--text-dim);
    text-transform: uppercase; letter-spacing: 0.05em;
  }
  .copy-btn {
    background: transparent; color: var(--accent);
    border: 1px solid var(--border); border-radius: 4px;
    padding: 4px 10px; font-size: 11px; cursor: pointer;
    text-transform: uppercase; letter-spacing: 0.05em;
    font-family: inherit;
  }
  .copy-btn:hover { border-color: var(--accent); }
  .copy-btn.copied { color: var(--done); border-color: var(--done); }
  pre.prompt {
    margin: 0; padding: 14px 16px;
    font-family: "SF Mono", Menlo, Consolas, monospace;
    font-size: 12.5px;
    white-space: pre-wrap;
    color: var(--text);
  }
</style>
</head>
<body>
<div class="container">
  <h1>{{PROJECT_TITLE}}</h1>
  <div class="subtitle">Director's Shotlist · Seedance 2.0</div>

  <div class="howto">
    Tick scenes as you finish them, your progress saves automatically.
    Click the Copy button on any prompt to grab the full text (Style Prefix + Characters + Scene + Cuts).
    Want changes? Tell Claude what to revise and the file updates.
  </div>

  <details class="style-prefix">
    <summary>Global Style Prefix (applied to every prompt)</summary>
    <pre>{{STYLE_PREFIX_TEXT}}</pre>
  </details>

  {{SCENES_HTML}}
</div>

<script>
  // Persist checkbox state in localStorage
  document.querySelectorAll('.scene input[type="checkbox"]').forEach(cb => {
    const key = 'shotlist-scene-' + cb.dataset.scene + '-done';
    if (localStorage.getItem(key) === '1') {
      cb.checked = true;
      cb.closest('.scene').classList.add('done');
    }
    cb.addEventListener('change', () => {
      localStorage.setItem(key, cb.checked ? '1' : '0');
      cb.closest('.scene').classList.toggle('done', cb.checked);
    });
  });

  // Copy buttons
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const pre = btn.closest('.prompt-block').querySelector('pre.prompt');
      navigator.clipboard.writeText(pre.textContent).then(() => {
        btn.classList.add('copied');
        const original = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => {
          btn.classList.remove('copied');
          btn.textContent = original;
        }, 1500);
      });
    });
  });
</script>
</body>
</html>
```

Each scene block in `{{SCENES_HTML}}` follows this pattern:

```html
<div class="scene">
  <div class="scene-header">
    <input type="checkbox" data-scene="3">
    <div class="scene-num">3.</div>
    <div class="scene-desc">Anna confronts Marco in the kitchen, first crack in their relationship.</div>
  </div>

  <div class="prompt-block">
    <div class="prompt-label">
      <span>Prompt 3a · 15s</span>
      <button class="copy-btn">Copy</button>
    </div>
    <pre class="prompt">[FULL PROMPT TEXT, Style Prefix verbatim, then Characters, Scene, CUT 1, CUT 2, CUT 3]</pre>
  </div>

  <div class="prompt-block">
    <div class="prompt-label">
      <span>Prompt 3b · 15s</span>
      <button class="copy-btn">Copy</button>
    </div>
    <pre class="prompt">[FULL PROMPT TEXT for the second 15-second chunk of scene 3]</pre>
  </div>
</div>
```

The `data-scene` attribute on the checkbox uses the scene number as a string. If a scene is split across multiple prompts (3a, 3b, 3c), there is still **one checkbox for the whole scene**: the user ticks scene 3 when all of 3a/3b/3c are shot.

---

## A worked example (so you see what good looks like)

User script: *"Anna comes home soaking wet from the rain. Marco is sitting on the couch, looks up from his book, doesn't say anything. She walks past him to the bedroom."*

This is a single scene, call it Scene 1. Honest beats: door opens, she crosses, he watches, the bedroom door clicks shut off-screen. That's a 15-second prompt if you give it the air it deserves, let her stand in the doorway for a beat, let the rain be heard, let his look land. One prompt is enough.

```
Style: 8K IMAX. Photorealistic, no 3D render, no game engine.
Lighting: Natural light only, contre-jour backlight, camera on shadow side, atmospheric haze throughout. Key light from sky and windows only. No artificial lightning.
[...full style prefix verbatim...]

Characters:
ANNA, late 20s, dark hair plastered to her forehead from the rain, soaked navy coat dripping onto the hardwood, mascara slightly smudged under her right eye, lips slightly parted from cold.
MARCO, early 30s, faded grey t-shirt, three-day stubble, paperback book open in his left hand, reading glasses low on his nose.

Scene:
A small Brooklyn apartment, evening. Living room opens directly into a narrow hallway leading to the bedroom. Rain audible against the window stage-right. Marco sits on the left end of a worn leather couch, facing camera-right. The front door is camera-left. Anna enters from the front door, water streaming off her coat. The space between them is roughly twelve feet.

CUT 1, Wide shot, eye level, 35mm, static:
The front door swings open. Anna stands silhouetted in the doorway against the rain-blue street light, contre-jour, water visibly dripping from her coat hem. She doesn't look at Marco. She closes the door slowly with her back, eyes on the floor. Beat. Marco looks up from his book, a small head-tilt, no other movement.

CUT 2, Medium two shot, shoulder level, 50mm, slow push in:
Anna walks across the frame, left to right, toward the hallway. Her steps leave wet prints on the hardwood. As she passes the couch, she does not turn her head. Marco's eyes track her, only his eyes, his head stays still. The book stays open on his lap.

CUT 3, Close-up on Marco, eye level, 85mm, static, shallow depth of field, contre-jour from window behind him:
Marco watches her go. A single slow blink. His jaw shifts once. He looks back down at the book but doesn't read, his eyes stay on the same spot. Off-screen, the bedroom door clicks shut.
```

Notice: the script gave you 28 words. The prompt is detailed because the **directing** is detailed: blocking, eye-line, what each character is doing with their body, what the camera sees and when, what the light is doing. That's the job.

---

## Final reminders

- **English prompts only.** Even if the user writes to you in another language, the prompt text in the HTML is always English (Seedance 2.0 expects English).
- **In 2.5 mode, one prompt holds the whole 30 seconds: never chunk it.** In 2.0 mode, 15 seconds is the target, not a ceiling to dodge under. Write each prompt to fill 15 seconds, every prompt is a 15-second clip, so design the cuts and beats to use that full length. Don't pad with empty static, but don't end early either. If the moment genuinely needs more, split across `3a`, `3b`, `3c`.
- **One scene = one checkbox**, even if split across multiple prompts.
- **Every CUT header uses the camera-language vocabulary** (size, angle, lens, movement), and every choice is motivated by the moment.
- **Continuity tracker, character anchors, pacing notes are not visible blocks**: they live in your head and surface as concrete language inside the prompts.
- **When revising, update the file**: don't describe changes in chat, write them into the HTML and re-present it.
