"""Chest and shoulder machines the upper-body dossier (`docs/research/g17-upper-machines-built.md`) found missing.

Lever presses and flyes whose arms turn about one axle each, with the same conventions as `lever_machines.py`: every
arm is a node at its axle with identity rotation, pin-loaded models lift a selector stack, plate-loaded ones carry
`horn_*`/`hornTip_*` points. Where a pin and a plate model, or two grip shapes, would put parts where the other's
lifter's hands or forearms go, they are separate models from one builder. Measurements and sources are in
`docs/machines/chest-shoulder-machines.md`.
"""

import math

from mathutils import Vector

import assemblies as A
from lever_machines import SIDES, _back_pad, _horn, _hub, _seat
from lib import Machine, frame_quat

X = Vector((1, 0, 0))
Y = Vector((0, 1, 0))
Z = Vector((0, 0, 1))


def _grip(m, n, a, b, r=0.016, cap=True):
    m.tube(a, b, r, "mat_grip", n, 18, chamfer=0.003)
    if cap:
        d = (b - a).normalized()
        m.disc(b + d * 0.006, d, r + 0.006, 0.012, "mat_rubber", n, 18)


def _cable(m, pts):
    m.sweep(pts, 0.004, "mat_cable", None, 8)


# ---------------------------------------------------------------------------
# Lying (supine) chest press, flat and decline
# ---------------------------------------------------------------------------

# Where the lower chest of the supine lifter sits from the pad point under his sacrum, along the pad toward the head,
# and how high over the pad (vertically) the handles rest on their stops: elbows a little under the shoulders'
# level with the forearms plumb.
CHEST_ALONG = 0.32
HANDLE_RISE = 0.42
# The axle's offset from the resting handle, in the room: 0.78 m toward the head and 8 cm higher, so the handle's
# arc runs within 7° of plumb over the 0.33 m press.
AXLE_FROM_HANDLE = Vector((0, 0.08, -0.78))


def _lying_press(mid, name, plate, grip, decline=False):
    m = Machine(
        mid,
        name,
        facing="Lifter lies face up along Z with his head toward -Z, the lower chest under the handles; feet "
        + ("hooked under the rollers at the high foot end." if decline else "flat on the floor either side of the bench."),
        notes="`arm_L/R` turn about world X at the head-end axles; negative X rotation lifts the handles. The `back` "
        "surface's origin is where the sacrum rests; the lower chest lies 0.32 m up the pad from it.",
    )
    tilt = math.radians(18 if decline else 0)
    up = Vector((0, -math.sin(tilt), -math.cos(tilt)))
    nrm = Vector((0, math.cos(tilt), -math.sin(tilt)))
    sacrum = Vector((0, 0.66, 0.20)) if decline else Vector((0, 0.45, 0.15))
    head_len, foot_len = 0.81, (0.0 if decline else 0.37)
    width, thick = 0.30, 0.07
    length = head_len + foot_len
    centre = sacrum + up * ((head_len - foot_len) / 2) - nrm * (thick / 2)
    m.pad(centre, (width, thick, length), rot=frame_quat(up, nrm), part="back_pad")
    m.box(centre - nrm * (thick / 2 + 0.006), (width - 0.06, 0.012, length - 0.04), "mat_frame", rot=frame_quat(up, nrm), bevel=0.002)
    m.surface("back", sacrum, nrm, up)
    head_end = sacrum + up * head_len
    under = -nrm * (thick + 0.03)
    # Spine of the bench under the pad, a post at each end.
    spine_a = head_end - up * 0.06 + under
    spine_b = sacrum - up * (foot_len - 0.08) + under
    m.beam(spine_a, spine_b, 0.09, 0.06, up=(1, 0, 0) if False else tuple(nrm))
    m.beam((0, 0.07, spine_a.z), spine_a, 0.07, 0.07, up=(0, 0, 1), part="head_post")
    handle = sacrum + up * CHEST_ALONG + Vector((0, HANDLE_RISE + (0.01 if decline else 0), 0))
    axle = handle + AXLE_FROM_HANDLE
    px = 0.45
    if decline:
        _decline_foot_end(m, sacrum, up, nrm, thick)
    else:
        m.beam((0, 0.07, spine_b.z), spine_b, 0.07, 0.07, up=(0, 0, 1), part="foot_post")
        # A short foot across, inside the lifter's feet, which stand either side of it.
        m.beam((-0.15, 0.042, spine_b.z), (0.15, 0.042, spine_b.z), 0.07, 0.06)
        for x in (0.15, -0.15):
            A.floor_foot(m, x, spine_b.z, 0.07, 0.08)
    # Head-end frame: floor rails along Z out to the uprights, which carry the axles.
    rear = axle.z - 0.42 if not plate else axle.z - 0.30
    ux = px + 0.08
    for sx in (1, -1):
        A.floor_beam_z(m, sx * ux, rear, spine_a.z + 0.06, w=0.075)
        m.beam((sx * ux, 0.07, axle.z), (sx * ux, axle.y + 0.05, axle.z), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((sx * ux, 0.07, axle.z + 0.40), (sx * ux, axle.y * 0.6, axle.z + 0.04), 0.05, 0.05, up=(1, 0, 0))
        m.beam((sx * ux, axle.y + 0.05, axle.z), (sx * (px + 0.02), axle.y + 0.05, axle.z), 0.06, 0.06)
    m.beam((-ux, 0.042, spine_a.z + 0.06), (ux, 0.042, spine_a.z + 0.06), 0.07, 0.06)
    m.beam((-ux, 0.042, rear), (ux, 0.042, rear), 0.07, 0.06)
    m.beam((0, 0.042, rear), (0, 0.042, spine_a.z), 0.07, 0.06)
    m.beam((-ux, axle.y + 0.12, axle.z), (ux, axle.y + 0.12, axle.z), 0.07, 0.07, part="top_bar")
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        pivot = Vector((sx * px, axle.y, axle.z))
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0))
        h = Vector((sx * px, handle.y, handle.z))
        if grip == "overhand":
            mount = h + Vector((0, 0.02, 0))
            m.beam(pivot, mount, 0.07, 0.05, node=n, up=(1, 0, 0))
            g0 = Vector((sx * (px - 0.03), handle.y, handle.z))
            g1 = Vector((sx * 0.18, handle.y, handle.z))
            m.tube(Vector((sx * (px + 0.01), handle.y, handle.z)), g0, 0.013, "mat_chrome", n, 12)
            _grip(m, n, g0, g1)
            # Arms plumb, the palm faces the feet and up, the heel of the hand under the bar.
            m.handle(f"handle_{tag}", (g0 + g1) / 2, (1, 0, 0), (0, 0.42, 0.91), 0.016, (g0 - g1).length, "press", node=n)
        else:
            # Parallel grips along the bench, hung from a cross bar at their head end.
            gx = 0.26
            g0 = Vector((sx * gx, handle.y, handle.z - 0.08))
            g1 = Vector((sx * gx, handle.y, handle.z + 0.08))
            mount = Vector((sx * px, handle.y + 0.02, g0.z - 0.03))
            m.beam(pivot, mount, 0.07, 0.05, node=n, up=(1, 0, 0))
            m.beam(mount, Vector((sx * (gx - 0.02), handle.y + 0.02, g0.z - 0.03)), 0.04, 0.04, node=n)
            m.beam(Vector((sx * gx, handle.y + 0.02, g0.z - 0.03)), g0 + Vector((0, 0.0, 0.0)), 0.03, 0.03, node=n, up=(1, 0, 0))
            _grip(m, n, g0, g1)
            m.handle(f"handle_{tag}", (g0 + g1) / 2, (0, 0, 1), (-sx * 0.87, 0.5, 0), 0.016, (g1 - g0).length, "neutral", node=n)
        if plate:
            # The horn stands out past the upright beside the axle: on a horn at the arm's face the plates hung through it.
            root = pivot.lerp(mount, 0.30)
            m.beam(root, root + Vector((sx * 0.15, 0, 0)), 0.05, 0.05, node=n, up=(0, 1, 0))
            _horn(m, n, root + Vector((sx * 0.15, 0, 0)), (sx, 0, 0), tag)
        else:
            m.beam(pivot, pivot + Vector((0, 0.12, -0.10)), 0.05, 0.04, node=n, up=(1, 0, 0))
        # The arm rests on a rubber stop on the upright's inner face.
        m.box(Vector((sx * (px + 0.03), axle.y - 0.13, axle.z + 0.10)), (0.05, 0.04, 0.05), "mat_rubber", bevel=0.004)
        m.pivot(n, pivot, (1, 0, 0), -35, 8, node=n)
    if not plate:
        tz = rear - 0.20
        travel, _ = A.stack_tower(m, 0, tz, 1, "stack", height=1.50, plates=14, part="stack_tower")
        for sx in (1, -1):
            _cable(m, [(sx * px, axle.y + 0.12, axle.z - 0.10), (sx * 0.10, 1.40, tz + 0.10), (0, 1.48, tz)])
        m.params["stackTravel"] = travel
    m.params.update({"padTopY": sacrum.y, "handleY": handle.y, "armRadius": (handle - axle).length, "declineDeg": math.degrees(tilt)})
    return m


