# Shot file reference

One TOML file per shot or sequence, in the project's `shots/` folder. The same file builds the scene, the check frames, the reference video and the prompt skeleton. Edit the file, rebuild (a few seconds).

Units: metres, seconds, Z up. Compass headings and bearings: 0 = north (+Y), 90 = east (+X). Frame 1 is t = 0. A shot covers `[start, end)` so cuts land on exact frames.

## Top level

| Key | Meaning |
|---|---|
| `name` | Output folder name: everything goes to `output/<name>/` in the project |
| `brief` | The paragraph the shot was built from (kept for the record) |
| `fps` | Default 24 |
| `aspect` | `"16:9"`, `"2.39:1"`, `"9:16"`, `"4:5"`, `"1:1"`, or any `"w:h"` |
| `sensor` | `"full_frame"` (36 mm) or `"super35"` (24.89 mm). Per shot override allowed |
| `fstop` | Default aperture for every shot (1.4, 2, 2.8, 4, 5.6, 8, 11). Built at f/2.8 when left out, and then not named in the prompt |
| `look` | Lens and look in words, goes at the end of the prompt (bokeh, grain, light) |
| `style` | Optional extra style line for the prompt |
| `check_at` | Extra moments in seconds that must be on the contact sheets, for example `[7.4, 8.0]` for a handover |

## Place

```toml
[place]
kit = "street"            # ground, street, corridor, room, hall, stairs, vehicle_interior
describe = "a quiet side street at dusk"   # prompt text for the grey set
ref = "street.png"        # optional location reference image
```

Kit parameters (all optional): `ground(size, joints, scatter, clear, shade)` (`shade = 0.66` makes the ground pale sand; people and wheels stand on its top, so lay roads on it as `[[set]]` boxes only 1 cm thick near the action and never as raised slabs), `street(length, road, sidewalk, blocks, lamps, parked, dashes, seed)`, `corridor(length, width, height, doors, ends, lights)`, `room(width, depth, height, open=["south"], door, window, furniture="table"|"sofa"|"desk"|"none", ceiling)`, `hall(width, depth, height, columns, spacing, balcony, joints)`, `stairs(steps, rise, run, width, landing, walls)`, `vehicle_interior(road, length)`.

Named spots per kit can be used wherever a position is expected (`at = "driver"`): street `road, west_walk, east_walk`; corridor `south_end, north_end, middle`; room `centre, door, window, table_south, table_north`; hall `centre, entrance, far_end`; stairs `bottom, top, mid`; vehicle_interior `driver, passenger, rear_left, rear_right, dash_cam, back_seat_cam` (use pills about 0.85 m tall on seats).

Where things are in each kit. Sizes are the defaults; `run.check` returns every named spot with its coordinates, and `plan.png` shows the set, so check before placing people:

| Kit | Layout |
|---|---|
| `ground` | Open ground 80 m square centred on the origin, coarse grey masses around a clear centre of 12 m |
| `street` | Runs along Y, 80 m long, centred on the origin. Road from x = -3.5 to 3.5, pavements out to x = -6.1 and 6.1 (0.15 m up), buildings beyond. `east_walk` is [4.8, 0], `west_walk` [-4.8, 0] |
| `corridor` | Runs along Y, 24 m long and 2.4 m wide, centred on the origin. `south_end` [0, -11], `north_end` [0, 11] |
| `room` | 6 m wide (X), 5 m deep (Y), centred on the origin. Door in the north wall, window in the east wall |
| `hall` | 22 m wide (X), 36 m deep (Y), 8 m high, centred on the origin. Two rows of columns at x = -5.5 and 5.5, every 6 m from y = -15 to 15. Doorway in the south wall at x = 0. `entrance` [0, -16.5], `far_end` [0, 16.5] |
| `stairs` | One flight rising along +Y from y = 0, 3 m wide, 16 steps. `bottom` [0, -1.5], `top` above the last step |
| `vehicle_interior` | A parked car cabin pointing +Y at the origin, for shots inside a car that does not move |

Extra grey set pieces, any number:

```toml
[[set]]
box = [1.0, 2.4, 0.9]     # or cyl = [dx, dy, height]
at = [5.5, -10.0, 0.15]   # x, y, base height
shade = 0.4               # grey 0..1
yaw = 0
[[set]]
kit = "room"              # a second kit, shifted
at = [12, 0]
```

## Cast

```toml
[[cast]]
id = "anna"                    # pill by default
color = "red"                  # one colour per character, the stripes are always black
height = 1.75
role = "a woman in her thirties in a dark red coat"   # prompt text
ref = "anna.png"               # reference image, becomes @ImageN
path = [
  {t = 0.0, at = [4.8, -4.0]},
  {t = 6.2, at = [4.8, 4.3], face = "ben"},   # face applies from this key until the next key that sets it
  {t = 10.0, at = [4.8, 4.3], face = "ben"},
]
```

