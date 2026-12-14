# Camera language reference

The shot vocabulary for every CUT header and CUT body. Vocabulary from GenHQ's Camera Language guide (go.genhq.io/camera-language-genhq), rewritten for Seedance prompts.

How to use a term in a prompt: **name it, then describe it physically.** Seedance follows the name *and* the description. "Low angle" alone is weak; "Low angle, camera below his chest looking up, his head against the ceiling beams" is strong. Always say what the camera body is doing, even when it's nothing ("camera still", "locked off").

---

## 1. Pick by intent first

Decide what the cut must make the viewer feel, then reach for the tool. The term is the means, never the point.

| The moment needs… | Reach for |
|---|---|
| Where and when are we | Establishing shot, extreme wide, aerial drone, crane up |
| A person small against their world, alone, outmatched | Extreme wide, high angle, overhead, pull out |
| Power, threat, heroism | Low angle, worm's-eye, knee level, low tracking, orbit |
| Vulnerability, being watched | High angle, overhead, telephoto from far away |
| Trapped, hemmed in, the way out is up | Inside-a-hole shot, worm's-eye, trunk shot |
| Intimacy, emotion, a thought landing | Close-up, medium close-up, slow push in, shallow depth of field |
| One detail that matters | Insert shot, extreme close-up, macro, rack focus to it |
| A relationship between two people | Two shot, over-the-shoulder, shot reverse shot, split diopter |
| Unease, something wrong | Dutch angle, camera roll, dolly zoom, fisheye, worm's-eye |
| Realization, dread, vertigo | Dolly zoom, slow push in, crash zoom |
| Chaos, urgency, realism | Handheld, whip pan, camera shake, snorricam, FPV drone |
| Reveal | Pull out, crane up, tilt up, pedestal up, pan settling on the subject, rack focus |
| Spectacle, the hero moment | Orbit, arc, bullet time, crane, slow motion, speed ramp |
| Suspense the characters don't share | Pass-through, cutaway, insert, deep focus with the threat in the background |
| Memory, dream, altered state | Soft focus, prism reflection, slow motion, tilt-shift |
| Speed | Vehicle tracking, telephoto (feels slow) vs wide-angle (feels fast), FPV, whip pan |
| Iconic image, symbol | Silhouette, profile shot, extreme wide with a lone figure |

---

## 2. Shot size

How much of the subject is in frame. Wide = place, close = feeling.

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Establishing shot | Opens a scene or a new location; the map before the people | Establishing shot, the whole location, people small or absent, camera still |
| Extreme wide shot | Place dominates; a journey, a lone figure vs something enormous | Extreme wide shot, a tiny figure inside a vast landscape |
| Wide shot | Body and setting together; action, entrances, geography | Wide shot, subject head to toe with room around them |
| Full shot | Whole body fills the frame; wardrobe, stance, physical acting | Full shot, head near the top edge, feet near the bottom |
| Medium wide shot | Knees up; body language plus faces | Medium wide shot, framed from the knees up, hands readable |
| Cowboy shot | Mid-thigh up; hands at the hip, standoffs, swagger | Cowboy shot, mid-thigh up, hands and hips in frame |
| Medium shot | Waist up; everyday conversation distance | Medium shot, waist up, eye level |
| Medium close-up | Chest up; face plus posture | Medium close-up, chest up, face sharp, shoulders in frame |
| Close-up | Face fills the frame; every flicker of emotion | Close-up, top of head to chin |
| Extreme close-up | One detail only: eyes, lips, a trigger finger | Extreme close-up, only her eyes fill the frame |

---

## 3. Framing and coverage