def _decline_foot_end(m, sacrum, up, nrm, thick):
    """Thigh pad rising 28° from the sacrum toward the feet, and the pair of rollers the knees hook over and the
    ankles under, as on `decline-bench`."""
    ta = math.radians(28)
    tu = Vector((0, math.sin(ta), math.cos(ta)))
    tn = Vector((0, math.cos(ta), -math.sin(ta)))
    seat = sacrum + Vector((0, 0, 0.02))
    m.pad(seat + tu * 0.19 - tn * thick / 2, (0.30, thick, 0.38), rot=frame_quat(tu, tn), part="seat_pad")
    m.surface("seat", seat, tn, tu)
    # Placed from a solved lifter with the sacrum on the bench, knees bent about 100°: the knee roller sits deep in
    # the crease, 15 cm from the knee joint and touching both the thigh and the calf (any nearer the joint it sinks
    # into one of them), and the shin roller in front of the shins just above the ankles.
    knee = seat + tu * 0.43
    rollers = (Vector((0, -0.047, -0.025)), Vector((0, -0.16, 0.32)))
    for k, off in enumerate(rollers):
        c = knee + off
        for s in (1, -1):
            m.revolve((s * 0.02, c.y, c.z), (s, 0, 0), [(0, 0), (0.05, 0.0), (0.056, 0.01), (0.056, 0.17), (0.05, 0.18), (0, 0.18)], "mat_pad", None, 24)
        m.tube((-0.03, c.y, c.z), (0.03, c.y, c.z), 0.016, "mat_chrome", None, 12)
        m.collider(f"roller_{k}", "capsule", (0.056, 0.30, 0), c, mat="mat_pad")
        m.surface(f"roller_{k}", c + (Vector((0, 0.056, 0)) if k == 0 else Vector((0, 0, -0.056))), (0, 1, 0) if k == 0 else (0, 0, -1), (0, 0, 1) if k == 0 else (0, 1, 0))
    post_top = knee + rollers[1] + Vector((0, 0, 0.05))
    m.beam((0, 0.07, post_top.z + 0.06), (0, knee.y + 0.06, knee.z + 0.10), 0.05, 0.05, up=(0, 0, 1))
    m.beam((0, knee.y + 0.06, knee.z + 0.10), knee + rollers[0] + Vector((0, 0, 0.0)), 0.04, 0.04)
    m.beam(post_top + Vector((0, 0, 0.0)), (0, post_top.y, post_top.z - 0.10), 0.04, 0.04)
    m.beam((0, 0.07, sacrum.z), sacrum - nrm * (thick + 0.03), 0.07, 0.07, up=(0, 0, 1), part="seat_post")
    m.beam(sacrum - nrm * (thick + 0.03), seat + tu * 0.30 - tn * (thick + 0.03), 0.06, 0.05, up=(1, 0, 0))
    A.floor_beam_z(m, 0, sacrum.z - 0.05, post_top.z + 0.12, w=0.09)
    m.beam((-0.30, 0.042, post_top.z + 0.12), (0.30, 0.042, post_top.z + 0.12), 0.07, 0.06)
    for x in (0.30, -0.30):
        A.floor_foot(m, x, post_top.z + 0.12, 0.07, 0.08)


def lying_chest_press():
    return _lying_press("lying-chest-press", "Lying Chest Press (Pin-Loaded)", plate=False, grip="overhand")


def lying_chest_press_neutral():
    return _lying_press("lying-chest-press-neutral", "Lying Chest Press, Parallel Grips (Pin-Loaded)", plate=False, grip="neutral")


def plate_loaded_lying_chest_press():
    return _lying_press("plate-loaded-lying-chest-press", "Plate-Loaded Lying Chest Press", plate=True, grip="overhand")


def plate_loaded_lying_chest_press_neutral():
    return _lying_press("plate-loaded-lying-chest-press-neutral", "Plate-Loaded Lying Chest Press, Parallel Grips", plate=True, grip="neutral")


