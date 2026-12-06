"""Small props and the floor pieces they are used with: gymnastic rings, the suspension trainer, the weighted vest,
ankle weights, sliders, bench-press boards, push-up handles, battle-rope ends, band grips, the wrist roller, and the
seal-row bench, push/pull sled, BOSU, battle-rope anchor, split-squat stand, sit-up foot anchor and wall panel.

Dimensions, sources and how exercises use each one: `docs/machines/small-props.md`.
"""

import math

from mathutils import Vector

from assemblies import floor_foot, pop_pin, post
from lib import Machine, quat_from_to


def _strap(m, points, width, thick, mat="mat_cable", node=None, side=(1, 0, 0)):
    """Flat webbing along a polyline: `width` across `side`, `thick` out of the plane that holds the line and `side`."""
    s = Vector(side)
    for a, b in zip(points, points[1:]):
        a, b = Vector(a), Vector(b)
        up = s.cross(b - a).normalized()
        m.beam(a, b, width, thick, mat, node, up=tuple(up), bevel=min(0.0015, thick * 0.3), extend=thick)


# ---------------------------------------------------------------------------
# Props
# ---------------------------------------------------------------------------


def prop_gym_ring():
    m = Machine(
        "prop-gym-ring",
        "Gymnastic Ring",
        kind="prop",
        facing="Ring in the X-Y plane; the middle of its lower arc is the origin and runs along X; the strap's buckle and eye are above (+Y).",
        notes="One ring; a pair hangs 0.50 m apart. The strap above the eye is a tether to the bar.",
    )
    inner, prof = 0.09, 0.014
    r = inner + prof
    m.params.update({"innerDiameter": 2 * inner, "profile": 2 * prof, "ringRadius": r})
    m.torus((0, r, 0), (0, 0, 1), r, prof, "mat_wood", None, 48, 12)
    top = 2 * r + prof
    # The strap passes through the ring and doubles back up to the cam buckle: one layer each side of the ring.
    for sz in (1, -1):
        m.box((0, 2 * r + 0.07, sz * 0.017), (0.036, 0.14, 0.004), "mat_cable", bevel=0.001)
    m.box((0, 2 * r + 0.008, 0), (0.036, 0.016, 0.038), "mat_cable", bevel=0.004)
    m.box((0, top + 0.14, 0), (0.048, 0.04, 0.03), "mat_chrome", bevel=0.004)
    m.box((0, top + 0.17, 0), (0.036, 0.03, 0.004), "mat_cable", bevel=0.001)
    m.point("eye", (0, top + 0.18, 0))
    m.point("centre", (0, r, 0))
    # Hanging under it the palm faces up into the lower arc; pressing down on it (a dip, a push-up) it faces down.
    m.handle("hang", (0, 0, 0), (1, 0, 0), (0, 1, 0), prof, 0.10, "hang")
    m.handle("support", (0, 0, 0), (1, 0, 0), (0, -1, 0), prof, 0.10, "neutral")
    m.collider("upper_arc", "capsule", (prof, 0.12, 0), (0, 2 * r, 0), mat="mat_wood")
    for sx in (1, -1):
        m.collider(f"side_{'L' if sx > 0 else 'R'}", "capsule", (prof, 0.12, 0), (sx * r, r, 0), quat_from_to((1, 0, 0), (0, 1, 0)), mat="mat_wood")
    return m


def prop_suspension_handle():
    m = Machine(
        "prop-suspension-handle",
        "Suspension Trainer Handle",
        kind="prop",
        facing="Foam handle along X through the origin; its webbing triangle rises to the strap's eye above (+Y).",
    )
    half, r = 0.0675, 0.016
    m.params.update({"handleLength": 2 * half, "radius": r})
    m.tube((-half - 0.008, 0, 0), (half + 0.008, 0, 0), 0.010, "mat_chrome", None, 14)
    m.tube((-half, 0, 0), (half, 0, 0), r, "mat_grip", None, 24, chamfer=0.004, part="foam")
    for sx in (1, -1):
        m.disc((sx * (half + 0.004), 0, 0), (1, 0, 0), 0.014, 0.008, "mat_rubber", None, 18)
        _strap(m, [(sx * (half + 0.012), 0.0, 0), (sx * 0.02, 0.15, 0)], 0.004, 0.025, side=(0, 0, 1))
    m.box((0, 0.162, 0), (0.05, 0.03, 0.006), "mat_cable", bevel=0.001)
    m.torus((0, 0.19, 0), (0, 0, 1), 0.014, 0.0045, "mat_chrome", None, 24, 10)
    m.point("eye", (0, 0.205, 0))
    m.handle("grip", (0, 0, 0), (1, 0, 0), (0, 1, 0), r, 2 * half, "hang")
    return m


