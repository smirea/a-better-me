"""Torso-rotation, seated back-extension and abdominal machines.

Sources and fit notes per model are in `docs/machines/torso-ab-machines.md`. Every lever that turns the lifter's
trunk sits on an axle through the joint it turns: the rotation machines on a vertical axis through the spine
(x = 0, z = 0, so a seated or kneeling lifter's root sits at z = +0.02), the back extension on a cross axle at the
lumbosacral joint.
"""

import math

from mathutils import Vector

import assemblies as A
import lever_machines as L
from lib import Machine, frame_quat, quat_from_to

SIDES = ((1, "L"), (-1, "R"))

# Stack lift per radian a rotation machine turns away from its start pin: a 0.30 m cam radius, so the 80° rep lifts
# the stack 0.42 m, inside a 15-plate tower's travel.
ROTATION_LIFT = 0.30


def _storage_horn(m, base, out, length):
    """A frame-mounted horn for spare plates: drawn like a loading horn but with no `horn_*` points, which
    `hornPlates` would otherwise load."""
    d = Vector(out).normalized()
    b = Vector(base)
    m.disc(b + d * 0.006, d, 0.05, 0.012, "mat_chrome", None, 24, chamfer=0.002)
    m.tube(b + d * 0.012, b + d * length, 0.0245, "mat_chrome", None, 20, chamfer=0.003)


def _tread_plate(m, center, size, node=None, part=None, rot=None):
    """A steel plate with a rubber tread skin on its top face, as footplates and platforms carry."""
    c = Vector(center)
    m.box(c, size, "mat_frame", node=node, rot=rot, bevel=0.004, part=part)
    up = (rot @ Vector((0, 1, 0))) if rot is not None else Vector((0, 1, 0))
    m.box(c + up * (size[1] / 2 - 0.0005), (size[0] - 0.03, 0.004, size[2] - 0.03), "mat_tread", node=node, rot=rot, bevel=0.001)
    return c + up * (size[1] / 2 + 0.0015)


def _roller(m, center, axis, length, r, node=None, part=None):
    """A padded roller on a chrome shaft, its collider a capsule along `axis`."""
    ax = Vector(axis).normalized()
    c = Vector(center)
    half = length / 2
    m.tube(c - ax * (half + 0.02), c + ax * (half + 0.02), 0.014, "mat_chrome", node, 14)
    m.revolve(c - ax * half, ax, [(0, 0), (r - 0.008, 0), (r, 0.012), (r, length - 0.012), (r - 0.008, length), (0, length)], "mat_pad", node, 28)
    if part:
        m.collider(part, "capsule", (r, max(length - 2 * r, 0.01), 0), c, quat_from_to((1, 0, 0), ax), mat="mat_pad", node=node)


def _grip(m, tag, a, b, palm, grip, node=None, r=0.017, cap=True):
    """A rubber grip sleeve from `a` to `b` with an end cap at `b`, and its handle anchor."""
    a, b = Vector(a), Vector(b)
    m.tube(a, b, r, "mat_grip", node, 18, chamfer=0.003)
    if cap:
        m.disc(b, b - a, r + 0.007, 0.012, "mat_rubber", node, 18)
    m.handle(tag, (a + b) / 2, b - a, palm, r, (b - a).length, grip, node=node)


def _turning_seat(m, seat_top, travel, parent=None, base_y=0.07):
    """Seat on a telescoping post with knee pads in front of the knees and a footplate under the feet, all riding the
    `seat` node, so raising the seat for a shorter lifter keeps his knees on their pads and his feet on the plate.

    The lifter's spine is over x = 0, z = 0 (root at z +0.02): his knees are 0.49 m ahead of it and his heels 0.44 m
    under the seat top with the shins plumb.
    """
    m.node("seat", (0, seat_top, 0), parent=parent)
    m.pad((0, seat_top - 0.035, 0.0), (0.38, 0.07, 0.34), node="seat", part="seat_pad")
    m.box((0, seat_top - 0.076, 0.0), (0.30, 0.012, 0.28), "mat_frame", node="seat", bevel=0.002)
    m.beam((0, seat_top - 0.34, -0.02), (0, seat_top - 0.082, -0.02), 0.055, 0.055, node="seat", up=(0, 0, 1))
    m.beam((0, base_y, -0.02), (0, seat_top + travel[0] - 0.24, -0.02), 0.08, 0.08, node=parent, up=(0, 0, 1), part="seat_post")
    A.pop_pin(m, (0, seat_top + travel[0] - 0.27, 0.02), (0, 0, 1), node=parent)
    m.surface("seat", (0, seat_top, 0.0), (0, 1, 0), (0, 0, 1), node="seat")
    m.rail("seat", (0, seat_top, 0.0), (0, 1, 0), travel[0], travel[1], node="seat")
    # Knee pads: a beam forward under the thighs to a post ahead of the knees.
    y_low = seat_top - 0.11
    m.beam((0, y_low, 0.08), (0, y_low, 0.625), 0.05, 0.05, node="seat")
    m.beam((0, seat_top - 0.43, 0.62), (0, seat_top + 0.10, 0.62), 0.05, 0.05, node="seat", up=(0, 0, 1))
    m.beam((-0.20, seat_top + 0.06, 0.62), (0.20, seat_top + 0.06, 0.62), 0.04, 0.04, node="seat")
    for sx, tag in SIDES:
        c = Vector((sx * 0.13, seat_top + 0.06, 0.555))
        m.pad(c, (0.13, 0.15, 0.07), node="seat", part=f"knee_pad_{tag}", radius=0.02)
        m.surface(f"knee_pad_{tag}", c - Vector((0, 0, 0.035)), (0, 0, -1), (0, 1, 0), node="seat")
    foot_y = seat_top - 0.43
    top = _tread_plate(m, (0, foot_y - 0.012, 0.50), (0.50, 0.024, 0.36), node="seat", part="footplate")
    m.footplate("footplate", (0, top.y, 0.50), (0, 1, 0), (0, 0, 1), 0.46, -0.16, 0.16, node="seat")
    return foot_y


def _rear_tower(m, z=-0.85, height=2.0, plates=15):
    travel, _ = A.stack_tower(m, 0, z, 1, "stack", height=height, plates=plates, part="stack_tower")
    m.params["stackTravel"] = travel
    m.params["stackLiftPerRad"] = ROTATION_LIFT
    return travel


