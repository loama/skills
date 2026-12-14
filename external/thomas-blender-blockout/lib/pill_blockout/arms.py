"""Schematic arms with a gun, and a head that turns on its own. Pure Python.

A pill gets `arms = [...]` in the shot file. Each arm is a rigid rod from the shoulder in the
pill's own colour, with a black gun at its end. It only aims: no other body motion.

  arms = [
    {hand = "right", gun = "pistol", aim = [
      {t = 0.0, at = "guard"},                          # cast id (chest height), [x, y, z] or "ahead"
      {t = 13.2, at = "driver", turn = 0.6},          # swings over `turn` seconds (default 0.35)
    ]},
    {hand = "left", gun = "none", length = 0.5, aim = [...]},   # a bare arm: the second hand on a long gun
  ]

Optional per arm: `color` (gun colour, default "black"), `length` (arm, default 0.62 m),
`shoulder` (fraction of pill height, default 0.70), `shoulder_out` (metres from the body axis, default 0.17; more reaches out, e.g. over a car door), `support = N` (this hand holds the fore-end of arm N's gun, for a two-handed long gun), `show = [t0, t1]` (the arm only exists then, or several windows `[[t0, t1], [t2, t3]]`), `gun_size` (slide or receiver [x, y, z]), `grip_size`.
Guns: pistol, revolver, smg, rifle, shotgun, machine_gun, none. Each is a slide or receiver with
a raked grip under its rear, held at the end of the arm.

A pill can also get `look = [...]`: its head (the top of the capsule, with the eye dot) turns on
its own, the body and the arms stay where they are:

  look = [{t = 0.0, at = "ahead"}, {t = 1.2, at = "boss", turn = 0.25}, {t = 3.0, at = "guard"}]

`at` is a cast id, [x, y] or "ahead" (along the body). A look key can also carry `tilt = 30`: the head
tips up that many degrees (negative = down), for someone looking up at a ceiling or down at a desk. Arms also take "raised" (pointing up to the sky). The head turns at most 85 degrees off the body.

Hands and free poses: `gun = "hand"` puts a small block in the pill's colour at the end of the
rod, as the hand. A key's `at` can also be `{dir = [right, forward, up]}`: a direction in the
body's own frame (right is mirrored for the left hand, so one key works for both arms), which
follows the body when it turns, sits, leans or lies down. Shoulders follow a leaning or lying body.
`reach = true` on an arm: when its target (a cast id or a point) is nearer than the arm is long, the
rod ends on the target (`reach_stop` metres short of its centre, default 0.06) and the spare length
hides inside the body, so a hand rests on a prop and never passes through it.

`apply(d, S)` runs after solve: it adds arm and gun boxes (yaw and pitch per frame) to S["cast"]
and a per-frame `head_yaw` to pills with `look`, which the Blender builder splits off as a head.
`describe(c, name_of)` gives the prompt sentences for a pill's arms and head turns.
"""
import math
from . import geom as g

ARM_LENGTH = 0.62
ARM_THICK = 0.085
GUN_SIZE = {"pistol": [0.04, 0.21, 0.05], "revolver": [0.04, 0.26, 0.05], "rifle": [0.06, 0.85, 0.08],
            "shotgun": [0.06, 0.95, 0.07], "smg": [0.05, 0.36, 0.07],
            "machine_gun": [0.08, 1.05, 0.12]}                                # the slide or receiver
GRIP = {"pistol": [0.034, 0.055, 0.115], "revolver": [0.034, 0.055, 0.11], "rifle": [0.04, 0.06, 0.12],
        "shotgun": [0.04, 0.06, 0.11], "smg": [0.04, 0.06, 0.13],
        "machine_gun": [0.045, 0.07, 0.14]}                                  # hangs under the rear, raked back
GUN_WORDS = {"pistol": "a black pistol", "revolver": "a black revolver", "rifle": "a black rifle",
             "shotgun": "a black shotgun", "smg": "a black submachine gun", "machine_gun": "a black machine gun"}
HAND_SIZE = [0.12, 0.13, 0.12]
STICK_SIZE = [0.025, 0.42, 0.025]     # gun = "stick": a thin stick held in the hand, continuing the line of the arm (drumsticks, a wand, a baton)
GRIP_RAKE = 16.0
SHOULDER_OUT = 0.17
SHOULDER = 0.70            # below the head split in bscene (HEAD_SPLIT 0.84, head from 0.77)
HEAD_MAX = 85.0
EYE = 0.93


class ArmError(ValueError):
    pass


def _ease(u):
    u = g.clamp(u, 0.0, 1.0)
    return u * u * u * (u * (u * 6 - 15) + 10)


