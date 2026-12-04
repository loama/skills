# Live-action AI films: previz first, one expensive render

How to make a short, realistic product film (people in a real place, a product that must stay exact) while spending almost nothing until the film is already right. Use it with this skill's capture tool: the whole film exists as a free, frame-exact local render before any paid video generation.

## The rule

An idea that does not work as a rough previz will not be saved by a polished render. Video models also have a weak sense of time, so the human sets every beat's timing. Lock the film locally, then pay once.

## Pipeline and gates

| Gate | What gets approved | Cost |
|---|---|---|
| 1. Script | Words and beats, with one deliberate pattern break (tension, then release) | free |
| 2. Voices | 2 or 3 takes per character, then the full read. Voice comes before any picture | a few TTS credits |
| 3. Look | Anchor stills (product in place, each person, the set). Then block the set once in 3D (three.js) with every camera inside it, and restyle frames from that render | about $0.03 per image |
| 4. Animatic | Keyframes cut to the locked voice track at final timing, with sound effects, exact screen content and the product's face composited. This is the film minus motion | free |
| 5. Risk test | Only the 2 shots most likely to fail, on the cheapest video model, short and low resolution | about 50 credits |
| 6. Final | Every shot once, each exactly the length the animatic gave it | the real spend |

Build gate 4 as a three.js previz, not a cut of separately generated stills: one set, the product in one place, simple mannequins for the people, and the real voice track. It is free to change, so iterate on voices, tone and pace there with the reviewer. The same clip becomes the input of the final video-to-video pass.

## Techniques that hold up

- **One set, many cameras.** Keyframes generated one by one drift: across one film the product changed position and the desk changed shape between shots. Modelling the set once and placing every camera in it removes that class of error, and a restyle that starts from the render keeps it.
- **Video-to-video for the final pass.** Image-to-video invents its own motion and camera and brings drift back. Feed the previz clip as the input and a restyled frame as the look.
- **Screens are free in 3D.** Draw the UI and the product's face into canvas textures in the scene; they stay exact and line up in every frame without tracking.

- **Two inputs per shot.** Give the video model the previz or animatic clip as the motion and camera reference, plus one keyframe as the look. Basic shapes are enough for the motion pass.
- **Say what must not change.** End the prompt with "no morphing, no transformation" and name the object that stays identical. Give start and end frames when the model allows it.
- **Never let the model draw text or UI.** Generate a plain lit screen and pin the exact UI on it in post (a CSS `matrix3d` from the four corners works in the capture page). The same goes for a product's display or face: composite it from its real renders, timed to the voice.
- **Lip sync for a pixel face is free.** Cycle the mouth frames every ~110 ms while the TTS character timings say a letter is being spoken, shut between words.
- **Voice first, check it automatically.** Run the final clips through a speech-to-text pass (whisperx) against the script before review.
- **Do not chain generations.** Using a generated clip as the reference for the next one compounds quality loss. Always go back to the keyframe or previz.
- **A fixed hard-surface product can stay in 3D.** If it must be identical in every frame, render it with this skill's realistic look and restyle only the world around it.
- **Benchmark one shot on two models** before committing a whole film to one of them; cost and time differ by 10x between models on the same scene.
- **Time the picture from the voices.** Generate the takes, measure where speech starts and ends with speech to text, then place every line and story beat (cuts, UI changes, a click) relative to those spans in one timing file the scene reads. A new take then moves the whole film with it.
- **Energy comes from the take, not the edit.** eleven_v3 with stability 0 and audio tags ([excited], [cheerfully], [warmly]) gives lively reads; check every take word for word with speech to text before using it.
- **A music bed under dialogue.** An instrumental from a music API, faded in, ducked about 7 dB under each line and faded out under the end card.
- **Render a screen pass and a matte.** The same previz rendered with only the screens and the product's face (in color, and as a white matte, everything else black so people still occlude) lets you composite the exact UI over the AI pass without tracking. Video-to-video restyles (Runway Aleph) keep the geometry well enough that the passes line up with no tracking: `[ai]scale=1920:1080,format=gbrp[a];[screen]format=gbrp[s];[mask]format=gray,gblur=sigma=1.2,format=gbrp[m];[a][s][m]maskedmerge`. Merge in RGB: a gray matte converted to YUV has neutral chroma planes and tints the screens.
- **Restyle with one look frame, then the clip.** In Runway's Edit Studio, upload the previz clip, make one photoreal preview frame from it with an image model (Nano Banana Pro), check that it kept framing and positions, then generate the video so the change carries through. Aleph 2.0 costs about 28 credits a second.

## Direction notes from reviews (they apply to any product film)

- Few, slow camera moves. No sway, no zoom resets: a one-frame jump in scale reads as a glitch.
- Pace: do not rush the opening, but natural-speed TTS often feels slow overall; 1.10 to 1.25x with short pauses works.
- Interactions are performed on screen, not shown already done (the cursor moves, then selects).
- UI changes are real animations (a message rising in over 300 ms), never a cross-fade between two screenshots.
- An offer or confirmation is not outlined in orange or red: that reads as a warning.
- The device must read as the platform it runs on in every crop. Screens have all four corners rounded.
- End on what the viewer can do now (availability, where to get it).
- A small scene beats a direct ad: a real moment (a client walks in, books a class) where the product quietly does the work, and the only product line is the end card.
- Never show a warning icon on the product's face for a success state.
- If the product does the work, the person never touches the computer. Show it working by itself, and keep their gestures low and to the side so they never read as using it. One deliberate human touch (confirm) is fine and reads as the person staying in charge.
- When the client starts asking, move the camera to the product starting to listen: the viewer should see it react before it acts.
- Hide the product from the customer with the set, not the framing: a raised counter (a front panel and ledge, like a hotel reception) keeps the laptop and the device on a lower work surface only staff see.
- A flat, colorless room reads as a render. Give every wall a color and a texture and add lived-in props (plants, prints, a rug, warm bulbs) before judging the look.
- Check every cut on a strip of frames a few frames apart before a full render.

## Pitfalls seen

- An iframe inside a capture page only loads once it is attached to the document: attach the shot, then await its `load`.
- Generated stills ignore "no logos" now and then (a fruit logo on a monitor back). Check every keyframe before the paid pass.
- Runway generate buttons that do nothing (soft-disabled) usually mean Unlimited mode is busy or does not cover the model: hovering shows "Please wait, or switch to Credits Mode". Unlimited may cover only upscaling; restyles need Credits mode. Switch back after the job if other sessions share the account.
- Hosted image outputs can sit on a CDN the sandbox does not allow; download them with that host allowed.

## Sources

- Idea first, human-set timing, tension and release: https://x.com/kitlangton/status/2128243598760284608
- Previz as motion reference plus a styled frame: https://x.com/reidhannaford/status/2070145120658137385 , https://x.com/zazzygfx/status/2124565584222322874 , https://x.com/rainisto/status/2126988525769785662
- "No transformation" and anchor frames: https://x.com/rewind02/status/2093041909308756280
- Voice first, low-res iteration, whisperx check: https://x.com/codyschneider/status/2123204689982296185 , https://x.com/businessbarista/status/2123074665853714925
- Generation chaining degrades quality: https://x.com/rahulnanda86/status/2059641878719689115
- Tracked screen inserts, scored lip sync: https://x.com/tracheopteryx/status/2110718047983939862
- 3D or code when the object must stay identical: https://x.com/chetaslua/status/2128568813692305624