Who is in frame, from where, and how cuts relate.

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Single shot | One person, all attention on them | Single, one person alone in frame, nobody enters |
| Two shot | The relationship is the subject | Two shot, both faces readable, equal weight |
| Three shot | A group acting or facing off together | Three shot, three people, all faces readable, nobody cropped |
| Over-the-shoulder | Standard dialogue angle; places us in the conversation | Over-the-shoulder, his shoulder soft in the foreground, her face sharp |
| Point of view (POV) | We become the character's eyes | POV, camera is his eyes, slight walking sway, only his hands visible |
| Insert shot | "Notice this": an object or detail | Insert, tight on the key in the lock, sharp and centred, no faces |
| Master shot | One wide frame holding the whole scene; the anchor coverage cuts back to | Master shot, the whole room and everyone in it, camera still |
| Cutaway | A beat outside the main action: a reaction, a clock, a hand | Cutaway, the wall clock, close, camera still |
| Shot reverse shot | Dialogue traded face to face across two cuts | Two consecutive CUTs: OTS on A, then the matching OTS on B, eyelines matched |
| Crowd shot | Scale, spectacle, being watched | Crowd shot, a mass of people reading as one shape |
| Profile shot | Face as a shape; one eye and the nose line; contemplation, iconography | Profile, seen straight from the side, background soft |
| Three-quarter shot | Classic portrait angle, face ~45° off camera | Three-quarter, face turned 45° from camera, both eyes visible |
| Rear shot | From behind, facing what they face; anticipation, shared view | Rear shot, from behind, back and shoulders low in frame, facing the view |
| Selfie shot | Character films themselves at arm's length; vlog, confession, immediacy | Selfie, she holds the camera at arm's length, face off centre, slight shake |

**Coverage logic inside one prompt:** a multi-cut prompt often runs master or wide → medium → close-up as tension rises, with an insert or cutaway where a detail must land. Shot reverse shot is two CUTs, not one.

---

## 4. Camera angle and height

Where the camera sits relative to the subject's eyes.

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Eye level | Neutral, honest; meeting someone as an equal | Eye level, lens at his eye height, horizon straight |
| Shoulder level | Natural, slightly flattering | Shoulder level, just below the eyes |
| Hip level | Hands, holsters, gestures take the frame | Hip level, camera at the waist, hands and belt in frame |
| Knee level | Small viewpoint; feet and ground action; subject tall | Knee level, camera at knee height looking slightly up |
| Ground level | Feet walk in; the world towers | Ground level, camera resting on the floor, boots in the foreground |
| Low angle | Power, threat, size | Low angle, camera below him looking up, he looms against the sky |
| Worm's-eye view | Extreme low angle; figure looms overhead, ceiling as background | Worm's-eye, camera flat on the floor looking almost straight up |
| High angle | Small, vulnerable, watched | High angle, camera above looking down, the floor fills the background |
| Overhead / bird's-eye | Straight down; patterns, isolation, a god's view | Overhead, camera pointing straight down from directly above |
| Dutch angle | Tilted horizon; unease, chaos, something wrong | Dutch angle, horizon slanted, verticals leaning, held through the shot |

---

## 5. Focus

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Shallow depth of field | Isolates the subject; intimacy; a face in a crowd | Shallow depth of field, eyes pin sharp, background melting to blur |
| Deep focus | Everything sharp; the eye roams; staging in depth | Deep focus, foreground, middle and background all sharp |
| Rack focus | Attention shifts between two subjects; a reveal without a cut | Rack focus, focus starts on her hand, pulls to the man in the doorway over ~2 s |
| Split diopter | Two subjects at very different distances both sharp; tension between them | Split diopter, her face sharp left foreground, him sharp far right, soft seam between |
| Soft focus | Dreamy glow; romance, memory | Soft focus, whole frame slightly soft, highlights glowing |
| Tilt-shift | Thin sharp band; the world looks miniature | Tilt-shift, a thin horizontal band sharp, top and bottom blurred, miniature look |

---

## 6. Lenses

