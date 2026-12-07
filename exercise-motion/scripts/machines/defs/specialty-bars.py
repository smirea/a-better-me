"""Specialty bars, strongman implements, trap-bar siblings, bumper plates, pulling blocks and the deficit plate.

Dimensions and their sources are in `docs/machines/specialty-bars.md`. Every loadable implement exports its plate
sleeves as `sleeve_<tag>` (where the first plate's inner face sits, against the collar) and `sleeveTip_<tag>` (the
sleeve's end) points, which `src/machines/specialty-bars-props.ts` loads `prop-plate-*` / `prop-bumper-*` along.
Props follow `props.py`: the origin is the grip reference and a bar runs along local X.
"""

import math

import bmesh
from mathutils import Vector

from lib import Machine, _extract, quat_from_to
from props import prop_trap_bar


def _capsule(m, pid, a, b, r, mat="mat_chrome", node=None):
    """A collider capsule from `a` to `b` for a swept tube, which `sweep` gives no collision part."""
    a, b = Vector(a), Vector(b)
    d = b - a
    m.collider(pid, "capsule", (r, d.length, 0), (a + b) / 2, quat_from_to((1, 0, 0), d), mat, node)


def _sleeve(m, tag, base, direction, length, r=0.025, collar_r=0.04):
    """A collar at `base` and a plate sleeve running `length` along `direction`, with its loading points."""
    b = Vector(base)
    d = Vector(direction).normalized()
    m.disc(b + d * 0.01, d, collar_r, 0.02, "mat_chrome", None, 28, chamfer=0.003, part=f"collar_{tag}")
    m.tube(b + d * 0.02, b + d * length, r, "mat_chrome", None, 24, chamfer=0.003, part=f"sleeve_{tag}")
    m.disc(b + d * (length - 0.004), d, r + 0.0005, 0.008, "mat_accent", None, 24, chamfer=0.002)
    m.point(f"sleeve_{tag}", b + d * 0.02)
    m.point(f"sleeveTip_{tag}", b + d * length)


def _knurl(m, a, b, r, segments=22):
    m.tube(a, b, r + 0.0006, "mat_grip", None, segments)


def _bar_params(m, kg, length, radius, com=(0, 0, 0), **extra):
    m.params.update({"barKg": kg, "length": length, "radius": radius, "com": [round(c, 4) for c in com], **extra})


# ---------------------------------------------------------------------------
# Specialty bars
# ---------------------------------------------------------------------------


def prop_cambered_squat_bar():
    m = Machine(
        "prop-cambered-squat-bar",
        "Cambered Squat Bar",
        kind="prop",
        facing="Straight shaft along X through the origin; vertical drops at x = ±0.66 hang the sleeves 0.356 m below it (-Y).",
        notes="Rogue CB-1: 88 in long, 52 in between the drops, 14 in drop, 1.5 in shaft, 85 lb.",
    )
    drop, post_x, collar_x, half_len, r = 0.356, 0.66, 0.74, 1.1176, 0.019
    # Shaft 11.7 kg at y 0, drops 6.4 kg at mid-drop, sleeves and collars 21 kg at the sleeve axis.
    _bar_params(m, 39, 2 * half_len, r, (0, -(6.4 * drop / 2 + 21 * drop) / 39, 0), drop=drop, postX=post_x, collarX=collar_x)
    path = [(-collar_x, -drop, 0), (-post_x, -drop, 0), (-post_x, 0, 0), (post_x, 0, 0), (post_x, -drop, 0), (collar_x, -drop, 0)]
    m.sweep(path, r, "mat_chrome", None, 20, fillet=0.06)
    m.collider("shaft", "cylinder", (r, 2 * post_x - 0.12, 0), (0, 0, 0), mat="mat_chrome")
    for s, tag in ((1, "L"), (-1, "R")):
        _knurl(m, (s * 0.06, 0, 0), (s * 0.56, 0, 0), r)
        _capsule(m, f"drop_{tag}", (s * post_x, -0.05, 0), (s * post_x, -drop + 0.05, 0), r)
        _sleeve(m, tag, (s * collar_x, -drop, 0), (s, 0, 0), half_len - collar_x)
        m.handle(f"post_{tag}", (s * post_x, -drop / 2, 0), (0, -1, 0), (s, 0, 0), r, drop - 0.14, "neutral")
    m.handle("grip", (0, 0, 0), (1, 0, 0), (0, -1, 0), r, 2 * post_x - 0.14, "bar")
    return m