def prop_suspension_anchor():
    m = Machine(
        "prop-suspension-anchor",
        "Suspension Trainer Anchor",
        kind="prop",
        facing="Its loop wraps a bar running along X through the origin; the anchor strap hangs to the carabiner where both arms split (point `split`).",
    )
    m.torus((0, 0, 0), (1, 0, 0), 0.026, 0.004, "mat_cable", None, 24, 8)
    m.box((0, -0.15, 0), (0.035, 0.25, 0.006), "mat_cable", bevel=0.001)
    m.box((0, -0.285, 0), (0.03, 0.03, 0.012), "mat_accent", bevel=0.003)
    m.torus((0, -0.33, 0), (0, 0, 1), 0.026, 0.005, "mat_chrome", None, 24, 10)
    m.point("split", (0, -0.355, 0))
    m.params["strapLength"] = 0.355
    return m


# Shoulder strap path in the thoracic joint's frame, (y, z): 1-2 cm off the skin from the front panel's top, over the
# trapezius, down to the back panel. Measured on the lifter's bind-pose mesh.
VEST_STRAP = [(0.225, 0.192), (0.248, 0.178), (0.278, 0.150), (0.305, 0.115), (0.352, 0.03), (0.338, -0.045), (0.300, -0.095), (0.240, -0.118)]


def _panel(m, inner_lo, inner_hi, t, w, out, part):
    """A weight panel whose inner face runs from `inner_lo` to `inner_hi` ((y, z) in the thoracic frame); it is `t`
    thick toward `out` (+1 in front of the chest, -1 behind the back), with three stitched pocket rows on its face."""
    lo, hi = Vector((0, *inner_lo)), Vector((0, *inner_hi))
    up = (hi - lo).normalized()
    normal = Vector((1, 0, 0)).cross(up) * out
    q = quat_from_to((0, 1, 0), up)
    centre = (lo + hi) / 2 + normal * (t / 2)
    m.pad(centre, (w, (hi - lo).length, t), "mat_pad", rot=q, radius=0.012, part=part)
    for k in (-1, 0, 1):
        m.box(centre + up * (k * 0.075) + normal * (t / 2 + 0.001), (w - 0.03, 0.006, 0.004), "mat_accent", rot=q, bevel=0.001)
    return centre + normal * (t / 2)


def prop_weighted_vest():
    m = Machine(
        "prop-weighted-vest",
        "Weighted Vest",
        kind="prop",
        facing="Worn: its origin is the thoracic joint and its axes are that joint's (Y up the spine, Z out of the chest, X to the lifter's left).",
        notes="Front and back weight panels 0.28 wide, 3.5 cm thick, joined over the shoulders. No side straps: the hanging arms rest where they would run.",
    )
    w, t = 0.28, 0.035
    # Inner faces lean with the chest and the upper back, about a centimetre off the skin at their closest.
    front = ((-0.03, 0.150), (0.235, 0.181))
    back = ((0.01, -0.076), (0.25, -0.099))
    chest = _panel(m, *front, t, w, 1, "front")
    upper_back = _panel(m, *back, t, w, -1, "back")
    for sx in (1, -1):
        _strap(m, [(sx * 0.105, y, z) for y, z in VEST_STRAP], 0.045, 0.008)
    m.point("chest", tuple(chest))
    m.point("back", tuple(upper_back))
    m.params.update({"panelWidth": w, "panelThickness": t})
    return m


def prop_ankle_weight():
    m = Machine(
        "prop-ankle-weight",
        "Ankle Weight",
        kind="prop",
        facing="Worn round the shin, axis along Y; origin on the shin's axis at the cuff's middle; the velcro tab faces forward (+Z).",
        notes="Sized for the lifter's lower shin, 2.5 cm clear of the skin inside and above the ankle's crease.",
    )
    ri, ro, h = 0.052, 0.078, 0.075
    c = 0.008
    prof = [(ri, -h / 2 + c), (ri + c, -h / 2), (ro - c, -h / 2), (ro, -h / 2 + c), (ro, h / 2 - c), (ro - c, h / 2), (ri + c, h / 2), (ri, h / 2 - c)]
    m.revolve((0, 0, 0), (0, 1, 0), prof, "mat_pad", None, 40, closed=True)
    m.box((0, 0, ro + 0.003), (0.07, 0.05, 0.008), "mat_accent", bevel=0.002)
    m.box((0, 0, ro + 0.009), (0.03, 0.03, 0.006), "mat_chrome", bevel=0.002)
    m.params.update({"innerRadius": ri, "outerRadius": ro, "height": h, "kneeOffset": -0.375})
    m.point("load", (0, 0, 0))
    return m


