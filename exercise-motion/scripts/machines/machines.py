"""Canonical Tier-1 machines.

Coordinates are glTF space in meters: +Y up, floor at y = 0, centered on x = 0, and the
lifter's primary stance faces +Z (their left is +X). Every articulated node's pivot is
where its hinge or slide reference sits, with identity rotation, so a TypeScript
`rotOffset: [a, 0, 0]` turns it about world X and `posOffset` slides it in machine space.
"""

import math

from mathutils import Vector

import assemblies as A
from lib import Machine, frame_quat, quat_from_to
from lever_machines import LEVER_MACHINES, _seat

S2 = math.sqrt(0.5)


# ---------------------------------------------------------------------------
# 1. Adjustable bench
# ---------------------------------------------------------------------------


def adjustable_bench():
    m = Machine(
        "adjustable-bench",
        "Adjustable Bench",
        facing="Lies or sits along Z: seat toward +Z, backrest toward -Z (head end).",
        notes="Flat 0°, incline 15–60°, upright 75–85°; seat tilts 0–20°. Covers flat, incline, seated, and bench-supported rows.",
    )
    hinge = Vector((0, 0.375, 0.0))
    top = 0.445
    pad_t = 0.07
    m.params.update({"seatTopY": top, "hinge": list(hinge), "padThickness": pad_t, "strutLength": 0.40, "ladderY": 0.31})

    # Static chassis.
    spine_y = 0.26
    m.beam((0, spine_y, -0.76), (0, spine_y, 0.5), 0.08, 0.05, part="spine")
    m.beam((0, 0.012 + 0.03, -0.70), (0, spine_y - 0.025, -0.70), 0.06, 0.06, part="leg_rear", up=(0, 0, 1))
    m.beam((0, 0.012 + 0.03, 0.45), (0, spine_y - 0.025, 0.45), 0.06, 0.06, part="leg_front", up=(0, 0, 1))
    m.beam((-0.26, 0.042, -0.70), (0.26, 0.042, -0.70), 0.07, 0.06, part="foot_rear")
    m.beam((-0.20, 0.042, 0.45), (0.20, 0.042, 0.45), 0.07, 0.06, part="foot_front")
    for x in (0.26, -0.26):
        A.floor_foot(m, x, -0.70, 0.07, 0.08)
    for x in (0.215, -0.215):
        m.disc((x * 1.12, 0.045, 0.45), (1, 0, 0), 0.045, 0.03, "mat_rubber", segments=24, chamfer=0.006)
    m.box((0, 0.006, 0.45), (0.06, 0.012, 0.06), "mat_rubber", bevel=0.002)
    # Rear carry handle.
    m.sweep([(0, spine_y, -0.75), (0, spine_y + 0.02, -0.82), (0, spine_y + 0.12, -0.86)], 0.016, "mat_grip", fillet=0.04)
    # Ladder (backrest stops) on top of the spine.
    m.box((0, 0.296, -0.48), (0.1, 0.022, 0.40), "mat_frame", bevel=0.003)
    for k in range(7):
        m.box((0, 0.31, -0.66 + k * 0.06), (0.1, 0.012, 0.012), "mat_chrome", bevel=0.002)
    # Hinge bracket and knuckle.
    for s in (1, -1):
        m.box((s * 0.05, 0.32, 0.0), (0.012, 0.13, 0.09), "mat_frame", bevel=0.003)
    m.tube((-0.075, hinge.y, 0), (0.075, hinge.y, 0), 0.016, "mat_chrome", None, 16)
    # Seat height post sleeve.
    m.box((0, 0.31, 0.30), (0.055, 0.07, 0.055), "mat_frame", bevel=0.004)
    A.pop_pin(m, (0, 0.31, 0.3275), (0, 0, 1))

    # Backrest: pivots about world X at the hinge; +angle raises the head end.
    m.node("backrest", hinge)
    back_len = 0.86
    m.pad((0, top - pad_t / 2, -0.015 - back_len / 2), (0.29, pad_t, back_len), node="backrest", part="back_pad")
    m.box((0, 0.369, -0.015 - back_len / 2), (0.25, 0.012, back_len - 0.04), "mat_frame", node="backrest", bevel=0.002)
    m.beam((0, 0.345, -0.03), (0, 0.345, -0.80), 0.06, 0.035, node="backrest")
    m.surface("back", (0, top, -0.015), (0, 1, 0), (0, 0, -1), node="backrest")
    m.pivot("backrest", hinge, (1, 0, 0), 0, 85, node="backrest")

    # Strut: hangs from the backrest, its foot rides the ladder. Bind lies flat toward -Z.
    strut_pivot = Vector((0, 0.33, -0.25))
    m.node("back_strut", strut_pivot, parent="backrest")
    for s in (1, -1):
        m.box((s * 0.045, 0.33, -0.25 - 0.20), (0.012, 0.03, 0.42), "mat_chrome", node="back_strut", bevel=0.004)
    m.tube((-0.06, 0.33, -0.65), (0.06, 0.33, -0.65), 0.009, "mat_chrome", "back_strut", 12)
    m.tube((-0.06, 0.33, -0.25), (0.06, 0.33, -0.25), 0.01, "mat_chrome", "back_strut", 12)
    m.point("strut_foot", (0, 0.33, -0.65), node="back_strut")

    # Seat: pivots about its rear edge; negative X rotation lifts the knee end.
    seat_pivot = Vector((0, 0.375, 0.025))
    m.node("seat", seat_pivot)
    seat_len = 0.36
    m.pad((0, top - pad_t / 2, 0.025 + seat_len / 2), (0.30, pad_t, seat_len), node="seat", part="seat_pad")
    m.box((0, 0.369, 0.025 + seat_len / 2), (0.26, 0.012, seat_len - 0.04), "mat_frame", node="seat", bevel=0.002)
    m.box((0, 0.34, 0.30), (0.04, 0.05, 0.04), "mat_chrome", node="seat", bevel=0.004)
    m.surface("seat", (0, top, 0.025), (0, 1, 0), (0, 0, 1), node="seat")
    m.pivot("seat", seat_pivot, (1, 0, 0), -20, 0, node="seat")

    # Faces and edges the lifter uses besides the tops: the backrest's head end (the top edge a hand braces on with the
    # back upright), its long sides (shoulder blades on a hip thrust, hands on bench dips, the bench turned across), its
    # underside (the chest on a Scott curl over the upright back), and the seat's front and sides.
    back_mid = -0.015 - back_len / 2
    m.surface("back_head", (0, top - pad_t / 2, -0.015 - back_len), (0, 0, -1), (0, 1, 0), node="backrest")
    # Placed under the frame's centre beam, so it snaps to the steel the chest meets rather than the pad above it.
    m.surface("back_under", (0, 0.32, back_mid), (0, -1, 0), (0, 0, -1), node="backrest")
    seat_mid = 0.025 + seat_len / 2
    m.surface("seat_front", (0, top - pad_t / 2, 0.025 + seat_len), (0, 0, 1), (0, 1, 0), node="seat")
    for s, tag in ((1, "L"), (-1, "R")):
        m.surface(f"back_side_{tag}", (s * 0.145, top - pad_t / 2, back_mid), (s, 0, 0), (0, 0, -1), node="backrest")
        m.surface(f"seat_side_{tag}", (s * 0.15, top - pad_t / 2, seat_mid), (s, 0, 0), (0, 0, 1), node="seat")
    # Where the floor holds the frame up: the front foot bar (and what lifts it for a slight decline) and the rear one.
    m.point("foot_front", (0, 0.0, 0.45))
    m.point("foot_rear", (0, 0.0, -0.70))
    m.point("tip_rear", (0, 0.0, -0.74))
    m.params.update({"backLength": back_len, "seatLength": seat_len, "padWidth": 0.29})
    return m


# ---------------------------------------------------------------------------
# 2. Power rack
# ---------------------------------------------------------------------------


def power_rack():
    m = Machine(
        "power-rack",
        "Power Rack",
        facing="Lifter stands inside facing +Z; J-hooks on the front uprights' inner face, safeties run front to back.",
        notes="Also stands in for half racks and squat stands.",
    )
    ux, uz, h = 0.60, 0.45, 2.30
    t = A.TUBE
    hook_y, safety_y = 1.30, 0.70
    m.params.update({"uprightX": ux, "depthZ": uz, "height": h, "hookY": hook_y, "safetyY": safety_y, "hookLip": 0.052})
    for sx, tag in ((1, "L"), (-1, "R")):
        for sz, fb in ((1, "front"), (-1, "back")):
            A.post(m, sx * ux, sz * uz, 0.072, h - t, part=f"upright_{fb}_{tag}")
            # Hole pattern on the inner and front faces.
            for k in range(30):
                y = 0.36 + k * 0.05
                m.box((sx * (ux - t / 2 - 0.0004), y, sz * uz), (0.0012, 0.022, 0.022), "mat_rubber", bevel=0.0)
                m.box((sx * ux, y, sz * (uz + t / 2 + 0.0004)), (0.022, 0.022, 0.0012), "mat_rubber", bevel=0.0)
        A.floor_beam_z(m, sx * ux, -0.66, 0.66, h=0.06, w=t)
        m.beam((sx * ux, h - t / 2, -uz - t / 2), (sx * ux, h - t / 2, uz + t / 2), t, t, part=f"top_side_{tag}")
    m.beam((-ux, 0.042, -uz), (ux, 0.042, -uz), t, 0.06, part="base_back")
    m.beam((-ux - t / 2, h - t / 2, -uz), (ux + t / 2, h - t / 2, -uz), t, t, part="top_back")
    m.beam((-ux - t / 2, h - t / 2, uz), (ux + t / 2, h - t / 2, uz), t, t, part="top_front")

    # Pull-up bar on forward brackets.
    bar_y, bar_z = h - 0.09, uz + 0.14
    m.node("pullup_bar", (0, bar_y, bar_z))
    for sx in (1, -1):
        m.box((sx * ux, bar_y + 0.01, uz + 0.08), (0.06, 0.08, 0.16), "mat_frame", node="pullup_bar", bevel=0.006)
    m.tube((-ux - 0.04, bar_y, bar_z), (ux + 0.04, bar_y, bar_z), 0.016, "mat_chrome", "pullup_bar", 20, part="pullup_bar")
    for sx in (1, -1):
        m.tube((sx * 0.12, bar_y, bar_z), (sx * 0.52, bar_y, bar_z), 0.0168, "mat_grip", "pullup_bar", 20)
    m.handle("pullup", (0, bar_y, bar_z), (1, 0, 0), (0, 0, 1), 0.016, 1.04, "hang")

    # J-hooks on the front uprights' rear face.
    face_z = uz - t / 2
    for sx, tag in ((1, "L"), (-1, "R")):
        n = f"jhook_{tag}"
        cradle = Vector((sx * ux, hook_y, face_z - 0.06))
        m.node(n, cradle)
        m.box((sx * ux, hook_y + 0.01, face_z - 0.006), (0.075, 0.16, 0.012), "mat_frame", node=n, bevel=0.003)
        m.box((sx * ux, hook_y - 0.012, face_z - 0.05), (0.06, 0.016, 0.09), "mat_frame", node=n, bevel=0.004)
        m.box((sx * ux, hook_y - 0.002, face_z - 0.05), (0.056, 0.004, 0.082), "mat_rubber", node=n, bevel=0.001)
        m.box((sx * ux, hook_y + 0.022, face_z - 0.098), (0.06, 0.06, 0.012), "mat_frame", node=n, bevel=0.004)
        # The lip a walked-out bar must clear: it stands hookLip above the cradle.
        m.collider(f"jhook_lip_{tag}", "box", (0.06, 0.06, 0.012), (sx * ux, hook_y + 0.022, face_z - 0.098), node=n)
        A.pop_pin(m, (sx * (ux + t / 2), hook_y + 0.05, face_z + t / 2), (sx, 0, 0), node=n, knob=0.012)
        m.collider(f"jhook_{tag}", "box", (0.06, 0.03, 0.10), (sx * ux, hook_y - 0.015, face_z - 0.05), node=n)
        m.hook(f"jhook_{tag}", cradle, node=n)
        m.rail(f"jhook_{tag}", cradle, (0, 1, 0), 0.35 - hook_y, 1.85 - hook_y, node=n)

    # Pin-pipe safeties spanning front to back, just inside the uprights.
    for sx, tag in ((1, "L"), (-1, "R")):
        n = f"safety_{tag}"
        sxp = sx * (ux - t / 2 - 0.028)
        m.node(n, (sxp, safety_y, 0))
        m.box((sxp, safety_y - 0.025, 0), (0.05, 0.05, 2 * uz + 0.16), "mat_frame", node=n, bevel=0.006)
        m.box((sxp, safety_y - 0.002, 0), (0.046, 0.004, 2 * uz - 0.1), "mat_rubber", node=n, bevel=0.001)
        for sz in (1, -1):
            m.tube((sxp, safety_y - 0.025, sz * (uz + t / 2 + 0.005)), (sxp, safety_y - 0.025, sz * (uz + t / 2 + 0.04)), 0.011, "mat_chrome", n, 12)
        m.collider(f"safety_{tag}", "box", (0.05, 0.05, 2 * uz - 0.08), (sxp, safety_y - 0.025, 0), node=n)
        m.hook(f"safety_{tag}", (sxp, safety_y, 0), node=n)
        # Pin presses from the lockout need the arms above the head: 2.0 m stays under the 2.225 m top crossmembers.
        m.rail(f"safety_{tag}", (sxp, safety_y, 0), (0, 1, 0), 0.2 - safety_y, 2.0 - safety_y, node=n)

    # Band pegs: one off each upright's outer face and one off each side base rail at mid-depth, 0.10 m up, so a band
    # from a peg runs straight up to a bar's sleeve outside the uprights.
    peg_y, peg_len, out = 0.10, 0.10, ux + t / 2
    for sx, tag in ((1, "L"), (-1, "R")):
        for sz, fb in ((1, "F"), (-1, "B"), (0, "C")):
            z = sz * uz
            if sz == 0:
                m.box((sx * (out + 0.02), 0.072 + 0.025, 0), (0.04, 0.05, 0.06), "mat_frame", bevel=0.004)
                base = out + 0.04
            else:
                base = out
            m.tube((sx * base, peg_y, z), (sx * (out + peg_len), peg_y, z), 0.0125, "mat_chrome", None, 14)
            m.disc((sx * (out + peg_len + 0.004), peg_y, z), (1, 0, 0), 0.02, 0.008, "mat_accent", None, 18, chamfer=0.002)
            m.point(f"bandPeg_{fb}_{tag}", (sx * (out + peg_len - 0.02), peg_y, z))
    # Upright faces for a hand braced on the rack or a band girth-hitched round a post, origin at 1.2 m: the front
    # posts' front faces, the rear posts' back faces, and every post's face toward the inside of the rack.
    for sx, tag in ((1, "L"), (-1, "R")):
        m.surface(f"post_front_{tag}", (sx * ux, 1.2, uz + t / 2), (0, 0, 1), (0, 1, 0))
        m.surface(f"post_back_{tag}", (sx * ux, 1.2, -uz - t / 2), (0, 0, -1), (0, 1, 0))
        for sz, fb in ((1, "front"), (-1, "back")):
            m.surface(f"post_inner_{fb}_{tag}", (sx * (ux - t / 2), 1.2, sz * uz), (-sx, 0, 0), (0, 1, 0))
    m.params.update({"safetyMax": 2.0, "hookMin": 0.35, "hookMax": 1.85, "bandPegY": peg_y})
    return m


# ---------------------------------------------------------------------------
# 3. Olympic incline bench
# ---------------------------------------------------------------------------


