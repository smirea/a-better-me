"""Forearm, shrug and neck machines, the split-squat stand, and their props (dossiers g20 and g22).

Each machine is fitted to the 1.78 m lifter as `docs/machines/forearm-shrug-neck.md` records: the head of the
multi-forearm turns about his wrists, the neck lever about his `neck` joint, and the shrug handles sit where his hands
hang. Every lever is one node at its axle with identity rotation, so a TypeScript `rotOffset` turns it about the axle.
"""

import math

from mathutils import Vector

import assemblies as A
from lib import Machine, frame_quat
from lever_machines import _back_pad, _horn, _hub, _seat

SIDES = ((1, "L"), (-1, "R"))


def _grip(m, name, a, b, palm, radius, grip, node=None, mat="mat_grip"):
    """A straight handle from `a` to `b` with rubber end caps, exported as handle `name`."""
    a, b = Vector(a), Vector(b)
    axis = (b - a).normalized()
    m.tube(a, b, radius, mat, node, 18, chamfer=0.003)
    for end, d in ((a, -axis), (b, axis)):
        m.disc(end + d * 0.004, axis, radius + 0.006, 0.008, "mat_rubber", node, 18)
    m.handle(name, (a + b) / 2, axis, palm, radius, (b - a).length, grip, node=node)


# ---------------------------------------------------------------------------
# Multi-forearm (pin): seat, forearm pad, a head turning about the wrists, four attachments
# ---------------------------------------------------------------------------

FOREARM_SEAT = 0.45
FOREARM_PAD_TOP = 0.72
FOREARM_PAD_Z = (0.30, 0.58)
# The wrists sit just past the pad's front edge, a forearm's half-thickness above it.
WRIST_AXIS = Vector((0, 0.75, 0.61))
# Grip centre to wrist joint for this lifter (`grip_L` to `wrist_L`, measured standing): the bar's arc stays in the hand.
FOREARM_REACH = 0.095
HUB_X = 0.30
TOWER_Z = 1.16
# Unused attachments hang on pegs on the stack tower's back face, in their mounted orientation.
PARK_Z = TOWER_Z + 0.24
PARKS = {"wrist_bar": 1.42, "roller_mount": 1.12, "rotation_mount": 0.86, "gripper_mount": 0.56}


def _parked(name, p):
    """Moves a point authored where the attachment mounts on the head to where it hangs on its storage peg."""
    return Vector(p) + Vector((0, PARKS[name] - WRIST_AXIS.y, PARK_Z - WRIST_AXIS.z))