def lying_decline_press():
    return _lying_press("lying-decline-press", "Plate-Loaded Lying Decline Press", plate=True, grip="overhand", decline=True)


# ---------------------------------------------------------------------------
# Standing chest press
# ---------------------------------------------------------------------------

PLATE_TOP = 0.10


def _standing_chest_press(mid, name, grip):
    m = Machine(
        mid,
        name,
        facing="Lifter stands on the footplate facing +Z with his back against the tall upright pad; the arms rise from "
        "axles low in front of him to handles beside his lower chest.",
        notes="`arm_L/R` turn about world X at the low front axles; positive X rotation presses the handles forward and "
        "a little up. Plates on the horns pull the arms back toward the lifter.",
    )
    # Footplate with a tread skin.
    m.box((0, PLATE_TOP / 2 + 0.006, 0.16), (0.62, PLATE_TOP - 0.012, 0.50), "mat_frame", bevel=0.006, part="footplate_box")
    m.box((0, PLATE_TOP - 0.002, 0.16), (0.58, 0.004, 0.46), "mat_tread", bevel=0.001)
    m.footplate("footplate", (0, PLATE_TOP, 0.16), (0, 1, 0), (0, 0, 1), 0.58, -0.23, 0.23)
    for x, z in ((0.28, -0.07), (-0.28, -0.07), (0.28, 0.39), (-0.28, 0.39)):
        A.floor_foot(m, x, z, 0.06, 0.06, 0.006)
    # Tall back pad, face at z = 0.
    pad_lo, pad_hi = 0.78, 1.86
    m.pad((0, (pad_lo + pad_hi) / 2, -0.04), (0.30, pad_hi - pad_lo, 0.08), part="back_pad")
    m.box((0, (pad_lo + pad_hi) / 2, -0.086), (0.24, pad_hi - pad_lo - 0.04, 0.012), "mat_frame", bevel=0.002)
    m.surface("back", (0, 1.30, 0), (0, 0, 1), (0, 1, 0))
    m.beam((0, 0.07, -0.16), (0, 1.70, -0.16), 0.08, 0.08, up=(0, 0, 1), part="back_post")
    for y in (0.95, 1.60):
        m.beam((0, y, -0.16), (0, y, -0.09), 0.06, 0.06)
    A.floor_beam_z(m, 0, -0.50, 0.95, w=0.09)
    m.beam((-0.30, 0.042, -0.50), (0.30, 0.042, -0.50), 0.07, 0.06)
    px, py, pz = 0.42, 0.38, 0.64
    ux = px + 0.09
    m.beam((-ux, 0.042, pz), (ux, 0.042, pz), 0.07, 0.06)
    m.beam((-ux, 0.042, 0.95), (ux, 0.042, 0.95), 0.07, 0.06)
    for sx, tag in SIDES:
        A.floor_beam_z(m, sx * ux, pz - 0.10, 0.95, w=0.075)
        m.beam((sx * ux, 0.07, pz), (sx * ux, py + 0.06, pz), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((sx * ux, 0.07, pz + 0.28), (sx * ux, py * 0.7, pz + 0.04), 0.05, 0.05, up=(1, 0, 0))
    hy, hz = 1.38, 0.20
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        pivot = Vector((sx * px, py, pz))
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0))
        if grip == "overhand":
            top = Vector((sx * px, hy + 0.02, hz))
            m.beam(pivot, top, 0.06, 0.05, node=n, up=(1, 0, 0))
            g0 = Vector((sx * (px - 0.03), hy, hz))
            g1 = Vector((sx * 0.17, hy, hz))
            m.tube(Vector((sx * (px + 0.01), hy, hz)), g0, 0.013, "mat_chrome", n, 12)
            _grip(m, n, g0, g1)
            m.handle(f"handle_{tag}", (g0 + g1) / 2, (1, 0, 0), (0, -0.985, 0.174), 0.016, (g0 - g1).length, "press", node=n)
        else:
            # A long upright grip leaning back by half the press, so it stands plumb halfway out; the hand's place along
            # it sets the height.
            lean = math.radians(10)
            along = Vector((0, math.cos(lean), -math.sin(lean)))
            gx, glen = 0.24, 0.36
            c = Vector((sx * gx, hy, hz))
            g0 = c - along * (glen / 2)
            g1 = c + along * (glen / 2)
            top = Vector((sx * px, g1.y + 0.03, g1.z))
            m.beam(pivot, top, 0.06, 0.05, node=n, up=(1, 0, 0))
            for e, d in ((g0, -0.03), (g1, 0.03)):
                m.beam(Vector((sx * px, e.y + d, e.z)), Vector((sx * gx, e.y + d, e.z)), 0.035, 0.035, node=n)
            m.tube(g0 - along * 0.03, g1 + along * 0.03, 0.013, "mat_chrome", n, 12)
            m.tube(g0, g1, 0.017, "mat_grip", n, 18, chamfer=0.003)
            m.handle(f"handle_{tag}", c, tuple(along), (-sx * 0.94, 0, 0.34), 0.017, glen, "neutral", node=n)
        # Plate horn behind the arm's line, where the plates pull the handle back toward the lifter.
        _horn(m, n, pivot.lerp(top, 0.45) + Vector((sx * 0.035, 0, -0.04)), (sx, 0, 0), tag)
        # Safety arm: the stop the arm rests on at the stretch, a foot pedal beside the plate frees it.
        stop = pivot.lerp(top, 0.22) + Vector((sx * 0.06, 0, -0.07))
        m.beam(Vector((sx * ux, stop.y, pz)), Vector((sx * ux, stop.y, stop.z)), 0.04, 0.04)
        m.box(stop, (0.05, 0.05, 0.05), "mat_rubber", bevel=0.005)
        m.pivot(n, pivot, (1, 0, 0), -5, 35, node=n)
    m.box((0.40, 0.05, 0.05), (0.10, 0.03, 0.16), "mat_tread", bevel=0.004)
    m.beam((0.40, 0.03, 0.05), (ux, 0.03, 0.05), 0.03, 0.02)
    m.params.update({"footplateY": PLATE_TOP, "handleY": hy, "armRadius": (Vector((px, hy, hz)) - Vector((px, py, pz))).length})
    return m


def standing_chest_press():
    return _standing_chest_press("standing-chest-press", "Plate-Loaded Standing Chest Press", "overhand")


def standing_chest_press_neutral():
    return _standing_chest_press("standing-chest-press-neutral", "Plate-Loaded Standing Chest Press, Upright Grips", "neutral")


# ---------------------------------------------------------------------------
# Seated decline press
# ---------------------------------------------------------------------------