Name the focal length, it's the most reliable way to set perspective.

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Ultra-wide, 14mm | Huge field; faces near the lens stretch, horizon bends | Ultra-wide 14mm, faces close to the lens stretch, horizon bending at the edges |
| Wide-angle, 24mm | Lots of room; space stretched; motion toward camera feels fast | Wide-angle 24mm, the whole room in frame, edges bowing |
| Normal, 50mm | Human-eye perspective; neutral, true faces | Normal 50mm, natural perspective, no distortion |
| Portrait/tele, 85mm | Flattering faces, soft background (classic close-up lens) | 85mm, face compressed and flattering, background soft |
| Telephoto, 200mm | Compresses depth; background pulled close; running toward camera feels like going nowhere | Telephoto 200mm, depth compressed, background pulled close, heavy blur behind |
| Zoom lens | Focal length changes during the shot; Kubrick-style slow reveal | Slow zoom out, the lens widens steadily from a close detail to a painterly wide |
| Anamorphic, 2.39:1 | Big-movie widescreen; oval bokeh, horizontal flares | Anamorphic 2.39:1, oval background blur, long horizontal flares |
| Fisheye, 8mm | Lines bend into curves; disorienting, surreal, a machine's eye | Fisheye 8mm, straight lines curving, centre bulging; face inches from lens for a fisheye close-up |
| Macro | Tiny things huge; razor-thin focus | Macro, a water drop on her eyelash fills the frame, razor-thin focus |

---

## 7. Camera movement

One clear move per cut. Say direction, speed and where it ends.

**Fixed-position moves** (camera stays put, only turns or the lens changes)

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Static shot | Locked frame; let the acting play; tension through stillness | Static, locked off, camera does not move |
| Pan (left/right) | Turning the head; follow or reveal across | Slow pan right, from a fixed spot, settling on the door |
| Whip pan | Snap between two places; energy, comedy | Whip pan, snaps from her to him, blurring between, landing sharp |
| Tilt (up/down) | Nodding; reveals height or scale | Tilt up, from his boots to his face, revealing full height |
| Zoom (in/out) | Lens magnifies, camera fixed; flatter and more artificial than a push | Slow zoom in, lens magnifying, perspective flattening, ending tight on her |
| Crash zoom | Snap zoom; shock, comedy, sudden attention | Crash zoom, snaps from wide to extreme close-up on his eyes in under a second |
| Camera roll | Rotates on the lens axis; world turning, instability | Camera roll, slowly rotating around the lens axis, subject centred |

**The camera body travels**

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Push in (dolly in) | Drawn into a thought or a moment; realization | Slow push in, camera moves forward, ends on a close-up of her face |
| Pull out (dolly out) | Reveals the setting, or leaves someone alone | Pull out, camera moves back, revealing the empty room, ends wide |
| Dolly zoom | Subject same size, background warps; vertigo, dread, realization | Dolly zoom, camera pulls back while the lens zooms in, background stretching behind her |
| Tracking shot | Travels with a moving subject | Tracking, camera alongside him at his pace, same spot in frame |
| Reverse tracking (walk and talk) | Moves backward ahead of the subject walking toward camera | Reverse tracking, camera backs up ahead of them, both facing the lens |
| Low tracking | Tracking near the ground; walking becomes a march | Low tracking, near the ground at walking pace, legs tall in frame |
| Truck / slider | Slides sideways parallel to the action; parallax | Truck right, slides sideways, foreground passing faster than background |
| Pedestal (up/down) | Rises or lowers straight, no tilt | Pedestal up, rises straight up, lens level |
| Arc shot | Circles part way around; tension, showing another side | Arc, circles halfway around her, background sweeping behind |
| Orbit | Full 360° around the subject; the hero shot | Orbit, circles all the way around him, subject centred |
| Boom / crane | Rises or lowers through the air; big reveals, epic scale | Crane up, rises from close on her to a high wide of the square |
| Steadicam | Smooth floating follow anywhere a person walks | Steadicam follow, glides behind her at walking pace, no shake |
| Handheld | Operator-carried, natural shake; raw, urgent, real | Handheld, natural shake and small corrections, loose framing following the action |
| Camera shake | One jolt on an impact on an otherwise steady frame | Camera shake, steady frame jolts hard on the explosion, then settles |
| Snorricam (body mount) | Rig on the actor's chest; they stay fixed, world lurches | Snorricam, camera mounted on his chest facing him, the world lurching behind |
| Aerial / drone | Glides above the world; scale, geography | Aerial drone, glides forward high above the valley, the rider tiny below |
| FPV drone | Racing drone; dives, flips, threads gaps | FPV drone, dives fast through the gap between buildings, horizon tilting |
| Vehicle tracking / chase | Rides with a moving vehicle; speed you feel | Vehicle tracking, rides alongside the car at road level, background streaking |

