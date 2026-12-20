---
name: spatial-interaction-design
description: Design or review voice, gesture and motion in spatial apps, interactive product pages and onboarding. Use for questions about object placement, feedback, motion timing, recovery, or showing a spatial product in a browser. Draws on 21 Enrico Tartarotti videos.
---

# Spatial interaction design

Pick a task a person can finish. Write the sentence they would use. Name the visible result that would prove it worked. If the task is a review, trace that sentence through the implementation before proposing a change.

See [the video notes](references/video-notes.md) for examples and links to the original moments. The applications below are design judgments. Check them against the product.

## Follow one object

Give the object an identity that survives moving, resizing and switching views. Record its original position, orientation, size, parent and selected state before a change. Decide which properties the command can alter.

For example, after a person puts a clock beside a calendar, "make it bigger" changes the clock. "Move it above the calendar" uses the calendar's frame even if the person turns. "Undo" must return to the prior pose and size, including a previous attachment when still valid. Test a second matching clock. Separate undo, a nudge farther away and a return to a window. If the word "back" could mean several of these, clarify before moving anything. Give automatic recovery one owner so losing tracking cannot open a duplicate.

For "here" or "that wall", document what the app actually knows. Identify the input, coordinate space, target, sample time, validity conditions and fallback. A pointing ray intersecting a tracked wall and the direction someone's head faces can disagree. Mark the candidate, retain the intended sample while speech finishes, and reject it after tracking loss or a change of coordinate system. Never imply that a browser mock has sensed the room.

## Choose the input and feedback

* Let speech handle a compound request. Give the resulting object a direct control for a small correction. Try the common action both ways. Prefer the one with fewer corrections.
* Acknowledge input immediately. Separate what was heard, what is being tried and what actually happened. A listening light cannot also mean "saved". Label the current state and the action a press would take separately.
* Keep the target name visible at decisions. When a reference is ambiguous, ask a short question that distinguishes the candidates. Leave both objects in place.
* Apply reversible local changes promptly. For an external or persistent action, confirm against its result. Bind replies to the request and object so late results cannot steal focus. Offer retry or reversal where possible. Keep private details out of ambient feedback.
* Add a sound only if it helps someone looking elsewhere. Test on mute. Preserve a visible and accessible confirmation.

## Decide what should move

| User question | Response | Failure to check |
| --- | --- | --- |
| Where did it go? | Move the same object between known positions. Preserve nearby landmarks. | A cut looks like a replacement. A long flight makes the person chase it. |
| Did you hear me? | Change the control at once. Keep the final state readable after motion ends. | A pulse implies success while the request is pending. |
| Can I change my mind? | Accept the next input midflight. Retarget from the current visible pose. | Replaying a sequence, queuing taps or jumping back to the start. |
| Do I have to wait again? | Skip ceremony for practiced actions and keyboard shortcuts. | Input waits for decoration, a timer, or a simulated progress bar. |

For a discrete entrance, favor a quick start and a gentle stop. For a visible change of position, use acceleration and deceleration. During continuous manipulation track input directly. Settle only on release. Reserve bounce for a meaningful elastic boundary. Keep the viewpoint still. With reduced motion, show the final state directly with a label or a short fade. Check that the task still makes sense.

## Apply it to the requested work

**Product page.** Start with a concrete claim and show the result in its physical context. Let a visitor change one thing, see its effect and reverse it. Give the demonstration an accessible name. State whether commands are examples, recordings or live input. Use real assets where available. Separate a concept film from a working demonstration. Use an action the visitor can complete today. Verify narrow and wide layouts, touch, keyboard, reduced motion and media failure.

**Product review.** Start with the highest consequence mismatch between intent and outcome. Cite the source revision, file and line, distinguish observed code from a runtime hypothesis, and give the smallest fix and a test. Credit behavior already implemented. Rank a wrong target or false success above a cosmetic change. Reserve physical alignment, comfort and live speech claims for device trials.

## Check the result

Run the first attempt, a rapid repeat, an interruption, a failure and a recovery. Check identity, position and focus after each. Compare first feedback with actual completion. Record measured timings separately from design targets. If the product supports more than one language, repeat with a second language and change the reply wording. State and tests should still agree.
