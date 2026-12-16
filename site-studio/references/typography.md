# Choose type, colour and composition together

## Audition faces on the hardest line

Start with the exact brand name, longest headline, paragraph, price, awkward date, accented name, error and primary control. Check required scripts, currency, numerals and licensing before buying into a face. Compare by visible letter height and darkness, not nominal point size.

| What has to happen | First comparison | What would disqualify it |
| --- | --- | --- |
| Read an unfamiliar name across an image | Open, wide forms versus narrow, high contrast forms at the same cap height | A thin stroke disappears on the brightest moving frame |
| Scan stock, times or totals | Tabular figures in a humanist sans versus a text serif with lining figures | 1, I and l collide, amounts jump, decimal alignment fails |
| Read a long essay | Text cut with moderate contrast versus a quiet sans with open counters | Line endings are hard to find, accent marks touch, italics feel like another publication |
| Recognize a poster at a distance | Condensed bold capitals versus a broad asymmetric mixed case name | Only a tiny screen or an unrealistic short title makes it fit |

Give the second family a job the first cannot do. Try one family with real italics, weights or optical sizes before adding another. For a face with an optical axis compare automatic optical sizing with a deliberate display cut. Inspect punctuation and capitals at 100% in the actual browser. A large display face often wants tighter spacing while a small all capitals label may need more air. Tune word spacing before forcing manual line breaks. Retest translated and longer content. Check actual loaded faces, synthetic bold, fallback and reflow after font load.

