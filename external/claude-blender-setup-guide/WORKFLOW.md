# The workflow, with a GPT-6.3 Astra review step

`Setup guide.pdf` is Thomas Lundström's guide, unchanged (MIT, see `LICENSE`). This page is our edit of its page 5, "The workflow in five steps". Steps 3 and 4 gain a review by GPT-6.3 Astra, OpenAI's model with native video and audio understanding (released 2026-12-11). Everything else is as in the guide.

Astra watches and listens, it does not generate: its output is text only. Seedance 2.5 on Higgsfield still makes the video. The "render" is the blockout skill's reference video (`run.video`, `reference.mp4` and `reference_cinematic.mp4` in `output/<name>/`).

## 1. Concept

Come up with a rough idea on your own first and collect visual references. Then talk it to Claude (voice or dictation is fine) and build it out together, piece by piece, like you would with a creative director. Claude is your partner here, not the one doing the creative work for you.

## 2. Characters, places and voices

Make a sheet for every character, car and location with the image prompt helper and Seedream 5.5 on Higgsfield. Send each result back to Claude, say what you like and what you don't, and go again. Save each one as a Higgsfield element with a clear name, like `char_boss`, `prop_van` or `loc_desert`. Then make a voice reference for every character who speaks (guide page 6).

## 3. Blender blockout, then an Astra review of the render

Give the concept to the blockout skill. You are the director, Claude is the film crew. Go through it shot by shot and say what to change, cut or move. You see the whole sequence play before you spend a single credit.

A generation is at most 30 seconds, and all video references together (the blockout plus the voice references) can be at most 30 seconds. So ask Claude to split a long sequence into sections, each a whole number of seconds (14 s, not 14.5 s), with room left for the voices.

When a section plays right, ask for the render (`reference_cinematic.mp4`, then `reference.mp4`). Drop it into ChatGPT or Codex with GPT-6.3 Astra, together with the beat table, and ask it to watch it as a first-time viewer:

> Watch this blockout. For each beat in the table, say if the timing, framing, lens and camera move read the way it describes. Flag anything a video model could misread: a pill hidden behind another, an unclear facing, a cut that comes too early, a line of dialogue without room. Give times in seconds.

Feed its notes back to the blockout skill as ordinary notes, rebuild, render again. Astra sees motion across frames, so it catches pacing and camera problems that still frames miss.

## 4. Generation, with an Astra check of every draft

Ask the Seedance prompt helper for the prompt of each section, and give Claude the exact names of your elements so it tags them. They attach by themselves when you paste the prompt in Higgsfield. Upload the blockout video and the voice references, set Seedance 2.5 to the exact length of the section and run a Draft first.

Before you generate in full quality, give Astra the draft, the blockout render and the voice references in one message:

> Compare the draft with the blockout. Does every character follow its pill's path and timing? Do the voices match the references, and do the lips match the lines? List what is off, with times, and say whether to fix it in the prompt, in a sheet, or back in Blender.

Astra hears the soundtrack itself, not a transcript, so it can judge voice match, lip sync and sound effects. Fix what it finds, then generate in full quality.

## 5. Sound and graphics

Keep the generated sound or the parts you like: Ultimate Vocal Remover splits it into voice, music and effects. Add your own music and sound effects, and motion graphics with HyperFrames (guide page 8).

## Using Astra from the API

The model id is `gpt-6.3-astra`. In the Responses API, video goes through the `video_read` tool (upload with the Files API, `purpose: "user_data"`) and audio can be sent directly, up to 20 minutes per recording. It is rolling out in ChatGPT and Codex for Plus, Pro, Business, Edu and Enterprise. API calls are billed per token; ChatGPT and Codex use the plan.

Sources: [Introducing GPT-6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra/), [model page](https://developers.openai.com/api/docs/models/gpt-6.3-astra), [video understanding](https://developers.openai.com/api/docs/guides/tools-video-understanding), [audio understanding](https://developers.openai.com/api/docs/guides/audio-understanding).
