# Running on OpenRouter

Check the [video API](https://openrouter.ai/docs/guides/overview/multimodal/video-generation) and [live catalog](https://openrouter.ai/api/v1/videos/models) before spending. Find `meta/muse-video-2` by exact ID. Verify duration, aspect ratio, resolution, audio and input modalities. If access is uncertain, check the authenticated model endpoints before submitting. A provider restriction needs its owner's decision.

Calculate the quote from `pricing_skus`. Multiply output seconds by the matching resolution's per-second rate and add applicable input charges. For example, at $0.08 per output second and no input charge, 15 seconds costs $1.20. Price any authorized retries separately. A budget ceiling alone does not grant retries.

For the first example, the body for `POST https://openrouter.ai/api/v1/videos` would be:

```json
{
  "model": "meta/muse-video-2",
  "duration": 8,
  "resolution": "720p",
  "aspect_ratio": "9:16",
  "generate_audio": true,
  "prompt": "<replace with the complete timed scene>"
}
```

For an approved likeness, add an `input_references` array with an entry shaped like `{"type":"image_url","image_url":{"url":"data:image/jpeg;base64,<encoded JPEG>"}}`. In the prompt, identify the person from `@Image1`. The [Muse reference tags](https://dev.meta.ai/docs/muse-video) are case-sensitive and numbered by media type starting at 1. Include only tags for attached inputs. Inline images still go to the provider, so check that its data policy fits the approved use. This guides appearance without forcing the opening composition. Check model support before using any first or last frame controls.

Read credentials from the environment, send bearer auth only to the API origin and keep request bodies, inline media, credentials and signed URLs out of logs. Store the prompt separately from the image. Submit once per authorized attempt. Save the returned job ID and poll that job with GET. An uncertain submission is a reason to check job history before doing anything else.

Download the completed media privately. Record the reported charge from `usage.cost` separately from the quote. Inspect the streams with `ffprobe -v error -show_streams -show_format clip.mp4`. Check the full decode with `ffmpeg -v error -xerror -i clip.mp4 -map 0:v:0 -map 0:a:0 -f null -` for spoken clips. A clean decode still requires listening and visual review.