**Time and the impossible**

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Long take (oner) | No cuts; tension that won't let go | Long take, one continuous shot, no cuts, camera following through the whole scene |
| Slow motion | Time stretched; every detail visible | Slow motion, about quarter speed, every droplet visible |
| Speed ramp | Slow to fast (or reverse) on the hit | Speed ramp, slow motion into the swing, snapping to full speed on impact |
| Time-lapse | Hours in seconds | Time-lapse, locked off wide, clouds and crowds streaking |
| Bullet time | Time nearly frozen while the camera keeps moving | Bullet time, camera orbits while the action hangs mid-motion |
| Earth zoom out | Continuous pull from a detail to the whole city or planet | Earth zoom out, pulls back continuously from her face up through the sky to the city |
| Pass-through | Camera travels through a wall, keyhole or object; hidden paths, danger they can't see | Pass-through, camera moves forward through the keyhole into the room beyond |

---

## 8. Inside-the-object shots

The camera inside or behind something, looking out. The object becomes the point of view.

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Trunk shot | Looking up from inside a trunk, box or crate; viewer is the thing found; those above look powerful or guilty | Trunk shot, camera inside the open trunk looking straight up at three men, sky behind them |
| Inside-the-fridge shot | From inside a fridge, cupboard, oven or safe; the mundane as a reveal | Inside-the-fridge, camera on a shelf between jars, looking out as she opens the door |
| Inside-a-hole shot | Straight up from a pit or well; the rim frames the sky; whoever's at the top holds power | Inside-a-hole, looking straight up at a circle of daylight, figures silhouetted at the rim |
| Hoop-level / target POV | Camera sits at the goal; every approach aimed at the viewer | Hoop-level, camera at the rim as the player drives in and the ball drops through |
| Through a magnifying glass | Inspection made visible; a clue, a flaw, a comic swollen eye | Through a magnifying glass, his eye swells inside the lens, the rest of the frame normal |
| Prism reflection | Prism in front of the lens; rainbow fringes and ghost copies; high, crush, memory | Prism reflection, rainbow fringes and a ghost copy across her face, slow push in |

---

## 9. Light and lens effects

| Term | Reads as / use when | Prompt phrasing |
|---|---|---|
| Silhouette | Shape instead of a person; turns a moment into an icon | Silhouette, pure black against the bright window, only the outline reads |
| Lens flare | Light hits the lens; feels caught, alive, wondrous | Lens flare, the low sun just off frame throws streaks and a soft haze across the lens |

Both fit the default Style Prefix's contre-jour look. Source flares from the sun, sky or windows unless the user's prefix allows practical lights.

---

## 10. Rules for using this in prompts

1. **CUT header = size · angle · lens · movement**, in that order, using the exact terms above: `CUT 2, Medium close-up, low angle, 85mm, slow push in:`. Add framing (OTS, POV, insert, profile) or focus (rack focus, split diopter) when it matters.
2. **Name it, then describe it** in the CUT body: the term plus the physical picture (what's sharp, what's in the foreground, where the camera ends).
3. **One move per cut.** A push in *or* an arc, not both. Combined moves only when it's a named move (dolly zoom, bullet time, crane up with tilt down).
4. **Moves need time.** A 2 to 3 s cut holds a static frame or one simple move. Orbit, crane, dolly zoom, earth zoom, long take want 5 s or more, give them a longer cut or their own prompt.
5. **Motivate it.** Every angle and move answers "why here" from the intent table. If no reason, go static, eye level, 50mm.
6. **Vary between cuts.** Change at least two of size, angle and lens from one cut to the next so the cut reads. Keep the 180° line on dialogue.
7. **AI-native shots are spice.** Pass-through, earth zoom, FPV, bullet time and the inside-the-object shots land hardest once per piece, on the moment that earns them.
8. **The Style Prefix wins on look.** Lens and light effects shape a cut; they never override the global lighting, color or realism rules.