def _chest_pad(m, pad_y, node, handles=True, mount_z=0.40):
    """Chest pad 0.32 x 0.22 m whose face sits 0.145 m ahead of the spine axis, where a seated or kneeling lifter's
    chest is, with a vertical neutral handle hanging each side, ahead of the pad: forearms reaching forward from
    elbows bent 80-100° beside the pad, so the upper arms clear its edges as the chest turns."""
    m.beam((0, pad_y, mount_z), (0, pad_y, 0.236), 0.06, 0.06, node=node, part=None)
    m.pad((0, pad_y, 0.185), (0.32, 0.22, 0.08), node=node, part="chest_pad", radius=0.024)
    m.box((0, pad_y, 0.232), (0.24, 0.16, 0.012), "mat_frame", node=node, bevel=0.002)
    m.surface("chest_pad", (0, pad_y, 0.145), (0, 0, -1), (0, 1, 0), node=node)
    if not handles:
        return
    bar_y, bar_z, gx = pad_y + 0.10, 0.38, 0.26
    m.beam((-gx, bar_y, bar_z), (gx, bar_y, bar_z), 0.035, 0.035, node=node)
    m.beam((0, bar_y, bar_z), (0, bar_y, 0.236), 0.03, 0.03, node=node)
    m.box((0, (bar_y + pad_y) / 2, 0.242), (0.05, bar_y - pad_y, 0.02), "mat_frame", node=node, bevel=0.003)
    for sx, tag in SIDES:
        _grip(m, f"handle_{tag}", (sx * gx, bar_y - 0.02, bar_z), (sx * gx, pad_y - 0.075, bar_z), (-sx, 0, 0), "neutral", node=node)


def _base_rails(m, z0, z1, x=0.42, front=None):
    """Two floor rails along Z at ±x joined at the back, plus an optional front cross member."""
    for sx in (1, -1):
        A.floor_beam_z(m, sx * x, z0, z1, w=0.07)
    m.beam((-x, 0.042, z0), (x, 0.042, z0), 0.07, 0.06)
    if front is not None:
        m.beam((-x, 0.042, front), (x, 0.042, front), 0.07, 0.06)


# ---------------------------------------------------------------------------
# Upper torso rotation: the pad turns about the spine, the pelvis is held
# ---------------------------------------------------------------------------

HUB_Y = 1.82


def _overhead_hub(m, tower_z, hub_z=0.0, boom_y=1.92):
    """A boom from the tower's top forward to a bearing over the lifter's head, at x = 0, z = hub_z."""
    m.beam((0, boom_y, tower_z), (0, boom_y, hub_z + 0.07), 0.09, 0.09, part="boom")
    m.disc((0, boom_y - 0.07, hub_z), (0, 1, 0), 0.075, 0.05, "mat_frame", None, 28, chamfer=0.006)
    m.tube((0, boom_y - 0.12, hub_z), (0, boom_y - 0.04, hub_z), 0.022, "mat_chrome", None, 14)


def _turning_yoke(m, node, hub_z, drop_z, bottom_y):
    """The part that turns under the overhead bearing: a hub, an arm forward over the head and a drop in front of
    the face down to the pad."""
    m.disc((0, HUB_Y - 0.015, hub_z), (0, 1, 0), 0.068, 0.04, "mat_frame", node, 28, chamfer=0.005)
    m.disc((0, HUB_Y - 0.035, hub_z), (0, 1, 0), 0.03, 0.012, "mat_accent", node, 20)
    m.beam((0, HUB_Y - 0.06, hub_z), (0, HUB_Y - 0.06, drop_z + 0.035), 0.07, 0.06, node=node, part="yoke_arm")
    m.beam((0, HUB_Y - 0.03, drop_z), (0, bottom_y, drop_z), 0.07, 0.07, node=node, up=(0, 0, 1), part="yoke_drop")


def torso_rotation_chest_pad():
    m = Machine(
        "torso-rotation-chest-pad",
        "Upper Torso Rotation (Chest Pad)",
        facing="Lifter sits facing +Z with the spine over x = 0, z = 0, knees against the knee pads, feet on the footplate, chest on the pad.",
        notes="`column` turns about world Y through the spine; positive Y rotation turns the pad toward the lifter's left. `seat` slides on its post (knee pads and footplate ride it).",
    )
    seat_top = 0.48
    _turning_seat(m, seat_top, (0.0, 0.12))
    _base_rails(m, -1.02, 0.80, x=0.42, front=0.80)
    m.beam((0, 0.042, -0.70), (0, 0.042, 0.06), 0.09, 0.06)
    m.beam((-0.42, 0.042, 0.06), (0.42, 0.042, 0.06), 0.07, 0.06)
    tower_z = -0.85
    _rear_tower(m, tower_z)
    _overhead_hub(m, tower_z)
    m.node("column", (0, HUB_Y, 0))
    pad_y = 0.96
    _turning_yoke(m, "column", 0.0, 0.40, pad_y - 0.05)
    _chest_pad(m, pad_y, "column")
    m.pivot("column", (0, HUB_Y, 0), (0, 1, 0), -60, 60, node="column")
    m.sweep([(0, 1.84, -0.06), (0, 1.86, -0.75), (0, 1.94, -0.85)], 0.004, "mat_cable", None, 8)
    m.params.update({"seatTopY": seat_top, "padY": pad_y})
    return m