def prop_slider():
    m = Machine(
        "prop-slider",
        "Core Slider",
        kind="prop",
        facing="Disc lying flat with its underside's centre at the origin; the grippy top faces +Y.",
    )
    r, t = 0.089, 0.008
    m.revolve((0, 0, 0), (0, 1, 0), [(0, 0), (r - 0.004, 0), (r, 0.003), (r, t - 0.002), (r - 0.003, t), (0, t)], "mat_accent", None, 48)
    m.disc((0, t + 0.0008, 0), (0, 1, 0), r - 0.012, 0.0016, "mat_tread", None, 40)
    m.surface("top", (0, t + 0.0016, 0), (0, 1, 0), (0, 0, 1))
    m.collider("disc", "cylinder", (r, t, 0), (0, t / 2, 0), quat_from_to((1, 0, 0), (0, 1, 0)), mat="mat_rubber")
    m.params.update({"radius": r, "thickness": t + 0.0016})
    return m


BOARDS = [("half", 0.019), ("1", 0.038), ("2", 0.076), ("3", 0.114), ("4", 0.152)]


def prop_bench_board(tag, thick):
    m = Machine(
        f"prop-bench-board-{tag}",
        f"Bench Press Board ({tag} board)",
        kind="prop",
        facing="Strapped under a bar running along X through the origin; the board hangs below it (-Y), its chest face down.",
    )
    bar_r = 0.0145
    w, d = 0.14, 0.10
    top = -bar_r - 0.001
    layers = max(1, round(thick / 0.038)) if thick >= 0.038 else 1
    lt = thick / layers
    for k in range(layers):
        y0 = top - k * lt
        m.box((0, y0 - lt / 2, 0), (w - 0.002 * (k % 2), lt - 0.0012, d), "mat_wood", bevel=0.003)
    # Two velcro straps round the bar and the stack.
    for sx in (1, -1):
        x = sx * 0.045
        lo = top - thick - 0.003
        hi = bar_r + 0.004
        for sz in (1, -1):
            m.box((x, (lo + hi) / 2, sz * (d / 2 + 0.002)), (0.025, hi - lo, 0.004), "mat_cable", bevel=0.001)
        m.box((x, hi - 0.002, 0), (0.025, 0.004, d + 0.008), "mat_cable", bevel=0.001)
        m.box((x, lo + 0.002, 0), (0.025, 0.004, d + 0.008), "mat_cable", bevel=0.001)
    face = top - thick - 0.004
    m.surface("face", (0, face, 0), (0, -1, 0), (0, 0, 1))
    m.point("touch", (0, face, 0))
    m.collider("board", "box", (w, thick, d), (0, top - thick / 2, 0), mat="mat_wood")
    m.params.update({"thickness": thick, "faceBelowBar": -face, "width": w, "depth": d})
    return m


def prop_push_up_handle():
    m = Machine(
        "prop-push-up-handle",
        "Push-Up Handle",
        kind="prop",
        facing="Foam handle along X through the origin; its two U-shaped steel feet stand on the floor 0.111 m below.",
    )
    gy = 0.111
    half = 0.06
    r = 0.016
    m.params.update({"gripHeight": gy, "handleLength": 2 * half, "footprint": [0.24, 0.146]})
    m.tube((-half - 0.03, 0, 0), (half + 0.03, 0, 0), 0.011, "mat_frame", None, 16)
    m.tube((-half, 0, 0), (half, 0, 0), r, "mat_grip", None, 24, chamfer=0.004, part="foam")
    foot_r = 0.011
    fy = -gy + foot_r
    for sx, tag in ((1, "L"), (-1, "R")):
        x = sx * 0.105
        m.sweep([(sx * (half + 0.03), 0, 0), (x, -0.03, 0), (x, fy + 0.02, 0)], 0.011, "mat_frame", None, 14, fillet=0.03)
        m.tube((x, fy, -0.073), (x, fy, 0.073), foot_r, "mat_frame", None, 16, part=f"foot_{tag}")
        m.tube((x, fy + 0.005, 0), (x, fy + 0.02, 0), 0.011, "mat_frame", None, 14)
        for sz in (1, -1):
            m.revolve((x, fy, sz * 0.073), (0, 0, sz), [(0, 0), (0.013, 0.0), (0.013, 0.012), (0, 0.016)], "mat_rubber", None, 16)
    m.handle("grip", (0, 0, 0), (1, 0, 0), (0, -1, 0), r, 2 * half, "bar")
    m.point("floor", (0, -gy, 0))
    return m


