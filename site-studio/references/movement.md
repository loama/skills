# Design what changes

## Give the business a verb

Try one action from the subject. A printer registers two inks. A touring company unfolds a map. A service desk finds a slot. Draw the start, the event, the intermediate frame and the settled result. Decide which element should remain still so the user can follow. Use expressive motion where it explains this particular offer, and quieter feedback on repeated controls. [IBM's motion guide](https://www.ibm.com/design/language/animation/overview/) separates these jobs.

Use the same verb for one larger scene and one small detail. A card press might bring a second printed colour into alignment while a longer scroll reveals how the layers combine. Do not animate every noun. Ask what is lost if the movement is disabled. A brand film can earn its place by establishing atmosphere, but the visitor must still be able to act.

## Verify the handoff

For a demonstration, reuse the space the customer liked in the reference. Design the movement around the product’s input and result. Read the [worked examples](direction.md). Check a timed sequence just before, at and after each change in meaning. A valid start frame and end frame can conceal a gap between curves or a caption that runs ahead of the event. Give controls, labels and graphics a common clock, and provide a stable reading state.

## Score the journey

| Moment | First experiment | Reject when |
| --- | --- | --- |
| Arrival | Render the offer immediately. Let one environmental element develop or settle. | A returning buyer waits for a reveal or a blank mask. |
| Hover and focus | Move a control in the same direction as its result. Make the keyboard state as legible as the pointer state. | Text reflows, the hit area runs away, or touch needs two taps. |
| Navigation | Compare a persistent header with a compact one that returns on upward intent. Use native smooth anchor travel with a matching scroll offset. | An anchor or focused field sits behind the header. |
| Scroll | Let a tightly framed subject expand while a useful control remains reachable. Map travel between two measured landmarks. | Wheel input is hijacked, a portrait is cut off, or a phone spends a screen waiting. |
| Disclosure | Reveal the answer from its heading. Move the indicator with it. Animate closing and reversal. | A second press restarts from an endpoint or hidden links remain focusable. |
| Choice | Keep the chosen object in place while price, availability and the review update together. | Several values disagree or motion hides the new total. |
| Exit | Return focus to the trigger and preserve the draft. | Closing jumps the page or cancels an unrelated action. |

Try a pinned scene against a simpler cut. Scrub at the first pixel, halfway and the last pixel. Test a fling, reverse, reload in the middle and resize during the pin. Pin only while the scene is explaining something. Keep normal scrolling, content and keyboard order intact. If a static instruction solves the same problem faster in a repeated workflow, use it.

**Let the viewer control a comparison.** In a [study of trend graphics](https://www.microsoft.com/en-us/research/publication/effectiveness-of-animation-in-trend-visualization/), people analyzing data were faster and more accurate with separate static plots than with animation. That result applies to the tested task. If a buyer must compare several rates, keep the values together. A transition can still explain which rate changed when they moved the date.

## Implement continuity

Start with CSS transitions on transform and opacity. Anchor a menu at the trigger edge, accounting for a menu that opens upwards. As working starting points, try 100 to 160 ms for a press, 150 to 250 ms for a choice and 200 to 500 ms for a drawer. For direct UI feedback try `cubic-bezier(.23,1,.32,1)` out. For a sheet try `cubic-bezier(.32,.72,0,1)`. These are trials. View at actual device speed. Compare the next action with and without the delay. [Emil Kowalski](https://emilkowal.ski/ui/good-vs-great-animations) demonstrates origin and easing choices.

Keep a disclosure mounted through its exit. A grid row from 0fr to 1fr with a child of minimum height zero and clipped overflow allows a content driven height. Keep the controlling button, expanded state, inertness and focus synchronized. On interruption reverse from the current state. Test with multiple paragraphs, keyboard and reduced motion. For a native dialog, use a real modal focus boundary and animate its close before final removal. Retain escape and a visible close action.

Use time based motion for feedback, scroll distance for position, and springs for gestures with momentum. Do not stack a slow reveal onto scrolling that already controls progress. Prefer compositor friendly transforms. Limit costly filters and large repaints. Pause offscreen loops. For shared content, use one state source for drawing, displayed numbers and exported values.

**Choose while the picture is moving.** On a print carousel the caption switched to Flora at £45 while Phase at £80 still filled the frame. Reverse the slide and press the price action on either side of the change. Does the estimate match the visible work? Keep the label, image, price and action together. For a wipe, try changing them where the new work becomes dominant. For a slow image, wait for the intended picture to decode or show the correct fallback. A quick reversal must discard a stale load.

**Turn the phone with the panel open.** On a coaching site the header stopped sticking in landscape. Closing the enquiry restored keyboard focus to a button more than a screen above the viewport. Try the same correction with the software keyboard open. Confirm that the focused control is still visible and usable.

## Verify the movement, not the declaration

Record open, interrupt at halfway, close, reopen and complete. Compare frame positions and focus, then use an actual keyboard and tap path. Film the scroll from the preceding section through release and confirm the footprint remains stable. Observe dropped frames under load. A CSS rule or a count of active animations cannot show quality.

With reduced motion, skip travel, pins, parallax, automatic background film and smooth scrolling. Preserve state, order and proof. Sustained automatic movement alongside other content needs an effective pause, stop or hide mechanism where [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) applies. Avoid every entry depending on JavaScript. No visitor should be stranded looking at an invisible page.

## Trace a disclosure

For a simple button with `aria-expanded` and an initially closed answer, use the local [reversal probe](../scripts/reversal.ts). It taps twice, waits for closing, opens with Enter and samples geometry in both motion settings. Use a safe fixture with local assets.

```sh
bun /path/to/site-studio/scripts/reversal.ts ./index.html '#hours' '#answer' newDirectory 90
```

Check the actual click times in the JSON. If the second tap landed after the motion ended, shorten the interval or test by hand. Compare the height, position, transform and opacity immediately around reversal. Choose the moving wrapper as the panel. The probe checks simple visibility and the expanded state, blocks outside requests and expects settlement within 800 ms. Other controls, long transitions, masked content and focus inside nested panels need a dedicated test. Inspect the result visually. This diagnostic cannot measure production frame rate.

## Test the panel itself

A print shop prototype rotated the plus sign in its paper guide. The answer jumped to its final height on both opening and closing. The old check confirmed that the button worked. It missed the missing motion.

For an ordinary details element, [measure the panel](../scripts/disclosure.ts) on a local page. Give it a unique trigger, the enclosing details element, a new folder and a viewport width. For a button with aria expanded, use the button selector and the moving wrapper instead. Test the exact width where you noticed a jump. This test assumes an in place disclosure that settles within 950 ms.

```sh
bun /path/to/site-studio/scripts/disclosure.ts ./index.html '#paper summary' '#paper' audit01 390
```

Look at the first and last states and the steps between them. The program checks for intermediate height, opacity or transform values in each direction and checks for travel under reduced motion. A height of zero followed by full height is just two states. A trigger rotation does not count. A slow test machine, motion on a descendant, late font changes or a clip path can fool this probe. Check the traces and watch the actual transition. For floating overlays that remain full height, use the reversal probe or a test of the actual transition. Test the first, longest and final answer and repeat the quickest reversal on a phone.

## When the screen goes blank on the way down

One hotel looked fine at the top and at Rooms. During travel a reviewer saw the sticky header floating above an empty page. Waiting longer at the destination hid the issue. We recorded the frames between the click and arrival, sampled the header position and compared the same trip with an expensive effect disabled. Removing the water effect alone did little. The largest difference came from changing rendering paths in the test browser.

Check an ordinary scroll, the long jump and the same jump interrupted by a second action. Look for an empty viewport between two attractive sections. Preserve page content while animating smaller layers. Keep the final destination and keyboard focus correct. Test a slower device and a different rendering engine before blaming a specific shader. A headless recording can reveal a problem. It cannot certify smoothness on the actual device.

## When pressing Tab finishes a cancelled scroll

At a hotel, a visitor chose Rooms and changed their mind halfway down. The wheel stopped the movement. Pressing Tab then sent them more than a screen away. The code had already focused Rooms and written its destination into history. Opening the planner halfway and dismissing it caused a similar jump.

For custom anchor travel, keep the current control usable while moving. On arrival update focus and the destination together. If a gesture, key or dialog interrupts, cancel the pending change. Check the browser Back button after both paths. Compare with native scrolling before keeping the extra code.

To reproduce the keyboard test on a local server, use [travel.ts](../scripts/travel.ts) with the [browser setup](review.md). Choose a visible anchor leading well below the fold. Use a fresh directory.

```sh
bun "$SKILL_DIR/scripts/travel.ts" http://localhost:3000/ 'header a[href="#rooms"]' travel01 180
```

The test clicks a link in Chromium at 1440 by 900, waits the requested milliseconds, interrupts with an upward wheel gesture, then presses Tab after the scroll settles. It also checks uninterrupted travel and reduced motion. Read the recorded positions, timing, fragment and focus. A large jump asks for inspection. The next valid control may really be off screen. If the trip has barely started or the target is already visible, change the delay and repeat. Keep inconclusive runs. The visibility check uses geometry. Inspect obstructions, history and the phone journey yourself.

## When the correct button shows the wrong side

In a room detail view, Photograph was selected. The image had loaded, the layout fit and the selected state was correct. WebKit showed [a backwards floor plan](../assets/mirror.jpg). The room was on the other side of a rotating card. The text at the bottom of the drawing gave it away.

We replaced the rotation with a short slide and fade between [the room](../assets/arch.jpg) and [the drawing](../assets/plan.jpg). Each face now has an explicit hidden state. The room returned intact after three quick changes. A small reduction in spectacle was worth getting the right picture on both engines.

For a flip, mask, blend or nested transform, compare the pixels with the selected label. Inspect each side at rest and interrupt a reversal. Check a detail that would expose a mirror image, such as a label on a bottle or a door opening on a plan. Repeat with motion reduced. An accessibility tree can report the intended state while the compositor shows something else.