def _seated_decline_press(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z against the near-upright back pad; the arms hang from axles high in front of him.",
        notes="`arm_L/R` turn about world X at the high front axles; negative X rotation swings the handles forward "
        "and down, starting about 29° below level and flattening to 8° at a 0.40 m press. "
        + ("Each arm lifts its own stack (`stack_L`/`stack_R`)." if not plate else "Horns above the axles rise as the arms press."),
    )
    seat_top = 0.46
    _seat(m, seat_top, -0.01, 0.29, width=0.40, post_z=0.14, travel=(-0.06, 0.14))
    ba = math.radians(82)
    bu = Vector((0, math.sin(ba), -math.cos(ba)))
    bn = Vector((0, math.cos(ba), math.sin(ba)))
    b0 = Vector((0, seat_top + 0.04, -0.03))
    m.pad(b0 + bu * 0.37 - bn * 0.04, (0.28, 0.08, 0.72), rot=frame_quat(bu, bn), part="back_pad")
    m.box(b0 + bu * 0.37 - bn * 0.086, (0.22, 0.012, 0.68), "mat_frame", rot=frame_quat(bu, bn), bevel=0.002)
    m.surface("back", b0, bn, bu)
    m.beam((0, 0.07, -0.20), (0, 1.08, -0.20), 0.08, 0.08, up=(0, 0, 1), part="back_post")
    m.beam((0, 1.00, -0.20), (0, 1.00, -0.10), 0.06, 0.06)
    px, py, pz = 0.40, 1.93, 0.72
    ux = px + 0.10
    # Two front uprights carry the axles; rails run back to the stacks (or a rear cross member).
    back_z = -0.62
    for sx, tag in SIDES:
        A.floor_beam_z(m, sx * ux, back_z, pz + 0.12, w=0.075)
        m.beam((sx * ux, 0.07, pz), (sx * ux, py + 0.05, pz), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((sx * ux, py + 0.05, pz), (sx * (px + 0.02), py + 0.05, pz), 0.06, 0.06)
        m.beam((sx * ux, py + 0.12, pz + 0.04), (sx * ux, py + 0.12, back_z), 0.07, 0.07)
    m.beam((-ux, py + 0.12, pz), (ux, py + 0.12, pz), 0.07, 0.07, part="top_bar")
    m.beam((-ux, 0.042, pz + 0.12), (ux, 0.042, pz + 0.12), 0.07, 0.06)
    m.beam((-ux, 0.042, back_z), (ux, 0.042, back_z), 0.07, 0.06)
    A.floor_beam_z(m, 0, back_z, 0.86, w=0.09, feet=False)
    hy, hz = 1.02, 0.20
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        pivot = Vector((sx * px, py, pz))
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0))
        mount = Vector((sx * px, hy + 0.02, hz + 0.02))
        m.beam(pivot, mount, 0.07, 0.05, node=n, up=(1, 0, 0))
        g0 = Vector((sx * (px - 0.03), hy, hz))
        g1 = Vector((sx * 0.17, hy, hz))
        m.tube(Vector((sx * (px + 0.01), hy, hz)), g0, 0.013, "mat_chrome", n, 12)
        _grip(m, n, g0, g1)
        m.handle(f"handle_{tag}", (g0 + g1) / 2, (1, 0, 0), (0, -0.94, 0.34), 0.016, (g0 - g1).length, "press", node=n)
        if plate:
            ext = pivot + (pivot - mount).normalized() * 0.30
            m.beam(pivot, ext, 0.06, 0.05, node=n, up=(1, 0, 0))
            _horn(m, n, ext + Vector((sx * 0.035, 0, 0)), (sx, 0, 0), tag)
        else:
            m.beam(pivot, pivot + Vector((0, 0.12, -0.08)), 0.05, 0.04, node=n, up=(1, 0, 0))
        m.box(Vector((sx * (px + 0.04), py - 0.20, pz - 0.14)), (0.05, 0.05, 0.05), "mat_rubber", bevel=0.004)
        m.beam(Vector((sx * ux, py - 0.20, pz)), Vector((sx * (px + 0.04), py - 0.20, pz - 0.14)), 0.04, 0.04)
        m.pivot(n, pivot, (1, 0, 0), -40, 8, node=n)
    if not plate:
        tz = -0.80
        for sx, tag in SIDES:
            travel, _ = _stack_column(m, sx * 0.27, tz, f"stack_{tag}")
            _cable(m, [(sx * px, py + 0.13, pz - 0.10), (sx * 0.36, py + 0.20, back_z), (sx * 0.27, 1.90, tz)])
        m.beam((-ux, py + 0.12, back_z), (ux, py + 0.12, back_z), 0.07, 0.07)
        m.params["stackTravel"] = travel
    m.params.update({"seatTopY": seat_top, "handleY": hy, "armRadius": (Vector((px, hy, hz)) - Vector((px, py, pz))).length})
    return m


def _stack_column(m, cx, cz, node):
    """A narrow stack for a machine with one per arm: corner posts, top cap and the stack, no shroud."""
    w, d, height = 0.32, 0.24, 1.95
    for s in (1, -1):
        for f in (1, -1):
            A.post(m, cx + s * (w / 2 - 0.025), cz + f * (d / 2 - 0.025), 0.07, height, 0.05, 0.05)
    m.box((cx, 0.04, cz), (w + 0.06, 0.06, d + 0.08), "mat_frame", bevel=0.006)
    for s in (1, -1):
        A.floor_foot(m, cx + s * w / 2, cz + d / 2)
        A.floor_foot(m, cx + s * w / 2, cz - d / 2)
    m.box((cx, height + 0.03, cz), (w + 0.04, 0.06, d + 0.04), "mat_frame", bevel=0.01)
    travel, top = A.weight_stack(m, cx, cz, node, plates=15, width=0.22, depth=0.11, base_y=0.13, guide_top=height - 0.08)
    m.collider(f"{node}_column", "box", (w + 0.04, height, d + 0.04), (cx, height / 2, cz), collide=True)
    return travel, top


def seated_decline_press():
    return _seated_decline_press("seated-decline-press", "Seated Decline Press (Two Stacks)", plate=False)


def plate_loaded_seated_decline_press():
    return _seated_decline_press("plate-loaded-seated-decline-press", "Plate-Loaded Seated Decline Press", plate=True)


# ---------------------------------------------------------------------------
# Viking press
# ---------------------------------------------------------------------------


