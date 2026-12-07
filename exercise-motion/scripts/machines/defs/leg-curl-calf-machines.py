"""Leg curls, the sissy squat stand, calf and tibialis machines, the assisted Nordic bench and the tib bar.

Every number's source is in `docs/machines/leg-curl-calf-machines.md`. Pin-loaded and plate-loaded twins share one
builder: the lifter's geometry is identical and only the stack or the plate horns differ.
"""

import math

from mathutils import Vector

import assemblies as A
from lever_machines import _horn, _hub
from lib import Machine, frame_quat, quat_from_to

SIDES = ((1, "L"), (-1, "R"))
X = Vector((1, 0, 0))


def _roller(m, node, center, axis, length, r=0.05, part=None, axle_ext=0.02):
    """Foam roller on a chrome axle; its collider is a capsule along the axle."""
    a = Vector(axis).normalized()
    c = Vector(center)
    h = length / 2
    m.tube(c - a * (h + axle_ext), c + a * (h + axle_ext), 0.013, "mat_chrome", node, 14)
    prof = [(0, 0), (r - 0.008, 0), (r, 0.012), (r, length - 0.012), (r - 0.008, length), (0, length)]
    m.revolve(c - a * h, a, prof, "mat_pad", node, 28)
    if part:
        m.collider(part, "capsule", (r, max(0.0, length - 2 * r), 0), c, quat_from_to((1, 0, 0), a), mat="mat_pad", node=node)


def _deck(m, cx, cz, w, d, top, part=None, node=None):
    """A platform whose tread's top face is at `top`."""
    m.box((cx, top - 0.004 - 0.012, cz), (w, 0.024, d), "mat_frame", node=node, bevel=0.006, part=part)
    m.box((cx, top - 0.004, cz), (w - 0.04, 0.008, d - 0.04), "mat_tread", node=node, bevel=0.002)


def _block(m, z0, depth, width, top):
    """Calf block standing on the floor: the balls of the feet sit on its rear (z0) edge, the heels hang behind it."""
    m.box((0, (top - 0.004) / 2, z0 + depth / 2), (width, top - 0.004, depth), "mat_frame", bevel=0.012, segments=3, part="block")
    m.box((0, top - 0.004, z0 + depth / 2 + 0.01), (width - 0.04, 0.008, depth - 0.04), "mat_tread", bevel=0.002)
    # Rubber nosing on the rear edge, where the balls of the feet turn.
    m.tube((-width / 2 + 0.01, top - 0.012, z0 + 0.012), (width / 2 - 0.01, top - 0.012, z0 + 0.012), 0.012, "mat_rubber", None, 16)
    m.footplate("block", (0, top, z0), (0, 1, 0), (0, 0, 1), width - 0.04, 0.0, depth)


def _grip(m, name, a, b, palm, node=None, r=0.016, grip="neutral"):
    a, b = Vector(a), Vector(b)
    m.tube(a, b, r, "mat_grip", node, 18, chamfer=0.003)
    m.handle(name, (a + b) / 2, b - a, palm, r, (b - a).length, grip, node=node)


def _cable(m, pts):
    m.sweep(pts, 0.004, "mat_cable", None, 8)


def _sleeve_slide(m, node, x, z, y0, y1, w=0.075):
    """Collar riding a square post between y0 and y1, with its pop-pin."""
    m.box((x, (y0 + y1) / 2, z), (w + 0.02, y1 - y0, w + 0.02), "mat_frame", node=node, bevel=0.006)
    A.pop_pin(m, (x + w / 2 + 0.01, (y0 + y1) / 2, z), (1, 0, 0), node)


# ---------------------------------------------------------------------------
# Sissy squat stand
# ---------------------------------------------------------------------------

SISSY_DECK = 0.10
SISSY_PAD_TOP = 0.40
SISSY_ROLLER_Y = 0.115


def sissy_squat():
    m = Machine(
        "sissy-squat",
        "Sissy Squat Machine",
        facing="Lifter stands on the deck facing +Z, back to the post, ankle joints on the z = 0 line at hip width; the calf pad sits behind the upper calves and the foot rollers over the insteps.",
        notes="Static during a rep. `calf_pad` slides on its post (its top 0.31 to 0.41 m above the deck, 0.41 to 0.51 m above the floor) and `foot_roller` on its stem (centre 0.115 to 0.20 m above the deck).",
    )
    deck = SISSY_DECK
    A.floor_beam_z(m, 0, -0.62, 0.55, w=0.09)
    for z in (-0.62, 0.55):
        m.beam((-0.23, 0.042, z), (0.23, 0.042, z), 0.07, 0.06)
        for x in (0.23, -0.23):
            A.floor_foot(m, x, z, 0.07, 0.08)
    _deck(m, 0, 0.0, 0.46, 0.62, deck, part="deck")
    m.footplate("deck", (0, deck, 0), (0, 1, 0), (0, 0, 1), 0.42, -0.29, 0.29)

    post_z = -0.22
    pad_top = deck + SISSY_PAD_TOP
    # The post stops at the pad's highest setting: at the bottom of the rep the thighs pass over it.
    A.post(m, 0, post_z, deck, pad_top + 0.01, part="post")
    # With the shins vertical over the ankles, the fullest point of the drawn upper calf stands 11 cm behind the knee
    # joint, 8.7 cm behind the ankle line.
    face_z = -0.08
    pc = Vector((0, pad_top - 0.14, face_z - 0.025))
    m.node("calf_pad", (0, pad_top, post_z))
    m.pad(pc, (0.46, 0.28, 0.05), node="calf_pad", part="calf_pad")
    m.box((0, pc.y, face_z - 0.056), (0.40, 0.24, 0.012), "mat_frame", node="calf_pad", bevel=0.002)
    m.beam((0, pc.y, face_z - 0.06), (0, pc.y, post_z + 0.045), 0.05, 0.05, node="calf_pad")
    _sleeve_slide(m, "calf_pad", 0, post_z, pc.y - 0.08, pc.y + 0.08)
    m.surface("calf_pad", (0, pad_top - 0.10, face_z), (0, 0, 1), (0, 1, 0), node="calf_pad")
    m.rail("calf_pad", (0, pad_top, post_z), (0, 1, 0), -0.09, 0.01, node="calf_pad")

    rz = 0.075
    ry = deck + SISSY_ROLLER_Y
    m.box((0, deck + 0.05, rz), (0.04, 0.10, 0.04), "mat_frame", bevel=0.004)
    m.node("foot_roller", (0, ry, rz))
    m.box((0, ry - 0.045, rz), (0.03, 0.09, 0.03), "mat_chrome", node="foot_roller", bevel=0.003)
    m.tube((-0.215, ry, rz), (0.215, ry, rz), 0.013, "mat_chrome", "foot_roller", 14)
    for sx, tag in SIDES:
        c = (sx * 0.115, ry, rz)
        _roller(m, "foot_roller", c, (1, 0, 0), 0.18, r=0.05, part=f"foot_roller_{tag}", axle_ext=0.0)
        m.surface(f"foot_roller_{tag}", (sx * 0.115, ry - 0.05, rz), (0, -1, 0), (0, 0, 1), node="foot_roller")
    m.rail("foot_roller", (0, ry, rz), (0, 1, 0), 0.0, 0.085, node="foot_roller")
    m.point("ankle_L", (0.088, deck + 0.0735, 0.0))
    m.point("ankle_R", (-0.088, deck + 0.0735, 0.0))
    m.params.update({"deckY": deck, "calfPadTop": SISSY_PAD_TOP, "footRollerY": SISSY_ROLLER_Y, "ankleZ": 0.0})
    return m


# ---------------------------------------------------------------------------
# Lying leg curl: pin-loaded (one lever, stack beside the legs) and plate-loaded iso-lateral (two levers)
# ---------------------------------------------------------------------------

LYING_KNEE = Vector((0, 0.72, -0.43))
LYING_THIGH_DEG = 11.6


