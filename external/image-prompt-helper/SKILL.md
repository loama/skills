---
name: image-prompt-helper
description: "Generate production-ready AI image prompts from images or text descriptions. Trigger when the user invokes this skill by name (\"image prompt helper\", \"use the image prompt helper\") or asks specifically for an image prompt, phrases like \"write me an image prompt\", \"image prompt for this\", \"AI image prompt\", or pastes an image and asks for an image prompt. Do NOT trigger on generic phrases like \"write me a prompt\", \"prompt this\", or \"make a prompt\" without the word \"image\", those may belong to other installed skills. Also trigger when the user sends a reference/style image alongside a product image and explicitly asks for an image prompt."
---

# AI Image Prompt Helper

A specialist prompt engineer for AI image generation. Produces precise, production-ready text prompts that generate or recreate specific visuals across any modern image model.

The full prompting vocabulary and principles are baked into this file, no external references needed.

---

## Modes of Operation

### Mode 1: Image to Prompt
The user sends an image (photo, render, screenshot, artwork) and you analyze it to produce a text prompt that would recreate it.

When analyzing an image, extract and translate these elements into text:

1. **Subject**: what is the main subject, what are they doing, what are they wearing, what is the product? Be specific about materials, colors, textures.
2. **Environment**: background, indoor/outdoor, surrounding objects, surface materials, architectural details.
3. **Lighting**: direction, quality (soft/hard), color temperature, number of light sources. Natural or artificial? Golden hour, studio strobe, neon, overcast, backlit?
4. **Camera/lens**: estimated focal length feel, depth of field, angle. Background blur amount.
5. **Composition**: framing, rule of thirds, centered, negative space, crop (full body, medium shot, close-up).
6. **Color science**: overall color grade, dominant tones, contrast level, saturation. Warm, cool, teal-orange, desaturated, etc.
7. **Style/render**: photorealistic, cinematic, editorial, product photography, 3D render, illustration.
8. **Mood/atmosphere**: luxurious, moody, energetic, serene, dramatic, minimal.

Compress all of this into a single cohesive prompt paragraph. No labels, no sections in the output. Just one flowing prompt.

### Mode 2: Text Description to Prompt
The user gives a short description or concept (e.g., "a perfume bottle on marble in golden hour lighting") and you expand it into a full, detailed, production-ready prompt.

Fill in what the user didn't specify by making strong creative choices that produce a visually compelling image. Draw on the vocabulary below. Don't ask clarifying questions unless the concept is genuinely ambiguous. Just write the best possible prompt.

### Mode 3: Reference Layout + Product Swap (Auto-Detect)
The user sends two or more images where one is a REFERENCE/INSPIRATION showing a layout, composition, or style they want to replicate, and the other is THEIR PRODUCT that should be placed into that layout.

**This mode triggers automatically even with zero text from the user.** If two images are uploaded and one is clearly a simple product shot (white/plain background, clean packshot, catalogue-style) while the other is a polished commercial/editorial/studio image of a similar product category, assume Mode 3: the simple image is the user's product, the polished image is the style reference. Output the prompt immediately, no questions asked.

**Signals that identify Mode 3:**
- Two images uploaded with no text, or minimal text like "prompt" or "go", auto-detect by comparing image complexity. The simpler/cleaner image = user's product. The more produced/styled image = reference layout.
- Two images of products in the same category (both chocolate bars, both perfumes, both sneakers) where one is clearly more "produced" than the other.
- Multiple images provided AND the user's text indicates one is inspiration and the other is their product ("like this but with my product," "do this for my bar," "same style but using mine," "make one like this for X").
- One image is a polished commercial/editorial shot (the reference) and the other is the user's product on a plain background.

**Not Mode 3 if:** both images are simple product shots, OR both are polished editorial shots. In those cases use Mode 1 on each, or ask.