def viking_press():
    m = Machine(
        "viking-press",
        "Viking Press",
        facing="Lifter stands on the platform facing +Z, between two long levers hinged at hip height behind him; the "
        "handles at the levers' front ends start at his shoulders.",
        notes="`lever` turns about world X at the rear hinge; negative X rotation raises the handles, which travel up "
        "and back toward the hinge. `handle_*` are neutral grips along the levers, `pronated_*` the outer cross bar.",
    )
    plat = 0.06
    m.box((0, plat / 2 + 0.004, 0.05), (1.0, plat - 0.008, 0.80), "mat_frame", bevel=0.006, part="platform")
    m.box((0, plat - 0.002, 0.05), (0.96, 0.004, 0.76), "mat_tread", bevel=0.001)
    m.footplate("platform", (0, plat, 0.05), (0, 1, 0), (0, 0, 1), 0.96, -0.38, 0.38)
    for x, z in ((0.46, -0.32), (-0.46, -0.32), (0.46, 0.42), (-0.46, 0.42)):
        A.floor_foot(m, x, z, 0.06, 0.06, 0.006)
    lx = 0.40
    # A long lever hinged at hip height keeps the handles' arc near vertical: 0.55 m of rise moves them 18 cm back,
    # so the lockout lands over the crown of the head rather than behind it.
    hinge = Vector((0, 0.85, -2.60))
    for sx in (1, -1):
        A.floor_beam_z(m, sx * (lx + 0.10), hinge.z - 0.12, -0.35, w=0.075)
        m.beam((sx * (lx + 0.10), 0.07, hinge.z), (sx * (lx + 0.10), hinge.y + 0.05, hinge.z), 0.08, 0.08, up=(0, 0, 1))
        m.beam((sx * (lx + 0.10), 0.07, hinge.z + 0.35), (sx * (lx + 0.10), hinge.y * 0.7, hinge.z + 0.03), 0.05, 0.05, up=(1, 0, 0))
    m.beam((-(lx + 0.10), 0.042, hinge.z - 0.12), (lx + 0.10, 0.042, hinge.z - 0.12), 0.07, 0.06)
    m.beam((-(lx + 0.10), 0.042, -0.35), (lx + 0.10, 0.042, -0.35), 0.07, 0.06)
    # Rubber stops the levers rest on, which set where the handles start (the catalog's 93-154 cm range is these stops).
    hy, hz = 1.47, 0.18
    d = Vector((0, hy - hinge.y, hz - hinge.z)).normalized()
    m.node("lever", hinge)
    tip = hinge + d * ((Vector((0, hy, hz)) - hinge).length + 0.12)
    for sx, tag in SIDES:
        h = Vector((sx * lx, hinge.y, hinge.z))
        _hub(m, "lever", h, (1, 0, 0))
        m.beam(h, Vector((sx * lx, tip.y, tip.z)), 0.07, 0.06, node="lever", up=(1, 0, 0))
        stop = h + d * 0.55 - Vector((0, 0.09, 0))
        m.box(stop, (0.06, 0.04, 0.06), "mat_rubber", bevel=0.004)
        m.beam(stop - Vector((0, 0.02, 0)), (stop.x, 0.07, stop.z), 0.05, 0.05, up=(0, 0, 1))
    for z_along in (0.30, 1.40):
        c = hinge + d * z_along
        m.beam((-lx, c.y, c.z), (lx, c.y, c.z), 0.06, 0.05, node="lever", up=tuple(Vector((0, 1, 0)) - d * d.y))
    m.tube((-(lx + 0.02), tip.y, tip.z), (lx + 0.02, tip.y, tip.z), 0.02, "mat_chrome", "lever", 18)
    for sx, tag in SIDES:
        # Neutral grip along the lever, cantilevered back from the front bar.
        gx = 0.22
        g1 = Vector((sx * gx, tip.y, tip.z)) - d * 0.035
        g0 = g1 - d * 0.16
        m.tube(Vector((sx * gx, tip.y, tip.z)), g1, 0.014, "mat_chrome", "lever", 12)
        m.tube(g0, g1, 0.017, "mat_grip", "lever", 18, chamfer=0.003)
        m.disc(g0 - d * 0.006, d, 0.023, 0.012, "mat_rubber", "lever", 18)
        m.handle(f"handle_{tag}", (g0 + g1) / 2, tuple(d), (-sx * 0.87, -0.25, 0.43), 0.017, 0.16, "neutral", node="lever")
        # Pronated grip: the front bar's outer part.
        p0 = Vector((sx * 0.27, tip.y, tip.z))
        p1 = Vector((sx * 0.38, tip.y, tip.z))
        m.tube(p0, p1, 0.0205, "mat_grip", "lever", 18, chamfer=0.003)
        m.handle(f"pronated_{tag}", (p0 + p1) / 2, (1, 0, 0), tuple(-d), 0.0205, 0.11, "press", node="lever")
        _horn(m, "lever", hinge + d * 1.15 + Vector((sx * (lx + 0.035), 0, 0)), (sx, 0, 0), tag)
    m.pivot("lever", hinge, (1, 0, 0), -24, 6, node="lever")
    m.params.update({"platformY": plat, "handleY": hy, "leverLength": (Vector((0, hy, hz)) - hinge).length, "asymmetric": ""})
    return m


# ---------------------------------------------------------------------------
# Incline fly machine
# ---------------------------------------------------------------------------

# The backrest's angle above the floor, and where the reclined lifter's shoulder joints sit, from a solved pose on it.
INCLINE_DEG = 40
INCLINE_SHOULDER = Vector((0.19, 0.89, -0.37))