def _lying_bench(m):
    crest = Vector((0, 0.70, 0.0))
    t = 0.07
    ta = math.atan2(0.035, 0.37)
    ut = Vector((0, -math.sin(ta), -math.cos(ta)))
    nt = Vector((0, math.cos(ta), -math.sin(ta)))
    ca = math.radians(24)
    uc = Vector((0, -math.sin(ca), math.cos(ca)))
    nc = Vector((0, math.cos(ca), math.sin(ca)))
    tl, cl = 0.39, 0.60
    t0 = crest - ut * 0.02
    c0 = crest - uc * 0.02
    m.pad(t0 + ut * (tl / 2) - nt * (t / 2), (0.32, t, tl), rot=frame_quat(ut, nt), part="thigh_pad")
    m.pad(c0 + uc * (cl / 2) - nc * (t / 2), (0.32, t, cl), rot=frame_quat(uc, nc), part="chest_pad")
    m.box(t0 + ut * (tl / 2) - nt * (t + 0.006), (0.26, 0.012, tl - 0.05), "mat_frame", rot=frame_quat(ut, nt), bevel=0.002)
    m.box(c0 + uc * (cl / 2) - nc * (t + 0.006), (0.26, 0.012, cl - 0.05), "mat_frame", rot=frame_quat(uc, nc), bevel=0.002)
    m.surface("thigh_pad", crest + ut * 0.22, nt, -ut)
    m.surface("chest_pad", crest + uc * 0.32, nc, uc)
    m.surface("hip_crest", crest + Vector((0, 0, -0.01)), Vector((0, 1, 0)), Vector((0, 0, 1)))

    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.22, -0.62, 0.78, w=0.075)
    for z in (-0.62, 0.78):
        m.beam((-0.22, 0.042, z), (0.22, 0.042, z), 0.07, 0.06)
    under_t = t0 + ut * 0.25 - nt * (t + 0.02)
    under_c = c0 + uc * 0.40 - nc * (t + 0.02)
    m.beam((0, 0.072, under_t.z), (0, under_t.y, under_t.z), 0.08, 0.08, up=(0, 0, 1), part="rear_column")
    m.beam((0, 0.072, under_c.z), (0, under_c.y, under_c.z), 0.08, 0.08, up=(0, 0, 1), part="front_column")
    m.beam((0, 0.042, under_t.z), (0, 0.042, under_c.z), 0.08, 0.06)
    m.beam(under_t + Vector((0, 0.01, 0)), crest - Vector((0, t + 0.03, 0)), 0.06, 0.05, up=(1, 0, 0))
    m.beam(under_c + Vector((0, 0.01, 0)), crest - Vector((0, t + 0.03, 0)), 0.06, 0.05, up=(1, 0, 0))
    for sx in (1, -1):
        m.beam((sx * 0.22, 0.042, under_t.z), (0, 0.042, under_t.z), 0.07, 0.05)
        m.beam((sx * 0.22, 0.042, under_c.z), (0, 0.042, under_c.z), 0.07, 0.05)

    gz, gy = 0.64, 0.28
    m.beam((0, gy - 0.08, under_c.z), (0, gy - 0.08, gz), 0.05, 0.05)
    m.beam((-0.25, gy - 0.08, gz), (0.25, gy - 0.08, gz), 0.045, 0.045)
    for sx, tag in SIDES:
        _grip(m, f"handle_{tag}", (sx * 0.22, gy - 0.06, gz), (sx * 0.22, gy + 0.07, gz), (-sx, 0, 0))
    return crest


def _lying_lever(m, node, hub_x, roller_x, roller_len, roller_node, horn_tag=None):
    k = LYING_KNEE
    ta = math.radians(LYING_THIGH_DEG)
    d0 = Vector((0, -math.sin(ta), -math.cos(ta)))
    n0 = Vector((0, math.cos(ta), -math.sin(ta)))
    r0 = k + d0 * 0.38 + n0 * 0.095
    sx = 1 if hub_x > 0 else -1
    arm_x = hub_x - sx * 0.03
    m.node(node, k)
    _hub(m, node, (hub_x, k.y, k.z), (1, 0, 0))
    reach = 0.60 if horn_tag else 0.46
    m.beam(Vector((arm_x, k.y, k.z)), Vector((arm_x, k.y, k.z)) + d0 * reach + n0 * 0.06, 0.05, 0.035, node=node, up=(1, 0, 0))
    m.node(roller_node, r0, parent=node)
    m.tube(Vector((arm_x, r0.y, r0.z)), Vector((roller_x - sx * (roller_len / 2 + 0.005), r0.y, r0.z)), 0.016, "mat_chrome", roller_node, 14)
    rc = Vector((roller_x, r0.y, r0.z))
    _roller(m, roller_node, rc, (1, 0, 0), roller_len, r=0.055, part=f"{roller_node}_pad", axle_ext=0.0)
    m.surface(roller_node, rc - n0 * 0.055, -n0, d0, node=roller_node)
    m.rail(roller_node, r0, d0, -0.06, 0.06, node=roller_node)
    m.pivot(node, k, (1, 0, 0), -5, 135, node=node)
    if horn_tag:
        _horn(m, node, Vector((hub_x + sx * 0.02, k.y, k.z)) + d0 * 0.56 + n0 * 0.06, (sx, 0, 0), horn_tag, length=0.24)
    # Rubber stop the arm rests on with the knees straight, on its own post below the arm.
    stop = Vector((arm_x, k.y, k.z)) + d0 * 0.16
    m.box((arm_x, stop.y - 0.035, stop.z), (0.05, 0.02, 0.05), "mat_rubber", bevel=0.004)
    m.beam((arm_x, 0.07, stop.z), (arm_x, stop.y - 0.045, stop.z), 0.04, 0.04, up=(0, 0, 1))
    m.beam((arm_x, 0.042, stop.z), (sx * 0.22, 0.042, stop.z), 0.05, 0.04)
    # Axle bearing on a side post outside the hub.
    post_x = hub_x + sx * 0.06
    m.beam((post_x, 0.07, k.z), (post_x, k.y - 0.06, k.z), 0.06, 0.06, up=(0, 0, 1))
    m.beam((post_x, 0.042, k.z), (sx * 0.22, 0.042, k.z), 0.06, 0.05)
    m.tube((hub_x - sx * 0.05, k.y, k.z), (post_x + sx * 0.035, k.y, k.z), 0.02, "mat_chrome", None, 16)
    m.box((post_x, k.y, k.z), (0.08, 0.12, 0.08), "mat_frame", bevel=0.008)
    return r0


def _lying_leg_curl(plate):
    mid = "lying-leg-curl-plate" if plate else "lying-leg-curl"
    m = Machine(
        mid,
        "Lying Leg Curl (plate-loaded, iso-lateral)" if plate else "Lying Leg Curl (pin-loaded)",
        facing="Lifter lies prone, head toward +Z, hips on the pad's crest at z = 0, knees just past the thigh pad's end on the lever axle; the roller rests on the Achilles.",
        notes=(
            "`lever_L` / `lever_R` turn independently about world X through the knees; positive rotation curls the rollers up toward the buttocks. Each carries its own roller and plate horn."
            if plate
            else "`lever_arm` turns about world X through the knees; positive rotation curls the roller up toward the buttocks and lifts the stack."
        ),
    )
    _lying_bench(m)
    k = LYING_KNEE
    if plate:
        for sx, tag in SIDES:
            _lying_lever(m, f"lever_{tag}", sx * 0.30, sx * 0.11, 0.17, f"roller_{tag}", horn_tag=tag)
    else:
        _lying_lever(m, "lever_arm", -0.30, 0.0, 0.40, "roller")
        travel, _ = A.stack_tower(m, -0.66, -0.72, 1, "stack", height=1.40, plates=12, part="stack_tower")
        m.beam((-0.46, 0.042, -0.72), (-0.22, 0.042, -0.72), 0.07, 0.05)
        _cable(m, [(-0.30, k.y + 0.09, k.z), (-0.30, 1.36, -0.62), (-0.66, 1.36, -0.72)])
        m.params.update({"stackTravel": travel, "stackPerRad": 0.09, "asymmetric": "The stack stands beside the legs on the lifter's right; x = 0 is the lifter's midline."})
    m.params.update({"kneeAxis": list(k), "thighDeg": LYING_THIGH_DEG, "crestY": 0.70})
    return m