def prop_battle_rope_end():
    m = Machine(
        "prop-battle-rope-end",
        "Battle Rope End",
        kind="prop",
        facing="The rope end in the fist: the handle sleeve runs along Y through the origin; the rope leaves along +Y at point `rope`.",
    )
    r = 0.019
    m.tube((0, -0.10, 0), (0, 0.13, 0), r, "mat_cable", None, 18)
    m.tube((0, -0.09, 0), (0, 0.09, 0), r + 0.0015, "mat_grip", None, 20)
    m.revolve((0, -0.10, 0), (0, -1, 0), [(0, 0), (r + 0.002, 0.0), (r + 0.003, 0.015), (0, 0.022)], "mat_rubber", None, 18)
    m.point("rope", (0, 0.13, 0))
    m.handle("grip", (0, 0, 0), (0, 1, 0), (-1, 0, 0), r + 0.0015, 0.16, "neutral")
    m.params["radius"] = r
    return m


def prop_band_grip():
    m = Machine(
        "prop-band-grip",
        "Band Grip",
        kind="prop",
        facing="The doubled band bunched in the fist along X through the origin; the band leaves it below (-Y) at the eye.",
    )
    r = 0.012
    m.revolve((0, 0, 0), (1, 0, 0), [(0, -0.037), (r * 0.7, -0.036), (r, -0.03), (r, 0.03), (r * 0.7, 0.036), (0, 0.037)], "mat_grip", None, 20)
    m.sweep([(0.02, -0.004, 0), (0.008, -0.03, 0)], 0.005, "mat_grip", None, 10)
    m.sweep([(-0.02, -0.004, 0), (-0.008, -0.03, 0)], 0.005, "mat_grip", None, 10)
    m.point("eye", (0, -0.035, 0))
    m.handle("grip", (0, 0, 0), (1, 0, 0), (0, 1, 0), 0.012, 0.06, "hang")
    return m


def prop_wrist_roller():
    m = Machine(
        "prop-wrist-roller",
        "Wrist Roller",
        kind="prop",
        facing="Tube along X through the origin; the strap is fixed at its middle and leaves it on the near (-Z) side for curls, the far side for extensions.",
    )
    r, half = 0.0255, 0.195
    m.params.update({"radius": r, "length": 2 * half, "strapLength": 1.49})
    m.tube((-half, 0, 0), (half, 0, 0), r, "mat_chrome", None, 28, chamfer=0.003, part="tube")
    for sx, tag in ((1, "L"), (-1, "R")):
        m.tube((sx * 0.045, 0, 0), (sx * 0.19, 0, 0), r + 0.0006, "mat_grip", None, 28)
        m.handle(f"grip_{tag}", (sx * 0.1175, 0, 0), (1, 0, 0), (0, -1, 0), r, 0.145, "bar")
    # A few wraps of strap round the middle.
    m.disc((0, 0, 0), (1, 0, 0), r + 0.004, 0.038, "mat_cable", None, 28)
    m.point("strap_near", (0, 0, -(r + 0.004)))
    m.point("strap_far", (0, 0, r + 0.004))
    return m


def prop_wrist_roller_pin():
    m = Machine(
        "prop-wrist-roller-pin",
        "Wrist Roller Loading Pin",
        kind="prop",
        facing="Hangs from its eye at the origin; the pin runs down (-Y) to the flange the plates rest on (point `plate`).",
    )
    m.torus((0, -0.015, 0), (0, 0, 1), 0.014, 0.004, "mat_chrome", None, 24, 10)
    m.tube((0, -0.03, 0), (0, -0.20, 0), 0.0245, "mat_chrome", None, 24, chamfer=0.003)
    m.disc((0, -0.206, 0), (0, 1, 0), 0.045, 0.012, "mat_frame", None, 28, chamfer=0.002)
    m.point("plate", (0, -0.20, 0))
    m.point("hang", (0, 0, 0))
    return m


# ---------------------------------------------------------------------------
# Floor pieces
# ---------------------------------------------------------------------------