def _target(S_cast, ref, i):
    if isinstance(ref, str):
        c = S_cast.get(ref)
        if c is None:
            raise ArmError(f"an arm or a look aims at unknown cast id '{ref}'")
        p = c["pos"][i]
        if c["kind"] == "pill":
            return (p[0], p[1], p[2] + c["height"] * 0.72)
        sz = c.get("size") or [0.5, 0.5, 0.5]
        return (p[0], p[1], p[2] + sz[2] * 0.5)
    r = list(ref) + [1.3]
    return (float(r[0]), float(r[1]), float(r[2]))


def _body(heading, tilt, v):
    """A vector in the body's frame (right, forward, up) as a world vector, for a body that may
    lean or lie down: tilt = (pitch nose up, roll right side down), as the Blender builder turns it."""
    x, y, z = float(v[0]), float(v[1]), float(v[2])
    if tilt:
        pr, rr = math.radians(tilt[0]), math.radians(tilt[1])
        y, z = y * math.cos(pr) - z * math.sin(pr), y * math.sin(pr) + z * math.cos(pr)
        x, z = x * math.cos(rr) + z * math.sin(rr), -x * math.sin(rr) + z * math.cos(rr)
    r, f = g.compass_dir(heading + 90), g.compass_dir(heading)
    return (r[0] * x + f[0] * y, r[1] * x + f[1] * y, z)


def _point(S_cast, ref, i, origin, heading, side=1.0, tilt=None):
    """Where a key points from `origin`: "ahead" = along the body, 5 m out, slightly down."""
    if isinstance(ref, dict):                 # {dir = [right, forward, up]} in the body's own frame
        dv = ref.get("dir")
        if not dv or len(dv) != 3:
            raise ArmError("an arm key `at = {dir = [right, forward, up]}` needs three numbers")
        w = g.norm(_body(heading, tilt, (side * float(dv[0]), dv[1], dv[2])))
        return (origin[0] + w[0] * 5.0, origin[1] + w[1] * 5.0, origin[2] + w[2] * 5.0)
    if ref in ("ahead", "raised"):
        f = g.compass_dir(heading)
        k, up = (5.0, -0.4) if ref == "ahead" else (2.0, 3.0)        # raised: 55 degrees up to the sky
        return (origin[0] + f[0] * k, origin[1] + f[1] * k, origin[2] + up)
    return _target(S_cast, ref, i)


def _when(d, t):
    if isinstance(t, (int, float)):
        return float(t)
    raise ArmError(f"arm or look time '{t}': use seconds")


def _keys(c, keys, what):
    keys = sorted(keys or [], key=lambda a: _when(None, a.get("t", 0.0)))
    if not keys:
        raise ArmError(f"cast '{c['id']}': {what} needs keys")
    for a in keys:
        if "at" not in a:
            raise ArmError(f"cast '{c['id']}': every {what} key needs `at`")
    return keys, [_when(None, a.get("t", 0.0)) for a in keys]


def _up(pitch, yaw):
    pr = math.radians(pitch)
    return g.rot_z((0.0, -math.sin(pr), math.cos(pr)), -yaw)


def _head(c, sc, S_cast, fps, n):
    keys, times = _keys(c, c["look"], "look")
    H = sc["height"]
    out = []
    for i in range(n):
        t = i / fps
        p, h = sc["pos"][i], sc["head"][i]
        eye = (p[0], p[1], p[2] + H * EYE)

        def yaw_for(k):
            q = _point(S_cast, keys[k]["at"], i, eye, h)
            v = g.sub(q, eye)
            want = g.compass_of(v) if math.hypot(v[0], v[1]) > 0.05 else h
            return h + g.clamp(g.ang_diff(h, want), -HEAD_MAX, HEAD_MAX)    # relative to the body, clamped
        cur = max((j for j, kt in enumerate(times) if kt <= t + 1e-9), default=0)
        y = yaw_for(cur)
        if cur > 0:
            turn = float(keys[cur].get("turn", 0.3))
            u = (t - times[cur]) / turn if turn > 1e-6 else 1.0
            if u < 1.0:
                y0 = yaw_for(cur - 1)
                y = y0 + g.ang_diff(y0, y) * _ease(u)
        out.append(y % 360)
    return out


def _head_tilt(c, fps, n):
    """look keys may carry `tilt` = degrees the head tips up (+) or down (-), eased over the key's `turn`."""
    keys, times = _keys(c, c["look"], "look")
    vals = [float(k.get("tilt", 0.0)) for k in keys]
    out = []
    for i in range(n):
        t = i / fps
        cur = max((j for j, kt in enumerate(times) if kt <= t + 1e-9), default=0)
        v = vals[cur]
        if cur > 0:
            turn = float(keys[cur].get("turn", 0.3))
            u = (t - times[cur]) / turn if turn > 1e-6 else 1.0
            if u < 1.0:
                v = vals[cur - 1] + (v - vals[cur - 1]) * _ease(u)
        out.append(g.clamp(v, -60.0, 60.0))
    return out