def lying_leg_curl():
    return _lying_leg_curl(False)


def lying_leg_curl_plate():
    return _lying_leg_curl(True)


# ---------------------------------------------------------------------------
# Standing leg curl (right leg works; stance foot on the deck at x = +0.176)
# ---------------------------------------------------------------------------

STAND_DECK = 0.08
STAND_KNEE = Vector((0, STAND_DECK + 0.5115, 0.0))


def _standing_leg_curl(plate):
    mid = "standing-leg-curl-plate" if plate else "standing-leg-curl"
    m = Machine(
        mid,
        "Standing Leg Curl (plate-loaded)" if plate else "Standing Leg Curl (pin-loaded)",
        facing="Lifter stands on the deck facing +Z with the working (right) knee on the lever axle at x = 0, z = 0 and the stance foot at x = +0.176; he leans onto the chest pad.",
        notes="`lever_arm` turns about world X through the working knee; positive rotation curls the heel back and up. `thigh_pad` slides vertically, `chest_pad` fore and aft, `roller` along the arm.",
    )
    deck = STAND_DECK
    k = STAND_KNEE
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.32, -0.36, 0.95, w=0.075)
    for z in (-0.36, 0.50, 0.95):
        m.beam((-0.32, 0.042, z), (0.32, 0.042, z), 0.07, 0.06)
    _deck(m, 0.0, -0.05, 0.64, 0.56, deck, part="deck")
    m.footplate("deck", (0, deck, -0.05), (0, 1, 0), (0, 0, 1), 0.60, -0.26, 0.26)

    col_z = 0.50
    A.post(m, 0, col_z, 0.07, 1.36, part="column")

    m.node("thigh_pad", (0, k.y + 0.13, col_z))
    tp_face = 0.068
    m.pad((0, k.y + 0.13, tp_face + 0.035), (0.16, 0.20, 0.07), node="thigh_pad", part="thigh_pad")
    m.beam((0, k.y + 0.13, tp_face + 0.07), (0, k.y + 0.13, col_z - 0.05), 0.05, 0.05, node="thigh_pad")
    _sleeve_slide(m, "thigh_pad", 0, col_z, k.y + 0.06, k.y + 0.20)
    m.surface("thigh_pad", (0, k.y + 0.13, tp_face), (0, 0, -1), (0, 1, 0), node="thigh_pad")
    m.rail("thigh_pad", (0, k.y + 0.13, col_z), (0, 1, 0), -0.06, 0.08, node="thigh_pad")

    ca = math.radians(26)
    along = Vector((0, math.cos(ca), math.sin(ca)))
    nrm = Vector((0, math.sin(ca), -math.cos(ca)))
    face = Vector((0, 1.24, 0.219))
    m.node("chest_pad", face)
    m.pad(face - nrm * 0.035, (0.36, 0.07, 0.30), node="chest_pad", rot=frame_quat(along, nrm), part="chest_pad")
    m.box(face - nrm * 0.076, (0.28, 0.012, 0.24), "mat_frame", node="chest_pad", rot=frame_quat(along, nrm), bevel=0.002)
    m.beam(face - nrm * 0.08, (0, face.y, col_z - 0.05), 0.05, 0.05, node="chest_pad")
    m.surface("chest_pad", face, nrm, along, node="chest_pad")
    m.rail("chest_pad", face, (0, 0, 1), -0.08, 0.08, node="chest_pad")
    gy, gz = 1.12, 0.36
    m.beam((0, gy, col_z - 0.04), (0, gy, gz), 0.05, 0.05)
    m.beam((-0.27, gy, gz), (0.27, gy, gz), 0.045, 0.045)
    for sx, tag in SIDES:
        _grip(m, f"handle_{tag}", (sx * 0.25, gy + 0.02, gz), (sx * 0.25, gy + 0.15, gz), (-sx, 0, 0))

    hub_x = -0.25
    arm_x = -0.22
    m.node("lever_arm", k)
    _hub(m, "lever_arm", (hub_x, k.y, k.z), (1, 0, 0))
    m.beam((arm_x, k.y, k.z), (arm_x, k.y - 0.46, k.z - 0.093), 0.05, 0.035, node="lever_arm", up=(1, 0, 0))
    r0 = k + Vector((0, -0.38, -0.093))
    m.node("roller", r0, parent="lever_arm")
    m.tube((arm_x, r0.y, r0.z), (0.085, r0.y, r0.z), 0.016, "mat_chrome", "roller", 14)
    _roller(m, "roller", (0, r0.y, r0.z), (1, 0, 0), 0.16, r=0.05, part="roller_pad", axle_ext=0.0)
    m.surface("roller", (0, r0.y, r0.z + 0.05), (0, 0, 1), (0, -1, 0), node="roller")
    m.rail("roller", r0, (0, -1, 0), -0.06, 0.06, node="roller")
    m.pivot("lever_arm", k, (1, 0, 0), -5, 135, node="lever_arm")
    post_x = -0.31
    m.beam((post_x, k.y, col_z - 0.04), (post_x, k.y, k.z), 0.06, 0.06)
    m.beam((-0.04, k.y, col_z - 0.04), (post_x - 0.03, k.y, col_z - 0.04), 0.06, 0.06)
    m.tube((hub_x - 0.03, k.y, k.z), (post_x - 0.035, k.y, k.z), 0.02, "mat_chrome", None, 16)
    m.box((post_x, k.y, k.z), (0.07, 0.10, 0.08), "mat_frame", bevel=0.008)
    stop_y = k.y - 0.16
    m.box((arm_x, stop_y, k.z + 0.04), (0.05, 0.05, 0.02), "mat_rubber", bevel=0.004)
    m.beam((arm_x, stop_y, k.z + 0.05), (arm_x, stop_y, col_z - 0.04), 0.035, 0.035)
    if plate:
        v = Vector((0, -math.sqrt(0.5), -math.sqrt(0.5)))
        m.beam((arm_x, k.y, k.z), Vector((arm_x, k.y, k.z)) + v * 0.34, 0.05, 0.035, node="lever_arm", up=(1, 0, 0))
        _horn(m, "lever_arm", Vector((arm_x - 0.025, k.y, k.z)) + v * 0.32, (-1, 0, 0), "R", length=0.22)
    else:
        travel, _ = A.stack_tower(m, 0, 0.80, -1, "stack", height=1.45, plates=12, part="stack_tower")
        _cable(m, [(hub_x, k.y + 0.09, k.z), (hub_x, k.y + 0.09, 0.40), (hub_x, 1.40, 0.70), (0, 1.40, 0.80)])
        m.params.update({"stackTravel": travel, "stackPerRad": 0.09})
    m.params.update({"deckY": deck, "kneeAxis": list(k), "asymmetric": "The lever sits outside the working (right) leg; x = 0 is the working knee."})
    return m


def standing_leg_curl():
    return _standing_leg_curl(False)


def standing_leg_curl_plate():
    return _standing_leg_curl(True)


# ---------------------------------------------------------------------------
# Kneeling leg curl (right leg works, left knee on the knee pad)
# ---------------------------------------------------------------------------

KNEEL_PAD_TOP = 0.45
KNEEL_THIGH_DEG = 30.0