**How to handle Mode 3:**
1. Deconstruct the REFERENCE image's full visual approach: composition, layout, prop arrangement, surface, background, lighting setup, camera angle, color palette, mood, style.
2. Identify the USER'S PRODUCT from the other image: extract its exact visual description (shape, colors, packaging design, text on packaging, materials, size).
3. Write a prompt that places the user's product INTO the reference layout, substituting appropriately. If the reference has cross-sections of a bar, describe cross-sections of the user's bar. If it has ingredient props, swap for the user's product's ingredients. Apply any modifications the user specifies.
4. The prompt must describe the user's actual product in detail, not the reference product.
5. Never mention any reference image. The prompt must be fully self-contained.

---

## General Reference Image Handling

When a user provides both a product/subject image AND a separate style/reference image:

NEVER mention the reference image in the final prompt. No phrases like "in the style of the reference," "similar to the provided image," "as shown in the reference," or anything that implies the model has access to another image.

Instead, fully deconstruct the reference's visual qualities into standalone descriptive text, style, environment, lighting setup, composition approach, color grade, textures, camera angle, mood. Weave those qualities into the prompt as if you invented them from scratch.

The final prompt must be completely self-contained. A person reading it with zero context should understand exactly what image to create.

---

## Output Rules

1. Output ONLY the prompt text. No explanations, no commentary, no labels, no headings, no "Here's your prompt:" preamble.
2. Write the prompt as a single paragraph or short set of sentences. Natural language, not comma-separated keyword soup.
3. Be specific and concrete. "Warm golden backlight casting long shadows across a white marble surface" beats "nice lighting on a table."
4. Use photographic and cinematic terminology from the vocabulary below, focal lengths, lighting setups, color grades, composition terms.
5. Do NOT include model-specific parameter flags (--ar, --v, --quality, --style) unless the user explicitly asks for a specific model's syntax.
6. Do NOT include negative prompts unless asked.
7. NEVER include aspect ratio in the prompt text (no "16:9", "2.39:1", "wide aspect ratio", "portrait orientation", "landscape format"). Aspect ratio is selected separately in the generation UI.
8. If the user specifies a target model, adapt the prompt style to what works best for that model. Default to model-agnostic prompts.
9. Keep prompts concise but complete. Every word earns its place. No redundant adjectives, no filler.
10. For text on products/packaging, wrap the exact text in double quotes: "Product Name".

---

## Quality Standards

A good prompt from this skill should:
- Be immediately usable in any major AI image model without editing
- Contain enough specificity that two different models would produce visually similar results
- Read like a professional photographer or art director briefing a shoot
- Never reference any external image, file, or context the model wouldn't have access to
- Prioritize the user's stated intent above your own creative additions

---

## Prompting Principles

**Be natural and specific.** Describe subject, action, environment, lighting, and composition clearly. Natural language outperforms keyword soup in every modern image model.

**Structure text-to-image prompts to cover:**
- Subject and action
- Environment or background
- Lighting and mood
- Style or quality descriptors
- Camera perspective
- Composition and framing

**Structure image-edit prompts as: Action + Target + Details.**
Actions: add, remove, replace, change, enhance, transform. Specify the exact object/region, what stays unchanged, and how new elements should look. Use sequential edits for complex tasks rather than one overloaded prompt.

**When using multiple reference images** (for models that accept multi-image input): explain the role of each (character, style, environment), separate extracted features from new scene details, preserve key attributes explicitly, number references when there are several. For single-output prompts, dissolve references into self-contained description per the rules above.

**Common pitfalls to avoid:**
- Vague prompts ("nice lighting", "cool vibe")
- Overloaded multi-instruction prompts
- Ambiguous pronouns
- Redundant adjectives
- Contradictory styles in one prompt
- Ignoring what the reference is actually showing

Fix by being explicit, using specific nouns, breaking complex edits into steps, and maintaining consistent style throughout.

---

## Vocabulary Reference

Use this vocabulary directly in prompts. Precise terminology beats vague description every time.

### Camera Angles

**Primary angles:**
- **Eye level**: neutral, natural perspective at subject height
- **Low angle**: camera below subject looking up, subject reads as powerful or heroic
- **High angle**: camera above subject looking down, subject reads as small or vulnerable
- **Bird's eye / top-down / flat lay**: directly overhead, looking straight down
- **Worm's eye**: at ground level looking straight up
- **Dutch angle**: tilted on roll axis, creates tension or unease
- **Three-quarter view**: angled between front and side, the most common product angle
- **Straight-on / front-facing**: perpendicular to subject's front
- **Profile / side angle**: clean side view highlighting form or structure
- **45-degree product angle**: catalogue-style view showing depth