def olympic_incline_bench():
    m = Machine(
        "olympic-incline-bench",
        "Olympic Incline Bench",
        facing="Lifter sits facing +Z, back on the 45° pad rising toward -Z; bar racks over the face on cradles reaching forward from posts behind the head.",
        notes="Fixed 45° press station with head-height backrest, open floor for the feet, cradles adjustable 1.15–1.60 m and spotter catch arms under the chest.",
    )
    # The seat's front edge carries the thighs, and with a vertical shank a 1.78 m lifter's thighs clear only about
    # 0.46 m there: the first build's 0.50 m seat tilted 10° left the heels 4 cm off the floor.
    seat_top = 0.42
    hinge = Vector((0, seat_top, -0.02))
    a = math.radians(45)
    up = Vector((0, math.sin(a), -math.cos(a)))
    nrm = Vector((0, math.cos(a), math.sin(a)))
    back_len = 0.84
    pad_t = 0.07
    m.params.update({"seatTopY": seat_top, "backAngleDeg": 45})
    # Seat tilted 6° up toward the knees.
    st = math.radians(6)
    seat_up = Vector((0, math.sin(st), math.cos(st)))
    seat_n = Vector((0, math.cos(st), -math.sin(st)))
    seat_len = 0.34
    seat_c = hinge + Vector((0, 0, 0.02)) + seat_up * (seat_len / 2) - seat_n * (pad_t / 2)
    m.pad(seat_c, (0.32, pad_t, seat_len), rot=frame_quat(seat_up, seat_n), part="seat_pad")
    m.surface("seat", hinge + Vector((0, 0, 0.02)), seat_n, seat_up)
    back_c = hinge + up * (back_len / 2 + 0.01) - nrm * (pad_t / 2)
    m.pad(back_c, (0.30, pad_t, back_len), rot=frame_quat(up, nrm), part="back_pad")
    m.box(hinge + up * (back_len / 2 + 0.01) - nrm * (pad_t + 0.006), (0.26, 0.012, back_len - 0.04), "mat_frame", rot=frame_quat(up, nrm), bevel=0.002)
    m.surface("back", hinge + up * 0.01, nrm, up)

    # Chassis: center spine, seat post, back struts, rear U-base, uprights.
    m.beam((0, 0.042, -0.80), (0, 0.042, 0.34), 0.08, 0.06, part="spine")
    m.beam((-0.26, 0.042, 0.34), (0.26, 0.042, 0.34), 0.07, 0.06)
    for x in (0.26, -0.26):
        A.floor_foot(m, x, 0.34, 0.07, 0.08)
    m.beam((0, 0.07, 0.18), (0, seat_top - 0.09, 0.15), 0.07, 0.07, up=(0, 0, 1), part="seat_post")
    under = hinge + up * 0.62 - nrm * (pad_t + 0.03)
    m.beam((0, 0.07, -0.62), under, 0.07, 0.06, up=(1, 0, 0))
    m.beam((0, 0.07, -0.16), hinge + up * 0.18 - nrm * (pad_t + 0.03), 0.07, 0.06, up=(1, 0, 0))
    m.beam((0, under.y - 0.01, under.z), hinge + up * 0.18 - nrm * (pad_t + 0.03), 0.05, 0.04, up=(1, 0, 0))
    # Uprights stand behind the head, clear of the press: a lifter sitting back on the pad has his shoulders near
    # z -0.33 and touches the bar to his chest near z -0.22, so posts at z -0.62 leave the bar's whole path in front
    # of them. The cradles reach forward over the face, where the locked-out bar is set down (g11b dossier).
    ux, uzp, post_top = 0.58, -0.62, 1.72
    hook_y, cradle_z = 1.43, -0.44
    catch_y = seat_top + 0.45
    m.params.update({"hookY": hook_y, "hookMin": 1.15, "hookMax": 1.60, "hookLip": 0.02, "cradleZ": cradle_z})
    m.beam((-ux, 0.042, -0.80), (ux, 0.042, -0.80), 0.075, 0.06, part="base_rear")
    for sx, tag in ((1, "L"), (-1, "R")):
        A.floor_beam_z(m, sx * ux, -0.80, 0.10, w=0.075)
        A.post(m, sx * ux, uzp, 0.072, post_top, part=f"upright_{tag}")
        m.beam((sx * ux, 0.10, -0.22), (sx * ux, 0.80, uzp + 0.04), 0.06, 0.06, up=(1, 0, 0))
        for k in range(10):
            m.box((sx * (ux - 0.0379), 1.16 + k * 0.05, uzp), (0.0012, 0.022, 0.022), "mat_rubber", bevel=0.0)
    m.beam((-ux, post_top - 0.03, uzp), (ux, post_top - 0.03, uzp), 0.06, 0.06, part="top_cross")

    # Cradles on sliding brackets, cantilevered forward from the posts; the back lip stops the bar rolling off.
    for sx, tag in ((1, "L"), (-1, "R")):
        n = f"jhook_{tag}"
        cradle = Vector((sx * ux, hook_y, cradle_z))
        m.node(n, cradle)
        m.box((sx * ux, hook_y + 0.02, uzp + 0.0435), (0.075, 0.14, 0.012), "mat_frame", node=n, bevel=0.003)
        m.beam((sx * ux, hook_y - 0.03, uzp + 0.05), (sx * ux, hook_y - 0.03, cradle_z + 0.04), 0.05, 0.04, node=n)
        m.box((sx * ux, hook_y - 0.012, cradle_z), (0.06, 0.016, 0.10), "mat_frame", node=n, bevel=0.004)
        m.box((sx * ux, hook_y - 0.002, cradle_z), (0.056, 0.004, 0.082), "mat_rubber", node=n, bevel=0.001)
        m.box((sx * ux, hook_y + 0.022, cradle_z - 0.056), (0.06, 0.06, 0.012), "mat_frame", node=n, bevel=0.004)
        m.box((sx * ux, hook_y + 0.006, cradle_z + 0.056), (0.06, 0.028, 0.012), "mat_frame", node=n, bevel=0.004)
        A.pop_pin(m, (sx * (ux + 0.0375), hook_y + 0.05, uzp), (sx, 0, 0), node=n, knob=0.012)
        m.collider(f"jhook_{tag}", "box", (0.06, 0.03, 0.10), (sx * ux, hook_y - 0.015, cradle_z), node=n)
        m.collider(f"jhook_lip_{tag}", "box", (0.06, 0.06, 0.012), (sx * ux, hook_y + 0.022, cradle_z - 0.056), node=n)
        m.hook(f"jhook_{tag}", cradle, node=n)
        m.rail(f"jhook_{tag}", cradle, (0, 1, 0), 1.15 - hook_y, 1.60 - hook_y, node=n)
        # Spotter catch arms, 2–3 cm under the bar on the chest, reaching forward from the posts past the touch point.
        m.beam((sx * ux, catch_y, uzp + 0.0375), (sx * ux, catch_y, -0.10), 0.05, 0.05, part=f"catch_{tag}")
        m.box((sx * ux, catch_y + 0.027, (uzp + 0.0375 - 0.10) / 2 + 0.03), (0.046, 0.004, 0.40), "mat_rubber", bevel=0.001)
        m.hook(f"catch_{tag}", (sx * ux, catch_y + 0.025, -0.22))
    return m


# ---------------------------------------------------------------------------
# 4/5. Cable columns
# ---------------------------------------------------------------------------


def _cable_column(m, x, z, f, tag, height=2.24, bind_exit_y=1.20, stack_side=1, node=None):
    """One adjustable column. `f` is the Z direction the pulley faces; stack sits behind (-f). With `node`, the whole
    column rides that node (columns that slide along the frame)."""
    sfx = f"_{tag}" if tag else ""
    post_w = 0.09
    if node:
        m.node(node, (x, 0, z))
    A.post(m, x, z, 0.072, height, post_w, post_w, part=f"column{sfx}", node=node)
    m.box((x, (0.35 + height - 0.1) / 2, z + f * (post_w / 2 + 0.006)), (0.03, height - 0.45, 0.012), "mat_chrome", node=node, bevel=0.003)
    for k in range(22):
        y = 0.32 + k * 0.08
        m.box((x + 0.03, y, z + f * (post_w / 2 + 0.0006)), (0.012, 0.012, 0.0012), "mat_rubber", node=node, bevel=0.0)
    stack_z = z - f * 0.30
    A.floor_beam_z(m, x, z + f * 0.30, z - f * 0.48, w=0.08, node=node)
    travel, stack_top = A.weight_stack(m, x, stack_z, f"stack{sfx}", plates=16, width=0.25, depth=0.11, base_y=0.13, guide_top=1.98, parent=node)
    for s in (1, -1):
        A.post(m, x + s * 0.17, stack_z, 0.072, height, 0.05, 0.05, node=node)
    m.box((x, height + 0.02, (z + stack_z) / 2 - f * 0.02), (0.40, 0.05, 0.50), "mat_frame", node=node, bevel=0.01)
    m.collider(f"stack_guard{sfx}", "box", (0.40, height, 0.18), (x, height / 2, stack_z), node=node, collide=True)
    sheave_top = Vector((x, height - 0.05, z))
    A.sheave(m, sheave_top, (1, 0, 0), 0.05, node=node)
    # Static cable run: over the column sheave, back to a sheave above the stack, then down to the
    # selector rod. When the stack lifts, the lower end disappears into the rod.
    A.sheave(m, (x, height - 0.05, stack_z), (1, 0, 0), 0.04, node=node)
    m.tube((x, height - 0.005, z), (x, height - 0.005, stack_z), 0.004, "mat_cable", node, 8)
    m.tube((x, height - 0.09, stack_z), (x, stack_top + 0.06, stack_z), 0.004, "mat_cable", node, 8)

    # Carriage slides on the column front; the pulley housing swivels on it about Y.
    car = Vector((x, bind_exit_y + 0.09, z + f * (post_w / 2 + 0.035)))
    cn = f"carriage{sfx}"
    m.node(cn, car, parent=node)
    m.box(car + Vector((0, 0, -f * 0.03)), (0.13, 0.20, 0.13), "mat_frame", node=cn, bevel=0.012)
    m.box(car + Vector((0, 0.0, f * 0.037)), (0.11, 0.17, 0.008), "mat_accent", node=cn, bevel=0.003)
    A.pop_pin(m, car + Vector((stack_side * 0.065, 0.05, -f * 0.03)), (stack_side, 0, 0), node=cn)
    m.tube(car + Vector((-0.03, 0.06, f * 0.04)), car + Vector((0.03, 0.06, f * 0.04)), 0.012, "mat_grip", cn, 14)
    pn = f"pulley{sfx}"
    swivel = car + Vector((0, -0.07, f * 0.045))
    m.node(pn, swivel, parent=cn)
    m.tube(swivel + Vector((0, 0.02, 0)), swivel + Vector((0, -0.02, 0)), 0.014, "mat_chrome", pn, 14)
    sc = swivel + Vector((0, -0.03, f * 0.055))
    for s in (1, -1):
        m.box(sc + Vector((s * 0.019, 0.0, -f * 0.01)), (0.008, 0.11, 0.12), "mat_frame", node=pn, bevel=0.004)
    A.sheave(m, sc, (1, 0, 0), 0.042, 0.022, node=pn)
    exit_pt = sc + Vector((0, -0.042, f * 0.03))
    m.revolve(exit_pt + Vector((0, -0.012, 0)), (0, 1, 0), [(0, -0.018), (0.016, -0.014), (0.018, 0.0), (0.01, 0.012), (0, 0.012)], "mat_rubber", pn, 16)
    m.tube(sc + Vector((0, 0.0, f * 0.042)), exit_pt + Vector((0, -0.02, 0)), 0.0035, "mat_cable", pn, 8)
    m.point(f"exit{sfx}", exit_pt, node=pn)
    return {
        "exit": exit_pt,
        "exit_dir": (exit_pt + Vector((0, -0.02, 0)) - (sc + Vector((0, 0.0, f * 0.042)))).normalized(),
        "carriage": car,
        "travel": travel,
        "min_exit": 0.28,
        "max_exit": height - 0.30,
        "stack_top": stack_top,
    }


def dual_adjustable_pulley():
    m = Machine(
        "dual-adjustable-pulley",
        "Dual Adjustable Pulley",
        facing="Lifter stands between the columns facing +Z; pulleys face +Z and swivel toward the handle.",
        notes="One rig for crossovers, functional trainers, dual cable towers, and motorized dual cables. The columns slide along the top beam and base track from 1.60 m apart down to 0.50 m.",
    )
    hx = 0.80
    h = 2.24
    cols = {}
    for sx, tag in ((1, "L"), (-1, "R")):
        cols[tag] = _cable_column(m, sx * hx, 0.0, 1, tag, h, stack_side=sx, node=f"column_{tag}")
    # The columns hang from a top track and ride a base track, which run past the widest setting.
    track = hx + 0.25
    m.beam((-track, h + 0.085, -0.17), (track, h + 0.085, -0.17), 0.10, 0.08, part="top_beam")
    for sx in (1, -1):
        m.box((sx * (track - 0.02), (0.072 + h + 0.125) / 2, -0.17), (0.04, h + 0.125 - 0.072, 0.10), "mat_frame", bevel=0.006)
        A.floor_beam_z(m, sx * (track - 0.02), -0.48, -0.12, w=0.06)
    m.beam((-track, 0.042, -0.48), (track, 0.042, -0.48), 0.08, 0.06, part="base_rear")
    # Chin-up bar hung forward of the top track, past the carriages' reach, so the columns slide under it.
    bar_y, bar_z = h + 0.0, 0.29
    m.node("pullup_bar", (0, bar_y, bar_z))
    for sx in (1, -1):
        m.beam((sx * 0.55, h + 0.085, -0.12), (sx * 0.55, h + 0.085, bar_z), 0.05, 0.05, node="pullup_bar")
        m.beam((sx * 0.55, h + 0.06, bar_z), (sx * 0.55, bar_y - 0.01, bar_z), 0.05, 0.05, node="pullup_bar")
    m.tube((-0.62, bar_y, bar_z), (0.62, bar_y, bar_z), 0.016, "mat_chrome", "pullup_bar", 20, part="pullup_bar")
    for sx in (1, -1):
        m.tube((sx * 0.10, bar_y, bar_z), (sx * 0.50, bar_y, bar_z), 0.0168, "mat_grip", "pullup_bar", 20)
    m.handle("pullup", (0, bar_y, bar_z), (1, 0, 0), (0, 0, 1), 0.016, 1.0, "hang")
    for tag, sx in (("L", 1), ("R", -1)):
        c = cols[tag]
        m.pulley(f"pulley_{tag}", c["exit"], c["exit_dir"], node=f"pulley_{tag}", stack=f"stack_{tag}", ratio=0.5, stack_travel=c["travel"])
        m.rail(f"carriage_{tag}", c["exit"], (0, 1, 0), c["min_exit"] - c["exit"].y, c["max_exit"] - c["exit"].y, node=f"carriage_{tag}")
        m.rail(f"column_{tag}", (sx * hx, 0, 0), (sx, 0, 0), 0.25 - hx, 0.0, node=f"column_{tag}")
    m.params.update({"halfWidth": hx, "minHalfWidth": 0.25, "bindExitY": cols["L"]["exit"].y, "stackTravel": cols["L"]["travel"]})
    return m


def cable_crossover():
    m = Machine(
        "cable-crossover",
        "Cable Crossover",
        facing="Lifter stands between the stations facing +Z; pulleys face +Z and swivel toward the handle.",
        notes="Two cable stations a long wingspan apart under one frame, as in a gym crossover: cables pulled from that wide come in at a steep enough angle to pass outside the arms of a fly.",
    )
    hx = 1.70
    h = 2.40
    cols = {}
    for sx, tag in ((1, "L"), (-1, "R")):
        cols[tag] = _cable_column(m, sx * hx, 0.0, 1, tag, h, stack_side=sx)
    m.beam((-hx, h - 0.03, 0), (hx, h - 0.03, 0), 0.08, 0.08, part="top_beam")
    m.beam((-hx, 0.042, -0.48), (hx, 0.042, -0.48), 0.08, 0.06, part="base_rear")
    for tag, sx in (("L", 1), ("R", -1)):
        c = cols[tag]
        m.pulley(f"pulley_{tag}", c["exit"], c["exit_dir"], node=f"pulley_{tag}", stack=f"stack_{tag}", ratio=0.5, stack_travel=c["travel"])
        m.rail(f"carriage_{tag}", c["exit"], (0, 1, 0), c["min_exit"] - c["exit"].y, c["max_exit"] - c["exit"].y, node=f"carriage_{tag}")
    m.params.update({"halfWidth": hx, "bindExitY": cols["L"]["exit"].y, "stackTravel": cols["L"]["travel"]})
    return m