def seal_row_bench():
    m = Machine(
        "seal-row-bench",
        "Seal Row Bench",
        facing="Lifter lies prone along the pad facing down, head toward +Z past the pad's end; the bar cradles sit under the neck.",
        notes="`top` slides the pad down from 1.13 m (Rogue) to 0.70 m; `cradle_L/R` set the bar's rest height.",
    )
    pad_top, pad_len, pad_w, pad_t = 1.13, 1.19, 0.30, 0.064
    head_z = 0.30
    tail_z = head_z - pad_len
    pz = (head_z + tail_z) / 2
    plate_t = 0.012
    beam_h = 0.07
    m.node("top", (0, pad_top, pz))
    m.pad((0, pad_top - pad_t / 2, pz), (pad_w, pad_t, pad_len), "mat_pad", node="top", radius=0.02, part="pad")
    # The pad's head half sits on a steel plate alone, so the bar can rise to it under the chest.
    under = pad_top - pad_t - 0.0005
    m.box((0, under - plate_t / 2, (head_z - 0.02 - 0.20) / 2), (pad_w - 0.02, plate_t, head_z - 0.02 + 0.20), "mat_frame", node="top", bevel=0.003, part="stop_plate")
    beam_y = under - beam_h / 2
    m.beam((0, beam_y, tail_z + 0.04), (0, beam_y, -0.18), 0.08, beam_h, node="top", part="spine")
    legs = (-0.25, tail_z + 0.10)
    sleeve_top = 0.62
    for lz in legs:
        m.beam((-0.16, beam_y, lz), (0.16, beam_y, lz), 0.06, beam_h - 0.01, node="top")
        for sx in (1, -1):
            x = sx * 0.12
            m.box((x, (beam_y - beam_h / 2 + 0.53) / 2, lz), (0.05, beam_y - beam_h / 2 - 0.53, 0.05), "mat_chrome", node="top", bevel=0.004)
            post(m, x, lz, 0.07, sleeve_top, 0.065, 0.065)
            pop_pin(m, (x + sx * 0.0325, sleeve_top - 0.08, lz), (sx, 0, 0))
        m.beam((-0.45, 0.042, lz), (0.45, 0.042, lz), 0.075, 0.06)
        for sx in (1, -1):
            floor_foot(m, sx * 0.45, lz)
    up_z = head_z + 0.07
    cradle_y = 0.40
    for sx, tag in ((1, "L"), (-1, "R")):
        x = sx * 0.45
        m.beam((x, 0.042, legs[1]), (x, 0.042, up_z + 0.04), 0.075, 0.06)
        floor_foot(m, x, up_z + 0.04)
        post(m, x, up_z, 0.072, 0.66, 0.06, 0.06)
        node = f"cradle_{tag}"
        m.node(node, (x, cradle_y, up_z))
        m.box((x, cradle_y + 0.02, up_z), (0.075, 0.12, 0.075), "mat_frame", node=node, bevel=0.004)
        m.beam((x, cradle_y - 0.012, up_z - 0.03), (x, cradle_y - 0.012, head_z - 0.12), 0.05, 0.024, node=node)
        m.box((x, cradle_y + 0.02, head_z - 0.125), (0.05, 0.04, 0.012), "mat_frame", node=node, bevel=0.003)
        m.box((x, cradle_y + 0.0015, head_z - 0.06), (0.048, 0.003, 0.11), "mat_rubber", node=node, bevel=0.001)
        pop_pin(m, (x, cradle_y + 0.04, up_z + 0.0375), (0, 0, 1), node)
        m.hook(f"cradle_{tag}", (x, cradle_y + 0.003, head_z - 0.06), node)
        m.rail(f"cradle_{tag}", (x, cradle_y, up_z), (0, 1, 0), -0.10, 0.10, node)
    m.beam((-0.45, 0.042, up_z + 0.04), (0.45, 0.042, up_z + 0.04), 0.075, 0.06)
    m.surface("pad", (0, pad_top, pz), (0, 1, 0), (0, 0, 1), "top")
    m.surface("bar_stop", (0, under - plate_t, 0.10), (0, -1, 0), (0, 0, 1), "top")
    m.point("head_end", (0, pad_top, head_z), "top")
    m.rail("pad_height", (0, pad_top, pz), (0, 1, 0), -0.43, 0.0, "top")
    m.params.update({
        "padTop": pad_top,
        "padTopRange": [0.70, pad_top],
        "padLength": pad_len,
        "padWidth": pad_w,
        "padThickness": pad_t,
        "headZ": head_z,
        "tailZ": tail_z,
        "barStopBelowPad": pad_top - (under - plate_t),
        "cradleY": cradle_y + 0.003,
        "cradleRange": [cradle_y - 0.10 + 0.003, cradle_y + 0.10 + 0.003],
        "cradleZ": head_z - 0.06,
        "uprightX": 0.45,
    })
    return m