def incline_fly_machine():
    m = Machine(
        "incline-fly-machine",
        "Plate-Loaded Incline Fly",
        facing="Lifter sits facing +Z and lies back on the 40° backrest; the arms sweep up and together over the chest.",
        notes="`arm_L/R` turn about axles along the backrest (40° above the floor) through the lifter's shoulders; "
        "`openDeg` 0 holds the handles out at the sides in the backrest's plane, 90 over the chest. arm_L turns "
        "negatively about its axle to close. Horns sit 30° behind the handles, so the plates lift as the arms close.",
    )
    a = math.radians(INCLINE_DEG)
    bu = Vector((0, math.sin(a), -math.cos(a)))
    bn = Vector((0, math.cos(a), math.sin(a)))
    seat_top = 0.44
    m.pad((0, seat_top - 0.035, 0.17), (0.34, 0.07, 0.34), part="seat_pad")
    m.box((0, seat_top - 0.076, 0.17), (0.28, 0.012, 0.30), "mat_frame", bevel=0.002)
    m.surface("seat", (0, seat_top, 0.17), (0, 1, 0), (0, 0, 1))
    m.beam((0, 0.07, 0.17), (0, seat_top - 0.085, 0.17), 0.07, 0.07, up=(0, 0, 1), part="seat_post")
    bu_, bn_ = _back_pad(m, (0, seat_top + 0.01, -0.02), INCLINE_DEG, 0.85, width=0.30)
    under = Vector((0, seat_top + 0.01, -0.02)) + bu * 0.55 - bn * 0.12
    m.beam((0, 0.07, under.z), under, 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam(Vector((0, seat_top + 0.01, -0.02)) - bn * 0.12, under + bu * 0.25, 0.06, 0.05, up=(1, 0, 0))
    # The front cross sits under the seat so the lifter's planted feet stay clear of the frame.
    A.floor_beam_z(m, 0, -1.35, 0.22, w=0.09)
    m.beam((-0.18, 0.042, 0.17), (0.18, 0.042, 0.17), 0.07, 0.06)
    for x in (0.18, -0.18):
        A.floor_foot(m, x, 0.17, 0.07, 0.08)
    # Axles along the backrest over the shoulders, their hubs past the head on a frame from the rear post.
    hub_along = 0.95
    radius = 0.62
    rear_z = -1.35
    m.beam((0, 0.07, rear_z + 0.05), (0, 2.00, rear_z + 0.05), 0.10, 0.10, up=(0, 0, 1), part="rear_post")
    A.floor_beam_x(m, -0.40, 0.40, rear_z)
    hubs = {}
    for sx, tag in SIDES:
        s = Vector((sx * INCLINE_SHOULDER.x, INCLINE_SHOULDER.y, INCLINE_SHOULDER.z))
        hub = s + bu * hub_along
        hubs[tag] = hub
    top = (hubs["L"] + hubs["R"]) / 2
    m.beam((-0.26, top.y + 0.06, top.z), (0.26, top.y + 0.06, top.z), 0.07, 0.07)
    m.beam((0, top.y + 0.06, top.z), (0, 2.00, rear_z + 0.05), 0.08, 0.08, part="boom")
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        hub = hubs[tag]
        s = hub - bu * hub_along
        m.node(n, hub)
        m.beam(hub + bu * 0.09, Vector((hub.x, top.y + 0.06, top.z)) + bu * 0.0, 0.05, 0.05)
        m.disc(hub, bu, 0.06, 0.05, "mat_frame", n, 28, chamfer=0.005)
        m.disc(hub - bu * 0.031, bu, 0.025, 0.012, "mat_accent", n, 20)
        m.tube(hub - bu * 0.045, hub + bu * 0.10, 0.018, "mat_chrome", None, 14)
        # At bind the arm points straight out to the side, in the backrest's plane.
        out = X * sx
        corner = hub + out * radius - bu * 0.05
        m.beam(hub - bu * 0.05, corner, 0.05, 0.05, node=n, up=tuple(bn))
        grip_c = s + out * radius - bu * 0.02
        glen = 0.22
        g_top = grip_c + bu * (glen / 2)
        m.beam(corner, g_top + bu * 0.01, 0.042, 0.042, node=n, up=tuple(bn))
        g0 = grip_c - bu * (glen / 2)
        m.tube(g0, g_top, 0.017, "mat_grip", n, 18, chamfer=0.003)
        m.disc(g0 - bu * 0.006, bu, 0.024, 0.012, "mat_rubber", n, 18)
        # Palm faces the way the arm closes: up off the backrest at the stretch, toward the other hand at the finish.
        m.handle(f"handle_{tag}", grip_c, tuple(bu), tuple(bn), 0.017, glen, "neutral", node=n)
        # Counter-arm with the horn, 30° behind the handle about the axle.
        back = (out * math.cos(math.radians(30)) - bn * math.sin(math.radians(30))).normalized()
        cend = hub + back * 0.30 - bu * 0.02
        m.beam(hub - bu * 0.02, cend, 0.05, 0.045, node=n, up=tuple(bu))
        _horn(m, n, cend + bu * 0.03, tuple(bu), tag, length=0.17)
        # Axle direction for a closing turn: arm_L closes turning negatively about +bu, arm_R positively. The handles
        # meet over the chest at about 108°, past plumb over their own hubs.
        m.pivot(n, hub, tuple(bu), *((-115, 25) if sx > 0 else (-25, 115)), node=n)
    m.params.update({"seatTopY": seat_top, "inclineDeg": INCLINE_DEG, "armRadius": radius, "shoulder": [round(v, 4) for v in INCLINE_SHOULDER]})
    return m


# ---------------------------------------------------------------------------
# Standing pec fly
# ---------------------------------------------------------------------------

# Shoulder joints of the lifter standing on the footplate with a 15° hip hinge and soft knees.
FLY_SHOULDER = Vector((0.19, 1.50, 0.02))


def standing_pec_fly():
    m = Machine(
        "standing-pec-fly",
        "Standing Pec Fly",
        facing="Lifter stands on the footplate facing the machine (+Z), shoulders in line with the arms' axles, and "
        "sweeps the handles down and in from shoulder height to in front of the hips.",
        notes="`arm_L/R` turn about axles along Z in front of the shoulders: `sweepDeg` 0 holds the arms level out to "
        "the sides, about 105 brings the handles together low in front. arm_L lowers turning negatively about +Z.",
    )
    m.box((0, PLATE_TOP / 2 + 0.006, 0.0), (0.70, PLATE_TOP - 0.012, 0.50), "mat_frame", bevel=0.006, part="footplate_box")
    m.box((0, PLATE_TOP - 0.002, 0.0), (0.66, 0.004, 0.46), "mat_tread", bevel=0.001)
    m.footplate("footplate", (0, PLATE_TOP, 0.0), (0, 1, 0), (0, 0, 1), 0.66, -0.23, 0.23)
    for x, z in ((0.32, -0.23), (-0.32, -0.23)):
        A.floor_foot(m, x, z, 0.06, 0.06, 0.006)
    hz = 0.48
    tower_z = 1.05
    A.floor_beam_z(m, 0, 0.20, tower_z, w=0.09, feet=False)
    travel, _ = A.stack_tower(m, 0, tower_z, -1, "stack", height=2.0, plates=15, part="stack_tower")
    # A column in front of the lifter carries both hubs on a cross head at shoulder height.
    col_z = hz + 0.12
    m.beam((0, 0.07, col_z), (0, FLY_SHOULDER.y + 0.20, col_z), 0.10, 0.10, up=(0, 0, 1), part="column")
    m.beam((0, FLY_SHOULDER.y + 0.15, col_z), (0, 2.03, tower_z - 0.15), 0.08, 0.08)
    m.beam((-0.30, 0.042, col_z), (0.30, 0.042, col_z), 0.07, 0.06)
    for x in (0.30, -0.30):
        A.floor_foot(m, x, col_z, 0.07, 0.08)
    m.beam((-0.26, FLY_SHOULDER.y, col_z - 0.02), (0.26, FLY_SHOULDER.y, col_z - 0.02), 0.08, 0.08, part="cross_head")
    radius = 0.62
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        hub = Vector((sx * FLY_SHOULDER.x, FLY_SHOULDER.y, hz))
        m.node(n, hub)
        m.tube(hub, Vector((hub.x, hub.y, col_z - 0.02)), 0.02, "mat_chrome", None, 14)
        m.disc(hub, Z, 0.065, 0.05, "mat_frame", n, 28, chamfer=0.005)
        m.disc(hub - Z * 0.031, Z, 0.026, 0.012, "mat_accent", n, 20)
        end = hub + X * sx * radius
        m.beam(hub, end, 0.05, 0.05, node=n, up=(0, 0, 1))
        # Handle runs back from the arm's end toward the lifter.
        g0 = Vector((end.x, end.y, hz - 0.08))
        g1 = Vector((end.x, end.y, hz - 0.30))
        m.beam(end + Z * 0.02, g0 + Z * 0.01, 0.04, 0.04, node=n, up=(1, 0, 0))
        _grip(m, n, g0, g1)
        m.handle(f"handle_{tag}", (g0 + g1) / 2, (0, 0, -1), (0, -1, 0), 0.016, (g0 - g1).length, "press", node=n)
        m.pivot(n, hub, (0, 0, 1), *((-115, 30) if sx > 0 else (-30, 115)), node=n)
        _cable(m, [(hub.x, hub.y + 0.06, col_z + 0.04), (sx * 0.06, 1.95, tower_z - 0.30), (0, 1.95, tower_z)])
    m.params.update({"footplateY": PLATE_TOP, "armRadius": radius, "stackTravel": travel, "shoulder": [round(v, 4) for v in FLY_SHOULDER]})
    return m


# ---------------------------------------------------------------------------
# Reclined (incline bench) press: the backrest 40° above the floor, the press straight up in the room
# ---------------------------------------------------------------------------


def _incline_bench_press(mid, name, plate, grip):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z and lies back on the 40° backrest; the handles start over his chest and press "
        "straight up from axles low behind his head.",
        notes="`arm_L/R` turn about world X at the low rear axles; negative X rotation lifts the handles. The press "
        "runs within 10° of plumb.",
    )
    seat_top = 0.44
    _seat(m, seat_top, 0.0, 0.32, width=0.36, post_z=0.18, travel=(-0.06, 0.10))
    a = math.radians(INCLINE_DEG)
    bu, bn = _back_pad(m, (0, seat_top + 0.01, -0.02), INCLINE_DEG, 0.86, width=0.30)
    under = Vector((0, seat_top + 0.01, -0.02)) + bu * 0.55 - bn * 0.12
    m.beam((0, 0.07, under.z), under, 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam(Vector((0, seat_top + 0.01, -0.02)) - bn * 0.12, under + bu * 0.28, 0.06, 0.05, up=(1, 0, 0))
    # The handles rest over the middle of the chest of the lifter lying on the 40° pad, 0.16 m up the trunk from the
    # shoulders' level line toward the hips, 0.34 m off the pad.
    s = INCLINE_SHOULDER
    chest = Vector((0, s.y, s.z)) - bu * 0.17 + bn * 0.10
    hy, hz = chest.y + 0.24, chest.z + 0.02
    px, py, pz = 0.44, 0.92, -1.02
    ux = px + 0.08
    rear = pz - (0.25 if plate else 0.40)
    for sx, tag in SIDES:
        A.floor_beam_z(m, sx * ux, rear, 0.90, w=0.075)
        m.beam((sx * ux, 0.07, pz), (sx * ux, py + 0.05, pz), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((sx * ux, 0.07, pz + 0.40), (sx * ux, py * 0.6, pz + 0.04), 0.05, 0.05, up=(1, 0, 0))
        m.beam((sx * ux, py + 0.05, pz), (sx * (px + 0.02), py + 0.05, pz), 0.06, 0.06)
    m.beam((-ux, 0.042, 0.90), (ux, 0.042, 0.90), 0.07, 0.06)
    m.beam((-ux, 0.042, rear), (ux, 0.042, rear), 0.07, 0.06)
    A.floor_beam_z(m, 0, rear, 0.30, w=0.09, feet=False)
    m.beam((-ux, py + 0.12, pz), (ux, py + 0.12, pz), 0.07, 0.07, part="top_bar")
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        pivot = Vector((sx * px, py, pz))
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0))
        if grip == "overhand":
            mount = Vector((sx * px, hy + 0.02, hz))
            m.beam(pivot, mount, 0.07, 0.05, node=n, up=(1, 0, 0))
            g0 = Vector((sx * (px - 0.03), hy, hz))
            g1 = Vector((sx * 0.18, hy, hz))
            m.tube(Vector((sx * (px + 0.01), hy, hz)), g0, 0.013, "mat_chrome", n, 12)
            _grip(m, n, g0, g1)
            m.handle(f"handle_{tag}", (g0 + g1) / 2, (1, 0, 0), (0, 0.5, 0.87), 0.016, (g0 - g1).length, "press", node=n)
        else:
            gx = 0.25
            along = bu
            g0 = Vector((sx * gx, hy, hz)) - along * 0.08
            g1 = Vector((sx * gx, hy, hz)) + along * 0.08
            mount = Vector((sx * px, g1.y + 0.03, g1.z))
            m.beam(pivot, mount, 0.07, 0.05, node=n, up=(1, 0, 0))
            m.beam(mount, Vector((sx * (gx - 0.02), g1.y + 0.03, g1.z)), 0.04, 0.04, node=n)
            m.beam(Vector((sx * gx, g1.y + 0.03, g1.z)), g1, 0.03, 0.03, node=n, up=(1, 0, 0))
            _grip(m, n, g1, g0)
            m.handle(f"handle_{tag}", Vector((sx * gx, hy, hz)), tuple(along), (-sx * 0.87, 0.5, 0), 0.016, 0.16, "neutral", node=n)
        if plate:
            _horn(m, n, pivot.lerp(mount, 0.40) + Vector((sx * 0.035, 0, 0)), (sx, 0, 0), tag)
        else:
            m.beam(pivot, pivot + Vector((0, 0.12, -0.10)), 0.05, 0.04, node=n, up=(1, 0, 0))
        m.box(Vector((sx * (px + 0.03), py - 0.12, pz + 0.10)), (0.05, 0.04, 0.05), "mat_rubber", bevel=0.004)
        m.pivot(n, pivot, (1, 0, 0), -40, 8, node=n)
    if not plate:
        tz = rear - 0.18
        travel, _ = A.stack_tower(m, 0, tz, 1, "stack", height=1.50, plates=14, part="stack_tower")
        for sx in (1, -1):
            _cable(m, [(sx * px, py + 0.12, pz - 0.10), (sx * 0.10, 1.40, tz + 0.10), (0, 1.48, tz)])
        m.params["stackTravel"] = travel
    m.params.update({"seatTopY": seat_top, "inclineDeg": INCLINE_DEG, "handleY": hy, "armRadius": (Vector((px, hy, hz)) - Vector((px, py, pz))).length})
    return m


