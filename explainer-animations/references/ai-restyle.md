# Research: AI "render pass" for deterministic explainer animations

Date: 2026-12-04. Research only, no paid generation was run. Goal: take our frame-exact three.js / canvas renders (1920x1080, 60 fps, 8 s, as `capture.ts` writes them) and push them through an AI video model as structure/motion control, with a style prompt and a restyled first frame, to get the tactile practical-effects / claymation creature look (reference: warm, shallow depth of field, puppet composited into live action).

Confidence legend: **[official]** = vendor docs or vendor API listing. **[reseller]** = fal, WaveSpeed, OpenRouter, Cloudflare, Replicate etc. **[unverified]** = single third-party source or inference. Prices drift, re-check before spending.

## 1. Landscape: video-to-video / restyle / motion-control models

Key point for our case: the useful mode is "edit" or "restyle" a source video while keeping its motion and layout. That is different from reference-to-video (identity from images) and from pose/motion transfer (puppeteer a character with a driving video).

| Model | Mode | Inputs | Limits | Structure fidelity | Price (output second unless noted) | API |
|---|---|---|---|---|---|---|
| Runway Aleph 2 (`aleph2`) | In-context video edit | `video_uri`, prompt (1000 chars), `prompt_images` up to 5 (e.g. position "first"), `keyframes` up to 5 at timestamps, seed | Source up to 30 s. Output resolution not documented on the pages I could read. | Strong: keeps camera, layout, motion and timing. A treg review (2026-11) says a rough 3D previz became photoreal 1080x1920 in about 3 min and kept camera, layout and motion, but "copies input silhouettes closely, so crude figures keep odd proportions". | $0.28/s, 56 credit minimum per generation ($0.56) at $0.01 per credit [official]. Cloudflare lists $0.336/s [reseller]. | Runway API (`video_to_video`), OpenRouter `runway/aleph-2`, Cloudflare, Comfy, Krea, Runware |
| Runway Gen-4.5 / Gen-4 Turbo / Act-Two | Generation (not restyle) | Image to video. Act-Two: human performance video drives a character | n/a | Not a structure-preserving restyle. I did not find a current "Gen-4 video-to-video" entry in the pricing table, only `aleph2`. | gen4.5 $0.12/s, gen4_turbo $0.05/s, act_two $0.05/s [official] | Runway API |
| Luma Ray 3.2 Modify / Ray-2 Modify | Video edit with first-frame guide | `media.url` source video, optional `first_frame.url` (a modified version of the original first frame), prompt, mode `adhere_1..3`, `flex_1..3`, `reimagine_1..3` | Ray-2 clip up to 10 s, ray-flash-2 up to 15 s, 100 MB (older doc). Replicate wrapper says 30 s. Pricing table goes to 1080p, also HDR and EXR output. | Best-documented knob for "how close to source": adhere (light retexture) to reimagine (new world). First-frame input is exactly our idea. | Ray 3.2: 5 s edit costs 180 / 240 / 360 / 720 credits at 360p / 540p / 720p / 1080p, 10 s is double. HDR is 2x, HDR+EXR 3x [official]. Credit USD value is not stated on the pages I read. Older Ray-2 API basis: $0.01582 per megapixel, about $1.75 for 5 s 720p; ray-flash-2 about $0.60 [official, older]. | Luma Agents API, Replicate `luma/modify-video` |
| Kling O3 / O1 Omni (edit mode) | Video edit and reference | `video_url` (or `reference_video` with `video_reference_type: base` for editing, `feature` for style/camera), prompt using `@Video1`, `@Image1`, `@Element1`, start/end image, up to 4 refs + elements with video | Source 3 to 15 s, 720 to 3840 px per side, 200 MB. Replicate wrapper: reference video 3 to 10 s. Output modes standard 720p, pro 1080p, 4k (no video ref in 4k). | "Preserving the original motion and timing" per the Replicate summary. Element support (frontal image + refs) is the nearest thing to "insert my creature". Not independently measured. | Standard $0.126/s, Pro $0.168/s, 4K $0.462/s [reseller: WaveSpeed, 302.AI]. fal Pro edit $0.336/s [reseller]. Runway API lists klingO3_standard 13 credits/s, pro 17 credits/s ($0.13 / $0.17), billed per second of input video [official]. | Kling API, Runway API, fal, WaveSpeed, Replicate (`kwaivgi/kling-o1`, `kling-v3-omni-video`, BYOK) |
| Kling Motion Control (2.6 / 3.0) | Motion transfer to a character image | Character image + driving video | n/a | Transfers body motion onto a still character. Not a scene restyle. | Credits 5 to 12 per s by tier; USD varies $0.0875 to $0.168/s by reseller [unverified] | Kling API, fal, Segmind |
| Wan 2.7 `edit-video` | Instruction / style-transfer video edit | `video_url` MP4/MOV 2 to 10 s up to 100 MB, prompt, optional `reference_image_url`, resolution 720p or 1080p, `duration` 0 = match input, `audio_setting`, seed | 10 s max in and out | Not documented. Needs a test. | $0.10/s at 720p, $0.15/s at 1080p [reseller: fal]. The endpoint uses Wan 2.7 "edit", the same family OpenRouter lists at $0.10/s (no video-in param shown there). | fal `fal-ai/wan/v2.7/edit-video`, Alibaba Model Studio, Together, Picsart |
| Wan VACE 14B (depth / pose / inpaint / reframe) | True structure control: depth or pose is extracted from the source and drives generation | `video_url`, prompt, `ref_image_urls`, `first_frame_url`, `last_frame_url`, `negative_prompt`, `num_inference_steps`, seed | Up to 241 frames (default 81), 16 fps default (5 to 30 allowed), resolution up to 720p | Highest structural fidelity of the list because depth is an explicit control channel. Output look comes from prompt + first frame + ref images. Open weights (Wan-AI VACE), so it can also run in ComfyUI on a rented GPU. | $0.04 / $0.06 / $0.08 per video second at 480p / 580p / 720p, seconds counted at 16 fps. Wan 2.2 VACE Fun A14B: $0.05 / $0.075 / $0.10. Wan 2.2 Fun Control (depth or pose): $0.10/s [reseller: fal] | fal `fal-ai/wan-vace-14b/depth`, `/pose`, `fal-ai/wan-22-vace-fun-a14b/*`, `fal-ai/wan-fun-control` |
| Wan 2.2 Animate | Animate or replace a character using a driving video | Character image + driving video; modes Animate and Replace; 480p / 720p | n/a | Character swap, not scene restyle | about $0.50 per generation [unverified] | fal, Replicate |
| ByteDance Seedance 2.5 (reference-to-video, task `editing`) | Multimodal reference and edit | Up to 30 images, 10 videos (each 1.8 to 30.2 s, combined 30.2 s, 24 to 60 fps), 10 audio, 50 files total. Prompt cites `@Video1`, `@Image1`. Tasks: auto, reference, editing, extension. Draft mode: 480p preview then finish at 1080p or 4K within 14 days. | Output 4 to 30 s, 480p to 4K | Good for "perform the motion in @Video1" and for edits. No explicit structure channel, so layout adherence is prompt driven. | Runway API: 720p 30 credits/s output plus 15 credits/s of reference video; 1080p 68 + 34; Flash 720p 20 + 10 [official]. fal: token billed, both input and output seconds count [reseller]. | Runway API, fal, WaveSpeed, Together, Atlas. **Note:** treg's OpenRouter route for Seedance 2.5 only exposes first/last frame images, not reference video. |
| Moonvalley Marey Realism 1.5 motion transfer / pose transfer | Transfer motion or pose from a control video | `video_url` control video, optional `reference_image_url`, `first_frame_image_url`, prompt, negative prompt, seed | Duration and resolution not stated | Built for it, trained on licensed data. | $2.00 per video flat [reseller: fal]. Moonvalley direct API reported waitlist-only [unverified]. | fal `moonvalley/marey/motion-transfer`, `pose-transfer` |
| Google Veo 3.1 | Generation + extension | Text, first/last frame, up to 3 reference images, extend a previous Veo clip | Extend: Veo clips 1 to 30 s, 24 fps MP4, 720p | **No general video restyle.** Video input is extension of Veo-made clips only. | Runway API: veo3.1 $0.20 to $0.40/s, veo3.1_fast $0.10 to $0.15/s [official] | Gemini API, Vertex, fal, Runway |
| LTX-2 / LTX-2.3 (Lightricks) | Video-to-video with IC-LoRA control | Source video, `ic_lora` in {depth, canny, pose, match_preprocessor, detailer}, prompt, LoRA | Clip length per frames setting | Explicit canny/depth/pose conditioning, open weights (Hugging Face `Lightricks/LTX-2-19b-IC-LoRA-Canny-Control`). Quality for photoreal style transfer is unproven for us. | LTX-2.3 22B v2v LoRA: $0.001805 per megapixel (w x h x frames) [reseller: fal]. That is about $0.20 for 121 frames at 1280x720 and about $0.45 at 1920x1080 (my arithmetic). | fal, RunComfy, local |
| HunyuanVideo 1.5 | T2V / I2V only | n/a | n/a | No video-to-video or control release found | n/a | fal, WaveSpeed |