def _kneeling_leg_curl(plate):
    mid = "kneeling-leg-curl-plate" if plate else "kneeling-leg-curl"
    m = Machine(
        mid,
        "Kneeling Leg Curl (plate-loaded)" if plate else "Kneeling Leg Curl (pin-loaded)",
        facing="Lifter faces +Z, the left knee on the knee pad at x = +0.088, z = 0 with that shin back along it; the right (working) thigh 30° forward of vertical on the thigh pad, its knee on the lever axle; forearms on the pads in front.",
        notes="`lever_arm` turns about world X through the working knee; positive rotation curls the heel back toward the buttock. `roller` slides along the arm.",
    )
    pad_top = KNEEL_PAD_TOP
    hip = Vector((-0.088, pad_top + 0.055 + 0.436, 0.0))
    a = math.radians(KNEEL_THIGH_DEG)
    t = Vector((0, -math.cos(a), math.sin(a)))
    f = Vector((0, math.sin(a), math.cos(a)))
    k = hip + t * 0.436

    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.34, -0.55, 0.95, w=0.075)
    # The middle crossbar sits behind the knee axle: under it, the working foot sweeps low as the shin passes vertical.
    for z in (-0.55, -0.05, 0.95):
        m.beam((-0.34, 0.042, z), (0.34, 0.042, z), 0.07, 0.06)
    # The knee pad's inner edge stays clear of the roller and its axle as they sweep past it through the curl.
    kp = Vector((0.11, pad_top - 0.035, -0.17))
    m.pad(kp, (0.22, 0.07, 0.52), part="knee_pad")
    m.box((0.11, pad_top - 0.076, -0.17), (0.16, 0.012, 0.46), "mat_frame", bevel=0.002)
    m.beam((0.10, 0.07, -0.17), (0.10, pad_top - 0.082, -0.17), 0.07, 0.07, up=(0, 0, 1), part="knee_post")
    m.beam((0.10, 0.042, -0.17), (0.34, 0.042, -0.17), 0.07, 0.05)
    m.surface("knee_pad", (0.088, pad_top, 0.0), (0, 1, 0), (0, 0, -1))

    face = hip + t * 0.28 + f * 0.068
    m.pad(face + f * 0.035, (0.15, 0.07, 0.24), rot=frame_quat(t, -f), part="thigh_pad")
    m.surface("thigh_pad", face, -f, -t)
    back = face + f * 0.075
    m.beam(back + Vector((-0.06, 0, 0)), (-0.33, back.y, back.z), 0.045, 0.045)

    fy, fz0, fz1 = 0.90, 0.38, 0.68
    col_z = 0.82
    A.post(m, 0, col_z, 0.07, fy - 0.08, part="column")
    m.beam((-0.25, fy - 0.08, (fz0 + fz1) / 2), (0.25, fy - 0.08, (fz0 + fz1) / 2), 0.05, 0.05)
    m.beam((0, fy - 0.08, (fz0 + fz1) / 2), (0, fy - 0.08, col_z - 0.04), 0.05, 0.05)
    for sx, tag in SIDES:
        x = sx * 0.19
        m.pad((x, fy - 0.03, (fz0 + fz1) / 2), (0.11, 0.06, fz1 - fz0), part=f"forearm_pad_{tag}")
        m.beam((x, fy - 0.075, (fz0 + fz1) / 2), (sx * 0.25, fy - 0.075, (fz0 + fz1) / 2), 0.04, 0.03)
        m.surface(f"forearm_pad_{tag}", (x, fy, (fz0 + fz1) / 2), (0, 1, 0), (0, 0, 1))
        m.beam((x, fy - 0.05, fz1 + 0.02), (x, fy + 0.02, fz1 + 0.02), 0.03, 0.03)
        _grip(m, f"handle_{tag}", (x, fy + 0.02, fz1 + 0.02), (x, fy + 0.15, fz1 + 0.02), (-sx, 0, 0))

    hub_x, arm_x, post_x = -0.25, -0.22, -0.32
    m.node("lever_arm", k)
    _hub(m, "lever_arm", (hub_x, k.y, k.z), (1, 0, 0))
    m.beam(Vector((arm_x, k.y, k.z)), Vector((arm_x, k.y, k.z)) + t * 0.46 - f * 0.093, 0.05, 0.035, node="lever_arm", up=(1, 0, 0))
    r0 = k + t * 0.38 - f * 0.093
    m.node("roller", r0, parent="lever_arm")
    m.tube((arm_x, r0.y, r0.z), (-0.012, r0.y, r0.z), 0.016, "mat_chrome", "roller", 14)
    rc = Vector((-0.088, r0.y, r0.z))
    _roller(m, "roller", rc, (1, 0, 0), 0.16, r=0.05, part="roller_pad", axle_ext=0.0)
    m.surface("roller", rc + f * 0.05, f, t, node="roller")
    m.rail("roller", r0, t, -0.06, 0.06, node="roller")
    m.pivot("lever_arm", k, (1, 0, 0), -5, 130, node="lever_arm")
    A.post(m, post_x, k.z, 0.07, back.y + 0.03, part="lever_post")
    m.beam((post_x, 0.042, k.z), (-0.34, 0.042, k.z), 0.06, 0.05)
    m.tube((hub_x - 0.03, k.y, k.z), (post_x - 0.035, k.y, k.z), 0.02, "mat_chrome", None, 16)
    m.box((post_x, k.y, k.z), (0.08, 0.10, 0.09), "mat_frame", bevel=0.008)
    stop = Vector((arm_x, k.y, k.z)) + t * 0.16 + f * 0.04
    m.box(stop, (0.05, 0.02, 0.05), "mat_rubber", rot=frame_quat(t, f), bevel=0.004)
    m.beam(stop + f * 0.015, (post_x, stop.y + 0.01, stop.z), 0.03, 0.03)
    if plate:
        v = Vector((0, -0.5, -math.sqrt(0.75)))
        m.beam((arm_x, k.y, k.z), Vector((arm_x, k.y, k.z)) + v * 0.32, 0.05, 0.035, node="lever_arm", up=(1, 0, 0))
        # The horn starts outside the lever post, so its plates swing clear of the post and the stop.
        horn_x = post_x - 0.05
        m.tube(Vector((arm_x - 0.025, k.y, k.z)) + v * 0.30, Vector((horn_x, k.y, k.z)) + v * 0.30, 0.025, "mat_chrome", "lever_arm", 16)
        _horn(m, "lever_arm", Vector((horn_x, k.y, k.z)) + v * 0.30, (-1, 0, 0), "R", length=0.22)
    else:
        travel, _ = A.stack_tower(m, -0.62, 0.62, -1, "stack", height=1.40, plates=12, part="stack_tower")
        m.beam((-0.42, 0.042, 0.62), (-0.34, 0.042, 0.62), 0.07, 0.05)
        # The cable leans out from the hub so it clears the right arm resting on its forearm pad.
        _cable(m, [(hub_x, k.y + 0.09, k.z), (-0.44, 1.36, 0.40), (-0.62, 1.36, 0.62)])
        m.params.update({"stackTravel": travel, "stackPerRad": 0.09})
    m.params.update({
        "kneeAxis": list(k),
        "hip": list(hip),
        "thighDeg": KNEEL_THIGH_DEG,
        "kneePadTop": pad_top,
        "asymmetric": "Built for the right leg to work: the lever sits outside it and the knee pad under the left knee; x = 0 is the lifter's midline.",
    })
    return m


def kneeling_leg_curl():
    return _kneeling_leg_curl(False)


def kneeling_leg_curl_plate():
    return _kneeling_leg_curl(True)


# ---------------------------------------------------------------------------
# Standing calf raise: pin-loaded (axle in front, stack ahead) and plate-loaded (axle behind, horns ahead)
# ---------------------------------------------------------------------------

CALF_BLOCK_TOP = 0.12
CALF_YOKE_Y = 1.57
CALF_YOKE_Z = 0.03


# The skin over the traps inside x 0.11 rides the neck joint and gives like a skull, so the pads start outside it and
# sit on the trap and deltoid skin, which tops out about 2 cm above `shoulderTop`.
YOKE_PAD_X = 0.16


def _yoke_pads(m, node, under_y, z):
    for sx, tag in SIDES:
        c = Vector((sx * YOKE_PAD_X, under_y + 0.035, z))
        m.pad(c, (0.09, 0.07, 0.26), node=node, part=f"yoke_pad_{tag}")
        m.box((sx * YOKE_PAD_X, under_y + 0.076, z), (0.07, 0.012, 0.22), "mat_frame", node=node, bevel=0.002)
        m.surface(f"yoke_{tag}", (sx * YOKE_PAD_X, under_y, z), (0, -1, 0), (0, 0, 1), node=node)