def single_cable_tower():
    m = Machine(
        "single-cable-tower",
        "Single Cable Tower",
        facing="Lifter stands at -Z facing the tower (+Z); the pulley faces -Z toward them.",
        notes="Single column with a height-adjustable swivel pulley; covers single cable machines and high/low pulleys.",
    )
    h = 2.24
    c = _cable_column(m, 0.0, -0.10, -1, "", h, stack_side=1)
    m.beam((-0.30, 0.042, 0.30), (0.30, 0.042, 0.30), 0.08, 0.06, part="base_rear")
    m.beam((-0.30, 0.042, -0.36), (0.30, 0.042, -0.36), 0.08, 0.06, part="base_front")
    for sx in (1, -1):
        A.floor_foot(m, sx * 0.30, 0.30)
        A.floor_foot(m, sx * 0.30, -0.36)
    # Grab bars on the column's sides for a free hand "grasping the station"; set back of the carriage's path.
    for sx, tag in ((1, "L"), (-1, "R")):
        for y in (1.02, 1.58):
            m.tube((sx * 0.045, y, -0.07), (sx * 0.10, y, -0.07), 0.011, "mat_chrome", None, 12)
        m.tube((sx * 0.10, 0.99, -0.07), (sx * 0.10, 1.61, -0.07), 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"upright_{tag}", (sx * 0.10, 1.30, -0.07), (0, 1, 0), (-sx, 0, 0), 0.016, 0.52, "neutral")
    m.pulley("pulley", c["exit"], c["exit_dir"], node="pulley", stack="stack", ratio=0.5, stack_travel=c["travel"])
    m.rail("carriage", c["exit"], (0, 1, 0), c["min_exit"] - c["exit"].y, c["max_exit"] - c["exit"].y, node="carriage")
    m.params.update({"bindExitY": c["exit"].y, "stackTravel": c["travel"]})
    return m


# ---------------------------------------------------------------------------
# 6. Lat pulldown
# ---------------------------------------------------------------------------


