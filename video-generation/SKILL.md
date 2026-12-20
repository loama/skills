---
name: video-generation
description: Plan, generate, edit and review short videos where the shots need to work together. Use for launch films, product demos, ads, narrative sequences, storyboards, video prompts with timed action, or fixing a rough cut that feels disconnected. Covers reference frames, camera direction, sound, graphics and final export.
---

# Video generation

Start with what the viewer should understand by the last frame. Work backward to the moment that proves it. Plan both sides of each cut before generating either shot.

For **ads and multiple versions**, read [Directing an ad](references/ads.md) before committing to footage. Find a verified product detail that changes what someone does on screen. Design a first cut that works on its own, then test competing ideas against it. Preserve each requested version.

## Pick the deliverable

* **Brief, storyboard or prompts.** Return the requested material with visible action, settings and timing. Stop before a render. A single take can use one prompt with timed beats.
* **Make a video.** Produce the footage, assemble it and check the actual export. Use the user's chosen generator and editor when available. If generation is blocked, finish the independent work and identify the missing input or permission. Identify any preview that still uses boards or temporary audio.
* **Improve a cut.** Watch it with sound. Identify the first moment where attention slips, try a change to the edit and compare at normal speed. Generate new footage only if the existing takes lack the needed action.

Preserve supplied assets, exact lines, brand, format, language, audience and budget. Infer reversible choices from the brief. Ask only when an unanswered question changes the result materially or affects permission. Keep private assets out of public links.

## Design the sequence

1. Write the change in one sentence. For a demo, pair a recognizable task with the real control and its visible consequence. Let that result create a reason for the next action. For a scene, show the event that changes someone's behavior.
2. Mark the fixed moments first. Use the actual voice and music if supplied. Find the stressed word, impact, breath, turn or reveal. Count frames at the delivery rate. Reserve time to read the final message after it stops moving.
3. For each cut, note what leaves, what arrives, what the ear follows and what the viewer learns. Name the subject's screen position, direction and phase when motion must continue. A deliberate break can signal a change of place or mood. Try removing the cut. If nothing changes, simplify.
4. For a sequence with costly or interdependent shots, test the timing with stills, scratch audio and real graphics first. Play it once at the target size. Revise any part that needs a spoken explanation to make sense on a silent feed.

Read only the relevant section of [the editing guide](references/editing.md) for [story and timing](references/editing.md#story-and-timing), [motion and focus](references/editing.md#motion-and-focus), [sound](references/editing.md#sound) or [launch films](references/editing.md#launch-films). The [worked example](references/production.md) follows one sequence from a brief to timed prompts and an editable cut.

## Generate usable takes

* Separate what must stay fixed from what can vary. Inspect the reference. Record subject geometry, wardrobe, props, light direction, palette, grain, camera height and framing where they affect the next shot. Give each reference a job. Resolve conflicting cues before rendering.
* Use a source frame for a fixed composition, paired frames for a specific transformation, or motion reference for exact choreography when supported. For text alone, specify a clear starting pose and a visible ending. Use real screen capture or supplied artwork for product facts, logos and exact type. Leave space or a clean surface to add them later.
* Write each prompt in time order. Establish the initial frame, describe one primary action and its cause, then say how the camera responds and where the subject settles. Include any exact dialogue, sound source or intentional quiet. Leave usable footage before and after the planned edit. Give a continuous shot enough room to complete the gesture without an internal cut.
* Follow the [generation workflow](references/production.md#run-a-generation) for the connected provider. Check duration, aspect, reference support and audio before submitting. Account for all paid attempts within the authorized budget. A quote or plan alone never authorizes generation. Check whether quoting imports assets. If an upload would expose private media outside the approved context, resolve that first.
* For a risky join, test the two adjacent takes before scaling up. Track shot, version, prompt, references, settings, job ID, cost and local result. Check an existing job before retrying. Stop when the brief passes, the authorized limit is reached, or another attempt cannot fix the problem.
* Inspect the result. Measure the actual event frame. If it moved, adjust the source trim while keeping the agreed timeline and sound intact. Check that the take still covers both ends. For a failed take, change the smallest useful variable and state which details must survive. Never claim a generated reconstruction proves a product capability.

## Cut and check

Use the requested editor. For local assembly, [the Bun and FFmpeg helper](references/production.md#assemble-locally) trims clips, times stills, overlays artwork and places sound across picture cuts. Keep the edit recipe and original takes. Leave voice, effects, room tone and music independently adjustable.

Watch the complete export with sound at normal speed. Then check the uncertain joins frame by frame. Compare the last moving frames with the first moving frames of the next shot. Listen for repeated impacts, room changes, chopped syllables or a buried cue. Solo effects if the action feels busy. Mute the mix to check a visual claim. Let the story or performance win when a precise match makes the moment worse.

Check duration, frame rate, aspect, audio, identity, hand and prop continuity, lip sync, exact copy and final hold as applicable. For local MP4s, run `bun scripts/audit.ts one.mp4 two.mp4` on the encoded files. Investigate decode failures, missing sound, unexpected drift and peaks before delivery. Recheck after the last audio encode. Report any gaps in what you could see or hear. Deliver the requested file or provider result with a review link. Distinguish a verified export from a submitted job.

## Learn from a new reference

Open the surrounding passage, including both sides of the cut. Check sound as well as picture. A timestamp can point to the setup. Distinguish what the source demonstrates from your adaptation. Record the symptom, intervention, what disappears if removed and the case where you would skip it. Flag inaccessible material and continue. Transfer the choice to the user's subject without copying the footage.
