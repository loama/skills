"""Vehicle stand-ins people can sit in. Pure Python, shared by the solver and the Blender builder.

A vehicle is a list of boxes in its own frame: +Y is the front, the origin is on the ground
under the centre. Each box is [cx, cy, cz, sx, sy, sz, mat] with mat 0 = body colour,
1 = white (the nose block, always the last box), 2 = dark (seats, steering wheel, tinted glass).
Every vehicle with a cabin or a flat bed gets four round wheels, listed apart from the boxes as
[x, y, radius, width, front] so the builder can make them roll and steer; a solid hull (cabin = false) has none.

The rule: people are inside things. A car has an open cabin (pillars and a
roof, no glass) with seats, so the pill in the driver's seat is seen through the windows from
outside and sits inside a real cabin when the camera is in the car.
"""

STYLES = ("car", "truck", "bus")
SEATS = ("driver", "passenger", "rear_left", "rear_right")


WHEELS = {   # style: (diameter as a share of height, max diameter m, width m, front axle, rear axle from the ends m)
    "car": (0.48, 0.68, 0.22, 0.85, 0.80),
    "truck": (0.30, 1.00, 0.30, 0.95, 1.30),
    "bus": (0.30, 1.00, 0.30, 1.30, 1.80),
}


def _wheels(w, l, h, style):
    """Four wheels as [x, y, radius, width, front]: x and y are the hub in the vehicle's frame, front is 1
    for the steered pair. The builder draws each as a round tyre with a pale rim and a dark cross on it,
    rolls it with the distance driven and steers the front pair."""
    k, dmax, tw, f_in, r_in = WHEELS.get(style, WHEELS["car"])
    d = min(dmax, max(0.45, k * h))
    yf, yr = l / 2 - min(f_in, 0.3 * l), -l / 2 + min(r_in, 0.3 * l)
    x = w / 2 - tw / 2 + 0.04                    # stands proud of the body side by 4 cm
    return [[sx * x, y, d / 2, tw, 1 if y == yf else 0] for sx in (-1, 1) for y in (yf, yr)]