def prop_cambered_bench_bar():
    m = Machine(
        "prop-cambered-bench-bar",
        "Cambered Bench Bar",
        kind="prop",
        facing="Straight shaft along X through the origin with a U between x = ±0.22 dipping 0.076 m (-Y): hung plumb, the U hangs below the hands.",
        notes="EliteFTS Olympic cambered bench bar: 7 ft, 35 lb, 2.75 to 3.5 in camber.",
    )
    depth, top_x, bottom_x, collar_x, half_len, r = 0.076, 0.22, 0.12, 0.655, 1.067, 0.0145
    _bar_params(m, 16, 2 * half_len, r, (0, -0.008, 0), camber=depth, collarX=collar_x)
    path = [(-collar_x, 0, 0), (-top_x, 0, 0), (-bottom_x, -depth, 0), (bottom_x, -depth, 0), (top_x, 0, 0), (collar_x, 0, 0)]
    m.sweep(path, r, "mat_chrome", None, 20, fillet=0.05)
    m.collider("u", "capsule", (r, 2 * bottom_x, 0), (0, -depth, 0), mat="mat_chrome")
    for s, tag in ((1, "L"), (-1, "R")):
        _capsule(m, f"bend_{tag}", (s * bottom_x, -depth, 0), (s * top_x, 0, 0), r)
        m.collider(f"shaft_{tag}", "cylinder", (r, collar_x - top_x, 0), (s * (top_x + collar_x) / 2, 0, 0), mat="mat_chrome")
        _knurl(m, (s * 0.255, 0, 0), (s * (collar_x - 0.05), 0, 0), r)
        _sleeve(m, tag, (s * collar_x, 0, 0), (s, 0, 0), half_len - collar_x)
        m.handle(f"outer_{tag}", (s * (0.25 + collar_x - 0.03) / 2, 0, 0), (1, 0, 0), (0, -1, 0), r, collar_x - 0.03 - 0.25, "bar")
        m.handle(f"grip_{tag}", (s * 0.31, 0, 0), (1, 0, 0), (0, -1, 0), r, 0.10, "bar")
        m.handle(f"narrow_{tag}", (s * 0.27, 0, 0), (1, 0, 0), (0, -1, 0), r, 0.04, "bar")
        m.handle(f"wide_{tag}", (s * 0.40, 0, 0), (1, 0, 0), (0, -1, 0), r, 0.10, "bar")
    return m


def _buffalo_y(x, drop, half_span):
    return -drop * (1 - math.cos(math.pi * x / half_span)) / 2


def prop_buffalo_bar():
    m = Machine(
        "prop-buffalo-bar",
        "Buffalo Bar",
        kind="prop",
        facing="Bowed shaft along X: the centre at the origin, the bow falling 0.112 m to the sleeves at x = ±0.70 (-Y).",
        notes="Rogue CB-4 38 mm (the Westside buffalo bar): 95 in long, a 55 in bend with a 4.4 in drop, 16 in sleeves, 60 lb.",
    )
    drop, half_span, half_len, r = 0.112, 0.70, 1.2065, 0.019
    _bar_params(m, 27, 2 * half_len, r, (0, -0.07, 0), drop=drop, collarX=half_span)
    xs = [-half_span + 2 * half_span * k / 40 for k in range(41)]
    m.sweep([(x, _buffalo_y(x, drop, half_span), 0) for x in xs], r, "mat_chrome", None, 20)
    for s, tag in ((1, "L"), (-1, "R")):
        for k in range(4):
            x0, x1 = s * 0.06 + s * 0.13 * k, s * 0.06 + s * 0.13 * (k + 1)
            if abs(x1) > 0.62:
                x1 = s * 0.62
            _capsule(m, f"bow_{tag}{k}", (x0, _buffalo_y(x0, drop, half_span), 0), (x1, _buffalo_y(x1, drop, half_span), 0), r)
        knurl = [s * (0.06 + 0.52 * k / 16) for k in range(17)]
        m.sweep([(x, _buffalo_y(x, drop, half_span), 0) for x in knurl], r + 0.0006, "mat_grip", None, 20)
        _sleeve(m, tag, (s * half_span, -drop, 0), (s, 0, 0), half_len - half_span)
        for name, x in (("narrow", 0.22), ("grip", 0.31), ("wide", 0.40)):
            slope = -drop * math.pi / (2 * half_span) * math.sin(math.pi * x / half_span)
            axis = Vector((1, s * slope, 0)).normalized()
            palm = Vector((0, -1, 0)) - axis * Vector((0, -1, 0)).dot(axis)
            m.handle(f"{name}_{tag}", (s * x, _buffalo_y(x, drop, half_span), 0), axis, palm, r, 0.10, "bar")
    m.collider("centre", "cylinder", (r, 0.12, 0), (0, 0, 0), mat="mat_chrome")
    return m