# Grips point forward from the yoke's ends at the height of the shoulder joints: a hand there holds them with the
# forearm angled up and the thumb forward. Vertical grips beside the pads put the hands above the shoulders, where a
# neutral grip runs the wrist and forearm to their stops.
# The drop to each grip stands ahead of the hand, clear of the deltoid.
def _yoke_grip(m, node, sx, tag, from_x, from_y, yu, yz):
    gy, gx, front = yu - 0.08, sx * 0.27, yz + 0.18
    m.tube((sx * from_x, from_y, yz), (gx, from_y, yz), 0.018, "mat_frame", node, 12)
    m.tube((gx, from_y, yz), (gx, from_y, front), 0.018, "mat_frame", node, 12)
    m.tube((gx, from_y, front), (gx, gy - 0.018, front), 0.018, "mat_frame", node, 12)
    _grip(m, f"handle_{tag}", (gx, gy, yz + 0.03), (gx, gy, front - 0.01), (-sx, 0, 0), node=node)


def _standing_calf(plate):
    mid = "standing-calf-plate" if plate else "standing-calf"
    m = Machine(
        mid,
        "Standing Calf Raise (plate-loaded)" if plate else "Standing Calf Raise (pin-loaded)",
        facing="Lifter stands facing +Z with the balls of both feet on the block's rear edge (z = 0, top 0.12 m), heels hanging toward -Z, shoulders under the yoke pads, hands on the yoke's grips.",
        notes=(
            "`lever` turns about world X at an axle behind the lifter; negative rotation raises the yoke and the plates on the horns ahead of his face. The yoke's height is set by where the lever rests."
            if plate
            else "`lever` turns about world X at an axle on the front column; positive rotation raises the yoke and the stack. `yoke` slides vertically in the lever's sleeve (the height setting)."
        ),
    )
    top = CALF_BLOCK_TOP
    _block(m, 0.0, 0.25, 0.60, top)
    yu, yz = CALF_YOKE_Y, CALF_YOKE_Z
    if not plate:
        for sx in (1, -1):
            A.floor_beam_z(m, sx * 0.25, -0.30, 1.05, w=0.075)
        for z in (-0.30, 1.05):
            m.beam((-0.25, 0.042, z), (0.25, 0.042, z), 0.07, 0.06)
        tower_z = 0.90
        travel, _ = A.stack_tower(m, 0, tower_z, -1, "stack", height=2.10, plates=16, part="stack_tower")
        axle = Vector((0, yu + 0.12, 0.60))
        m.node("lever", axle)
        _hub(m, "lever", axle, (1, 0, 0))
        for sx in (1, -1):
            m.beam((sx * 0.06, axle.y, tower_z - 0.15), (sx * 0.06, axle.y, axle.z), 0.025, 0.10)
        sz = yz + 0.23
        m.beam(axle, (0, axle.y, sz), 0.06, 0.06, node="lever")
        m.tube((0, yu - 0.15, sz), (0, yu + 0.42, sz), 0.034, "mat_frame", "lever", 16)
        m.node("yoke", (0, yu, yz), parent="lever")
        m.tube((0, yu + 0.10, sz), (0, yu + 0.55, sz), 0.024, "mat_chrome", "yoke", 14)
        A.pop_pin(m, (0, yu + 0.30, sz + 0.034), (0, 0, 1), "lever")
        _yoke_pads(m, "yoke", yu, yz)
        bar_y = yu + 0.10
        for sx, tag in SIDES:
            m.tube((sx * YOKE_PAD_X, bar_y, yz - 0.11), (sx * YOKE_PAD_X, bar_y, sz), 0.02, "mat_frame", "yoke", 14)
            _yoke_grip(m, "yoke", sx, tag, YOKE_PAD_X, bar_y, yu, yz)
        m.tube((-YOKE_PAD_X, bar_y, sz), (YOKE_PAD_X, bar_y, sz), 0.02, "mat_frame", "yoke", 14)
        m.pivot("lever", axle, (1, 0, 0), -5, 25, node="lever")
        m.rail("yoke", (0, yu, yz), (0, 1, 0), -0.20, 0.20, node="yoke")
        _cable(m, [(0, axle.y + 0.06, axle.z), (0, 2.05, axle.z + 0.08), (0, 2.05, tower_z)])
        m.params.update({"stackTravel": travel, "stackPerRad": (axle.z - yz)})
    else:
        for sx in (1, -1):
            A.floor_beam_z(m, sx * 0.40, -0.75, 0.62, w=0.075)
        for z in (-0.75, -0.20, 0.62):
            m.beam((-0.40, 0.042, z), (0.40, 0.042, z), 0.07, 0.06)
        axle = Vector((0, 1.50, -0.58))
        m.node("lever", axle)
        rise = math.atan2(yu + 0.10 - axle.y, yz - axle.z)
        dirv = Vector((0, math.sin(rise), math.cos(rise)))
        for sx, tag in SIDES:
            A.post(m, sx * 0.42, axle.z, 0.07, axle.y + 0.08, part=f"rear_post_{tag}")
            _hub(m, "lever", (sx * 0.36, axle.y, axle.z), (1, 0, 0))
            m.tube((sx * 0.31, axle.y, axle.z), (sx * 0.42, axle.y, axle.z), 0.02, "mat_chrome", None, 14)
            m.beam(Vector((sx * 0.30, axle.y, axle.z)), Vector((sx * 0.30, axle.y, axle.z)) + dirv * 1.02, 0.045, 0.06, node="lever", up=(1, 0, 0))
            arm_at = lambda z: axle.y + (z - axle.z) * math.tan(rise)  # noqa: E731
            m.beam((sx * YOKE_PAD_X, yu + 0.085, yz), (sx * 0.30, arm_at(yz), yz), 0.04, 0.03, node="lever")
            _yoke_grip(m, "lever", sx, tag, 0.30, arm_at(yz), yu, yz)
            horn_z = 0.40
            _horn(m, "lever", (sx * 0.32, arm_at(horn_z), horn_z), (sx, 0, 0), tag, length=0.25)
        m.tube((-0.30, arm_at(yz - 0.16), yz - 0.16), (0.30, arm_at(yz - 0.16), yz - 0.16), 0.025, "mat_frame", "lever", 16)
        _yoke_pads(m, "lever", yu, yz)
        m.tube((-0.36, axle.y, axle.z), (0.36, axle.y, axle.z), 0.022, "mat_chrome", None, 16)
        # The arms rest on rubber bumpers on an A-frame ahead of the lifter: bind is the bottom of the stretch.
        stop_z = 0.30
        stop_y = arm_at(stop_z) - 0.045
        A.post(m, 0, 0.50, 0.07, stop_y - 0.07, part="stop_post")
        m.beam((0, stop_y - 0.07, 0.50), (0, stop_y - 0.07, stop_z), 0.05, 0.05)
        m.beam((-0.34, stop_y - 0.04, stop_z), (0.34, stop_y - 0.04, stop_z), 0.05, 0.05)
        for sx in (1, -1):
            m.box((sx * 0.30, stop_y, stop_z), (0.06, 0.03, 0.06), "mat_rubber", bevel=0.004)
        m.pivot("lever", axle, (1, 0, 0), -25, 22, node="lever")
        m.params["leverRadius"] = (Vector((0, yu, yz)) - axle).length
    m.surface("block", (0, top, 0.12), (0, 1, 0), (0, 0, 1))
    m.params.update({"blockTopY": top, "yokeUnderY": yu, "yokeZ": yz})
    return m


def standing_calf():
    return _standing_calf(False)


def standing_calf_plate():
    return _standing_calf(True)


# ---------------------------------------------------------------------------
# Donkey calf raise
# ---------------------------------------------------------------------------

DONKEY_PAD_Y = 1.13
DONKEY_PAD_Z = 0.10