def forearm_machine_multi():
    m = Machine(
        "forearm-machine-multi",
        "Multi-Forearm Machine",
        facing="Lifter sits facing +Z, forearms on the horizontal pad, wrists just past its front edge on the head's axis.",
        notes=(
            "One selector stack and a head on the wrist axis that takes one of four attachments: the wrist bar, the roller, "
            "the pronation/supination handle or the gripping lever. Unused attachments hang on pegs on the tower's back; "
            "the factory's `attachment` mounts one. Anchors of attachments are authored parked (bind) and move with their node."
        ),
    )
    # The seat sits close in under the pad: hips over its middle, shoulders a hand ahead, elbows on the pad's back edge.
    _seat(m, FOREARM_SEAT, -0.12, 0.20, width=0.36, post_z=0.02, travel=(-0.06, 0.08))
    A.floor_beam_z(m, 0, -0.28, TOWER_Z, w=0.09)
    m.beam((-0.26, 0.042, -0.28), (0.26, 0.042, -0.28), 0.07, 0.06)
    for x in (0.26, -0.26):
        A.floor_foot(m, x, -0.28, 0.07, 0.08)

    travel, _ = A.stack_tower(m, 0, TOWER_Z, -1, "stack", height=1.62, plates=12, part="stack_tower")
    # Forearm pad on a beam cantilevered from the tower at the midline, clear between the knees.
    z0, z1 = FOREARM_PAD_Z
    pad_t = 0.07
    m.pad((0, FOREARM_PAD_TOP - pad_t / 2, (z0 + z1) / 2), (0.40, pad_t, z1 - z0), part="forearm_pad", radius=0.024)
    m.box((0, FOREARM_PAD_TOP - pad_t - 0.006, (z0 + z1) / 2), (0.32, 0.012, z1 - z0 - 0.04), "mat_frame", bevel=0.002)
    m.beam((0, FOREARM_PAD_TOP - 0.10, z0 + 0.04), (0, FOREARM_PAD_TOP - 0.10, TOWER_Z - 0.14), 0.07, 0.06, part="pad_beam")
    m.beam((0, FOREARM_PAD_TOP - 0.10, (z0 + z1) / 2), (0, FOREARM_PAD_TOP - pad_t - 0.012, (z0 + z1) / 2), 0.05, 0.05, up=(0, 0, 1))
    m.surface("forearm_pad", (0, FOREARM_PAD_TOP, (z0 + z1) / 2), (0, 1, 0), (0, 0, 1))
    # Side arms from the tower carry the head's bearings at the wrists' height, outside the hands.
    ax = WRIST_AXIS
    for sx, tag in SIDES:
        x = sx * (HUB_X + 0.05)
        m.beam((x, ax.y, ax.z), (x, ax.y, TOWER_Z - 0.14), 0.05, 0.05, part=f"head_arm_{tag}")
        m.beam((sx * 0.20, ax.y, TOWER_Z - 0.14), (x, ax.y, TOWER_Z - 0.14), 0.05, 0.05)
        m.tube((sx * (HUB_X - 0.03), ax.y, ax.z), (sx * (HUB_X + 0.08), ax.y, ax.z), 0.016, "mat_chrome", None, 14)

    # The head: a collar on each bearing, turning with the wrist bar. Its cam on the left winds the stack's cable.
    m.node("head", ax)
    for sx, _ in SIDES:
        m.disc((sx * HUB_X, ax.y, ax.z), (1, 0, 0), 0.045, 0.04, "mat_frame", "head", 24, chamfer=0.004)
        m.disc((sx * (HUB_X - 0.024), ax.y, ax.z), (1, 0, 0), 0.02, 0.008, "mat_accent", "head", 16)
    m.disc((HUB_X + 0.05, ax.y, ax.z), (1, 0, 0), 0.06, 0.02, "mat_frame", "head", 28)
    m.sweep([(HUB_X + 0.05, ax.y + 0.06, ax.z), (HUB_X + 0.05, ax.y + 0.10, TOWER_Z - 0.2), (0.0, 1.50, TOWER_Z)], 0.004, "mat_cable", None, 8)
    m.pivot("head", ax, (1, 0, 0), -80, 70, node="head")

    reach = FOREARM_REACH
    bar = ax + Vector((0, 0, reach))

    # (a) Wrist bar: straight, Ø30, on two radial arms from the collars. Bind is parked; mounted it turns about the wrists.
    n = "wrist_bar"
    m.node(n, _parked(n, ax))
    for sx, _ in SIDES:
        m.beam(_parked(n, (sx * (HUB_X - 0.03), ax.y, ax.z)), _parked(n, (sx * (HUB_X - 0.03), bar.y, bar.z + 0.012)), 0.03, 0.025, node=n, up=(1, 0, 0))
    m.tube(_parked(n, (-(HUB_X - 0.015), bar.y, bar.z)), _parked(n, (HUB_X - 0.015, bar.y, bar.z)), 0.0135, "mat_chrome", n, 18, part="wrist_bar")
    for sx, tag in SIDES:
        # Palms up for a wrist curl (`underhand`), palms down for an extension (`overhand`): one bar serves both.
        _grip(m, f"wrist_bar_{tag}", _parked(n, (sx * 0.07, bar.y, bar.z)), _parked(n, (sx * 0.26, bar.y, bar.z)), (0, 1, 0), 0.015, "bar", node=n)

    # (b) Roller: Ø50 tube on its own axle, turning freely; the strap that lifts the stack winds on its middle.
    n = "roller_mount"
    m.node(n, _parked(n, ax))
    for sx, _ in SIDES:
        m.beam(_parked(n, (sx * (HUB_X - 0.03), ax.y, ax.z)), _parked(n, (sx * (HUB_X - 0.03), bar.y, bar.z)), 0.03, 0.025, node=n, up=(1, 0, 0))
    m.tube(_parked(n, (-(HUB_X - 0.015), bar.y, bar.z)), _parked(n, (HUB_X - 0.015, bar.y, bar.z)), 0.010, "mat_chrome", n, 14)
    m.node("roller", _parked(n, bar), parent=n)
    m.tube(_parked(n, (-0.20, bar.y, bar.z)), _parked(n, (0.20, bar.y, bar.z)), 0.025, "mat_grip", "roller", 24, chamfer=0.003, part="roller")
    for sx in (1, -1):
        m.disc(_parked(n, (sx * 0.204, bar.y, bar.z)), (1, 0, 0), 0.031, 0.008, "mat_rubber", "roller", 20)
    m.disc(_parked(n, (0, bar.y, bar.z)), (1, 0, 0), 0.0262, 0.03, "mat_accent", "roller", 24)
    for sx, tag in SIDES:
        m.handle(f"roller_{tag}", _parked(n, (sx * 0.11, bar.y, bar.z)), (1, 0, 0), (0, 1, 0), 0.025, 0.16, "bar", node="roller")
    m.pivot("roller", _parked(n, bar), (1, 0, 0), -360, 360, node="roller")

    # (c) Pronation/supination handle: a vertical grip in a yoke on a disc whose axis runs along the forearm. Mounted on
    # the right by default; the grip's centre sits on the forearm's axis.
    n = "rotation_mount"
    hx = -0.19
    hc = Vector((hx, ax.y, bar.z))
    disc_c = hc + Vector((0, 0, 0.075))
    m.node(n, _parked(n, ax))
    m.beam(_parked(n, (-(HUB_X - 0.03), ax.y, ax.z)), _parked(n, (-(HUB_X - 0.03), ax.y, disc_c.z + 0.04)), 0.03, 0.025, node=n, up=(1, 0, 0))
    m.beam(_parked(n, (HUB_X - 0.03, ax.y, ax.z)), _parked(n, (HUB_X - 0.03, ax.y, disc_c.z + 0.04)), 0.03, 0.025, node=n, up=(1, 0, 0))
    m.beam(_parked(n, (-(HUB_X - 0.03), ax.y, disc_c.z + 0.04)), _parked(n, (HUB_X - 0.03, ax.y, disc_c.z + 0.04)), 0.035, 0.035, node=n)
    m.disc(_parked(n, disc_c + Vector((0, 0, 0.025))), (0, 0, 1), 0.04, 0.03, "mat_frame", n, 24)
    m.node("rotation_disc", _parked(n, disc_c), parent=n)
    m.disc(_parked(n, disc_c), (0, 0, 1), 0.07, 0.02, "mat_frame", "rotation_disc", 28, chamfer=0.003, part="rotation_disc")
    for sy in (1, -1):
        y = hc.y + sy * 0.072
        m.beam(_parked(n, (hx, y, disc_c.z - 0.01)), _parked(n, (hx, y, hc.z - 0.012)), 0.03, 0.016, node="rotation_disc")
    _grip(m, "rotation_handle", _parked(n, hc + Vector((0, -0.06, 0))), _parked(n, hc + Vector((0, 0.06, 0))), (1, 0, 0), 0.016, "neutral", node="rotation_disc")
    m.pivot("rotation_disc", _parked(n, disc_c), (0, 0, 1), -85, 85, node="rotation_disc")

    # (d) Gripping lever: the back bar sits in the upturned palm; the front bar, on a short lever hinged below, is curled
    # toward it by the fingers. 55 mm between them open, touching at the lever's stop.
    n = "gripper_mount"
    back = bar
    hinge = back + Vector((0, -0.085, 0.07))
    front = back + Vector((0, 0, 0.062))
    m.node(n, _parked(n, ax))
    for sx, _ in SIDES:
        m.beam(_parked(n, (sx * (HUB_X - 0.03), ax.y, ax.z)), _parked(n, (sx * (HUB_X - 0.03), back.y, back.z)), 0.03, 0.025, node=n, up=(1, 0, 0))
        m.beam(_parked(n, (sx * (HUB_X - 0.03), back.y, back.z)), _parked(n, (sx * (HUB_X - 0.03), hinge.y, hinge.z)), 0.025, 0.025, node=n, up=(1, 0, 0))
    m.tube(_parked(n, (-(HUB_X - 0.015), back.y, back.z)), _parked(n, (HUB_X - 0.015, back.y, back.z)), 0.0125, "mat_chrome", n, 16)
    m.tube(_parked(n, (-(HUB_X - 0.015), hinge.y, hinge.z)), _parked(n, (HUB_X - 0.015, hinge.y, hinge.z)), 0.012, "mat_chrome", n, 14)
    for sx, tag in SIDES:
        _grip(m, f"grip_back_{tag}", _parked(n, (sx * 0.07, back.y, back.z)), _parked(n, (sx * 0.26, back.y, back.z)), (0, 1, 0), 0.015, "bar", node=n)
    m.node("grip_lever", _parked(n, hinge), parent=n)
    for sx in (1, -1):
        m.beam(_parked(n, (sx * 0.275, hinge.y, hinge.z)), _parked(n, (sx * 0.275, front.y, front.z)), 0.022, 0.018, node="grip_lever", up=(1, 0, 0))
    m.tube(_parked(n, (-0.285, front.y, front.z)), _parked(n, (0.285, front.y, front.z)), 0.010, "mat_chrome", "grip_lever", 14)
    for sx, tag in SIDES:
        _grip(m, f"grip_front_{tag}", _parked(n, (sx * 0.07, front.y, front.z)), _parked(n, (sx * 0.26, front.y, front.z)), (0, 1, 0), 0.0125, "hook", node="grip_lever")
    close = math.degrees(math.asin(0.032 / (front - hinge).length))
    m.pivot("grip_lever", _parked(n, hinge), (1, 0, 0), -close, 0, node="grip_lever")

    # Storage pegs on the tower's back face, one per attachment.
    for name, y in PARKS.items():
        for sx in (1, -1):
            m.tube((sx * 0.12, y, TOWER_Z + 0.13), (sx * 0.12, y, PARK_Z - 0.04), 0.012, "mat_chrome", None, 12)
    m.params.update(
        {
            "seatTopY": FOREARM_SEAT,
            "padTopY": FOREARM_PAD_TOP,
            "wristAxis": [WRIST_AXIS.x, WRIST_AXIS.y, WRIST_AXIS.z],
            "reach": reach,
            "stackTravel": travel,
            "parkOffsets": {k: [0, PARKS[k] - WRIST_AXIS.y, PARK_Z - WRIST_AXIS.z] for k in PARKS},
            "rotationHandleX": hx,
            "gripperCloseDeg": close,
            "rollerRadius": 0.025,
        }
    )
    return m