def push_pull_sled():
    m = Machine(
        "push-pull-sled",
        "Push/Pull Sled",
        facing="Lifter behind it (-Z) pushing toward +Z on the posts, or facing it and walking back on a strap from the rear eye.",
        notes="`sled` translates the whole sled along Z (rail `travel`).",
    )
    skid_x, skid_w = 0.28, 0.06
    z0, z1 = -0.50, 0.50
    post_x, post_z, post_r, post_top = 0.25, -0.40, 0.025, 1.0
    m.node("sled", (0, 0, 0))
    for sx, tag in ((1, "L"), (-1, "R")):
        x = sx * skid_x
        m.box((x, 0.006, 0), (skid_w, 0.012, z1 - z0 - 0.08), "mat_frame", node="sled", bevel=0.003, part=f"skid_{tag}")
        m.sweep([(x, 0.006, z1 - 0.06), (x, 0.03, z1), (x, 0.06, z1 + 0.02)], 0.006, "mat_frame", "sled", 10, fillet=0.03)
        m.sweep([(x, 0.006, z0 + 0.06), (x, 0.03, z0), (x, 0.06, z0 - 0.02)], 0.006, "mat_frame", "sled", 10, fillet=0.03)
        m.beam((x, 0.035, z0 + 0.06), (x, 0.035, z1 - 0.06), 0.04, 0.05, node="sled")
    for z in (z0 + 0.08, 0.05, z1 - 0.08):
        m.beam((-skid_x, 0.05, z), (skid_x, 0.05, z), 0.05, 0.03, node="sled")
    m.box((0, 0.07, 0.05), (0.30, 0.012, 0.30), "mat_frame", node="sled", bevel=0.003, part="deck")
    horn_base, horn_tip = 0.076, 0.42
    m.tube((0, horn_base, 0.05), (0, horn_tip, 0.05), 0.025, "mat_chrome", "sled", 24, chamfer=0.003, part="horn")
    m.point("horn_C", (0, horn_base, 0.05), "sled")
    m.point("hornTip_C", (0, horn_tip, 0.05), "sled")
    for sx, tag in ((1, "L"), (-1, "R")):
        x = sx * post_x
        m.beam((sx * skid_x, 0.06, post_z), (x, 0.06, post_z), 0.05, 0.04, node="sled")
        m.tube((x, 0.04, post_z), (x, post_top, post_z), post_r, "mat_frame", "sled", 22, part=f"post_{tag}")
        m.tube((x, 0.55, post_z), (x, post_top - 0.02, post_z), post_r + 0.0012, "mat_grip", "sled", 22)
        m.revolve((x, post_top, post_z), (0, 1, 0), [(0, 0), (post_r + 0.002, 0), (post_r + 0.002, 0.01), (0, 0.014)], "mat_rubber", "sled", 20)
        m.handle(f"post_{tag}", (x, 0.80, post_z), (0, 1, 0), (0, 0, 1), post_r + 0.0012, 0.40, "neutral", "sled")
    for name, y in (("bar_low", 0.21), ("bar_high", 0.44)):
        m.tube((-post_x, y, post_z), (post_x, y, post_z), 0.019, "mat_frame", "sled", 18, part=name)
        m.tube((-post_x + 0.04, y, post_z), (post_x - 0.04, y, post_z), 0.0202, "mat_grip", "sled", 18)
        m.handle(name, (0, y, post_z), (1, 0, 0), (0, 0, 1), 0.0202, 2 * post_x - 0.08, "bar", "sled")
    for name, z in (("eye_front", z1 - 0.03), ("eye_rear", z0 + 0.03)):
        s = 1 if z > 0 else -1
        m.box((0, 0.08, z - s * 0.02), (0.06, 0.02, 0.05), "mat_frame", node="sled", bevel=0.003)
        m.torus((0, 0.11, z), (1, 0, 0), 0.022, 0.006, "mat_chrome", "sled", 24, 10)
        m.point(name, (0, 0.11, z + s * 0.02), "sled")
    m.rail("travel", (0, 0, 0), (0, 0, 1), -3.0, 3.0, "sled")
    m.params.update({"emptyKg": 34, "footprint": [2 * skid_x + skid_w, z1 - z0], "postX": post_x, "postZ": post_z, "postTop": post_top, "hornBase": horn_base})
    return m