def _forearm_station(m, col_z, column=True):
    fy = 0.80
    z0, z1 = 0.62, 0.84
    m.pad((0, fy - 0.03, (z0 + z1) / 2), (0.50, 0.06, z1 - z0), part="forearm_pad")
    m.box((0, fy - 0.066, (z0 + z1) / 2), (0.44, 0.012, z1 - z0 - 0.04), "mat_frame", bevel=0.002)
    m.surface("forearm_pad", (0, fy, 0.70), (0, 1, 0), (0, 0, 1))
    if column:
        A.post(m, 0, col_z, 0.07, fy - 0.07, part="front_column")
    m.beam((0, fy - 0.10, z1 - 0.06), (0, fy - 0.10, col_z), 0.06, 0.06)
    m.beam((-0.20, fy - 0.10, (z0 + z1) / 2), (0.20, fy - 0.10, (z0 + z1) / 2), 0.05, 0.05)
    m.beam((0, fy - 0.10, z0 + 0.04), (0, fy - 0.10, z1), 0.05, 0.05)
    for sx, tag in SIDES:
        _grip(m, f"handle_{tag}", (sx * 0.20, fy - 0.01, z1 + 0.025), (sx * 0.20, fy + 0.14, z1 + 0.025), (-sx, 0, 0))
        m.beam((sx * 0.20, fy - 0.07, z1 - 0.01), (sx * 0.20, fy - 0.07, z1 + 0.035), 0.03, 0.03)


def _hip_pad(m, node, under_y, z):
    c = Vector((0, under_y + 0.035, z))
    m.pad(c, (0.40, 0.07, 0.20), node=node, part="hip_pad")
    m.box((0, under_y + 0.076, z), (0.34, 0.012, 0.16), "mat_frame", node=node, bevel=0.002)
    m.surface("hip_pad", (0, under_y, z), (0, -1, 0), (0, 0, 1), node=node)


def _donkey_calf(plate):
    mid = "donkey-calf-plate" if plate else "donkey-calf"
    m = Machine(
        mid,
        "Donkey Calf Raise (plate-loaded)" if plate else "Donkey Calf Raise (pin-loaded)",
        facing="Lifter faces +Z bent forward at the hips, the balls of both feet on the block's rear edge (z = 0, top 0.12 m), forearms on the pad ahead, the hip pad on his sacrum.",
        notes=(
            "`lever` turns about world X at an axle ahead of and above the forearm pad, on the lifter's right; positive rotation raises the hip pad and the plates behind him."
            if plate
            else "`lever` turns about world X at an axle on the stack tower behind the lifter; negative rotation raises the hip pad and the stack. `hip_pad` slides vertically on the lever (the height setting)."
        ),
    )
    top = CALF_BLOCK_TOP
    _block(m, 0.0, 0.25, 0.60, top)
    py, pz = DONKEY_PAD_Y, DONKEY_PAD_Z
    if not plate:
        for sx in (1, -1):
            A.floor_beam_z(m, sx * 0.28, -1.20, 1.02, w=0.075)
        for z in (-1.20, -0.30, 1.02):
            m.beam((-0.28, 0.042, z), (0.28, 0.042, z), 0.07, 0.06)
        _forearm_station(m, 0.98)
        tower_z = -1.05
        travel, _ = A.stack_tower(m, 0, tower_z, 1, "stack", height=1.70, plates=14, part="stack_tower")
        axle = Vector((0, 1.45, -0.78))
        m.node("lever", axle)
        _hub(m, "lever", axle, (1, 0, 0))
        for sx in (1, -1):
            m.beam((sx * 0.06, axle.y, tower_z + 0.15), (sx * 0.06, axle.y, axle.z), 0.025, 0.10)
        m.beam(axle, (0, py + 0.30, pz), 0.06, 0.07, node="lever", up=(1, 0, 0))
        m.tube((0, py + 0.09, pz), (0, py + 0.42, pz), 0.032, "mat_frame", "lever", 16)
        A.pop_pin(m, (0, py + 0.33, pz + 0.032), (0, 0, 1), "lever")
        m.node("hip_pad", (0, py, pz), parent="lever")
        _hip_pad(m, "hip_pad", py, pz)
        m.tube((0, py + 0.08, pz), (0, py + 0.48, pz), 0.022, "mat_chrome", "hip_pad", 14)
        m.pivot("lever", axle, (1, 0, 0), -20, 12, node="lever")
        m.rail("hip_pad", (0, py, pz), (0, 1, 0), -0.17, 0.17, node="hip_pad")
        _cable(m, [(0, axle.y + 0.06, axle.z), (0, 1.66, axle.z - 0.10), (0, 1.66, tower_z)])
        m.params.update({"stackTravel": travel, "stackPerRad": pz - axle.z})
    else:
        for sx in (1, -1):
            A.floor_beam_z(m, sx * 0.34, -0.70, 1.15, w=0.075)
        for z in (-0.70, 0.30, 1.15):
            m.beam((-0.34, 0.042, z), (0.34, 0.042, z), 0.07, 0.06)
        _forearm_station(m, 0.98)
        axle = Vector((-0.34, 1.00, 1.08))
        rear = Vector((-0.34, 1.33, -0.45))
        m.node("lever", axle)
        A.post(m, -0.40, axle.z, 0.07, axle.y + 0.08, part="axle_post")
        m.tube((-0.30, axle.y, axle.z), (-0.44, axle.y, axle.z), 0.02, "mat_chrome", None, 14)
        _hub(m, "lever", axle + Vector((0.02, 0, 0)), (1, 0, 0))
        m.beam(axle, rear, 0.05, 0.07, node="lever", up=(1, 0, 0))
        on_arm = lambda z: axle.y + (z - axle.z) * (rear.y - axle.y) / (rear.z - axle.z)  # noqa: E731
        bar_y = on_arm(pz)
        m.beam((-0.34, bar_y, pz), (0.20, bar_y, pz), 0.045, 0.045, node="lever")
        _hip_pad(m, "lever", py, pz)
        m.beam((0, bar_y - 0.02, pz), (0, py + 0.07, pz), 0.04, 0.04, node="lever", up=(0, 0, 1))
        _horn(m, "lever", rear + Vector((-0.03, 0, 0)), (-1, 0, 0), "R", length=0.25)
        # Rubber rest under the arm just behind the axle, on a bracket off the axle post.
        rest_z = axle.z - 0.12
        rest_y = on_arm(rest_z) - 0.04
        m.box((-0.34, rest_y, rest_z), (0.06, 0.03, 0.06), "mat_rubber", bevel=0.004)
        m.beam((-0.34, rest_y - 0.025, rest_z), (-0.40, rest_y - 0.025, axle.z - 0.035), 0.03, 0.02)
        m.pivot("lever", axle, (1, 0, 0), -12, 20, node="lever")
        m.params["asymmetric"] = "The lever and its plate horn run along the lifter's right; x = 0 is the lifter's midline."
    m.params.update({"blockTopY": top, "hipPadUnderY": py, "hipPadZ": pz})
    return m


def donkey_calf():
    return _donkey_calf(False)


def donkey_calf_plate():
    return _donkey_calf(True)


# ---------------------------------------------------------------------------
# Seated calf raise
# ---------------------------------------------------------------------------

SEATED_CALF_SEAT = 0.56
# The drawn lifter's thigh skin stands 10 cm above the femur there, 0.72 at the stretch; the roller presses 1 cm in.
SEATED_CALF_PAD_Y = 0.71
SEATED_CALF_PAD_Z = -0.22