LEG_THICK = 0.12
ANKLE = 0.07               # the ankle above the sole
FOOT = [0.10, 0.26, 0.075]


def _gait(sc, lg, fps, n):
    """Walking, from the distance the pill travels: per frame how many strides it has done, how much it is
    walking (0 standing, 1 walking) and how far the hips have sunk (lowest with both feet down)."""
    stride = float(lg.get("stride", 1.25))            # metres for a left and a right step
    P = sc["pos"]
    s = [0.0]
    for i in range(1, n):
        s.append(s[-1] + math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    w = max(1, int(round(fps * 0.25)))
    amp = []
    for i in range(n):
        a, b = max(0, i - w), min(n - 1, i + w)
        u = g.clamp((s[b] - s[a]) / max((b - a) / fps, 1e-6) / 0.7, 0.0, 1.0)
        amp.append(u * u * (3 - 2 * u))
    ph = [x / stride for x in s]
    bob = [float(lg.get("bob", 0.045)) * amp[i] * (0.5 + 0.5 * math.cos(4 * math.pi * ph[i])) for i in range(n)]
    return {"phase": ph, "amp": amp, "stride": stride, "bob": bob}


def _foot_parts(style):
    """A foot as boxes in its own frame (x right, y toward the toes, z up from the sole): (size, centre, pitch)."""
    if style == "stiletto":                # a high-heeled ankle boot: shaft, thin heel, sloping arch, flat forefoot
        return 0.20, [([0.14, 0.14, 0.11], (0.0, 0.0, 0.205), 0.0),
                      ([0.03, 0.03, 0.15], (0.0, -0.045, 0.075), 0.0),
                      ([0.085, 0.17, 0.09], (0.0, 0.055, 0.105), -38.0),
                      ([0.09, 0.13, 0.05], (0.0, 0.175, 0.025), 0.0)]
    return ANKLE, [(list(FOOT), (0.0, 0.05, FOOT[2] / 2), 0.0)]


def _two_legs(c, sc, S, fps, n, palette, gait, floor=None):
    """legs = {two = true}: two jointed legs under the torso, plain rods in the pill's colour like the arms.
    They walk by themselves: a foot stays where it lands while the body passes over it, then swings forward.
    `steps` keys put one foot somewhere by hand (a kick, a push, a foot up on something).
    With `keys = [{t, hip, knee}]` the legs are posed from the body instead (a body that falls, lies or is carried):
    hip swings the thighs forward, knee folds the shins back; hip_left, knee_right and so on pose one leg."""
    lg = c["legs"]
    H = sc["height"]
    zh = float(lg.get("hip_z", 0.5 * H))
    out = float(lg.get("hip_out", 0.09))
    thick = float(lg.get("thick", LEG_THICK))
    ank_h, parts = _foot_parts(lg.get("shoe_style"))
    ank_h = float(lg.get("ankle", ank_h))
    L1 = L2 = (zh - ank_h) * 1.015 / 2
    lift = float(lg.get("lift", 0.10))
    stride = gait["stride"]
    shoe = lg.get("shoe")                              # shoe = "black": the feet in another colour
    if shoe and shoe not in palette:
        raise ArmError(f"cast '{c['id']}': unknown shoe colour '{shoe}'")
    steps = sorted(lg.get("steps") or [], key=lambda k: float(k.get("t", 0.0)))
    for k in steps:
        if k.get("leg") not in ("left", "right") or "foot" not in k:
            raise ArmError(f"cast '{c['id']}': every legs.steps key needs leg = \"left\" or \"right\" and foot = [right, forward, up] or \"down\"")
    posed = sorted(lg.get("keys") or [], key=lambda k: float(k.get("t", 0.0)))
    base = {"kind": "box", "radius": 0.0, "open": False, "moving": True, "boxes": None, "vis": sc.get("vis"),
            "bo_arm_of": c["id"]}

    def angles(leg, t):                               # hip and knee of a posed leg, linear between keys
        def val(k, name):
            return float(k.get(f"{name}_{leg}", k.get(name, 0.0)))
        if t <= float(posed[0]["t"]):
            return val(posed[0], "hip"), val(posed[0], "knee")
        for a_, b_ in zip(posed, posed[1:]):
            ta, tb = float(a_["t"]), float(b_["t"])
            if ta <= t <= tb:
                w = (t - ta) / max(tb - ta, 1e-6)
                return (val(a_, "hip") + (val(b_, "hip") - val(a_, "hip")) * w,
                        val(a_, "knee") + (val(b_, "knee") - val(a_, "knee")) * w)
        return val(posed[-1], "hip"), val(posed[-1], "knee")

    def rod(e, a_, b_, h, ln, flat):
        dr = g.norm(g.sub(b_, a_))
        f2 = g.compass_dir(h)
        roll = 0.0
        if flat and math.hypot(dr[0], dr[1]) > 0.2:   # a lying leg: point it where it goes
            yaw, pitch = g.compass_of(dr), math.degrees(math.asin(g.clamp(dr[2], -1.0, 1.0)))
        else:
            # Pitch about the body's own side-to-side axis, then a lean to the side: a leg that hangs straight
            # down keeps its flat sides square to the body instead of spinning about its own length, and a leg
            # that goes out to the side (a foot up on something beside her) still ends on its joints.
            r2 = g.compass_dir(h + 90)
            fc = g.clamp(dr[0] * f2[0] + dr[1] * f2[1], -1.0, 1.0); rc = dr[0] * r2[0] + dr[1] * r2[1]
            yaw = h
            pitch = math.degrees(math.copysign(math.acos(fc), dr[2] if abs(dr[2]) > 1e-6 else -1.0))
            sp = math.sin(math.radians(pitch))
            roll = math.degrees(math.atan2(rc / sp, dr[2] / sp)) if abs(sp) > 1e-4 else 0.0
        up = _body(yaw, (pitch, roll), (0.0, 0.0, 1.0)) if not (flat and math.hypot(dr[0], dr[1]) > 0.2) else _up(pitch, yaw)
        mid = g.mul(g.add(a_, b_), 0.5)
        e["pos"].append(list(g.sub(mid, g.mul(up, thick / 2))))
        e["head"].append(yaw)
        e["tilt"].append([pitch, roll])

    for leg, side, shift in (("right", 1.0, 0.0), ("left", -1.0, 0.5)):
        mine = [k for k in steps if k["leg"] == leg]
        times = [float(k.get("t", 0.0)) for k in mine]
        th_e, sn_e = ({"pos": [], "head": [], "tilt": []} for _ in range(2))
        ft_e = [{"pos": [], "head": [], "tilt": []} for _ in parts]
        for i in range(n):
            t = i / fps
            p, h = sc["pos"][i], sc["head"][i]
            tl = sc["tilt"][i] if sc.get("tilt") else None
            hip = g.add(p, _body(h, tl, (side * out, 0.0, zh)))
            if posed:                                  # posed from the body: falling, lying, carried
                ha, ka = angles(leg, t)
                a1, a2 = math.radians(ha), math.radians(ha - ka)
                knee = g.add(hip, _body(h, tl, (0.0, math.sin(a1) * L1, -math.cos(a1) * L1)))
                ank = g.add(knee, _body(h, tl, (0.0, math.sin(a2) * L2, -math.cos(a2) * L2)))
                rod(th_e, hip, knee, h, L1, True); rod(sn_e, knee, ank, h, L2, True)
                sd = g.norm(g.sub(ank, knee))          # the foot carries on along the shin, toes pointed
                fyaw = g.compass_of(sd) if math.hypot(sd[0], sd[1]) > 0.05 else h
                fpit = math.degrees(math.asin(g.clamp(sd[2], -1.0, 1.0)))
                origin = g.add(ank, g.mul(sd, 0.05))
                frame = lambda v: _body(fyaw, (fpit, 0.0), v)
                o0 = (0.0, 0.0, -FOOT[2] / 2) if not lg.get("shoe_style") else (0.0, 0.0, -ank_h)
                for e, (sz, cen, pp) in zip(ft_e, parts):
                    upv = _up(fpit + pp, fyaw)
                    cw = g.add(origin, frame((cen[0] + o0[0], cen[1] + o0[1], cen[2] + o0[2])))
                    e["pos"].append(list(g.sub(cw, g.mul(upv, sz[2] / 2)))); e["head"].append(fyaw); e["tilt"].append([fpit + pp, 0.0])
                continue
            a = gait["amp"][i]
            u = (gait["phase"][i] + shift) % 1.0
            if u < 0.5:                                # on the ground: the body moves over the planted foot
                xf, zf = (0.25 - u) * stride, 0.0
            else:                                      # swinging forward
                v = (u - 0.5) / 0.5
                xf, zf = (-0.25 + 0.5 * v * v * (3 - 2 * v)) * stride, lift * math.sin(math.pi * v)
            walk = (side * out, xf * a, ank_h + zf * a)

            def want(k):                               # a keyed foot (its sole), or the walk when the key says "down"
                f = mine[k]["foot"]
                return walk if isinstance(f, str) else (float(f[0]), float(f[1]), float(f[2]) + ank_h)
            tgt, fpitch = walk, 0.0
            cur = max((j for j, kt in enumerate(times) if kt <= t + 1e-9), default=None)
            if cur is not None:
                tgt, fpitch = want(cur), float(mine[cur].get("pitch", 0.0))
                turn = float(mine[cur].get("turn", 0.4))
                uu = (t - times[cur]) / turn if turn > 1e-6 else 1.0
                if uu < 1.0:
                    prev = want(cur - 1) if cur > 0 else walk
                    pp = float(mine[cur - 1].get("pitch", 0.0)) if cur > 0 else 0.0
                    e_ = _ease(uu)
                    tgt = tuple(prev[j] + (tgt[j] - prev[j]) * e_ for j in range(3))
                    fpitch = pp + (fpitch - pp) * e_
            # the feet stand on the floor under the pill, whatever the torso does (leans, sinks into a crouch)
            ank = g.add((p[0], p[1], floor[i] if floor else p[2] + gait["bob"][i]), _body(h, None, tgt))
            dv = g.sub(ank, hip)
            dd = math.sqrt(sum(v * v for v in dv))
            dirn = tuple(v / max(dd, 1e-6) for v in dv)
            dc = g.clamp(dd, abs(L1 - L2) + 1e-3, L1 + L2 - 1e-4)
            ank = g.add(hip, g.mul(dirn, dc))          # a foot out of reach comes off the ground
            along = (L1 * L1 - L2 * L2 + dc * dc) / (2 * dc)
            off = math.sqrt(max(L1 * L1 - along * along, 0.0))
            fw = _body(h, tl, (0.0, 1.0, 0.0))         # the knee points forward
            k_ = sum(fw[j] * dirn[j] for j in range(3))
            perp = tuple(fw[j] - k_ * dirn[j] for j in range(3))
            perp = g.norm(perp) if math.sqrt(sum(v * v for v in perp)) > 1e-5 else fw
            knee = g.add(g.add(hip, g.mul(dirn, along)), g.mul(perp, off))
            knee = (knee[0], knee[1], max(knee[2], ank[2] - ank_h + thick * 0.5))     # a deep crouch: the knee rests on the floor
            rod(th_e, hip, knee, h, L1, False); rod(sn_e, knee, ank, h, L2, False)
            frame = lambda v: _body(h, (fpitch, 0.0), v)
            origin = g.add(ank, frame((0.0, 0.0, -ank_h)))     # the sole under the ankle
            for e, (sz, cen, pp) in zip(ft_e, parts):
                upv = _up(fpitch + pp, h)
                cw = g.add(origin, frame(cen))
                e["pos"].append(list(g.sub(cw, g.mul(upv, sz[2] / 2)))); e["head"].append(h); e["tilt"].append([fpitch + pp, 0.0])
        col, cn = [sc["colors"][0]], [sc["color_names"][0]]
        S["cast"].append({**base, "id": f"{c['id']}_thigh_{leg}", "colors": col, "color_names": cn,
                          "height": thick, "size": [thick, L1 + thick * 0.5, thick], **th_e})
        S["cast"].append({**base, "id": f"{c['id']}_shin_{leg}", "colors": col, "color_names": cn,
                          "height": thick, "size": [thick, L2 + thick * 0.5, thick], **sn_e})
        for q, (e, (sz, cen, pp)) in enumerate(zip(ft_e, parts)):
            S["cast"].append({**base, "id": f"{c['id']}_foot_{leg}" + (f"_{q}" if q else ""),
                              "colors": [list(palette[shoe])] if shoe else col,
                              "color_names": [shoe] if shoe else cn, "height": sz[2], "size": list(sz), **e})


def apply(d, S):
    """Add arm and gun boxes, two-legged walks, and head turns, to the solved timeline."""
    S_cast = {c["id"]: c for c in S["cast"]}
    fps, n = S["fps"], S["frames"]
    from .solve import PALETTE as palette
    for c in d["cast"]:
        if c.get("kind") != "pill":
            continue
        sc = S_cast[c["id"]]
        if c.get("look"):
            sc["head_yaw"] = _head(c, sc, S_cast, fps, n)
            if any("tilt" in k for k in c["look"]):
                sc["head_pitch"] = _head_tilt(c, fps, n)
        gait = None
        if (c.get("legs") or {}).get("two"):          # two walking legs; the hips sink a little on each step
            gait = _gait(sc, c["legs"], fps, n)
            if c["legs"].get("keys"):                 # posed legs: no walk, no bob, no arm swing
                gait["amp"] = [0.0] * n; gait["bob"] = [0.0] * n
            sc["pos"] = [(q[0], q[1], q[2] - gait["bob"][i]) for i, q in enumerate(sc["pos"])]
            par = (c.get("attach") or {}).get("to") if isinstance(c.get("attach"), dict) and "seat" not in c["attach"] else None
            floor = [q[2] for q in S_cast[par]["pos"]] if par in S_cast else None      # attached to a mark: the mark is the floor
            _two_legs(c, sc, S, fps, n, palette, gait, floor)
        if not c.get("arms"):
            continue
        H = sc["height"]
        fore = {}                                     # per arm: where its gun's fore-end is, frame by frame
        seen = {}
        for k, arm in enumerate(c["arms"]):
            hand = arm.get("hand", "right" if k == 0 else "left")
            side = 1.0 if hand == "right" else -1.0
            seen[hand] = seen.get(hand, 0) + 1         # a second arm on the same side (swapped in with `show`) gets its own name
            tag = hand if seen[hand] == 1 else f"{hand}_{seen[hand]}"
            L = float(arm.get("length", ARM_LENGTH))
            gun = arm.get("gun", "pistol")
            if gun not in ("none", "hand", "stick") and gun not in GUN_SIZE:
                raise ArmError(f"cast '{c['id']}': unknown gun '{gun}', have {sorted(GUN_SIZE) + ['none', 'hand', 'stick']}")
            gsz = list(arm.get("gun_size", HAND_SIZE if gun == "hand" else STICK_SIZE if gun == "stick" else GUN_SIZE.get(gun, GUN_SIZE["pistol"])))
            sup = arm.get("support")                 # support = N: this hand holds the fore-end of arm N's gun (two-handed)
            if sup is not None and int(sup) not in fore:
                raise ArmError(f"cast '{c['id']}': arm {k + 1} supports arm {sup}, which must come earlier and hold a gun")
            keys, times = _keys(c, arm.get("aim") or [{"t": 0.0, "at": "ahead"}], f"arm {k + 1} aim")
            sh_frac = float(arm.get("shoulder", SHOULDER))
            grip = list(arm.get("grip_size", GRIP.get(gun, GRIP["pistol"])))
            if sup is not None:                       # arm length = mean shoulder to fore-end distance
                ds = []
                for i in range(n):
                    p0, h0 = sc["pos"][i], sc["head"][i]
                    r0 = g.compass_dir(h0 + 90)
                    sh0 = (p0[0] + r0[0] * float(arm.get("shoulder_out", SHOULDER_OUT)) * side, p0[1] + r0[1] * float(arm.get("shoulder_out", SHOULDER_OUT)) * side, p0[2] + H * float(arm.get("shoulder", SHOULDER)))
                    ds.append(math.dist(sh0, fore[int(sup)][i]))
                L = sum(ds) / len(ds)
            arm_e = {"pos": [], "head": [], "tilt": []}
            fore_e = {"pos": [], "head": [], "tilt": []}       # elbow = true: the forearm, a second rod from the elbow to the hand
            jointed = bool(arm.get("elbow"))
            L1, L2 = L * 0.48, L * 0.52
            pole0 = [float(v) for v in arm.get("elbow_dir", (0.5, -0.65, -0.55))]   # where the elbow points: out, back and down
            fl = []
            gun_e = {"pos": [], "head": [], "tilt": []}
            grip_e = {"pos": [], "head": [], "tilt": []}
            for i in range(n):
                t = i / fps
                p, h = sc["pos"][i], sc["head"][i]
                tl = sc["tilt"][i] if sc.get("tilt") else None
                sh = g.add(p, _body(h, tl, (float(arm.get("shoulder_out", SHOULDER_OUT)) * side, 0.0, H * sh_frac)))
                cur = max((j for j, kt in enumerate(times) if kt <= t + 1e-9), default=0)
                dirn = g.norm(g.sub(_point(S_cast, keys[cur]["at"], i, sh, h, side, tl), sh))
                blend = None
                straight = None
                if sup is not None:
                    dirn = g.norm(g.sub(fore[int(sup)][i], sh))
                elif cur > 0:
                    turn = float(keys[cur].get("turn", 0.35))
                    u = (t - times[cur]) / turn if turn > 1e-6 else 1.0
                    if u < 1.0:
                        prev = g.norm(g.sub(_point(S_cast, keys[cur - 1]["at"], i, sh, h, side, tl), sh))
                        blend = _ease(u)
                        straight = (prev, dirn) if keys[cur].get("line") else None
                        dirn = g.slerp(prev, dirn, blend)
                if gait and sup is None:                  # a hanging arm swings with the opposite leg
                    hang = lambda k: 1.0 if isinstance(keys[k]["at"], dict) else 0.0
                    wgt = hang(cur) if blend is None else hang(cur - 1) + (hang(cur) - hang(cur - 1)) * blend
                    ang = -side * float(arm.get("swing", 10.0)) * gait["amp"][i] * wgt * math.cos(2 * math.pi * gait["phase"][i])
                    if abs(ang) > 1e-4:
                        dirn = g.norm(g.rot_axis(dirn, _body(h, tl, (1.0, 0.0, 0.0)), ang))
                Lr = L
                if sup is None:
                    stop = float(arm.get("reach_stop", 0.06))
                    def far(k):                           # how far from the shoulder the hand is on this key
                        ref = keys[k]["at"]
                        full = L * float(keys[k].get("bend", 1.0))      # bend = 0.9: the hand a little closer, so a jointed arm is not locked straight
                        if not arm.get("reach") or isinstance(ref, dict) or (isinstance(ref, str) and ref in ("ahead", "raised")):
                            return full
                        return min(full, max(0.08, math.dist(sh, _point(S_cast, ref, i, sh, h, side, tl)) - stop))   # reach = true: the hand stops on its target
                    Lr = far(cur)
                    if blend is not None:
                        f0 = far(cur - 1)
                        if straight:                      # line = true: the hand goes there in a straight line, not on an arc about the shoulder
                            v0, v1 = g.mul(straight[0], f0), g.mul(straight[1], Lr)
                            v = g.add(v0, g.mul(g.sub(v1, v0), blend))
                            Lr = max(math.sqrt(g.dot(v, v)), 0.08)
                            dirn = g.norm(v)
                        else:
                            Lr = f0 + (Lr - f0) * blend
                hand_p = g.add(sh, g.mul(dirn, Lr))
                up_e = None
                if jointed:                               # two rods meeting at an elbow that sits where a real one would
                    pk = lambda k: [float(v) for v in keys[k].get("elbow_dir", pole0)]     # a key can point the elbow its own way
                    pole = pk(cur) if blend is None else [a_ + (b_ - a_) * blend for a_, b_ in zip(pk(cur - 1), pk(cur))]
                    dd = g.clamp(Lr, abs(L1 - L2) + 1e-3, L1 + L2 - 1e-4)
                    along = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd)
                    off = math.sqrt(max(L1 * L1 - along * along, 0.0))
                    pw = _body(h, tl, (side * pole[0], pole[1], pole[2]))
                    k_ = sum(pw[j] * dirn[j] for j in range(3))
                    perp = tuple(pw[j] - k_ * dirn[j] for j in range(3))
                    perp = g.norm(perp) if math.sqrt(sum(v * v for v in perp)) > 1e-5 else g.norm(_body(h, tl, (side, 0.0, 0.0)))
                    el = g.add(g.add(sh, g.mul(dirn, along)), g.mul(perp, off))
                    ud = g.norm(g.sub(el, sh))
                    up_yaw, up_pitch = g.compass_of(ud), math.degrees(math.asin(g.clamp(ud[2], -1.0, 1.0)))
                    up_e = (g.add(sh, g.mul(ud, L1 / 2)), _up(up_pitch, up_yaw), up_pitch, up_yaw)
                    dirn = g.norm(g.sub(hand_p, el))      # from here on the gun and the hand follow the forearm
                yaw = g.compass_of(dirn)
                pitch = math.degrees(math.asin(g.clamp(dirn[2], -1.0, 1.0)))
                up = _up(pitch, yaw)                                          # the box's local up after pitch and yaw
                slide = g.add(g.add(hand_p, g.mul(dirn, gsz[1] / 2 - 0.05)), g.mul(up, ARM_THICK / 2 + gsz[2] / 2 - 0.01))
                fl.append(g.add(slide, g.mul(dirn, gsz[1] * 0.3)))
                gp = pitch - GRIP_RAKE                                        # nose down = the butt rakes back
                gup = _up(gp, yaw)
                grip_c = g.add(g.add(slide, g.mul(dirn, -gsz[1] / 2 + grip[1] / 2 + 0.01)),
                               g.mul(up, -gsz[2] / 2))
                grip_c = g.add(grip_c, g.mul(gup, -grip[2] / 2 + 0.01))
                if gun in ("hand", "stick"):
                    slide = g.add(hand_p, g.mul(dirn, gsz[1] / 2 - 0.02))
                rod = (L2 if jointed else L)
                for e, centre, hz, u, pt, yw in ((fore_e if jointed else arm_e, g.sub(hand_p, g.mul(dirn, rod / 2)), ARM_THICK, up, pitch, yaw),
                                                 (gun_e, slide, gsz[2], up, pitch, yaw),
                                                 (grip_e, grip_c, grip[2], gup, gp, yaw)) + (
                                                 ((arm_e, up_e[0], ARM_THICK, up_e[1], up_e[2], up_e[3]),) if jointed else ()):
                    e["pos"].append(list(g.sub(centre, g.mul(u, hz / 2))))
                    e["head"].append(yw)
                    e["tilt"].append([pt, 0.0])
            if gun not in ("none", "hand", "stick"):
                fore[k] = fl
            gcol = arm.get("color", "black")
            if gcol not in palette:
                raise ArmError(f"cast '{c['id']}': unknown gun colour '{gcol}'")
            vis = sc.get("vis")
            if arm.get("show"):                       # show = [t0, t1]: the arm and gun exist only then
                wins = arm["show"] if isinstance(arm["show"][0], (list, tuple)) else [arm["show"]]   # one window or several
                wins = [(float(w[0]), float(w[1])) for w in wins]
                vis = [(vis[i] if vis else True) and any(s0 <= i / fps < s1 for s0, s1 in wins) for i in range(n)]
            base = {"kind": "box", "radius": 0.0, "open": False, "moving": True, "boxes": None, "vis": vis,
                    "bo_arm_of": c["id"]}
            S["cast"].append({**base, "id": f"{c['id']}_arm_{tag}", "colors": [sc["colors"][0]],
                              "color_names": [sc["color_names"][0]], "height": ARM_THICK,
                              "size": [ARM_THICK, L1 if jointed else L, ARM_THICK], **arm_e})
            if jointed:
                S["cast"].append({**base, "id": f"{c['id']}_forearm_{tag}", "colors": [sc["colors"][0]],
                                  "color_names": [sc["color_names"][0]], "height": ARM_THICK,
                                  "size": [ARM_THICK, L2, ARM_THICK], **fore_e})
            if gun == "none":
                continue
            if arm.get("gun_show"):                   # gun_show = [t0, t1]: the thing in the hand exists only then (picked up, torn off, put away)
                g0, g1 = float(arm["gun_show"][0]), float(arm["gun_show"][1])
                base = {**base, "vis": [(vis[i] if vis else True) and g0 <= i / fps < g1 for i in range(n)]}
            if gun == "hand":                         # a block in the pill's own colour, no grip
                S["cast"].append({**base, "id": f"{c['id']}_hand_{tag}", "colors": [sc["colors"][0]],
                                  "color_names": [sc["color_names"][0]], "height": gsz[2], "size": gsz, **gun_e})
                continue
            if gun == "stick":                        # one thin box, white unless `color` says otherwise
                scol = arm.get("color", "white")
                S["cast"].append({**base, "id": f"{c['id']}_stick_{tag}", "colors": [list(palette[scol])],
                                  "color_names": [scol], "height": gsz[2], "size": gsz, **gun_e})
                continue
            S["cast"].append({**base, "id": f"{c['id']}_{gun}_{tag}", "colors": [list(palette[gcol])],
                              "color_names": [gcol], "height": gsz[2], "size": gsz, **gun_e})
            S["cast"].append({**base, "id": f"{c['id']}_{gun}_{tag}_grip", "colors": [list(palette[gcol])],
                              "color_names": [gcol], "height": grip[2], "size": grip, **grip_e})