def torso_rotation_arm_pads():
    m = Machine(
        "torso-rotation-arm-pads",
        "Upper Torso Rotation (Arm Pads)",
        facing="Lifter sits facing +Z with the spine over x = 0, z = 0, knees against the knee pads, arms spread outside the two upright pads.",
        notes="`frame` turns about world Y through the spine; positive Y rotation turns the uprights toward the lifter's left. The seat is fixed (the catalog: this style has no seat adjustment).",
    )
    seat_top = 0.50
    m.pad((0, seat_top - 0.035, 0.0), (0.38, 0.07, 0.34), part="seat_pad")
    m.box((0, seat_top - 0.076, 0.0), (0.30, 0.012, 0.28), "mat_frame", bevel=0.002)
    m.beam((0, 0.07, -0.02), (0, seat_top - 0.082, -0.02), 0.08, 0.08, up=(0, 0, 1), part="seat_post")
    m.surface("seat", (0, seat_top, 0.0), (0, 1, 0), (0, 0, 1))
    y_low = seat_top - 0.11
    m.beam((0, y_low, 0.06), (0, y_low, 0.625), 0.05, 0.05)
    m.beam((0, 0.07, 0.62), (0, seat_top + 0.10, 0.62), 0.05, 0.05, up=(0, 0, 1), part="knee_post")
    m.beam((-0.20, seat_top + 0.06, 0.62), (0.20, seat_top + 0.06, 0.62), 0.04, 0.04)
    for sx, tag in SIDES:
        c = Vector((sx * 0.13, seat_top + 0.06, 0.555))
        m.pad(c, (0.13, 0.15, 0.07), part=f"knee_pad_{tag}", radius=0.02)
        m.surface(f"knee_pad_{tag}", c - Vector((0, 0, 0.035)), (0, 0, -1), (0, 1, 0))
    foot_y = 0.10
    top = _tread_plate(m, (0, foot_y - 0.012, 0.50), (0.50, 0.024, 0.36), part="footplate")
    m.footplate("footplate", (0, top.y, 0.50), (0, 1, 0), (0, 0, 1), 0.46, -0.16, 0.16)
    _base_rails(m, -1.02, 0.80, x=0.42, front=0.80)
    m.beam((0, 0.042, -0.70), (0, 0.042, 0.80), 0.09, 0.06)
    tower_z = -0.85
    _rear_tower(m, tower_z)
    _overhead_hub(m, tower_z)
    m.node("frame", (0, HUB_Y, 0))
    base_y, pad_z, pad_x = seat_top + 0.33, 0.27, 0.20
    _turning_yoke(m, "frame", 0.0, 0.44, base_y - 0.03)
    m.beam((0, base_y, 0.44), (0, base_y, pad_z), 0.05, 0.05, node="frame")
    m.beam((-pad_x, base_y, pad_z), (pad_x, base_y, pad_z), 0.05, 0.05, node="frame", part="pad_bar")
    pad_lo, pad_hi, pad_r = seat_top + 0.36, seat_top + 0.64, 0.055
    for sx, tag in SIDES:
        x = sx * pad_x
        _roller(m, Vector((x, (pad_lo + pad_hi) / 2, pad_z)), (0, 1, 0), pad_hi - pad_lo, pad_r, node="frame", part=f"arm_pad_{tag}")
        m.tube((x, base_y, pad_z), (x, pad_lo, pad_z), 0.02, "mat_chrome", "frame", 14)
        # The inner arm presses the pad's outer face, a little ahead of the elbow.
        m.surface(f"arm_pad_{tag}", (x + sx * pad_r, seat_top + 0.52, pad_z), (sx, 0, 0), (0, 1, 0), node="frame")
        # With the upper arm level against the pad's outside (shoulder.elev ~80, plane ~70), the elbow bent 40-60°
        # brings the hand forward and up to here.
        gx, gz = sx * 0.26, 0.50
        m.beam((x, base_y, pad_z), (gx, base_y, gz), 0.04, 0.04, node="frame")
        m.beam((gx, base_y - 0.02, gz), (gx, seat_top + 0.64, gz), 0.035, 0.035, node="frame", up=(0, 0, 1))
        _grip(m, f"handle_{tag}", (gx, seat_top + 0.64, gz), (gx, seat_top + 0.79, gz), (-sx, 0, 0), "neutral", node="frame")
    m.pivot("frame", (0, HUB_Y, 0), (0, 1, 0), -60, 60, node="frame")
    m.sweep([(0, 1.84, -0.06), (0, 1.86, -0.75), (0, 1.94, -0.85)], 0.004, "mat_cable", None, 8)
    m.params.update({"seatTopY": seat_top})
    return m


# ---------------------------------------------------------------------------
# Lower torso rotation: the pelvis turns on a turntable, the chest is held
# ---------------------------------------------------------------------------


def _turntable(m, node, top=0.10, r=0.30):
    m.revolve((0, 0.012, 0), (0, 1, 0), [(0, 0), (0.27, 0), (0.27, 0.05), (0, 0.05)], "mat_frame", None, 36)
    m.node(node, (0, top, 0))
    m.revolve((0, top - 0.035, 0), (0, 1, 0), [(0, 0), (r - 0.01, 0), (r, 0.01), (r, 0.025), (r - 0.01, 0.035), (0, 0.035)], "mat_frame", node, 40)
    m.disc((0, top + 0.001, 0), (0, 1, 0), r * 0.55, 0.004, "mat_accent", node, 32)
    for k in range(8):
        a = 2 * math.pi * k / 8
        m.box((0.31 * math.sin(a), 0.03, 0.31 * math.cos(a)), (0.03, 0.036, 0.03), "mat_rubber", bevel=0.002)


def torso_rotation_seated_lower():
    m = Machine(
        "torso-rotation-seated-lower",
        "Seated Lower Torso Rotation",
        facing="Lifter sits facing +Z on the turntable seat with the spine over x = 0, z = 0, knees on the knee pads, feet on the footplate, chest on the fixed pad.",
        notes="`turntable` turns about world Y through the spine and carries `seat` (slides Y), the knee pads and the footplate; positive Y rotation turns the pelvis toward the lifter's left. The chest pad and handles are fixed.",
    )
    _turntable(m, "turntable")
    seat_top = 0.48
    _turning_seat(m, seat_top, (0.0, 0.12), parent="turntable", base_y=0.10)
    tower_z = -0.85
    m.beam((0, 0.042, -0.70), (0, 0.042, -0.20), 0.09, 0.06)
    for sx in (1, -1):
        m.beam((sx * 0.05, 0.042, -0.40), (sx * 0.55, 0.042, -0.60), 0.07, 0.06)
        A.floor_foot(m, sx * 0.55, -0.60)
    _rear_tower(m, tower_z)
    drop_z = 0.45
    boom_y = 1.92
    m.beam((0, boom_y, tower_z), (0, boom_y, drop_z + 0.04), 0.09, 0.09, part="boom")
    pad_y = 0.96
    m.beam((0, boom_y + 0.04, drop_z), (0, pad_y - 0.05, drop_z), 0.07, 0.07, up=(0, 0, 1), part="pad_drop")
    _chest_pad(m, pad_y, None, mount_z=drop_z)
    m.pivot("turntable", (0, 0.10, 0), (0, 1, 0), -60, 60, node="turntable")
    m.params.update({"seatTopY": seat_top, "padY": pad_y})
    return m