def incline_bench_press_machine():
    return _incline_bench_press("incline-bench-press-machine", "Plate-Loaded Incline Bench Press", plate=True, grip="overhand")


def pin_loaded_incline_bench_press():
    return _incline_bench_press("pin-loaded-incline-bench-press", "Pin-Loaded Incline Bench Press", plate=False, grip="overhand")


def pin_loaded_incline_bench_press_neutral():
    return _incline_bench_press("pin-loaded-incline-bench-press-neutral", "Pin-Loaded Incline Bench Press, Parallel Grips", plate=False, grip="neutral")


# ---------------------------------------------------------------------------
# Tall back pad (standing back-supported curl)
# ---------------------------------------------------------------------------


def tall_back_pad():
    m = Machine(
        "tall-back-pad",
        "Tall Back Pad Stand",
        facing="Lifter stands facing +Z with his upper back and the backs of his upper arms on the pad, feet 15-25 cm "
        "in front of its base.",
        notes="A preacher stand tall enough for a standing lifter: the pad face leans back 10°, its top at 1.45 m.",
    )
    lean = math.radians(10)
    up = Vector((0, math.cos(lean), -math.sin(lean)))
    nrm = Vector((0, math.sin(lean), math.cos(lean)))
    top = Vector((0, 1.45, -0.05))
    # The pad covers the triceps' span, 1.05-1.45 m: lower, it meets the hips and the hanging dumbbells.
    h, w, t = 0.40, 0.50, 0.08
    c = top - up * (h / 2) - nrm * (t / 2)
    m.pad(c, (w, t, h), rot=frame_quat(up, nrm), radius=0.03, part="back_pad")
    m.box(c - nrm * (t / 2 + 0.006), (w - 0.08, 0.012, h - 0.04), "mat_frame", rot=frame_quat(up, nrm), bevel=0.002)
    m.surface("back", top - up * 0.20, nrm, up)
    post = c - nrm * (t / 2 + 0.06)
    m.beam((0, 0.07, post.z - 0.02), post + up * 0.12, 0.08, 0.08, up=(0, 0, 1), part="post")
    m.beam(post - up * 0.12, post - up * 0.12 + nrm * 0.05, 0.05, 0.05)
    m.beam(post + up * 0.12, post + up * 0.12 + nrm * 0.05, 0.05, 0.05)
    # An open U: side rails wide of the feet carry the base forward, so the lifter stands between them.
    A.floor_beam_z(m, 0, post.z - 0.40, post.z + 0.02, w=0.09, feet=False)
    m.beam((-0.34, 0.042, post.z - 0.40), (0.34, 0.042, post.z - 0.40), 0.07, 0.06)
    for x in (0.34, -0.34):
        A.floor_beam_z(m, x, post.z - 0.40, post.z + 0.34, w=0.07)
    A.pop_pin(m, (0, 0.80, post.z - 0.04), (0, 0, -1))
    m.params.update({"padTopY": top.y, "padLeanDeg": 10, "padWidth": w})
    return m