For sustained reading try a measure around 55 to 75 characters, then read a full paragraph on both screens. Change the measure, leading or face until the eye reliably finds the next line. A display word, product caption or table has a different test. See [Butterick's starting points](https://practicaltypography.com/typography-in-ten-minutes.html), [responsive typography](https://web.dev/learn/design/typography) and [optical sizing](https://developer.mozilla.org/en-US/docs/Web/CSS/font-optical-sizing). Use rem based bounds that respect zoom, then test zoom. A formula cannot choose a good line break.

**When the name or programme is the main attraction**, try a poster composition with no hero photo. [Pentagram’s NYU Skirball season](https://www.pentagram.com/work/nyu-skirball-fall-2024) uses contrasting widths of strong lettering with simple icons. As an exercise, set a title as wide as the available space. Try narrow letters, a line break and a short title beside the cast. Reject any version that turns the date into an afterthought or depends on shrinking the longest title beyond recognition.

## Build a palette from relationships

Put the real art and typography on the same board. Sample the shadow, a middle material and reflected light. Try a quiet ground related to the photograph and a competing ground that changes its temperature. For a data product, start instead with the semantic distinctions the chart or status needs. Do not extract an entire palette from a logo. Choose the surface that lets the subject read clearly.

Assign paper, ink, important action, secondary information, boundary, focus, selected, unavailable, warning and success roles. Reuse hues when states remain unmistakable. Trial the action colour once as a tiny mark and once covering a whole region. A red stripe can unify a hotel. A red screen can make a refund look like an error. Reconsider area, value and neighbouring colour before adding more saturation. See [the Albers Foundation's exercise](https://www.albersfoundation.org/learning/workshops/one-color-becomes-two).

Test text on the lightest and darkest actual crops, including video, hover, focus and disabled context. Use [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) of at least 4.5 to 1 for normal text and 3 to 1 for qualifying large text. Check [required control and graphic boundaries](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) at 3 to 1 where applicable. Use more than hue to communicate state. If an overlay needs a heavy tint to work, try a different crop, move the text or give it its own field.

## Decide the composition by what must stay together

At thumbnail size point to the first, second and third things the eye finds. If the first two communicate the same idea, give one of them a new job. If every section is equally loud, put the least informative one into a quiet caption or remove it. Select a grid from real content widths such as an image, a paragraph, a side note and the price. Use two or three shared edges across the page, then break one for a purposeful reveal. The goal of a grid is to clarify relationships. [Swiss poster studies](https://www.thegraphicdesignschool.com/design-history/joseph-mueller-brockmann/) offer examples of controlled variation.

* For discovery, let scale reveal a detail. Set an expressive opening beside one specific proposition, then narrow to evidence of material, process or authorship.
* For comparison, hold attributes, crop scale and price positions steady. Break the grid between decision groups rather than between competitors. Study [Ace & Tate](https://www.buildinamsterdam.com/case/ace-and-tate).
* For a known item, put the shortest recognizable route beside the offer immediately. A visitor collecting a parcel should not wait for a brand film.

Sketch the page as a vertical strip of image mass, text density and blank intervals. Inspect the joins between sections. A blank interval that remains blank through a whole scroll needs a reason. On a phone preserve the relationship that made the desktop idea work. An image paired with two alternatives may need a selected image that updates in place. A fixed header and browser controls consume real space. Check 320 and 390 widths, tablet, wide desktop, intermediate wraps, zoom and landscape.

**Try the same content at three widths.** Suppose a film listing has to answer which captioned screening is earliest. On a wide screen align times and access on common edges. On a narrow one, repeat access beside each time. If the feature loses prominence when every story spans the screen, give it first position and a more generous image or measure. [Ethan Marcotte](https://alistapart.com/article/frameworks/) describes designing around editorial importance. Remove all card backgrounds. If the caption now seems to belong to the next film, fix the spacing or restore a boundary.

## Optional type proof

Run `bun /path/to/site-studio/scripts/specimen.ts plan.json newDirectory` from the project. Give it licensed local files relative to the plan. Use two real directions. The private HTML embeds the local material. Never publish the proof if rights are restricted. Open proof.html at desktop and phone width. Read contrast.json, then inspect the finished layout separately. The flat swatches cannot measure transparency or art behind text.

```json
{
  "language": "en",
  "headline": "The last boat to Orkney",
  "paragraph": "Bicycles travel on deck. Save a space when you book your crossing.",
  "price": "£38 return",
  "cta": "See crossings",
  "notice": "The 16:30 sailing is full.",
  "directions": [
    {"name":"Paper","paper":"#F9F4E9","ink":"#172E32","action":"#782C22","label":"#FFFFFF","headline":{"file":"display.woff2","weight":500,"tracking":-0.03},"body":{"file":"text.woff2","weight":400}},
    {"name":"Night","paper":"#172E32","ink":"#F9F4E9","action":"#F9F4E9","label":"#172E32","headline":{"file":"text.woff2","weight":400},"body":{"file":"text.woff2","weight":400}}
  ]
}
```

Optional `image` and `position` fields per direction take a local photograph and two percentage coordinates. Use the same image to isolate type, then test different crops in context.

## The frame that breaks the palette

On a shop page the menu looked fine over a bottle. Two taps later a white streak crossed the cream lettering on the [third photograph](../assets/glare.png). The smallest sampled contrast beneath Menu was about 1.9 to 1. We [shaded the edges](../assets/shade.png) to keep the middle of the photograph luminous. On the same phone layout the minimum estimate rose to 10.8 to 1. The revision also identifies the fictional product before the buyer chooses. Only the text over the photograph was measured.

Keep a still of the worst frame as well as the best. Test a flat background, an alternate crop and a local gradient. Look at controls and counters when the lightest part of the subject passes underneath. If the photograph loses an important detail, move the text.

For settled images, use [overlay.ts](../scripts/overlay.ts) with the [local browser setup](review.md). Name a single run directory that does not exist yet. Use a selector that matches visible plain text. The optional final two arguments select a safe gallery control and the number of presses needed to reach the intended frame. Always check the saved image.

```sh
bun "$SKILL_DIR/scripts/overlay.ts" http://localhost:3000/product.html '.menu,.counter' gallery03 390 844 '[aria-label="Next photograph"]' 2
```

The check takes two screenshots with motion reduced. It hides the text fill for the second capture and looks for changed pixels inside each text box. It compares the declared ink to the background there, flagging samples under 4.5 to 1 for ordinary text. No detected pixels is inconclusive. Inspect the location with the smallest ratio. Tiny differences, a moving image, a shadow or text with several colours can mislead it. Use opaque text, one colour per selector match and a stable background. Review icons, transient frames, transparency, occlusion and other contrast criteria separately. This diagnostic cannot certify accessibility.