def bosu_balance_trainer():
    m = Machine(
        "bosu-balance-trainer",
        "BOSU Balance Trainer",
        facing="Built dome up on its flat platform; the factory turns it platform up (dome down) for push-ups.",
        notes="Static: its rocking isn't modelled.",
    )
    a, plat, cap = 0.325, 0.04, 0.21
    rs = (a * a + cap * cap) / (2 * cap)
    cy = plat + cap - rs
    prof = [(0.0, plat)]
    base = math.asin(min(1.0, (a - 0.008) / rs))
    for k in range(17):
        ang = base * (1 - k / 16)
        prof.append((rs * math.sin(ang), cy + rs * math.cos(ang)))
    prof[1] = (a - 0.008, plat)
    m.revolve((0, 0, 0), (0, 1, 0), prof, "mat_pad", None, 56, cap_start=False, cap_end=False)
    m.revolve((0, 0, 0), (0, 1, 0), [(0, 0), (a - 0.006, 0), (a, 0.006), (a, plat - 0.004), (a - 0.004, plat + 0.002), (0, plat + 0.002)], "mat_frame", None, 56)
    # Moulded hand holds on the rim.
    for sx in (1, -1):
        m.box((sx * (a - 0.03), plat / 2, 0), (0.03, plat * 0.6, 0.12), "mat_rubber", bevel=0.006)
    m.collider("platform", "cylinder", (a, plat, 0), (0, plat / 2, 0), quat_from_to((1, 0, 0), (0, 1, 0)), mat="mat_frame")
    m.collider("dome_low", "cylinder", (0.27, 0.11, 0), (0, plat + 0.055, 0), quat_from_to((1, 0, 0), (0, 1, 0)), mat="mat_pad")
    m.collider("dome_high", "cylinder", (0.17, 0.10, 0), (0, plat + 0.15, 0), quat_from_to((1, 0, 0), (0, 1, 0)), mat="mat_pad")
    m.surface("dome", (0, plat + cap, 0), (0, 1, 0), (0, 0, 1))
    m.surface("platform", (0, 0, 0), (0, -1, 0), (0, 0, 1))
    for sx, tag in ((1, "L"), (-1, "R")):
        m.surface(f"rim_{tag}", (sx * 0.27, 0, 0), (0, -1, 0), (0, 0, 1))
    m.params.update({"diameter": 2 * a, "height": plat + cap, "platformThickness": plat, "domeRadius": rs})
    return m


def battle_rope_anchor():
    m = Machine(
        "battle-rope-anchor",
        "Battle Rope Anchor",
        facing="Place it 4.5-7.5 m in front of the lifter; the rope wraps the post's back and both halves leave toward -Z.",
    )
    y = 0.30
    m.box((0, 0.006, 0.02), (0.30, 0.012, 0.22), "mat_frame", bevel=0.003, part="base")
    for sx in (1, -1):
        for sz in (1, -1):
            m.revolve((sx * 0.11, 0.012, 0.02 + sz * 0.08), (0, 1, 0), [(0, 0), (0.012, 0), (0.012, 0.006), (0, 0.009)], "mat_chrome", None, 14)
    post(m, 0, 0.05, 0.012, 0.40, 0.06, 0.06, part="post")
    m.box((0, y, 0.05), (0.09, 0.05, 0.09), "mat_frame", bevel=0.004)
    pts = []
    for k in range(13):
        ang = math.pi * k / 12
        pts.append((0.065 * math.cos(ang), y, 0.05 + 0.065 * math.sin(ang)))
    pts = [(0.065, y, -0.06)] + pts + [(-0.065, y, -0.06)]
    m.sweep(pts, 0.019, "mat_cable", None, 16)
    for sx, tag in ((1, "L"), (-1, "R")):
        m.point(f"rope_{tag}", (sx * 0.065, y, -0.06))
    m.params.update({"ropeY": y, "ropeRadius": 0.019})
    return m