- A pill only slides and turns. Height on the ground is automatic (stairs, kerbs); give `[x, y, z]` to force it.
- No `path`: use `at = [x, y]` and `face`.
- `name = "the night porter"`: what the prompt calls this character or prop. Without it the prompt uses the id ("Anna", "the suitcase"), so give people and props an id that reads well, or a `name`.
- `face`: a compass number, a cast id (tracks them), an `[x, y]` point, or leave out to face along travel.
- Two equal consecutive positions make a natural stop. `jump = true` on a key teleports (for a time jump across a cut).
- `enter` / `exit`: seconds when the stand-in exists.
- `hide = [[6.0, 8.5]]`: extra windows when the stand-in is not there (a car body hidden for an interior shot, with the driver pill attached to it).
- Colours: red, orange, yellow, lime, green, cyan, blue, purple, magenta, pink, white, black. A vehicle or prop can also be `charcoal` (dark grey), for something that should read as a dark object and not take a pill colour.
- `group = "police officers"`: several of one kind share a colour and get one line in the prompt. Works for pills, props and vehicles. Main characters keep a colour each.

A crowd, generated (everyone moves from frame 1 at their own pace, with their own pauses):

```toml
[[crowd]]
id = "shopper"
group = "night market shoppers"
color = "magenta"
count = 14
area = [32.0, 60.2, 128.0, 73.9]        # x0, y0, x1, y1
role = "people at a night market"
clear = {from = [40.0, 67.0], to = [120.0, 67.0], t = [10.1, 12.95], radius = 3.4}   # dive out of a car's line
# scatter = {t = 6.0, from = [x, y], radius = 8.0, speed = 4.5}                      # run from a point
```

Arms and guns, aimed over time (`lib/pill_blockout/arms.py`). A rigid rod from the shoulder in the pill's colour with a gun block at its end; it only aims, no other body motion:

```toml
arms = [
  {hand = "right", gun = "pistol", aim = [{t = 0.0, at = "guard"}, {t = 13.3, at = "driver", turn = 0.5}]},
  {hand = "left", gun = "pistol", aim = [{t = 0.0, at = "boss"}]},
]
```