# ---------------------------------------------------------------------------
# Seated plate-loaded gripper
# ---------------------------------------------------------------------------


def forearm_machine_seated_gripper():
    m = Machine(
        "forearm-machine-seated-gripper",
        "Seated Plate-Loaded Gripper",
        facing="Lifter sits on the low bench facing +Z, arms reaching forward to the handle pairs on the inclined frame.",
        notes=(
            "Two handle pairs: upper (palms down and in) and lower (palms up and in). The back handle of each pair is fixed; "
            "the front handles ride `lever`, hinged low on the frame, whose negative X rotation draws them back onto the fixed ones."
        ),
    )
    seat_top = 0.45
    # The seat sits close enough that the hands reach the handles with the elbows bent and the shoulders over the hips.
    _seat(m, seat_top, 0.04, 0.38, width=0.34, post_z=0.21, travel=(-0.03, 0.06))
    A.floor_beam_z(m, 0, -0.06, 1.32, w=0.09)
    for z in (-0.06, 1.32):
        m.beam((-0.30, 0.042, z), (0.30, 0.042, z), 0.07, 0.06)
        for x in (0.30, -0.30):
            A.floor_foot(m, x, z, 0.07, 0.08)
    # Inclined frame: two rails from the front floor beam up and back toward the lifter, clear of his knees.
    top = Vector((0, 0.98, 0.70))
    foot = Vector((0, 0.07, 1.28))
    for sx in (1, -1):
        m.beam((sx * 0.07, foot.y, foot.z), (sx * 0.07, top.y, top.z), 0.05, 0.06, up=(1, 0, 0), part=f"rail_{'L' if sx > 0 else 'R'}")
    m.beam((-0.10, top.y, top.z), (0.10, top.y, top.z), 0.05, 0.05)
    pivot = Vector((0, 0.30, 1.13))
    m.tube((-0.11, pivot.y, pivot.z), (0.11, pivot.y, pivot.z), 0.016, "mat_chrome", None, 14)
    hx, hz = 0.17, 0.615
    # Front handles at the open position ride the lever; each closes along its arc onto a fixed back handle, palms down
    # and in on the upper pair, up and in on the lower.
    pairs = {"upper": (0.85, 50), "lower": (0.74, -50)}
    m.node("lever", pivot)
    m.disc(pivot, (1, 0, 0), 0.05, 0.10, "mat_frame", "lever", 24, chamfer=0.004)
    arm_top = Vector((0, 0.88, hz))
    m.beam(pivot, arm_top, 0.05, 0.045, node="lever", up=(1, 0, 0), part="lever_beam")
    upper = Vector((0, pairs["upper"][0], hz)) - pivot
    close_deg = math.degrees(0.05 / upper.length)
    c = math.radians(-close_deg)
    lever_z = lambda y: pivot.z + (y - pivot.y) * (arm_top.z - pivot.z) / (arm_top.y - pivot.y)  # noqa: E731
    rail_z = lambda y: foot.z + (y - foot.y) * (top.z - foot.z) / (top.y - foot.y)  # noqa: E731
    for name, (y, pron) in pairs.items():
        front = Vector((0, y, hz))
        rel = front - pivot
        closed = pivot + Vector((0, rel.y * math.cos(c) - rel.z * math.sin(c), rel.y * math.sin(c) + rel.z * math.cos(c)))
        back = closed + (closed - front).normalized() * 0.03
        a = math.radians(pron)
        axis = lambda sx: Vector((-sx * math.sin(a), math.cos(a), 0))  # noqa: E731
        for sx, tag in SIDES:
            palm = Vector((-sx * math.cos(a), -math.sin(a), 0))
            for which, centre, node, grip, r in (("back", back, None, "bar", 0.016), ("front", front, "lever", "hook", 0.014)):
                c3 = Vector((sx * hx, centre.y, centre.z))
                _grip(m, f"{name}_{which}_{tag}", c3 - axis(sx) * 0.06, c3 + axis(sx) * 0.06, palm, r, grip, node=node)
                root = Vector((0, centre.y, lever_z(centre.y))) if node else Vector((sx * 0.07, centre.y, rail_z(centre.y)))
                m.beam(root, Vector((sx * (hx - 0.035), centre.y, centre.z)), 0.024, 0.02, node=node)
    # Plate horn forward of the hinge: it rises as the front handles come back.
    horn_base = pivot + Vector((0, 0.10, 0.36))
    m.beam(pivot, horn_base, 0.05, 0.045, node="lever", up=(1, 0, 0))
    _horn(m, "lever", horn_base + Vector((0.05, 0, 0)), (1, 0, 0), "L", length=0.20)
    m.box(pivot + Vector((0, -0.17, 0.30)), (0.06, 0.04, 0.06), "mat_rubber", bevel=0.004)
    m.beam((0, 0.07, pivot.z + 0.30), (0, pivot.y - 0.19, pivot.z + 0.30), 0.05, 0.05, up=(0, 0, 1))
    m.pivot("lever", pivot, (1, 0, 0), -close_deg, 0, node="lever")
    m.params.update(
        {
            "seatTopY": seat_top,
            "closeDeg": close_deg,
            "hornArm": (horn_base - pivot).length,
            "handleArm": (Vector((0, 0.85, hz + 0.085)) - pivot).length,
            "asymmetric": "One plate horn, on the lifter's left.",
        }
    )
    return m