def describe(c, name_of):
    """Prompt sentences for a pill's arms (what each hand holds, where it aims) and head turns."""
    who = lambda ref: ({"ahead": "straight ahead", "raised": "up at the sky"}.get(ref) or name_of(ref)) if isinstance(ref, str) else "a point in the scene"
    out = []
    arms = c.get("arms") or []
    guns = [a for a in arms if a.get("gun", "pistol") not in ("none", "hand", "stick")]
    bare = [a for a in arms if a.get("gun", "pistol") == "none"]
    hands = [a for a in arms if a.get("gun", "pistol") == "hand"]
    sticks = [a for a in arms if a.get("gun", "pistol") == "stick"]
    for k, arm in enumerate(guns):
        hand = arm.get("hand", "right" if k == 0 else "left")
        gun = arm.get("gun", "pistol")
        keys = sorted(arm.get("aim") or [], key=lambda a: float(a.get("t", 0.0)))
        if not keys:
            continue
        held = "held in both hands" if bare else f"in the {hand} hand"
        s = f"{GUN_WORDS.get(gun, 'a black ' + gun)} {held}{', pointing' if keys[0]['at'] in ('ahead', 'raised') else ' aimed at'} {who(keys[0]['at'])}"
        for a in keys[1:]:
            s += f", {'levelled' if keys[0]['at'] == 'raised' else 'swung'} onto {who(a['at'])} at {float(a['t']):.2f} s"
        out.append(s)
    text = ""
    if out:
        text = ("The rigid rods from the capsule are the arms, the small black shape at the end the gun, and the gun points exactly "
                "where the rod points: " + "; ".join(out) + ".")
    if hands:
        text += (" " if text else "") + ("The rigid rods from the capsule are the arms and the block at the end of each is the hand: "
                                         "they show where the arms reach and when, not how the arms bend.")
    if sticks:
        text += (" " if text else "") + ("The rigid rods from the capsule are the arms and the thin pale stick at the end of each is a stick held in that hand: "
                                         "they show where the sticks strike and when, not how the arms bend.")
    looks = sorted(c.get("look") or [], key=lambda a: float(a.get("t", 0.0)))
    if looks:
        tgt = lambda ref: "straight ahead" if ref == "ahead" else f"at {who(ref)}"
        steps = [f"{tgt(looks[0]['at'])} at the start"] + [f"{tgt(a['at'])} at {float(a['t']):.2f} s" for a in looks[1:]]
        text += (" " if text else "") + ("The top of the capsule is the head and turns on its own; the head looks "
                                         + ", then ".join(steps) + ", while the body stays put.")
    return text