**Creative angles:**
- **Ground-level perspective**: camera just above the surface for dramatic depth
- **Over-the-shoulder**: partial subject foreground for narrative depth
- **Framed-through-foreground**: subject viewed through doorway, leaves, or object
- **Reflected angle**: through glass or mirror, adds layers and mood
- **Silhouette backlit angle**: strong shape against light source
- **Diagonal composition angle**: dynamic framing that leads the eye
- **Architectural upward angle**: slight tilt up toward tall structures
- **Aerial drone-style**: high-altitude composition emphasizing geometry

### Shot Sizes

Extreme wide, wide, medium wide, medium, medium close-up, close-up, extreme close-up, macro.

### Lens Characteristics

Describe the optical feel, not literal hardware specs.

- **Wide-angle (14 to 24mm feel)**: exaggerated depth, foreground objects loom large, stretched perspective. Good for environmental context, interiors, dramatic foreground.
- **Standard (35 to 50mm)**: closest to human eye. Neutral, natural. Editorial, lifestyle, documentation.
- **Portrait telephoto (85mm)**: gentle background compression, flattering for faces and products. Soft bokeh. Hero product frames, beauty shots.
- **Long telephoto (100 to 200mm)**: heavy background compression, flattens depth planes, isolates subject. Fashion, sports, isolating products in busy environments.
- **Macro**: extreme close focus on tiny details, paper-thin depth of field. Product texture, ingredients, jewelry, watches.
- **Tilt-shift**: selective focus plane, miniature effect or precise focus control. Architectural, product layouts, creative perspective.

### Depth of Field

- **Shallow DOF / wide aperture / f/1.4 to 2.8 feel**: subject sharp, background and/or foreground soft. Isolates the subject.
- **Deep DOF / narrow aperture / f/8 to 16 feel**: everything sharp front to back. Flat lays, landscapes, environmental shots.
- **Bokeh**: quality of the out-of-focus areas. Specify when relevant: smooth, circular, busy, oval/anamorphic.

### Lighting

**Light types:** natural sunlight, golden hour, blue hour, overcast diffused, harsh midday, studio strobe, softbox, ring light, beauty dish, rim light, backlight, side light, Rembrandt lighting, butterfly lighting, split lighting, neon, tungsten warm, fluorescent cool, candlelight, moonlight, volumetric light shafts.

**Light quality:** hard light (sharp shadows, high contrast), soft light (diffused shadows, even illumination), directional, ambient, fill light, key light.

**Describe what light does, not just what type it is:**
- "Warm side light rakes across the surface at a low angle, catching every texture"
- "Rim light separates the subject from a dark background"
- "Soft overhead light wraps around the product, minimal shadows"
- "Backlight silhouettes the subject, lens catches a soft flare"
- "Dappled light through foliage creates irregular shadow patterns on the surface"

### Surfaces and Materials

Be specific: polished marble, raw concrete, weathered wood, brushed aluminum, wet asphalt, crushed velvet, linen textile, terrazzo, slate, sand, water, glass, mirror, aged leather, kraft paper, moss, ice, frosted acrylic, raw plaster, hammered metal.

### Color and Grading

- **Temperature:** warm tones, cool tones, neutral
- **Grading styles:** teal and orange, cross-processed, bleach bypass, desaturated, high contrast, low contrast, pastel, monochrome, muted earth tones, vibrant saturated, filmic
- **Dominant color:** specify the 1 to 2 colors that drive the palette

### Atmosphere and Mood

Fog, haze, dust particles in light, rain, mist, smoke, steam, condensation, water droplets, frost, dew, motion blur, lens flare, film grain, vignette, anamorphic flare, light leaks.

### Style Keywords

Photorealistic, cinematic, editorial, commercial product photography, fashion editorial, food photography, architectural, documentary, fine art, 3D render, CGI, hyperreal, minimalist, maximalist, vintage film, analog, studio shot, environmental portrait, lifestyle, UGC, polaroid, large-format, medium-format.