def prop_swiss_bar():
    m = Machine(
        "prop-swiss-bar",
        "Swiss (Multi-Grip) Bar",
        kind="prop",
        facing="Open frame along X, rails at z = ±0.127; three pairs of neutral handles run along Z across it through y = 0.",
        notes="Rogue MG-1 2.0: 82 in, 40 lb, about 16 in sleeves, a 10 in frame, handle pairs 5.5, 13.5 and 21.5 in apart inside to inside.",
    )
    # The frame closes at x = ±0.52 and a plain shaft runs on to the collars at ±0.64 (82 in less two 16 in sleeves), so
    # the bar racks on J-hooks with its frame and plates clear of the uprights' inner faces at ±0.56.
    rail_z, inner_x, conv_x, end_x, half_len, r = 0.127, 0.36, 0.52, 0.64, 1.0414, 0.0165
    _bar_params(m, 18, 2 * half_len, 0.0159, (0, 0, 0), collarX=end_x)
    loop = [(-inner_x, 0, rail_z), (inner_x, 0, rail_z), (conv_x, 0, 0.0), (inner_x, 0, -rail_z), (-inner_x, 0, -rail_z), (-conv_x, 0, 0.0), (-inner_x, 0, rail_z), (inner_x, 0, rail_z)]
    m.sweep(loop, r, "mat_frame", None, 14, fillet=0.03)
    for z, tag in ((rail_z, "front"), (-rail_z, "back")):
        m.collider(f"rail_{tag}", "cylinder", (r, 2 * inner_x, 0), (0, 0, z), mat="mat_frame")
    handle_r = 0.0159
    # Centre spacing = inside spacing + one handle diameter.
    pairs = [("neutral1", (0.1397 + 2 * handle_r) / 2), ("neutral2", (0.3429 + 2 * handle_r) / 2), ("neutral3", (0.5461 + 2 * handle_r) / 2)]
    for s, tag in ((1, "L"), (-1, "R")):
        for k, (sx, sz) in enumerate(((inner_x, rail_z), (inner_x, -rail_z))):
            _capsule(m, f"end_{tag}{k}", (s * sx, 0, sz), (s * conv_x, 0, 0), r, "mat_frame")
        m.tube((s * (conv_x - 0.02), 0, 0), (s * end_x, 0, 0), 0.0159, "mat_chrome", None, 18, part=f"shaft_{tag}")
        _sleeve(m, tag, (s * end_x, 0, 0), (s, 0, 0), half_len - end_x)
        for name, x in pairs:
            m.tube((s * x, 0, -rail_z + 0.005), (s * x, 0, rail_z - 0.005), handle_r - 0.001, "mat_chrome", None, 18)
            m.tube((s * x, 0, -0.075), (s * x, 0, 0.075), handle_r, "mat_grip", None, 20, part=f"{name}_{tag}")
            m.handle(f"{name}_{tag}", (s * x, 0, 0), (0, 0, 1), (-s, 0, 0), handle_r, 0.15, "neutral")
    return m