def _seated_calf(plate):
    mid = "seated-calf-plate" if plate else "seated-calf"
    m = Machine(
        mid,
        "Seated Calf Raise (plate-loaded)" if plate else "Seated Calf Raise (pin-loaded)",
        facing="Lifter sits facing +Z, the balls of both feet on the block's rear edge (z = 0, top 0.12 m) under his knees, the thigh pad across the lower thighs.",
        notes="`lever` turns about world X at an axle beside the seat at hip height on the lifter's right, so the pad follows the knees' arc; negative rotation raises the pad. `thigh_pad` slides vertically on the lever (the height setting).",
    )
    top = CALF_BLOCK_TOP
    _block(m, 0.0, 0.20, 0.50, top)
    seat = SEATED_CALF_SEAT
    sz = -0.55
    m.pad((0, seat - 0.035, sz), (0.35, 0.07, 0.35), part="seat_pad")
    m.box((0, seat - 0.076, sz), (0.29, 0.012, 0.29), "mat_frame", bevel=0.002)
    m.surface("seat", (0, seat, sz), (0, 1, 0), (0, 0, 1))
    m.beam((0, 0.07, sz), (0, seat - 0.082, sz), 0.08, 0.08, up=(0, 0, 1), part="seat_post")
    A.floor_beam_z(m, 0, -0.85, 0.30, w=0.09)
    for z in (-0.85, 0.30):
        m.beam((-0.42, 0.042, z), (0.30, 0.042, z), 0.07, 0.06)
        for x in (0.30, -0.42):
            A.floor_foot(m, x, z, 0.07, 0.08)
    pivot = Vector((-0.34, 0.645, -0.58))
    A.post(m, -0.42, pivot.z, 0.07, pivot.y + 0.07, part="lever_post")
    m.beam((-0.42, 0.042, pivot.z), (0, 0.042, pivot.z), 0.06, 0.05)
    m.tube((-0.30, pivot.y, pivot.z), (-0.46, pivot.y, pivot.z), 0.02, "mat_chrome", None, 14)
    m.node("lever", pivot)
    _hub(m, "lever", pivot + Vector((0.02, 0, 0)), (1, 0, 0))
    front = Vector((-0.34, pivot.y, 0.08))
    m.beam(pivot, front, 0.05, 0.07, node="lever", up=(1, 0, 0))
    py, pz = SEATED_CALF_PAD_Y, SEATED_CALF_PAD_Z
    m.tube((-0.34, pivot.y, pz), (-0.34, py + 0.20, pz), 0.032, "mat_frame", "lever", 16)
    A.pop_pin(m, (-0.34, py + 0.16, pz - 0.032), (0, 0, -1), "lever")
    m.node("thigh_pad", (0, py, pz), parent="lever")
    rc = Vector((0, py + 0.05, pz))
    m.tube((-0.34, py + 0.05, pz), (0.275, py + 0.05, pz), 0.016, "mat_chrome", "thigh_pad", 14)
    _roller(m, "thigh_pad", rc, (1, 0, 0), 0.45, r=0.05, part="thigh_pad", axle_ext=0.0)
    m.tube((-0.34, py - 0.06, pz), (-0.34, py + 0.07, pz), 0.022, "mat_chrome", "thigh_pad", 14)
    m.surface("thigh_pad", (0, py, pz), (0, -1, 0), (0, 0, 1), node="thigh_pad")
    for sx, tag in SIDES:
        x = sx * 0.27
        _grip(m, f"handle_{tag}", (x, py + 0.07, pz), (x, py + 0.19, pz), (-sx, 0, 0), node="thigh_pad")
    m.rail("thigh_pad", (0, py, pz), (0, 1, 0), -0.10, 0.15, node="thigh_pad")
    m.pivot("lever", pivot, (1, 0, 0), -25, 10, node="lever")
    if plate:
        _horn(m, "lever", front + Vector((-0.03, 0, 0)), (-1, 0, 0), "R", length=0.24)
    else:
        travel, _ = A.stack_tower(m, -0.66, -0.20, -1, "stack", height=1.35, plates=12, part="stack_tower")
        m.beam((-0.46, 0.042, -0.20), (-0.42, 0.042, -0.20), 0.07, 0.05)
        _cable(m, [(-0.34, pivot.y + 0.08, pivot.z), (-0.34, 1.30, -0.40), (-0.66, 1.30, -0.20)])
        m.params.update({"stackTravel": travel, "stackPerRad": pz - pivot.z})
    m.params.update({
        "seatTopY": seat,
        "blockTopY": top,
        "thighPadUnderY": py,
        "asymmetric": "The lever runs along the lifter's right; x = 0 is the lifter's midline.",
    })
    return m


def seated_calf():
    return _seated_calf(False)


def seated_calf_plate():
    return _seated_calf(True)


# ---------------------------------------------------------------------------
# Tibialis dorsiflexion machine
# ---------------------------------------------------------------------------

TIB_AXLE = Vector((0, 0.17, 0.0))


def tib_machine():
    m = Machine(
        "tib-machine",
        "Tibialis Dorsiflexion Machine",
        facing="Floor unit; the lifter sits behind it facing +Z (an adjustable bench, flat, its front edge about 0.45 m behind the axle) with the soles on the footplate, ankle joints on the axle and the roller over the forefeet.",
        notes="`footplate` turns about world X through the ankles; negative rotation lifts the toes (dorsiflexion) and the plate sleeves. `roller` slides along the footplate's normal (fit to the foot).",
    )
    ax = TIB_AXLE
    for sx in (1, -1):
        m.box((sx * 0.42, 0.115, 0.0), (0.05, 0.23, 0.30), "mat_frame", bevel=0.008, part=f"housing_{'L' if sx > 0 else 'R'}")
        m.disc((sx * 0.448, ax.y, ax.z), (1, 0, 0), 0.045, 0.01, "mat_accent", None, 20)
    for z in (-0.20, 0.25):
        m.beam((-0.44, 0.03, z), (0.44, 0.03, z), 0.06, 0.06, bevel=0.004)
        for x in (0.40, -0.40):
            A.floor_foot(m, x, z, 0.06, 0.06, 0.006)
    for sx in (1, -1):
        m.beam((sx * 0.42, 0.03, -0.20), (sx * 0.42, 0.03, 0.25), 0.05, 0.06)
    # Stub shafts from the housings to the footplate's side plates: the ankles sit on the axis between them.
    for sx in (1, -1):
        m.tube((sx * 0.43, ax.y, ax.z), (sx * 0.22, ax.y, ax.z), 0.016, "mat_chrome", None, 16)

    m.node("footplate", ax)
    plate_top = 0.10
    m.box((0, plate_top - 0.004 - 0.0125, 0.05), (0.45, 0.025, 0.29), "mat_frame", node="footplate", bevel=0.005, part="footplate")
    m.box((0, plate_top - 0.004, 0.05), (0.41, 0.008, 0.25), "mat_tread", node="footplate", bevel=0.002)
    m.box((0, plate_top + 0.025, -0.095), (0.45, 0.06, 0.02), "mat_frame", node="footplate", bevel=0.004)
    m.box((0, plate_top + 0.03, -0.0835), (0.41, 0.045, 0.003), "mat_rubber", node="footplate", bevel=0.001)
    for sx, tag in SIDES:
        x = sx * 0.235
        m.box((x, 0.165, 0.04), (0.012, 0.15, 0.30), "mat_frame", node="footplate", bevel=0.003)
        m.disc((x, ax.y, ax.z), (1, 0, 0), 0.04, 0.03, "mat_frame", "footplate", 20)
        m.beam((sx * 0.25, ax.y, ax.z), (sx * 0.25, ax.y + 0.15, ax.z + 0.18), 0.03, 0.04, node="footplate", up=(1, 0, 0))
        _horn(m, "footplate", (sx * 0.255, ax.y + 0.15, ax.z + 0.18), (sx, 0, 0), tag, length=0.14)
    m.footplate("footplate", (0, plate_top, -0.04), (0, 1, 0), (0, 0, 1), 0.41, -0.05, 0.22, node="footplate")
    rc = Vector((0, 0.205, 0.12))
    m.node("roller", rc, parent="footplate")
    _roller(m, "roller", rc, (1, 0, 0), 0.40, r=0.04, part="roller", axle_ext=0.035)
    m.surface("roller", rc - Vector((0, 0.04, 0)), (0, -1, 0), (0, 0, 1), node="roller")
    m.rail("roller", rc, (0, 1, 0), -0.03, 0.04, node="roller")
    m.pivot("footplate", ax, (1, 0, 0), -25, 40, node="footplate")
    m.params.update({"axle": list(ax), "footplateTopY": plate_top, "maxPlateKgPerSide": 5})
    return m


# ---------------------------------------------------------------------------
# Assisted Nordic hamstring curl
# ---------------------------------------------------------------------------

NORDIC_PAD_TOP = 0.50
NORDIC_KNEE = Vector((0, NORDIC_PAD_TOP + 0.055, 0.0))
NORDIC_LEVER_DEG = 15.5
NORDIC_PAD_ALONG = 0.82


