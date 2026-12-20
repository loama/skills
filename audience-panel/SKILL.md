---
name: audience-panel
description: Runs a website past a panel of the people it is for (by default a data engineer, a data scientist, a procurement lead, a CEO, a CTO and an outsider who knows nothing about the field), each a separate subagent in character. Each must be able to say what the company does, be excited by it, find it beautiful and find no flaws. A grader checks their answers against a truth statement, and a verifier confirms every flaw on the frames. Use it to gate a site before calling it done, after each major version in site-studio, or when asked "would customers get this?", "run the customer panel", "test the site with personas", or "is this site clear to a normal person?".
---

# Audience panel

A site can win design critics and still fail the people it is for. This panel asks the second question. It puts the real visitor types in front of the page, each in a separate context, and checks four things:

1. **Understanding.** Each persona says, in their own words, what the company does and who it is for. A grader who holds the truth statement marks each answer pass or fail. A first-glance answer (opener plus the first frame) is graded separately: that is the 5-second test.
2. **Excitement.** Would they act: book a demo, try it, forward it.
3. **Beauty.** Would they call it as good as the best sites they know.
4. **Zero flaws.** Every flaw a persona reports is checked on the frames by a fresh verifier. Confirmed flaws block the gate, whatever their severity.

**Gate:** every persona passes understanding; every score (clarity, excitement, beauty, trust) is at least 8; no confirmed flaws. Change the minimum score with `PANEL_MIN_SCORE`. Report failures plainly. Never soften a persona's answer or re-roll a panel to get a pass.

Personas are lenses, not market research. They find what real visitors would trip on. They do not prove that customers will buy.

## Steps

### 1. Truth statement

Write `truth.md` in a run directory (for site-studio: `<run>/panel/vN/`, otherwise `.audience-panel/<date>-<slug>/`). Give 3 to 5 sentences on what the company does, for whom, how it is used, and what makes it different, taken from the brief or the company's own materials. Only the grader sees it.

### 2. Capture

```bash
cd ~/github/skills/audience-panel && bun install   # first time only
caffeinate -i bun scripts/capture.ts <url> <runDir>/capture
```

This captures desktop frames at 1440x900@2x and mobile frames at 390x844@3x. Both scroll with wheel ticks, so scroll-driven pages behave as they do for a person. It also records the first 4.5 seconds from first paint (so an opener is seen even when the page loads slowly), takes 1:1 centre crops for judging sharpness, builds a contact sheet per device, and writes the page text plus the computed fonts, console errors and failed requests to `meta.json`.

The capture uses real Chrome with the GPU, so WebGL renders. `meta.json` records `gpu`.

Always capture at retina density. A 1x capture hides blur and pixelation that the visitor sees on a laptop.

**Sharpness is measured, not judged.** On one client site all six personas called the drawing "crisp" while the client saw it blurry: a frame-rate governor dropped the WebGL canvas to 1x on a busy laptop. Run a second short capture with `--stress 8 --max 8` (8 busy cores), then read `softCanvasFrames` in both `meta.json` files. Any entry is a confirmed major flaw: a canvas rendering below the device pixel ratio. Add it to `flaws-verified.json` yourself.

**Read `stalls` too.** It lists runs of 3+ frames that did not change while the page scrolled. On one build, a slow-frame mode froze the pinned story on the hero for 1,900 px, and two chapters never appeared. Look at every stall before you spend on the panel: if the page itself froze, send it back to the builder first.

For pinned scroll stories, pass `--desktop-step 0.3` so that no chapter falls between frames. Look at the contact sheets yourself before you spend on the panel. A broken capture wastes six agents.

### 3. Cast

Use the six cards in `references/personas.md`, filling the brackets for this product. For consumer products, cast as that file says. Give each persona a device that fits their situation. The default is CEO and Outsider on mobile, everyone else on desktop.

### 4. Run the panel

Spawn one subagent per persona, all in one message so they run in parallel. Use the mid model tier, the same tier for every persona. Build each prompt from `references/prompts.md` and give it the capture path. Each persona writes `panel/<persona>.json`.

A panelist never sees:
- the truth statement,
- the brief,
- the builder's notes,
- earlier versions or reports,
- what the other panelists said.

Optional cross-family seat: run one extra persona (the data scientist or the CTO) through Codex on the ChatGPT subscription. Use `codex exec --model <top gpt slug from codex debug models> -s read-only -i <frames...>`. Never use the Azure profiles. A different model family catches what Claude judges accept.

### 5. Grade and verify

Run these two in parallel, each a fresh subagent on the top model tier:

- **Grader.** Give it the truth statement and only the persona answers (the `first_glance` and `answers` fields). It writes `panel/grades.json`.
- **Verifier.** Merge duplicate flaws first, then give it the merged list and the capture path. It writes `panel/flaws-verified.json`.

### 6. Report

```bash
bun scripts/report.ts <runDir>    # writes report.md and gate.json; exit 0 = pass, 2 = fail
```

Turn the report into a fix list for the builder, ordered as:
1. understanding failures (copy and story),
2. blocker and major flaws,
3. the lowest scores, with each persona's "one change".

Hand the builder the fix list and the frames, never the scores alone. Re-run the whole panel on the next version with fresh agents. Don't re-run only the failing personas.

## Cost

A run costs six persona agents, a grader and a verifier, at about 150k to 300k tokens each, mostly image reads. That comes to roughly 1.5 to 2.5M tokens, or about $1.5 to $3 at blended mid and top tier rates.