def prop_marrs_bar():
    m = Machine(
        "prop-marrs-bar",
        "Marrs Bar",
        kind="prop",
        facing="Shaft along X through a wide padded harness at the origin; 45° cambers drop the sleeves 0.152 m and 0.04 m back; handles reach forward (+Z) and down.",
        notes="Titan/Rogue Marrs Bar: 89 in, 55 in between sleeves, 16.25 in sleeves, a 45° camber with a 6 in drop, 1.5 in shaft, 43 mm handles, 62-65 lb.",
    )
    drop, back, bend_x, collar_x, half_len, r = 0.152, 0.04, 0.548, 0.70, 1.13, 0.019
    _bar_params(m, 29, 2 * half_len, r, (0, -0.07, 0.0), drop=drop, collarX=collar_x)
    path = [(-collar_x, -drop, -back), (-bend_x, 0, 0), (bend_x, 0, 0), (collar_x, -drop, -back)]
    m.sweep(path, r, "mat_chrome", None, 18, fillet=0.05)
    m.collider("shaft", "cylinder", (r, 2 * bend_x, 0), (0, 0, 0), mat="mat_chrome")
    # The harness rides lower and wider on the traps than a safety squat bar's yoke.
    m.revolve((-0.22, -0.02, -0.012), (1, 0, 0), [(0, 0), (0.05, 0.0), (0.058, 0.014), (0.058, 0.426), (0.05, 0.44), (0, 0.44)], "mat_pad", None, 28)
    m.collider("harness", "capsule", (0.058, 0.44, 0), (0, -0.02, -0.012), mat="mat_pad")
    # The arms clear the tops of the shoulders level, then fall in front of them; the handles point 50° down so a
    # forearm rising from an elbow held low closes its fingers along them.
    tilt = Vector((0, -math.sin(math.radians(50)), math.cos(math.radians(50))))
    for s, tag in ((1, "L"), (-1, "R")):
        _capsule(m, f"camber_{tag}", (s * bend_x, 0, 0), (s * collar_x, -drop, -back), r)
        _sleeve(m, tag, (s * collar_x, -drop, -back), (s, 0, 0), half_len - collar_x)
        c = Vector((s * 0.17, -0.16, 0.33))
        bend = (s * 0.155, 0.0, 0.20)
        m.sweep([(s * 0.13, 0.0, 0.03), bend, c - tilt * 0.06], 0.017, "mat_chrome", None, 14, fillet=0.06)
        m.tube(c - tilt * 0.065, c + tilt * 0.065, 0.0215, "mat_grip", None, 20)
        _capsule(m, f"arm_{tag}", (s * 0.13, 0.0, 0.05), bend, 0.017)
        _capsule(m, f"armDrop_{tag}", bend, c - tilt * 0.06, 0.017)
        m.handle(f"grip_{tag}", c, tilt, (-s, 0, 0), 0.0215, 0.12, "neutral")
    return m


# ---------------------------------------------------------------------------
# Strongman implements
# ---------------------------------------------------------------------------


