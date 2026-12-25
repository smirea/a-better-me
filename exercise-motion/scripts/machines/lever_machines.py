"""Selectorized and plate-loaded lever machines: arms that turn about a fixed axle, driven by the lifter's hands.

Every arm is one articulated node at its axle with identity rotation, so a TypeScript `rotOffset` turns it about the
axle. Pin-loaded machines lift their selector stack as an arm turns; plate-loaded ones carry plate horns (`horn_*`
and `hornTip_*` points on the arm) that the exercise loads with canonical plates. Seats slide on a `seat` rail.
"""

import math

from mathutils import Vector

import assemblies as A
from lib import Machine, frame_quat

SIDES = ((1, "L"), (-1, "R"))


def _seat(m, seat_top, z0, z1, width=0.38, post_z=None, travel=(-0.08, 0.12)):
    """Seat pad on a telescoping post: the pad and the inner post ride the `seat` node, the sleeve stays put.

    Pressing machines keep the seat about 30 cm deep: raised for a tall lifter, a deeper one meets the thighs as they
    slope down to the knees.
    """
    zc = (z0 + z1) / 2
    pz = zc if post_z is None else post_z
    m.node("seat", (0, seat_top, zc))
    m.pad((0, seat_top - 0.035, zc), (width, 0.07, z1 - z0), node="seat", part="seat_pad")
    m.box((0, seat_top - 0.076, zc), (width - 0.08, 0.012, z1 - z0 - 0.06), "mat_frame", node="seat", bevel=0.002)
    m.beam((0, seat_top - 0.30, pz), (0, seat_top - 0.082, pz), 0.052, 0.052, node="seat", up=(0, 0, 1))
    m.beam((0, 0.07, pz), (0, seat_top - 0.20, pz), 0.075, 0.075, up=(0, 0, 1), part="seat_post")
    A.pop_pin(m, (0, seat_top - 0.235, pz + 0.0375), (0, 0, 1))
    m.surface("seat", (0, seat_top, zc), (0, 1, 0), (0, 0, 1), node="seat")
    m.rail("seat", (0, seat_top, zc), (0, 1, 0), travel[0], travel[1], node="seat")


def _back_pad(m, bottom, angle_deg, length, width=0.38, thick=0.08, part="back_pad", name="back"):
    """Backrest whose front face starts at `bottom` and rises `length` at `angle_deg` from the floor."""
    a = math.radians(angle_deg)
    bu = Vector((0, math.sin(a), -math.cos(a)))
    bn = Vector((0, math.cos(a), math.sin(a)))
    b0 = Vector(bottom)
    m.pad(b0 + bu * (length / 2) - bn * (thick / 2), (width, thick, length), rot=frame_quat(bu, bn), part=part)
    m.box(b0 + bu * (length / 2) - bn * (thick + 0.006), (width - 0.08, 0.012, length - 0.04), "mat_frame", rot=frame_quat(bu, bn), bevel=0.002)
    m.surface(name, b0, bn, bu)
    return bu, bn


def _hub(m, node, center, axis, r=0.06):
    """Axle hub of an arm: a frame disc with an accent cap, and the chrome axle it turns on."""
    a = Vector(axis).normalized()
    c = Vector(center)
    m.disc(c, a, r, 0.05, "mat_frame", node, 28, chamfer=0.005)
    m.disc(c + a * 0.031, a, r * 0.42, 0.012, "mat_accent", node, 20)
    m.tube(c - a * 0.045, c + a * 0.045, 0.018, "mat_chrome", None, 14)


def _horn(m, node, base, out, tag, length=0.21, collar=0.0):
    """Plate horn sticking out along `out` from an arm: a collar `collar` out along the sleeve to stop the plates, then a
    50 mm sleeve; `horn_<tag>`/`hornTip_<tag>` points."""
    d = Vector(out).normalized()
    b = Vector(base)
    m.disc(b + d * (collar + 0.006), d, 0.05, 0.012, "mat_chrome", node, 24, chamfer=0.002)
    m.tube(b + d * 0.012, b + d * length, 0.0245, "mat_chrome", node, 20, chamfer=0.003)
    m.point(f"horn_{tag}", b + d * (collar + 0.014), node=node)
    m.point(f"hornTip_{tag}", b + d * length, node=node)


def _floor_frame(m, x, z0, z1, cross=()):
    """Two side rails along Z at ±x with cross members at the listed z."""
    for sx in (1, -1):
        A.floor_beam_z(m, sx * x, z0, z1, w=0.075)
    for z in cross:
        m.beam((-x, 0.042, z), (x, 0.042, z), 0.07, 0.06)


# ---------------------------------------------------------------------------
# Pec deck / rear delt fly
# ---------------------------------------------------------------------------


# Overhand T-bar height: a little under the shoulders of a lifter on the seat at its bind height.
OVERHAND_Y = 0.955