def torso_rotation_kneeling():
    m = Machine(
        "torso-rotation-kneeling",
        "Kneeling Torso Rotation",
        facing="Lifter kneels tall facing +Z on the turntable's shin pad, knees under the hips over z = 0, thighs against the thigh pad, chest on the pad.",
        notes="`turntable` turns about world Y through the spine and carries the shin and thigh pads; positive Y rotation turns the pelvis toward the lifter's left. `chest_pad` slides Y on the front column (the pad and its handles).",
    )
    _turntable(m, "turntable")
    kneel_top = 0.25
    for sx in (1, -1):
        m.beam((sx * 0.10, 0.10, -0.12), (sx * 0.10, kneel_top - 0.07, -0.12), 0.05, 0.05, node="turntable", up=(0, 0, 1))
    m.beam((0, kneel_top - 0.075, -0.30), (0, kneel_top - 0.075, 0.06), 0.06, 0.03, node="turntable")
    m.pad((0, kneel_top - 0.035, -0.15), (0.34, 0.07, 0.46), node="turntable", part="shin_pad", radius=0.025)
    m.surface("shin_pad", (0, kneel_top, -0.15), (0, 1, 0), (0, 0, 1), node="turntable")
    m.beam((0, 0.10, 0.26), (0, kneel_top + 0.40, 0.26), 0.06, 0.06, node="turntable", up=(0, 0, 1), part="thigh_post")
    m.beam((0, kneel_top - 0.075, 0.06), (0, kneel_top - 0.075, 0.26), 0.06, 0.03, node="turntable")
    thigh_y = kneel_top + 0.29
    m.beam((0, thigh_y, 0.26), (0, thigh_y, 0.18), 0.05, 0.05, node="turntable")
    m.pad((0, thigh_y, 0.145), (0.38, 0.20, 0.07), node="turntable", part="thigh_pad", radius=0.024)
    m.surface("thigh_pad", (0, thigh_y, 0.11), (0, 0, -1), (0, 1, 0), node="turntable")
    tower_z = 0.95
    travel, _ = A.stack_tower(m, 0, tower_z, -1, "stack", height=2.0, plates=15, part="stack_tower")
    m.params.update({"stackTravel": travel, "stackLiftPerRad": ROTATION_LIFT})
    col_z = 0.70
    m.beam((0, 0.07, col_z), (0, 1.55, col_z), 0.08, 0.08, up=(0, 0, 1), part="column")
    m.beam((0, 1.50, col_z), (0, 1.50, tower_z - 0.15), 0.06, 0.06)
    m.beam((0, 0.042, col_z), (0, 0.042, tower_z - 0.12), 0.09, 0.06)
    m.beam((0, 0.042, 0.0), (0, 0.042, col_z), 0.09, 0.06)
    for sx in (1, -1):
        m.beam((sx * 0.05, 0.042, 0.55), (sx * 0.55, 0.042, 0.75), 0.07, 0.06)
        A.floor_foot(m, sx * 0.55, 0.75)
    pad_y = 1.13
    m.node("chest_pad", (0, pad_y, col_z))
    m.box((0, pad_y, col_z), (0.12, 0.16, 0.12), "mat_frame", node="chest_pad", bevel=0.01)
    A.pop_pin(m, (0.06, pad_y + 0.03, col_z), (1, 0, 0), node="chest_pad")
    _chest_pad(m, pad_y, "chest_pad", mount_z=col_z - 0.06)
    m.rail("chest_pad", (0, pad_y, col_z), (0, 1, 0), -0.13, 0.12, node="chest_pad")
    m.pivot("turntable", (0, 0.10, 0), (0, 1, 0), -60, 60, node="turntable")
    m.sweep([(0, 0.10, 0.20), (0, 0.06, 0.60), (0, 0.13, tower_z - 0.05)], 0.004, "mat_cable", None, 8)
    m.params.update({"kneelTopY": kneel_top, "padY": pad_y})
    return m


# ---------------------------------------------------------------------------
# Combo twist: two independent ground-based arms, one pushed while the other is pulled
# ---------------------------------------------------------------------------


def torso_rotation_combo_twist():
    m = Machine(
        "torso-rotation-combo-twist",
        "Combo Twist",
        facing="Lifter stands facing +Z on the platform between the two arms, a hand on each upright handle at chest height.",
        notes="`arm_L/R` turn about world X at the low side pivots; positive X rotation swings an arm's handle forward (+Z). Each arm carries a plate horn on a pendulum below its pivot.",
    )
    deck = 0.06
    top = _tread_plate(m, (0, deck - 0.012, 0.0), (0.86, 0.024, 0.80), part="platform")
    m.footplate("platform", (0, top.y, 0.0), (0, 1, 0), (0, 0, 1), 0.80, -0.38, 0.38)
    for z in (-0.36, 0.0, 0.36):
        m.beam((-0.70, 0.024, z), (0.70, 0.024, z), 0.06, 0.024)
    px, py = 0.56, 0.62
    for sx, tag in SIDES:
        x = sx * 0.70
        A.floor_beam_z(m, x, -0.72, 0.72, w=0.08)
        m.beam((x, 0.07, -0.45), (sx * 0.66, py + 0.04, 0.0), 0.07, 0.07, up=(1, 0, 0))
        m.beam((x, 0.07, 0.45), (sx * 0.66, py + 0.04, 0.0), 0.07, 0.07, up=(1, 0, 0))
        m.box((sx * 0.655, py, 0.0), (0.06, 0.14, 0.14), "mat_frame", bevel=0.01, part=f"pivot_block_{tag}")
        storage = Vector((sx * 0.70, 0.30, -0.62))
        _storage_horn(m, storage, (sx, 0, 0), 0.18)
        n = f"arm_{tag}"
        pivot = Vector((sx * px, py, 0.0))
        m.node(n, pivot)
        L._hub(m, n, pivot, (1, 0, 0), r=0.065)
        m.tube(pivot, (sx * 0.64, py, 0.0), 0.022, "mat_chrome", None, 14)
        grip_lo = Vector((sx * 0.40, 1.22, 0.04))
        grip_hi = Vector((sx * 0.40, 1.38, -0.02))
        elbow = Vector((sx * 0.46, 1.12, 0.07))
        m.beam(pivot, elbow, 0.07, 0.05, node=n, up=(1, 0, 0), part=f"arm_{tag}")
        m.beam(elbow, grip_lo - (grip_hi - grip_lo).normalized() * 0.02, 0.04, 0.04, node=n, up=(1, 0, 0))
        _grip(m, f"handle_{tag}", grip_lo, grip_hi, (-sx, 0, 0), "neutral", node=n)
        # A brace from the hub forward makes the arm a triangle, as the machine's arms are.
        brace = pivot + Vector((0, 0.30, 0.22))
        m.beam(pivot, brace, 0.04, 0.04, node=n, up=(1, 0, 0))
        m.beam(brace, pivot.lerp(elbow, 0.75), 0.04, 0.04, node=n, up=(1, 0, 0))
        # Pendulum below the pivot: the plates hang under the axle and resist the arm's swing both ways.
        low = Vector((sx * 0.60, py - 0.27, 0.0))
        m.beam(pivot, low, 0.06, 0.04, node=n, up=(1, 0, 0))
        L._horn(m, n, low + Vector((sx * 0.02, 0, 0)), (sx, 0, 0), tag, length=0.20)
        m.pivot(n, pivot, (1, 0, 0), -35, 35, node=n)
    m.params.update({"platformY": top.y, "pivotY": py})
    return m


# ---------------------------------------------------------------------------
# Seated back extension / front-handle crunch combination
# ---------------------------------------------------------------------------