def split_squat_stand():
    m = Machine(
        "split-squat-stand",
        "Split Squat Stand",
        facing="Lifter stands in front of it (+Z) facing away; the rear foot's laces rest across the roller.",
        notes="`post` slides the roller from 0.30 to 0.64 m (centre height); `roller` spins about X.",
    )
    ry, rr, rl = 0.47, 0.05, 0.40
    # An upright at each end of the roller: the rear foot's toes hang down behind the roller and the shin runs down
    # in front of it, so nothing may stand behind or under its middle.
    up_x = rl / 2 + 0.05
    m.box((0, 0.025, -0.24), (2 * up_x + 0.08, 0.03, 0.08), "mat_frame", bevel=0.004)
    for sx in (1, -1):
        m.box((sx * up_x, 0.025, -0.02), (0.08, 0.03, 0.52), "mat_frame", bevel=0.004)
        for z in (0.22, -0.26):
            floor_foot(m, sx * up_x, z, 0.06, 0.06, 0.01)
        post(m, sx * up_x, 0, 0.04, 0.36, 0.065, 0.065)
    for sx in (1, -1):
        pop_pin(m, (sx * (up_x + 0.0325), 0.30, 0), (sx, 0, 0))
    m.node("post", (0, ry, 0))
    for sx in (1, -1):
        m.box((sx * up_x, ry - 0.18, 0), (0.05, 0.40, 0.05), "mat_chrome", node="post", bevel=0.004)
    m.node("roller", (0, ry, 0), "post")
    m.tube((-up_x, ry, 0), (up_x, ry, 0), 0.012, "mat_chrome", "roller", 14)
    m.tube((-rl / 2, ry, 0), (rl / 2, ry, 0), rr, "mat_pad", "roller", 28, chamfer=0.012, part="roller")
    m.surface("roller", (0, ry + rr, 0), (0, 1, 0), (0, 0, 1), "roller")
    m.rail("roller_height", (0, ry, 0), (0, 1, 0), 0.30 - ry, 0.64 - ry, "post")
    m.pivot("roller", (0, ry, 0), (1, 0, 0), -180, 180, "roller")
    m.params.update({"rollerY": ry, "rollerRange": [0.30, 0.64], "rollerRadius": rr, "rollerLength": rl})
    return m


def foot_anchor():
    m = Machine(
        "foot-anchor",
        "Sit-Up Foot Anchor",
        facing="The insteps hook under the rollers from -Z; the base runs back under nothing the lifter touches (+Z).",
    )
    ay, rr, rl = 0.15, 0.075, 0.16
    m.box((0, 0.006, 0.24), (0.42, 0.012, 0.28), "mat_frame", bevel=0.003)
    for sx in (1, -1):
        floor_foot(m, sx * 0.18, 0.36, 0.05, 0.05, 0.006)
    m.beam((0, 0.012, 0.12), (0, ay, 0.12), 0.04, 0.04, up=(0, 0, 1))
    m.beam((0, ay, 0.12), (0, ay, 0.0), 0.04, 0.04)
    m.tube((-0.19, ay, 0), (0.19, ay, 0), 0.012, "mat_chrome", None, 14)
    for sx, tag in ((1, "L"), (-1, "R")):
        cx = sx * (0.025 + rl / 2)
        m.tube((cx - rl / 2, ay, 0), (cx + rl / 2, ay, 0), rr, "mat_pad", None, 28, chamfer=0.015, part=f"roller_{tag}")
        m.surface(f"roller_{tag}", (cx, ay - rr, 0), (0, -1, 0), (0, 0, 1))
    m.params.update({"axleY": ay, "rollerRadius": rr, "rollerBottom": ay - rr})
    return m


def wall_panel():
    m = Machine(
        "wall-panel",
        "Wall",
        facing="Working face at z = 0 facing +Z: the lifter stands or rests against it in front (+Z).",
        notes="Free-standing 1.40 x 2.40 m panel; its feet run back behind it (-Z).",
    )
    w, h, d = 1.40, 2.40, 0.08
    m.box((0, h / 2, -d / 2 - 0.005), (w, h, d - 0.01), "mat_frame", bevel=0.006, part="slab")
    m.box((0, h / 2 + 0.002, -0.005), (w - 0.02, h - 0.02, 0.01), "mat_pad", bevel=0.003, part="face")
    for sx in (1, -1):
        m.box((sx * 0.55, 0.03, -0.30), (0.06, 0.06, 0.44), "mat_frame", bevel=0.004)
    m.surface("face", (0, 1.2, 0), (0, 0, 1), (0, 1, 0))
    m.params.update({"width": w, "height": h})
    return m


PROPS = [
    prop_gym_ring,
    prop_suspension_handle,
    prop_suspension_anchor,
    prop_weighted_vest,
    prop_ankle_weight,
    prop_slider,
    *[(lambda tag=tag, t=t: prop_bench_board(tag, t)) for tag, t in BOARDS],
    prop_push_up_handle,
    prop_battle_rope_end,
    prop_band_grip,
    prop_wrist_roller,
    prop_wrist_roller_pin,
]

MACHINES = [
    seal_row_bench,
    push_pull_sled,
    bosu_balance_trainer,
    battle_rope_anchor,
    split_squat_stand,
    foot_anchor,
    wall_panel,
]