def _pec_deck(mid, name, grip="neutral", plate=False):
    """`grip` is what each arm ends in: the vertical neutral grip, an overhand T-bar, or a forearm pad.

    The variants are separate models because their grips can't share an arm: overhand bars low on the neutral arm
    cross each other where the neutral flyes bring the arms together, and a forearm pad hangs where the upper arm
    reaches for a handle.
    """
    m = Machine(
        mid,
        name,
        facing="Flyes: sit facing +Z with the back on the pad. Rear-delt flyes: sit facing the pad (-Z) with the chest on it, legs either side of its post.",
        notes="`arm_L/R` turn about vertical axles over the lifter's shoulders; positive Y rotation swings arm_L out from straight ahead (+Z), arm_R mirrors.",
    )
    seat_top = 0.45
    _seat(m, seat_top, -0.10, 0.26, width=0.36, post_z=0.12)
    A.floor_beam_z(m, 0, -1.08, 0.30, w=0.09)
    m.beam((-0.30, 0.042, 0.30), (0.30, 0.042, 0.30), 0.07, 0.06)
    for x in (0.30, -0.30):
        A.floor_foot(m, x, 0.30, 0.07, 0.08)
    # One narrow post carries the pad, so a lifter facing it straddles the post.
    pad_bottom, pad_len = 0.63, 0.40
    _back_pad(m, (0, pad_bottom, -0.10), 90, pad_len, width=0.28)
    m.beam((0, 0.07, -0.23), (0, pad_bottom + pad_len - 0.06, -0.23), 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    m.box((0, pad_bottom + pad_len / 2, -0.20), (0.12, pad_len - 0.08, 0.03), "mat_frame", bevel=0.004)
    tower_z = -0.95
    if plate:
        travel = _pec_horn_levers(m, tower_z)
    else:
        travel, _ = A.stack_tower(m, 0, tower_z, 1, "stack", height=2.0, plates=15, part="stack_tower")
    # Overhead boom from the tower to the axles above the lifter's shoulders.
    top, axle_y, axle_z, axle_x = 2.06, 1.97, 0.01, 0.19
    m.beam((0, top, tower_z), (0, top, axle_z + 0.06), 0.08, 0.08, part="boom")
    m.beam((-0.26, top, axle_z), (0.26, top, axle_z), 0.07, 0.07)
    radius, handle_y, grip_len = 0.62, 1.00, 0.22
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        pivot = Vector((sx * axle_x, axle_y, axle_z))
        m.node(n, pivot)
        m.beam((sx * axle_x, top - 0.035, axle_z), (sx * axle_x, axle_y + 0.03, axle_z), 0.05, 0.05)
        _hub(m, n, pivot, (0, 1, 0))
        # Tangent along which the arm closes (the flye's sweep), at bind where the arm points +Z.
        close = Vector((-sx, 0, 0))
        if grip == "pads":
            _pec_arm_pad(m, n, sx, tag, pivot, close)
        else:
            end = Vector((sx * axle_x, axle_y - 0.05, axle_z + radius))
            m.beam(pivot + Vector((0, -0.05, 0.03)), end, 0.05, 0.05, node=n)
            drop_y = handle_y + grip_len / 2 + 0.01 if grip == "neutral" else OVERHAND_Y + 0.045
            drop_to = Vector((sx * axle_x, drop_y, axle_z + radius))
            m.beam(end + Vector((0, 0.025, 0)), drop_to, 0.042, 0.042, node=n, up=(0, 0, 1))
            g0 = Vector((sx * axle_x, handle_y - grip_len / 2, axle_z + radius))
            g1 = Vector((sx * axle_x, handle_y + grip_len / 2, axle_z + radius))
            if grip == "neutral":
                m.tube(g0, g1, 0.017, "mat_grip", n, 18, chamfer=0.003)
                m.disc(g0 - Vector((0, 0.006, 0)), (0, 1, 0), 0.024, 0.012, "mat_rubber", n, 18)
                # The palm faces the way the arm closes: forward in the flye's T, inward when the arms meet in front.
                m.handle(f"handle_{tag}", (g0 + g1) / 2, (0, 1, 0), (-sx, 0, 0), 0.017, grip_len, "neutral", node=n)
            else:
                _pec_overhand_bar(m, n, tag, drop_to, close)
        # The right arm mirrors the left, turning negatively about +Y to open.
        m.pivot(n, pivot, (0, 1, 0), *((-30, 215) if sx > 0 else (-215, 30)), node=n)
        # Cable from each axle cam back along the boom to the stack.
        m.sweep([(sx * axle_x, top + 0.05, axle_z), (sx * 0.05, top + 0.05, axle_z - 0.1), (sx * 0.05, top + 0.05, tower_z)], 0.004, "mat_cable", None, 8)
    m.params.update({"stackTravel": travel, "armRadius": radius, "handleY": handle_y, "seatTopY": seat_top})
    return m


def _pec_overhand_bar(m, n, tag, top, close):
    """A horizontal T-bar under a short drop: one half for the flye (`overhand_*`), the other for the
    rear-delt flye (`overhandRear_*`), each palm down. Each hand holds the half behind the drop in its sweep, so the
    web of the hand pushes the drop: the flye's half is the outer one at the squeeze, the rear flye's the inner one."""
    y = OVERHAND_Y
    c = Vector((top.x, y, top.z))
    m.tube(top + Vector((0, 0.01, 0)), c + Vector((0, 0.012, 0)), 0.014, "mat_chrome", n, 14)
    m.tube(c - close * 0.022, c + close * 0.022, 0.0175, "mat_chrome", n, 18, part=f"tee_{tag}")
    for half, side in (("overhand", -1), ("overhandRear", 1)):
        d = close * side
        g0 = c + d * 0.024
        g1 = c + d * 0.13
        m.tube(g0, g1, 0.016, "mat_grip", n, 18, chamfer=0.003)
        m.disc(g1 + d * 0.006, d, 0.022, 0.012, "mat_rubber", n, 18)
        m.handle(f"{half}_{tag}", (g0 + g1) / 2, tuple(d), (0, -1, 0), 0.016, (g1 - g0).length, "bar", node=n)
    m.params["overhandY"] = y


def _pec_arm_pad(m, n, sx, tag, pivot, close):
    """Forearm pad hung from a short arm: the elbow, bent 90° with the upper arm level, sits at its foot and the
    forearm runs up its face to a short handle across the top. The face looks back at the forearm, against the sweep."""
    r_line = 0.33
    face = 0.045
    out = Vector((0, 0, 1))
    beam_end = pivot + out * (r_line + 0.06) + Vector((0, -0.05, 0))
    m.beam(pivot + Vector((0, -0.05, 0.03)), beam_end, 0.05, 0.05, node=n)
    pad_w, pad_h, pad_t = 0.10, 0.36, 0.06
    y0, y1 = 0.95, 0.95 + pad_h
    centre = Vector((pivot.x, (y0 + y1) / 2, pivot.z + r_line)) + close * (face + pad_t / 2)
    backing = centre + close * (pad_t / 2 + 0.012)
    m.pad(centre, (pad_t, pad_h, pad_w), node=n, radius=0.02, part=f"arm_pad_{tag}")
    m.box(backing, (0.012, pad_h - 0.04, pad_w - 0.03), "mat_frame", node=n, bevel=0.002)
    # Drop from the arm, behind the pad, and a short neck to its back plate.
    drop_x = backing + close * 0.03
    m.beam(Vector((drop_x.x, beam_end.y, beam_end.z - 0.02)), Vector((drop_x.x, y1 - 0.06, drop_x.z)), 0.04, 0.04, node=n, up=(0, 0, 1))
    m.beam(Vector((drop_x.x, beam_end.y, beam_end.z)), Vector((drop_x.x, beam_end.y, pivot.z + r_line - 0.06)), 0.04, 0.04, node=n)
    m.beam(Vector((drop_x.x, y1 - 0.12, drop_x.z)), backing + Vector((0, (y1 - 0.12) - backing.y, 0)), 0.03, 0.03, node=n)
    m.beam(Vector((drop_x.x, y0 + 0.08, drop_x.z)), backing + Vector((0, (y0 + 0.08) - backing.y, 0)), 0.03, 0.03, node=n)
    m.beam(Vector((drop_x.x, y1 - 0.06, drop_x.z)), Vector((drop_x.x, y0 + 0.08, drop_x.z)), 0.04, 0.04, node=n, up=(0, 0, 1))
    m.surface(f"arm_pad_{tag}", Vector((pivot.x, (y0 + y1) / 2, pivot.z + r_line)) + close * face, -close, (0, 1, 0), node=n)
    m.point(f"elbowRest_{tag}", Vector((pivot.x, y0 + 0.04, pivot.z + r_line)) + close * face, node=n)
    # Short handle across the top of the pad, along the arm, over the forearm's own line so the wrist stays straight.
    gy = y1 + 0.035
    gc = Vector((pivot.x, gy, pivot.z + r_line)) + close * (face - 0.042)
    g0 = gc - out * 0.06
    g1 = gc + out * 0.06
    m.tube(g0, g1, 0.016, "mat_grip", n, 18, chamfer=0.003)
    for e in (g0, g1):
        m.beam(e + close * 0.0, Vector((drop_x.x, gy, e.z)), 0.022, 0.022, node=n)
    m.beam(Vector((drop_x.x, gy, g0.z)), Vector((drop_x.x, y1 - 0.06, drop_x.z)), 0.03, 0.03, node=n, up=(0, 0, 1))
    m.handle(f"pad_handle_{tag}", gc, (0, 0, 1), tuple(close), 0.016, 0.12, "neutral", node=n)
    m.params.update({"padRadius": r_line, "padBottomY": y0, "padTopY": y1})


def _pec_horn_levers(m, tower_z):
    """In place of the stack: one lever per arm behind the boom post, its plate horn rising as the arm turns off its
    stop, as the stack would. The factory turns `horn_lever_*` by `hornLift` / `hornLever` radians per radian of arm."""
    lever = 0.42
    m.beam((0, 0.07, tower_z), (0, 2.06, tower_z), 0.10, 0.10, up=(0, 0, 1), part="boom_post")
    A.floor_beam_x(m, -0.36, 0.36, tower_z)
    m.beam((0, 0.042, tower_z - 0.05), (0, 0.042, tower_z - lever - 0.20), 0.09, 0.06)
    A.floor_foot(m, 0, tower_z - lever - 0.20)
    for sx, tag in SIDES:
        n = f"horn_lever_{tag}"
        hub = Vector((sx * 0.10, 0.55, tower_z - 0.06))
        m.node(n, hub)
        m.beam((sx * 0.06, 0.55, tower_z - 0.06), (sx * 0.14, 0.55, tower_z - 0.06), 0.05, 0.05)
        _hub(m, n, hub, (1, 0, 0), r=0.05)
        tip = hub + Vector((0, -0.10, -lever))
        m.beam(hub, tip, 0.06, 0.05, node=n, up=(1, 0, 0))
        _horn(m, n, tip + Vector((sx * 0.035, 0, 0)), (sx, 0, 0), tag, length=0.19)
        # Rubber stop the lever rests on.
        m.box(tip + Vector((0, -0.07, 0)), (0.06, 0.04, 0.06), "mat_rubber", bevel=0.004)
        m.beam(tip + Vector((0, -0.09, 0)), (tip.x, 0.07, tip.z), 0.04, 0.04, up=(0, 0, 1))
        m.pivot(n, hub, (1, 0, 0), 0, 60, node=n)
        m.sweep([(sx * 0.05, 2.06, tower_z + 0.05), (sx * 0.10, 1.2, tower_z + 0.02), (hub.x, hub.y + 0.08, hub.z)], 0.004, "mat_cable", None, 8)
    m.params.update({"hornLever": lever, "hornLift": 0.24})
    return 0.0


def pec_deck():
    return _pec_deck("pec-deck", "Pec Deck / Rear Delt Fly")


def pec_deck_overhand():
    return _pec_deck("pec-deck-overhand", "Pec Deck / Rear Delt Fly, Overhand Bars", grip="overhand")


def pec_deck_arm_pads():
    return _pec_deck("pec-deck-arm-pads", "Pec Deck with Forearm Pads", grip="pads")


def plate_loaded_pec_deck():
    return _pec_deck("plate-loaded-pec-deck", "Plate-Loaded Pec Deck / Rear Delt Fly", plate=True)


# ---------------------------------------------------------------------------
# Lever presses
# ---------------------------------------------------------------------------


def _press_lever(m, tag, sx, pivot, mount, x_lever):
    """One press arm: hub at the axle, a beam down to the handle mount, and the node it all rides."""
    n = f"arm_{tag}"
    m.node(n, pivot)
    _hub(m, n, pivot, (1, 0, 0))
    m.beam(pivot, mount, 0.07, 0.05, node=n, up=(1, 0, 0))
    return n


def _press_frame(m, pivot_y, pivot_z, x_lever):
    """Uprights carrying the axles at ±x_lever, braced to the floor rails."""
    for sx in (1, -1):
        x = sx * (x_lever + 0.08)
        m.beam((x, 0.07, pivot_z), (x, pivot_y + 0.05, pivot_z), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((x, 0.07, pivot_z + 0.45), (x, pivot_y * 0.55, pivot_z + 0.04), 0.05, 0.05, up=(1, 0, 0))
        m.beam((x, pivot_y + 0.05, pivot_z), (x - sx * 0.06, pivot_y + 0.05, pivot_z), 0.06, 0.06)
    m.beam((-(x_lever + 0.08), pivot_y + 0.09, pivot_z), (x_lever + 0.08, pivot_y + 0.09, pivot_z), 0.07, 0.07, part="top_bar")


def _shoulder_press(mid, name, plate, grip):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z against the tall backrest; the arms reach forward from axles behind the head.",
        notes="`arm_L/R` turn about world X at the rear axles; negative X rotation lifts the handles.",
    )
    seat_top = 0.44
    _seat(m, seat_top, -0.10, 0.20, post_z=0.06)
    _back_pad(m, (0, 0.48, -0.12), 80, 0.92, width=0.26)
    m.beam((0, 0.07, -0.42), (0, 1.25, -0.42), 0.08, 0.08, up=(0, 0, 1), part="back_post")
    m.beam((0, 1.2, -0.42), (0, 1.2, -0.30), 0.06, 0.06)
    m.beam((0, 0.6, -0.42), (0, 0.6, -0.24), 0.06, 0.06)
    # The handles travel over the shoulders of a lifter sitting back against the pad with the shoulder blades drawn
    # in, not in front of them, where the press would turn into a front raise.
    px, py, pz = 0.42, 1.36, -0.92
    _floor_frame(m, px + 0.08, -1.17, 0.30, cross=(0.30, -1.17))
    m.beam((0, 0.042, 0.30), (0, 0.042, -1.17), 0.07, 0.06)
    _press_frame(m, py, pz, px)
    hy = 1.07
    for sx, tag in SIDES:
        pivot = Vector((sx * px, py, pz))
        if grip == "overhand":
            # Overhand: the grip runs inward from the arm, out to the sides of the head.
            mount = Vector((sx * px, hy, -0.10))
            n = _press_lever(m, tag, sx, pivot, mount, px)
            g0 = Vector((sx * (px - 0.03), hy, -0.10))
            g1 = Vector((sx * 0.19, hy, -0.10))
            m.tube(g0, g1, 0.017, "mat_grip", n, 18, chamfer=0.003)
            m.disc(g1, (1, 0, 0), 0.024, 0.012, "mat_rubber", n, 18)
            m.handle(f"handle_{tag}", (g0 + g1) / 2, (1, 0, 0), (0, 0, 1), 0.017, (g0 - g1).length, "press", node=n)
        else:
            # Neutral: a grip pointing forward, hung off a cross bar at its front end. It tilts with the arm, so it is
            # mounted nose-down by half the press: level halfway up, and never far off the line of the hand.
            tilt = math.radians(20)
            along = Vector((0, -math.sin(tilt), math.cos(tilt)))
            c = Vector((sx * 0.27, hy, -0.08))
            g0 = c + along * 0.0875
            g1 = c - along * 0.0875
            mount = Vector((sx * px, g0.y, g0.z + 0.015))
            n = _press_lever(m, tag, sx, pivot, mount, px)
            m.beam(mount, (sx * 0.25, g0.y, g0.z + 0.015), 0.04, 0.04, node=n)
            m.tube(g0, g1, 0.017, "mat_grip", n, 18, chamfer=0.003)
            m.disc(g1, along, 0.024, 0.012, "mat_rubber", n, 18)
            # Pressed on the heel of the hand, the palm faces in and a little up.
            palm = (-sx * math.cos(math.radians(30)), math.sin(math.radians(30)), 0)
            m.handle(f"handle_{tag}", c, along, palm, 0.017, (g0 - g1).length, "neutral", node=n)
        if plate:
            _horn(m, n, pivot.lerp(mount, 0.45) + Vector((sx * 0.035, 0, 0)), (sx, 0, 0), tag)
        else:
            # Cam stub behind the axle, cabled to the stack.
            m.beam(pivot, pivot + Vector((0, 0.10, -0.16)), 0.05, 0.04, node=n, up=(1, 0, 0))
        m.pivot(f"arm_{tag}", pivot, (1, 0, 0), -60, 12, node=f"arm_{tag}")
    if not plate:
        travel, _ = A.stack_tower(m, 0, -1.42, 1, "stack", height=1.75, plates=14, part="stack_tower")
        m.sweep([(px, py + 0.12, pz - 0.18), (0.1, py + 0.25, -1.22), (0, 1.80, -1.42)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
    m.params.update({"seatTopY": seat_top, "handleY": hy})
    return m


def shoulder_press_machine():
    return _shoulder_press("shoulder-press-machine", "Shoulder Press Machine", plate=False, grip="neutral")


def plate_loaded_shoulder_press():
    return _shoulder_press("plate-loaded-shoulder-press", "Plate-Loaded Shoulder Press", plate=True, grip="overhand")


def shoulder_press_machine_overhand():
    """The pin-loaded press with the plate machine's overhand grips: the two pairs sit where the other's would, so a
    machine carrying both would put one hand's forearm through the other pair."""
    return _shoulder_press("shoulder-press-machine-overhand", "Shoulder Press Machine, Overhand Grips", plate=False, grip="overhand")


def plate_loaded_shoulder_press_neutral():
    return _shoulder_press("plate-loaded-shoulder-press-neutral", "Plate-Loaded Shoulder Press, Neutral Grips", plate=True, grip="neutral")


def plate_loaded_incline_press():
    return _incline_press("plate-loaded-incline-press", "Plate-Loaded Incline Press", plate=True)


def pin_loaded_incline_press():
    return _incline_press("pin-loaded-incline-press", "Pin-Loaded Incline Press", plate=False)


def _incline_press(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z against the reclined backrest; the arms come down from axles above and behind the head.",
        notes="`arm_L/R` turn about world X at the high rear axles; negative X rotation presses the handles forward and up.",
    )
    seat_top = 0.44
    _seat(m, seat_top, -0.10, 0.20, post_z=0.06)
    _back_pad(m, (0, 0.48, -0.13), 75, 0.86, width=0.30)
    m.beam((0, 0.07, -0.40), (0, 1.12, -0.40), 0.08, 0.08, up=(0, 0, 1), part="back_post")
    m.beam((0, 1.05, -0.40), (0, 1.05, -0.32), 0.06, 0.06)
    m.beam((0, 0.6, -0.40), (0, 0.6, -0.20), 0.06, 0.06)
    # The handles start just in front of the chest of a lifter leaning back on the pad and climb at 30-60°, so the
    # arms lock out pointing 35-40° above level rather than reaching it low on the arc.
    px, py, pz = 0.44, 1.92, -0.70
    _floor_frame(m, px + 0.08, -1.07, 0.30, cross=(0.30, -1.07))
    m.beam((0, 0.042, 0.30), (0, 0.042, -1.07), 0.07, 0.06)
    _press_frame(m, py, pz, px)
    hy, hz = 0.96, -0.07
    for sx, tag in SIDES:
        pivot = Vector((sx * px, py, pz))
        mount = Vector((sx * px, hy, hz))
        n = _press_lever(m, tag, sx, pivot, mount, px)
        g0 = Vector((sx * (px - 0.03), hy, hz))
        g1 = Vector((sx * 0.17, hy, hz))
        m.tube(g0, g1, 0.017, "mat_grip", n, 18, chamfer=0.003)
        m.disc(g1, (1, 0, 0), 0.024, 0.012, "mat_rubber", n, 18)
        # The palm faces down and forward, the wrist cocked back so the push runs from the heel of the hand into the
        # forearm, more so as the arm turns up toward lockout.
        m.handle(f"handle_{tag}", (g0 + g1) / 2, (1, 0, 0), (0, -0.906, 0.423), 0.017, (g0 - g1).length, "press", node=n)
        if plate:
            _horn(m, n, pivot.lerp(mount, 0.55) + Vector((sx * 0.035, 0, 0)), (sx, 0, 0), tag)
        else:
            # Cam stub over the axle, cabled back to the stack.
            m.beam(pivot, pivot + Vector((0, 0.14, -0.10)), 0.05, 0.04, node=n, up=(1, 0, 0))
        m.pivot(n, pivot, (1, 0, 0), -40, 8, node=n)
    if not plate:
        travel, _ = A.stack_tower(m, 0, -1.36, 1, "stack", height=2.0, plates=15, part="stack_tower")
        m.beam((0, 0.042, -1.07), (0, 0.042, -1.24), 0.07, 0.06)
        m.beam((0, py + 0.09, pz), (0, 2.03, -1.30), 0.06, 0.06)
        m.sweep([(px, py + 0.16, pz - 0.10), (0.1, py + 0.16, -1.0), (0, 2.0, -1.36)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
    m.params.update({"seatTopY": seat_top, "handleY": hy})
    return m


# ---------------------------------------------------------------------------
# Plate-loaded preacher curl
# ---------------------------------------------------------------------------


def preacher_curl_machine():
    m = Machine(
        "preacher-curl-machine",
        "Plate-Loaded Preacher Curl",
        facing="Lifter sits facing +Z with the backs of the upper arms on the 45° pad; the handle lever turns about the elbows.",
        notes="`lever` turns about world X through the elbows; negative X rotation curls the handles up toward the lifter.",
    )
    seat_top = 0.52
    _seat(m, seat_top, -0.34, -0.04, width=0.34, post_z=-0.19)
    a = math.radians(45)
    up = Vector((0, math.sin(a), -math.cos(a)))
    nrm = Vector((0, math.cos(a), math.sin(a)))
    top = Vector((0, 0.90, 0.02))
    pad_len, pad_w = 0.40, 0.52
    # A thin pad with a rounded top lip, which tucks into the armpits with the chest close in behind it.
    m.pad(top - up * (pad_len / 2) - nrm * 0.025, (pad_w, 0.05, pad_len), rot=frame_quat(up, nrm), radius=0.022, part="arm_pad")
    m.box(top - up * (pad_len / 2) - nrm * 0.056, (pad_w - 0.1, 0.012, pad_len - 0.05), "mat_frame", rot=frame_quat(up, nrm), bevel=0.002)
    m.surface("arm_pad", top, nrm, -up)
    under = top - up * 0.22 - nrm * 0.09
    m.beam((0, 0.07, 0.30), under, 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    A.floor_beam_z(m, 0, -0.60, 0.70, w=0.09)
    m.beam((-0.40, 0.042, 0.70), (0.40, 0.042, 0.70), 0.07, 0.06)
    m.beam((-0.26, 0.042, -0.60), (0.26, 0.042, -0.60), 0.07, 0.06)
    for x in (0.40, -0.40):
        A.floor_foot(m, x, 0.70, 0.07, 0.08)
    for x in (0.26, -0.26):
        A.floor_foot(m, x, -0.60, 0.07, 0.08)
    # The axle runs through the elbows as they rest near the pad's low edge.
    pivot = top - up * 0.19 + nrm * 0.045
    hub_x = pad_w / 2 + 0.09
    for sx in (1, -1):
        m.beam((sx * (hub_x + 0.06), 0.07, 0.70), (sx * (hub_x + 0.06), pivot.y, pivot.z), 0.06, 0.06, up=(1, 0, 0))
        m.beam((sx * (hub_x + 0.06), 0.07, pivot.z + 0.0), (sx * (hub_x + 0.06), pivot.y - 0.04, pivot.z), 0.06, 0.06, up=(0, 0, 1))
        m.beam((sx * (hub_x + 0.06), 0.042, 0.70), (sx * (hub_x + 0.06), 0.042, pivot.z), 0.06, 0.05)
    m.node("lever", pivot)
    forearm = -up
    reach = 0.36
    bar = pivot + forearm * reach + nrm * 0.035
    for sx, tag in SIDES:
        hub = Vector((sx * hub_x, pivot.y, pivot.z))
        _hub(m, "lever", hub, (1, 0, 0), r=0.055)
        arm_end = Vector((sx * (hub_x - 0.01), bar.y, bar.z))
        m.beam(hub, arm_end, 0.05, 0.04, node="lever", up=(1, 0, 0))
    m.tube(Vector((-(hub_x - 0.01), bar.y, bar.z)), Vector((hub_x - 0.01, bar.y, bar.z)), 0.0145, "mat_chrome", "lever", 18)
    for sx, tag in SIDES:
        g0 = Vector((sx * 0.08, bar.y, bar.z))
        g1 = Vector((sx * 0.28, bar.y, bar.z))
        m.tube(g0, g1, 0.017, "mat_grip", "lever", 18, chamfer=0.003)
        m.handle(f"handle_{tag}", (g0 + g1) / 2, (1, 0, 0), nrm, 0.017, (g1 - g0).length, "hang", node="lever")
    # The horn rides its own arm outside the upright, re-pinned on the axle for the triceps extension: the factory's
    # `mode: "extension"` turns it 155° round so the plates sit behind the axle and resist straightening the elbows.
    arm_x = hub_x + 0.115
    m.tube(Vector((hub_x + 0.04, pivot.y, pivot.z)), Vector((arm_x + 0.015, pivot.y, pivot.z)), 0.018, "mat_chrome", None, 14)
    m.node("horn_arm", pivot, parent="lever")
    m.disc(Vector((arm_x, pivot.y, pivot.z)), (1, 0, 0), 0.04, 0.02, "mat_frame", "horn_arm", 20, chamfer=0.003)
    horn_base = pivot + forearm * 0.20 + Vector((arm_x + 0.01, 0, 0))
    m.beam(Vector((arm_x, pivot.y, pivot.z)), Vector((arm_x, horn_base.y, horn_base.z)), 0.03, 0.03, node="horn_arm", up=(1, 0, 0))
    _horn(m, "horn_arm", horn_base, (1, 0, 0), "L", length=0.19)
    # Rubber stop the lever rests on with the elbows straight.
    stop = pivot + forearm * 0.24 - nrm * 0.06 + Vector((hub_x - 0.01, 0, 0))
    m.box(stop + Vector((0, -0.03, 0)), (0.05, 0.03, 0.05), "mat_rubber", bevel=0.004)
    m.pivot("lever", pivot, (1, 0, 0), -150, 10, node="lever")
    m.params.update({"seatTopY": seat_top, "reach": reach, "asymmetric": "One plate horn, on the lifter's left."})
    return m


# ---------------------------------------------------------------------------
# Plate-loaded seated dip
# ---------------------------------------------------------------------------


GRIP_TILT = 55


def seated_dip_machine():
    return _seated_dip("seated-dip-machine", "Plate-Loaded Seated Dip", plate=True)


def pin_loaded_seated_dip():
    return _seated_dip("pin-loaded-seated-dip", "Pin-Loaded Seated Dip", plate=False)


def _seated_dip(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z, back on the short pad, hands on the forward-pointing grips beside the torso.",
        notes="`arm_L/R` are see-saws on axles behind the seat: positive X rotation pushes the grips down"
        + (" and lifts the plate horns at the back." if plate else " and draws the cable to the stack.")
        + " `handle_*` is the narrow (triceps) grip, `wide_*` the outer (chest) one; `thigh_pad` slides on its rail.",
    )
    seat_top = 0.44
    _seat(m, seat_top, -0.10, 0.20, post_z=0.06)
    _back_pad(m, (0, 0.48, -0.12), 86, 0.52, width=0.30)
    m.beam((0, 0.07, -0.30), (0, 0.98, -0.30), 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam((0, 0.9, -0.30), (0, 0.9, -0.20), 0.05, 0.05)
    # The arms run outside the elbows of a chest dip's stretch, where the elbows ride back and up beside the arm beams.
    px, py, pz = 0.45, 0.68, -0.90
    rail_x = px + 0.11
    _floor_frame(m, rail_x, -1.15, 0.32, cross=(0.32, -1.15))
    m.beam((0, 0.042, 0.32), (0, 0.042, -1.15), 0.07, 0.06)
    for sx, tag in SIDES:
        x = sx * rail_x
        m.beam((x, 0.07, pz), (x, py + 0.04, pz), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((x, 0.07, pz + 0.35), (x, py * 0.6, pz + 0.04), 0.05, 0.05, up=(1, 0, 0))
        m.beam((x, py, pz), (sx * (px + 0.04), py, pz), 0.05, 0.05)
    hy, hz = 0.94, -0.03
    # The forearm turns from pointing back at the bottom of the dip to plumb at lockout, so the grips tilt nose-up to
    # the middle of that sweep and the wrist deviates no further either way than it can.
    gx, tilt = 0.24, math.radians(GRIP_TILT)
    along = Vector((0, math.sin(tilt), math.cos(tilt)))
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        pivot = Vector((sx * px, py, pz))
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0))
        front = Vector((sx * px, hy + 0.02, hz + 0.10))
        back = pivot + (pivot - front).normalized() * 0.45
        m.beam(back, front, 0.06, 0.05, node=n, up=(1, 0, 0))
        c = Vector((sx * gx, hy, hz - 0.0025))
        g0 = c + along * 0.0875
        g1 = c - along * 0.0875
        m.beam(front, Vector((sx * (gx - 0.015), hy + 0.02, hz + 0.10)), 0.04, 0.04, node=n)
        m.beam(Vector((sx * gx, hy + 0.02, hz + 0.10)), g0 + along * 0.012, 0.035, 0.03, node=n)
        m.tube(g0, g1, 0.017, "mat_grip", n, 18, chamfer=0.003)
        m.disc(g1, along, 0.024, 0.012, "mat_rubber", n, 18)
        m.handle(f"handle_{tag}", (g0 + g1) / 2, tuple(along), (-sx, 0, 0), 0.017, (g0 - g1).length, "press", node=n)
        # The chest dip's grip, 6 cm further out and 14 cm down on a bracket below the arm: the forearm on it must
        # clear the arm's beam outside it, and the fingers the narrow grip above.
        wx = gx + 0.06
        wc = Vector((sx * wx, hy - 0.14, hz - 0.0025))
        w0 = wc + along * 0.0875
        w1 = wc - along * 0.0875
        # Carried from its lower end: the forearm comes down onto the upper end of the grip.
        m.beam(Vector((sx * px, hy + 0.02, hz + 0.10)), Vector((sx * (px + 0.02), w1.y - 0.012, w1.z - 0.012)), 0.035, 0.03, node=n)
        m.beam(Vector((sx * (px + 0.02), w1.y - 0.012, w1.z - 0.012)), Vector((sx * (wx + 0.015), w1.y - 0.012, w1.z - 0.012)), 0.03, 0.03, node=n)
        m.tube(w0, w1, 0.017, "mat_grip", n, 18, chamfer=0.003)
        m.disc(w0, along, 0.024, 0.012, "mat_rubber", n, 18)
        m.handle(f"wide_{tag}", wc, tuple(along), (-sx, 0, 0), 0.017, (w0 - w1).length, "press", node=n)
        if plate:
            _horn(m, n, back + Vector((sx * 0.035, 0, 0)), (sx, 0, 0), tag)
        else:
            m.point(f"cable_{tag}", back, node=n)
        m.pivot(n, pivot, (1, 0, 0), -12, 40, node=n)
    _dip_thigh_pad(m, seat_top, rail_x)
    if not plate:
        tz = -1.66
        travel, _ = A.stack_tower(m, 0, tz, 1, "stack", height=1.50, plates=14, part="stack_tower")
        m.beam((0, 0.042, -1.15), (0, 0.042, tz + 0.17), 0.07, 0.06)
        for sx in (1, -1):
            m.sweep([(sx * px, py - 0.30, pz - 0.40), (sx * 0.12, 1.2, tz + 0.10), (0, 1.48, tz)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
    m.params.update({"seatTopY": seat_top, "handleArm": (Vector((px, hy, hz)) - Vector((px, py, pz))).length, "hornArm": 0.45})
    return m


def _dip_thigh_pad(m, seat_top, rail_x):
    """Roller over the thighs on a post from the lifter's left rail, sliding up and down its own `thigh_pad` rail: it
    holds the lifter on the seat against the push down on the grips. Bind leaves it 3 cm over the lifter's thighs."""
    y = seat_top + 0.215
    z = 0.20
    m.node("thigh_pad", (0, y, z))
    m.beam((rail_x, 0.07, z + 0.06), (rail_x, y - 0.14, z + 0.06), 0.06, 0.06, up=(0, 0, 1))
    m.beam((rail_x, y - 0.22, z + 0.06), (rail_x, y + 0.04, z + 0.06), 0.045, 0.045, node="thigh_pad", up=(0, 0, 1))
    m.beam((rail_x, y + 0.04, z + 0.06), (rail_x, y + 0.04, z), 0.045, 0.045, node="thigh_pad")
    m.tube((rail_x, y + 0.04, z), (0.24, y, z), 0.018, "mat_chrome", "thigh_pad", 14)
    m.tube((0.24, y, z), (-0.24, y, z), 0.016, "mat_chrome", "thigh_pad", 14)
    for sx, tag in SIDES:
        c = Vector((sx * 0.12, y, z))
        m.revolve(c - Vector((0.09, 0, 0)), (1, 0, 0), [(0, 0), (0.042, 0), (0.05, 0.01), (0.05, 0.17), (0.042, 0.18), (0, 0.18)], "mat_pad", "thigh_pad", 24)
        m.collider(f"thigh_pad_{tag}", "capsule", (0.05, 0.08, 0), c, mat="mat_pad", node="thigh_pad")
        m.surface(f"thigh_pad_{tag}", c - Vector((0, 0.05, 0)), (0, -1, 0), (0, 0, 1), node="thigh_pad")
    A.pop_pin(m, (rail_x, y - 0.17, z + 0.09), (0, 0, 1))
    m.rail("thigh_pad", (0, y, z), (0, 1, 0), -0.08, 0.10, node="thigh_pad")


# ---------------------------------------------------------------------------
# Ab crunch machine with overhead handles
# ---------------------------------------------------------------------------


def ab_crunch_machine():
    return ab_crunch_frame(
        "ab-crunch-machine",
        "Ab Crunch Machine",
        facing="Lifter sits facing +Z against the low back pad, hands on the handles beside the head, elbows against the pads in front.",
        notes="`arm` turns about world X at the side axles; positive X rotation carries the handles and elbow pads forward and down.",
    )


def ab_crunch_frame(mid, name, facing, notes, arm=None, plate=False):
    """The seated crunch: seat, low back pad and a frame on side axles at the lifter's lower ribs. `arm(m, px, py, pz)`
    builds what the frame carries in place of the overhead handles and elbow pads; `plate` swaps the stack for horns."""
    m = Machine(mid, name, facing=facing, notes=notes)
    seat_top = 0.44
    _seat(m, seat_top, -0.10, 0.20, post_z=0.06)
    _back_pad(m, (0, 0.50, -0.13), 86, 0.46, width=0.34)
    m.beam((0, 0.07, -0.30), (0, 0.92, -0.30), 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam((0, 0.80, -0.30), (0, 0.80, -0.20), 0.05, 0.05)
    px, py, pz = 0.36, 0.76, -0.06
    rail_x = px + 0.10
    _floor_frame(m, rail_x, -0.95, 0.30, cross=(0.30, -0.95))
    m.beam((0, 0.042, 0.30), (0, 0.042, -0.95), 0.07, 0.06)
    for sx, tag in SIDES:
        x = sx * rail_x
        m.beam((x, 0.07, pz), (x, py - 0.04, pz), 0.07, 0.07, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((x, 0.07, pz - 0.45), (x, py * 0.6, pz - 0.03), 0.05, 0.05, up=(1, 0, 0))
    travel = None
    if not plate:
        travel, _ = A.stack_tower(m, 0, -0.80, 1, "stack", height=1.60, plates=12, part="stack_tower")
        m.sweep([(rail_x, py, pz - 0.05), (0.2, 1.2, -0.5), (0, 1.64, -0.80)], 0.004, "mat_cable", None, 8)
    m.node("arm", (0, py, pz))
    (arm or _overhead_handles)(m, px, py, pz)
    m.pivot("arm", Vector((0, py, pz)), (1, 0, 0), -5, 50, node="arm")
    m.params["seatTopY"] = seat_top
    if travel is not None:
        m.params["stackTravel"] = travel
    return m


def _overhead_handles(m, px, py, pz):
    # Fitted to the seated lifter: elbows on the pads a little below the shoulders and in front of the chest, forearms
    # near plumb up to grips beside the head.
    hy, hx = 1.32, 0.165
    gz0, gz1 = 0.07, 0.235
    elbow = Vector((0.19, 0.99, 0.27))
    for sx, tag in SIDES:
        pivot = Vector((sx * px, py, pz))
        _hub(m, "arm", pivot, (1, 0, 0), r=0.055)
        m.beam(pivot, Vector((sx * px, hy + 0.04, pz)), 0.05, 0.05, node="arm", up=(0, 0, 1))
        m.beam(Vector((sx * px, hy + 0.04, pz)), Vector((sx * (hx + 0.01), hy + 0.04, pz)), 0.04, 0.04, node="arm")
        g0 = Vector((sx * hx, hy, gz0))
        g1 = Vector((sx * hx, hy, gz1))
        m.beam(Vector((sx * hx, hy + 0.04, pz)), Vector((sx * hx, hy + 0.04, gz0 - 0.03)), 0.03, 0.03, node="arm")
        m.beam(Vector((sx * hx, hy + 0.04, gz0 - 0.03)), g0 + Vector((0, 0.0, -0.005)), 0.03, 0.03, node="arm", up=(1, 0, 0))
        m.tube(g0, g1, 0.017, "mat_grip", "arm", 18, chamfer=0.003)
        m.disc(g1, (0, 0, 1), 0.024, 0.012, "mat_rubber", "arm", 18)
        m.handle(f"handle_{tag}", (g0 + g1) / 2, (0, 0, 1), (-sx, 0, 0), 0.017, (g1 - g0).length, "neutral", node="arm")
        # Elbow pad in front of each elbow, on a bracket forward from the arm.
        e = Vector((sx * elbow.x, elbow.y, elbow.z))
        pad_c = e + Vector((0, 0, 0.075))
        m.beam(Vector((sx * px, e.y, pz)), Vector((sx * px, e.y, pad_c.z + 0.04)), 0.04, 0.04, node="arm")
        m.beam(Vector((sx * px, e.y, pad_c.z + 0.04)), Vector((sx * (elbow.x - 0.03), e.y, pad_c.z + 0.04)), 0.035, 0.035, node="arm")
        m.pad(pad_c, (0.12, 0.16, 0.06), node="arm", part=f"elbow_pad_{tag}", radius=0.02)
        m.surface(f"elbow_pad_{tag}", pad_c - Vector((0, 0, 0.03)), (0, 0, -1), (0, 1, 0), node="arm")


LEVER_MACHINES = [
    pec_deck,
    pec_deck_overhand,
    pec_deck_arm_pads,
    plate_loaded_pec_deck,
    shoulder_press_machine,
    plate_loaded_shoulder_press,
    shoulder_press_machine_overhand,
    plate_loaded_shoulder_press_neutral,
    plate_loaded_incline_press,
    pin_loaded_incline_press,
    preacher_curl_machine,
    seated_dip_machine,
    pin_loaded_seated_dip,
    ab_crunch_machine,
]
