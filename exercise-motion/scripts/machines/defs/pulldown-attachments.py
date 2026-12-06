"""Pulldown machines, the loaded 45° back extension, cable attachments and belts.

Sources and fit evidence for every model are in `exercise-motion/docs/machines/pulldown-attachments.md`. Levers are
built at a design angle (the handle level with its axle) and turned to their rest stop for the bind pose, so their
numbers read as the arc the hands ride rather than as the parked machine.
"""

import math

import bmesh
from mathutils import Quaternion, Vector

import assemblies as A
from lever_machines import _horn, _hub, _seat
from lib import Machine, _extract, frame_quat, v

SIDES = ((1, "L"), (-1, "R"))
S2 = math.sqrt(0.5)


class Lever:
    """Maps a lever's design pose to its bind pose: a turn of `bind_deg` about `axis` through `pivot`."""

    def __init__(self, pivot, axis, bind_deg):
        self.pivot = v(pivot)
        self.axis = v(axis).normalized()
        self.q = Quaternion(self.axis, math.radians(bind_deg))

    def p(self, point):
        return self.pivot + self.q @ (v(point) - self.pivot)

    def d(self, direction):
        return self.q @ v(direction)

    def rot(self, q=None):
        return self.q @ (q or Quaternion())


def _lever_tube(m, lev, node, points, r, mat="mat_frame", fillet=0.08, sides=14):
    m.sweep([lev.p(p) for p in points], r, mat, node, sides, fillet=fillet)


def _rubber_stop(m, pos, size, node=None):
    m.box(pos, size, "mat_rubber", node=node, bevel=0.004)


def _counter_arm_stop(m, sx, ux, hub_x, py, pz, below_deg, along, arm_r=0.03):
    """The bumper a counter-arm parks on, under its rest line `below_deg` down from the axle, on a beam from the
    upright. The arm rises off it as the handles come down, so it sits on the arm's lower side."""
    a = math.radians(below_deg)
    d = Vector((0, -math.sin(a), math.cos(a)))
    n = Vector((0, -math.cos(a), -math.sin(a)))
    size = (0.07, 0.04, 0.06)
    c = Vector((sx * (hub_x - 0.005), py, pz)) + d * along + n * (arm_r + abs(n.y) * size[1] / 2 + abs(n.z) * size[2] / 2 + 0.001)
    _rubber_stop(m, c, size)
    m.beam((sx * ux, c.y - 0.04, pz), (sx * (hub_x - 0.005), c.y - 0.04, c.z), 0.04, 0.04)


# ---------------------------------------------------------------------------
# Lever pulldown (pin-loaded and plate-loaded iso-lateral)
# ---------------------------------------------------------------------------

# The lifter sits with his pelvis over z = 0. His shoulders (leaning back 10°) sit at about (±0.19, 1.04, -0.10); the
# arc below carries a hand from 0.66 m over them, arms 10° forward of vertical, to the height of the top of the
# shoulders beside the ears, which the catalog gives as the finish.
LP_PIVOT = (0.80, 1.344)  # (z, y) of both axles
LP_RADIUS = 0.85  # axle to the grip bar's axis
LP_REST = 35  # the arm parks on its stop with the bar 35° above the axle
LP_TRAVEL = 75  # from the rest stop to the lower stop
LP_COUNTER = 25  # the counter-arm's drop below the axle at the design angle
LP_CONVERGE = 5  # axle tilt, degrees: the handles close in about 5 cm over a full pull
LP_HUB_X = 0.50
LP_BAR_IN = 0.13  # inner end of each grip bar
LP_BAR_OUT = LP_HUB_X
LP_GRIP_R = 0.016