def _seated_ab_back(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z, the back of the hips on the hip pad, feet on the foot platform; the roller lies behind the upper back.",
        notes=(
            "`lever` (roller) turns about world X at the axle beside the hips; positive X rotation swings the roller forward over a rounded back. "
            + ("`foot_bar` slides along Z." if plate else "`handle_arm_L/R` turn about the same axle and carry the front crunch handles; positive X rotation moves them down and forward. `foot_bar` slides along Z.")
        ),
    )
    seat_top = 0.50
    m.pad((0, seat_top - 0.035, 0.035), (0.40, 0.07, 0.35), part="seat_pad")
    m.box((0, seat_top - 0.076, 0.035), (0.32, 0.012, 0.29), "mat_frame", bevel=0.002)
    m.surface("seat", (0, seat_top, 0.035), (0, 1, 0), (0, 0, 1))
    m.beam((0, 0.07, 0.03), (0, seat_top - 0.082, 0.03), 0.08, 0.08, up=(0, 0, 1), part="seat_post")
    hip_c = Vector((0, seat_top + 0.20, -0.165))
    m.pad(hip_c, (0.30, 0.20, 0.07), part="hip_pad", radius=0.024)
    m.box(hip_c - Vector((0, 0, 0.041)), (0.24, 0.15, 0.012), "mat_frame", bevel=0.002)
    m.surface("hip_pad", hip_c + Vector((0, 0, 0.035)), (0, 0, 1), (0, 1, 0))
    m.beam((0, seat_top - 0.08, -0.22), (0, hip_c.y, -0.22), 0.06, 0.06, up=(0, 0, 1))
    m.beam((0, seat_top - 0.08, -0.22), (0, seat_top - 0.08, 0.03), 0.06, 0.06)
    # The axle sits at the lumbosacral joint of a lifter seated against the hip pad (root at z 0): the catalog puts
    # "the top of your hip bones slightly above the pivot point".
    ax = Vector((0, seat_top + 0.15, -0.03))
    hub_x = 0.33
    A.floor_beam_z(m, 0, -0.95, 1.00, w=0.09)
    for sx in (1, -1):
        m.beam((sx * 0.48, 0.042, -0.95), (sx * 0.48, 0.042, 0.30), 0.07, 0.06)
        A.floor_foot(m, sx * 0.48, 0.30)
        A.floor_foot(m, sx * 0.48, -0.95)
        m.beam((sx * 0.48, 0.07, ax.z), (sx * 0.48, ax.y + 0.05, ax.z), 0.07, 0.07, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((sx * 0.48, 0.07, ax.z - 0.40), (sx * 0.48, ax.y * 0.6, ax.z - 0.03), 0.05, 0.05, up=(1, 0, 0))
        m.tube((sx * (hub_x - 0.03), ax.y, ax.z), (sx * 0.48, ax.y, ax.z), 0.02, "mat_chrome", None, 14)
    for z in (-0.95, 0.30):
        m.beam((-0.48, 0.042, z), (0.48, 0.042, z), 0.07, 0.06)
    # Foot platform, tilted 40° so the soles rest against it with the knees bent past 90°.
    m.beam((0, 0.11, 0.35), (0, 0.11, 0.98), 0.06, 0.06, part="foot_rail")
    m.beam((0, 0.07, 0.95), (0, 0.11, 0.95), 0.06, 0.06)
    foot_c = Vector((0, 0.23, 0.64))
    m.node("foot_bar", foot_c)
    m.box((0, 0.11, foot_c.z), (0.09, 0.09, 0.14), "mat_frame", node="foot_bar", bevel=0.008)
    A.pop_pin(m, (0.045, 0.11, foot_c.z + 0.03), (1, 0, 0), node="foot_bar")
    tilt = math.radians(40)
    f_up = Vector((0, math.sin(tilt), math.cos(tilt)))
    f_n = Vector((0, math.cos(tilt), -math.sin(tilt)))
    m.beam((0, 0.15, foot_c.z), foot_c - f_n * 0.03, 0.05, 0.05, node="foot_bar", up=(1, 0, 0))
    q = frame_quat(f_up, f_n)
    face = _tread_plate(m, foot_c - f_n * 0.012, (0.50, 0.024, 0.34), node="foot_bar", part="footplate", rot=q)
    m.footplate("foot_bar", face, f_n, f_up, 0.46, -0.15, 0.15, node="foot_bar")
    m.rail("foot_bar", foot_c, (0, 0, 1), -0.10, 0.10, node="foot_bar")
    # Roller lever.
    m.node("lever", ax)
    roller_c = Vector((0, seat_top + 0.54, -0.17))
    for sx, tag in SIDES:
        hub = Vector((sx * hub_x, ax.y, ax.z))
        L._hub(m, "lever", hub, (1, 0, 0), r=0.055)
        top = Vector((sx * hub_x, roller_c.y, roller_c.z))
        m.beam(hub, top, 0.05, 0.04, node="lever", up=(1, 0, 0), part=f"lever_arm_{tag}")
        m.beam(top, Vector((sx * 0.215, roller_c.y, roller_c.z)), 0.04, 0.04, node="lever")
    _roller(m, roller_c, (1, 0, 0), 0.40, 0.06, node="lever", part="roller")
    m.surface("roller", roller_c + Vector((0, 0, 0.06)), (0, 0, 1), (0, 1, 0), node="lever")
    m.pivot("lever", ax, (1, 0, 0), -25, 45, node="lever")
    if plate:
        # Horn ahead of and below the axle: the plates rise as the roller is driven back.
        for sx, tag in SIDES[:1]:
            hub = Vector((sx * hub_x, ax.y, ax.z))
            tip = hub + Vector((0, -0.05, 0.30))
            m.beam(hub, tip, 0.05, 0.04, node="lever", up=(1, 0, 0))
            L._horn(m, "lever", tip + Vector((sx * 0.025, 0, 0)), (sx, 0, 0), tag, length=0.20)
        m.params["asymmetric"] = "One plate horn, on the lifter's left."
    else:
        travel, _ = A.stack_tower(m, 0, -0.80, 1, "stack", height=1.60, plates=14, part="stack_tower")
        m.sweep([(0.48, ax.y - 0.05, ax.z - 0.06), (0.2, 1.10, -0.55), (0, 1.64, -0.80)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
        # Front crunch handles: each on its own arm on the same axle, outside the knees, so they can rest forward
        # and low beside the shins while the roller works, and the roller can rest back while they work.
        arm_x, grip_x = 0.40, 0.30
        g_lo = Vector((0, 0.86, 0.60))
        g_hi = Vector((0, 1.00, 0.55))
        for sx, tag in SIDES:
            n = f"handle_arm_{tag}"
            m.node(n, ax)
            hub = Vector((sx * arm_x, ax.y, ax.z))
            m.disc(hub, (1, 0, 0), 0.05, 0.04, "mat_frame", n, 24, chamfer=0.004)
            m.disc(hub + Vector((sx * 0.024, 0, 0)), (1, 0, 0), 0.022, 0.01, "mat_accent", n, 18)
            knee = Vector((sx * arm_x, 0.80, 0.55))
            m.beam(hub, knee, 0.045, 0.035, node=n, up=(1, 0, 0), part=f"handle_arm_{tag}")
            lo = Vector((sx * grip_x, g_lo.y, g_lo.z))
            m.beam(knee, lo - (g_hi - g_lo).normalized() * 0.02, 0.035, 0.035, node=n)
            _grip(m, f"handle_{tag}", lo, Vector((sx * grip_x, g_hi.y, g_hi.z)), (-sx, 0, 0), "neutral", node=n)
            m.pivot(n, ax, (1, 0, 0), -20, 50, node=n)
    m.params.update({"seatTopY": seat_top, "axleY": ax.y, "stackLiftPerRad": 0.30})
    return m


def seated_back_extension():
    return _seated_ab_back("seated-back-extension", "Seated Back Extension / Crunch (Pin-Loaded)", plate=False)


def plate_loaded_seated_back_extension():
    return _seated_ab_back("plate-loaded-seated-back-extension", "Seated Back Extension (Plate-Loaded)", plate=True)


# ---------------------------------------------------------------------------
# Crunch with a chest pad: the `ab-crunch-machine` frame carrying a roller in front of the chest
# ---------------------------------------------------------------------------


def _chest_pad_arm(plate):
    def build(m, px, py, pz):
        pad = Vector((0, 0.885, 0.20))
        bar_z = 0.285
        for sx, tag in SIDES:
            pivot = Vector((sx * px, py, pz))
            L._hub(m, "arm", pivot, (1, 0, 0), r=0.055)
            m.beam(pivot, Vector((sx * px, pad.y + 0.04, pz)), 0.05, 0.05, node="arm", up=(0, 0, 1), part=f"arm_side_{tag}")
            m.beam(Vector((sx * px, pad.y + 0.04, pz)), Vector((sx * px, pad.y + 0.04, bar_z + 0.02)), 0.045, 0.045, node="arm")
            gx = sx * 0.26
            g_top = Vector((gx, pad.y + 0.04, bar_z - 0.02))
            g_bot = Vector((gx, pad.y - 0.10, bar_z - 0.10))
            # Palms turned 45° from facing in toward the chest: with the elbows out round the roller, a fist on these
            # posts faces back and in, and a palm squared to the other post twisted the hands 56° round them.
            along = (g_bot - g_top).normalized()
            palm = Vector((-sx, 0, -1))
            palm = palm - along * palm.dot(along)
            _grip(m, f"handle_{tag}", g_top + along * 0.02, g_bot, tuple(palm), "neutral", node="arm")
            if plate:
                back = pivot + Vector((sx * 0.02, 0.02, -0.34))
                m.beam(pivot, back, 0.05, 0.04, node="arm", up=(1, 0, 0))
                L._horn(m, "arm", back + Vector((sx * 0.025, 0, 0)), (sx, 0, 0), tag, length=0.20)
        m.beam(Vector((-px, pad.y + 0.04, bar_z)), Vector((px, pad.y + 0.04, bar_z)), 0.045, 0.045, node="arm", part="pad_bar")
        m.beam(Vector((0, pad.y + 0.04, bar_z)), Vector((0, pad.y, pad.z + 0.04)), 0.035, 0.035, node="arm")
        _roller(m, pad, (1, 0, 0), 0.36, 0.065, node="arm", part="chest_pad")
        m.surface("chest_pad", pad - Vector((0, 0, 0.065)), (0, 0, -1), (0, 1, 0), node="arm")

    return build


def ab_crunch_chest_pad():
    return L.ab_crunch_frame(
        "ab-crunch-chest-pad",
        "Ab Crunch Machine (Chest Pad)",
        facing="Lifter sits facing +Z against the low back pad, chest against the roller in front of the sternum, hands on the handles hanging beside it.",
        notes="`arm` turns about world X at the side axles; positive X rotation carries the chest pad forward and down.",
        arm=_chest_pad_arm(False),
    )


def plate_loaded_ab_crunch_chest_pad():
    return L.ab_crunch_frame(
        "plate-loaded-ab-crunch-chest-pad",
        "Plate-Loaded Ab Crunch (Chest Pad)",
        facing="Lifter sits facing +Z against the low back pad, chest against the roller in front of the sternum, hands on the handles hanging beside it.",
        notes="`arm` turns about world X at the side axles; positive X rotation carries the chest pad forward and down and lifts the plate horns behind the axles.",
        arm=_chest_pad_arm(True),
        plate=True,
    )


# ---------------------------------------------------------------------------
# Plate-loaded crunch with fixed overhead handles: the seat and foot lever turns
# ---------------------------------------------------------------------------


def plate_loaded_ab_crunch():
    m = Machine(
        "plate-loaded-ab-crunch",
        "Plate-Loaded Ab Crunch (Overhead Handles)",
        facing="Lifter sits facing +Z against the reclined back pad, hands on the fixed handles beside the head, feet under the ankle roller.",
        notes="`seat_lever` turns about world X at the axle under the seat's front edge; negative X rotation lifts the knees and feet and tilts the seat back. One plate horn on the lifter's left, ahead of the knees.",
    )
    seat_top = 0.50
    ax = Vector((0, 0.44, 0.20))
    frame_x = 0.40
    for sx in (1, -1):
        x = sx * frame_x
        A.floor_beam_z(m, x, -0.55, 0.75, w=0.07)
        m.beam((x, 0.07, -0.50), (x, 1.46, -0.12), 0.07, 0.07, up=(1, 0, 0), part=f"rear_leg_{'L' if sx > 0 else 'R'}")
        m.beam((x, 0.07, 0.70), (x, ax.y + 0.04, ax.z), 0.07, 0.07, up=(1, 0, 0), part=f"front_leg_{'L' if sx > 0 else 'R'}")
        m.tube((sx * 0.30, ax.y, ax.z), (x, ax.y, ax.z), 0.02, "mat_chrome", None, 14)
    for z in (-0.55, 0.75):
        m.beam((-frame_x, 0.042, z), (frame_x, 0.042, z), 0.07, 0.06)
    m.beam((-frame_x, 1.43, -0.13), (frame_x, 1.43, -0.13), 0.06, 0.06, part="top_bar")
    back_bottom = Vector((0, 0.53, -0.15))
    L._back_pad(m, back_bottom, 80, 0.72, width=0.34)
    m.beam((0, 0.07, -0.25), (0, 0.50, -0.29), 0.06, 0.06, up=(0, 0, 1))
    m.beam((0, 0.50, -0.29), (0, 1.22, -0.41), 0.06, 0.06, up=(0, 0, 1))
    m.beam((0, 1.22, -0.41), (0, 1.43, -0.16), 0.05, 0.05, up=(1, 0, 0))
    m.beam((-frame_x, 0.80, -0.30), (frame_x, 0.80, -0.30), 0.05, 0.05)
    # Fixed overhead handles: from the top bar forward beside the head to neutral grips pointing forward and a little up.
    for sx, tag in SIDES:
        root = Vector((sx * 0.22, 1.43, -0.13))
        m.beam(Vector((sx * frame_x, 1.43, -0.13)), root, 0.05, 0.05)
        a = Vector((sx * 0.16, 1.39, -0.03))
        b = Vector((sx * 0.16, 1.43, 0.13))
        m.beam(root, a - (b - a).normalized() * 0.02, 0.035, 0.035, up=(1, 0, 0))
        _grip(m, f"handle_{tag}", a, b, (-sx, 0, 0), "neutral")
    m.node("seat_lever", ax)
    for sx in (1, -1):
        L._hub(m, "seat_lever", Vector((sx * 0.27, ax.y, ax.z)), (1, 0, 0), r=0.05)
        m.beam(Vector((sx * 0.27, ax.y, ax.z)), Vector((sx * 0.17, seat_top - 0.09, -0.12)), 0.04, 0.04, node="seat_lever", up=(1, 0, 0))
        m.beam(Vector((sx * 0.27, ax.y, ax.z)), Vector((sx * 0.24, 0.20, 0.52)), 0.04, 0.04, node="seat_lever", up=(1, 0, 0))
    m.pad((0, seat_top - 0.035, 0.015), (0.38, 0.07, 0.37), node="seat_lever", part="seat_pad")
    m.box((0, seat_top - 0.076, 0.015), (0.30, 0.012, 0.31), "mat_frame", node="seat_lever", bevel=0.002)
    m.surface("seat", (0, seat_top, 0.015), (0, 1, 0), (0, 0, 1), node="seat_lever")
    m.beam((-0.17, seat_top - 0.09, -0.12), (0.17, seat_top - 0.09, -0.12), 0.04, 0.04, node="seat_lever")
    foot_y = 0.08
    top = _tread_plate(m, (0, foot_y - 0.012, 0.52), (0.40, 0.024, 0.32), node="seat_lever", part="footplate")
    m.footplate("footplate", (0, top.y, 0.52), (0, 1, 0), (0, 0, 1), 0.36, -0.14, 0.14, node="seat_lever")
    m.beam((-0.24, 0.20, 0.52), (0.24, 0.20, 0.52), 0.04, 0.04, node="seat_lever")
    m.beam((0, 0.20, 0.52), (0, foot_y, 0.52), 0.04, 0.04, node="seat_lever", up=(0, 0, 1))
    roller_c = Vector((0, 0.205, 0.62))
    m.beam((0, 0.20, 0.52), (0, roller_c.y, roller_c.z), 0.035, 0.035, node="seat_lever")
    for sx in (1, -1):
        _roller(m, roller_c + Vector((sx * 0.10, 0, 0)), (1, 0, 0), 0.15, 0.045, node="seat_lever")
    m.collider("ankle_roller", "capsule", (0.045, 0.30, 0), roller_c, mat="mat_pad", node="seat_lever")
    m.surface("ankle_roller", roller_c - Vector((0, 0.045, 0)), (0, -1, 0), (0, 0, 1), node="seat_lever")
    horn_base = Vector((0.27, 0.38, 0.46))
    m.beam(Vector((0.27, ax.y, ax.z)), horn_base, 0.045, 0.04, node="seat_lever", up=(1, 0, 0))
    L._horn(m, "seat_lever", horn_base + Vector((0.025, 0, 0)), (1, 0, 0), "L", length=0.21)
    m.pivot("seat_lever", ax, (1, 0, 0), -28, 2, node="seat_lever")
    m.params.update({"seatTopY": seat_top, "asymmetric": "One plate horn, on the lifter's left."})
    return m


# ---------------------------------------------------------------------------
# Kneeling carriage machines: Ab Coaster (curved rail) and the incline sliding core trainer (straight rail)
# ---------------------------------------------------------------------------

# The Ab Coaster's carriage rides a circular rail: as a node it turns about the arc's centre, which is how a truck on a
# curved track pitches with the slope. The knee pad's top centre sits KNEE_R from the centre, from ARC_START to ARC_END
# degrees off straight down (0.45 m of travel).
COASTER_C = Vector((0, 1.302, -0.404))
COASTER_R = 0.80
ARC_START, ARC_END = 20.0, 52.0


def _arc(a_deg, r):
    a = math.radians(a_deg)
    return COASTER_C + Vector((0, -r * math.cos(a), r * math.sin(a)))


def ab_coaster():
    m = Machine(
        "ab-coaster",
        "Ab Coaster",
        facing="Lifter kneels tall facing +Z on the carriage at the rear of the curved rail, forearms on the arm pads and hands on the handles in front.",
        notes="`carriage` turns about world X at the rail's centre of curvature (`pivots.carriage`): negative X rotation carries it forward and up the rail. `swivel` turns about the knee pad's normal (±45°) for the oblique version; positive turns the pad toward the lifter's left.",
    )
    rail_r = COASTER_R + 0.16
    pts = [_arc(a, rail_r) for a in range(0, 66, 6)]
    for sx in (1, -1):
        m.sweep([p + Vector((sx * 0.09, 0, 0)) for p in pts], 0.022, "mat_frame", None, 14)
    for a in (6, 30, 54):
        p = _arc(a, rail_r)
        m.beam(p + Vector((-0.11, 0, 0)), p + Vector((0.11, 0, 0)), 0.04, 0.04)
    rear, front = pts[0], pts[-1]
    m.beam((0, 0.07, rear.z), rear + Vector((0, -0.02, 0)), 0.06, 0.06, up=(0, 0, 1))
    A.floor_beam_z(m, 0, rear.z - 0.15, 0.80, w=0.09)
    m.beam((-0.38, 0.042, rear.z), (0.38, 0.042, rear.z), 0.07, 0.06)
    for sx in (1, -1):
        A.floor_foot(m, sx * 0.38, rear.z)
    # Front column leaning back over the rail's front end, carrying the arm pads and handles.
    col_base = Vector((0, 0.07, 0.72))
    col_top = Vector((0, 1.16, 0.46))
    m.beam((-0.36, 0.042, 0.80), (0.36, 0.042, 0.80), 0.07, 0.06)
    for sx in (1, -1):
        A.floor_foot(m, sx * 0.36, 0.80)
    m.beam(col_base, col_top, 0.08, 0.08, up=(1, 0, 0), part="column")
    m.beam(front, col_base.lerp(col_top, (front.y - col_base.y) / (col_top.y - col_base.y)), 0.05, 0.05, up=(1, 0, 0))
    _storage_horn(m, col_base.lerp(col_top, 0.25), (1, 0, 0), 0.22)
    pad_y = 1.25
    m.beam(col_top, (0, pad_y - 0.06, 0.30), 0.06, 0.06, up=(1, 0, 0))
    m.beam((-0.19, pad_y - 0.06, 0.30), (0.19, pad_y - 0.06, 0.30), 0.05, 0.05)
    for sx, tag in SIDES:
        c = Vector((sx * 0.19, pad_y - 0.03, 0.15))
        m.beam((sx * 0.19, pad_y - 0.06, 0.30), (sx * 0.19, pad_y - 0.06, 0.06), 0.04, 0.03)
        m.pad(c, (0.11, 0.06, 0.32), part=f"arm_pad_{tag}", radius=0.02)
        m.surface(f"arm_pad_{tag}", c + Vector((0, 0.03, 0)), (0, 1, 0), (0, 0, 1))
        g0 = Vector((sx * 0.19, pad_y + 0.01, 0.36))
        m.beam((sx * 0.19, pad_y - 0.06, 0.30), g0 + Vector((0, -0.03, -0.0)), 0.035, 0.035, up=(1, 0, 0))
        _grip(m, f"handle_{tag}", g0, g0 + Vector((0, 0.15, 0.03)), (-sx, 0, 0), "neutral")
    # Carriage: truck on the rail, a post up to the knee pad, which swivels on it.
    m.node("carriage", COASTER_C)
    start = _arc(ARC_START, COASTER_R)
    rot = frame_quat(Vector((0, math.sin(math.radians(ARC_START)), math.cos(math.radians(ARC_START)))), Vector((0, math.cos(math.radians(ARC_START)), -math.sin(math.radians(ARC_START)))))
    radial = (start - COASTER_C).normalized()
    truck = _arc(ARC_START, COASTER_R + 0.10)
    m.box(truck, (0.26, 0.05, 0.24), "mat_frame", node="carriage", rot=rot, bevel=0.01)
    for along in (-0.08, 0.08):
        for sx in (1, -1):
            w = truck + rot @ Vector((sx * 0.09, -0.01, along))
            m.disc(w, (1, 0, 0), 0.028, 0.02, "mat_rubber", "carriage", 16)
    swivel_base = start + radial * 0.075
    m.tube(truck, swivel_base, 0.03, "mat_chrome", "carriage", 16)
    horn_base = truck + rot @ Vector((0.13, 0.0, -0.06))
    L._horn(m, "carriage", horn_base, (1, 0, 0), "L", length=0.20)
    m.node("swivel", swivel_base, parent="carriage")
    m.pad(start + radial * 0.035, (0.34, 0.07, 0.46), node="swivel", rot=rot, part="knee_pad", radius=0.028)
    m.box(start + radial * 0.072, (0.26, 0.012, 0.38), "mat_frame", node="swivel", rot=rot, bevel=0.002)
    m.surface("knee_pad", start, -radial, rot @ Vector((0, 0, 1)), node="swivel")
    m.pivot("carriage", COASTER_C, (1, 0, 0), -(ARC_END - ARC_START), 0, node="carriage")
    m.pivot("swivel", swivel_base, -radial, -45, 45, node="swivel")
    m.point("arc_centre", COASTER_C)
    m.params.update({"arcRadius": COASTER_R, "arcStartDeg": ARC_START, "arcEndDeg": ARC_END, "travel": COASTER_R * math.radians(ARC_END - ARC_START), "asymmetric": "One plate horn on the carriage, on the lifter's left."})
    return m


CORE_INCLINE = 20.0


def sliding_core_trainer():
    m = Machine(
        "sliding-core-trainer",
        "Incline Sliding Core Trainer",
        facing="Lifter kneels facing +Z on the carriage low on the inclined rail, forearms on the pad at the top and hands on the handle.",
        notes="`carriage` slides up the rail along `rails.carriage` (20° incline, the middle of the real machine's settings).",
    )
    t = math.radians(CORE_INCLINE)
    d = Vector((0, math.sin(t), math.cos(t)))
    n = Vector((0, math.cos(t), -math.sin(t)))
    foot = Vector((0, 0.10, -0.95))
    length = 1.55
    head = foot + d * length
    for sx in (1, -1):
        m.beam(foot + Vector((sx * 0.12, 0, 0)), head + Vector((sx * 0.12, 0, 0)), 0.05, 0.07, up=n, part=f"rail_{'L' if sx > 0 else 'R'}")
    for k in (0.05, 0.5, 0.95):
        p = foot.lerp(head, k)
        m.beam(p + Vector((-0.15, 0, 0)), p + Vector((0.15, 0, 0)), 0.04, 0.04)
    m.beam((-0.30, 0.042, foot.z), (0.30, 0.042, foot.z), 0.07, 0.06)
    for sx in (1, -1):
        A.floor_foot(m, sx * 0.30, foot.z)
        m.beam((sx * 0.12, 0.07, foot.z), foot + Vector((sx * 0.12, -0.02, 0)), 0.05, 0.05, up=(0, 0, 1))
    # Front A-leg under the head of the rail.
    leg_top = head - d * 0.05
    for sx in (1, -1):
        m.beam((sx * 0.30, 0.07, head.z + 0.05), leg_top + Vector((sx * 0.12, -0.03, 0)), 0.05, 0.05, up=(1, 0, 0))
    m.beam((-0.36, 0.042, head.z + 0.05), (0.36, 0.042, head.z + 0.05), 0.07, 0.06)
    for sx in (1, -1):
        A.floor_foot(m, sx * 0.36, head.z + 0.05)
    # Forearm pad at the head of the rail and a handle loop above its front edge.
    pad_c = head + n * 0.10 - d * 0.10
    m.beam(head - d * 0.10, pad_c - Vector((0, 0.05, 0)), 0.06, 0.06, up=(0, 0, 1))
    pad = Vector((0, pad_c.y, pad_c.z))
    m.pad(pad, (0.40, 0.06, 0.28), part="arm_pad", radius=0.022)
    m.surface("arm_pad", pad + Vector((0, 0.03, 0)), (0, 1, 0), (0, 0, 1))
    g_y, g_z = pad.y + 0.14, pad.z + 0.17
    for sx in (1, -1):
        m.sweep([(sx * 0.20, pad.y - 0.02, pad.z + 0.12), (sx * 0.20, g_y, g_z)], 0.016, "mat_chrome", None, 14)
    m.tube((-0.21, g_y, g_z), (-0.17, g_y, g_z), 0.016, "mat_chrome", None, 14)
    m.tube((0.17, g_y, g_z), (0.21, g_y, g_z), 0.016, "mat_chrome", None, 14)
    m.tube((-0.17, g_y, g_z), (0.17, g_y, g_z), 0.017, "mat_grip", None, 18, chamfer=0.003)
    for sx, tag in SIDES:
        m.handle(f"handle_{tag}", (sx * 0.10, g_y, g_z), (1, 0, 0), (0, -0.5, 0.866), 0.017, 0.14, "bar")
    # Carriage: a glide board on wheels, the knees on its pad.
    car0 = foot + d * 0.55 + n * 0.065
    m.node("carriage", car0)
    rot = frame_quat(d, n)
    m.box(car0, (0.34, 0.04, 0.40), "mat_frame", node="carriage", rot=rot, bevel=0.008)
    for along in (-0.15, 0.15):
        for sx in (1, -1):
            m.disc(car0 + rot @ Vector((sx * 0.155, -0.03, along)), (1, 0, 0), 0.028, 0.02, "mat_rubber", "carriage", 16)
    knee_top = car0 + n * 0.085
    m.pad(knee_top - n * 0.035, (0.36, 0.07, 0.40), node="carriage", rot=rot, part="knee_pad", radius=0.026)
    m.surface("knee_pad", knee_top, n, d, node="carriage")
    m.rail("carriage", car0, d, 0.0, 0.60, node="carriage")
    m.params.update({"inclineDeg": CORE_INCLINE})
    return m


MACHINES = [
    torso_rotation_chest_pad,
    torso_rotation_arm_pads,
    torso_rotation_seated_lower,
    torso_rotation_kneeling,
    torso_rotation_combo_twist,
    seated_back_extension,
    plate_loaded_seated_back_extension,
    ab_crunch_chest_pad,
    plate_loaded_ab_crunch_chest_pad,
    plate_loaded_ab_crunch,
    ab_coaster,
    sliding_core_trainer,
]