# ---------------------------------------------------------------------------
# Standing plate-loaded gripper
# ---------------------------------------------------------------------------


def forearm_machine_standing_gripper():
    m = Machine(
        "forearm-machine-standing-gripper",
        "Standing Plate-Loaded Gripper",
        facing="Lifter stands facing +Z inside the frame, the bars just in front of his thighs, arms hanging, palms back.",
        notes="`carriage` slides up its guide rods (+Y) carrying the lower bar and the plate post; the top bar is fixed.",
    )
    top_y, bar_z, half = 0.78, 0.0, 0.30
    gap = 0.058
    low_y = top_y - (0.03 + gap)
    ux = half + 0.05
    for sx in (1, -1):
        A.floor_beam_z(m, sx * ux, -0.32, 0.42, w=0.07)
        m.beam((sx * ux, 0.07, bar_z), (sx * ux, top_y + 0.12, bar_z), 0.05, 0.05, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((sx * ux, 0.07, bar_z + 0.30), (sx * ux, 0.45, bar_z + 0.02), 0.04, 0.04, up=(1, 0, 0))
        # Guide rod for the carriage, just inside the upright.
        m.tube((sx * (ux - 0.05), 0.30, bar_z), (sx * (ux - 0.05), top_y - 0.02, bar_z), 0.010, "mat_chrome", None, 12)
        m.beam((sx * (ux - 0.05), 0.30, bar_z), (sx * ux, 0.30, bar_z), 0.03, 0.03)
    m.beam((-ux, 0.042, 0.42), (ux, 0.042, 0.42), 0.07, 0.06)
    m.beam((-ux, top_y + 0.12, bar_z), (ux, top_y + 0.12, bar_z), 0.05, 0.05)
    for sx in (1, -1):
        m.beam((sx * ux, top_y, bar_z), (sx * (half + 0.005), top_y, bar_z), 0.04, 0.04)
    _grip(m, "top_bar", (-half, top_y, bar_z), (half, top_y, bar_z), (0, 0, -1), 0.015, "bar")
    # Carriage: lower bar between collars on the rods, an arm forward to the plate post, plates lying flat on its tray.
    post = Vector((0, 0.0, bar_z + 0.24))
    m.node("carriage", (0, low_y, bar_z))
    for sx in (1, -1):
        m.tube((sx * (ux - 0.05), low_y - 0.04, bar_z), (sx * (ux - 0.05), low_y + 0.03, bar_z), 0.017, "mat_frame", "carriage", 16)
        m.beam((sx * (ux - 0.05), low_y, bar_z), (sx * (half + 0.005), low_y, bar_z), 0.03, 0.03, node="carriage")
    _grip(m, "low_bar", (-half, low_y, bar_z), (half, low_y, bar_z), (0, 0, -1), 0.015, "hook", node="carriage")
    for sx in (1, -1):
        m.beam((sx * 0.14, low_y - 0.04, bar_z), (sx * 0.06, low_y - 0.04, post.z), 0.03, 0.03, node="carriage")
        m.beam((sx * 0.14, low_y - 0.04, bar_z), (sx * 0.14, low_y - 0.005, bar_z), 0.03, 0.03, node="carriage")
    m.beam((-0.06, low_y - 0.04, post.z), (0.06, low_y - 0.04, post.z), 0.03, 0.03, node="carriage")
    tray_y = 0.26
    m.tube((0, low_y - 0.04, post.z), (0, tray_y - 0.02, post.z), 0.0245, "mat_chrome", "carriage", 18, part="plate_post")
    m.disc((0, tray_y - 0.006, post.z), (0, 1, 0), 0.07, 0.012, "mat_frame", "carriage", 24)
    m.point("horn_post", (0, tray_y, post.z), node="carriage")
    m.point("hornTip_post", (0, tray_y + 0.20, post.z), node="carriage")
    m.rail("carriage", (0, low_y, bar_z), (0, 1, 0), 0, gap, node="carriage")
    m.params.update({"topBarY": top_y, "lowBarY": low_y, "gap": gap, "trayY": tray_y})
    return m


def prop_hand_gripper():
    m = Machine(
        "prop-hand-gripper",
        "Hand Gripper",
        kind="prop",
        facing="Back handle along X through the origin, coil at +X; the front handle lies on the palm's far side (-Y).",
        notes="`front_handle` turns about the coil (+Z) to close: positive Z rotation brings its free end onto the back handle.",
    )
    r = 0.014
    coil = Vector((0.075, -0.0165, 0))
    m.tube((-0.052, 0, 0), (0.048, 0, 0), r, "mat_grip", None, 18, chamfer=0.003, part="back_handle")
    m.sweep([(0.046, 0, 0), (0.066, 0.0, 0), (coil.x + 0.002, coil.y + 0.0175, 0)], 0.0035, "mat_chrome", None, 10, fillet=0.01)
    m.torus(coil, (0, 0, 1), 0.0165, 0.0035, "mat_chrome", None, 20, 8)
    m.torus(coil + Vector((0, 0, 0.007)), (0, 0, 1), 0.0165, 0.0035, "mat_chrome", None, 20, 8)
    m.torus(coil + Vector((0, 0, -0.007)), (0, 0, 1), 0.0165, 0.0035, "mat_chrome", None, 20, 8)
    m.handle("grip", (0, 0, 0), (1, 0, 0), (0, -1, 0), r, 0.10, "bar")
    # Open: the front handle's free end stands 58 mm from the back handle's, swung about the coil.
    open_deg = 25
    m.node("front_handle", coil)
    a = math.radians(-open_deg)

    def swing(p):
        d = Vector(p) - coil
        return coil + Vector((d.x * math.cos(a) - d.y * math.sin(a), d.x * math.sin(a) + d.y * math.cos(a), d.z))

    f0, f1 = Vector((-0.052, -2 * r - 0.005, 0)), Vector((0.048, -2 * r - 0.005, 0))
    m.tube(swing(f0), swing(f1), r, "mat_grip", "front_handle", 18, chamfer=0.003)
    m.sweep([swing(f1 - Vector((0.002, 0, 0))), swing(Vector((0.066, -0.033, 0))), swing(Vector((coil.x + 0.002, coil.y - 0.0175, 0)))], 0.0035, "mat_chrome", "front_handle", 10, fillet=0.01)
    m.handle("front", (swing(f0) + swing(f1)) / 2, (swing(f1) - swing(f0)).normalized(), (0, 1, 0), r, 0.10, "hook", node="front_handle")
    m.collider("front_handle", "cylinder", (r, 0.10, 0), (swing(f0) + swing(f1)) / 2, frame_quat((0, 0, 1), (0, 1, 0)), "mat_grip", node="front_handle")
    m.pivot("front_handle", coil, (0, 0, 1), 0, open_deg, node="front_handle")
    m.params.update({"openDeg": open_deg, "springRatingKg": 45})
    return m


# ---------------------------------------------------------------------------
# Lever shrug / deadlift machine (plate)
# ---------------------------------------------------------------------------

SHRUG_PIVOT = Vector((0, 0.50, -1.20))
SHRUG_ARM_X = 0.40
SHRUG_HANDLE_X = 0.30
SHRUG_LOW = 0.44
SHRUG_HIGH = 0.59
SHRUG_DECK = 0.04


def shrug_machine_lever():
    m = Machine(
        "shrug-machine-lever",
        "Lever Shrug / Deadlift Machine",
        facing="Lifter stands on the deck between the arms facing +Z, away from the pivots ('base'); hinges face the base (yaw 180).",
        notes=(
            "`arm_L/R` turn independently about world X at the base end; negative X rotation lifts the handles. Each arm has "
            "a low and a high neutral handle and a plate horn at its free end."
        ),
    )
    p = SHRUG_PIVOT
    deck_z = (-0.55, 0.45)
    m.box((0, SHRUG_DECK / 2 + 0.006, sum(deck_z) / 2), (0.62, SHRUG_DECK - 0.012, deck_z[1] - deck_z[0]), "mat_frame", bevel=0.004, part="deck")
    m.box((0, SHRUG_DECK - 0.003, sum(deck_z) / 2), (0.58, 0.006, deck_z[1] - deck_z[0] - 0.04), "mat_tread", bevel=0.002)
    for x in (0.28, -0.28):
        for z in deck_z:
            A.floor_foot(m, x, z - 0.0 if z < 0 else z, 0.06, 0.06, h=0.006)
    m.footplate("deck", (0, SHRUG_DECK, 0), (0, 1, 0), (0, 0, 1), 0.58, deck_z[0] + 0.02, deck_z[1] - 0.02)
    # Base: the axle frame behind the deck.
    rail_x = SHRUG_ARM_X + 0.12
    for sx in (1, -1):
        A.floor_beam_z(m, sx * rail_x, p.z - 0.15, 0.55, w=0.07)
        m.beam((sx * rail_x, 0.07, p.z), (sx * rail_x, p.y + 0.04, p.z), 0.07, 0.07, up=(0, 0, 1))
        m.tube((sx * (rail_x + 0.035), p.y, p.z), (sx * (SHRUG_ARM_X - 0.05), p.y, p.z), 0.022, "mat_chrome", None, 16)
    m.beam((-rail_x, 0.042, p.z - 0.15), (rail_x, 0.042, p.z - 0.15), 0.07, 0.06)
    m.beam((-rail_x, 0.042, 0.55), (rail_x, 0.042, 0.55), 0.07, 0.06)
    m.beam((-0.30, 0.042, p.z + 0.12), (0.30, 0.042, p.z + 0.12), 0.06, 0.05)
    low = Vector((0, SHRUG_LOW, 0.0))
    rel = low - p
    rest = math.degrees(math.atan2(rel.y, rel.z))
    d = Vector((0, math.sin(math.radians(rest)), math.cos(math.radians(rest))))
    # A rubber stop under each arm near the handles: the arm rests on it.
    stop_z = 0.18
    stop_y = p.y + d.y * (stop_z - p.z) / d.z - 0.045
    for sx in (1, -1):
        m.beam((sx * SHRUG_ARM_X, 0.07, stop_z), (sx * SHRUG_ARM_X, stop_y - 0.03, stop_z), 0.05, 0.05, up=(0, 0, 1))
        m.box((sx * SHRUG_ARM_X, stop_y - 0.015, stop_z), (0.06, 0.03, 0.06), "mat_rubber", bevel=0.004)
        m.beam((sx * SHRUG_ARM_X, 0.042, stop_z), (sx * rail_x, 0.042, stop_z), 0.05, 0.05)
    horn_r = 1.65
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        pv = Vector((sx * SHRUG_ARM_X, p.y, p.z))
        m.node(n, pv)
        _hub(m, n, pv, (1, 0, 0), r=0.055)
        end = pv + d * (horn_r + 0.06)
        m.beam(pv, end, 0.06, 0.08, node=n, up=(1, 0, 0), part=f"arm_{tag}")
        # Low and high fore-aft handles in C-brackets inboard of the arm, the high one 12 cm toward the base.
        for name, y, z in (("low", SHRUG_LOW, 0.0), ("high", SHRUG_HIGH, -0.12)):
            hx = sx * SHRUG_HANDLE_X
            g0 = Vector((hx, y, z - 0.075))
            g1 = Vector((hx, y, z + 0.075))
            for zz in (g0.z - 0.012, g1.z + 0.012):
                arm_y = p.y + d.y * (zz - p.z) / d.z
                m.beam((sx * (SHRUG_ARM_X - 0.03), y, zz), (hx, y, zz), 0.024, 0.028, node=n, up=(0, 0, 1))
                if abs(y - arm_y) > 0.03:
                    m.beam((sx * (SHRUG_ARM_X - 0.03), arm_y, zz), (sx * (SHRUG_ARM_X - 0.03), y + 0.012, zz), 0.028, 0.028, node=n, up=(0, 0, 1))
            _grip(m, f"{name}_{tag}", g0, g1, (-sx, 0, 0), 0.0175, "neutral", node=n)
        _horn(m, n, pv + d * horn_r + Vector((sx * 0.035, 0, 0)), (sx, 0, 0), tag, length=0.24)
        m.pivot(n, pv, (1, 0, 0), -35, 0, node=n)
    m.params.update({"deckY": SHRUG_DECK, "restDeg": rest, "hornArm": horn_r, "handleArm": rel.length, "lowHandleY": SHRUG_LOW, "highHandleY": SHRUG_HIGH})
    return m


# ---------------------------------------------------------------------------
# Seated shrug: plate-loaded (two arms, horns at the front) and pin-loaded (one lever, stack on the left)
# ---------------------------------------------------------------------------

SEATED_SHRUG_SEAT = 0.44
SEATED_SHRUG_HANDLE_Y = 0.28
SEATED_SHRUG_X = 0.29


def _seated_shrug(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z, away from the pivots, back to the upright pad, hands hanging to the low handles beside the seat.",
        notes=(
            ("`arm_L/R` turn independently" if plate else "`lever` turns, carrying both handles,")
            + " about world X at the rear axle; negative X rotation lifts the handles."
        ),
    )
    seat = SEATED_SHRUG_SEAT
    _seat(m, seat, -0.14, 0.16, width=0.34, post_z=0.0, travel=(-0.04, 0.08))
    _back_pad(m, (0, seat + 0.05, -0.14), 90, 0.62, width=0.26)
    m.beam((0, 0.07, -0.26), (0, seat + 0.62, -0.26), 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam((0, seat + 0.55, -0.26), (0, seat + 0.55, -0.19), 0.05, 0.05)
    m.beam((0, seat + 0.15, -0.26), (0, seat + 0.15, -0.19), 0.05, 0.05)
    pz, py = -0.62, 0.12
    arm_x = SEATED_SHRUG_X + 0.09
    rail_x = arm_x + 0.11
    for sx in (1, -1):
        A.floor_beam_z(m, sx * rail_x, pz - 0.12, 0.55, w=0.07)
        m.beam((sx * rail_x, 0.07, pz), (sx * rail_x, py + 0.04, pz), 0.07, 0.07, up=(0, 0, 1))
        m.tube((sx * (rail_x + 0.035), py, pz), (sx * (arm_x - 0.05), py, pz), 0.02, "mat_chrome", None, 14)
    # The front cross beam sits clear of the toes of a lifter seated with flat feet.
    for z in (pz - 0.12, 0.75):
        m.beam((-rail_x, 0.042, z), (rail_x, 0.042, z), 0.07, 0.06)
    m.beam((0, 0.042, pz - 0.12), (0, 0.042, 0.75), 0.08, 0.06)
    handle_z = 0.0
    front = Vector((0, 0.40, 0.42))
    d = (front - Vector((0, py, pz))).normalized()
    stop_z = 0.24
    arm_at = lambda z: py + d.y * (z - pz) / d.z  # noqa: E731
    for sx in (1, -1):
        m.beam((sx * arm_x, 0.07, stop_z), (sx * arm_x, arm_at(stop_z) - 0.075, stop_z), 0.05, 0.05, up=(0, 0, 1))
        m.box((sx * arm_x, arm_at(stop_z) - 0.06, stop_z), (0.06, 0.03, 0.06), "mat_rubber", bevel=0.004)
        m.beam((sx * arm_x, 0.042, stop_z), (sx * rail_x, 0.042, stop_z), 0.05, 0.05)
    nodes = {}
    if plate:
        for sx, tag in SIDES:
            nodes[sx] = f"arm_{tag}"
            m.node(nodes[sx], (sx * arm_x, py, pz))
    else:
        m.node("lever", (0, py, pz))
        nodes = {1: "lever", -1: "lever"}
        m.beam((-arm_x, py, pz), (arm_x, py, pz), 0.06, 0.06, node="lever", part="lever_cross")
    for sx, tag in SIDES:
        n = nodes[sx]
        pv = Vector((sx * arm_x, py, pz))
        _hub(m, n, pv, (1, 0, 0), r=0.05)
        reach = 0.20 if plate else 0.0
        end = Vector((sx * arm_x, arm_at(front.z + reach), front.z + reach)) if plate else Vector((sx * arm_x, arm_at(0.10), 0.10))
        m.beam(pv, end, 0.05, 0.07, node=n, up=(1, 0, 0), part=f"arm_{tag}")
        hx = sx * SEATED_SHRUG_X
        g0 = Vector((hx, SEATED_SHRUG_HANDLE_Y, handle_z - 0.07))
        g1 = Vector((hx, SEATED_SHRUG_HANDLE_Y, handle_z + 0.07))
        for zz in (g0.z - 0.012, g1.z + 0.012):
            ay = arm_at(zz)
            m.beam((sx * (arm_x - 0.03), SEATED_SHRUG_HANDLE_Y, zz), (hx, SEATED_SHRUG_HANDLE_Y, zz), 0.024, 0.028, node=n, up=(0, 0, 1))
            if abs(SEATED_SHRUG_HANDLE_Y - ay) > 0.03:
                m.beam((sx * (arm_x - 0.03), ay, zz), (sx * (arm_x - 0.03), SEATED_SHRUG_HANDLE_Y + 0.012, zz), 0.028, 0.028, node=n, up=(0, 0, 1))
        _grip(m, f"handle_{tag}", g0, g1, (-sx, 0, 0), 0.0175, "neutral", node=n)
        if plate:
            _horn(m, n, Vector((sx * (arm_x + 0.035), arm_at(front.z), front.z)), (sx, 0, 0), tag, length=0.22)
    if plate:
        for sx, tag in SIDES:
            m.pivot(f"arm_{tag}", (sx * arm_x, py, pz), (1, 0, 0), -18, 0, node=f"arm_{tag}")
    else:
        m.pivot("lever", (0, py, pz), (1, 0, 0), -18, 0, node="lever")
        travel, _ = A.stack_tower(m, arm_x + 0.40, -0.30, -1, "stack", height=1.45, plates=14, part="stack_tower")
        A.floor_beam_x(m, rail_x, arm_x + 0.30, -0.30, feet=False)
        m.sweep([(arm_x + 0.03, py + 0.06, pz), (arm_x + 0.30, 0.40, -0.45), (arm_x + 0.40, 1.33, -0.30)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
        m.params["asymmetric"] = "Stack on the lifter's left."
    m.params.update(
        {
            "seatTopY": seat,
            "handleY": SEATED_SHRUG_HANDLE_Y,
            "handleArm": (Vector((0, SEATED_SHRUG_HANDLE_Y, handle_z)) - Vector((0, py, pz))).length,
            "hornArm": (Vector((0, arm_at(front.z), front.z)) - Vector((0, py, pz))).length,
        }
    )
    return m


def shrug_machine_seated():
    return _seated_shrug("shrug-machine-seated", "Seated Plate-Loaded Shrug", plate=True)


def shrug_machine_seated_pin():
    return _seated_shrug("shrug-machine-seated-pin", "Seated Pin-Loaded Shrug", plate=False)


# ---------------------------------------------------------------------------
# 4-way neck machine: a lever on an axle through the seated lifter's neck joint, a seat that turns in 90° steps
# ---------------------------------------------------------------------------

NECK_SEAT = 0.45
# The body's `neck` joint sits 0.645 m above the seat it sits on.
NECK_AXLE = Vector((0, NECK_SEAT + 0.645, 0.0))
NECK_HUB_X = 0.36
NECK_BIND_ELEV = 60
NECK_PAD_R = 0.20
NECK_CROSS_R = 0.29


def _neck(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing=(
            "Lifter sits upright on the turning seat with his neck joint on the lever's axle (world X at y 1.095). Seat yaw 0 "
            "faces the head pad (flexion, pad on the forehead); 180 faces away (extension, pad on the back of the head); 90 puts "
            "the pad on his right temple (right side bend), -90 on his left."
        ),
        notes=(
            "`lever` turns about world X through the neck joint; negative X rotation raises the pad. `pad` slides along the lever "
            "to fit the head. `seat` turns about Y and slides in height; its handles ride with it."
        ),
    )
    a = NECK_AXLE
    seat_pivot = Vector((0, NECK_SEAT, 0))
    m.node("seat", seat_pivot)
    m.pad((0, NECK_SEAT - 0.035, 0.0), (0.38, 0.07, 0.36), node="seat", part="seat_pad", radius=0.03)
    m.box((0, NECK_SEAT - 0.076, 0.0), (0.30, 0.012, 0.28), "mat_frame", node="seat", bevel=0.002)
    m.beam((0, NECK_SEAT - 0.30, 0), (0, NECK_SEAT - 0.082, 0), 0.052, 0.052, node="seat", up=(0, 0, 1))
    m.surface("seat", (0, NECK_SEAT, 0.0), (0, 1, 0), (0, 0, 1), node="seat")
    m.rail("seat", (0, NECK_SEAT, 0), (0, 1, 0), -0.06, 0.12, node="seat")
    for sx, tag in SIDES:
        y = NECK_SEAT - 0.02
        m.beam((sx * 0.14, y - 0.05, -0.08), (sx * 0.24, y - 0.05, -0.08), 0.03, 0.03, node="seat")
        m.beam((sx * 0.24, y - 0.05, -0.08), (sx * 0.24, y + 0.10, -0.08), 0.03, 0.03, node="seat", up=(0, 0, 1))
        _grip(m, f"handle_{tag}", (sx * 0.24, y + 0.10, -0.09), (sx * 0.24, y + 0.10, 0.09), (-sx, 0, 0), 0.016, "neutral", node="seat")
    m.beam((0, 0.07, 0), (0, NECK_SEAT - 0.20, 0), 0.075, 0.075, up=(0, 0, 1), part="seat_post")
    A.pop_pin(m, (0, NECK_SEAT - 0.235, 0.0375), (0, 0, 1))
    m.disc((0, NECK_SEAT - 0.19, 0), (0, 1, 0), 0.07, 0.02, "mat_accent")
    A.floor_beam_x(m, -0.32, 0.62, 0.0, w=0.08)
    A.floor_beam_z(m, 0, -0.42, 0.42, w=0.08)
    col_x = NECK_HUB_X + 0.10
    m.beam((col_x, 0.07, 0), (col_x, a.y + 0.10, 0), 0.08, 0.08, up=(0, 0, 1), part="column")
    m.beam((col_x, 0.07, -0.35), (col_x, 0.60, -0.02), 0.05, 0.05, up=(1, 0, 0))
    A.floor_beam_z(m, col_x, -0.42, 0.42, w=0.07)
    m.tube((col_x + 0.04, a.y, a.z), (NECK_HUB_X - 0.04, a.y, a.z), 0.02, "mat_chrome", None, 14)

    hub = Vector((NECK_HUB_X, a.y, a.z))
    m.node("lever", a)
    _hub(m, "lever", hub, (1, 0, 0), r=0.06)
    e = math.radians(NECK_BIND_ELEV)
    radial = Vector((0, math.sin(e), math.cos(e)))
    arm_x = NECK_HUB_X - 0.04
    elbow = Vector((arm_x, a.y, a.z)) + radial * NECK_CROSS_R
    m.beam(Vector((arm_x, a.y, a.z)), elbow, 0.04, 0.05, node="lever", up=(1, 0, 0), part="lever_arm")
    m.beam(elbow, Vector((0.0, elbow.y, elbow.z)), 0.045, 0.045, node="lever", part="lever_cross")
    # Head pad on a sleeve that slides along the lever, its face toward the axle.
    pad_face = a + radial * NECK_PAD_R
    m.node("pad", pad_face, parent="lever")
    pad_t = 0.05
    m.pad(pad_face + radial * (pad_t / 2), (0.18, pad_t, 0.12), node="pad", rot=frame_quat(frame_dir_y(radial), radial), radius=0.022, part="head_pad")
    m.box(pad_face + radial * (pad_t + 0.006), (0.12, 0.012, 0.09), "mat_frame", node="pad", rot=frame_quat(frame_dir_y(radial), radial), bevel=0.002)
    m.beam(pad_face + radial * (pad_t + 0.01), Vector((0, elbow.y, elbow.z)) + radial * 0.02, 0.03, 0.03, node="pad", up=(1, 0, 0))
    m.surface("head_pad", pad_face, -radial, frame_dir_y(radial), node="pad")
    m.rail("pad", pad_face, radial, -0.04, 0.04, node="pad")
    m.pivot("lever", a, (1, 0, 0), -48, 48, node="lever")
    if plate:
        back = -radial
        horn_arm = Vector((NECK_HUB_X + 0.04, a.y, a.z)) + back * 0.34
        m.beam(Vector((NECK_HUB_X + 0.04, a.y, a.z)), horn_arm, 0.04, 0.05, node="lever", up=(1, 0, 0))
        _horn(m, "lever", horn_arm + Vector((0.025, 0, 0)), (1, 0, 0), "L", length=0.20)
    else:
        travel, _ = A.stack_tower(m, col_x + 0.36, -0.10, -1, "stack", height=1.45, plates=14, part="stack_tower")
        A.floor_beam_x(m, col_x, col_x + 0.18, -0.10, feet=False)
        m.disc((NECK_HUB_X + 0.04, a.y, a.z), (1, 0, 0), 0.07, 0.02, "mat_frame", "lever", 28)
        m.sweep([(NECK_HUB_X + 0.04, a.y - 0.07, a.z), (col_x + 0.2, a.y - 0.05, -0.08), (col_x + 0.36, 1.37, -0.10)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
    m.params.update(
        {
            "seatTopY": NECK_SEAT,
            "axle": [a.x, a.y, a.z],
            "bindElevationDeg": NECK_BIND_ELEV,
            "padRadius": NECK_PAD_R,
            "asymmetric": "Lever column on the machine's +X side.",
        }
    )
    return m


def frame_dir_y(radial):
    """The pad's 'up': along the lever's arc toward the top of the head (rising elevation)."""
    r = Vector(radial)
    return Vector((0, r.z, -r.y))


def neck_machine_pin():
    return _neck("neck-machine-pin", "Pin-Loaded 4-Way Neck", plate=False)


def neck_machine_plate():
    return _neck("neck-machine-plate", "Plate-Loaded 4-Way Neck", plate=True)


# ---------------------------------------------------------------------------
# Head harness (prop): worn on the head, placed from the `neck` joint's frame
# ---------------------------------------------------------------------------


def prop_head_harness():
    m = Machine(
        "prop-head-harness",
        "Head Harness",
        kind="prop",
        facing="Authored in the body's `neck` joint frame (Y up, Z forward); place it at the joint with the joint's rotation.",
        notes="A crown cradle and a headband with D-rings at the temples; `ring_L/R` are where a chain or band clips on.",
    )
    cy, cz = 0.165, 0.02
    rx, rz = 0.104, 0.122
    band = []
    for k in range(25):
        t = 2 * math.pi * k / 24
        band.append((rx * math.sin(t), cy - 0.01 * math.cos(t), cz + rz * math.cos(t)))
    m.sweep(band, 0.008, "mat_pad", None, 8)
    over = []
    for k in range(13):
        t = math.pi * k / 12
        over.append((rx * math.cos(t), cy + 0.112 * math.sin(t), cz - 0.01 * math.sin(t)))
    m.sweep(over, 0.008, "mat_pad", None, 8)
    fore_aft = []
    for k in range(13):
        t = math.pi * k / 12
        fore_aft.append((0, cy + 0.11 * math.sin(t), cz + (rz - 0.004) * math.cos(t)))
    m.sweep(fore_aft, 0.008, "mat_pad", None, 8)
    for sx, tag in SIDES:
        ring = Vector((sx * (rx + 0.012), cy - 0.035, cz))
        m.box((sx * (rx + 0.004), cy - 0.012, cz), (0.010, 0.03, 0.02), "mat_pad", bevel=0.003)
        m.torus(ring, (0, 0, 1), 0.016, 0.0035, "mat_chrome", None, 20, 8)
        m.point(f"ring_{tag}", ring - Vector((0, 0.016, 0)))
    m.params.update({"bandRadiusX": rx, "bandRadiusZ": rz})
    return m


# ---------------------------------------------------------------------------
# Split-squat roller stand
# ---------------------------------------------------------------------------


def split_squat_stand():
    m = Machine(
        "split-squat-stand",
        "Split Squat Roller Stand",
        facing="Stands behind the lifter: he faces +Z away from it with the laces of his rear foot across the roller.",
        notes="`carriage` slides on the two uprights (+Y) to set the roller's height; `roller` turns about X as the foot rolls on it.",
    )
    ux = 0.255
    rest = 0.45
    for sx in (1, -1):
        A.floor_beam_z(m, sx * ux, -0.28, 0.28, w=0.06)
        m.beam((sx * ux, 0.07, 0), (sx * ux, 0.74, 0), 0.05, 0.05, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
        for k in range(8):
            y = 0.30 + 0.06 * k
            m.disc((sx * ux, y, 0.0255), (0, 0, 1), 0.007, 0.002, "mat_rubber", None, 10)
        m.box((sx * ux, 0.743, 0), (0.048, 0.006, 0.048), "mat_rubber", bevel=0.002)
    m.beam((-ux, 0.042, 0.0), (ux, 0.042, 0.0), 0.06, 0.05)
    m.node("carriage", (0, rest, 0))
    for sx in (1, -1):
        m.box((sx * ux, rest, 0), (0.07, 0.10, 0.07), "mat_frame", node="carriage", bevel=0.004)
        A.pop_pin(m, (sx * ux, rest, 0.035), (0, 0, 1), node="carriage")
    m.tube((-(ux - 0.03), rest, 0), (ux - 0.03, rest, 0), 0.012, "mat_chrome", "carriage", 14)
    m.node("roller", (0, rest, 0), parent="carriage")
    m.revolve((-0.20, rest, 0), (1, 0, 0), [(0, 0), (0.045, 0), (0.05, 0.01), (0.05, 0.39), (0.045, 0.40), (0, 0.40)], "mat_pad", "roller", 28)
    m.collider("roller", "capsule", (0.05, 0.30, 0), (0, rest, 0), mat="mat_pad", node="roller")
    m.surface("roller", (0, rest + 0.05, 0), (0, 1, 0), (0, 0, -1), node="carriage")
    m.rail("carriage", (0, rest, 0), (0, 1, 0), 0.30 - rest, 0.64 - rest, node="carriage")
    m.pivot("roller", (0, rest, 0), (1, 0, 0), -360, 360, node="roller")
    m.params.update({"rollerY": rest, "rollerRadius": 0.05, "rollerRange": [0.30, 0.64]})
    return m


# ---------------------------------------------------------------------------
# Wrist roller and its loading pin (g22)
# ---------------------------------------------------------------------------


def prop_wrist_roller():
    m = Machine(
        "prop-wrist-roller",
        "Wrist Roller",
        kind="prop",
        facing="Roller along X through the origin; the strap is fixed at its middle.",
        notes="Two Ø51 mm handles either side of a narrower spool. A strap tether runs from the spool's tangent (`spoolRadius`) to the pin's `eye`.",
    )
    r, spool = 0.0255, 0.018
    m.tube((-0.045, 0, 0), (0.045, 0, 0), spool, "mat_chrome", None, 20, part="spool")
    m.disc((0, 0, 0), (1, 0, 0), spool + 0.006, 0.03, "mat_cable", None, 20)
    for sx, tag in SIDES:
        a, b = Vector((sx * 0.047, 0, 0)), Vector((sx * 0.193, 0, 0))
        m.tube(a, b, r, "mat_grip", None, 24, chamfer=0.003, part=f"handle_{tag}")
        m.disc(b + Vector((sx * 0.0035, 0, 0)), (1, 0, 0), r + 0.002, 0.007, "mat_rubber", None, 24)
        m.handle(f"handle_{tag}", (a + b) / 2, (1, 0, 0), (0, -1, 0), r, 0.145, "bar")
    m.point("strap", (0, 0, 0))
    m.params.update({"spoolRadius": spool + 0.006, "strapLength": 1.49, "handleRadius": r})
    return m


def prop_wrist_roller_pin():
    m = Machine(
        "prop-wrist-roller-pin",
        "Wrist Roller Loading Pin",
        kind="prop",
        facing="Hangs from its eye at the origin; plates sit flat on the flange below (disc axis Y).",
        notes="`plateSeat` is the flange's top face: plates stack upward from it.",
    )
    m.torus((0, -0.012, 0), (0, 0, 1), 0.012, 0.004, "mat_chrome", None, 16, 8)
    m.tube((0, -0.024, 0), (0, -0.26, 0), 0.0125, "mat_chrome", None, 16, part="pin")
    m.disc((0, -0.255, 0), (0, 1, 0), 0.05, 0.01, "mat_frame", None, 24, chamfer=0.002, part="flange")
    m.point("eye", (0, 0, 0))
    m.point("plateSeat", (0, -0.25, 0))
    return m


MACHINES = [
    forearm_machine_multi,
    forearm_machine_seated_gripper,
    forearm_machine_standing_gripper,
    shrug_machine_lever,
    shrug_machine_seated,
    shrug_machine_seated_pin,
    neck_machine_pin,
    neck_machine_plate,
    split_squat_stand,
]
PROPS = [prop_hand_gripper, prop_head_harness, prop_wrist_roller, prop_wrist_roller_pin]