def _lever_pulldown(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z toward the axles, thighs under the roller; the arms come back over his head from axles in front at head height.",
        notes="`arm_L/R` turn about their axles (`pivots.arm_L/R`); a positive turn pulls the handles down from the rest stop. The axles tilt 5° so the handles close in as they come down.",
    )
    seat_top = 0.47
    _seat(m, seat_top, -0.18, 0.18, width=0.38, post_z=0.0, travel=(-0.06, 0.08))
    # Floor: a spine under the seat running out to the front frame, which carries the axles and the load.
    pz, py = LP_PIVOT
    A.floor_beam_z(m, 0, -0.42, 1.30, w=0.09)
    m.beam((-0.26, 0.042, -0.38), (0.26, 0.042, -0.38), 0.07, 0.06)
    for x in (0.26, -0.26):
        A.floor_foot(m, x, -0.38, 0.07, 0.08)
    ux = 0.42
    for sx in (1, -1):
        A.floor_beam_z(m, sx * ux, pz - 0.10, 1.30, w=0.075)
        A.post(m, sx * ux, pz, 0.072, py + 0.06, part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((sx * ux, 0.07, 1.26), (sx * ux, py - 0.25, pz + 0.04), 0.05, 0.05, up=(1, 0, 0))
        # Axle stub out to the hub.
        m.tube((sx * (ux - 0.03), py, pz), (sx * (LP_HUB_X - 0.03), py, pz), 0.024, "mat_chrome", None, 16)
    m.beam((-ux, 0.042, pz), (ux, 0.042, pz), 0.07, 0.06)
    m.beam((-ux, 0.042, 1.26), (ux, 0.042, 1.26), 0.07, 0.06)
    m.beam((-ux, py + 0.03, pz), (ux, py + 0.03, pz), 0.07, 0.07, part="top_bar")

    # Thigh roller on a telescoping post between the shins, as on `lat-pulldown`: the bind height meets the thighs
    # of a lifter on the bind seat; lower it a few centimetres to press them.
    roll_y, roll_z, post_z = 0.66, 0.22, 0.36
    m.beam((0, 0.07, post_z), (0, 0.48, post_z), 0.07, 0.07, up=(0, 0, 1))
    m.node("thigh_pad", (0, roll_y, roll_z))
    m.beam((0, 0.40, post_z), (0, roll_y, post_z), 0.055, 0.055, node="thigh_pad", up=(0, 0, 1))
    m.beam((0, roll_y, post_z), (0, roll_y, roll_z), 0.05, 0.05, node="thigh_pad")
    A.pop_pin(m, (0, 0.45, post_z + 0.035), (0, 0, 1), node="thigh_pad")
    for s in (1, -1):
        m.revolve((s * 0.035, roll_y, roll_z), (s, 0, 0), [(0, 0), (0.052, 0.0), (0.058, 0.01), (0.058, 0.17), (0.05, 0.19), (0, 0.19)], "mat_pad", "thigh_pad", 28)
    m.tube((-0.04, roll_y, roll_z), (0.04, roll_y, roll_z), 0.02, "mat_chrome", "thigh_pad", 14)
    m.collider("thigh_pad", "capsule", (0.058, 0.32, 0), (0, roll_y, roll_z), node="thigh_pad")
    for s, tag in SIDES:
        m.surface(f"thigh_pad_{tag}", (s * 0.12, roll_y - 0.058, roll_z), (0, -1, 0), (0, 0, 1), node="thigh_pad")
    m.rail("thigh_pad", (0, roll_y, roll_z), (0, 1, 0), -0.10, 0.10, node="thigh_pad")

    phi = math.radians(LP_CONVERGE)
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        pivot = Vector((sx * LP_HUB_X, py, pz))
        axis = Vector((-math.cos(phi), sx * math.sin(phi), 0))
        lev = Lever(pivot, axis, -LP_REST)
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0), r=0.065)
        hx = sx * LP_HUB_X
        bar_z = pz - LP_RADIUS
        # The arm climbs from the hub, runs back well above the head and drops to the outer end of the grip bar, so
        # nothing but the bar's inner end comes near the head at the finish.
        _lever_tube(m, lev, n, [(hx, py, pz), (hx, py + 0.42, pz - 0.05), (hx, py + 0.42, bar_z + 0.10), (hx, py + 0.03, bar_z)], 0.03, fillet=0.10)
        # Grip bar: straight from the drop inward, foam-sleeved where the hands go, a rubber cap on the free end.
        g_in = Vector((sx * LP_BAR_IN, py, bar_z))
        g_out = Vector((hx, py, bar_z))
        m.tube(lev.p(g_out + Vector((sx * 0.02, 0, 0))), lev.p(g_in), 0.0145, "mat_chrome", n, 18)
        m.tube(lev.p(Vector((sx * (LP_BAR_IN + 0.01), py, bar_z))), lev.p(Vector((sx * 0.45, py, bar_z))), LP_GRIP_R, "mat_grip", n, 18, chamfer=0.003)
        m.disc(lev.p(g_in - Vector((sx * 0.006, 0, 0))), lev.d((1, 0, 0)), 0.021, 0.012, "mat_rubber", n, 18)
        # Neutral hook: rises off the bar near its inner end and runs forward, the grip along +Z.
        hk = sx * 0.17
        hy = py + 0.065
        m.sweep([lev.p(p) for p in [(hk, py, bar_z), (hk, hy, bar_z + 0.02), (hk, hy, bar_z + 0.20), (hk, py + 0.02, bar_z + 0.23)]], 0.0125, "mat_chrome", n, 12, fillet=0.03)
        m.tube(lev.p((hk, hy, bar_z + 0.05)), lev.p((hk, hy, bar_z + 0.19)), LP_GRIP_R, "mat_grip", n, 18, chamfer=0.003)

        # Handles, all on the arm. A hand hanging under the bar has its palm up; the neutral palms face each other.
        up = lev.d((0, 1, 0))
        along = lev.d((sx, 0, 0))
        on_bar = lambda x: lev.p((sx * x, py, bar_z))  # noqa: E731
        m.handle(f"bar_{tag}", (on_bar(LP_BAR_IN + 0.01) + on_bar(0.45)) / 2, along, up, LP_GRIP_R, 0.44 - LP_BAR_IN, "bar", node=n)
        for key, x in (("underhand", 0.23), ("overhand", 0.27), ("wide", 0.38)):
            m.handle(f"{key}_{tag}", on_bar(x), along, up, LP_GRIP_R, 0.10, "bar", node=n)
        m.handle(f"neutral_{tag}", lev.p((hk, hy, bar_z + 0.12)), lev.d((0, 0, 1)), lev.d((-sx, 0, 0)), LP_GRIP_R, 0.14, "neutral", node=n)
        m.point(f"barEnd_{tag}", on_bar(LP_BAR_IN), node=n)

        # Counter-arm forward and down from the hub: it lifts the load as the handles come down.
        fwd = Vector((0, -math.sin(math.radians(LP_COUNTER)), math.cos(math.radians(LP_COUNTER))))
        tip = pivot + fwd * 0.52
        _lever_tube(m, lev, n, [pivot, tip], 0.03, fillet=0.0)
        if plate:
            _horn(m, n, lev.p(pivot + fwd * 0.50 + Vector((sx * 0.035, 0, 0))), lev.d((sx, 0, 0)), tag)
        else:
            # Cam behind the axle, cabled to the stack.
            m.beam(lev.p(pivot), lev.p(pivot + Vector((0, 0.10, 0.14))), 0.05, 0.04, node=n, up=lev.d((1, 0, 0)))
        # The rest stop: the counter-arm parks on a bumper on the upright's top bar.
        m.pivot(n, pivot, axis, 0, LP_TRAVEL, node=n)
    for sx in (1, -1):
        _counter_arm_stop(m, sx, ux, LP_HUB_X, py, pz, LP_COUNTER + LP_REST, 0.40)
    if not plate:
        travel, _ = A.stack_tower(m, 0, 1.40, -1, "stack", height=1.70, plates=15, part="stack_tower")
        A.floor_beam_z(m, 0, 1.26, 1.62, w=0.09, feet=False)
        for sx in (1, -1):
            m.sweep([(sx * (LP_HUB_X - 0.06), py + 0.10, pz + 0.12), (sx * 0.10, 1.62, 1.30), (0, 1.66, 1.40)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
    m.params.update({"seatTopY": seat_top, "leverRadius": LP_RADIUS, "restDeg": LP_REST, "travelDeg": LP_TRAVEL})
    return m


def lever_pulldown():
    return _lever_pulldown("lever-pulldown", "Lever Lat Pulldown (pin-loaded)", plate=False)


def plate_loaded_lever_pulldown():
    return _lever_pulldown("plate-loaded-lever-pulldown", "Plate-Loaded Iso-Lateral Lat Pulldown", plate=True)


# ---------------------------------------------------------------------------
# Chest-supported front pulldown (pin-loaded, a stack per arm; plate-loaded, a horn per arm)
# ---------------------------------------------------------------------------

# The torso stays upright against the chest pad, so the shoulders sit at about (±0.19, 1.05, -0.01). Each handle runs
# from overhead, arms 15° in front of vertical, to the side of the chest pad level with the lower chest.
FP_PIVOT = (0.88, 1.30)
FP_RADIUS = 0.82
FP_REST = 40
FP_TRAVEL = 90
FP_COUNTER = 20
FP_HUB_X = 0.46
FP_HANDLE_X = 0.21


def _front_pulldown(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z with his chest on the pad and thighs under the roller; the arms come back over him from axles in front.",
        notes="`arm_L/R` turn about their axles; a positive turn pulls the handles down from the rest stop. The chest pad slides along Z (`rails.chest_pad`).",
    )
    seat_top = 0.47
    _seat(m, seat_top, -0.18, 0.16, width=0.36, post_z=-0.02, travel=(-0.06, 0.08))
    pz, py = FP_PIVOT
    A.floor_beam_z(m, 0, -0.40, 1.35, w=0.09)
    m.beam((-0.26, 0.042, -0.36), (0.26, 0.042, -0.36), 0.07, 0.06)
    for x in (0.26, -0.26):
        A.floor_foot(m, x, -0.36, 0.07, 0.08)
    ux = 0.38
    for sx in (1, -1):
        A.floor_beam_z(m, sx * ux, pz - 0.10, 1.35, w=0.075)
        A.post(m, sx * ux, pz, 0.072, py + 0.06, part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((sx * ux, 0.07, 1.30), (sx * ux, py - 0.25, pz + 0.04), 0.05, 0.05, up=(1, 0, 0))
        m.tube((sx * (ux - 0.03), py, pz), (sx * (FP_HUB_X - 0.03), py, pz), 0.024, "mat_chrome", None, 16)
    m.beam((-ux, 0.042, pz), (ux, 0.042, pz), 0.07, 0.06)
    m.beam((-ux, 0.042, 1.31), (ux, 0.042, 1.31), 0.07, 0.06)
    m.beam((-ux, py + 0.03, pz), (ux, py + 0.03, pz), 0.07, 0.07, part="top_bar")

    # One post between the shins carries the thigh roller and, above it, the chest pad.
    post_z = 0.36
    m.beam((0, 0.07, post_z), (0, 1.02, post_z), 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    roll_y, roll_z = 0.64, 0.26
    m.node("thigh_pad", (0, roll_y, roll_z))
    m.beam((0, roll_y, post_z - 0.035), (0, roll_y, roll_z), 0.045, 0.045, node="thigh_pad")
    A.pop_pin(m, (0.035, roll_y, post_z), (1, 0, 0), node="thigh_pad")
    m.box((0, roll_y, post_z), (0.10, 0.10, 0.10), "mat_frame", node="thigh_pad", bevel=0.008)
    for s in (1, -1):
        m.revolve((s * 0.035, roll_y, roll_z), (s, 0, 0), [(0, 0), (0.052, 0.0), (0.058, 0.01), (0.058, 0.17), (0.05, 0.19), (0, 0.19)], "mat_pad", "thigh_pad", 28)
    m.tube((-0.04, roll_y, roll_z), (0.04, roll_y, roll_z), 0.02, "mat_chrome", "thigh_pad", 14)
    m.collider("thigh_pad", "capsule", (0.058, 0.32, 0), (0, roll_y, roll_z), node="thigh_pad")
    for s, tag in SIDES:
        m.surface(f"thigh_pad_{tag}", (s * 0.12, roll_y - 0.058, roll_z), (0, -1, 0), (0, 0, 1), node="thigh_pad")
    m.rail("thigh_pad", (0, roll_y, roll_z), (0, 1, 0), -0.10, 0.08, node="thigh_pad")

    # Chest pad: leans back 8° so its top meets the chest of a lifter sitting tall, the face under the sternal notch.
    tilt = math.radians(8)
    pu = Vector((0, math.cos(tilt), -math.sin(tilt)))
    pn = Vector((0, -math.sin(tilt), -math.cos(tilt)))
    face_c = Vector((0, 0.865, 0.135))
    m.node("chest_pad", face_c)
    q = frame_quat(pu, -pn)
    m.pad(face_c - pn * 0.035, (0.28, 0.07, 0.27), node="chest_pad", rot=q, part="chest_pad", radius=0.03)
    m.box(face_c - pn * 0.076, (0.20, 0.012, 0.22), "mat_frame", node="chest_pad", rot=q, bevel=0.002)
    m.beam(face_c - pn * 0.08, (0, face_c.y, post_z - 0.035), 0.05, 0.05, node="chest_pad")
    m.box((0, face_c.y, post_z), (0.10, 0.10, 0.10), "mat_frame", node="chest_pad", bevel=0.008)
    A.pop_pin(m, (0, face_c.y + 0.05, post_z), (0, 1, 0), node="chest_pad")
    m.surface("chest", face_c, pn, pu, node="chest_pad")
    m.rail("chest_pad", face_c, (0, 0, 1), -0.06, 0.12, node="chest_pad")
    # The free hand's handle, across the top of the post in front of the pad.
    m.beam((0, 1.02, post_z), (0, 1.02, post_z + 0.06), 0.04, 0.04)
    m.tube((-0.11, 1.02, post_z + 0.08), (0.11, 1.02, post_z + 0.08), 0.0145, "mat_chrome", None, 16)
    m.tube((-0.09, 1.02, post_z + 0.08), (0.09, 1.02, post_z + 0.08), 0.016, "mat_grip", None, 18, chamfer=0.003)
    m.beam((0, 1.02, post_z + 0.06), (0, 1.02, post_z + 0.08), 0.03, 0.03)
    m.handle("center", (0, 1.02, post_z + 0.08), (1, 0, 0), (0, 1, 0), 0.016, 0.18, "bar")

    for sx, tag in SIDES:
        n = f"arm_{tag}"
        pivot = Vector((sx * FP_HUB_X, py, pz))
        axis = Vector((-1, 0, 0))
        lev = Lever(pivot, axis, -FP_REST)
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0), r=0.065)
        hx = sx * FP_HUB_X
        hz = pz - FP_RADIUS
        gx = sx * FP_HANDLE_X
        # Up from the hub, back over the shoulders, then down and in to the handle.
        _lever_tube(m, lev, n, [(hx, py, pz), (hx, py + 0.40, pz - 0.06), (hx, py + 0.40, hz + 0.16), (hx, py + 0.10, hz), (gx + sx * 0.12, py, hz)], 0.03, fillet=0.09)
        # Underhand handle turned 20° toward neutral: its outer end tilts back and up, the way a forearm pronates.
        t = math.radians(20)
        hax = Vector((sx * math.cos(t), math.sin(t) * S2, -math.sin(t) * S2)).normalized()
        c = Vector((gx, py, hz))
        a0, a1 = c - hax * 0.07, c + hax * 0.07
        m.tube(lev.p(a1 + hax * 0.012), lev.p((gx + sx * 0.12, py, hz)), 0.014, "mat_chrome", n, 14)
        m.tube(lev.p(a0), lev.p(a1), 0.016, "mat_grip", n, 18, chamfer=0.003)
        m.disc(lev.p(a0 - hax * 0.006), lev.d(hax), 0.022, 0.012, "mat_rubber", n, 18)
        # Underhand, the palm faces back toward the lifter and up: "up" turned 65° about the handle, which is where an
        # underhand hand settles on it with the forearm in line from the overhead reach down to the chest.
        up = Vector((0, 1, 0))
        up = (up - hax * up.dot(hax)).normalized()
        r = math.radians(-65 * sx)
        palm = up * math.cos(r) + hax.cross(up) * math.sin(r)
        m.handle(f"handle_{tag}", lev.p(c), lev.d(hax), lev.d(palm), 0.016, 0.13, "bar", node=n)
        fwd = Vector((0, -math.sin(math.radians(FP_COUNTER)), math.cos(math.radians(FP_COUNTER))))
        _lever_tube(m, lev, n, [pivot, pivot + fwd * 0.50], 0.03, fillet=0.0)
        if plate:
            _horn(m, n, lev.p(pivot + fwd * 0.48 + Vector((sx * 0.035, 0, 0))), lev.d((sx, 0, 0)), tag)
        else:
            m.beam(lev.p(pivot), lev.p(pivot + Vector((0, 0.10, 0.14))), 0.05, 0.04, node=n, up=lev.d((1, 0, 0)))
        m.pivot(n, pivot, axis, 0, FP_TRAVEL, node=n)
    for sx in (1, -1):
        _counter_arm_stop(m, sx, ux, FP_HUB_X, py, pz, FP_COUNTER + FP_REST, 0.40)
    if not plate:
        # A stack per arm, side by side in front of the frame.
        travel = None
        for sx, tag in SIDES:
            travel, _ = A.stack_tower(m, sx * 0.22, 1.55, -1, f"stack_{tag}", height=1.70, plates=15, part=f"stack_tower_{tag}")
            m.sweep([(sx * (FP_HUB_X - 0.06), py + 0.10, pz + 0.12), (sx * 0.24, 1.62, 1.40), (sx * 0.22, 1.66, 1.55)], 0.004, "mat_cable", None, 8)
        A.floor_beam_z(m, 0, 1.31, 1.75, w=0.09, feet=False)
        m.params["stackTravel"] = travel
    m.params.update({"seatTopY": seat_top, "leverRadius": FP_RADIUS, "restDeg": FP_REST, "travelDeg": FP_TRAVEL})
    return m


def front_pulldown():
    return _front_pulldown("front-pulldown", "Chest-Supported Front Pulldown (pin-loaded)", plate=False)


def plate_loaded_front_pulldown():
    return _front_pulldown("plate-loaded-front-pulldown", "Plate-Loaded Chest-Supported Front Pulldown", plate=True)


# ---------------------------------------------------------------------------
# Two-cable stations: a pulldown and a seated row with a cable and a stack per hand
# ---------------------------------------------------------------------------


def _swivel_down(m, tag, x, y_in, z, stack_z, node_parent=None):
    """A pulley housing hung from a boom that turns about the boom's line (Z) toward the hand below it."""
    n = f"pulley_{tag}"
    sc = Vector((x, y_in - 0.045, z))
    pivot = Vector((x, y_in, z))
    m.node(n, pivot)
    m.tube(pivot + Vector((0, 0, 0.03)), pivot + Vector((0, 0, 0.07)), 0.014, "mat_chrome", n, 14)
    for s in (1, -1):
        m.box(sc + Vector((s * 0.019, -0.005, 0.0)), (0.008, 0.12, 0.11), "mat_frame", node=n, bevel=0.004)
    A.sheave(m, sc, (1, 0, 0), 0.045, 0.022, node=n)
    exit_pt = sc + Vector((0, -0.06, 0))
    m.revolve(exit_pt + Vector((0, -0.005, 0)), (0, 1, 0), [(0, -0.015), (0.016, -0.012), (0.018, 0.0), (0.01, 0.012), (0, 0.012)], "mat_rubber", n, 16)
    m.tube(sc + Vector((0, 0.0, 0.0)), exit_pt, 0.0035, "mat_cable", n, 8)
    return exit_pt, n


def dual_cable_lat_pulldown():
    m = Machine(
        "dual-cable-lat-pulldown",
        "Dual-Cable Lat Pulldown",
        facing="Lifter sits facing +Z toward the stacks, knees under the thigh roller; a cable drops to each hand from a swivel pulley over each shoulder.",
        notes="Seat, roller and pulley height as `lat-pulldown`, with two cables 0.50 m apart, each on its own stack at 1:1. `pulley_L/R` turn about the boom line (Z) toward their handles.",
    )
    seat_top = 0.47
    m.params["seatTopY"] = seat_top
    m.pad((0, seat_top - 0.035, -0.34), (0.38, 0.07, 0.36), part="seat_pad")
    m.box((0, seat_top - 0.076, -0.34), (0.30, 0.012, 0.30), "mat_frame", bevel=0.002)
    m.surface("seat", (0, seat_top, -0.52), (0, 1, 0), (0, 0, 1))
    m.beam((0, 0.07, -0.34), (0, seat_top - 0.08, -0.34), 0.07, 0.07, up=(0, 0, 1), part="seat_post")
    A.floor_beam_z(m, 0, -0.62, 0.62, w=0.09)
    m.beam((-0.26, 0.042, -0.58), (0.26, 0.042, -0.58), 0.07, 0.06)
    for x in (0.26, -0.26):
        A.floor_foot(m, x, -0.58, 0.07, 0.08)
    col_z = 0.50
    travel = None
    for sx, tag in SIDES:
        travel, _ = A.stack_tower(m, sx * 0.24, col_z, -1, f"stack_{tag}", height=2.10, plates=15, part=f"column_{tag}")
    m.beam((-0.24, 0.042, col_z), (0.24, 0.042, col_z), 0.08, 0.06)
    pulley_z = -0.26
    hx = 0.25
    y_in = 2.145
    for sx, tag in SIDES:
        x = sx * hx
        m.beam((x, 2.20, col_z + 0.12), (x, 2.20, pulley_z - 0.04), 0.07, 0.07, part=f"boom_{tag}")
        m.beam((x, 2.16, pulley_z + 0.03), (x, 2.20, pulley_z + 0.03), 0.03, 0.03)
        A.sheave(m, (x, 2.10, col_z), (1, 0, 0), 0.05)
        m.tube((x, y_in, pulley_z + 0.05), (x, y_in, col_z), 0.004, "mat_cable", None, 8)
        exit_pt, n = _swivel_down(m, tag, x, y_in, pulley_z, col_z)
        m.pulley(f"pulley_{tag}", exit_pt, (0, -1, 0), node=n, stack=f"stack_{tag}", ratio=1.0, stack_travel=travel)
        m.pivot(f"swivel_{tag}", (x, y_in, pulley_z), (0, 0, 1), -60, 60, node=n)
    m.beam((-hx, 2.20, col_z - 0.13), (hx, 2.20, col_z - 0.13), 0.06, 0.06)
    m.beam((-hx, 2.20, -0.10), (hx, 2.20, -0.10), 0.05, 0.05)

    m.beam((0, 0.07, 0.02), (0, 0.50, 0.02), 0.07, 0.07, up=(0, 0, 1))
    roll_y, roll_z = 0.69, -0.12
    m.node("thigh_pad", (0, roll_y, roll_z))
    m.beam((0, 0.42, 0.02), (0, roll_y + 0.0, 0.02), 0.055, 0.055, node="thigh_pad", up=(0, 0, 1))
    m.beam((0, roll_y, 0.02), (0, roll_y, roll_z), 0.05, 0.05, node="thigh_pad")
    A.pop_pin(m, (0, 0.47, 0.055), (0, 0, 1), node="thigh_pad")
    for s in (1, -1):
        m.revolve((s * 0.035, roll_y, roll_z), (s, 0, 0), [(0, 0), (0.052, 0.0), (0.058, 0.01), (0.058, 0.17), (0.05, 0.19), (0, 0.19)], "mat_pad", "thigh_pad", 28)
    m.tube((-0.04, roll_y, roll_z), (0.04, roll_y, roll_z), 0.02, "mat_chrome", "thigh_pad", 14)
    m.collider("thigh_pad", "capsule", (0.058, 0.32, 0), (0, roll_y, roll_z), node="thigh_pad")
    for s, tag in SIDES:
        m.surface(f"thigh_pad_{tag}", (s * 0.12, roll_y - 0.058, roll_z), (0, -1, 0), (0, 0, 1), node="thigh_pad")
    m.rail("thigh_pad", (0, roll_y, roll_z), (0, 1, 0), -0.10, 0.12, node="thigh_pad")
    m.params["stackTravel"] = travel
    return m


def dual_cable_seated_row():
    m = Machine(
        "dual-cable-seated-row",
        "Dual-Cable Seated Row",
        facing="Lifter sits facing +Z with feet on the footplates; a low cable to each hand from swivel pulleys either side of the plates.",
        notes="Seat and footplates as `seated-cable-row`, with two pulleys 0.36 m apart, each on its own stack at 1:1. `pulley_L/R` turn about Y toward their handles.",
    )
    seat_top = 0.44
    m.params["seatTopY"] = seat_top
    m.pad((0, seat_top - 0.035, -0.64), (0.32, 0.07, 0.52), part="seat_pad")
    m.box((0, seat_top - 0.076, -0.64), (0.26, 0.012, 0.46), "mat_frame", bevel=0.002)
    m.surface("seat", (0, seat_top, -0.80), (0, 1, 0), (0, 0, 1))
    for z in (-0.80, -0.48):
        m.beam((0, 0.07, z), (0, seat_top - 0.08, z), 0.07, 0.07, up=(0, 0, 1))
    A.floor_beam_z(m, 0, -0.95, 0.85, w=0.10)
    m.beam((-0.28, 0.042, -0.90), (0.28, 0.042, -0.90), 0.07, 0.06)
    for x in (0.28, -0.28):
        A.floor_foot(m, x, -0.90, 0.07, 0.08)
    tilt = math.radians(20)
    fn = Vector((0, math.sin(tilt), -math.cos(tilt)))
    fu = Vector((0, math.cos(tilt), math.sin(tilt)))
    m.beam((0, 0.07, 0.30), (0, 0.24, 0.30), 0.06, 0.06, up=(0, 0, 1))
    m.beam((-0.26, 0.24, 0.32), (0.26, 0.24, 0.32), 0.05, 0.05)
    for sx, tag in SIDES:
        c = Vector((sx * 0.15, 0.30, 0.30))
        m.box(c, (0.17, 0.30, 0.02), "mat_frame", rot=frame_quat(-fn, fu), bevel=0.005, part=f"footplate_{tag}")
        m.box(c + fn * 0.012, (0.15, 0.28, 0.004), "mat_tread", rot=frame_quat(-fn, fu), bevel=0.001)
        m.box(c - fu * 0.15 + fn * 0.03, (0.17, 0.02, 0.06), "mat_frame", rot=frame_quat(-fn, fu), bevel=0.004)
        bottom = c - fu * 0.15 + fn * 0.012
        m.footplate(f"foot_{tag}", bottom, fn, fu, 0.15, 0.0, 0.30)
    col_z = 0.70
    travel = None
    for sx, tag in SIDES:
        travel, _ = A.stack_tower(m, sx * 0.24, col_z, -1, f"stack_{tag}", height=1.60, plates=15, part=f"column_{tag}")
    m.beam((-0.24, 0.042, col_z), (0.24, 0.042, col_z), 0.08, 0.06)
    px = 0.20
    for sx, tag in SIDES:
        x = sx * px
        # The cable rises inside the post to the swivel; the housing turns about Y as the hand moves out or in.
        m.beam((x, 0.07, 0.56), (x, 0.50, 0.56), 0.05, 0.05, up=(0, 0, 1), part=f"pulley_post_{tag}")
        m.beam((x, 0.042, 0.56), (x, 0.042, col_z), 0.05, 0.05)
        n = f"pulley_{tag}"
        pivot = Vector((x, 0.52, 0.56))
        m.node(n, pivot)
        m.tube(pivot, pivot + Vector((0, 0.05, 0)), 0.014, "mat_chrome", n, 14)
        sc = Vector((x, 0.60, 0.53))
        for s in (1, -1):
            m.box(sc + Vector((s * 0.019, -0.01, 0.01)), (0.008, 0.11, 0.11), "mat_frame", node=n, bevel=0.004)
        A.sheave(m, sc, (1, 0, 0), 0.045, 0.022, node=n)
        exit_pt = Vector((x, 0.60, 0.48))
        m.revolve(exit_pt, (0, 0, -1), [(0, -0.01), (0.02, -0.01), (0.02, 0.008), (0.012, 0.016), (0, 0.016)], "mat_rubber", n, 16)
        m.tube(sc + Vector((0, 0.045, 0)), exit_pt + Vector((0, 0, 0.0)), 0.0035, "mat_cable", n, 8)
        m.pulley(f"pulley_{tag}", exit_pt, (0, 0, -1), node=n, stack=f"stack_{tag}", ratio=1.0, stack_travel=travel)
        m.pivot(f"swivel_{tag}", pivot, (0, 1, 0), -60, 60, node=n)
    m.params["stackTravel"] = travel
    return m


# ---------------------------------------------------------------------------
# Loaded 45° back extension (pin-loaded and plate-loaded)
# ---------------------------------------------------------------------------

# The body line is `back-extension-bench`'s, raised 0.35 m: on the bench the hands hang to the floor before the hips
# have flexed 40°, and a lever bar held with straight arms has to clear the floor at the bottom of the hinge.
BX_RAISE = 0.35
# The lever's axle sits an arm's length (0.68 m) straight under the hip joint and the bar a hip-to-shoulder length
# (0.49 m) from it, so the bar's arc is the shoulders' arc about the hips moved down by the arms: hands held under the
# shoulders on straight arms stay under them through the whole hinge.
BX_ARM = 0.68
BX_LEVER = 0.49
BX_REST = -40  # bar angle above level at rest: hip flexed 85° with the arms hanging
BX_TRAVEL = 95


def _loaded_back_extension(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter faces down the slope toward +Z: feet on the rear footplate, calves under the roller, thighs on the hip pads, hands on the lever bar under his chest.",
        notes="The body line is `back-extension-bench`'s raised 0.35 m. `lever` turns about X at its low axle; a positive turn lifts the bar from its rest stop.",
    )
    b = Vector((0, S2, S2))
    dorsal = Vector((0, S2, -S2))
    ventral = -dorsal
    foot = Vector((0, 0.20 + BX_RAISE, -0.56))
    hip = foot + b * 0.947
    q = frame_quat(dorsal, b)
    m.box(foot - b * 0.015, (0.50, 0.03, 0.30), "mat_frame", rot=q, bevel=0.006, part="footplate")
    m.box(foot - b * 0.0005, (0.46, 0.003, 0.26), "mat_tread", rot=q, bevel=0.001)
    # From the heel edge, `up` toward the toes: plantFootFlat points the toes along it.
    m.footplate("feet", foot + dorsal * 0.12, b, ventral, 0.46, 0.0, 0.24)
    # The rollers hold the lower calves, where the lifter's shinBack anchor sits on this line (0.17 up from the plate).
    ankle = foot + b * 0.17
    roller = ankle + dorsal * 0.115
    for s in (1, -1):
        m.revolve((s * 0.02, roller.y, roller.z), (s, 0, 0), [(0, 0), (0.05, 0.0), (0.056, 0.01), (0.056, 0.17), (0.05, 0.18), (0, 0.18)], "mat_pad", None, 24)
    m.tube((-0.05, roller.y, roller.z), (0.05, roller.y, roller.z), 0.016, "mat_chrome", None, 12)
    m.collider("ankle_roller", "capsule", (0.056, 0.30, 0), roller, mat="mat_pad")
    for s, tag in SIDES:
        m.surface(f"ankle_roller_{tag}", roller + Vector((s * 0.1, 0, 0)) - dorsal * 0.056, -dorsal, b)
    beam1 = foot + b * 0.62 + ventral * 0.22
    # Spine from the rear floor beam up under the footplate to the pad mount, and a front leg behind the lever's sweep.
    m.beam((0, 0.07, -0.95), (0, foot.y - 0.06, foot.z - 0.10), 0.08, 0.08, up=(1, 0, 0), part="rear_leg")
    m.beam((0, foot.y - 0.06, foot.z - 0.10), beam1, 0.08, 0.08, up=(1, 0, 0), part="main_beam")
    m.beam(foot - b * 0.03 + ventral * 0.05, roller + ventral * 0.25, 0.05, 0.05, up=(1, 0, 0))
    m.beam(roller + ventral * 0.25, (0, roller.y - 0.02, roller.z), 0.04, 0.04, up=(1, 0, 0))
    m.beam((0, 0.07, 0.10), beam1 - b * 0.05, 0.07, 0.07, up=(0, 0, 1), part="front_leg")
    A.floor_beam_z(m, 0, -1.00, 1.05, w=0.09)
    m.beam((-0.36, 0.042, -1.00), (0.36, 0.042, -1.00), 0.07, 0.06)
    for x in (0.36, -0.36):
        A.floor_foot(m, x, -1.00, 0.07, 0.08)

    # The bench's pad, moved to fit the 1.78 m lifter measured on this line: its face 14.4 cm in front of the calf
    # roller's (the leg's thickness there) and its top edge 8.7 cm below the hip joint, so the pelvis folds over it.
    hip_c = foot + b * 0.71 + ventral * 0.125
    m.node("hip_pad", hip_c)
    q2 = frame_quat(b, dorsal)
    for s in (1, -1):
        m.pad(hip_c + Vector((s * 0.105, 0, 0)), (0.19, 0.075, 0.30), node="hip_pad", rot=q2, radius=0.03)
    m.box(hip_c - dorsal * 0.045, (0.40, 0.012, 0.26), "mat_frame", node="hip_pad", rot=q2, bevel=0.002)
    m.beam(hip_c - dorsal * 0.05, hip_c - dorsal * 0.05 + ventral * 0.04, 0.06, 0.06, node="hip_pad", up=(1, 0, 0))
    m.box(beam1, (0.10, 0.10, 0.20), "mat_frame", node="hip_pad", rot=q2, bevel=0.008)
    m.beam(hip_c - dorsal * 0.05, beam1, 0.06, 0.06, node="hip_pad", up=(1, 0, 0))
    A.pop_pin(m, beam1 + Vector((0.05, 0, 0)), (1, 0, 0), node="hip_pad")
    m.collider("hip_pad", "box", (0.40, 0.075, 0.30), hip_c, quat=q2, mat="mat_pad", node="hip_pad")
    for s, tag in SIDES:
        m.surface(f"hip_pad_{tag}", hip_c + Vector((s * 0.105, 0, 0)) + dorsal * 0.0375, dorsal, b, node="hip_pad")
    m.rail("hip_pad", hip_c, b, -0.10, 0.12, node="hip_pad")
    m.point("hip", hip)

    # Lever: an axle low under the hips, two arms out past the shoulders and the bar across between them.
    axle = Vector((0, hip.y - BX_ARM, hip.z))
    ax = 0.33
    ux = 0.24
    for sx in (1, -1):
        A.post(m, sx * ux, axle.z, 0.072, axle.y + 0.05, part=f"upright_{'L' if sx > 0 else 'R'}")
        A.floor_beam_x(m, 0, sx * ux, axle.z, feet=False)
        A.floor_foot(m, sx * ux, axle.z)
        m.tube((sx * (ux + 0.03), axle.y, axle.z), (sx * (ax - 0.02), axle.y, axle.z), 0.022, "mat_chrome", None, 16)
    # A positive turn about -X lifts the bar.
    lev = Lever(axle, (-1, 0, 0), BX_REST)
    n = "lever"
    m.node(n, axle)
    bar_c = axle + Vector((0, 0, BX_LEVER))
    for sx, tag in SIDES:
        hub = Vector((sx * ax, axle.y, axle.z))
        m.disc(lev.p(hub), lev.d((1, 0, 0)), 0.06, 0.05, "mat_frame", n, 28, chamfer=0.005)
        m.disc(lev.p(hub + Vector((sx * 0.031, 0, 0))), lev.d((1, 0, 0)), 0.025, 0.012, "mat_accent", n, 20)
        end = Vector((sx * ax, bar_c.y, bar_c.z))
        m.beam(lev.p(hub), lev.p(end + Vector((0, 0, 0.03))), 0.05, 0.06, node=n, up=lev.d((1, 0, 0)))
        if plate:
            _horn(m, n, lev.p(hub + Vector((sx * 0.03, 0, 0.30))), lev.d((sx, 0, 0)), tag, length=0.19)
    m.tube(lev.p(bar_c + Vector((-ax, 0, 0))), lev.p(bar_c + Vector((ax, 0, 0))), 0.0145, "mat_chrome", n, 18)
    for sx in (1, -1):
        m.tube(lev.p(bar_c + Vector((sx * 0.05, 0, 0))), lev.p(bar_c + Vector((sx * 0.29, 0, 0))), 0.016, "mat_grip", n, 18, chamfer=0.003)
    # Hands come down onto the bar from above, palms down and back toward the feet.
    palm = lev.d((0, -1, 0))
    m.handle("bar", lev.p(bar_c), lev.d((1, 0, 0)), palm, 0.016, 0.58, "bar", node=n)
    for sx, tag in SIDES:
        m.handle(f"grip_{tag}", lev.p(bar_c + Vector((sx * 0.20, 0, 0))), lev.d((1, 0, 0)), palm, 0.016, 0.12, "bar", node=n)
    m.pivot(n, axle, (-1, 0, 0), 0, BX_TRAVEL, node=n)
    for sx in (1, -1):
        _rubber_stop(m, (sx * ax, axle.y - 0.17, axle.z + 0.13), (0.06, 0.05, 0.06))
        m.beam((sx * ux, axle.y - 0.17, axle.z), (sx * ax, axle.y - 0.17, axle.z + 0.11), 0.04, 0.04)
    if not plate:
        travel, _ = A.stack_tower(m, 0, 1.30, -1, "stack", height=1.45, plates=12, part="stack_tower")
        A.floor_beam_z(m, 0, 1.05, 1.50, w=0.09, feet=False)
        m.sweep([(0.30, axle.y - 0.05, axle.z + 0.08), (0.12, 0.30, 1.0), (0, 1.40, 1.30)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
    m.params.update({"raise": BX_RAISE, "leverLength": BX_LEVER, "restDeg": BX_REST, "travelDeg": BX_TRAVEL})
    return m


def loaded_back_extension():
    return _loaded_back_extension("loaded-back-extension", "45° Back Extension Machine (pin-loaded)", plate=False)


def plate_loaded_back_extension():
    return _loaded_back_extension("plate-loaded-back-extension", "Plate-Loaded 45° Back Extension", plate=True)


def prop_parallel_bar():
    m = Machine(
        "prop-parallel-bar",
        "Parallel-Grip Lat Bar",
        kind="prop",
        facing="Two pairs of neutral grips along Y (shoulder width x = ±0.21, wide x = ±0.36) on a crossbar 0.10 ahead (+Z); cable eye ahead (+Z), as prop-v-bar.",
        notes="A crossbar with two pairs of parallel neutral handles (a MAG-style wide and medium grip in one).",
    )
    gl, r, bar_z = 0.13, 0.016, 0.10
    m.tube((-0.40, 0, bar_z), (0.40, 0, bar_z), 0.0145, "mat_chrome", None, 18)
    for s, tag in SIDES:
        m.disc((s * 0.405, 0, bar_z), (1, 0, 0), 0.018, 0.012, "mat_rubber", None, 18)
        # 15 cm between the pairs: a fist on one pair clears the posts of the other.
        for name, x in (("mid", 0.21), ("wide", 0.36)):
            m.tube((s * x, -gl / 2, 0), (s * x, gl / 2, 0), r, "mat_grip", None, 20, chamfer=0.003)
            for sy in (1, -1):
                m.sweep([(s * x, sy * (gl / 2 - 0.004), 0), (s * x, sy * (gl / 2 + 0.012), 0.01), (s * x, sy * 0.03, bar_z)], 0.0085, "mat_chrome", None, 12, fillet=0.025)
            m.handle(f"{name}_{tag}", (s * x, 0, 0), (0, 1, 0), (-s, 0, 0), r, gl, "neutral")
            m.point(f"{name}Centre_{tag}", (s * x, 0, 0))
    for sy in (1, -1):
        m.sweep([(0, sy * 0.012, bar_z), (0, sy * 0.02, bar_z + 0.05), (0, 0, bar_z + 0.10)], 0.0075, "mat_chrome", None, 12, fillet=0.02)
    m.torus((0, 0, bar_z + 0.12), (1, 0, 0), 0.016, 0.005, "mat_chrome", None, 24, 10)
    m.point("eye", (0, 0, bar_z + 0.137))
    m.collider("crossbar", "cylinder", (0.0145, 0.80, 0), (0, 0, bar_z), mat="mat_chrome")
    return m


def prop_cable_ez_bar():
    m = Machine(
        "prop-cable-ez-bar",
        "Cable EZ Curl Bar",
        kind="prop",
        facing="Bar along X at the origin, cambers bending toward +Z as prop-ez-bar; swivel and cable eye above (+Y).",
        notes="A 0.70 m multi-grip curl bar on a revolving centre swivel, for a cable column.",
    )
    r = 0.0128
    xz = [(0.35, 0.0), (0.25, 0.0), (0.19, 0.04), (0.13, 0.04), (0.08, 0.0), (0.0, 0.0)]
    pts = [(-x, 0, z) for x, z in xz] + [(x, 0, z) for x, z in reversed(xz[:-1])]
    m.sweep(pts, r - 0.0008, "mat_chrome", None, 18, fillet=0.02)
    for s, tag in SIDES:
        a, b = Vector((s * 0.244, 0, 0.004)), Vector((s * 0.196, 0, 0.036))
        m.tube(a, b, r, "mat_grip", None, 18)
        m.tube((s * 0.183, 0, 0.034), (s * 0.137, 0, 0.034), r, "mat_grip", None, 18)
        m.disc((s * 0.354, 0, 0), (1, 0, 0), 0.017, 0.01, "mat_rubber", None, 18)
        m.handle(f"grip_{tag}", (a + b) / 2, (b - a).normalized(), (0, -1, 0), r, (b - a).length + 0.02, "bar")
        m.handle(f"straight_{tag}", (s * 0.30, 0, 0), (1, 0, 0), (0, -1, 0), r, 0.09, "bar")
    m.revolve((-0.026, 0, 0), (1, 0, 0), [(0, 0), (0.02, 0.0), (0.022, 0.008), (0.022, 0.044), (0.02, 0.052), (0, 0.052)], "mat_chrome", None, 20)
    m.tube((0, 0.018, 0), (0, 0.06, 0), 0.008, "mat_chrome", None, 12)
    m.torus((0, 0.072, 0), (0, 0, 1), 0.014, 0.0045, "mat_chrome", None, 24, 10)
    m.point("eye", (0, 0.08, 0))
    m.collider("bar", "cylinder", (r, 0.70, 0), (0, 0, 0.015), mat="mat_chrome")
    return m


def prop_dual_cable_bar():
    m = Machine(
        "prop-dual-cable-bar",
        "Dual Cable Bar",
        kind="prop",
        facing="Bar along X at the origin; a cable eye on each end cap (eye_L at +X, eye_R at -X), clipped to its own column.",
        notes="A 1.02 m straight bar with a swivel eye on each end, for a cable on each end; no single centre eye.",
    )
    half, r = 0.51, 0.014
    m.tube((-0.47, 0, 0), (0.47, 0, 0), r - 0.001, "mat_chrome", None, 18)
    m.tube((-0.40, 0, 0), (0.40, 0, 0), r, "mat_grip", None, 18)
    for s, tag in SIDES:
        m.revolve((s * 0.47, 0, 0), (s, 0, 0), [(0, 0), (0.02, 0.0), (0.022, 0.006), (0.022, 0.022), (0.016, 0.03), (0, 0.03)], "mat_chrome", None, 20)
        m.torus((s * (half + 0.006), 0, 0), (0, 1, 0), 0.014, 0.0045, "mat_chrome", None, 24, 10)
        m.point(f"eye_{tag}", (s * (half + 0.02), 0, 0))
    m.handle("grip", (0, 0, 0), (1, 0, 0), (0, -1, 0), r, 0.80, "bar")
    m.collider("bar", "cylinder", (r, 2 * half, 0), (0, 0, 0), mat="mat_chrome")
    return m


def prop_wrist_cuff():
    m = Machine(
        "prop-wrist-cuff",
        "Wrist Cuff",
        kind="prop",
        facing="Strap round the forearm 5 cm above the wrist, its axis along Y (+Y up the forearm toward the elbow); D-ring on the palm side (+Z).",
        notes="An ankle-and-wrist cable cuff closed down to a forearm, 0.06 m tall; the cable clips to its D-ring.",
    )
    r, h = 0.031, 0.06
    m.revolve((0, 0, 0), (0, 1, 0), [(r, -h / 2), (r + 0.008, -h / 2), (r + 0.01, -h / 2 + 0.005), (r + 0.01, h / 2 - 0.005), (r + 0.008, h / 2), (r, h / 2)], "mat_pad", None, 36, cap_start=False, cap_end=False, closed=True)
    m.box((0, 0, r + 0.013), (0.026, 0.032, 0.007), "mat_chrome", bevel=0.002)
    m.torus((0, -0.012, r + 0.026), (1, 0, 0), 0.015, 0.0035, "mat_chrome", None, 24, 10)
    m.point("eye", (0, -0.025, r + 0.034))
    return m


# Radii of the lifter's skinned waist from the pelvis joint (bind pose), the largest per 10° sector of a 4 cm slab at
# three heights; sector k is centred at -180 + 10 (k + 0.5) degrees, measured as atan2(x, z) (0 = straight ahead).
# Measured from viewer/assets/lifter.bin; re-measure if the figure mesh changes.
WAIST = (
    (-0.01, (0.061, 0.078, 0.089, 0.101, 0.112, 0.122, 0.131, 0.136, 0.137, 0.144, 0.155, 0.163, 0.164, 0.159, 0.15, 0.129, 0.128, 0.124, 0.125, 0.128, 0.129, 0.15, 0.159, 0.164, 0.163, 0.155, 0.143, 0.137, 0.136, 0.131, 0.122, 0.112, 0.101, 0.089, 0.078, 0.061)),
    (0.035, (0.057, 0.068, 0.081, 0.096, 0.106, 0.117, 0.128, 0.136, 0.14, 0.149, 0.157, 0.163, 0.164, 0.159, 0.15, 0.136, 0.133, 0.13, 0.132, 0.133, 0.136, 0.15, 0.159, 0.164, 0.163, 0.157, 0.149, 0.14, 0.136, 0.128, 0.117, 0.106, 0.096, 0.081, 0.068, 0.057)),
    (0.08, (0.053, 0.052, 0.063, 0.073, 0.089, 0.102, 0.12, 0.132, 0.141, 0.15, 0.156, 0.16, 0.159, 0.157, 0.147, 0.137, 0.134, 0.13, 0.132, 0.134, 0.137, 0.148, 0.157, 0.159, 0.16, 0.155, 0.15, 0.141, 0.132, 0.12, 0.101, 0.089, 0.073, 0.063, 0.052, 0.053)),
)


def _waist_point(k, dy, radius):
    a = math.radians(-180 + 10 * (k + 0.5))
    return Vector((radius * math.sin(a), dy, radius * math.cos(a)))


def prop_belt():
    m = Machine(
        "prop-belt",
        "Dip Belt",
        kind="prop",
        facing="Worn round the hips: the origin is the pelvis joint, +Y up the spine, +Z the lifter's front; D-rings at the front either side.",
        notes="A padded dip/pull-up belt fitted to the lifter's waist; the chain and plate hang from ring_L/ring_R. The belt squat uses the same belt.",
    )
    k_count = len(WAIST[0][1])
    rows = []
    for dy, radii in WAIST:
        # The band is smoothed over neighbouring sectors so it spans the narrow gaps a skin fold leaves rather than dipping into them.
        smooth = [max(radii[k - 1], radii[k], radii[(k + 1) % k_count]) for k in range(k_count)]
        rows.append([(_waist_point(k, dy, rr + 0.003), _waist_point(k, dy, rr + 0.013)) for k, rr in enumerate(smooth)])
    verts, faces = [], []
    for row in rows:
        for inner, outer in row:
            verts += [inner, outer]
    idx = lambda level, k, side: (level * k_count + k % k_count) * 2 + side
    for level in range(len(rows) - 1):
        for k in range(k_count):
            for side in (0, 1):
                a, b, c, d = idx(level, k, side), idx(level, k + 1, side), idx(level + 1, k + 1, side), idx(level + 1, k, side)
                faces.append((a, b, c, d) if side else (a, d, c, b))
    for level, flip in ((0, False), (len(rows) - 1, True)):
        for k in range(k_count):
            a, b, c, d = idx(level, k, 0), idx(level, k + 1, 0), idx(level, k + 1, 1), idx(level, k, 1)
            faces.append((a, d, c, b) if flip else (a, b, c, d))
    m._emit(verts, faces, "mat_pad", None, None, (0, 0, 0))
    for s, tag in SIDES:
        k = 18 + (2 if s > 0 else -3)
        hip = _waist_point(k, -0.01, WAIST[0][1][k] + 0.02)
        m.box(hip + Vector((0, 0.01, 0)), (0.035, 0.03, 0.008), "mat_chrome", rot=Quaternion((0, 1, 0), math.atan2(hip.x, hip.z)), bevel=0.002)
        m.torus(hip + Vector((0, -0.02, 0)), (math.cos(math.atan2(hip.x, hip.z)), 0, -math.sin(math.atan2(hip.x, hip.z))), 0.018, 0.004, "mat_chrome", None, 24, 10)
        m.point(f"ring_{tag}", hip + Vector((0, -0.036, 0)))
    return m


MACHINES = [
    lever_pulldown,
    plate_loaded_lever_pulldown,
    front_pulldown,
    plate_loaded_front_pulldown,
    dual_cable_lat_pulldown,
    dual_cable_seated_row,
    loaded_back_extension,
    plate_loaded_back_extension,
]

PROPS = [prop_parallel_bar, prop_cable_ez_bar, prop_dual_cable_bar, prop_wrist_cuff, prop_belt]