def layout(size, style="car", is_open=False, cabin=True, convertible=False, tinted=False, door=None, nose=True, door_style=None):
    """-> {"boxes": [...], "wheels": [...], "seats": {name: [right, forward, up]}, "seated": pill height for a seat}
    convertible (shot file: `convertible = true` or `roof = false`): top down, no roof and no side pillars,
    only the windscreen frame (height = its top).
    tinted (shot file: `tinted = true`): dark glass closes every window, so nobody inside is seen from outside.
    door (shot file: `door = "driver"` or `"passenger"`): that front door stands open, swung up beside the
    windscreen pillar, so the doorway is clear for someone getting in or out.
    door_style (shot file: `door_style = "scissor"` or `"butterfly"`): the open door is the whole door, window and
    all, swung up on its front hinge. Scissor: almost straight up, leaning out a little. Butterfly: up and out on a
    diagonal, so from the front it stands away from the car like a raised wing.
    nose (shot file: `nose = false`): leaves out the white block that marks the front, for a vehicle whose
    shape already shows which end is the front."""
    w, l, h = (float(v) for v in size)
    B = []

    def span(x0, x1, y0, y1, z0, z1, m=0):
        B.append([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, m])

    if is_open or not cabin:                     # solid block (tank, wreck) or a flat bed with low sides
        body_h = h * (0.6 if is_open else 0.45)
        span(-w / 2, w / 2, -l / 2, l / 2, 0.18, 0.18 + body_h)
        if is_open:
            for sx in (-1, 1):
                span(sx * w / 2 - 0.04 - 0.04 * sx, sx * w / 2 + 0.04 - 0.04 * sx, -l * 0.45, l * 0.25,
                     0.18 + body_h, 0.18 + body_h + 0.24)
        else:
            span(-w * 0.45, w * 0.45, -l * 0.33, l * 0.17, 0.18 + body_h, h)
        # a flat bed rolls on wheels; a solid hull (tank, wreck) does not
        wheels = _wheels(w, l, h, style if style in STYLES else "car") if is_open else []
        B.append([0, l / 2 - 0.12, 0.18 + body_h + 0.05, w * 0.5, 0.24, 0.10, 1])
        return {"boxes": B, "wheels": wheels, "seats": {}, "seated": 0.85}

    if style not in STYLES:
        raise ValueError(f"unknown vehicle style '{style}', have {list(STYLES)}")
    if style == "truck":                          # cab at the front, tall cargo box behind
        z0, floor = 0.40, 0.15
        top = min(h, max(2.2, 0.75 * h))
        yc1 = l / 2 - 0.5
        yc0 = yc1 - 1.7
        seat_z = z0 + floor + 0.40
        rows = 1
    elif style == "bus":                          # one long cabin, driver at the front left
        z0, floor = 0.35, 0.15
        top = h
        yc1, yc0 = l / 2 - 0.3, -l / 2 + 0.3
        seat_z = z0 + floor + 0.45
        rows = 1
    else:                                         # car: bonnet, cabin, boot
        z0, floor = 0.18, 0.10
        top = h
        yc1, yc0 = 0.17 * l, -0.33 * l
        seat_z = z0 + floor + 0.08 * h
        rows = 2
    Lc = yc1 - yc0
    belt = z0 + 0.45 * (top - z0) if style != "car" else 0.18 + 0.45 * h       # window sill height
    t = 0.08                                      # wall and pillar thickness
    span(-w / 2, w / 2, -l / 2, l / 2, z0, z0 + floor)                         # floor pan
    span(-w / 2, w / 2, yc1, l / 2, z0 + floor, belt)                          # bonnet
    if style == "truck":
        span(-w / 2, w / 2, yc0 - t, yc0, z0 + floor, top)                     # cab back wall
        span(-w / 2, w / 2, -l / 2, yc0 - 0.2, z0 + floor + 0.2, h)            # cargo box
    else:
        span(-w / 2, w / 2, -l / 2, yc0, z0 + floor, belt)                     # boot
    open_sx = {"driver": -1, "passenger": 1}.get(door)
    y_door = yc0 if style == "truck" else yc0 + 0.45 * Lc                      # the front door starts at the middle pillar
    for sx in (-1, 1):
        x0, x1 = sorted((sx * w / 2, sx * (w / 2 - t)))
        if sx == open_sx:                                                      # an open front door: the doorway is clear
            if y_door > yc0:
                span(x0, x1, yc0, y_door, z0 + floor, belt)
            xo0, xo1 = sorted((sx * (w / 2 + 0.02), sx * (w / 2 + 0.08)))
            if door_style in ("scissor", "butterfly"):
                # the whole door turned up about a hinge at its front lower corner: [pivot x, y, z, pitch, lean] in degrees
                up, out = (-76.0, 10.0) if door_style == "scissor" else (-58.0, 40.0)
                turn = [sx * (w / 2 + 0.05), yc1 - 0.02, z0 + floor + 0.22, up, sx * out]
                span(xo0, xo1, y_door + 0.02, yc1, z0 + floor, belt)                      # the door panel
                B[-1].append(turn)
                span(xo0, xo1, y_door + 0.14, yc1 - 0.22, belt, top - 0.10, 2)            # its window
                B[-1].append(turn)
            else:
                span(xo0, xo1, yc1 - 0.38, yc1 + 0.10, z0 + floor + 0.12, belt + 0.38)    # the door, swung up
                span(xo0, xo1, yc1 - 0.38, yc1 + 0.10, belt + 0.38, belt + 0.98, 2)       # its window
        else:
            span(x0, x1, yc0, yc1, z0 + floor, belt)                           # doors up to the sill
        if style == "bus":
            n = max(2, int(round(Lc / 2.6)))
            ys = [yc0 + (Lc - t) * i / n for i in range(n + 1)]
        else:
            ys = [yc1 - t, yc0] if style == "truck" else [yc1 - t, yc0 + 0.45 * Lc, yc0]
        for y in (ys[:1] if convertible else ys):
            span(x0, x1, y, y + t, belt, top - 0.06)                           # pillars, open windows between
    span(-w / 2 + t, w / 2 - t, yc1 - 0.28, yc1, belt - 0.30, belt)            # dashboard, legs go under it
    if convertible:
        span(-w / 2, w / 2, yc1 - t, yc1, top - 0.06, top)                     # windscreen header, no roof
    else:
        span(-w / 2, w / 2, yc0, yc1, top - 0.06, top)                         # roof
        if tinted:                                # dark glass, a centimetre inside the pillars' outer faces
            for sx in (-1, 1):
                x0, x1 = sorted((sx * (w / 2 - 0.01), sx * (w / 2 - t + 0.01)))
                y1 = y_door if sx == open_sx else yc1 - 0.01                   # no glass across an open doorway
                if y1 > yc0 + 0.02:
                    span(x0, x1, yc0 + 0.01, y1, belt, top - 0.06, 2)          # side windows
            span(-w / 2 + t, w / 2 - t, yc1 - t + 0.01, yc1 - 0.01, belt, top - 0.06, 2)   # windscreen
            span(-w / 2 + t, w / 2 - t, yc0 + 0.01, yc0 + t - 0.01, belt, top - 0.06, 2)   # rear window
    xs = 0.22 * w
    y_front = yc1 - (0.42 * Lc if style == "car" else 1.0 if style == "bus" else 0.55 * Lc)
    y_rear = yc0 + 0.16 * Lc
    seats = {"driver": [-xs, y_front, seat_z], "passenger": [xs, y_front, seat_z]}
    for sx in (-1, 1):
        span(sx * xs - 0.13 * w, sx * xs + 0.13 * w, y_front - 0.25, y_front + 0.25, seat_z - 0.12, seat_z, 2)
        span(sx * xs - 0.13 * w, sx * xs + 0.13 * w, y_front - 0.33, y_front - 0.23, seat_z, seat_z + 0.55, 2)
    if rows == 2:
        span(-w / 2 + 0.15, w / 2 - 0.15, y_rear - 0.23, y_rear + 0.23, seat_z - 0.12, seat_z, 2)
        span(-w / 2 + 0.15, w / 2 - 0.15, y_rear - 0.33, y_rear - 0.23, seat_z, seat_z + 0.50, 2)
        seats["rear_left"], seats["rear_right"] = [-xs, y_rear, seat_z], [xs, y_rear, seat_z]
    span(-xs - 0.17, -xs + 0.17, yc1 - 0.37, yc1 - 0.31, belt - 0.19, belt + 0.15, 2)   # steering wheel
    if nose:
        B.append([0, l / 2 - 0.12, belt + 0.05, w * 0.5, 0.24, 0.10, 1])        # nose, always last
    seated = round(min(0.88, top - 0.06 - seat_z - 0.04), 3)
    return {"boxes": B, "wheels": _wheels(w, l, h, style), "seats": seats, "seated": seated}