# ---------------------------------------------------------------------------
# Fat-grip dumbbell
# ---------------------------------------------------------------------------


def prop_dumbbell_fat():
    """`prop-dumbbell` with a 57 mm (2.25 in) rubber sleeve over its handle, as a Fat Gripz-style grip makes it."""
    m = Machine("prop-dumbbell-fat", "Hex Dumbbell with Fat Grip", kind="prop", facing="Handle along X through the origin; hex heads rest flat.", notes="Modeled at 22.5 kg; the sleeve is 57 mm across.")
    kg = 22.5
    head_r = 0.045 + 0.0016 * kg
    head_t = 0.04 + 0.0025 * kg
    handle = 0.13
    off = handle / 2 + head_t / 2
    r = 0.0285
    m.params.update({"kg": kg, "handleLength": handle, "headRadius": head_r, "headThickness": head_t, "gripRadius": r})
    m.tube((-off, 0, 0), (off, 0, 0), 0.012, "mat_chrome", None, 18)
    m.tube((-handle / 2 + 0.004, 0, 0), (handle / 2 - 0.004, 0, 0), r, "mat_grip", None, 28, chamfer=0.006, part="handle")
    for s, tag in ((1, "L"), (-1, "R")):
        c = Vector((s * off, 0, 0))
        hex_r = head_r / math.cos(math.pi / 6)
        prof = [(0, -head_t / 2), (hex_r - 0.006, -head_t / 2), (hex_r, -head_t / 2 + 0.006), (hex_r, head_t / 2 - 0.006), (hex_r - 0.006, head_t / 2), (0, head_t / 2)]
        m.revolve(c, (s, 0, 0), prof, "mat_rubber", None, 6)
        m.disc(c + Vector((s * (head_t / 2 + 0.002), 0, 0)), (1, 0, 0), 0.03, 0.004, "mat_chrome", None, 24)
        m.collider(f"head_{tag}", "cylinder", (head_r, head_t, 0), c, mat="mat_plate")
    m.handle("grip", (0, 0, 0), (1, 0, 0), (0, -1, 0), r, handle - 0.008, "bar")
    return m


MACHINES = [
    lying_chest_press,
    lying_chest_press_neutral,
    plate_loaded_lying_chest_press,
    plate_loaded_lying_chest_press_neutral,
    lying_decline_press,
    standing_chest_press,
    standing_chest_press_neutral,
    seated_decline_press,
    plate_loaded_seated_decline_press,
    viking_press,
    incline_fly_machine,
    standing_pec_fly,
    incline_bench_press_machine,
    pin_loaded_incline_bench_press,
    pin_loaded_incline_bench_press_neutral,
    tall_back_pad,
]
PROPS = [prop_dumbbell_fat]
