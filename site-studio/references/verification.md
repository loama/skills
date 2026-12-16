# A reviewer can say no

A screenshot can establish that a heading is cut off. It cannot establish that the booking works or that a visitor will pay. Keep each kind of evidence separate. Adopt the requested bar before opening the candidates.

## Check the brief first

Review the chosen reference and the preferences the customer stated. Check the first view and at least one decision below it. Compare the section shapes, font sizes, visual hierarchy, motion and density at matching widths. Skip a second style vote when the customer has already decided. An independent reviewer can reject a technical or usability failure within that direction.

## Compare the same moments

Record the build, viewport, font state, motion setting and test data. Follow [the whole visit](whole-visit.md). Keep a full sequence and enlarge the places where your eye stops. Capture the ordinary, awkward and final state. A marketplace cover is usually staged. Compare real rendered pages at the same width, with equally loaded media, in the same part of the task. Avoid asking any reviewer to act on a live purchase button.

When authorized, use fresh reviewers who did not design the variants. Give them neutral labels, the same visitor story and randomized presentation order. Withhold the creator, previous votes and intended design theory. Ask for individual responses before discussion. If a browser badge or a known brand reveals a source, record that. A second review by the author is a self check. Simulated customers cannot represent actual demand.

> You have just arrived here trying to [goal]. Show where you think the offer applies to you, what it costs or commits you to, and what you would do next. Change your mind once. Point to what survives. Mark the first place that feels generic, the first point of uncertainty and anything that stops you. Compare the opening, middle, decision and result on both devices. For each dimension give a preference, tie, neither or insufficient evidence. Identify a visible reason and one change that could reverse your vote.

## Decide separately

1. **Visual craft.** Could the imagery, lettering and structure belong to this particular business with the logo covered? Compare actual line breaks, density, image sequence, crops and the transitions between sections. Inspect the ordinary menu, empty state and close with the same care as the opening.
2. **Interaction.** Can a visitor use it on the first attempt, reverse a choice and regain their place? Look at the moving frames and the settled result. Compare on touch and keyboard. A perfectly static capture says nothing about gesture continuity.
3. **Informed choice.** Can somebody identify the offer and the disqualifying condition? Do they see enough evidence and the full cost before commitment? Does the final result match the last choice? Inspect the resulting artifact or authorized test record.

Use numbers only when requested. With a target of 9 out of 10, require 9 in each dimension and a defensible comparison with a strong peer. A 7 means competent with a conspicuous generic or rough moment. An 8 has a specific point of view but a material deficit beside the peer. A 9 stands beside it throughout with only minor polish remaining. A 10 requires a named improvement on the peer with no consequential regression. Record dissent. Do not average away a failure or award missing evidence a passing mark. A fabricated claim, inaccessible path, lost selection or broken action blocks release regardless of taste.

## When the better motion belongs to the worse choice

Two teams made the same fictional dog salon. Four fresh model reviewers all preferred the movement of the version that drew a blue stroke across the heading and brought in a dog seal when a visit was saved. All four preferred the other version for making the appointment.

See the [ticket and its transition](../assets/ticket.jpg) and the [result on a phone](../assets/hold.jpg). The only opening, price, duration and hold action occupy the same space. One press saves a reversible local hold. In the other version, the visitor pressed a button promising a hold and then had to save it again. A polished animation made the second step feel intentional. It gave the visitor no new choice.

For every confirmation, write down the new fact, risk or decision that appears there. Keep review and consent for payments and consequential changes. If a reversible action asks twice for the same thing, try immediate feedback with a clear way to undo it. Verify the result after revisiting. This comparison gives a design hypothesis. Only evidence from visitors could tell us its effect on appointments.

## Reproduce a defect, then check the fix

* At 320 and 390 pixels open the date selector near the bottom of the screen with a long localized month. Try the last allowed day, an unavailable time and a different party size. Open the keyboard, rotate, dismiss, scroll and return. Check the visible value, the value submitted in a local test and the receipt in the venue time zone. A date without a time must stay on the selected calendar day.
* At an intermediate width and at 200% zoom, try the longest real heading and the most expensive option. Check text wraps, focus, touch targets, sticky navigation and whether the price remains associated with the right choice. Repeat with failed images, a missing font and reduced motion.
* For performance, compare multiple cold loads under the same device and network conditions. Record bytes and the slowest meaningful element. Try the main action during loading. Inspect a trace during scroll and reverse motion. A serialized diagnostic or local load cannot establish field performance.
* For a weak visual decision, name the underlying relationship. A small subject drowned by a busy landscape may need a different shot. A third accent or a longer entrance will not make it legible. Change the shot, compare the same states, then inspect neighbouring sections and the path again.