def lat_pulldown():
    m = Machine(
        "lat-pulldown",
        "Lat Pulldown",
        facing="Lifter sits facing +Z toward the column, knees under the thigh rollers; cable drops from the boom above the head.",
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
    # Column with the stack.
    col_z = 0.50
    travel, stack_top = A.stack_tower(m, 0, col_z, -1, "stack", height=2.10, plates=15, part="column")
    # The cable drops about a hand's breadth in front of the seated lifter's hips, as on the machine in the catalog's
    # photos, so arms reaching overhead meet a cable that hangs plumb over the hips and pulls nothing forward.
    pulley_z = -0.26
    m.beam((0, 2.17, col_z + 0.12), (0, 2.17, pulley_z - 0.04), 0.09, 0.09, part="boom")
    m.beam((0, 1.55, col_z - 0.13), (0, 2.12, col_z - 0.13), 0.06, 0.06)
    A.sheave(m, (0, 2.10, col_z), (1, 0, 0), 0.05)
    A.sheave(m, (0, 2.10, pulley_z), (1, 0, 0), 0.05)
    for s in (1, -1):
        m.box((s * 0.02, 2.10, pulley_z), (0.008, 0.12, 0.12), "mat_frame", bevel=0.004)
    exit_pt = Vector((0, 2.04, pulley_z))
    m.revolve(exit_pt + Vector((0, -0.01, 0)), (0, 1, 0), [(0, -0.02), (0.018, -0.016), (0.02, 0.0), (0.012, 0.01), (0, 0.01)], "mat_rubber", None, 16)
    m.tube((0, 2.12, pulley_z), (0, 2.12, col_z), 0.004, "mat_cable", None, 8)
    m.pulley("pulley", exit_pt, (0, -1, 0), stack="stack", ratio=1.0, stack_travel=travel)

    # Thigh rollers: height-adjustable post in front of the seat.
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
    # One contact per roller, under the middle of each thigh; the rollers leave a gap on the centreline.
    for s, tag in ((1, "L"), (-1, "R")):
        m.surface(f"thigh_pad_{tag}", (s * 0.12, roll_y - 0.058, roll_z), (0, -1, 0), (0, 0, 1), node="thigh_pad")
    m.rail("thigh_pad", (0, roll_y, roll_z), (0, 1, 0), -0.10, 0.12, node="thigh_pad")
    m.params["stackTravel"] = travel
    return m


# ---------------------------------------------------------------------------
# 7. Seated cable row
# ---------------------------------------------------------------------------


def seated_cable_row():
    m = Machine(
        "seated-cable-row",
        "Seated Cable Row",
        facing="Lifter sits facing +Z with feet on the footplates; low pulley exits toward -Z between the plates.",
    )
    seat_top = 0.44
    m.params["seatTopY"] = seat_top
    # A short pad under the hips, as on the catalog's machine: a bench running on to the footplates sits under the
    # calves of a lifter whose knees are only mildly bent.
    m.pad((0, seat_top - 0.035, -0.64), (0.32, 0.07, 0.52), part="seat_pad")
    m.box((0, seat_top - 0.076, -0.64), (0.26, 0.012, 0.46), "mat_frame", bevel=0.002)
    m.surface("seat", (0, seat_top, -0.80), (0, 1, 0), (0, 0, 1))
    for z in (-0.80, -0.48):
        m.beam((0, 0.07, z), (0, seat_top - 0.08, z), 0.07, 0.07, up=(0, 0, 1))
    A.floor_beam_z(m, 0, -0.95, 0.85, w=0.10)
    m.beam((-0.28, 0.042, -0.90), (0.28, 0.042, -0.90), 0.07, 0.06)
    for x in (0.28, -0.28):
        A.floor_foot(m, x, -0.90, 0.07, 0.08)
    # Footplates angled 20° back from vertical, toward the lifter.
    tilt = math.radians(20)
    fn = Vector((0, math.sin(tilt), -math.cos(tilt)))
    fu = Vector((0, math.cos(tilt), math.sin(tilt)))
    m.beam((0, 0.07, 0.30), (0, 0.24, 0.30), 0.06, 0.06, up=(0, 0, 1))
    m.beam((-0.26, 0.24, 0.32), (0.26, 0.24, 0.32), 0.05, 0.05)
    for sx, tag in ((1, "L"), (-1, "R")):
        c = Vector((sx * 0.15, 0.30, 0.30))
        m.box(c, (0.17, 0.30, 0.02), "mat_frame", rot=frame_quat(-fn, fu), bevel=0.005, part=f"footplate_{tag}")
        m.box(c + fn * 0.012, (0.15, 0.28, 0.004), "mat_tread", rot=frame_quat(-fn, fu), bevel=0.001)
        m.box(c - fu * 0.15 + fn * 0.03, (0.17, 0.02, 0.06), "mat_frame", rot=frame_quat(-fn, fu), bevel=0.004)
        bottom = c - fu * 0.15 + fn * 0.012
        m.footplate(f"foot_{tag}", bottom, fn, fu, 0.15, 0.0, 0.30)
    col_z = 0.70
    travel, _ = A.stack_tower(m, 0, col_z, -1, "stack", height=1.60, plates=15, part="column")
    exit_pt = Vector((0, 0.60, 0.50))
    A.sheave(m, (0, 0.62, 0.53), (1, 0, 0), 0.045)
    for s in (1, -1):
        m.box((s * 0.02, 0.62, 0.53), (0.008, 0.11, 0.11), "mat_frame", bevel=0.004)
    m.beam((0, 0.07, 0.56), (0, 0.58, 0.56), 0.05, 0.05, up=(0, 0, 1))
    m.revolve(exit_pt, (0, 0, -1), [(0, -0.01), (0.02, -0.01), (0.02, 0.008), (0.012, 0.016), (0, 0.016)], "mat_rubber", None, 16)
    m.pulley("pulley", exit_pt, (0, 0, -1), stack="stack", ratio=1.0, stack_travel=travel)
    m.params["stackTravel"] = travel
    return m


# ---------------------------------------------------------------------------
# 8. Smith machine
# ---------------------------------------------------------------------------


def smith_machine():
    m = Machine(
        "smith-machine",
        "Smith Machine",
        facing="Lifter stands under the bar facing +Z; the bar rides vertical rails in the plane z = 0.",
    )
    rx, px, pz, h = 0.62, 0.80, 0.36, 2.25
    bar_y = 1.30
    m.params.update({"railX": rx, "barY": bar_y, "safetyY": 0.60})
    for sx, tag in ((1, "L"), (-1, "R")):
        for sz in (1, -1):
            A.post(m, sx * px, sz * pz, 0.072, h - 0.075, part=f"post_{tag}{'f' if sz > 0 else 'b'}")
        A.floor_beam_z(m, sx * px, -0.62, 0.62, w=0.075)
        m.beam((sx * px, h - 0.0375, -pz - 0.0375), (sx * px, h - 0.0375, pz + 0.0375), 0.075, 0.075)
        # Rail brackets and rail.
        m.beam((sx * px, h - 0.09, 0), (sx * (rx - 0.03), h - 0.09, 0), 0.06, 0.05)
        m.beam((sx * px, 0.06, 0), (sx * (rx - 0.03), 0.06, 0), 0.06, 0.05)
        m.tube((sx * rx, 0.06, 0), (sx * rx, h - 0.09, 0), 0.016, "mat_chrome", None, 20, part=f"rail_{tag}")
        # Rack slot strip behind each rail.
        m.box((sx * rx, 1.17, -0.055), (0.05, 1.86, 0.012), "mat_frame", bevel=0.003)
        for k in range(16):
            m.box((sx * rx, 0.38 + k * 0.11, -0.046), (0.03, 0.012, 0.008), "mat_accent", bevel=0.001)
    m.beam((-px, h - 0.0375, pz), (px, h - 0.0375, pz), 0.075, 0.075, part="top_front")
    m.beam((-px, h - 0.0375, -pz), (px, h - 0.0375, -pz), 0.075, 0.075, part="top_back")
    m.beam((-px, 0.042, -pz), (px, 0.042, -pz), 0.075, 0.06)

    m.node("carriage", (0, bar_y, 0))
    _bar(m, "carriage", (0, bar_y, 0), shaft_half=rx - 0.045, sleeve_from=rx + 0.045, sleeve_to=rx + 0.38, knurl=True)
    for sx in (1, -1):
        m.box((sx * rx, bar_y, 0), (0.07, 0.11, 0.07), "mat_frame", node="carriage", bevel=0.01)
        m.tube((sx * rx, bar_y + 0.03, 0.035), (sx * rx, bar_y + 0.03, 0.11), 0.01, "mat_accent", "carriage", 12)
        m.box((sx * rx, bar_y + 0.03, -0.045), (0.02, 0.03, 0.03), "mat_frame", node="carriage", bevel=0.004)
    m.collider("bar", "cylinder", (0.0145, 2 * (rx - 0.045), 0), (0, bar_y, 0), quat=None, mat="mat_chrome", node="carriage")
    m.handle("bar", (0, bar_y, 0), (1, 0, 0), (0, -1, 0), 0.0145, 2 * (rx - 0.045), "bar", node="carriage")
    m.rail("carriage", (0, bar_y, 0), (0, 1, 0), 0.25 - bar_y, 2.02 - bar_y, node="carriage")
    # Plate horns: the sleeves outside the carriage blocks, for `hornPlates` to load.
    for sx, tag in ((1, "L"), (-1, "R")):
        m.point(f"horn_{tag}", (sx * (rx + 0.045 + 0.02), bar_y, 0), node="carriage")
        m.point(f"hornTip_{tag}", (sx * (rx + 0.38), bar_y, 0), node="carriage")

    for sx, tag in ((1, "L"), (-1, "R")):
        n = f"safety_{tag}"
        top = 0.60
        m.node(n, (sx * rx, top, 0))
        m.revolve((sx * rx, top - 0.07, 0), (0, 1, 0), [(0.017, 0), (0.04, 0), (0.04, 0.05), (0.036, 0.054), (0.017, 0.054)], "mat_frame", n, 24, cap_start=True, cap_end=True)
        m.revolve((sx * rx, top - 0.016, 0), (0, 1, 0), [(0.017, 0), (0.034, 0), (0.034, 0.016), (0.017, 0.016)], "mat_rubber", n, 24)
        A.pop_pin(m, (sx * (rx + 0.04), top - 0.045, 0), (sx, 0, 0), node=n, knob=0.012)
        m.hook(n, (sx * rx, top, 0), node=n)
        m.rail(n, (sx * rx, top, 0), (0, 1, 0), 0.2 - top, 1.4 - top, node=n)
    return m


def _bar(m, node, center, shaft_half, sleeve_from, sleeve_to, knurl=True, r=0.0145):
    c = Vector(center)
    m.tube(c + Vector((-shaft_half, 0, 0)), c + Vector((shaft_half, 0, 0)), r, "mat_chrome", node, 20)
    if knurl:
        for s in (1, -1):
            m.tube(c + Vector((s * 0.09, 0, 0)), c + Vector((s * (shaft_half - 0.03), 0, 0)), r + 0.0006, "mat_grip", node, 20)
    for s in (1, -1):
        m.tube(c + Vector((s * sleeve_from, 0, 0)), c + Vector((s * sleeve_to, 0, 0)), 0.025, "mat_chrome", node, 24, chamfer=0.003)
        m.disc(c + Vector((s * (sleeve_from + 0.01), 0, 0)), (1, 0, 0), 0.04, 0.02, "mat_chrome", node, 28, chamfer=0.003)


# ---------------------------------------------------------------------------
# 9. 45° leg press
# ---------------------------------------------------------------------------


def _rot_yz(p, deg):
    """A vector turned about world X; positive turns +Y toward +Z, as three's rotation does."""
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return Vector((p.x, c * p.y - s * p.z, s * p.y + c * p.z))


def leg_press_45():
    m = Machine(
        "leg-press-45",
        "45° Leg Press",
        facing="Lifter reclines facing +Z, feet on the sled's footplate; the sled rides two rails up and away at 45°.",
        notes="Sled bind is the bottom stop; travel is along `rails.sled` (0 to 0.62 m). `back` turns about world X at the seat's back edge, from 30° above level (bind, most reclined) to 50°. `stop_L/R` swing about the rails to clear the sled.",
    )
    d = Vector((0, S2, S2))
    u = Vector((0, S2, -S2))
    nrm = -d
    p0 = Vector((0, 0.86, -0.12))
    seat_j = Vector((0, 0.42, -0.42))
    st = math.radians(24)
    seat_up = Vector((0, math.sin(st), math.cos(st)))
    seat_n = Vector((0, math.cos(st), -math.sin(st)))
    # Reclined well past 45°: with the 45° rail, a 30° back leaves the hips room to bend past 120° while the knees reach
    # 90°; at 42° the canonical lifter's hips hit their end range with the knees near 78°.
    ba = math.radians(30)
    back_up = Vector((0, math.sin(ba), -math.cos(ba)))
    back_n = Vector((0, math.cos(ba), math.sin(ba)))
    pad_t = 0.075
    m.pad(seat_j + Vector((0, 0, 0.02)) + seat_up * 0.17 - seat_n * pad_t / 2, (0.42, pad_t, 0.34), rot=frame_quat(seat_up, seat_n), part="seat_pad")
    # Long enough to carry the head: a lifter holding the head up off a short pad works the neck through every rep.
    # The backrest hinges at the seat's back edge and rests on a ratchet ladder: 30° is its most reclined notch.
    m.node("back", seat_j)
    m.pad(seat_j + back_up * 0.48 - back_n * pad_t / 2, (0.42, pad_t, 0.94), node="back", rot=frame_quat(back_up, back_n), part="back_pad")
    m.box(seat_j + back_up * 0.42 - back_n * (pad_t + 0.008), (0.36, 0.014, 0.78), "mat_frame", node="back", rot=frame_quat(back_up, back_n), bevel=0.003)
    m.box(seat_j + Vector((0, 0, 0.02)) + seat_up * 0.17 - seat_n * (pad_t + 0.008), (0.36, 0.014, 0.30), "mat_frame", rot=frame_quat(seat_up, seat_n), bevel=0.003)
    m.surface("seat", seat_j + Vector((0, 0, 0.02)), seat_n, seat_up)
    m.surface("back", seat_j, back_n, back_up, node="back")
    m.pivot("back", seat_j, (1, 0, 0), 0, 20, node="back")
    # Seat frame.
    hinge = seat_j - back_n * (pad_t + 0.03)
    for sx in (1, -1):
        m.beam((sx * 0.16, 0.07, -0.30), seat_j + Vector((sx * 0.16, -pad_t - 0.03, 0.10)), 0.06, 0.06, up=(1, 0, 0))
        m.beam(seat_j + Vector((sx * 0.16, -pad_t - 0.03, 0.10)), hinge + Vector((sx * 0.16, 0, 0)), 0.05, 0.05, up=(1, 0, 0))
        m.beam(hinge + Vector((sx * 0.16, 0, 0)), hinge + back_up * 0.62 + Vector((sx * 0.16, 0, 0)), 0.05, 0.05, node="back", up=back_n)
        # The strut under the back drops onto a ladder laid along the chord of its arc, so every notch from 30° to 50°
        # lands within a centimetre of a rung.
        strut0 = hinge + back_up * 0.52 + Vector((sx * 0.16, 0, 0))
        strut1 = strut0 - back_n * 0.16
        m.beam(strut0, strut1, 0.04, 0.04, node="back", up=back_up)
        lo = strut1
        hi = seat_j + _rot_yz(strut1 - seat_j, 20)
        m.beam(lo - (hi - lo).normalized() * 0.04, hi + (hi - lo).normalized() * 0.04, 0.05, 0.03, up=back_n)
        m.beam((sx * 0.16, 0.07, -1.05), lo - Vector((0, 0.02, 0)), 0.06, 0.06, up=(1, 0, 0))
    # Side handles beside the hips, nearly upright: the forearm of a reclined lifter reaching down and forward meets them
    # square with the thumb up the handle. Fore-aft handles forced ~30° of wrist deviation and flared elbows.
    ha = math.radians(75)
    axis = Vector((0, math.sin(ha), math.cos(ha)))
    for sx, tag in ((1, "L"), (-1, "R")):
        c = Vector((sx * 0.30, 0.50, -0.36))
        lo, hi = c - axis * 0.11, c + axis * 0.11
        m.beam((sx * 0.30, 0.07, lo.z), lo - axis * 0.03, 0.045, 0.045, up=(0, 0, 1))
        m.tube(lo - axis * 0.03, hi + axis * 0.02, 0.012, "mat_chrome", None, 14)
        m.tube(lo, hi, 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", c, axis, (-sx, 0, 0), 0.016, 0.22, "neutral")

    # Base.
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.34, -1.10, 0.95, w=0.08)
    m.beam((-0.34, 0.042, -1.10), (0.34, 0.042, -1.10), 0.08, 0.06)
    m.beam((-0.34, 0.042, 0.95), (0.34, 0.042, 0.95), 0.08, 0.06)
    m.beam((-0.34, 0.042, -0.30), (0.34, 0.042, -0.30), 0.08, 0.06)

    # Rails beneath the sled path, offset along -u.
    rail_off = 0.31
    r0 = p0 + d * (0.12 - 0.14) - u * rail_off
    r1 = p0 + d * (0.12 + 0.80) - u * rail_off
    for sx, tag in ((1, "L"), (-1, "R")):
        a = r0 + Vector((sx * 0.32, 0, 0))
        b = r1 + Vector((sx * 0.32, 0, 0))
        m.tube(a, b, 0.024, "mat_chrome", None, 20, part=f"rail_{tag}")
        m.beam(a - u * 0.06, b - u * 0.06, 0.07, 0.06, up=u)
        m.beam((sx * 0.34, 0.07, b.z + 0.02), b - u * 0.08, 0.07, 0.07, up=(0, 0, 1))
        m.beam((sx * 0.34, 0.07, a.z + 0.12), a - u * 0.08 + d * 0.06, 0.07, 0.07, up=(0, 0, 1))
        m.revolve(a + d * 0.03, d, [(0.0, 0.0), (0.045, 0.0), (0.045, 0.05), (0.0, 0.05)], "mat_rubber", None, 20)
    m.beam(r1 - u * 0.08 + Vector((-0.34, 0, 0)), r1 - u * 0.08 + Vector((0.34, 0, 0)), 0.07, 0.07)

    # Sled.
    m.node("sled", p0)
    plate_c = p0 + d * 0.012
    q = frame_quat(u, nrm)
    m.box(plate_c, (0.76, 0.024, 0.62), "mat_frame", node="sled", rot=q, bevel=0.008, part="footplate")
    m.box(p0 - d * 0.0015, (0.72, 0.004, 0.58), "mat_tread", node="sled", rot=q, bevel=0.002)
    for k in range(9):
        m.box(p0 - d * 0.004 + u * (-0.26 + k * 0.065), (0.70, 0.003, 0.012), "mat_tread", node="sled", rot=q, bevel=0.001)
    body_c = p0 + d * 0.11 - u * 0.10
    m.box(body_c, (0.70, 0.16, 0.36), "mat_frame", node="sled", rot=q, bevel=0.012)
    for sx in (1, -1):
        bearing = p0 + d * 0.12 - u * rail_off + Vector((sx * 0.32, 0, 0))
        m.box(bearing, (0.08, 0.14, 0.09), "mat_frame", node="sled", rot=frame_quat(d, -u), bevel=0.01)
        m.beam(bearing + u * 0.04, body_c + Vector((sx * 0.30, 0, 0)), 0.06, 0.06, node="sled", up=(1, 0, 0))
        horn_base = body_c + Vector((sx * 0.35, 0, 0)) - u * 0.04
        m.tube(horn_base, horn_base + Vector((sx * 0.26, 0, 0)), 0.025, "mat_chrome", "sled", 22, chamfer=0.003)
        m.disc(horn_base + Vector((sx * 0.012, 0, 0)), (1, 0, 0), 0.04, 0.025, "mat_frame", "sled", 24)
    for sx, tag in ((1, "L"), (-1, "R")):
        # Release levers the lifter can reach from the seat.
        lever0 = body_c + Vector((sx * 0.35, 0, 0)) + u * 0.20
        m.tube(lever0, lever0 + Vector((sx * 0.06, 0, 0)) + u * 0.10, 0.014, "mat_grip", "sled", 14)
    m.footplate("sled", p0 - u * 0.31, nrm, u, 0.72, 0.0, 0.62, node="sled")
    m.rail("sled", p0, d, 0.0, 0.62, node="sled")
    # Safety stops: a latch beside each rail that turns about the rail's direction. At bind it hangs clear below the
    # rail; turned 90° inward it sits under the sled's bearing, catching the sled 0.10 m above its bottom stop.
    for sx, tag in ((1, "L"), (-1, "R")):
        at = r0 + d * (0.14 + 0.10 - 0.045 - 0.02)
        piv = at + Vector((sx * 0.40, 0, 0)) - u * 0.03
        m.beam(at + Vector((sx * 0.36, 0, 0)) - u * 0.06, at + Vector((sx * 0.43, 0, 0)) - u * 0.06, 0.04, 0.04, up=u)
        m.node(f"stop_{tag}", piv)
        m.disc(piv, d, 0.022, 0.05, "mat_chrome", f"stop_{tag}", 16)
        m.beam(piv, piv - u * 0.075, 0.03, 0.04, node=f"stop_{tag}", up=d, part=f"stop_{tag}")
        m.point(f"stop_{tag}", piv, node=f"stop_{tag}")
        m.pivot(f"stop_{tag}", piv, d, -90 if sx > 0 else 0, 0 if sx > 0 else 90, node=f"stop_{tag}")
        lever0 = body_c + Vector((sx * 0.35, 0, 0)) + u * 0.20
        m.point(f"release_{tag}", lever0 + Vector((sx * 0.06, 0, 0)) + u * 0.10, node="sled")
    m.params.update({"railDir": list(d), "footplateCenter": list(p0), "backDeg": 30, "safetyTravel": 0.10})
    return m


def seated_leg_press():
    m = Machine(
        "seated-leg-press",
        "Seated Leg Press (pin-loaded)",
        facing="Lifter sits reclined facing +Z, feet on the footplate; the plate's sled rolls away along +Z on two rails.",
        notes="Selectorized: the sled pulls the weight stack behind the plate one for one. Sled bind is the stack resting on its pin; travel is along `rails.sled`. The seat carriage slides along `rails.seat` (-0.20 to +0.12 m, + toward the plate).",
    )
    seat_top = 0.48
    pad_t = 0.07
    # Reclined 25° from upright, the back of a selectorized seated press: it lets the hips bend past 100° at the bottom
    # with the knees near 90° and keeps the head on the pad.
    ba = math.radians(25)
    back_up = Vector((0, math.cos(ba), -math.sin(ba)))
    back_n = Vector((0, math.sin(ba), math.cos(ba)))
    b0 = Vector((0, seat_top + 0.02, -0.20))
    # Seat, back and handles ride one carriage on a track along Z, so the seat-to-plate distance adjusts; bind is the
    # notch the canonical lifter uses.
    sn = "seat"
    m.node(sn, (0, seat_top, 0.0))
    m.pad((0, seat_top - pad_t / 2, 0.0), (0.42, pad_t, 0.40), node=sn, part="seat_pad")
    m.box((0, seat_top - pad_t - 0.008, 0.0), (0.36, 0.014, 0.36), "mat_frame", node=sn, bevel=0.003)
    m.surface("seat", (0, seat_top, 0.0), (0, 1, 0), (0, 0, 1), node=sn)
    m.pad(b0 + back_up * 0.42 - back_n * pad_t / 2, (0.42, pad_t, 0.84), node=sn, rot=frame_quat(back_up, back_n), part="back_pad")
    m.box(b0 + back_up * 0.40 - back_n * (pad_t + 0.008), (0.36, 0.014, 0.76), "mat_frame", node=sn, rot=frame_quat(back_up, back_n), bevel=0.003)
    m.surface("back", b0, back_n, back_up, node=sn)
    track_y = 0.24
    m.beam((0, track_y - 0.03, -0.74), (0, track_y - 0.03, 0.30), 0.10, 0.06, part="seat_track")
    for z in (-0.66, 0.0):
        m.beam((0, 0.07, z), (0, track_y - 0.06, z), 0.08, 0.08, up=(0, 0, 1))
    m.box((0, track_y + 0.03, 0.0), (0.14, 0.06, 0.30), "mat_frame", node=sn, bevel=0.01)
    m.beam((0, track_y + 0.06, 0.0), (0, seat_top - pad_t - 0.016, 0.0), 0.08, 0.08, node=sn, up=(0, 0, 1), part="seat_post")
    m.box((0, track_y + 0.03, -0.42), (0.14, 0.06, 0.20), "mat_frame", node=sn, bevel=0.01)
    A.pop_pin(m, (0.07, track_y + 0.03, 0.08), (1, 0, 0), node=sn)
    for sx in (1, -1):
        m.beam((sx * 0.16, seat_top - pad_t - 0.03, 0.16), (sx * 0.16, seat_top - pad_t - 0.03, -0.18), 0.05, 0.05, node=sn)
        top = b0 + back_up * 0.70 + Vector((sx * 0.16, 0, 0)) - back_n * (pad_t + 0.03)
        m.beam((sx * 0.16, seat_top - pad_t - 0.03, -0.18), top, 0.05, 0.05, node=sn, up=(1, 0, 0))
        m.beam((sx * 0.05, track_y + 0.06, -0.42), top - back_up * 0.25, 0.05, 0.05, node=sn, up=(1, 0, 0))
    # Side handles beside the hips, leaning forward: a seated hand reaching down and forward meets them square.
    ha = math.radians(55)
    axis = Vector((0, math.sin(ha), math.cos(ha)))
    for sx, tag in ((1, "L"), (-1, "R")):
        c = Vector((sx * 0.30, 0.44, 0.04))
        lo, hi = c - axis * 0.11, c + axis * 0.11
        m.beam((sx * 0.16, seat_top - pad_t - 0.03, lo.z - 0.03), lo - axis * 0.03, 0.04, 0.04, node=sn)
        m.tube(lo - axis * 0.03, hi + axis * 0.02, 0.012, "mat_chrome", sn, 14)
        m.tube(lo, hi, 0.016, "mat_grip", sn, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", c, axis, (-sx, 0, 0), 0.016, 0.22, "neutral", node=sn)
    m.rail("seat", (0, seat_top, 0.0), (0, 0, 1), -0.20, 0.12, node=sn)

    # Base.
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.30, -0.66, 1.42, w=0.08)
    for z in (-0.66, 0.0, 0.42, 1.42):
        m.beam((-0.30, 0.042, z), (0.30, 0.042, z), 0.08, 0.06)

    # Rails the sled rolls on, level with the floor.
    rail_y = 0.26
    r0, r1 = 0.42, 1.36
    for sx, tag in ((1, "L"), (-1, "R")):
        x = sx * 0.22
        m.tube((x, rail_y, r0), (x, rail_y, r1), 0.022, "mat_chrome", None, 20, part=f"rail_{tag}")
        for z in (r0, r1):
            m.beam((x, 0.07, z), (x, rail_y - 0.022, z), 0.06, 0.06, up=(0, 0, 1))
        m.revolve((x, rail_y, r0 + 0.02), (0, 0, 1), [(0.0, 0.0), (0.04, 0.0), (0.04, 0.04), (0.0, 0.04)], "mat_rubber", None, 20)

    # Weight stack beside the sled on the lifter's left, its open face toward the seat. Behind the plate it hides the
    # lifter from the front; on the right it hides him from the side and angle views the app shows.
    travel, _ = A.stack_tower(m, 0.62, 1.05, -1, "stack", height=1.50, plates=14, part="stack_tower")
    m.beam((0.30, 0.042, 1.05), (0.42, 0.042, 1.05), 0.08, 0.06)

    # Sled: the footplate leans back 20° from upright, facing the lifter and a little up.
    t = math.radians(20)
    u = Vector((0, math.cos(t), math.sin(t)))
    nrm = Vector((0, math.sin(t), -math.cos(t)))
    e0 = Vector((0, 0.36, 0.50))
    plate_len = 0.56
    pc = e0 + u * (plate_len / 2)
    m.node("sled", pc)
    q = frame_quat(u, nrm)
    m.box(pc - nrm * 0.012, (0.62, 0.024, plate_len), "mat_frame", node="sled", rot=q, bevel=0.008, part="footplate")
    m.box(pc + nrm * 0.0015, (0.58, 0.004, plate_len - 0.04), "mat_tread", node="sled", rot=q, bevel=0.002)
    for k in range(8):
        m.box(pc + nrm * 0.004 + u * (-0.23 + k * 0.066), (0.56, 0.003, 0.012), "mat_tread", node="sled", rot=q, bevel=0.001)
    carriage = Vector((0, rail_y + 0.06, e0.z + 0.20))
    m.box(carriage, (0.52, 0.06, 0.34), "mat_frame", node="sled", bevel=0.01)
    for sx in (1, -1):
        x = sx * 0.22
        m.box((x, rail_y, carriage.z), (0.08, 0.08, 0.30), "mat_frame", node="sled", bevel=0.01)
        m.beam((x, carriage.y + 0.02, carriage.z + 0.10), pc - nrm * 0.03 + Vector((x, 0, 0)) + u * 0.18, 0.05, 0.05, node="sled", up=(1, 0, 0))
        m.beam((x, carriage.y + 0.02, carriage.z - 0.12), e0 - nrm * 0.03 + Vector((x, 0, 0)) + u * 0.04, 0.05, 0.05, node="sled", up=(1, 0, 0))
    m.footplate("sled", e0, nrm, u, 0.58, 0.0, plate_len, node="sled")
    m.rail("sled", pc, (0, 0, 1), 0.0, 0.48, node="sled")
    m.params.update({
        "seatTopY": seat_top,
        "stackTravel": travel,
        "stackRatio": 1.0,
        "asymmetric": "The weight stack stands on the lifter's left; x = 0 is the lifter's midline.",
    })
    return m


# ---------------------------------------------------------------------------
# 10/11. Leg extension and seated leg curl
# ---------------------------------------------------------------------------


def _seated_frame(m, seat_top, seat_z0, seat_z1, back_bottom_z, back_angle_deg, front_z=None):
    front_z = seat_z1 + 0.30 if front_z is None else front_z
    m.pad((0, seat_top - 0.035, (seat_z0 + seat_z1) / 2), (0.38, 0.07, seat_z1 - seat_z0), part="seat_pad")
    m.box((0, seat_top - 0.076, (seat_z0 + seat_z1) / 2), (0.30, 0.012, seat_z1 - seat_z0 - 0.06), "mat_frame", bevel=0.002)
    # The seat's rear runs under the back pad's lower edge; its face starts in front of it, where the build's snap finds
    # the cushion rather than the back pad.
    m.surface("seat", (0, seat_top, max(seat_z0, back_bottom_z + 0.02)), (0, 1, 0), (0, 0, 1))
    ba = math.radians(back_angle_deg)
    bu = Vector((0, math.sin(ba), -math.cos(ba)))
    bn = Vector((0, math.cos(ba), math.sin(ba)))
    b0 = Vector((0, seat_top + 0.03, back_bottom_z))
    m.pad(b0 + bu * 0.32 - bn * 0.035, (0.36, 0.07, 0.62), rot=frame_quat(bu, bn), part="back_pad")
    m.box(b0 + bu * 0.32 - bn * 0.076, (0.30, 0.012, 0.58), "mat_frame", rot=frame_quat(bu, bn), bevel=0.002)
    m.surface("back", b0, bn, bu)
    m.beam((0, 0.07, (seat_z0 + seat_z1) / 2), (0, seat_top - 0.085, (seat_z0 + seat_z1) / 2), 0.08, 0.08, up=(0, 0, 1), part="seat_post")
    m.beam((0, seat_top - 0.10, back_bottom_z - 0.06), b0 + bu * 0.55 - bn * 0.10, 0.06, 0.06, up=(1, 0, 0))
    m.beam((0, 0.07, back_bottom_z - 0.06), (0, seat_top - 0.09, back_bottom_z - 0.06), 0.07, 0.07, up=(0, 0, 1))
    A.floor_beam_z(m, 0, back_bottom_z - 0.36, front_z, w=0.09)
    m.beam((-0.28, 0.042, front_z), (0.28, 0.042, front_z), 0.07, 0.06)
    for x in (0.28, -0.28):
        A.floor_foot(m, x, front_z, 0.07, 0.08)
    for sx, tag in ((1, "L"), (-1, "R")):
        y = seat_top - 0.05
        z0, z1 = seat_z0 + 0.06, seat_z0 + 0.24
        m.beam((sx * 0.20, y, z0 - 0.02), (sx * 0.27, y, z0 - 0.02), 0.03, 0.03)
        m.tube((sx * 0.27, y, z0 - 0.05), (sx * 0.27, y, z1), 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", (sx * 0.27, y, (z0 + z1) / 2), (0, 0, 1), (-sx, 0, 0), 0.016, z1 - z0, "neutral")


def _lever_hub(m, node, hub, arm_to, cross_to, pad_c, pad_len=0.36, pad_r=0.055, pad_axis=(1, 0, 0)):
    m.disc(hub, (1, 0, 0), 0.10, 0.05, "mat_frame", node, 32, chamfer=0.006)
    m.disc(hub + Vector((-0.03, 0, 0)), (1, 0, 0), 0.03, 0.012, "mat_accent", node, 20)
    m.beam(hub, arm_to, 0.06, 0.04, node=node, up=(1, 0, 0))
    m.beam(arm_to, cross_to, 0.04, 0.04, node=node)
    ax = Vector(pad_axis).normalized()
    c = Vector(pad_c)
    m.tube(c - ax * (pad_len / 2 + 0.03), c + ax * (pad_len / 2 + 0.02), 0.016, "mat_chrome", node, 14)
    half = pad_len / 2
    m.revolve(c - ax * half, ax, [(0, 0), (pad_r - 0.008, 0), (pad_r, 0.012), (pad_r, pad_len - 0.012), (pad_r - 0.008, pad_len), (0, pad_len)], "mat_pad", node, 28)


def leg_extension():
    m = Machine(
        "leg-extension",
        "Leg Extension",
        facing="Lifter sits facing +Z; knee axis aligns with the lever pivot at the seat's front edge.",
        notes="`lever_arm` rotates about world X at the knee axis; negative X rotation extends the knee.",
    )
    seat_top = 0.50
    m.params.update({"seatTopY": seat_top, "asymmetric": "Lever and cam sit on the lifter's right; x = 0 is the lifter's midline."})
    # The back pad sits where the catalog's setup puts it, the knees on the pivot with the back on the pad, and the seat
    # ends 12 cm short of the knee axle so the calves hang clear of its front edge. The base's front runs past where
    # the toes hang with the knees bent.
    _seated_frame(m, seat_top, -0.24, 0.22, -0.20, 100, front_z=0.70)
    travel, _ = A.stack_tower(m, 0, -0.66, -1, "stack", height=1.50, plates=14, part="stack_tower")
    pivot = Vector((0, 0.57, 0.34))
    hub = Vector((-0.30, pivot.y, pivot.z))
    m.beam((-0.30, 0.07, 0.40), (-0.30, pivot.y - 0.06, pivot.z), 0.07, 0.07, up=(0, 0, 1))
    m.beam((-0.30, 0.042, 0.40), (-0.30, 0.042, -0.40), 0.07, 0.06)
    m.beam((0, 0.042, -0.40), (-0.30, 0.042, -0.40), 0.07, 0.06)
    m.tube((-0.36, pivot.y, pivot.z), (-0.22, pivot.y, pivot.z), 0.022, "mat_chrome", None, 16)
    m.disc((-0.31, pivot.y, pivot.z), (1, 0, 0), 0.025, 0.06, "mat_accent", None, 16)
    m.sweep([(-0.30, pivot.y + 0.10, pivot.z), (-0.30, 1.42, -0.40), (-0.30, 1.47, -0.66), (0, 1.47, -0.66)], 0.004, "mat_cable", None, 8)
    m.beam((-0.30, 0.07, -0.40), (-0.30, 1.47, -0.40), 0.05, 0.05, up=(0, 0, 1))
    m.beam((-0.30, 1.47, -0.40), (-0.18, 1.47, -0.66), 0.05, 0.05)
    # Thigh hold-down roller, lowered onto the thighs of a lifter sitting on the seat as the catalog's setup has it.
    m.beam((0.24, seat_top - 0.05, 0.18), (0.24, 0.74, 0.18), 0.04, 0.04, up=(0, 0, 1))
    m.beam((0.24, 0.74, 0.18), (0.18, 0.74, 0.18), 0.04, 0.04)
    m.revolve((0.18, 0.72, 0.18), (-1, 0, 0), [(0, 0), (0.045, 0), (0.05, 0.01), (0.05, 0.36), (0.045, 0.37), (0, 0.37)], "mat_pad", None, 24)
    m.collider("thigh_pad", "capsule", (0.05, 0.27, 0), (0, 0.72, 0.18))
    m.surface("thigh_pad", (0, 0.67, 0.18), (0, -1, 0), (0, 0, 1))

    m.node("lever_arm", pivot)
    # The shin pad slides along the lever; it is set 36 cm out, just above the front of the ankles as the catalog's
    # setup has it, rather than past them onto the feet.
    arm_to = Vector((-0.30, 0.22, 0.42))
    pad_c = Vector((0, 0.22, 0.42))
    _lever_hub(m, "lever_arm", hub, arm_to, Vector((-0.22, 0.22, 0.42)), pad_c, 0.40, 0.058)
    m.collider("ankle_pad", "capsule", (0.058, 0.30, 0), pad_c, mat="mat_pad", node="lever_arm")
    m.surface("ankle_pad", pad_c - Vector((0, 0, 0.058)), (0, 0, -1), (0, 1, 0), node="lever_arm", radius=0.058)
    m.pivot("lever_arm", pivot, (1, 0, 0), -95, 5, node="lever_arm")
    m.params["stackTravel"] = travel
    return m


def seated_leg_curl():
    m = Machine(
        "seated-leg-curl",
        "Seated Leg Curl",
        facing="Lifter sits facing +Z with legs out on the calf pad; the thigh pad locks the thighs down.",
        notes="`lever_arm` rotates about world X at the knee axis; positive X rotation curls the pad down and back. It rests on its stop at -30°, legs straight.",
    )
    seat_top = 0.50
    m.params.update({"seatTopY": seat_top, "asymmetric": "Lever and cam sit on the lifter's right; x = 0 is the lifter's midline."})
    _seated_frame(m, seat_top, -0.24, 0.20, -0.20, 102, front_z=0.60)
    travel, _ = A.stack_tower(m, 0, -0.66, -1, "stack", height=1.50, plates=14, part="stack_tower")
    pivot = Vector((0, 0.57, 0.34))
    hub = Vector((-0.30, pivot.y, pivot.z))
    m.beam((-0.30, 0.07, 0.25), (-0.30, pivot.y - 0.06, pivot.z), 0.07, 0.07, up=(0, 0, 1))
    m.beam((-0.30, 0.042, 0.25), (-0.30, 0.042, -0.40), 0.07, 0.06)
    m.beam((0, 0.042, -0.40), (-0.30, 0.042, -0.40), 0.07, 0.06)
    m.tube((-0.36, pivot.y, pivot.z), (-0.22, pivot.y, pivot.z), 0.022, "mat_chrome", None, 16)
    m.sweep([(-0.30, pivot.y + 0.10, pivot.z), (-0.30, 1.42, -0.40), (-0.30, 1.47, -0.66), (0, 1.47, -0.66)], 0.004, "mat_cable", None, 8)
    m.beam((-0.30, 0.07, -0.40), (-0.30, 1.47, -0.40), 0.05, 0.05, up=(0, 0, 1))
    m.beam((-0.30, 1.47, -0.40), (-0.18, 1.47, -0.66), 0.05, 0.05)
    # Thigh pad: a padded bar across the lower thighs, on a swing arm from the lever side, lowered onto them.
    tp = Vector((0, 0.715, 0.20))
    m.beam((-0.30, pivot.y + 0.05, pivot.z - 0.06), (-0.30, tp.y + 0.04, tp.z), 0.05, 0.05, up=(1, 0, 0))
    m.beam((-0.30, tp.y + 0.04, tp.z), (-0.20, tp.y + 0.04, tp.z), 0.04, 0.04)
    m.pad(tp, (0.40, 0.08, 0.16), part="thigh_pad")
    m.surface("thigh_pad", tp - Vector((0, 0.04, 0)), (0, -1, 0), (0, 0, 1))

    m.node("lever_arm", pivot)
    leg = Vector((0, -math.sin(math.radians(15)), math.cos(math.radians(15))))
    down = Vector((0, -math.cos(math.radians(15)), -math.sin(math.radians(15))))
    pad_c = pivot + leg * 0.40 + down * 0.115
    arm_to = Vector((-0.30, pad_c.y, pad_c.z))
    _lever_hub(m, "lever_arm", hub, arm_to, Vector((-0.22, pad_c.y, pad_c.z)), Vector((0, pad_c.y, pad_c.z)), 0.40, 0.058)
    m.collider("calf_pad", "capsule", (0.058, 0.30, 0), (0, pad_c.y, pad_c.z), mat="mat_pad", node="lever_arm")
    m.surface("calf_pad", (0, pad_c.y + 0.058, pad_c.z), (0, 1, 0), (0, 0, 1), node="lever_arm", radius=0.058)
    # The bind pose leaves the knee about 24° bent with the thigh level on the seat; the stop at -30° lets the legs straighten.
    m.pivot("lever_arm", pivot, (1, 0, 0), -30, 110, node="lever_arm")
    m.params["stackTravel"] = travel
    return m


# ---------------------------------------------------------------------------
# 12. Chest press
# ---------------------------------------------------------------------------


def chest_press_machine():
    m = Machine(
        "chest-press-machine",
        "Chest Press Machine",
        facing="Lifter sits facing +Z against the upright back pad; arms swing forward from overhead pivots.",
        notes="Each arm rotates about world X at its overhead pivot; negative X rotation presses forward.",
    )
    seat_top = 0.46
    m.params["seatTopY"] = seat_top
    # The seat rides a post so the handles can sit level with the lower half of the chest.
    _seat(m, seat_top, -0.01, 0.29, width=0.40, post_z=0.14, travel=(-0.06, 0.14))
    ba = math.radians(82)
    bu = Vector((0, math.sin(ba), -math.cos(ba)))
    bn = Vector((0, math.cos(ba), math.sin(ba)))
    b0 = Vector((0, seat_top + 0.04, -0.03))
    # Narrow enough that elbows drawn back behind the torso pass beside it.
    m.pad(b0 + bu * 0.37 - bn * 0.04, (0.28, 0.08, 0.72), rot=frame_quat(bu, bn), part="back_pad")
    m.box(b0 + bu * 0.37 - bn * 0.086, (0.22, 0.012, 0.68), "mat_frame", rot=frame_quat(bu, bn), bevel=0.002)
    m.surface("back", b0, bn, bu)
    # The front cross member sits beyond the seated lifter's toes.
    A.floor_beam_z(m, 0, -0.80, 0.86, w=0.09)
    m.beam((-0.30, 0.042, 0.86), (0.30, 0.042, 0.86), 0.07, 0.06)
    for x in (0.30, -0.30):
        A.floor_foot(m, x, 0.86, 0.07, 0.08)
    m.beam((0, 0.07, -0.20), (0, 1.30, -0.20), 0.08, 0.08, up=(0, 0, 1), part="back_post")
    travel, _ = A.stack_tower(m, 0, -0.55, -1, "stack", height=1.90, plates=15, part="stack_tower")
    # Overhead frame with the arm pivots.
    py, pz, px = 1.86, 0.40, 0.33
    for sx in (1, -1):
        m.beam((sx * 0.22, 1.90, -0.55), (sx * 0.22, 1.90, pz + 0.06), 0.07, 0.07)
        m.beam((sx * 0.22, 1.90, pz), (sx * (px + 0.05), py, pz), 0.06, 0.06)
    m.beam((-0.22, 1.90, -0.20), (0.22, 1.90, -0.20), 0.07, 0.07)
    m.beam((0, 1.30, -0.20), (0, 1.87, -0.20), 0.07, 0.07, up=(0, 0, 1))
    for sx, tag in ((1, "L"), (-1, "R")):
        n = f"arm_{tag}"
        pivot = Vector((sx * px, py, pz))
        m.node(n, pivot)
        m.disc(pivot, (1, 0, 0), 0.06, 0.05, "mat_frame", n, 28, chamfer=0.005)
        m.disc(pivot + Vector((sx * 0.03, 0, 0)), (1, 0, 0), 0.025, 0.012, "mat_accent", n, 20)
        hand = Vector((sx * px, 1.00, 0.20))
        m.beam(pivot, hand + Vector((0, 0.03, 0.04)), 0.06, 0.045, node=n, up=(1, 0, 0))
        g0 = hand.copy()
        g1 = Vector((sx * 0.19, hand.y, hand.z))
        m.tube(g0 + Vector((sx * 0.02, 0, 0)), g1 - Vector((sx * 0.015, 0, 0)), 0.016, "mat_grip", n, 18, chamfer=0.003)
        m.tube(g0 + Vector((sx * 0.03, 0, 0)), g0, 0.012, "mat_chrome", n, 12)
        m.disc(g1, (1, 0, 0), 0.022, 0.012, "mat_rubber", n, 18)
        # Halfway through the press (15° of arm swing from bind) the palm faces down and a little forward: the wrist
        # cocked about 25°, so the handle sits on the heel of the hand and the push runs through the wrist.
        m.handle(f"handle_{tag}", (g0 + g1) / 2, (1, 0, 0), (0, -math.cos(math.radians(10)), math.sin(math.radians(10))), 0.016, abs(g1.x - g0.x), "press", node=n)
        # Neutral grip hanging just behind the horizontal one.
        ng = hand + Vector((0, -0.02, -0.07))
        m.tube(ng + Vector((0, -0.08, 0)), ng + Vector((0, 0.08, 0)), 0.016, "mat_grip", n, 18, chamfer=0.003)
        m.beam(ng + Vector((0, 0.08, 0)), hand + Vector((0, 0.05, 0.0)), 0.03, 0.03, node=n)
        m.handle(f"neutral_{tag}", ng, (0, 1, 0), (-sx, 0, 0), 0.016, 0.15, "neutral", node=n)
        m.pivot(n, pivot, (1, 0, 0), -40, 10, node=n)
    m.params["stackTravel"] = travel
    return m


# ---------------------------------------------------------------------------
# 13. Dip / pull-up station
# ---------------------------------------------------------------------------


def dip_pullup_station():
    m = Machine(
        "dip-pullup-station",
        "Dip & Pull-up Station",
        facing="Lifter faces +Z between the dip handles (back to the tower) or hangs from the pull-up bar.",
        notes="Also covers captain's-chair leg raises via the back pad and dip handles.",
    )
    px, pz, h = 0.40, -0.32, 2.30
    for sx, tag in ((1, "L"), (-1, "R")):
        A.post(m, sx * px, pz, 0.072, h - 0.04, part=f"post_{tag}")
        A.floor_beam_z(m, sx * px, -0.70, 0.62, w=0.075)
    m.beam((-px, 0.042, -0.70), (px, 0.042, -0.70), 0.075, 0.06)
    m.beam((-px, 0.50, pz), (px, 0.50, pz), 0.06, 0.06)
    m.beam((-px, 1.60, pz), (px, 1.60, pz), 0.06, 0.06)
    for sx in (1, -1):
        m.beam((sx * px, 0.07, -0.66), (sx * px, 1.0, pz - 0.04), 0.05, 0.05, up=(1, 0, 0))
    # Back pad, high enough to brace the upper back in the captain's chair: with the forearms on the arm pads the
    # 1.78 m lifter's upper back sits at 1.57.
    m.pad((0, 1.35, pz + 0.07), (0.30, 0.70, 0.07), part="back_pad")
    m.surface("back", (0, 1.00, pz + 0.105), (0, 0, 1), (0, 1, 0))
    # Dip handles.
    dy, dx = 1.22, 0.275
    for sx, tag in ((1, "L"), (-1, "R")):
        m.beam((sx * px, dy, pz + 0.04), (sx * dx, dy, pz + 0.04), 0.05, 0.05)
        m.tube((sx * dx, dy, pz + 0.02), (sx * dx, dy, 0.33), 0.019, "mat_chrome", None, 20, chamfer=0.003, part=f"dip_{tag}")
        m.tube((sx * dx, dy, 0.02), (sx * dx, dy, 0.31), 0.0198, "mat_grip", None, 20, chamfer=0.003)
        m.handle(f"dip_{tag}", (sx * dx, dy, 0.165), (0, 0, 1), (-sx, 0, 0), 0.0198, 0.29, "neutral")
        # Captain's chair: forearms on a pad over the back of each dip tube, hands round an upright grip at its front end,
        # ahead of where a hand sits on the tube for dips and just outboard of it.
        m.pad((sx * dx, 1.27, -0.05), (0.10, 0.06, 0.30), radius=0.018, part=f"arm_pad_{tag}")
        m.surface(f"arm_pad_{tag}", (sx * dx, 1.30, -0.05), (0, 1, 0), (0, 0, 1))
        cx = sx * (dx + 0.045)
        m.beam((sx * dx, dy, 0.30), (cx, dy, 0.30), 0.03, 0.03)
        m.tube((cx, dy - 0.015, 0.30), (cx, 1.43, 0.30), 0.016, "mat_chrome", None, 16)
        m.tube((cx, 1.28, 0.30), (cx, 1.42, 0.30), 0.0175, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"captain_{tag}", (cx, 1.35, 0.30), (0, 1, 0), (-sx, 0, 0), 0.0175, 0.14, "neutral")
        # Step for mounting.
        m.box((sx * px * 0.75, 0.40, pz + 0.12), (0.18, 0.02, 0.16), "mat_frame", bevel=0.004)
        m.box((sx * px * 0.75, 0.411, pz + 0.12), (0.16, 0.003, 0.14), "mat_tread", bevel=0.001)
        m.beam((sx * px, 0.38, pz + 0.04), (sx * px * 0.75, 0.38, pz + 0.12), 0.03, 0.03)
    # Pull-up bar on forward cantilever arms (the arms double as wide neutral grips).
    by, bz = h - 0.04, 0.20
    for sx, tag in ((1, "L"), (-1, "R")):
        m.beam((sx * px, h - 0.04, pz - 0.04), (sx * px, h - 0.04, bz + 0.04), 0.06, 0.06)
        m.tube((sx * px, h - 0.105, -0.15), (sx * px, h - 0.105, 0.12), 0.0168, "mat_grip", None, 18)
        m.beam((sx * px, h - 0.07, -0.16), (sx * px, h - 0.105, -0.15), 0.02, 0.02)
        m.beam((sx * px, h - 0.07, 0.13), (sx * px, h - 0.105, 0.12), 0.02, 0.02)
        m.handle(f"neutral_{tag}", (sx * px, h - 0.105, -0.015), (0, 0, 1), (-sx, 0, 0), 0.0168, 0.25, "hang")
    m.node("pullup_bar", (0, by, bz + 0.09))
    m.tube((-0.62, by, bz + 0.09), (0.62, by, bz + 0.09), 0.016, "mat_chrome", "pullup_bar", 20, part="pullup_bar")
    for sx in (1, -1):
        m.box((sx * px, by, bz + 0.05), (0.05, 0.05, 0.09), "mat_frame", node="pullup_bar", bevel=0.005)
        m.tube((sx * 0.08, by, bz + 0.09), (sx * 0.37, by, bz + 0.09), 0.0168, "mat_grip", "pullup_bar", 20)
        m.tube((sx * 0.43, by, bz + 0.09), (sx * 0.60, by, bz + 0.09), 0.0168, "mat_grip", "pullup_bar", 20)
    m.handle("pullup", (0, by, bz + 0.09), (1, 0, 0), (0, 0, 1), 0.016, 1.2, "hang")
    # Parallel pull-up handles, close and shoulder width, on ladders hung forward of the bar from side rails outside the
    # hands, so nothing crosses above the head as the chin rises between the close pair.
    hy, hz0, hz1 = 2.195, 0.585, 0.735
    for sx, tag in ((1, "L"), (-1, "R")):
        m.beam((sx * 0.30, by, bz + 0.09), (sx * 0.30, by, hz1 + 0.06), 0.04, 0.04)
        for z in (hz0 - 0.02, hz1 + 0.02):
            m.tube((sx * 0.30, by - 0.02, z), (sx * 0.30, hy, z), 0.012, "mat_frame", None, 12)
            m.tube((sx * 0.085, hy, z), (sx * 0.30, hy, z), 0.014, "mat_frame", None, 14)
        for name, x in (("neutralClose", 0.10), ("neutralMid", 0.21)):
            m.tube((sx * x, hy, hz0 - 0.02), (sx * x, hy, hz1 + 0.02), 0.016, "mat_grip", None, 18, chamfer=0.003)
            m.handle(f"{name}_{tag}", (sx * x, hy, (hz0 + hz1) / 2), (0, 0, 1), (-sx, 0, 0), 0.016, hz1 - hz0, "hang")
    m.beam((-px, h - 0.04, pz), (px, h - 0.04, pz), 0.06, 0.06)
    m.params.update({"dipY": dy, "dipHalfWidth": dx, "pullupY": by})
    return m


# ---------------------------------------------------------------------------
# 14. Preacher bench
# ---------------------------------------------------------------------------


def preacher_bench():
    m = Machine(
        "preacher-bench",
        "Preacher Curl Bench",
        facing="Lifter sits facing +Z with the backs of the upper arms on the 45° pad; bar rests sit in front of the pad.",
    )
    seat_top = 0.52
    m.params["seatTopY"] = seat_top
    m.pad((0, seat_top - 0.035, -0.26), (0.34, 0.07, 0.30), part="seat_pad")
    m.box((0, seat_top - 0.076, -0.26), (0.28, 0.012, 0.26), "mat_frame", bevel=0.002)
    m.surface("seat", (0, seat_top, -0.41), (0, 1, 0), (0, 0, 1))
    a = math.radians(45)
    up = Vector((0, math.sin(a), -math.cos(a)))
    nrm = Vector((0, math.cos(a), math.sin(a)))
    top = Vector((0, 0.96, 0.0))
    pad_len = 0.40
    m.pad(top - up * (pad_len / 2) - nrm * 0.035, (0.60, 0.07, pad_len), rot=frame_quat(up, nrm), radius=0.028, part="arm_pad")
    m.box(top - up * (pad_len / 2) - nrm * 0.076, (0.50, 0.012, pad_len - 0.05), "mat_frame", rot=frame_quat(up, nrm), bevel=0.002)
    m.surface("arm_pad", top, nrm, -up)
    under = top - up * 0.22 - nrm * 0.09
    m.beam((0, 0.07, 0.05), under, 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    m.beam((0, 0.07, -0.26), (0, seat_top - 0.085, -0.26), 0.07, 0.07, up=(0, 0, 1), part="seat_post")
    m.beam((0, 0.80, 0.0), (0, 0.80, -0.08), 0.05, 0.05)
    A.floor_beam_z(m, 0, -0.50, 0.55, w=0.09)
    m.beam((-0.32, 0.042, 0.55), (0.32, 0.042, 0.55), 0.07, 0.06)
    m.beam((-0.26, 0.042, -0.50), (0.26, 0.042, -0.50), 0.07, 0.06)
    for x in (0.32, -0.32):
        A.floor_foot(m, x, 0.55, 0.07, 0.08)
    for x in (0.26, -0.26):
        A.floor_foot(m, x, -0.50, 0.07, 0.08)
    # Bar rests in front of the pad's low edge.
    for sx, tag in ((1, "L"), (-1, "R")):
        rz, ry = 0.40, 0.70
        m.beam((sx * 0.32, 0.07, 0.55), (sx * 0.32, ry - 0.01, rz), 0.05, 0.05, up=(0, 0, 1))
        m.box((sx * 0.32, ry - 0.008, rz - 0.01), (0.05, 0.016, 0.10), "mat_frame", bevel=0.004)
        m.box((sx * 0.32, ry + 0.002, rz - 0.01), (0.046, 0.004, 0.08), "mat_rubber", bevel=0.001)
        m.box((sx * 0.32, ry + 0.03, rz + 0.035), (0.05, 0.07, 0.012), "mat_frame", bevel=0.004)
        m.box((sx * 0.32, ry + 0.03, rz - 0.055), (0.05, 0.05, 0.012), "mat_frame", bevel=0.004)
        m.hook(f"rest_{tag}", (sx * 0.32, ry + 0.004, rz - 0.01))
    return m


# ---------------------------------------------------------------------------
# 15. Back extension bench
# ---------------------------------------------------------------------------


def back_extension_bench():
    m = Machine(
        "back-extension-bench",
        "45° Back Extension",
        facing="Lifter faces down the slope toward +Z: feet on the rear footplate, thighs on the hip pads.",
        notes="`hip_pad` slides along the 45° body line (`rails.hip_pad`).",
    )
    b = Vector((0, S2, S2))
    dorsal = Vector((0, S2, -S2))
    ventral = -dorsal
    foot = Vector((0, 0.20, -0.56))
    # Footplate perpendicular to the body line.
    q = frame_quat(dorsal, b)
    m.box(foot - b * 0.015, (0.50, 0.03, 0.30), "mat_frame", rot=q, bevel=0.006, part="footplate")
    m.box(foot - b * 0.0005, (0.46, 0.003, 0.26), "mat_tread", rot=q, bevel=0.001)
    m.footplate("feet", foot - dorsal * 0.12, b, dorsal, 0.46, 0.0, 0.24)
    ankle = foot + b * 0.09
    roller = ankle + dorsal * 0.115
    for s in (1, -1):
        m.revolve((s * 0.02, roller.y, roller.z), (s, 0, 0), [(0, 0), (0.05, 0.0), (0.056, 0.01), (0.056, 0.17), (0.05, 0.18), (0, 0.18)], "mat_pad", None, 24)
    m.tube((-0.05, roller.y, roller.z), (0.05, roller.y, roller.z), 0.016, "mat_chrome", None, 12)
    m.collider("ankle_roller", "capsule", (0.056, 0.30, 0), roller, mat="mat_pad")
    for s, tag in ((1, "L"), (-1, "R")):
        m.surface(f"ankle_roller_{tag}", roller + Vector((s * 0.1, 0, 0)) - dorsal * 0.056, -dorsal, b)
    # Main beam on the ventral side, base, and pad support.
    beam0 = Vector((0, 0.07, -0.74))
    beam1 = foot + b * 0.62 + ventral * 0.22
    m.beam(beam0, beam1, 0.08, 0.08, up=(1, 0, 0), part="main_beam")
    m.beam(foot - b * 0.03 + ventral * 0.05, roller + ventral * 0.25, 0.05, 0.05, up=(1, 0, 0))
    m.beam(roller + ventral * 0.25, (0, roller.y - 0.02, roller.z), 0.04, 0.04, up=(1, 0, 0))
    A.floor_beam_z(m, 0, -0.80, 0.75, w=0.09)
    m.beam((-0.30, 0.042, -0.80), (0.30, 0.042, -0.80), 0.07, 0.06)
    m.beam((-0.34, 0.042, 0.70), (0.34, 0.042, 0.70), 0.07, 0.06)
    for x in (0.30, -0.30):
        A.floor_foot(m, x, -0.80, 0.07, 0.08)
    for x in (0.34, -0.34):
        A.floor_foot(m, x, 0.70, 0.07, 0.08)
    m.beam((0, 0.07, 0.45), beam1 - b * 0.05, 0.07, 0.07, up=(0, 0, 1))
    m.beam(foot - b * 0.03 + ventral * 0.05, (0, 0.07, -0.62), 0.05, 0.05, up=(1, 0, 0))
    # Hip pads slide along the body line.
    hip_c = foot + b * 0.76 + ventral * 0.16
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
    for s, tag in ((1, "L"), (-1, "R")):
        m.surface(f"hip_pad_{tag}", hip_c + Vector((s * 0.105, 0, 0)) + dorsal * 0.0375, dorsal, b, node="hip_pad")
    m.rail("hip_pad", hip_c, b, -0.10, 0.12, node="hip_pad")
    # Grab handles beside the pads.
    for sx, tag in ((1, "L"), (-1, "R")):
        g0 = hip_c + Vector((sx * 0.30, 0, 0)) - dorsal * 0.04 - b * 0.10
        m.beam(beam1, g0 - b * 0.02 + Vector((-sx * 0.02, 0, 0)), 0.03, 0.03, up=(1, 0, 0))
        m.tube(g0, g0 + b * 0.18, 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", g0 + b * 0.09, b, (-sx, 0, 0), 0.016, 0.18, "neutral")
    return m


# ---------------------------------------------------------------------------
# 16. Plyo box and aerobic step
# ---------------------------------------------------------------------------


def plyo_box():
    m = Machine(
        "plyo-box",
        "Plyo Box",
        facing="Square to +Z. Rests on any face: 0.51, 0.61, or 0.76 m tall (rotate the GlbRef).",
    )
    w, hgt, dep = 0.76, 0.51, 0.61
    m.params.update({"heights": [0.51, 0.61, 0.76], "size": [w, hgt, dep]})
    m.box((0, hgt / 2, 0), (w, hgt, dep), "mat_wood", bevel=0.012, segments=3, part="box")
    # Hand-hold slots on the left and right faces.
    for sx in (1, -1):
        m.box((sx * (w / 2 - 0.004), hgt * 0.72, 0), (0.012, 0.04, 0.16), "mat_rubber", bevel=0.008, segments=3)
    # Edge-grain bands so the faces read as plywood panels.
    for sx in (1, -1):
        for sz in (1, -1):
            m.box((sx * (w / 2 - 0.009), hgt / 2, sz * (dep / 2 - 0.009)), (0.02, hgt - 0.03, 0.02), "mat_wood", bevel=0.006)
    # One landing face per resting orientation; the factory exposes the one on top as `top`.
    m.surface("face_0.51", (0, hgt, 0), (0, 1, 0), (0, 0, 1))
    m.surface("face_0.61", (0, hgt / 2, -dep / 2), (0, 0, -1), (0, 1, 0))
    m.surface("face_0.76", (w / 2, hgt / 2, 0), (1, 0, 0), (0, 0, 1))
    # The faces opposite the landing faces: the factory names whichever faces end up on top, in front, behind and to
    # either side for the face it rests on.
    m.surface("face_bottom", (0, 0.0, 0), (0, -1, 0), (0, 0, 1))
    m.surface("face_front", (0, hgt / 2, dep / 2), (0, 0, 1), (0, 1, 0))
    m.surface("face_right", (-w / 2, hgt / 2, 0), (-1, 0, 0), (0, 0, 1))
    return m


STEP_HEIGHTS = (0.10, 0.15, 0.20, 0.25, 0.30)


def aerobic_step(top=0.15):
    """A club step: a 0.10 m platform alone, or on 0.05 m riser blocks under each end up to 0.30 m."""
    mid = "aerobic-step" if abs(top - 0.15) < 1e-6 else f"aerobic-step-{round(top * 100)}"
    m = Machine(mid, f"Aerobic Step ({round(top * 100)} cm)", facing="Long axis along X; step up toward +Z or -Z.", notes="Club step: 0.92 × 0.38 m deck, 0.10 m platform plus 0.05 m risers.")
    m.params.update({"topY": top, "heights": list(STEP_HEIGHTS), "deckDepth": 0.38, "deckWidth": 0.92})
    plat = 0.10
    risers = round((top - plat) / 0.05)
    base = risers * 0.05
    m.box((0, top - 0.035, 0), (0.92, 0.05, 0.36), "mat_frame", bevel=0.02, segments=3)
    m.box((0, top - 0.004, 0), (0.86, 0.008, 0.31), "mat_tread", bevel=0.004)
    # The deck collides up to the tread a foot stands on, not the frame under it, which tops out 1 cm lower.
    m.collider("deck", "box", (0.92, 0.06, 0.36), (0, top - 0.03, 0))
    for sx in (1, -1):
        m.box((sx * 0.36, base + (plat - 0.06) / 2, 0), (0.16, plat - 0.06, 0.38), "mat_frame", bevel=0.012, segments=3)
        for k in range(risers):
            m.box((sx * 0.36, k * 0.05 + 0.024, 0), (0.18, 0.048, 0.40), "mat_accent", bevel=0.01, segments=2)
        if not risers:
            m.box((sx * 0.36, 0.004, 0), (0.15, 0.008, 0.36), "mat_rubber", bevel=0.003)
    if risers:
        m.collider("risers", "box", (0.92, base, 0.40), (0, base / 2, 0), mat="mat_accent")
    m.surface("top", (0, top, 0), (0, 1, 0), (0, 0, 1))
    # The deck's long edges, for a forefoot on the edge with the heel hanging off (calf and tibialis raises).
    for sz, tag in ((1, "front"), (-1, "back")):
        m.surface(f"edge_{tag}", (0, top, sz * 0.18), (0, 1, 0), (0, 0, -sz))
    for sx, tag in ((1, "L"), (-1, "R")):
        m.surface(f"end_{tag}", (sx * 0.46, top - 0.035, 0), (sx, 0, 0), (0, 1, 0))
    return m


# ---------------------------------------------------------------------------
# Tier-1 additions driven by catalog coverage: landmine, decline bench, GHD
# ---------------------------------------------------------------------------


def landmine():
    m = Machine(
        "landmine",
        "Landmine",
        facing="Pivot at the origin; the sleeve points toward -Z where the lifter stands facing +Z.",
        notes="`yaw` turns about +Y, its child `sleeve` pitches about X (+ raises the bar end). A barbell prop slides into the sleeve.",
    )
    pivot = Vector((0, 0.11, 0))
    m.box((0, 0.006, 0), (0.56, 0.012, 0.56), "mat_rubber", bevel=0.004, part="base")
    m.box((0, 0.018, 0), (0.42, 0.012, 0.42), "mat_frame", bevel=0.004)
    m.box((0, 0.055, 0), (0.12, 0.07, 0.12), "mat_frame", bevel=0.008)
    m.node("yaw", pivot)
    m.disc((0, 0.085, 0), (0, 1, 0), 0.06, 0.012, "mat_chrome", "yaw", 28, chamfer=0.002)
    for s in (1, -1):
        m.box((s * 0.05, pivot.y, 0), (0.012, 0.07, 0.07), "mat_frame", node="yaw", bevel=0.004)
    m.node("sleeve", pivot, parent="yaw")
    m.tube((-0.044, pivot.y, 0), (0.044, pivot.y, 0), 0.012, "mat_chrome", "sleeve", 14)
    m.tube(pivot + Vector((0, 0, -0.02)), pivot + Vector((0, 0, -0.30)), 0.034, "mat_frame", "sleeve", 24, chamfer=0.004)
    m.disc(pivot + Vector((0, 0, -0.30)), (0, 0, 1), 0.038, 0.012, "mat_rubber", "sleeve", 24)
    m.point("sleeve_mouth", pivot + Vector((0, 0, -0.30)), node="sleeve")
    m.collider("sleeve", "cylinder", (0.034, 0.28, 0), pivot + Vector((0, 0, -0.16)), quat=quat_from_to((1, 0, 0), (0, 0, -1)), node="sleeve")
    # A bar slid in rests its end against the sleeve's stop, 3 cm out from the pivot, its axis down the sleeve.
    m.point("bar_end", pivot + Vector((0, 0, -0.03)), node="sleeve")
    m.params.update({"pivot": list(pivot), "barEndOffset": 0.03, "sleeveLength": 0.30})
    m.pivot("yaw", pivot, (0, 1, 0), -90, 90, node="yaw")
    m.pivot("sleeve", pivot, (1, 0, 0), -2, 70, node="sleeve")
    return m


def decline_bench():
    m = Machine(
        "decline-bench",
        "Decline Bench Press Station",
        facing="Lifter lies head-down toward -Z at 20°, knees hooked over the rollers at +Z; bar racks above the chest.",
        notes="Also the plain decline bench for sit-ups and dumbbell work.",
    )
    a = math.radians(20)
    hip = Vector((0, 0.56, 0.0))
    up = Vector((0, -math.sin(a), -math.cos(a)))
    nrm = Vector((0, math.cos(a), -math.sin(a)))
    pad_t = 0.07
    m.pad(hip + up * 0.47 - nrm * pad_t / 2, (0.30, pad_t, 0.94), rot=frame_quat(up, nrm), part="back_pad")
    m.box(hip + up * 0.47 - nrm * (pad_t + 0.007), (0.24, 0.012, 0.90), "mat_frame", rot=frame_quat(up, nrm), bevel=0.002)
    m.surface("back", hip, nrm, up)
    ta = math.radians(28)
    tu = Vector((0, math.sin(ta), math.cos(ta)))
    tn = Vector((0, math.cos(ta), -math.sin(ta)))
    m.pad(hip + Vector((0, 0, 0.02)) + tu * 0.17 - tn * pad_t / 2, (0.30, pad_t, 0.34), rot=frame_quat(tu, tn), part="seat_pad")
    m.surface("seat", hip + Vector((0, 0, 0.02)), tn, tu)
    knee = hip + Vector((0, 0, 0.02)) + tu * 0.40
    m.params.update({"hipPoint": list(hip), "declineDeg": 20})
    # roller_0 sits over the thighs just above the knees; roller_1 behind the calves just below them (the press
    # station's shin hold), or, slid down and out on its telescoping post, over the front of the ankles (the catalog's
    # sit-up and crunch hold).
    def roller(c, k, node=None):
        for s in (1, -1):
            m.revolve((s * 0.02, c.y, c.z), (s, 0, 0), [(0, 0), (0.05, 0.0), (0.056, 0.01), (0.056, 0.17), (0.05, 0.18), (0, 0.18)], "mat_pad", node, 24)
        m.tube((-0.02, c.y, c.z), (0.02, c.y, c.z), 0.03, "mat_chrome", node, 16)
        m.collider(f"roller_{k}", "capsule", (0.056, 0.30, 0), c, mat="mat_pad", node=node)
        # On the pad beside the hub, so the origin snaps to the foam's top, not the chrome between the two halves.
        m.surface(f"roller_{k}", c + Vector((0.10, 0, 0)), (0, 1, 0), (0, 0, 1), node=node)

    roller(knee + Vector((0, 0.06, 0.05)), 0)
    post_a, post_b = Vector((0, 0.07, knee.z + 0.12)), Vector((0, knee.y + 0.06, knee.z + 0.05))
    post_dir = (post_b - post_a).normalized()
    m.beam(post_a, post_b, 0.05, 0.05, up=(0, 0, 1))
    shin = knee + Vector((0, -0.12, 0.15))
    on_post = post_a + post_dir * post_dir.dot(shin - post_a)
    # The ankle setting: a knee bent about 90° over the seat's end puts the front of the ankle near (y 0.40, z 0.64).
    ankle = Vector((0, 0.40, 0.64))
    slide = (ankle.y - shin.y) / post_dir.y
    out = ankle.z - (shin.z + post_dir.z * slide)
    m.node("leg_slide", on_post)
    m.box(on_post, (0.07, 0.09, 0.07), "mat_frame", node="leg_slide", bevel=0.006)
    m.beam(on_post + Vector((0, 0, 0.03)), on_post + Vector((0, 0, 0.10)), 0.045, 0.045, node="leg_slide")
    A.pop_pin(m, on_post + Vector((0.035, 0, 0)), (1, 0, 0), node="leg_slide", knob=0.012)
    m.node("leg_roller", shin, parent="leg_slide")
    m.beam(shin - Vector((0, 0, 0.12)), shin, 0.032, 0.032, node="leg_roller")
    roller(shin, 1, node="leg_roller")
    m.rail("leg_slide", on_post, post_dir, slide, 0.0, node="leg_slide")
    m.rail("leg_roller", shin, (0, 0, 1), 0.0, out, node="leg_roller")
    m.params.update({"legSlide": slide, "legOut": out})
    m.beam((0, 0.07, -0.78), hip + up * 0.80 - nrm * (pad_t + 0.03), 0.07, 0.06, up=(1, 0, 0))
    m.beam((0, 0.07, 0.05), hip - nrm * (pad_t + 0.03), 0.07, 0.07, up=(0, 0, 1), part="seat_post")
    m.beam(hip - nrm * (pad_t + 0.03), hip + up * 0.80 - nrm * (pad_t + 0.03), 0.06, 0.05, up=(1, 0, 0))
    A.floor_beam_z(m, 0, -0.95, knee.z + 0.20, w=0.09)
    ux, uz = 0.56, -0.74
    m.beam((-ux, 0.042, -0.95), (ux, 0.042, -0.95), 0.075, 0.06, part="base_rear")
    m.beam((-0.30, 0.042, knee.z + 0.20), (0.30, 0.042, knee.z + 0.20), 0.07, 0.06)
    for x in (0.30, -0.30):
        A.floor_foot(m, x, knee.z + 0.20, 0.07, 0.08)
    for sx, tag in ((1, "L"), (-1, "R")):
        A.floor_beam_z(m, sx * ux, -0.95, -0.45, w=0.075)
        A.post(m, sx * ux, uz, 0.072, 1.26, part=f"upright_{tag}")
        m.beam((sx * ux, 0.10, -0.50), (sx * ux, 0.80, uz + 0.04), 0.05, 0.05, up=(1, 0, 0))
        hy = 1.12
        n = f"jhook_{tag}"
        m.node(n, (sx * ux, hy, uz + 0.075))
        m.box((sx * ux, hy + 0.02, uz + 0.0435), (0.075, 0.14, 0.012), "mat_frame", node=n, bevel=0.003)
        m.box((sx * ux, hy - 0.012, uz + 0.06), (0.06, 0.016, 0.10), "mat_frame", node=n, bevel=0.004)
        m.box((sx * ux, hy - 0.002, uz + 0.065), (0.056, 0.004, 0.08), "mat_rubber", node=n, bevel=0.001)
        m.box((sx * ux, hy + 0.025, uz + 0.112), (0.06, 0.065, 0.012), "mat_frame", node=n, bevel=0.004)
        m.collider(n, "box", (0.06, 0.03, 0.10), (sx * ux, hy - 0.015, uz + 0.06), node=n)
        m.hook(n, (sx * ux, hy, uz + 0.075), node=n)
        # The catalog wants the cradle about 5 cm under the locked-out bar, which here is near 1.07 m (g11b dossier).
        m.rail(n, (sx * ux, hy, uz + 0.075), (0, 1, 0), 0.90 - hy, 1.22 - hy, node=n)
    m.beam((-ux, 1.20, uz), (ux, 1.20, uz), 0.06, 0.06)
    m.params.update({"hookY": 1.12, "hookMin": 0.90, "hookMax": 1.22})
    return m


def ghd():
    m = Machine(
        "ghd",
        "Glute-Ham Developer",
        facing="Lifter lies prone along Z, head toward +Z, thighs on the round hip pad, feet against the rear footplate.",
        notes="`foot_carriage` slides along Z to fit the lifter's thigh length (`rails.foot_carriage`).",
    )
    pad_y, pad_z = 1.02, 0.05
    m.revolve((0.0, pad_y, pad_z), (1, 0, 0), [(0, -0.20), (0.11, -0.20), (0.13, -0.18), (0.13, 0.18), (0.11, 0.20), (0, 0.20)], "mat_pad", None, 40)
    m.collider("hip_pad", "cylinder", (0.13, 0.40, 0), (0, pad_y, pad_z), mat="mat_pad")
    m.surface("hip_pad", (0, pad_y + 0.13, pad_z), (0, 1, 0), (0, 0, 1))
    m.box((0, pad_y - 0.12, pad_z), (0.30, 0.04, 0.16), "mat_frame", bevel=0.006)
    m.beam((0, 0.07, pad_z), (0, pad_y - 0.14, pad_z), 0.08, 0.08, up=(0, 0, 1), part="pad_post")
    A.floor_beam_z(m, 0, -1.05, 0.65, w=0.09)
    m.beam((-0.32, 0.042, 0.65), (0.32, 0.042, 0.65), 0.07, 0.06)
    m.beam((-0.32, 0.042, -1.05), (0.32, 0.042, -1.05), 0.07, 0.06)
    for x in (0.32, -0.32):
        A.floor_foot(m, x, 0.65, 0.07, 0.08)
        A.floor_foot(m, x, -1.05, 0.07, 0.08)
    m.beam((0, 0.62, -0.95), (0, 0.62, pad_z - 0.05), 0.08, 0.08, part="rail_beam")
    m.beam((0, 0.07, -0.95), (0, 0.62, -0.95), 0.08, 0.08, up=(0, 0, 1))
    m.beam((0, 0.07, -0.62), (0, 0.58, -0.25), 0.06, 0.06, up=(1, 0, 0))
    car = Vector((0, 0.66, -0.62))
    m.node("foot_carriage", car)
    m.box(car + Vector((0, 0.0, 0)), (0.12, 0.10, 0.20), "mat_frame", node="foot_carriage", bevel=0.01)
    A.pop_pin(m, car + Vector((0.06, 0, 0.05)), (1, 0, 0), node="foot_carriage")
    m.beam(car, car + Vector((0, 0.52, -0.08)), 0.06, 0.06, node="foot_carriage", up=(0, 0, 1))
    plate_c = car + Vector((0, 0.48, -0.14))
    m.box(car + Vector((0, 0.50, -0.115)), (0.08, 0.08, 0.075), "mat_frame", node="foot_carriage", bevel=0.006)
    # The rollers sit on the lower shin, 17 cm out from the plate ("the top rollers should be just above the lowest part
    # of your shins by your ankles, while the bottom rollers should be just under your Achilles tendons", catalog GHD
    # sit-up): 7 cm left the foot no room between roller and plate, and 15 cm still pressed the lower roller into a
    # toes-down instep. The plate reaches 16 cm under the lower roller so a prone lifter's toes-down soles lie on it
    # ("your soles should be firmly contacting the footplate", GHD hip hinge).
    m.box(plate_c + Vector((0, -0.05, 0.09)), (0.03, 0.24, 0.17), "mat_frame", node="foot_carriage", bevel=0.004)
    m.box(plate_c + Vector((0, -0.08, 0)), (0.44, 0.46, 0.025), "mat_frame", node="foot_carriage", bevel=0.006, part="footplate")
    m.box(plate_c + Vector((0, -0.08, 0.014)), (0.40, 0.42, 0.004), "mat_tread", node="foot_carriage", bevel=0.001)
    m.footplate("feet", plate_c + Vector((0, -0.29, 0.0145)), (0, 0, 1), (0, 1, 0), 0.40, 0.0, 0.42, node="foot_carriage")
    for k, off in enumerate((Vector((0, 0.22, -0.02)), Vector((0, 0.40, -0.02)))):
        c = plate_c + Vector((0, -0.36, 0.19)) + off
        for s in (1, -1):
            m.revolve((s * 0.02, c.y, c.z), (s, 0, 0), [(0, 0), (0.045, 0.0), (0.05, 0.01), (0.05, 0.15), (0.045, 0.16), (0, 0.16)], "mat_pad", "foot_carriage", 24)
        m.tube((-0.03, c.y, c.z), (0.03, c.y, c.z), 0.014, "mat_chrome", "foot_carriage", 12)
        m.collider(f"ankle_roller_{k}", "capsule", (0.05, 0.26, 0), c, mat="mat_pad", node="foot_carriage")
    m.rail("foot_carriage", car, (0, 0, 1), -0.15, 0.20, node="foot_carriage")
    for sx, tag in ((1, "L"), (-1, "R")):
        g = Vector((sx * 0.28, pad_y - 0.05, pad_z - 0.05))
        m.beam((0, pad_y - 0.12, pad_z), g - Vector((sx * 0.02, 0, 0)), 0.03, 0.03)
        m.tube(g + Vector((0, 0, -0.08)), g + Vector((0, 0, 0.08)), 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", g, (0, 0, 1), (-sx, 0, 0), 0.016, 0.16, "neutral")
    return m


def slant_board():
    m = Machine(
        "slant-board",
        "Slant Board",
        facing="Long side across X; the deck rises toward -Z, so a lifter facing +Z stands heels-up.",
        notes="25° incline; turn it 180° (yawDeg) for toes-up calf stretches.",
    )
    w, d = 0.46, 0.50
    a = math.radians(25)
    hi = d * math.tan(a)
    m.params.update({"angleDeg": 25, "highY": hi})
    x0, x1 = -w / 2, w / 2
    z0, z1 = d / 2, -d / 2
    verts = [(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1), (x0, hi, z1), (x1, hi, z1)]
    faces = [(0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 5), (0, 4, 3), (3, 4, 5, 2)]
    m._emit(verts, faces, "mat_wood", None, None, (0, 0, 0))
    up = Vector((0, math.sin(a), -math.cos(a)))
    nrm = Vector((0, math.cos(a), math.sin(a)))
    mid = Vector((0, hi / 2, 0))
    for k in range(6):
        m.box(mid + up * (-0.20 + k * 0.08) + nrm * 0.002, (w - 0.06, 0.004, 0.035), "mat_tread", rot=frame_quat(up, nrm), bevel=0.001)
    m.collider("deck", "box", (w, 0.02, d / math.cos(a)), mid - nrm * 0.01, quat=frame_quat(up, nrm), mat="mat_wood")
    m.surface("deck", mid, nrm, up)
    return m


# ---------------------------------------------------------------------------
# Plate-loaded rows: chest-supported T-bar row and the iso-lateral row machine
# ---------------------------------------------------------------------------


def t_bar_row():
    m = Machine(
        "t-bar-row",
        "Chest-Supported T-Bar Row",
        facing="Lifter stands on the rear footplate facing +Z, inclined forward with the chest on the pad; the lever pivots at the front upright.",
        notes="`lever` turns about world X at its pivot; positive X rotation lifts the handles. Bind rests the lever on its stop with the arms hanging straight.",
    )
    # Body line from the feet to the shoulders rises about 35°, the chest pad square to it; the pivot sits level with
    # the handles at the top of the row, so they rise up and a little back.
    a = math.radians(35)
    along = Vector((0, math.sin(a), math.cos(a)))
    nrm = Vector((0, math.cos(a), -math.sin(a)))
    pad_top = Vector((0, 0.93, 0.48))
    pad_len = 0.42
    pad_c = pad_top - along * (pad_len / 2) - nrm * 0.035
    m.pad(pad_c, (0.28, 0.07, pad_len), rot=frame_quat(along, nrm), radius=0.026, part="chest_pad")
    m.box(pad_c - nrm * 0.042, (0.22, 0.012, pad_len - 0.05), "mat_frame", rot=frame_quat(along, nrm), bevel=0.002)
    m.surface("chest", pad_top - along * pad_len, nrm, along)
    under = pad_c - nrm * 0.06
    m.beam((0, 0.07, 0.12), under, 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    # Footplate: a low wedge under the feet, heels high and toes down 35°, where the line of a body leaning on the pad
    # meets the floor; flat footplates would ask the ankles to bend past their range.
    fa = math.radians(35)
    f_up = Vector((0, -math.sin(fa), math.cos(fa)))
    f_n = Vector((0, math.cos(fa), math.sin(fa)))
    f0 = Vector((0, 0.24, -0.80))
    q = frame_quat(f_up, f_n)
    f_c = f0 + f_up * 0.16
    m.box(f_c - f_n * 0.015, (0.50, 0.03, 0.34), "mat_frame", rot=q, bevel=0.006, part="footplate")
    m.box(f_c - f_n * 0.0005, (0.46, 0.003, 0.30), "mat_tread", rot=q, bevel=0.001)
    m.footplate("feet", f0, f_n, f_up, 0.46, 0.0, 0.32)
    m.beam((0, 0.07, -0.80), f_c - f_n * 0.04 - f_up * 0.08, 0.06, 0.06, up=(1, 0, 0))
    # Base and the front upright carrying the pivot.
    A.floor_beam_z(m, 0, -0.98, 1.70, w=0.09)
    for z in (-0.98, 1.62):
        m.beam((-0.30, 0.042, z), (0.30, 0.042, z), 0.07, 0.06)
        for x in (0.30, -0.30):
            A.floor_foot(m, x, z, 0.07, 0.08)
    pivot = Vector((0, 0.72, 1.56))
    for s in (1, -1):
        m.beam((s * 0.09, 0.07, 1.62), (s * 0.09, pivot.y + 0.06, pivot.z), 0.06, 0.06, up=(0, 0, 1), part=f"upright_{'L' if s > 0 else 'R'}")
    m.tube((-0.13, pivot.y, pivot.z), (0.13, pivot.y, pivot.z), 0.018, "mat_chrome", None, 16)
    # Lever stop under the handle end, low enough for straight arms with the shoulder blades let apart.
    hand = Vector((0, 0.24, 0.45))
    stop = Vector((0, 0.07, 0.62))
    m.beam((0, 0.07, stop.z), stop, 0.06, 0.06, up=(0, 0, 1))
    m.disc(stop + Vector((0, 0.012, 0)), (0, 1, 0), 0.035, 0.024, "mat_rubber", None, 20)
    # Lever: a beam from the pivot back to a cross yoke carrying the handles and the plate horns.
    m.node("lever", pivot)
    m.disc(pivot, (1, 0, 0), 0.05, 0.05, "mat_frame", "lever", 28, chamfer=0.004)
    yoke = hand + Vector((0, 0.05, 0.08))
    m.beam(pivot, yoke, 0.06, 0.05, node="lever", up=(1, 0, 0), part="lever")
    m.beam(yoke + Vector((0, 0, -0.02)), stop + Vector((0, 0.10, 0)), 0.04, 0.04, node="lever", up=(1, 0, 0))
    m.beam((-0.40, yoke.y, yoke.z), (0.40, yoke.y, yoke.z), 0.05, 0.05, node="lever", up=(0, 0, 1), part="yoke")
    lever_dir = (hand - pivot).normalized()
    for sx, tag in ((1, "L"), (-1, "R")):
        # Overhand: horizontal grips out at the yoke's ends, mildly outside the shoulders.
        g0 = Vector((sx * 0.20, hand.y, hand.z))
        g1 = Vector((sx * 0.34, hand.y, hand.z))
        m.beam((sx * 0.38, yoke.y, yoke.z), (sx * 0.38, hand.y, hand.z), 0.03, 0.03, node="lever", up=(0, 0, 1))
        m.beam((sx * 0.365, hand.y, hand.z), (sx * 0.395, hand.y, hand.z), 0.03, 0.03, node="lever", up=(0, 0, 1))
        m.tube(g0 - Vector((sx * 0.01, 0, 0)), g1 + Vector((sx * 0.03, 0, 0)), 0.011, "mat_chrome", "lever", 12)
        m.tube(g0, g1, 0.016, "mat_grip", "lever", 18, chamfer=0.003)
        m.disc(g1 + Vector((sx * 0.012, 0, 0)), (1, 0, 0), 0.022, 0.012, "mat_rubber", "lever", 18)
        m.handle(f"overhand_{tag}", (g0 + g1) / 2, (1, 0, 0), (0, 0, -1), 0.016, 0.14, "bar", node="lever")
        # Neutral: grips along the lever under the yoke, palms facing in.
        n_c = Vector((sx * 0.11, hand.y - 0.01, hand.z + 0.02))
        m.beam((sx * 0.11, yoke.y, yoke.z), n_c + lever_dir * 0.07 + Vector((0, 0.03, 0)), 0.025, 0.025, node="lever", up=(1, 0, 0))
        m.tube(n_c - lever_dir * 0.07, n_c + lever_dir * 0.07, 0.016, "mat_grip", "lever", 18, chamfer=0.003)
        m.handle(f"neutral_{tag}", n_c, lever_dir, (-sx, 0, 0), 0.016, 0.14, "neutral", node="lever")
        # Plate horns past the yoke's ends, forward of the hands.
        horn = Vector((sx * 0.36, yoke.y + 0.04, yoke.z + 0.22))
        m.beam((sx * 0.20, yoke.y, yoke.z), horn - Vector((sx * 0.04, 0.0, 0)), 0.04, 0.04, node="lever", up=(0, 1, 0))
        m.disc(horn, (1, 0, 0), 0.045, 0.02, "mat_frame", "lever", 24, chamfer=0.003)
        m.tube(horn, horn + Vector((sx * 0.24, 0, 0)), 0.025, "mat_chrome", "lever", 22, chamfer=0.003)
        m.point(f"horn_{tag}", horn + Vector((sx * 0.06, 0, 0)), node="lever")
    m.pivot("lever", pivot, (1, 0, 0), 0, 30, node="lever")
    m.params["pivot"] = list(pivot)
    return m


def row_machine():
    m = Machine(
        "row-machine",
        "Chest-Supported Plate-Loaded Row",
        facing="Lifter sits facing +Z with the chest on the upright pad; each lever pivots low in front and swings its handles back and a little down.",
        notes="`lever_L/R` turn about world X at their pivots; negative X rotation draws the handles back toward the lifter. Bind holds the levers upright, handles at full reach. `seat` slides in Y.",
    )
    seat_top = 0.48
    m.params["seatTopY"] = seat_top
    m.node("seat", (0, seat_top, -0.30))
    m.pad((0, seat_top - 0.035, -0.30), (0.36, 0.07, 0.34), node="seat", part="seat_pad")
    m.box((0, seat_top - 0.076, -0.30), (0.30, 0.012, 0.30), "mat_frame", node="seat", bevel=0.002)
    m.beam((0, seat_top - 0.08, -0.30), (0, 0.30, -0.30), 0.06, 0.06, node="seat", up=(0, 0, 1))
    m.surface("seat", (0, seat_top, -0.47), (0, 1, 0), (0, 0, 1), node="seat")
    m.rail("seat", (0, seat_top, -0.30), (0, 1, 0), -0.08, 0.10, node="seat")
    m.box((0, 0.21, -0.30), (0.08, 0.26, 0.08), "mat_frame", bevel=0.006, part="seat_sleeve")
    A.pop_pin(m, (0, 0.30, -0.255), (0, 0, 1))
    # Chest pad, leaning 8° toward the lifter at the top.
    ca = math.radians(8)
    c_up = Vector((0, math.cos(ca), -math.sin(ca)))
    c_n = Vector((0, -math.sin(ca), -math.cos(ca)))
    c_low = Vector((0, 0.80, -0.10))
    c_len = 0.34
    c_c = c_low + c_up * (c_len / 2) - c_n * 0.035
    # Narrow, so the arms pass either side of it as the elbows come back tucked.
    m.pad(c_c, (0.22, 0.07, c_len), rot=frame_quat(c_up, c_n), radius=0.026, part="chest_pad")
    m.box(c_c - c_n * 0.042, (0.16, 0.012, c_len - 0.05), "mat_frame", rot=frame_quat(c_up, c_n), bevel=0.002)
    m.surface("chest", c_low, c_n, c_up)
    m.beam((0, 0.07, 0.02), c_c - c_n * 0.06 - c_up * 0.10, 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    # Base.
    A.floor_beam_z(m, 0, -0.62, 0.70, w=0.09)
    for z in (-0.62, 0.62):
        m.beam((-0.46, 0.042, z), (0.46, 0.042, z), 0.07, 0.06)
        for x in (0.46, -0.46):
            A.floor_foot(m, x, z, 0.07, 0.08)
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.46, -0.62, 0.62, w=0.07, feet=False)
    # Levers: each pivots on a bearing ahead of the knees, under the handles at full reach, so the handles arc back and
    # down to the lower chest as they are drawn in.
    py, pz, px = 0.45, 0.36, 0.40
    for sx, tag in ((1, "L"), (-1, "R")):
        n = f"lever_{tag}"
        pivot = Vector((sx * px, py, pz))
        m.beam((sx * 0.46, 0.07, pz), (sx * 0.46, py + 0.05, pz), 0.07, 0.07, up=(0, 0, 1))
        m.tube((sx * 0.43, py, pz), (sx * 0.50, py, pz), 0.02, "mat_chrome", None, 16)
        m.node(n, pivot)
        m.disc(pivot, (1, 0, 0), 0.055, 0.05, "mat_frame", n, 28, chamfer=0.004)
        top = Vector((sx * 0.32, 1.19, pz))
        m.beam(pivot, top, 0.06, 0.05, node=n, up=(0, 0, 1), part=f"lever_{tag}")
        # Neutral grip: a vertical handle hung from the lever top on the inside, open below so the forearm leaves the
        # fist without meeting the frame.
        g = Vector((sx * 0.22, 1.10, pz + 0.02))
        m.beam(top + Vector((0, -0.02, 0)), Vector((sx * 0.22, 1.23, pz + 0.02)), 0.03, 0.03, node=n, up=(0, 0, 1))
        m.tube(g + Vector((0, -0.11, 0)), g + Vector((0, 0.12, 0)), 0.016, "mat_grip", n, 18, chamfer=0.003)
        m.disc(g + Vector((0, -0.115, 0)), (0, 1, 0), 0.022, 0.012, "mat_rubber", n, 18)
        m.handle(f"neutral_{tag}", g, (0, 1, 0), (-sx, 0, 0), 0.016, 0.20, "neutral", node=n)
        # Overhand grip: a horizontal bar above it.
        o0 = Vector((sx * 0.14, 1.29, pz + 0.02))
        o1 = Vector((sx * 0.28, 1.29, pz + 0.02))
        m.beam(Vector((sx * 0.30, 1.19, pz)), Vector((sx * 0.30, 1.29, pz + 0.02)), 0.03, 0.03, node=n, up=(0, 0, 1))
        m.tube(o0, o1, 0.016, "mat_grip", n, 18, chamfer=0.003)
        m.disc(o0 - Vector((sx * 0.01, 0, 0)), (1, 0, 0), 0.022, 0.012, "mat_rubber", n, 18)
        m.handle(f"overhand_{tag}", (o0 + o1) / 2, (1, 0, 0), (0, -1, 0), 0.016, 0.14, "bar", node=n)
        # Plate horn on a forward arm from the pivot: drawing the handles back lifts it.
        horn = Vector((sx * 0.52, py, pz + 0.32))
        m.beam(pivot + Vector((sx * 0.03, 0, 0)), horn - Vector((sx * 0.04, 0, 0)), 0.05, 0.05, node=n, up=(0, 1, 0))
        m.disc(horn, (1, 0, 0), 0.045, 0.02, "mat_frame", n, 24, chamfer=0.003)
        m.tube(horn, horn + Vector((sx * 0.22, 0, 0)), 0.025, "mat_chrome", n, 22, chamfer=0.003)
        m.point(f"horn_{tag}", horn + Vector((sx * 0.06, 0, 0)), node=n)
        m.pivot(n, pivot, (1, 0, 0), -50, 10, node=n)
    m.params.update({"leverPivot": [px, py, pz]})
    return m


MACHINES = [
    adjustable_bench,
    power_rack,
    olympic_incline_bench,
    dual_adjustable_pulley,
    cable_crossover,
    single_cable_tower,
    lat_pulldown,
    seated_cable_row,
    smith_machine,
    leg_press_45,
    seated_leg_press,
    leg_extension,
    seated_leg_curl,
    chest_press_machine,
    dip_pullup_station,
    preacher_bench,
    back_extension_bench,
    plyo_box,
    aerobic_step,
    landmine,
    decline_bench,
    ghd,
    slant_board,
    t_bar_row,
    row_machine,
    *LEVER_MACHINES,
]