Open models in treg: only via Replicate (BYOK, no price) and OpenRouter. The ControlNet-style open models (VACE, LTX IC-LoRA) are reachable on fal, which is not in the treg catalog.

Sources: [Runway pricing](https://docs.dev.runwayml.com/guides/pricing/), [Runway API reference](https://docs.dev.runwayml.com/api/), [Cloudflare Aleph 2 schema](https://developers.cloudflare.com/ai/models/runwayml/aleph-2/index.md), [Runway help: Aleph reference image](https://help.runwayml.com/hc/en-us/articles/44609246167059-Controlling-Aleph-edits-with-a-Reference-Image) (403 to my fetch, not read), [Luma Modify Video docs](https://docs.lumalabs.ai/docs/modify-video), [Luma API pricing](https://lumalabs.ai/api/pricing), [Luma Agents pricing](https://docs.agents.lumalabs.ai/guides/pricing/), [fal Kling O3 edit](https://fal.ai/models/fal-ai/kling-video/o3/pro/video-to-video/edit/llms.txt), [fal Wan 2.7 edit-video](https://fal.ai/models/fal-ai/wan/v2.7/edit-video/llms.txt), [fal Wan VACE 14B depth](https://fal.ai/models/fal-ai/wan-vace-14b/depth/llms.txt), [fal Seedance 2.5 reference-to-video](https://fal.ai/models/bytedance/seedance-2.5/reference-to-video/llms.txt), [fal Marey motion transfer](https://fal.ai/models/moonvalley/marey/motion-transfer/llms.txt), [fal LTX-2 19B v2v](https://fal.ai/models/fal-ai/ltx-2-19b/video-to-video/llms.txt), [Veo extend (Vertex)](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/extend-a-veo-video), [Kling price discussion](https://discuss.huggingface.co/t/kling-video-generation-cost-analysis-pricing-tiers-model-tradeoffs-and-production-cost-modeling-for-kling-3-0-o3-o1-and-motion-control/175107).

Practical input notes for our renders: ours are 1080p60 and 8 s. Most editors want 24 to 30 fps and cap at 10 s (Wan 2.7, Ray-2, Kling reference 10 s), so re-encode to 24 fps H.264, trim to 5 s for tests, and keep a locked camera and simple shapes. Aleph reportedly copies crude silhouettes, so give the 3D stand-in the right proportions and a simple clay-like material rather than flat colour.

## 2. treg catalog findings (searched and inspected only, `call` never invoked)

treg is a gateway: some endpoints it can pay for, others are BYOK (own key). Prices with "usage" settle after the call.

### Video edit / restyle

| Endpoint id | What | Key params | Price | treg status |
|---|---|---|---|---|
| `openrouter.x.runway-aleph-2` | Runway Aleph 2.0 edit | `model: runway/aleph-2`, `prompt` (required), `duration` (default 5, max 30), `aspect_ratio` (16:9, 4:3, 3:2, 1:1, 2:3, 3:4, 9:16, 21:9), `generate_audio`. Catalog schema does not list a video input field, but a treg review says V2V works "via video_url". Confirm the field before spending. | $0.28/s (5 s = $1.40, min $0.28, ceiling $8.40), usage settled | needs a treg account |
| `replicate.x.luma-modify-video` | Luma Modify Video | `input.video`, `input.first_frame`, `input.prompt`, `input.mode` (default `adhere_1`; also flex, reimagine). Video up to 100 MB and 30 s. | not exposed | BYOK only |
| `replicate.x.kwaivgi-kling-o1` | Kling O1 edit | `prompt` (supports `<<<image_1>>>`, `<<<video_1>>>`), `start_image`, `end_image`, `reference_images` (7, or 4 with video), `reference_video` (3 to 10 s, 200 MB), `video_reference_type` (`feature` or `base`), `keep_original_sound`, `mode` (`std` or `pro`, default pro), `duration` | not exposed | BYOK only |
| `replicate.x.kwaivgi-kling-v3-omni-video` | Kling 3.0 Omni, adds multi_prompt, 4k | same plus `generate_audio`, `mode` (standard 720p, pro 1080p, 4k), `duration` 3 to 15, `multi_prompt` | not exposed | BYOK only |
| `openrouter.x.alibaba-wan-2-7` | Wan 2.7 T2V / I2V / R2V | `model: alibaba/wan-2.7`, `prompt`, `duration` (max 10), `resolution` 720p / 1080p, `aspect_ratio`, `generate_audio` | $0.10/s (5 s = $0.50) | treg payable |
| `replicate.x.wan-video-wan-2-7-r2v` | Wan 2.7 reference-to-video | `reference_images`, `reference_videos` (identity, not structure), `resolution` (default 1080p), `duration` 2 to 10, `shot_type`, `seed` | not exposed | BYOK only |
| `openrouter.video-gen.seedance-2-5` | Seedance 2.5 | `prompt`, `duration` 4 to 30, `resolution` 480p / 720p, `frame_images` (first_frame / last_frame objects). No video input. | 480p $0.1028/s, 720p $0.2312/s, usage settled (a 4 s 480p clip settled $0.4155) | treg payable; reapi and piapi siblings cost 3x to 6x more |

Not in the treg catalog: Wan VACE, Wan Animate, LTX IC-LoRA, Moonvalley Marey, Runway's own API (Aleph only via OpenRouter), Luma's own API. Depth/pose/canny control searches returned nothing. These would need `catalog_request`, or direct fal / Runway / Luma keys.

### First-frame image editing (restyle frame 0)

| Endpoint id | Model | Params | Price |
|---|---|---|---|
| `reapi.image-gen.gemini-3-pro-image` | Gemini 3 Pro Image (Nano Banana Pro) | `model: gemini-3-pro-image-preview`, `prompt`, `size` aspect ratio, `resolution` 1K / 2K / 4K, `image_urls` up to 14 public URLs (must serve raw bytes with image/* type) | $0.03 per image at 1K and 2K, $0.033 at 4K. treg review: a 2K 16:9 image-to-image edit of a 3D render changed only the named element and kept camera, lighting and layout. |
| `google-ai.image-gen.gemini-3-pro-image` | same, Google direct | same | $0.15 |
| `google-ai.image-gen.gemini-3-1-flash-image` | Nano Banana 2 | same family | $0.075 |
| `google-ai.image-gen.gemini-3-1-flash-lite-image` | Nano Banana 2 Lite | same family | $0.04 |
| `reapi.image-gen.gpt-image-2-5` | GPT Image 2.5 (Flare fast, Sunburst precise editor) | `model` (`gpt-image-2.5-flare-official`, `...sunburst-official`, 2.6 variants), `prompt` up to 32k chars, `size`, `quality` low / medium / high, `n` up to 10, `image_urls` up to 16, `mask_url` | official channel $0.004 to $0.04 per image by quality and size, up to $0.32 at large sizes; edits with references can settle above the hold. Flat-rate channel had no capacity at listing. |
| `replicate.x.black-forest-labs-flux-kontext-pro` / `-max` | FLUX Kontext | not read in detail | BYOK, no price |
| `replicate.x.bytedance-seedream-4`, `seedream-5-lite` | Seedream | not read in detail | BYOK, no price |

Runway's own image models (for reference, [official]): gen4_image $0.05 (720p) / $0.08 (1080p) per image, seedream5.5 $0.02 to $0.04 plus $0.008 per reference, gemini_image3_pro $0.20, nano_banana_2.1 $0.04 to $0.12.

## 3. Cheapest credible test pipeline

Two stages:

1. **Stage A, restyle frame 0.** Render frame 0 of our animation (1920x1080). Send it with a prompt and, optionally, 1 to 3 style reference stills (for example the reference image) to Gemini 3 Pro Image via `reapi.image-gen.gemini-3-pro-image` at 2K. Iterate until frame 0 looks right: creature has clay texture, rim light, shallow depth of field, warm grade. About $0.03 per try, so $0.15 to $0.30 for 5 to 10 tries. This stage is where almost all of the look is decided, so spend the iterations here, not on video.
2. **Stage B, video pass.** Feed the 24 fps trimmed 5 s render as the structure source and the approved frame 0 as first frame / reference image, plus a style prompt.

Estimated cost of one 5 s test (video pass only, add about $0.10 to $0.30 for Stage A):

| Rank | Model | 720p | 1080p | Notes |
|---|---|---|---|---|
| 1 | Wan 2.7 edit-video (fal) | $0.50 | $0.75 | Cheapest hosted editor. Accepts `reference_image_url`, so the restyled frame 0 is supported (as a reference, not a hard first-frame lock). Structure adherence untested. |
| 2 | Kling O3 edit (WaveSpeed / Runway API) | about $0.63 (std $0.126/s) | about $0.84 (pro $0.168/s) | Supports start image, reference images, and elements, so best for "keep my creature design". fal charges double ($1.68 for 5 s pro). On Runway API: klingO3_standard $0.13/s, pro $0.17/s, billed per second of input video. |
| 3 | Runway Aleph 2 | $1.40 (Runway API, $0.28/s) | $1.40 | Price is per second regardless of resolution as far as documented. OpenRouter route also $1.40; Cloudflare $1.68. Best-regarded fidelity, and it uses the credits the user already has. Takes `prompt_images` with `position: first`. |
| extra | Wan VACE 14B depth (fal) | $0.40 | not offered (720p max) | Most deterministic structure because depth is extracted from our render. 16 fps counted: 5 s of 24 fps content still bills as 5 s at 16 fps if you set fps 16. Needs an upscale for 1080p. |
| extra | LTX-2.3 v2v IC-LoRA (fal) | about $0.20 | about $0.45 | Cheapest and open weights, quality uncertain. |
| extra | Luma Ray 3.2 modify | 360 credits | 720 credits | USD value of a credit not published on pages I could read. Older Ray-2 API about $1.75 for 5 s 720p, ray-flash-2 about $0.60. Has the cleanest "adhere vs reimagine" dial. |
| extra | Seedance 2.5 edit | $2.25 (Runway API, 5 s in + 5 s out) | $5.10 | Flash 720p $1.50. Expensive because input seconds bill. |
| extra | Marey motion transfer | $2.00 flat | n/a | Motion transfer rather than restyle. |

Expect 3 to 5 attempts per shot. A full exploration budget across the top 3 at 720p is roughly (0.50 + 0.63 + 1.40) x 3 attempts = $7.50, versus about $4 if only the cheap one is run until it fails.

## 4. "3D rendered on top of real video" without Unity

Ranked by effort, lowest first. Quality comes with a caveat: the AI pass can fix integration (grain, light, contact shadows) cheaply, so even the simplest option can look integrated.

| Rank | Approach | Effort | Quality | How |
|---|---|---|---|---|
| 1 | **Locked-off plate + three.js with a matched static camera** | Low. Hours, not days. | Good for explainer-length shots. No parallax drift to hide. | Use a tripod-style plate (real footage, or an AI image-to-video clip prompted for a locked camera, or just a still with subtle drift). Estimate FOV and camera height from the scene (or pick them and generate the plate to match with first-frame prompts). In three.js: set `PerspectiveCamera` fov and position to match, use a `ShadowMaterial` ground plane as shadow catcher, light from the plate's key direction, blur with a DOF post pass (BokehPass or our own) using the plate's focus distance, add film grain and matching colour grade. Composite with alpha in canvas or ffmpeg. Then optionally run an AI integration pass (Luma adhere mode, Aleph, Wan edit) at low change strength to unify light and grain. |
| 2 | **Camera solve of a moving plate** | Medium. A day of plumbing, then reusable. | Best geometric quality for moving shots. | Estimate per-frame camera and depth with a learned solver: [VGGT](https://arxiv.org/abs/2503.11651) (feed-forward, seconds, ships a COLMAP export script), [ViPE](https://research.nvidia.com/labs/toronto-ai/vipe) (NVIDIA, intrinsics + poses + dense metric depth, about 3 to 5 fps), [MegaSaM](https://arxiv.org/pdf/2508.10934v1) (optimisation based, handles dynamic scenes). Then either convert to COLMAP and use the [Blender Photogrammetry Importer](https://github.com/SBCV/Blender-Addon-Photogrammetry-Importer), or write a small script that reads poses and intrinsics into a three.js `PerspectiveCamera` per frame (convert OpenCV axes to three.js, set fov from focal length). I found no ready-made VGGT/MegaSaM to three.js importer, so that script is ours to write. Classic Blender motion tracking works for real footage with good features but fails on blur and AI-generated plates. Scale is ambiguous, so pick a ground plane from the depth output. AI-generated plates often have inconsistent geometry, so solves may be shaky. |
| 3 | **Autodesk Flow Studio (Wonder Dynamics) style tools** | Low effort, but wrong tool for us. | Good for human actor to CG character swaps | Flow Studio tracks the camera and replaces an actor with a CG character, free tier 300 credits, camera track about 7 credits per second of footage [unverified, third-party tracker, Autodesk page not read]. We would need an actor in the plate and a rigged character. Not a fit for procedural explainers. |
| 4 | **AI object insertion** (Aleph "add", Kling O3 elements, Seedance 2.5 `editing` task) | Lowest effort, lowest determinism. | Often good lighting integration, but identity drifts shot to shot and motion is not frame-exact. | Give the model the plate plus a reference image of the creature and ask it to add it, or edit our render (which already contains the creature) onto a generated background. Aleph advertises shadow, reflection and lighting adjustment, but I found no independent test on CG character insertion. |

Takeaway: use option 1 for the first experiments, because it keeps our determinism (frame-exact character animation) and leaves the AI model only a light integration job. Option 2 is the upgrade path for camera moves.

## 5. Recommendation

Two pipelines to try first. No generation has been run; all prices below are from the sources above.

### Pipeline A: "AI render pass" on our existing 3D animation (shortest path to the reference look)

1. Render a 5 s clip from the existing lane at 1080p, re-encode to 24 fps H.264, save `frame0.png`.
2. Frame 0 restyle: Gemini 3 Pro Image (`reapi.image-gen.gemini-3-pro-image`, 2K 16:9) with `image_urls` = [frame0, 1 to 2 style stills]. Prompt: "practical-effects puppet creature, painted silicone and clay skin with fingerprints and tooling marks, warm tungsten key, shallow depth of field, soft film grain, real room background, 35mm". Keep composition, camera and pose. Approve one frame. About $0.10 to $0.30.
3. Video pass, in order, stop at the first one that holds the motion: Wan 2.7 edit-video 720p with `reference_image_url`=approved frame ($0.50), then Kling O3 std edit with start image and reference image ($0.63), then Aleph 2 with `prompt_images` position first (Runway credits, $1.40). Compare the three outputs side by side.
4. If structure drifts in all three, move to Wan VACE depth at 720p ($0.40) for hard depth control and upscale.
5. Total first-round exploration: about $3 to $4 with a few retries, versus Runway-only tests at $1.40 per 5 s attempt.

### Pipeline B: "creature composited into a plate" (for the real-footage look)

1. Get a plate: shoot it or generate a locked-off clip (Wan 2.7 or Seedance image-to-video, camera locked, shallow DOF). Estimate fov and camera height.
2. Render the creature in three.js with a matched static camera, shadow catcher, matched light, bokeh and grain, to an alpha-capable intermediate (PNG sequence or ProRes 4444), composite in ffmpeg.
3. One low-strength integration pass with Luma Ray 3.2 or Ray-2 modify in `adhere` mode with the composited frame 0 as first frame (about 360 credits at 720p for 5 s, or $0.60 with ray-flash-2 under the older price basis). This only unifies light and grain and keeps motion exact.
4. If the shot needs camera movement, add the VGGT / ViPE solve and per-frame three.js camera script (a new module next to `capture.ts`).

### Verdict

Start with Pipeline A because it needs no new code and costs under $4 to decide whether the AI render pass is worth building into the skill. If it works, A becomes a new lane (`lanes/` AI-render pass: render proxy, restyle frame 0, call model, optional ffmpeg upscale). Pipeline B is next because it is the closest to the "puppet in a real room" reference and keeps the animation deterministic.

Open questions to settle with one or two real test calls (all unverified): does Wan 2.7 edit-video keep layout on a procedural 3D clip; does Aleph via OpenRouter accept `video_url` (schema in treg catalog does not show it, review says yes); what is the USD value of a Luma credit on the user's plan.