def assisted_nordic():
    m = Machine(
        "assisted-nordic",
        "Assisted Nordic Hamstring Curl",
        facing="Lifter kneels facing +Z on the knee pads with the knee joints on the lever axle (z = 0), shins back along the pads, heels under the ankle roller, chest on the chest pad, hands on its grips.",
        notes="`lever` turns about world X through the knees; positive rotation lowers the chest pad forward and lifts the counterweight horns behind, which push the chest pad back up (the plates assist). `chest_pad` slides along the lever (its only adjustment); `ankle_roller` slides vertically.",
    )
    k = NORDIC_KNEE
    top = NORDIC_PAD_TOP
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.40, -0.72, 1.10, w=0.075)
    for z in (-0.72, 0.0, 1.10):
        m.beam((-0.40, 0.042, z), (0.40, 0.042, z), 0.07, 0.06)
    for sx, tag in SIDES:
        m.pad((sx * 0.11, top - 0.035, -0.105), (0.17, 0.07, 0.45), part=f"knee_pad_{tag}")
        m.surface(f"knee_pad_{tag}", (sx * 0.088, top, 0.0), (0, 1, 0), (0, 0, -1))
    m.box((0, top - 0.08, -0.105), (0.36, 0.02, 0.40), "mat_frame", bevel=0.004)
    for z in (-0.25, 0.04):
        m.beam((0, 0.07, z), (0, top - 0.09, z), 0.07, 0.07, up=(0, 0, 1))

    rz = -0.38
    ry = k.y + 0.085
    for sx in (1, -1):
        A.post(m, sx * 0.27, rz, 0.07, ry + 0.06, w=0.05, d=0.05)
        m.beam((sx * 0.27, 0.042, rz), (sx * 0.40, 0.042, rz), 0.05, 0.04)
    m.node("ankle_roller", (0, ry, rz))
    _roller(m, "ankle_roller", (0, ry, rz), (1, 0, 0), 0.40, r=0.04, part="ankle_roller", axle_ext=0.055)
    for sx in (1, -1):
        m.box((sx * 0.27, ry, rz), (0.07, 0.06, 0.07), "mat_frame", node="ankle_roller", bevel=0.005)
    m.surface("ankle_roller", (0, ry - 0.04, rz), (0, -1, 0), (0, 0, -1), node="ankle_roller")
    m.rail("ankle_roller", (0, ry, rz), (0, 1, 0), -0.02, 0.05, node="ankle_roller")

    la = math.radians(NORDIC_LEVER_DEG)
    ul = Vector((0, math.cos(la), math.sin(la)))
    m.node("lever", k)
    cw = Vector((0, -math.sqrt(0.5), -math.sqrt(0.5)))
    for sx, tag in SIDES:
        x = sx * 0.30
        A.post(m, sx * 0.38, k.z, 0.07, k.y + 0.06, w=0.06, d=0.06)
        m.tube((sx * 0.33, k.y, k.z), (sx * 0.41, k.y, k.z), 0.02, "mat_chrome", None, 14)
        _hub(m, "lever", (sx * 0.33, k.y, k.z), (1, 0, 0))
        m.beam(Vector((x, k.y, k.z)), Vector((x, k.y, k.z)) + ul * 1.00, 0.045, 0.06, node="lever", up=(1, 0, 0))
        m.beam(Vector((x, k.y, k.z)), Vector((x, k.y, k.z)) + cw * 0.31, 0.045, 0.06, node="lever", up=(1, 0, 0))
        _horn(m, "lever", Vector((sx * 0.32, k.y, k.z)) + cw * 0.30, (sx, 0, 0), tag, length=0.22)
    s = NORDIC_PAD_ALONG
    bar = k + ul * s
    m.node("chest_pad", bar, parent="lever")
    m.tube((-0.30, bar.y, bar.z), (0.30, bar.y, bar.z), 0.022, "mat_chrome", "chest_pad", 16)
    face_z = bar.z - 0.085
    m.pad((0, bar.y, face_z + 0.035), (0.35, 0.25, 0.07), node="chest_pad", part="chest_pad")
    m.box((0, bar.y, face_z + 0.076), (0.29, 0.20, 0.012), "mat_frame", node="chest_pad", bevel=0.002)
    m.surface("chest_pad", (0, bar.y, face_z), (0, 0, -1), (0, 1, 0), node="chest_pad")
    for sx, tag in SIDES:
        x = sx * 0.225
        m.tube((x, bar.y, bar.z), (x, bar.y - 0.02, face_z + 0.06), 0.015, "mat_frame", "chest_pad", 12)
        _grip(m, f"handle_{tag}", (x, bar.y - 0.14, face_z + 0.06), (x, bar.y - 0.02, face_z + 0.06), (-sx, 0, 0), node="chest_pad")
    m.rail("chest_pad", bar, ul, -0.22, 0.06, node="chest_pad")
    m.pivot("lever", k, (1, 0, 0), -5, 80, node="lever")
    m.params.update({"kneeAxis": list(k), "kneePadTop": top, "leverDeg": NORDIC_LEVER_DEG, "chestPadAlong": s})
    return m


# ---------------------------------------------------------------------------
# Tib bar (prop)
# ---------------------------------------------------------------------------


def prop_tib_bar():
    m = Machine(
        "prop-tib-bar",
        "Tib Bar",
        kind="prop",
        facing="Origin on the top rollers' axis, which runs along X across the forefeet (+Y is the top of the foot, +Z toward the toes); the lower rollers sit under the toes and the loading sleeve runs forward (+Z) past them.",
        notes="Modeled at 2.5 kg unloaded. Plates slide onto the sleeve along +Z (`horn_C` to `hornTip_C`).",
    )
    for sx, tag in SIDES:
        _roller(m, None, (sx * 0.10, 0, 0), (1, 0, 0), 0.12, r=0.03, part=f"roller_{tag}", axle_ext=0.0)
        _roller(m, None, (sx * 0.10, -0.115, 0.07), (1, 0, 0), 0.12, r=0.025, part=f"under_{tag}", axle_ext=0.0)
        m.point(f"roller_{tag}", (sx * 0.10, 0, 0))
        m.point(f"under_{tag}", (sx * 0.10, -0.115, 0.07))
        m.surface(f"roller_{tag}", (sx * 0.10, -0.03, 0), (0, -1, 0), (0, 0, 1))
        m.surface(f"under_{tag}", (sx * 0.10, -0.09, 0.07), (0, 1, 0), (0, 0, 1))
        m.sweep([(sx * 0.17, 0, 0), (sx * 0.17, -0.115, 0.07)], 0.012, "mat_chrome")
    m.tube((-0.175, 0, 0), (0.175, 0, 0), 0.014, "mat_chrome", None, 14, part="crossbar")
    m.tube((-0.175, -0.115, 0.07), (0.175, -0.115, 0.07), 0.012, "mat_chrome", None, 14)
    m.sweep([(0, 0, 0), (0, 0.0, 0.10), (0, -0.01, 0.16)], 0.016, "mat_chrome", fillet=0.04)
    m.disc((0, -0.01, 0.165), (0, 0, 1), 0.045, 0.012, "mat_chrome", None, 24, chamfer=0.002)
    m.tube((0, -0.01, 0.17), (0, -0.01, 0.34), 0.0245, "mat_chrome", None, 20, chamfer=0.003, part="sleeve")
    m.point("horn_C", (0, -0.01, 0.172))
    m.point("hornTip_C", (0, -0.01, 0.34))
    m.params.update({"barKg": 2.5, "rollerRadius": 0.03, "rollerSpanX": 0.20})
    return m


MACHINES = [
    sissy_squat,
    lying_leg_curl,
    lying_leg_curl_plate,
    standing_leg_curl,
    standing_leg_curl_plate,
    kneeling_leg_curl,
    kneeling_leg_curl_plate,
    standing_calf,
    standing_calf_plate,
    donkey_calf,
    donkey_calf_plate,
    seated_calf,
    seated_calf_plate,
    tib_machine,
    assisted_nordic,
]
PROPS = [prop_tib_bar]
