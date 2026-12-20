# From brief to cut

## Worked example

A fictional desk lamp changes from cool task light to warm reading light when pressed. Make a six second landscape spot without narration. The viewer must see which control caused the change. Use the actual product reference and approved end artwork on a real job.

Choose 24 fps and 144 frames. The finger lands at frame 48. A dark cuff, the amber button and the direction of the hand connect the two shots. The room tone spans the cut. The click belongs to contact. Let warm light settle on the page before cutting wide.

| Picture frames | What changes | What to keep |
| --- | --- | --- |
| 0 through 41 | A hand crosses a cool pool of light toward the switch. | Amber disc centered at 62 percent across and 64 percent down. Hand travels toward screen right. |
| 42 through 95 | The close view begins six frames before contact. The light warms and the hand withdraws. | Keep the disc center, approach direction, cuff, page and lamp stem. Record the click once. |
| 96 through 143 | The wider view returns with the book open in warm light. | Use a clean end plate. Add the approved line from frame 102 so the eye can settle first. |

### Two prompts for the same action

Use the approved desk frame for the first shot. Derive a closer reference that preserves perspective and the center of the button. The stated times below refer to source takes. Request an available duration that covers the useful material and spare frames. Treat the times as direction until measured.

**Wide take**

> A fixed camera at seated eye level looks across an open book on a pale oak desk. The small amber button on the matte ivory lamp base sits just right of center, below the midpoint. The cool white pool reaches the bottom of the book. Hold still for half a second. A right hand in a charcoal cuff enters from the left, index finger extended. It crosses the page in one smooth reach and presses the button a little after two seconds. Warm light spreads across the same paper. The hand retreats. Keep the lamp, shadows and desk still after the hand leaves. One continuous view, quiet room, no text.

**Close take**

> Use the close reference of that ivory base and amber button. The camera stays fixed. A fingertip approaches from screen left in the same charcoal cuff. Show the complete approach, gentle button travel and release in profile. First contact comes around a second and a half in. At contact the page and the underside of the finger turn warm together. Let the finger exit left. Stay on the warm page and button for two seconds. Keep the lamp stem and amber disc fixed in size and position. Only the button depresses. No music or lettering.

Use a wide settled frame or a separately approved photograph for the ending. Put the line on its own transparent layer. If the close view swaps hands, crop an insert from a sufficiently sharp wide take or regenerate only the insert. If a click seems late, find the first frame where the button moves before shifting the sound.

## Run a generation

For an actual render, select an available video tool that accepts the needed inputs. Use its current model details and workflow. Keep shot IDs stable as takes change. No provider is required for the local cut.

* **Runway, when connected.** Inspect available models and access, then read the chosen model inputs. For a cost check use `estimate_cost` with the intended generation arguments and assets already in the workspace. Use `generate_video` for a take, with `startFrame` for the approved opening if supported. Follow the returned viewer or task instructions for completion. Keep the task ID for recovery.
* **Higgsfield, when connected.** Check model inputs, references and the current workspace. Use `estimate_video_cost` with the intended parameters within the permitted asset scope. A quote can import a linked image. Reuse an approved asset where possible. Submit via `generate_video` and follow the job result instructions.
* **Another requested tool.** Map the same shot to supported controls. If the model lacks a final frame input, ask for a settled pose and compare the actual last usable frame to the next start. If that difference would break the concept, pick a compatible method within the brief before spending.

If an approved take supplies both views, use it for both. When a job stalls, check its ID and current charge before deciding whether a new submission is justified. Keep the specified provider and spending limit. Publish only when the user asks.

## Assemble locally

Use `scripts/cut.ts` from this skill with Bun, FFmpeg and ffprobe. The example uses local filenames for the two takes, a still, a transparent PNG, a room recording and an effect. Substitute project files. All media paths resolve relative to the JSON file. The planning command works before files exist.

```json
{
  "fps": 24, "width": 1280, "height": 720, "frames": 144,
  "shots": [
    {"file": "desk.mp4", "from": 12, "frames": 42},
    {"file": "press.mp4", "frames": 54, "sync": {"source": 37, "at": 48}},
    {"file": "end.png", "still": true, "frames": 48}
  ],
  "overlays": [
    {"file": "line.png", "at": 102, "frames": 42}
  ],
  "audio": [
    {"track": "room", "file": "room.wav", "at": 0, "frames": 144, "gainDb": -12, "fadeOut": 12},
    {"track": "fx", "file": "click.wav", "at": 48, "frames": 10, "fadeOut": 3}
  ]
}
```

Run from the skill folder, replacing the project paths. Write a new MP4 for each comparison.

```sh
bun scripts/cut.ts /path/to/cut.json
bun scripts/cut.ts /path/to/cut.json /path/to/review.mp4
bun scripts/cut.ts /path/to/cut.json /path/to/effects.mp4 --solo fx
```

The first command prints frame positions and checks the arithmetic. Rendering also probes the sources and verifies output length, dimensions and audio presence. The helper uses square pixels and a constant integer frame rate. Supply even dimensions, local media with readable durations and an FFmpeg build with `libx264` and the scale filter's `reset_sar` option. Use a full editor for fractional delivery rates, complex retiming, tracking or color work.

* Count from frame zero in delivery frames, including source trims after conversion to the delivery rate. `frames` is a length. An end in the printed plan is exclusive. Picture clips play in order. Their lengths must total the declared duration. Stills repeat. Mismatched aspect ratios fit inside the canvas with padding. Reframe the source deliberately if padding is unwanted.
* For a moving clip, set `from` or specify `sync`. The sample event happens on source frame 37. The shot starts at 42 and contact must land at 48. Leave six frames of approach, so the first frame used is 31. If contact lands too early in the source, choose a take with more lead or adjust the cut.
* `overlays` accepts static full canvas artwork with transparency. `at` is the absolute start. Later layers cover earlier layers. Keep text and logos editable in their source documents. Use `overlays` only when needed.
* Declare `audio` explicitly. Use `[]` for silence. To retain speech or camera sound, list the video file again on an audio track with its own `from`, `at` and `frames`. For sync sound use the picture's computed source trim and timeline start. To hear a speaker four frames before the picture, subtract four from both starts and extend the audio length by four, provided the source and timeline have room.
* `gainDb` defaults to zero. `fadeIn` and `fadeOut` are lengths in frames. Clips can overlap across cuts. Use `--solo` with a track name to check one group. The helper sums the selected sounds without automatic leveling. Listen for clipping and check peaks before delivery. A track with missing material needs a new source or a shorter trim.

A finished mix can sound different after encoding. Review the MP4 at normal speed and inspect the six frames leading to contact. The fingertip should still be moving when the camera cuts closer, the switch should bottom out only once and the text should stay readable through the final frame.