Keep a short record for each pass. Save the observation, rival explanation, proposed change, before and after evidence, regression check and keep or revert decision. When revisions repeat the same objection, reopen the art direction, content or interaction model. Do not keep changing easing curves.

See [browser checks](review.md) for executable instructions and [outcomes](outcomes.md) for measurement. Deliver the best verified version with its remaining limits, even if a more ambitious build exists privately. A demo, a release candidate and a measured improvement are distinct results.

## Prepare a private comparison

Pair equivalent moments by hand. Avoid matching by scroll percentage when a scene starts earlier on one site. Use the same dimensions, density and loaded state within each pair. Prepare one to five pairs of local images and run `bun /path/to/site-studio/scripts/compare.ts rows.json newDirectory` from the project. Example rows.json follows.

```json
[
  {"moment":"Opening on a phone","a":"one/start.jpg","b":"two/start.jpg"},
  {"moment":"Corrected total on desktop","a":"one/total.jpg","b":"two/total.jpg"}
]
```

Open review.html. The number keys 1 and 2 alternate between versions and 0 restores both. The script randomly assigns one consistent order to the full set. Give authorized reviewers only the review file. Keep key.json, file names and rationales private until verdicts are recorded. The file embeds all pixels. Check for recognizable sources and private information. Never redistribute third party captures without permission. Attribution may be obvious in the content. Record that limitation. Supply separate live tasks and motion evidence.

For more than five pairs keep input A and B in the same order. Pass the original key as a third argument to reuse the mapping. For an opposite viewing order, give the original key plus the word reverse on every batch including the first. Verify both private keys before judging.

```sh
bun /path/to/site-studio/scripts/compare.ts first.json part1
bun /path/to/site-studio/scripts/compare.ts second.json part2 part1/key.json
bun /path/to/site-studio/scripts/compare.ts first.json reverse1 part1/key.json reverse
bun /path/to/site-studio/scripts/compare.ts second.json reverse2 part1/key.json reverse
```

## When confirmation becomes cancellation

A swim booking passed the ordinary journey and automatic accessibility checks. A reviewer tapped the same spot three times with reduced motion enabled. Tap one booked two places. Tap two opened cancellation. Tap three released both places. The status for assistive technology still announced the previous availability.

On a safe test service, capture the center of the commit button after scrolling it into view. Tap that coordinate again twice about 140 ms apart without finding the button again. Verify what happened after every tap and reload. Test normal and reduced motion. A selector that searches for the original label on every press misses the collision.

In this example we separated the cancellation target from the confirmation target and cleared the obsolete status when the view changed. The repeated taps retained the booking at five widths. Deliberate cancellation still worked. Also test a slow response, keyboard repeats and a second tab when applicable. Where a real transaction exists, duplicate protection belongs on the server as well.

## Protect the next deliberate tap

A hotel demo passed the repeated tap check. A separate reviewer opened the plan on a 320 by 568 screen and promptly tapped Download calendar. The first deliberate press produced neither a file nor feedback in four runs. A repeat or the Enter key worked. The new action occupied the same part of the screen as the old one.

Test both intentions. Repeat the old coordinate without looking for a new button. Separately, find the next visible control and use it immediately. Confirm that the first deliberate action works, gives feedback and produces exactly one correct result. Check again after a pause. A broad delay can silently lose input. Prefer separate physical targets, an explicit pending state when needed and duplicate protection at the actual transaction. Inspect each width and the shortest landscape view. Verify that an edit, an export and an accidental cancellation cannot substitute for each other.

## Test the second way in

A guest entered dates through Check dates and got back to Arrival. Starting from Compare rooms, the same calendar looked right but focus fell to the document. Tab took the guest to Close. Test shortcuts, saved drafts and links from inside a dialog. After each return inspect what has focus and where the next key goes. For an interrupted jump, [check the scroll and focus together](movement.md).

Check the space inside a component even when the page itself fits. In [one narrow room comparison](../assets/roomBefore.jpg), the area of the room touched Choose. After dates were set the shorter word Review left a sliver of air. In [the revision](../assets/roomAfter.jpg) both actions use the same width, the description wraps in its own column and the image still identifies the room. Open [the dated version](../assets/roomDated.jpg) alongside it. Cover the two actions and see whether the remaining facts identify which room suits the guest.