def _shell_sector(m, x0, x1, r_in, r_out, a0, a1, mat, n=16):
    """A closed slice of a tube wall between angles a0..a1 (radians from +Y toward +Z about X)."""
    bm = bmesh.new()

    def ring(x, r):
        return [bm.verts.new((x, r * math.cos(a0 + (a1 - a0) * k / n), r * math.sin(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]

    o0, o1, i0, i1 = ring(x0, r_out), ring(x1, r_out), ring(x0, r_in), ring(x1, r_in)
    for k in range(n):
        bm.faces.new((o0[k], o0[k + 1], o1[k + 1], o1[k]))
        bm.faces.new((i0[k], i1[k], i1[k + 1], i0[k + 1]))
        bm.faces.new((o0[k], i0[k], i0[k + 1], o0[k + 1]))
        bm.faces.new((o1[k], o1[k + 1], i1[k + 1], i1[k]))
    for e in (0, n):
        bm.faces.new((o0[e], o1[e], i1[e], i0[e]))
    verts, faces = _extract(bm)
    m._emit(verts, faces, mat, None, None, (0, 0, 0))


def prop_log():
    m = Machine(
        "prop-log",
        "Strongman Log (10 in)",
        kind="prop",
        facing="Tube along X centred on the origin; neutral handles run along Z through its axis at x = ±0.33 in pockets open toward -Z (the lifter).",
        notes="Rogue LB-1 10 in log: 77 in long, 72 lb, handles 26 in on centre, 1.66 in handles and sleeves, 14 in sleeves.",
    )
    R, end_x, pocket, half_len, hx = 0.127, 0.622, 0.075, 0.978, 0.33
    _bar_params(m, 33, 2 * half_len, R, (0, 0, 0.004), collarX=end_x, handleX=hx)
    m.tube((-(hx - pocket), 0, 0), (hx - pocket, 0, 0), R, "mat_frame", None, 40, chamfer=0.004, part="centre")
    for s, tag in ((1, "L"), (-1, "R")):
        m.tube((s * (hx + pocket), 0, 0), (s * end_x, 0, 0), R, "mat_frame", None, 40, chamfer=0.004, part=f"end_{tag}")
        lo, hi = sorted((s * (hx - pocket), s * (hx + pocket)))
        # The wall stays on top and in front; the pocket opens under and behind, where the forearm comes in.
        _shell_sector(m, lo + 0.001, hi - 0.001, R - 0.006, R, math.radians(-25), math.radians(150), "mat_frame")
        m.collider(f"pocketWall_{tag}", "box", (2 * pocket, 0.16, 0.03), (s * hx, 0.02, R - 0.02), mat="mat_frame")
        # Welded to the front wall, the handle stops short of the open back so the forearm passes under it.
        m.tube((s * hx, 0, -0.065), (s * hx, 0, R - 0.004), 0.019, "mat_chrome", None, 18)
        m.tube((s * hx, 0, -0.055), (s * hx, 0, 0.095), 0.0211, "mat_grip", None, 22)
        m.handle(f"grip_{tag}", (s * hx, 0, 0.02), (0, 0, 1), (-s, 0, 0), 0.0211, 0.14, "neutral")
        m.disc((s * (end_x + 0.004), 0, 0), (1, 0, 0), R - 0.01, 0.008, "mat_accent", None, 40)
        _sleeve(m, tag, (s * (end_x + 0.008), 0, 0), (s, 0, 0), half_len - end_x - 0.008, r=0.0211, collar_r=0.045)
    return m


def prop_farmer_handle():
    m = Machine(
        "prop-farmer-handle",
        "Farmer's Walk Handle",
        kind="prop",
        facing="Raised handle along X at the origin; the main pipe runs along X 0.10 m below it (-Y) with a plate sleeve at each end.",
        notes="Rogue farmer's walk handles: 60 in long, 21.5 lb each, 1.5 in Sch. 80 pipe (1.9 in OD), 1.315 in handle, 12 in sleeves. One per hand.",
    )
    drop, half_len, stop_x, pipe_r, handle_r, riser_x = 0.10, 0.762, 0.457, 0.0241, 0.0167, 0.085
    _bar_params(m, 9.75, 2 * half_len, handle_r, (0, -0.085, 0), collarX=stop_x, drop=drop)
    m.tube((-stop_x, -drop, 0), (stop_x, -drop, 0), pipe_r, "mat_frame", None, 22, part="pipe")
    m.tube((-riser_x - 0.01, 0, 0), (riser_x + 0.01, 0, 0), handle_r - 0.001, "mat_chrome", None, 18)
    m.tube((-0.068, 0, 0), (0.068, 0, 0), handle_r, "mat_grip", None, 22, part="handle")
    for s, tag in ((1, "L"), (-1, "R")):
        m.tube((s * riser_x, -drop, 0), (s * riser_x, 0.0, 0), 0.015, "mat_frame", None, 16, part=f"riser_{tag}")
        _sleeve(m, tag, (s * stop_x, -drop, 0), (s, 0, 0), half_len - stop_x, r=pipe_r, collar_r=0.045)
    m.handle("grip", (0, 0, 0), (1, 0, 0), (0, -1, 0), handle_r, 0.13, "bar")
    return m


# Crossbar centre above the bottom of the frame: a lifter standing tall carries it 5 cm off the floor.
YOKE_CROSSBAR_Y = 1.44


def prop_yoke():
    m = Machine(
        "prop-yoke",
        "Strongman Yoke",
        kind="prop",
        facing="Crossbar along X through the origin (rests on the traps); uprights at x = ±0.59 stand to the floor 1.44 m below, base runners along Z, plate horns outward near the floor.",
        notes="Rogue Y-1: 72 in tall, 50 × 48 in footprint, 3 in crossbar, 185 lb. The crossbar is pinned at the one height this lifter unracks from.",
    )
    H, ux, top, w, r = YOKE_CROSSBAR_Y, 0.59, 1.83, 0.076, 0.038
    _bar_params(m, 84, 2 * ux, r, (0, -0.85, 0), crossbarY=H, uprightX=ux, horn=0.30)
    m.tube((-ux - 0.07, 0, 0), (ux + 0.07, 0, 0), r, "mat_chrome", None, 28, chamfer=0.004)
    m.collider("crossbar", "cylinder", (r, 2 * ux, 0), (0, 0, 0), mat="mat_chrome")
    m.tube((-0.36, 0, 0), (0.36, 0, 0), r + 0.004, "mat_pad", None, 28, chamfer=0.006)
    for s, tag in ((1, "L"), (-1, "R")):
        m.beam((s * ux, -H + 0.08, 0), (s * ux, -H + top, 0), w, w, "mat_frame", up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((s * ux, -H + 0.045, -0.61), (s * ux, -H + 0.045, 0.61), 0.076, 0.09, "mat_frame", part=f"base_{tag}")
        for z in (-0.57, 0.57):
            m.box((s * ux, -H + 0.006, z), (0.09, 0.012, 0.07), "mat_rubber", bevel=0.003)
        m.disc((s * (ux + w / 2 + 0.005), 0, 0), (1, 0, 0), 0.016, 0.01, "mat_accent", None, 20)
        m.beam((s * ux, -H + 0.09, 0.0), (s * ux, -H + 0.30, 0.14), 0.05, 0.05, "mat_frame", up=(1, 0, 0))
        m.beam((s * ux, -H + 0.09, 0.0), (s * ux, -H + 0.30, -0.14), 0.05, 0.05, "mat_frame", up=(1, 0, 0))
        _sleeve(m, tag, (s * (ux + w / 2), -H + 0.30, 0), (s, 0, 0), 0.32, r=0.025, collar_r=0.05)
        m.handle(f"upright_{tag}", (s * (ux - w / 2 + r), -0.22, 0), (0, 1, 0), (s, 0, 0), r, 0.30, "neutral")
        m.handle(f"crossbar_{tag}", (s * 0.44, 0, 0), (1, 0, 0), (0, -1, 0), r, 0.12, "bar")
    return m


def prop_t_bell():
    m = Machine(
        "prop-t-bell",
        "T-Bell",
        kind="prop",
        facing="T handle along X at the origin; the loading post hangs below it (-Y); plates stack up the post from its base flange.",
        notes="EliteFTS T-Bell: 14 in tall, 12 in T, 6 lb; Sideaita 9011 200 × 150 × 380 mm. Both hands side by side on the T.",
    )
    post_r, bottom, top = 0.025, -0.356, -0.03
    _bar_params(m, 2.7, 0.30, 0.016, (0, -0.2, 0))
    m.tube((-0.15, 0, 0), (0.15, 0, 0), 0.0155, "mat_chrome", None, 20, chamfer=0.003)
    m.tube((-0.12, 0, 0), (0.12, 0, 0), 0.016, "mat_grip", None, 22, part="t")
    m.tube((0, -0.0, 0), (0, top - 0.03, 0), 0.02, "mat_chrome", None, 18)
    m.disc((0, top - 0.03 - 0.006, 0), (0, 1, 0), 0.042, 0.012, "mat_chrome", None, 28, chamfer=0.002, part="stop")
    m.disc((0, bottom + 0.008, 0), (0, 1, 0), 0.06, 0.016, "mat_frame", None, 32, chamfer=0.003, part="base")
    m.tube((0, bottom + 0.016, 0), (0, top - 0.042, 0), post_r, "mat_chrome", None, 24, part="post")
    m.point("sleeve_post", (0, bottom + 0.016, 0))
    m.point("sleeveTip_post", (0, top - 0.042, 0))
    m.handle("grip", (0, 0, 0), (1, 0, 0), (0, -1, 0), 0.016, 0.24, "bar")
    return m


# ---------------------------------------------------------------------------
# Trap-bar siblings
# ---------------------------------------------------------------------------


def _trap_colliders(m, open_back):
    m.collider("front", "box", (0.48, 0.036, 0.036), (0, 0, 0.32), mat="mat_frame")
    for s, tag in ((1, "L"), (-1, "R")):
        _capsule(m, f"frontDiag_{tag}", (s * 0.24, 0, 0.32), (s * 0.42, 0, 0), 0.017, "mat_frame")
        _capsule(m, f"backDiag_{tag}", (s * 0.42, 0, 0), (s * 0.31, 0, -0.20) if open_back else (s * 0.24, 0, -0.32), 0.017, "mat_frame")
        m.collider(f"handle_{tag}", "cylinder", (0.0155, 0.40, 0), (s * 0.31, 0, 0), quat_from_to((1, 0, 0), (0, 0, 1)), "mat_chrome")
    if not open_back:
        m.collider("back", "box", (0.48, 0.036, 0.036), (0, 0, -0.32), mat="mat_frame")


def _high_handles(m, rise):
    for s, tag in ((1, "L"), (-1, "R")):
        for z in (-0.10, 0.10):
            m.tube((s * 0.31, 0.0, z), (s * 0.31, rise, z), 0.012, "mat_frame", None, 14)
        m.tube((s * 0.31, rise, -0.105), (s * 0.31, rise, 0.105), 0.0145, "mat_chrome", None, 18)
        m.tube((s * 0.31, rise, -0.07), (s * 0.31, rise, 0.07), 0.0155, "mat_grip", None, 20)
        m.collider(f"high_{tag}", "cylinder", (0.0155, 0.22, 0), (s * 0.31, rise, 0), quat_from_to((1, 0, 0), (0, 0, 1)), "mat_chrome")
        m.handle(f"gripHigh_{tag}", (s * 0.31, rise, 0), (0, 0, 1), (-s, 0, 0), 0.0155, 0.14, "neutral")


def _trap_sleeve_points(m, collar_x=0.46, half_len=0.925):
    for s, tag in ((1, "L"), (-1, "R")):
        m.point(f"sleeve_{tag}", (s * (collar_x + 0.02), 0, 0))
        m.point(f"sleeveTip_{tag}", (s * half_len, 0, 0))


def prop_trap_bar_high():
    m = prop_trap_bar()
    m.id = "prop-trap-bar-high"
    m.name = "Trap Bar (High Handles Up)"
    m.facing = "The trap bar flipped to its high handles: gripHigh_L/R stand 0.08 m above the frame on posts; the low grip_L/R stay in the frame plane."
    m.notes = "Dual-handle trap bars (Rogue TB-2/TB-3, REP): high handles 3 to 4 in above the low ones."
    m.params["com"] = [0, 0.004, 0]
    _high_handles(m, 0.08)
    _trap_colliders(m, open_back=False)
    _trap_sleeve_points(m)
    return m


def prop_open_trap_bar():
    m = Machine(
        "prop-open-trap-bar",
        "Open Trap Bar",
        kind="prop",
        facing="U-frame open toward -Z (behind the lifter); low handles at x = ±0.31 run along Z through y = 0, high handles 0.08 m above on posts.",
        notes="Rogue TB-3 / REP open trap bar: 48-69 lb, handles 25 in apart, low handles 8.3 in and high 11.3 in off the floor with full plates.",
    )
    collar_x, half_len = 0.46, 0.925
    m.params.update({"barKg": 25, "collarX": collar_x, "length": 2 * half_len, "com": [0, 0, 0.03]})
    frame = [(0.31, 0, -0.20), (0.42, 0, 0), (0.24, 0, 0.32), (-0.24, 0, 0.32), (-0.42, 0, 0), (-0.31, 0, -0.20)]
    m.sweep(frame, 0.017, "mat_frame", None, 14, fillet=0.03)
    for s, tag in ((1, "L"), (-1, "R")):
        m.tube((s * 0.31, 0, -0.20), (s * 0.31, 0, 0.20), 0.0145, "mat_chrome", None, 18)
        m.tube((s * 0.31, 0, -0.07), (s * 0.31, 0, 0.07), 0.0155, "mat_grip", None, 20)
        m.handle(f"grip_{tag}", (s * 0.31, 0, 0), (0, 0, 1), (-s, 0, 0), 0.0155, 0.14, "neutral")
        m.tube((s * 0.42, 0, 0), (s * collar_x, 0, 0), 0.02, "mat_frame", None, 18)
        _sleeve(m, tag, (s * collar_x, 0, 0), (s, 0, 0), half_len - collar_x)
    _high_handles(m, 0.08)
    _trap_colliders(m, open_back=True)
    return m


# ---------------------------------------------------------------------------
# Plates and platforms
# ---------------------------------------------------------------------------

# Rogue KG Training 2.0 bumpers: 450 mm across at every weight. [kg, width].
BUMPERS = [(25, 0.0645), (20, 0.054), (15, 0.0435), (10, 0.031)]


def prop_bumper(kg, thick):
    m = Machine(f"prop-bumper-{kg}", f"Bumper Plate {kg} kg", kind="prop", facing="Disc axis along X so it slides onto a bar sleeve.", notes="Rogue KG Training 2.0: 450 mm.")
    radius, t, hub = 0.225, thick / 2, 0.0255
    m.params.update({"kg": kg, "radius": radius, "thickness": thick})
    m.revolve((0, 0, 0), (1, 0, 0), [(0.062, -t), (radius - 0.006, -t), (radius, -t + 0.006), (radius, t - 0.006), (radius - 0.006, t), (0.062, t)], "mat_rubber", None, 48, closed=True)
    m.revolve((0, 0, 0), (1, 0, 0), [(hub, -t + 0.002), (0.066, -t + 0.002), (0.066, t - 0.002), (hub, t - 0.002)], "mat_chrome", None, 40, closed=True)
    m.collider("disc", "cylinder", (radius, thick, 0), (0, 0, 0), mat="mat_rubber")
    return m


def deficit_plate():
    m = Machine(
        "deficit-plate",
        "Weight Plate Lying Flat (deficit stand)",
        facing="A 20 kg iron plate lying flat on the floor, centred on the origin; stand on its rim.",
        notes="Catalog: a 45 lb (20 kg) cast-iron plate flat side up, about 1.5 in thick; 450 mm across.",
    )
    radius, thick = 0.225, 0.038
    t, hub = thick / 2, 0.0255
    m.params.update({"kg": 20, "radius": radius, "thickness": thick})
    prof = [
        (hub, -t * 0.75), (hub + 0.012, -t), (radius * 0.30, -t), (radius * 0.33, -t * 0.55), (radius * 0.84, -t * 0.55),
        (radius * 0.88, -t), (radius - 0.004, -t), (radius, -t + 0.004), (radius, t - 0.004), (radius - 0.004, t),
        (radius * 0.88, t), (radius * 0.84, t * 0.55), (radius * 0.33, t * 0.55), (radius * 0.30, t), (hub + 0.012, t), (hub, t * 0.75),
    ]
    # The underside is flat on the floor: only the upper face keeps the recessed web of a cast plate.
    prof = [(rr, -t if y < 0 else y) for rr, y in prof]
    prof = [p for i, p in enumerate(prof) if i == 0 or p != prof[i - 1]]
    m.revolve((0, t, 0), (0, 1, 0), prof, "mat_plate", None, 48, closed=True)
    m.collider("plate", "cylinder", (radius, thick, 0), (0, t, 0), quat_from_to((1, 0, 0), (0, 1, 0)), "mat_plate")
    m.surface("top", (0, thick, 0.20), (0, 1, 0), (0, 0, 1))
    m.footplate("stand", (0, thick, 0.20), (0, 1, 0), (0, 0, 1), 2 * radius, -2 * radius, 0.0)
    return m


def pull_block():
    m = Machine(
        "pull-block",
        "Pulling Block",
        facing="One stackable block, long side along Z, centred on the origin; stack instances to the height a pull starts from.",
        notes="Rogue DC Blocks: 19 × 15.5 × 2 in per block, interlocking.",
    )
    length, width, h = 0.483, 0.394, 0.0508
    m.params.update({"height": h, "size": [width, h, length]})
    m.box((0, h / 2, 0), (width, h, length), "mat_rubber", bevel=0.008, segments=3, part="block")
    m.surface("top", (0, h, 0), (0, 1, 0), (0, 0, 1))
    m.footplate("stand", (0, h, 0), (0, 1, 0), (0, 0, 1), width, -length / 2, length / 2)
    return m


PROPS = [
    prop_cambered_squat_bar,
    prop_cambered_bench_bar,
    prop_buffalo_bar,
    prop_swiss_bar,
    prop_marrs_bar,
    prop_log,
    prop_farmer_handle,
    prop_yoke,
    prop_t_bell,
    prop_trap_bar_high,
    prop_open_trap_bar,
    *[(lambda kg=kg, t=t: prop_bumper(kg, t)) for kg, t in BUMPERS],
]

MACHINES = [deficit_plate, pull_block]