- `at`: a cast id (chest height) or `[x, y, z]`. `turn`: seconds the swing takes (default 0.35). Guns: pistol, revolver, smg, rifle, shotgun. Optional `color` (gun, default black; a slide plus a raked grip), `length`, `shoulder`, `gun_size`.
- Turn the pill with a `face` key at the same time as a big swing, or the rod points through the body. The prompt writer describes each hand and its swings.
- `gun = "none"` gives a bare arm (the second hand on a long gun). Guns also include `machine_gun`. `at = "ahead"` points along the body, `at = "raised"` up at the sky.
- More arm keys: `show = [t0, t1]` (the arm and gun exist only in that window), `support = 1` (this hand holds the fore-end of arm 1's gun, for a two-handed long gun), `shoulder_out = 0.17` (metres from the centre line to the shoulder; raise it to hold a gun outside a car door), `shoulder = 0.70` (shoulder height as a fraction of the pill), `length = 0.62` (arm length in metres), `grip_size`.
- Hands and free poses: `gun = "hand"` ends the rod in a small block in the pill's colour, the hand. A key can aim in the body's own frame instead of at a target: `at = {dir = [right, forward, up]}` (right is mirrored for the left hand, so one key serves both arms): `[0.08, 0.1, -1]` hangs at the side, `[1, 0, 0.15]` is out wide, `[-0.12, 1, 0]` reaches forward to a keyboard. These follow the body when it turns, sits, leans or lies down, and the shoulders follow a lying body too. Aim at a prop's id to put the hands on it while it moves. Add `reach = true` to the arm so the rod stops on the prop and does not pass through it (`reach_stop = 0.06` metres short of its centre). A tool carried by one person (a leaf blower, a bag) hangs at one side of the body with that side's arm on it, never centred at the hips.
- An arm with an elbow: `elbow = true` on the arm builds it from two rods, upper arm and forearm, that meet at an elbow, and the gun or hand follows the forearm. A key can carry `bend = 0.9`: the hand sits at that share of the arm's full length from the shoulder, so the elbow shows (1 is a straight arm, 0.6 a hand drawn in to the face; with `reach = true` the arm bends by itself as the hand lands on its target). `elbow_dir = [right, back, up]` in the body's frame says which way the elbow points (default `[0.5, -0.65, -0.55]`: out, back and down). Use elbows when a hand works near the body or the face, or when the arm is seen close up.
- Sitting, standing up and lying down for a pill that is not in a vehicle: give the person a `mark` (a tiny `kind = "box"`, `set_piece = true` with the person's `path`) and attach the pill to it with `attach = {to = "mark", rise = [...], lean = [...]}`. `rise` about -0.45 sinks a standing pill to seated head height behind a desk, `lean` -90 with `rise` 0.21 lays it on its back with the head away from where it faces. Anything worn (headphones, a hat) attaches to the pill itself and then leans and lies down with it.
- A turning head: `look = [{t = 0.0, at = "ahead"}, {t = 1.3, at = "boss", turn = 0.3}]` splits the top of the pill off as a head (from 77 % of its height) that turns on its own, at most 85 degrees off the body; body and arms stay put, and the shoulders sit at 70 % so the arms never join the head. Needs a standing-height pill. A look key can also carry `tilt = 30`: the head tips up that many degrees (negative tips it down), eased over the key's `turn`, for someone looking up at a ceiling. A lying pill turns and tips its head the same way: on a face-down pill a look to one side rolls the face to that side, and `tilt = 50` lifts the chin off the ground toward a low camera past the top of the head.
- A checkerboard floor for perspective: `checker = {square = 2.0, area = [x0, y0, x1, y1], shades = [0.36, 0.25]}` (or `checker = true`) under `[place]`. Use it on an empty set, and say in the prompt that no checkerboard ground appears.

Props and vehicles:

```toml
[[cast]]
id = "case"
kind = "box"                   # box, sphere, cylinder, vehicle
color = "yellow"
size = [0.14, 0.44, 0.32]      # x, y (front to back), z
carry = [{who = "kai", t = [0.0, 9.5], offset = [0.34, 0.0, 0.5]}]   # right, forward, up
path = [{t = 10.1, at = [2.45, 1.35, 0.0]}, {t = 11.2, at = [4.15, 3.05, 0.0]}]   # between carries
```

- `carry`: inside a carry window the prop sits at the carrier's hand, `offset` metres right, forward and up from the carrier's feet, and turns with them. Between two windows, and before or after them, it travels by itself in a line through its `path` keys: from the hand at the end of one window, through the keys, to the hand at the start of the next. So a throw or a slide across a table needs only the keys in between, and a direct handover needs none. `at` in a path key is `[x, y, z]` with z the base of the box.
- `attach = {to = "pickup", offset = [0, -0.9, 0.78]}` rides with a parent for the whole sequence.
- `kind = "vehicle"`: an open cabin people sit in (bonnet, doors, pillars, roof, dark seats, steering wheel, no glass) with a white nose marking the front, on four round wheels that roll with the distance driven and steer at the front (into a bend, against the slide in a drift). `style = "car"` (default) or `"truck"` (cab at the front of a cargo box). `open = true` gives a flat bed with no cab, `cabin = false` a solid block (tank, wreck); neither has seats.
- `convertible = true` (or `roof = false`) on a car: top down, no roof and no side pillars, only the windscreen frame.
- `tinted = true`: dark glass closes every window, so whoever is inside is not seen from outside. Use it when a driver must stay hidden until they step out.
- `door_style = "scissor"` or `"butterfly"` with `door`: the open door is the whole door, window and all, swung up on its front hinge. `scissor` stands almost straight up and leans out a little; `butterfly` goes up and out on a diagonal, like a raised wing seen from the front. Match the reference car. Without it the open door is a short upright panel beside the windscreen pillar. Someone walking away from a raised door needs room to get round it: half a metre more for a scissor door, a metre more for a butterfly door.
- `nose = false`: leaves out the white block that marks the front, for a vehicle whose shape already shows which end is the front. The prompt then drops the line about the white block.
- The body dives under braking and leans in a bend only as far as its springs allow, so it never goes through the ground, and the wheels stay on the ground while it does. Parts attached under the body (a splitter, a bumper) go no lower than 0.18 m, the underside of the body.
- `door = "driver"` (or `"passenger"`): that front door stands open, swung up beside the windscreen pillar, and the doorway is clear. A vehicle is one shape for the whole sequence, so for a door that opens on a cut, use two vehicles in the same place: the closed one with `hide = [[t0, t1]]` over the shots where the open one (`enter = t0`, `same_as` not needed) is seen.
- A moving piece of set (a bascule bridge leaf, a gate, a ramp): `kind = "box"`, `set_piece = true` (grey like the set, left out of the colour key) and `hinge = {at = [x, y, z], face = 90, pitch = [{t = 0.0, deg = 0}, {t = "getaway.20-0.8", deg = 11}]}`: `at` is the middle of the hinge edge on its top surface, the box (`size = [width, length, thickness]`) extends from it toward `face`, and `deg` lifts the far end, eased between keys. A vehicle driving up it needs `[x, y, z]` keys on its surface (z = distance from the hinge times tan of the angle), with the leaf at its final angle by then.
- People in a vehicle: `attach = {to = "car", seat = "driver"}` puts a pill on a seat (`driver`, `passenger`, `rear_left`, `rear_right`; a truck has the front two) and sets its height for sitting. Every moving vehicle gets a driver, in a colour different from the vehicle. The shapes are in `lib/pill_blockout/vehicle.py`.

Moving while attached. A pill is a person, so when it turns, stands or leans in its seat it has to stay where a body could be: never through the seat back, a door or the roof, never floating above the seat. These keys go inside `attach` and are eased between their times (`t` takes `"id.N"` times too):

| Attach key | Meaning |
|---|---|
| `face = 180` or `face = [{t = 0.0, deg = 0}, {t = 4.0, deg = 180}]` | Facing relative to the vehicle (0 = forward). A list turns the pill in its seat over time |
| `rise = [{t = 3.0, z = 0.0}, {t = 3.6, z = 0.3}]` | Metres up out of the seat (kneeling up, standing in an open car) |
| `slide = [{t, y}]` | Metres forward (+) along the vehicle, for example off the seat back before turning round |
| `slide_out = [{t, x}]` | Metres toward the vehicle's right (+) or left (-) |
| `lean = [{t, deg}]` | Degrees toward the way the pill faces (+) or away (-) |
| `lean_out = [{t, deg}]` | Degrees toward the vehicle's right (+), for example out over the door |
| `sway = 1.0` | A live body in a moving seat: small turns, rocks and bobs, so a seated pill never looks frozen |
| `react = 1.0` | The body leans against the vehicle's g forces in corners, under braking and under power |

One pill per person for the whole sequence. When someone changes position (sits, kneels up, turns round), move their one pill with these keys; never add a second pill for the same person.

## Vehicle motion

A vehicle `path` is a route in driving order, driven by the motion model (`lib/pill_blockout/drive.py`). Keys do not need a time.

```toml
[[cast]]
id = "getaway"
kind = "vehicle"
pace = 1.0                     # how hard it is driven where nothing is timed (1 = flat out, 0.3 = traffic)
top = 34                       # top speed, m/s
path = [
  {t = 0.0, at = [1.75, -150.0], v = 24},      # first key: start time and speed
  {at = [0.0, -75.0]},                         # no time: the driver decides
  {at = [5.5, 62.5], drift = 35},              # slide, nose 35 degrees into the turn
  {at = [261.0, 67.0, 1.5]},                   # launch
  {at = [272.0, 67.3, 2.4], air = true},       # airborne: ballistic arc to the next key on a surface
  {at = [283.0, 67.6, 1.6], slide = true},     # lands with the wheels locked
  {at = [296.3, 104.0, 1.6]},                  # last key before the end of the shot: it parks
]
```

| Key option | Meaning |
|---|---|
| `t` | A beat this key must hit. Seconds, or `"id.N+0.5"`: when cast `id` reaches its Nth key, plus an offset |
| `after` | Seconds after the previous key (after a stop or a crash) |
| `v` | Speed here in m/s |
| `drift` | Slip angle in degrees, into the turn. `drift_side = "left"` or `"right"` to force it |
| `slide` | Skidding, not cornering |
| `air` | Airborne at this key |
| `impact` | On a landing key: `impact = 2` is a hard landing (the body slams down past the suspension, bounces once, the nose digs in). Default 1 is a normal landing |
| `crash` | Arrives at speed and stops dead |
| `face` | Compass heading here: parked angle, spin, jackknife |
| `wait` | Seconds stopped (two keys on the same spot make the stop) |

Per vehicle: `pace`, `top`, `style` (car, truck, bus), `perf = "sports"` (supercar: 0.85 g, sticky tyres) or `"pursuit"` (police interceptor), or a table overriding `acc`, `power`, `brake`, `lat`, `top`, `motion = "fly"` (aircraft), `motion = "keys"` (plain key slide, no model), `ride = {on = "ship", from = "getaway.35"}` (carried by it from then on). `"id.N"` times also work on any other cast path, on `enter` / `exit`, and on camera move and chase key times. The check prints effort, top speed, g forces, jumps and the time each key is reached, and warns when a real vehicle could not do it.

## Shots

```toml
[[shots]]
name = "handover"
end = 10.0                 # start defaults to the previous shot's end
lens = 35                  # real focal length: 14 18 24 28 35 50 65 85 100 135 200
sensor = "full_frame"
fstop = 2.8                # aperture: depth of field in the viewport preview, the cinematic video and the prompt
subject = "anna"           # default subject for framing and focus (a list frames a group)
focus = "anna"             # who is sharp; defaults to the subject. Timed racks:
# focus = [{t = 0.0, on = "anna"}, {t = 6.2, on = "ben", pull = 0.4}]   # pull = seconds the rack takes (default 0.3)
keep = ["anna", "ben"]     # who the motion check must find in frame for the whole shot (see below)
shake = 0.5                # handheld layer for the whole shot
action = "What happens, in plain words, for the prompt."
dialogue = [{t = 7.4, who = "anna", line = "You kept it.", how = "quietly"}]
camera_words = "..."       # optional override of the automatic camera phrase
feel = "handheld"          # how the camera is carried: tripod, dolly, gimbal, handheld, heavy_handheld, car_mount, fpv, drone
feel_amount = 1.0          # scales the added motion
clearance = 0.15           # optional lower clearance limit for this shot
inside = "car"             # the camera is in this vehicle's cabin: no clearance or speed warning for it
```

`keep` lists who must be in frame for the whole shot: the check warns when someone's eye line is in frame for less than 90 % of it, is hidden behind the set for more than 20 %, or is tiny. Someone who enters late or is revealed on purpose does not belong in `keep`: leave them out and look at them on the sheets instead.

### The camera: `[[shots.camera]]` moves on a timeline

Each move has `move`, `t = [from, to]` (defaults to the whole shot), `ease` and its own parameters. A move starts where the previous one ended unless it gives `from`.

Framing (`from = {...}`, `to = {...}`, or the same keys directly on a subject move):

| Key | Meaning |
|---|---|
| `subject` | Cast id or list. A list frames the group, also inside `to = {...}` to end on a two shot |
| `size` | extreme_wide, wide, full, medium_wide, medium, medium_close, close, extreme_close, or metres of visible height |
| `angle` | Camera position around the subject relative to its facing: 0 front, 90 its right, 180 behind, 270 its left (340 is front left) |
| `bearing` | Same but as a compass bearing from subject to camera |
| `height` | eye, ground, low, knee, waist, chest, high, overhead, or metres above the subject's feet |
| `distance` | Metres, overrides size |
| `screen` | `[x, y]` where the subject sits, -1..1. x > 0 = right of centre, y > 0 = above centre |

Subject moves (camera position is relative to the subject and travels with it):

| Move | Parameters |
|---|---|
| `push_in`, `pull_out` | `distance` = metres of travel (a starting framing distance goes inside `from`), or `to_size`, or `to = {...}` |
| `orbit`, `arc` | `degrees` (positive = clockwise from above), optional `rise`, `to_size` |
| `follow`, `lead`, `side_track` | framing keys; swing with the subject's facing (`lock = "world"` to stop that). `side = "left"` for side_track |
| `crane` | `rise` or `to_height`, optional `to_size` |
| `dolly_zoom` | `to_lens`; the camera travels so the subject keeps its size |
| `move_to` / `frame` | `to = {...}` any new framing |
| `over_shoulder` | `over`, `on`, `side`, `back`, `out`, `up`, `push` |
| `top_down` | `height`, `to_height` or `descend`, `north` (compass at the top of frame), `spin` |
| `chase` | FPV drone on the subject's own route: `keys = [{t, back, z, side}]` (metres behind along the route, height, metres right of travel; `lag` in seconds also works), `bank`, `bank_max`, `look` |
| `pursue` | A drone with its own flight: a mass with a top speed and limited thrust chasing a slot, so it falls behind, swings wide, needs time to overtake, overshoots and banks into its own acceleration. `keys = [{t, subject, back, side, up \| z \| at, look, screen, mix}]`: `back` metres behind the key's subject along its route (negative = ahead, looking back), `side` metres right of travel, `up` above the subject's base or `z` absolute, `at = [x, y, z]` a world point instead (hover, let the car pass); `look` id, list or point, `mix` 0..1 between its flight line and the target. Per move: `top` (44 m/s), `acc` (2.2 g), `climb` (1.2 g), `follow` (2.2), `damping` (0.8), `bank`, `bank_max`. Racing FPV: defaults with `feel = "fpv"`. Stabilised drone: `top = 14, acc = 0.4, climb = 0.3, follow = 0.9, damping = 1.0` with `feel = "drone"` |

All subject moves also take `to_lens`, `anchor = "start"` (do not travel with the subject), `aim = "keep"`.

World moves (camera position is in the world):

| Move | Parameters |
|---|---|
| `locked_off` | `from = {...}` or `at = [x, y, z]` + `heading` + `tilt_start`; `look = "id"` to pan with a subject |
| `pan`, `tilt`, `whip_pan` | `degrees` (pan right and tilt up are positive) or `to = "id"` |
| `track`, `truck` | `dir` = left, right, forward, back, up, down or a compass number; `distance`; or `to = [x, y, z]`; `look` optional |
| `pedestal` | `rise` |
| `path` | `points = [[x, y, z], ...]`, `look` |
| `fpv` | `points`, `bank`, optional `look`, `look_mix` |
| `zoom`, `crash_zoom` | `to_lens` |
| `roll` | `roll` degrees |

Layers (overlap any moves): `{layer = "handheld", amount = 1.0, seed = 1}`, `{layer = "speed_ramp", t = [a, b], curve = [[0.6, 0.15]]}` (60 % of the time covers 15 % of the move, then it snaps), `{layer = "zoom", t, to_lens}`, `{layer = "roll", t, to}`.

Eases: linear, in, out, inout, soft, ramp_in, ramp_out, snap, or a cubic bezier `[x1, y1, x2, y2]`.

## Two eyes and tall grass (added 2026-11-18)

- `eyes = "two"` at the top of the file gives every pill two small white eyes side by side instead of the one look dot. Use it when a shot is a close-up of a face or eyes.
- A `jump = true` path key now carries its new heading with it: the cast faces the key's `face` on that frame instead of turning into it over the next frames. Match cuts depend on this.
- `[[grass]]` draws tall grass as one mesh of thin bent blades in clumps. It is a texture only: cameras, clearance and the checks ignore it, so keep low cameras above it or clear it round them.

```toml
[[grass]]
name = "grass_near"
area = [-340, -14, -287, 62]     # x0, y0, x1, y1
density = 42                     # blades per square metre (keep the whole scene under about 600 000 triangles)
height = [0.45, 0.75]
width = [0.02, 0.045]
segments = 2                     # 2 = bent blade (near the camera), 1 = one triangle (far away)
clump = 6                        # blades per clump
spread = 0.13                    # clump radius
tips = 0.32                      # share of blades with a pale seed head
tip_size = [0.02, 0.035]
route = [[-300, 0], [-320, 40]]  # optional polyline: keep only blades `within` or `beyond` this many metres of it
within = 11
clear = [[-300, 0.7, 0.95]]      # [x, y, radius] circles with no grass
```

Layer three patches for a big landscape: dense and fine near the action, coarser and thinner further out (wider blades, `segments = 1`).

## Sticks and things worn on the head (added 2026-11-18)

- `gun = "stick"` on an arm puts a thin pale stick in that hand, continuing the line of the arm (drumsticks, a baton). `gun_size` and `color` change it.
- `attach = {to = "woman", offset = [x, y, z], head = true}` makes the item ride the parent's head, so it turns and tips with the head (headphones, a hat, glasses). The parent needs a `look` list (that is what gives it a head), and must come earlier in the file. Cameras that use the item as `subject` or `look` still get its place on the body, which is close enough. `drop = [{t = 5.0, z = 0.0}, {t = 5.35, z = -0.09}]` beside `head = true` slides the item up or down the head by `z` metres, eased between the keys: sunglasses pulled down the nose. A box's offset is to its base, so glasses 6 cm tall that should sit over the eyes go 3 cm below eye height.
- A seated person: sink the pill into the chair with `rise` and attach two boxes in the pill's colour as thigh and shin (`exit` them when the person stands or floats). Sitting on the floor: sink the pill until only the torso is above the floor and lay one leg box on the floor in front of the hips.

## A body that bends: `legs` (added 2026-11-18, replaces the leg boxes above)

`legs = {hip_z = 0.87, knee_z = 0.45, keys = [{t = 0.0, hip = 90, knee = 90}, {t = 4.0, hip = 0, knee = 0}]}` on a pill draws it as three pieces of the one striped pill: torso (from the hip up), thigh and shin. `hip_z` and `knee_z` are heights on the straight pill. `hip` swings the thigh forward, `knee` folds the shin back, in degrees, linear between keys: 0 and 0 is the plain straight pill, 90 and 90 is sitting on a chair, 90 and 0 is sitting on the floor with the legs out. The solver still treats the pill as one rigid body from its base, so:

- On a chair: `rise = seat height - hip_z` or a little lower, so the hips are at the seat; the part of the pill below the hips is simply not drawn.
- Sitting up from lying on the back: keep the hip point still. With lean = -a (a from 90 to 0), move the base by `hip_z * sin(a)` along the body, set `rise = r - hip_z * cos(a)`, and key `hip = 90 - a` so the legs stay flat on the floor.
- Never pop limbs on or off inside a shot. Change `show` windows for arms only on a cut.
- A fall or a hit: a pill lying face down (lean 90) can flop. A negative `hip` lifts the thighs off the ground behind it and `knee` folds the shins up further, so on a head-first landing the legs whip up and fall back: a few degrees (hip -14, knee 25 to 30), the thighs down first, the shins a moment later with one small bounce. Key it on every frame through the hit. A lying pill's head is a little thinner than its body, so lean it 3 degrees past flat (lean 93, the base 5 cm higher) to put the head on the ground, and key `hip = 3` to keep the legs flat.
- A limb shown alone (a leg stepping out of a car, with `same_as`) can be plain: `stripes = false` draws it in its one colour, so it reads against a dark shoe. People always keep their stripes. Let the limb end inside the shoe or glove: make that box wider than the limb and put the limb's round end in its top, so the limb never shows through the sides.

## Two legs that walk

`legs = {two = true}` on a pill draws the torso down to the hips and two jointed legs under it, plain rods in the pill's colour like the arms, with a foot each. They walk by themselves from the distance the pill travels: a foot stays where it lands while the body passes over it, then swings forward; the hips sink a little on each step; standing still, the feet come together. Hanging arms (`at = {dir = ...}` keys) swing with the opposite leg.

- Options: `shoe = "black"` (the feet in another colour), `stride = 1.25` (metres for a left and a right step; shorter is a slower strut), `hip_z`, `hip_out = 0.09`, `thick = 0.12`, `lift = 0.10`, `bob = 0.045`. On an arm, `swing = 10` is how many degrees it swings (5 for a hand that carries something, 0 for none).
- Let the body face the way it walks. A `face` key that differs from the direction of travel makes the pill walk sideways on its legs; keep `face` for where the walk ends.
- One foot placed by hand: `steps = [{t = 14.0, leg = "left", foot = [-0.09, 0.4, 0.3], pitch = 15, turn = 0.45}, {t = 15.2, leg = "left", foot = "down", turn = 0.5}]`. `foot` is right, forward and up from the spot the pill stands on; `"down"` hands the leg back to the walk. A kick, a foot up on a step, a shove with the leg.
- Crouching: attach the pill to a mark and key `rise = -0.35` with `lean = 35`. The feet stay on the floor at the mark and the knees fold.
- A body that falls, lies or is carried: add `keys = [{t, hip, knee}]` and the two legs are posed from the body instead of walking. `hip` swings the thighs forward, `knee` folds the shins back, linear between keys; `hip_left`, `knee_right` and so on pose one leg, and a little difference between the two is what makes a limp body look limp. Face down, `hip = 10` lays the legs on the ground; on the back it is `hip = -10`. Wrists tied behind the back: both arms with `at = {dir = [-0.3, -0.55, -1.0]}, bend = 0.72`.
- `shoe_style = "stiletto"` builds each foot as a high-heeled ankle boot (shaft, thin heel, sloping instep, flat forefoot) and raises the ankle to match.
- Builds: `radius` on a pill is its girth (0.18 wiry, 0.21 average, 0.25 very big; the head needs room, so keep it under about 0.127 of the height), `thick` the legs, and `length` on an arm about 0.35 of the height.
- When one person gets legs, give them to that person in every shot of the sequence; when the user asks for one style of figure, give arms and legs to everyone.

More for arms, heads and lying bodies:

- An aim key can carry its own `elbow_dir = [right, back, up]`, blended like the aim. To point a gun straight into a close lens, put the hand on the line from the lens and the elbow further out along that same line.
- `line = true` on an arm key: the hand travels to this key in a straight line (a pull, a rip, a push, a punch). Without it the hand swings on an arc about the shoulder, which is right for a wave or a lift but sends a hand that starts close to the lens out to the side first.
- `gun_show = [t0, t1]` on an arm: the thing in the hand exists only then (a strip of tape torn off, a phone pulled out). The arm itself stays.
- Two arms on the same side, swapped with `show`: when one shot needs an arm the body does not have (a hand that has to come right up to a wide lens), give the pill a second arm with `hand` set to the same side, its own `length` and `show = [t0, t1]` for that shot, and give the first arm `show` windows for the rest. Swap on a cut. The second arm's parts are named `<id>_arm_left_2` and so on.
- `neck = "lifted"` on a pill: the head tips first and then turns about its own axis. Use it for someone lying face down who lifts the chin and looks to the sides; without it a lifted head rolls ear to shoulder.
- Rolling a lying pill over: with `lean = 90` (face down), key `lean_out` from 0 to -180 and it rolls over its left side onto its back (180 the other way). Move it sideways with `slide_out` at the same time, about half a metre, or it spins on the spot.

## The cinematic render (changed 2026-11-18)

- `run.video(shot, cinematic=True, width=1920, pop=True, samples=32, steps=4)` is the finished look: depth of field at each shot's `fstop`, a 180 degree shutter, coloured items that stand out. `pop=True` makes every saturated material (and white: eyes, fluff) emit its own colour and adds a gentle contrast curve. `samples` and `steps` clean up the bokeh and the blur. About 0.7 s a frame at 1920 on an Apple M1 Max.
- Any `fstop` works, also 1.2. Medium and close shots (the frame at most about 1.6 m tall at the subject) take the shallow stop, wide shots keep theirs.
- Focus on a pill is on its eyes (`face_<id>`, on the front of the head, turns with it), not on the axis inside the head. A close-up of a face uses `focus = "<the person>"`, never a prop on the head.
- Focus on a prop (`focus = "dog"`, `focus = "hp_hero"`) now works: before, only pills and racks set a focus target and a prop left the lens at 10 m.
- Motion blur never reaches across a cut: a shot's first frame opens its shutter on the frame and its last frame closes it on the frame, so things that jump, appear or leave on the cut are not smeared or half transparent.

## Several parts in one timeline

A piece longer than one generation is built as parts, one shot file each. To watch the whole thing from start to finish, write a sequence file beside them:

```toml
name = "spot_all"
sequence = ["spot_p1.toml", "spot_p2.toml"]
```

`run.build` and `run.load` take it like any shot file: the parts play end to end in one timeline, with a marker and a camera per shot (`P2 walk`). The parts stay the source: change a part, build the sequence again. Each part keeps its own cast, shown only while that part plays, so a car can be closed in one part and stand with its door open in the next. The set is the first part's. A sequence has no prompt of its own; prompts and reference videos come from the parts. Before joining, check that the last frame of a part and the first frame of the next agree: every person, vehicle and prop in the same place, facing the same way. Each part is generated alone and the video model sees nothing of the others, so a part's `brief` and `action` texts never say "continuing from" or "still": they state where everyone is and what has already happened as plain fact.

## Flat roads and far surfaces

- A road or a marking on open ground is a `[[set]]` box 3 mm thick, in one width and one height for every piece, so it reads as flush. Never step the height or the width from one piece to the next: even a 1 mm step shows as a bright line across the road from a low camera.
- `near = 3.0` on a `[[shots]]` block moves that camera's near limit out from the default 0.05 m. Use it on high or wide shots with nothing close to the lens (about a third of the distance to the nearest thing): surfaces that lie millimetres apart, like that road on the ground, then stay solid far away instead of flickering.
- A `tripod` camera is dead still. Per-frame keys (a leg, a prop that is placed every frame) need 5 or 6 decimals: keys rounded to a millimetre or a tenth of a degree tremble by a few pixels on a long lens.

## Flower heads, rocks and tufts (added 2026-11-19)

Hard blockout shapes get copied by the video model (diamond seed heads came back as diamond cards), so the small stuff has soft shapes:

- `[[grass]]`: `tip_style = "cluster"` draws each head as a loose dome of small round florets instead of two crossed diamonds; `tip_blobs = 5` sets how many. `patchy = 0.6` gathers the heads into drifts (0 = even). A second patch of short thin stems with `tips = 0.9` makes a low flower carpet.
- `[[set]]` with `tags = ["rock"]`: the box (or cyl) is drawn as a worn rock with shifted strata and knocked-off corners. Clearance still uses the plain box.
- `[[cast]]` with `kind = "box"` and `shape = "puff"`: drawn as a soft tuft (round blobs and fine hairs) in the same size: floating seeds, fluff, blossom.
- `[[set]]` with `tags = ["bush"]`: the box is drawn as a dry shrub of that size: thin stems fanning out of one foot and a ragged crown of small leaves. `tags = ["spiky"]` draws a rosette of stiff pointed leaves (agave, yucca; make the box tall for an ocotillo). Give each a `yaw` so no two look alike, and a `shade` a little darker than the ground (0.4 on pale sand). Add `"thin"` to the tags of far scatter so the checks skip it.
- `[[set]]` with `tags = ["ridge", "thin"]`: the box is drawn as a far mountain ridge: an uneven crest along its long side that falls to nothing at both ends. Mountains in a location reference are small: put ridges 2 to 2.5 km out (the cameras see 3 km), size them from the reference (height = pixels above the horizon × distance ÷ focal length in pixels), overlap a few of different heights, turn the long side to face the camera with `yaw`, and make the ground slab reach them.
- Sparse dry scrub between bushes is a `[[grass]]` patch with a low `density` (0.5), `clump = 12` and short blades, kept off roads with `route` and `beyond`.
- About 10 million polygons of flowers costs about 1.3 s per frame at 1280 wide; hide the grass objects when rendering shots that never see them.
