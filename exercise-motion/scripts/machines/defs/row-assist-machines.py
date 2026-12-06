"""Pull machines without a model before: the counterweighted dip/chin station, the four plate-loaded lever rows, the
selectorized rows, and the unsupported standing T-bar row.

Dimensions, sources and the fit behind each number are in `docs/machines/row-assist-machines.md`. Every lever is one
node at its axle with identity rotation; a TypeScript `rotOffset` turns it about the pivot anchor's axis.
"""

import math

from mathutils import Quaternion, Vector

import assemblies as A
from lever_machines import _horn, _hub, _seat
from lib import Machine, frame_quat

SIDES = ((1, "L"), (-1, "R"))
GRIP_R = 0.016


def V(x, y, z):
    return Vector((x, y, z))


def _grip(m, node, a, b, r=GRIP_R, caps=(True, True)):
    """A rubber grip sleeve from `a` to `b` with end caps where the bar ends."""
    a, b = Vector(a), Vector(b)
    m.tube(a, b, r, "mat_grip", node, 18, chamfer=0.003)
    d = (b - a).normalized()
    if caps[0]:
        m.disc(a - d * 0.006, d, r + 0.006, 0.012, "mat_rubber", node, 18)
    if caps[1]:
        m.disc(b + d * 0.006, d, r + 0.006, 0.012, "mat_rubber", node, 18)


def _orthogonal(palm, axis):
    a = Vector(axis).normalized()
    p = Vector(palm)
    return (p - a * p.dot(a)).normalized()


def _rubber_stop(m, at, axis=(0, 1, 0), r=0.035):
    m.disc(at, axis, r, 0.024, "mat_rubber", None, 20)


def _floor_rails(m, x, z0, z1, cross):
    for sx in (1, -1):
        A.floor_beam_z(m, sx * x, z0, z1, w=0.075)
    for z in cross:
        m.beam((-x, 0.042, z), (x, 0.042, z), 0.07, 0.06)


def _chest_pad(m, low, tilt_deg, length, width, node=None, name="chest", part="chest_pad"):
    """Upright chest pad whose face starts at `low` and leans `tilt_deg` toward the lifter at the top."""
    ca = math.radians(tilt_deg)
    c_up = Vector((0, math.cos(ca), -math.sin(ca)))
    c_n = Vector((0, -math.sin(ca), -math.cos(ca)))
    low = Vector(low)
    c = low + c_up * (length / 2) - c_n * 0.035
    m.pad(c, (width, 0.07, length), node=node, rot=frame_quat(c_up, c_n), radius=0.026, part=part)
    m.box(c - c_n * 0.042, (width - 0.06, 0.012, length - 0.05), "mat_frame", node=node, rot=frame_quat(c_up, c_n), bevel=0.002)
    m.surface(name, low, c_n, c_up, node=node)
    return c, c_up, c_n


def _centre_handle(m, y, z, half=0.10, post_from=None):
    """Fixed stabilising bar across the front of the chest pad, for the free hand on one-arm rows."""
    _grip(m, None, (-half, y, z), (half, y, z))
    m.tube((-half - 0.03, y, z), (half + 0.03, y, z), 0.011, "mat_chrome", None, 12)
    for sx, tag in SIDES:
        m.handle(f"centre_{tag}", (sx * half * 0.55, y, z), (1, 0, 0), (0, -1, 0), GRIP_R, half * 0.9, "bar")
    if post_from is not None:
        m.beam(post_from, (0, y - 0.03, z), 0.04, 0.04, up=(0, 0, 1))


def _cable(m, points):
    m.sweep(points, 0.004, "mat_cable", None, 8)


# ---------------------------------------------------------------------------
# Assisted dip / chin-up station
# ---------------------------------------------------------------------------

# Kneeling lifter's line (knees on the pad's front edge) is z = 0; the tower stands in front of the lifter at +Z.
ADC_PIVOT = V(0, 0.75, 0.61)
ADC_ARM = 0.70
ADC_LINK_DROP = 0.12
ADC_RANGE = (-30, 27)
ADC_PAD = (0.425, 0.064, 0.254)
ADC_PAD_RISE = 0.075
ADC_DIP_Y = 1.20
ADC_DIP_X = 0.275
ADC_BAR_Y = 2.25
ADC_BAR_Z = 0.05


def _assisted_dip_chin(mid, name, loading):
    m = Machine(
        mid,
        name,
        facing="Lifter kneels on the pad facing +Z toward the tower, hands on the dip handles beside the hips or on the overhead handles.",
        notes=(
            "`knee_lever` turns about world X at its pivot in the tower; positive X rotation raises the pad. `knee_pad` "
            "counter-rotates so the pad stays level, `knee_link` is the parallelogram's lower bar. Bind holds the arm "
            "level (pad top 0.857 m). `dip_L/R` slide in X. The logged weight is assistance: it pushes the pad up."
        ),
    )
    # Base: side rails under the uprights and the tower, cross members front, middle and back.
    _floor_rails(m, 0.55, -0.45, 1.12, cross=(-0.45, 0.32, 1.12))
    # Front frame: two uprights in front of the lifter carrying the dip handles and the top frame with the pull-up
    # handles, which cantilever back over the lifter.
    up_z = 0.32
    top_y = 2.33
    for sx, tag in SIDES:
        A.post(m, sx * 0.55, up_z, 0.072, top_y - 0.04, part=f"upright_{tag}")
        m.beam((sx * 0.55, 0.07, up_z + 0.45), (sx * 0.55, 0.85, up_z + 0.03), 0.05, 0.05, up=(1, 0, 0))
    m.beam((-0.59, top_y, up_z), (0.59, top_y, up_z), 0.08, 0.08, part="top_beam")
    # Top rails back to the tower.
    for sx in (1, -1):
        m.beam((sx * 0.20, top_y, up_z + 0.04), (sx * 0.20, top_y, 0.86), 0.06, 0.06)
    # Overhead handles: an outer bar each side along X (overhand at its middle, chin-up at its inner end, wide toward
    # its outer end), bent forward up into the top beam; and an inner neutral pair angled nose-down toward the lifter.
    for sx, tag in SIDES:
        inner = V(sx * 0.19, ADC_BAR_Y, ADC_BAR_Z)
        outer = V(sx * 0.50, ADC_BAR_Y, ADC_BAR_Z)
        m.sweep([inner - V(sx * 0.005, 0, 0), outer, V(sx * 0.55, ADC_BAR_Y + 0.02, 0.17), V(sx * 0.55, top_y - 0.03, up_z - 0.03)], 0.0125, "mat_chrome", None, 14, fillet=0.06)
        _grip(m, None, inner, V(sx * 0.48, ADC_BAR_Y, ADC_BAR_Z), caps=(True, False))
        for key, x, palm, grip in (
            ("chin", 0.235, (0, 0, -1), "hang"),
            ("overhand", 0.29, (0, 0, 1), "hang"),
            ("wide", 0.41, (0, 0, 1), "hang"),
        ):
            m.handle(f"{key}_{tag}", (sx * x, ADC_BAR_Y, ADC_BAR_Z), (1, 0, 0), palm, GRIP_R, 0.09, grip)
        tilt = math.radians(25)
        along = V(0, -math.sin(tilt), -math.cos(tilt))
        front = V(sx * 0.165, 2.285, 0.20)
        back = front + along * 0.30
        m.beam(V(sx * 0.165, top_y - 0.03, up_z - 0.02), front + V(0, 0.0, 0.02), 0.035, 0.035, up=(1, 0, 0))
        _grip(m, None, front, back, caps=(False, True))
        m.handle(f"neutral_{tag}", (front + back) / 2, tuple(-along), (-sx, 0, 0), GRIP_R, 0.26, "hang")
    # Dip handles on carriages that slide along a cross tube at each upright: close (±0.23) to wide (±0.33).
    tube_y = ADC_DIP_Y + 0.05
    tube_z = 0.27
    for sx, tag in SIDES:
        m.beam(V(sx * 0.55, tube_y, up_z), V(sx * 0.55, tube_y, tube_z), 0.05, 0.05)
        m.tube(V(sx * 0.17, tube_y, tube_z), V(sx * 0.57, tube_y, tube_z), 0.019, "mat_chrome", None, 16)
        n = f"dip_{tag}"
        c = V(sx * ADC_DIP_X, ADC_DIP_Y, 0.0)
        m.node(n, V(sx * ADC_DIP_X, tube_y, tube_z))
        m.box(V(sx * ADC_DIP_X, tube_y, tube_z), (0.07, 0.055, 0.055), "mat_frame", node=n, bevel=0.006)
        A.pop_pin(m, V(sx * ADC_DIP_X, tube_y + 0.0275, tube_z), (0, 1, 0), node=n, knob=0.013)
        m.beam(V(sx * ADC_DIP_X, tube_y - 0.02, tube_z - 0.03), V(sx * ADC_DIP_X, ADC_DIP_Y, 0.19), 0.035, 0.035, node=n, up=(1, 0, 0))
        m.tube(V(sx * ADC_DIP_X, ADC_DIP_Y, 0.20), V(sx * ADC_DIP_X, ADC_DIP_Y, -0.165), 0.0125, "mat_chrome", n, 14)
        m.tube(V(sx * ADC_DIP_X, ADC_DIP_Y, 0.165), V(sx * ADC_DIP_X, ADC_DIP_Y, -0.165), 0.0175, "mat_grip", n, 18, chamfer=0.003, part=f"dip_bar_{tag}")
        m.disc(V(sx * ADC_DIP_X, ADC_DIP_Y, -0.171), (0, 0, 1), 0.0235, 0.012, "mat_rubber", n, 18)
        m.handle(f"dip_{tag}", c, (0, 0, 1), (-sx, 0, 0), 0.0175, 0.29, "neutral", node=n)
        m.rail(n, V(sx * ADC_DIP_X, tube_y, tube_z), (sx, 0, 0), -0.045, 0.055, node=n)
    # Mounting steps either side, low and high, clear of the hanging feet behind the pad.
    for sx, tag in SIDES:
        for key, y, z in (("low", 0.30, -0.22), ("high", 0.55, 0.05)):
            c = V(sx * 0.43, y, z)
            m.box(c, (0.24, 0.025, 0.16), "mat_frame", bevel=0.004, part=f"step_{key}_{tag}")
            m.box(c + V(0, 0.0135, 0), (0.22, 0.003, 0.14), "mat_tread", bevel=0.001)
            m.beam(V(sx * 0.55, y - 0.02, z), V(sx * 0.31, y - 0.02, z), 0.03, 0.03)
            m.footplate(f"step_{key}_{tag}", c + V(0, 0.015, -0.07), (0, 1, 0), (0, 0, 1), 0.22, 0.0, 0.14)
            m.beam(V(sx * 0.55, 0.07, z), V(sx * 0.55, y - 0.005, z), 0.05, 0.05, up=(0, 0, 1))
    # Tower: the stack (pin-loaded) or a pair of posts (plate-loaded), with the lever's bearing on its rear face.
    tower_z = 0.85
    if loading == "stack":
        travel, _ = A.stack_tower(m, 0, tower_z, -1, "stack", height=top_y - 0.03, plates=15, part="tower")
        m.params["stackTravel"] = travel
    else:
        for sx in (1, -1):
            A.post(m, sx * 0.32, tower_z, 0.072, top_y - 0.04, part=f"tower_{'L' if sx > 0 else 'R'}")
        m.beam(V(-0.36, top_y, tower_z), V(0.36, top_y, tower_z), 0.06, 0.06)
        m.beam(V(-0.36, 0.30, tower_z), V(0.36, 0.30, tower_z), 0.06, 0.06)
    # Bearing: two posts behind the tower carry the plates the arm and the parallelogram bar turn between.
    for sx in (1, -1):
        m.beam(V(sx * 0.095, 0.07, 0.66), V(sx * 0.095, ADC_PIVOT.y + 0.09, 0.66), 0.04, 0.05, up=(0, 0, 1))
        m.box(V(sx * 0.07, ADC_PIVOT.y - ADC_LINK_DROP / 2, 0.635), (0.012, ADC_LINK_DROP + 0.14, 0.15), "mat_frame", bevel=0.003)
    m.tube(V(-0.085, ADC_PIVOT.y, ADC_PIVOT.z), V(0.085, ADC_PIVOT.y, ADC_PIVOT.z), 0.016, "mat_chrome", None, 14)
    m.tube(V(-0.085, ADC_PIVOT.y - ADC_LINK_DROP, ADC_PIVOT.z), V(0.085, ADC_PIVOT.y - ADC_LINK_DROP, ADC_PIVOT.z), 0.012, "mat_chrome", None, 12)
    # The arm bottoms out on a bumper between the parallelogram's bars at the pad's lowest setting.
    stop_z = 0.34
    stop_y = ADC_PIVOT.y - (ADC_PIVOT.z - stop_z) * math.tan(math.radians(-ADC_RANGE[0])) - 0.035 - 0.012
    m.beam(V(0, 0.07, stop_z), V(0, stop_y - 0.012, stop_z), 0.035, 0.035, up=(0, 0, 1))
    _rubber_stop(m, V(0, stop_y, stop_z), r=0.017)

    # Knee lever: an arm from the tower back under the pad, a parallelogram bar under it keeping the pad level.
    m.node("knee_lever", ADC_PIVOT)
    end = ADC_PIVOT + V(0, 0, -ADC_ARM)
    m.disc(ADC_PIVOT, (1, 0, 0), 0.05, 0.05, "mat_frame", "knee_lever", 28, chamfer=0.004)
    m.beam(ADC_PIVOT + V(0, 0, 0.12), end, 0.06, 0.07, node="knee_lever", part="knee_lever")
    m.disc(end, (1, 0, 0), 0.04, 0.07, "mat_frame", "knee_lever", 24, chamfer=0.004)
    link0 = ADC_PIVOT + V(0, -ADC_LINK_DROP, 0)
    m.node("knee_link", link0)
    for sx in (1, -1):
        m.beam(link0 + V(sx * 0.045, 0, 0), end + V(sx * 0.045, -ADC_LINK_DROP, 0), 0.02, 0.03, node="knee_link")
    m.node("knee_pad", end, parent="knee_lever")
    pad_c = end + V(0, ADC_PAD_RISE, 0)
    m.box(end + V(0, ADC_PAD_RISE / 2 - 0.02, 0), (0.05, ADC_PAD_RISE + 0.04, 0.05), "mat_frame", node="knee_pad", bevel=0.004)
    m.box(end + V(0, -ADC_LINK_DROP / 2, -0.03), (0.06, ADC_LINK_DROP + 0.03, 0.03), "mat_frame", node="knee_pad", bevel=0.004)
    m.tube(end + V(-0.07, -ADC_LINK_DROP, 0), end + V(0.07, -ADC_LINK_DROP, 0), 0.01, "mat_chrome", "knee_pad", 12)
    m.box(pad_c - V(0, 0.038, 0), (ADC_PAD[0] - 0.06, 0.012, ADC_PAD[2] - 0.05), "mat_frame", node="knee_pad", bevel=0.002)
    m.pad(pad_c, ADC_PAD, node="knee_pad", radius=0.024, part="knee_pad")
    pad_top = pad_c.y + ADC_PAD[1] / 2
    m.surface("knee_pad", (0, pad_top, pad_c.z), (0, 1, 0), (0, 0, 1), node="knee_pad")
    for sx, tag in SIDES:
        m.point(f"knee_{tag}", V(sx * 0.10, pad_top, pad_c.z + 0.08), node="knee_pad")
    m.pivot("knee_lever", ADC_PIVOT, (1, 0, 0), ADC_RANGE[0], ADC_RANGE[1], node="knee_lever")
    # Load: a stack cabled to a cam behind the axle, or one plate horn on a forward arm of the lever.
    if loading == "stack":
        m.beam(ADC_PIVOT, ADC_PIVOT + V(0, 0.0, 0.16), 0.05, 0.04, node="knee_lever")
        _cable(m, [V(0, ADC_PIVOT.y + 0.03, ADC_PIVOT.z + 0.16), V(0, 1.95, tower_z - 0.02), V(0, 1.96, tower_z)])
    else:
        fwd = ADC_PIVOT + V(0, 0, ADC_ARM * 0.62)
        m.beam(ADC_PIVOT, fwd, 0.06, 0.06, node="knee_lever")
        _horn(m, "knee_lever", fwd + V(0.035, 0, 0), (1, 0, 0), "L", length=0.24)
    m.params.update(
        {
            "padArm": ADC_ARM,
            "padTopBind": pad_top,
            "padRise": ADC_PAD_RISE + ADC_PAD[1] / 2,
            "dipY": ADC_DIP_Y,
            "dipHalfWidth": ADC_DIP_X,
            "barY": ADC_BAR_Y,
            "barZ": ADC_BAR_Z,
            "hornArm": ADC_ARM * 0.62 if loading == "horn" else 0,
        }
    )
    return m


def assisted_dip_chin():
    return _assisted_dip_chin("assisted-dip-chin", "Assisted Dip / Chin (pin-loaded)", "stack")


def assisted_dip_chin_plate():
    return _assisted_dip_chin("assisted-dip-chin-plate", "Assisted Dip / Chin (plate-loaded)", "horn")


# ---------------------------------------------------------------------------
# Lever rows
# ---------------------------------------------------------------------------

ROW_SEAT = 0.48
ROW_SEAT_Z = -0.30


def _row_seat(m, travel=(-0.05, 0.05)):
    _seat(m, ROW_SEAT, ROW_SEAT_Z - 0.17, ROW_SEAT_Z + 0.17, width=0.36, travel=travel)
    m.params["seatTopY"] = ROW_SEAT


def lever_row_low():
    m = Machine(
        "lever-row-low",
        "Plate-Loaded Low Row (low to high)",
        facing="Lifter sits facing +Z, chest on the upright pad; each arm hangs from a high front axle and swings its handles back and up.",
        notes="`lever_L/R` turn about world X at the high front axles; positive X rotation draws the handles back and up. Bind holds the arms at their front stops, handles at full reach. `seat` slides in Y.",
    )
    _row_seat(m)
    _chest_pad(m, (0, 0.80, -0.10), 8, 0.34, 0.24)
    _floor_rails(m, 0.48, -0.55, 0.72, cross=(-0.55, 0.72))
    m.beam((0, 0.042, -0.55), (0, 0.042, 0.72), 0.07, 0.06)
    m.beam((0, 0.07, 0.10), (0, 0.86, 0.10), 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    m.beam((0, 0.86, 0.10), (0, 0.92, -0.06), 0.06, 0.06, up=(1, 0, 0))
    _centre_handle(m, 1.08, 0.12, post_from=(0, 0.86, 0.10))
    # The axle sits 1.58 m up and 8 cm ahead of the handles at full reach, so they rise about 10 cm as they swing
    # 0.35 m back to the lower ribs: the catalog's "upward angle". Plumb over them, they rose 6 cm.
    py, pz, px = 1.58, 0.50, 0.36
    top = py + 0.10
    for sx, tag in SIDES:
        m.beam((sx * 0.48, 0.07, 0.72), (sx * 0.48, top, 0.72), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((sx * 0.48, top, 0.76), (sx * 0.48, top, pz - 0.06), 0.07, 0.07, up=(1, 0, 0))
        m.beam((sx * 0.48, py, pz), (sx * (px + 0.06), py, pz), 0.05, 0.05)
        m.beam((sx * 0.48, py, pz - 0.04), (sx * 0.48, top - 0.035, pz - 0.04), 0.05, 0.05, up=(0, 0, 1))
        n = f"lever_{tag}"
        pivot = V(sx * px, py, pz)
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0))
        bottom = V(sx * px, 0.70, 0.43)
        m.beam(pivot, bottom + V(0, -0.02, 0), 0.06, 0.05, node=n, up=(0, 0, 1), part=f"lever_{tag}")
        # Neutral handle: 15° from plumb, top toward the lifter, hung inward off the arm. The arm turns it about 35°
        # forward over the pull, so it is off the forearm's line by about as much at full reach as at the finish.
        tilt = math.radians(15)
        axis = V(0, math.cos(tilt), -math.sin(tilt))
        g = V(sx * 0.18, 0.88, 0.42)
        gtop = g + axis * 0.10
        m.beam(V(sx * px, gtop.y + 0.03, 0.43), gtop + axis * 0.03, 0.03, 0.03, node=n)
        _grip(m, n, g - axis * 0.09, gtop, caps=(True, False))
        m.handle(f"neutral_{tag}", g, tuple(axis), (-sx, 0, 0), GRIP_R, 0.17, "neutral", node=n)
        # Horizontal grip low on the arm, for underhand rows.
        h0, h1 = V(sx * 0.13, 0.70, 0.46), V(sx * 0.27, 0.70, 0.46)
        m.beam(V(sx * px, 0.70, 0.43), V(sx * 0.27, 0.70, 0.46), 0.035, 0.035, node=n)
        _grip(m, n, h0, h1, caps=(True, False))
        m.handle(f"underhand_{tag}", (h0 + h1) / 2, (1, 0, 0), (0, 1, 0), GRIP_R, 0.12, "bar", node=n)
        m.handle(f"horizontal_{tag}", (h0 + h1) / 2, (1, 0, 0), (0, -1, 0), GRIP_R, 0.12, "bar", node=n)
        # Plate horn on a bracket behind the arm, so the plates sit behind plumb from the start and rise as it swings.
        hb = pivot + V(0, -0.45, -0.15)
        m.beam(pivot + V(0, -0.40, 0), hb, 0.05, 0.05, node=n, up=(1, 0, 0))
        _horn(m, n, hb + V(sx * 0.03, 0, 0), (sx, 0, 0), tag)
        m.pivot(n, pivot, (1, 0, 0), -2, 40, node=n)
        # Front stop: the arm rests against it at full reach.
        stop_y = py - 0.65
        stop_z = pz + (bottom.z - pz) * (py - stop_y) / (py - bottom.y) + 0.06
        _rubber_stop(m, V(sx * px, stop_y, stop_z), (0, 0, 1), r=0.03)
        m.beam(V(sx * px, stop_y, stop_z + 0.012), V(sx * 0.48, stop_y, 0.72), 0.035, 0.035)
    m.beam((-0.52, top, 0.72), (0.52, top, 0.72), 0.07, 0.07)
    m.params.update({"leverPivot": [px, py, pz]})
    return m


def lever_row_dy():
    m = Machine(
        "lever-row-dy",
        "Plate-Loaded D.Y. Row",
        facing="Lifter sits facing +Z, chest on the pad with the upper chest above it; each arm hangs forward from an axle above the shoulders.",
        notes="`lever_L/R` turn about world X at the overhead axles; positive X rotation draws the handles back and down toward the hips. Bind holds the arms at their front stops. Plate horns ride rear arms behind the axles. `seat` slides in Y.",
    )
    _row_seat(m)
    _chest_pad(m, (0, 0.73, -0.10), 8, 0.30, 0.24)
    _floor_rails(m, 0.50, -0.95, 0.62, cross=(-0.95, 0.62))
    m.beam((0, 0.042, -0.55), (0, 0.042, 0.62), 0.07, 0.06)
    m.beam((0, 0.07, 0.10), (0, 0.80, 0.10), 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    m.beam((0, 0.80, 0.10), (0, 0.86, -0.06), 0.06, 0.06, up=(1, 0, 0))
    _centre_handle(m, 1.00, 0.14, post_from=(0, 0.80, 0.10))
    py, pz, px = 1.80, -0.32, 0.40
    for sx, tag in SIDES:
        m.beam((sx * 0.50, 0.07, -0.42), (sx * 0.50, 1.90, -0.42), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((sx * 0.50, 0.07, 0.30), (sx * 0.50, 1.10, -0.38), 0.05, 0.05, up=(1, 0, 0))
        m.beam((sx * 0.50, py, -0.42), (sx * 0.50, py, pz), 0.06, 0.06)
        m.beam((sx * 0.50, py, pz), (sx * (px + 0.06), py, pz), 0.05, 0.05)
        n = f"lever_{tag}"
        pivot = V(sx * px, py, pz)
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0))
        mount = V(sx * px, 1.03, 0.44)
        m.beam(pivot, mount, 0.06, 0.05, node=n, up=(1, 0, 0), part=f"lever_{tag}")
        # Semi-supinated grip: a bar along X rolled 40° from palms-up toward palms-in.
        roll = math.radians(40)
        axis = V(sx * math.cos(roll), math.sin(roll), 0)
        palm = _orthogonal((-sx * math.sin(roll), math.cos(roll), 0), axis)
        g = V(sx * 0.20, 1.04, 0.43)
        m.beam(mount, g + axis * 0.08, 0.03, 0.03, node=n)
        _grip(m, n, g - axis * 0.07, g + axis * 0.07)
        m.handle(f"handle_{tag}", g, tuple(axis), tuple(palm), GRIP_R, 0.13, "bar", node=n)
        # Rear arm behind the axle carrying the horn: it rises as the handles come back.
        hb = pivot + V(0, -0.25, -0.40)
        m.beam(pivot, hb, 0.05, 0.05, node=n, up=(1, 0, 0))
        _horn(m, n, hb + V(sx * 0.03, 0, 0), (sx, 0, 0), tag)
        m.pivot(n, pivot, (1, 0, 0), -6, 40, node=n)
        _rubber_stop(m, V(sx * 0.50, 1.38, -0.33), (0, 0, 1), r=0.03)
    m.beam((-0.54, 1.90, -0.42), (0.54, 1.90, -0.42), 0.07, 0.07)
    m.params.update({"leverPivot": [px, py, pz]})
    return m


HIGH_PIVOT = (0.42, 1.17, 0.89)


def _high_row(mid, name, loading):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z, thighs under the pad and chest on the upright pad; the arms reach back over the lifter from axles in front at chest height, handles overhead.",
        notes="`lever_L/R` turn about world X at the front axles; negative X rotation draws the handles down and back. Bind holds the arms at their top stops, handles at full reach. `seat` and `thigh_pad` slide in Y.",
    )
    _row_seat(m)
    _chest_pad(m, (0, 0.80, -0.10), 8, 0.34, 0.26)
    _floor_rails(m, 0.52, -0.55, 1.15 if loading == "horn" else 1.45, cross=(-0.55, 0.40, 1.15 if loading == "horn" else 1.45))
    m.beam((0, 0.042, -0.55), (0, 0.042, 0.40), 0.07, 0.06)
    # One post in front carries the chest pad and, below it, the thigh pad on its own sleeve.
    m.beam((0, 0.07, 0.30), (0, 0.98, 0.30), 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    m.beam((0, 0.98, 0.30), (0, 0.98, -0.07), 0.06, 0.06, up=(1, 0, 0))
    roll_y, roll_z = 0.69, 0.02
    m.node("thigh_pad", (0, roll_y, roll_z))
    m.beam((0, roll_y, 0.27), (0, roll_y, roll_z), 0.05, 0.05, node="thigh_pad")
    m.box((0, roll_y, 0.30), (0.09, 0.12, 0.09), "mat_frame", node="thigh_pad", bevel=0.006)
    A.pop_pin(m, (0, roll_y, 0.345), (0, 0, 1), node="thigh_pad")
    for s in (1, -1):
        m.revolve((s * 0.035, roll_y, roll_z), (s, 0, 0), [(0, 0), (0.052, 0.0), (0.058, 0.01), (0.058, 0.17), (0.05, 0.19), (0, 0.19)], "mat_pad", "thigh_pad", 28)
    m.tube((-0.04, roll_y, roll_z), (0.04, roll_y, roll_z), 0.02, "mat_chrome", "thigh_pad", 14)
    m.collider("thigh_pad", "capsule", (0.058, 0.32, 0), (0, roll_y, roll_z), node="thigh_pad")
    for s, tag in SIDES:
        m.surface(f"thigh_pad_{tag}", (s * 0.12, roll_y - 0.058, roll_z), (0, -1, 0), (0, 0, 1), node="thigh_pad")
    m.rail("thigh_pad", (0, roll_y, roll_z), (0, 1, 0), -0.06, 0.08, node="thigh_pad")
    _centre_handle(m, 1.16, 0.12, post_from=(0, 0.98, 0.20))
    px, py, pz = HIGH_PIVOT
    # The handles start overhead at arms 35° forward of plumb and end at shoulder height in front of the chest.
    g_top = V(0.25, 1.63, 0.12)
    for sx, tag in SIDES:
        m.beam((sx * 0.52, 0.07, pz), (sx * 0.52, py + 0.06, pz), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((sx * 0.52, 0.07, pz + 0.30), (sx * 0.52, py * 0.6, pz + 0.04), 0.05, 0.05, up=(1, 0, 0))
        m.beam((sx * 0.52, py, pz), (sx * (px + 0.06), py, pz), 0.05, 0.05)
        n = f"lever_{tag}"
        pivot = V(sx * px, py, pz)
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0))
        g = V(sx * g_top.x, g_top.y, g_top.z)
        mount = V(sx * px, g.y + 0.02, g.z - 0.04)
        m.beam(pivot, mount, 0.06, 0.05, node=n, up=(1, 0, 0), part=f"lever_{tag}")
        # Grip turned 45° between neutral and overhand, square to a forearm reaching up and 35° forward.
        fa = math.radians(35)
        neutral_axis = V(0, -math.sin(fa), math.cos(fa))
        axis = (V(1, 0, 0) * sx * math.cos(math.radians(45)) + neutral_axis * math.sin(math.radians(45))).normalized()
        palm = _orthogonal(V(-sx, 0, 1), axis)
        m.beam(mount, g + axis * 0.085, 0.03, 0.03, node=n)
        _grip(m, n, g - axis * 0.075, g + axis * 0.075)
        m.handle(f"handle_{tag}", g, tuple(axis), tuple(palm), GRIP_R, 0.14, "bar", node=n)
        front = pivot + V(0, -0.05, 0.42)
        m.beam(pivot, front, 0.05, 0.05, node=n, up=(1, 0, 0))
        if loading == "horn":
            _horn(m, n, front + V(sx * 0.03, 0, 0), (sx, 0, 0), tag)
        else:
            m.point(f"cam_{tag}", front, node=n)
        m.pivot(n, pivot, (1, 0, 0), -42, 6, node=n)
        _rubber_stop(m, V(sx * 0.52, py + 0.30, pz - 0.30), (0, -1, 1), r=0.03)
        m.beam(V(sx * 0.52, py + 0.06, pz), V(sx * 0.52, py + 0.28, pz - 0.28), 0.04, 0.04, up=(1, 0, 0))
    m.beam((-0.56, py + 0.10, pz), (0.56, py + 0.10, pz), 0.07, 0.07)
    if loading == "stack":
        for sx, tag in SIDES:
            travel, _ = A.weight_stack(m, sx * 0.30, 1.30, f"stack_{tag}", plates=13, width=0.20, depth=0.10, base_y=0.13, guide_top=1.58)
            for dz in (-0.08, 0.08):
                A.post(m, sx * 0.30 + sx * 0.13, 1.30 + dz, 0.07, 1.62, w=0.05, d=0.05)
            m.box(V(sx * 0.30, 1.65, 1.30), (0.30, 0.04, 0.22), "mat_frame", bevel=0.005)
            m.box(V(sx * 0.30, 0.04, 1.30), (0.30, 0.06, 0.22), "mat_frame", bevel=0.005)
            _cable(m, [V(sx * px, py - 0.05, pz + 0.42), V(sx * 0.30, 1.40, 1.05), V(sx * 0.30, 1.66, 1.30)])
            m.params["stackTravel"] = travel
    m.params.update({"leverPivot": [px, py, pz]})
    return m


def lever_row_high():
    return _high_row("lever-row-high", "Plate-Loaded High Row", "horn")


def pin_row_high():
    return _high_row("pin-row-high", "Pin-Loaded High Row (a stack per arm)", "stack")


# Standing rows: the lifter straddles or stands between levers pivoting low behind the heels.
# The pivot sits far enough behind the heels, and the handles far enough out along the lever, that the hands start
# just ahead of the toes and the lever finishes about 34° up: steeper, and the bar beyond the handles rises into the
# head; further forward, the hands pull the lifter off the toes.
TBAR_PIVOT = V(0, 0.08, -1.25)
TBAR_HANDLE = 1.45
TBAR_REST = 10.0


def _lever_dir(deg):
    a = math.radians(deg)
    return V(0, math.sin(a), math.cos(a))


def standing_t_bar_row():
    m = Machine(
        "standing-t-bar-row",
        "Standing T-Bar Row (no chest support)",
        facing="Lifter straddles the lever on the raised footplates facing +Z toward the plates, hinged forward; the lever pivots at the back.",
        notes="`lever` turns about world X at the rear pivot; negative X rotation lifts the handles. Bind rests the lever on its stop, 10° above level.",
    )
    d = _lever_dir(TBAR_REST)
    side = V(1, 0, 0)
    up = d.cross(side).normalized()
    # Base: a long spine under the lever, the pivot yoke at the back and the footplates either side of the lever.
    A.floor_beam_z(m, 0, -1.43, 1.20, w=0.09)
    for z in (-1.40, 1.15):
        m.beam((-0.36, 0.042, z), (0.36, 0.042, z), 0.07, 0.06)
        for x in (0.36, -0.36):
            A.floor_foot(m, x, z, 0.07, 0.08)
    for sx in (1, -1):
        m.box((sx * 0.06, 0.09, TBAR_PIVOT.z), (0.015, 0.16, 0.12), "mat_frame", bevel=0.003)
    m.tube((-0.08, TBAR_PIVOT.y, TBAR_PIVOT.z), (0.08, TBAR_PIVOT.y, TBAR_PIVOT.z), 0.016, "mat_chrome", None, 14)
    fp_y = 0.15
    for sx, tag in SIDES:
        c = V(sx * 0.17, fp_y - 0.0125, -0.05)
        m.box(c, (0.22, 0.025, 0.40), "mat_frame", bevel=0.005, part=f"footplate_{tag}")
        m.box(c + V(0, 0.0135, 0), (0.20, 0.003, 0.38), "mat_tread", bevel=0.001)
        for z in (-0.20, 0.10):
            m.beam(V(sx * 0.17, 0.07, z), V(sx * 0.17, fp_y - 0.025, z), 0.04, 0.04, up=(0, 0, 1))
        m.beam(V(sx * 0.06, 0.06, -0.20), V(sx * 0.17, 0.06, -0.20), 0.04, 0.03)
        m.beam(V(sx * 0.06, 0.06, 0.10), V(sx * 0.17, 0.06, 0.10), 0.04, 0.03)
        m.footplate(f"foot_{tag}", V(sx * 0.17, fp_y, -0.24), (0, 1, 0), (0, 0, 1), 0.20, 0.0, 0.38)
    # Rest stop under the lever behind the footplates, clear of the handles and the plates.
    stop_z = -0.45
    stop_y = TBAR_PIVOT.y + (stop_z - TBAR_PIVOT.z) * math.tan(math.radians(TBAR_REST)) - 0.037
    m.beam((0, 0.07, stop_z), (0, stop_y - 0.012, stop_z), 0.05, 0.05, up=(0, 0, 1))
    _rubber_stop(m, V(0, stop_y, stop_z), r=0.03)
    # Lever: a bar from the pivot through the yoke to the plate sleeve on its end.
    m.node("lever", TBAR_PIVOT)
    m.disc(TBAR_PIVOT, (1, 0, 0), 0.045, 0.05, "mat_frame", "lever", 24, chamfer=0.004)
    yoke = TBAR_PIVOT + d * TBAR_HANDLE
    # The sleeve starts 0.55 m past the handles, so a 45 cm plate stays ahead of the head at the top of the row.
    sleeve0 = TBAR_PIVOT + d * (TBAR_HANDLE + 0.55)
    m.beam(TBAR_PIVOT, sleeve0, 0.05, 0.05, node="lever", up=tuple(up), part="lever")
    m.disc(sleeve0 + d * 0.006, d, 0.05, 0.012, "mat_chrome", "lever", 24, chamfer=0.002)
    m.tube(sleeve0 + d * 0.012, sleeve0 + d * 0.34, 0.0245, "mat_chrome", "lever", 20, chamfer=0.003)
    m.point("horn_T", sleeve0 + d * 0.014, node="lever")
    m.point("hornTip_T", sleeve0 + d * 0.34, node="lever")
    # Yoke hung under the lever: a cross bar for the horizontal and wide grips, the neutral pair along the lever.
    drop = 0.05
    yc = yoke - up * drop
    m.beam(yoke, yc, 0.04, 0.04, node="lever", up=tuple(d))
    m.tube(V(-0.42, yc.y, yc.z), V(0.42, yc.y, yc.z), 0.0125, "mat_chrome", "lever", 14)
    # The neutral and semi-neutral pairs hang from a second cross bar 12 cm nearer the lifter, so a fist on one set
    # never closes round another.
    y2 = yoke - d * 0.12
    yc2 = y2 - up * drop
    m.beam(y2, yc2, 0.04, 0.04, node="lever", up=tuple(d))
    m.tube(V(-0.24, yc2.y, yc2.z), V(0.24, yc2.y, yc2.z), 0.0125, "mat_chrome", "lever", 14)
    for sx, tag in SIDES:
        h0, h1 = V(sx * 0.17, yc.y, yc.z), V(sx * 0.41, yc.y, yc.z)
        _grip(m, "lever", h0, h1)
        m.handle(f"overhand_{tag}", V(sx * 0.24, yc.y, yc.z), (1, 0, 0), tuple(-d), GRIP_R, 0.14, "bar", node="lever")
        m.handle(f"underhand_{tag}", V(sx * 0.20, yc.y, yc.z), (1, 0, 0), tuple(d), GRIP_R, 0.12, "bar", node="lever")
        m.handle(f"wide_{tag}", V(sx * 0.35, yc.y, yc.z), (1, 0, 0), tuple(-d), GRIP_R, 0.12, "bar", node="lever")
        # Neutral: a grip along the lever under the second bar, palms facing in.
        nc = V(sx * 0.075, yc2.y - 0.06, yc2.z)
        m.beam(V(sx * 0.075, yc2.y, yc2.z), nc + d * 0.075, 0.022, 0.022, node="lever", up=tuple(d))
        _grip(m, "lever", nc - d * 0.065, nc + d * 0.065)
        m.handle(f"neutral_{tag}", nc, tuple(d), (-sx, 0, 0), GRIP_R, 0.12, "neutral", node="lever")
        # Semi-neutral: angled 35° out and back from the same bar's ends.
        sa = math.radians(35)
        sdir = (d * math.cos(sa) + side * sx * -math.sin(sa)).normalized()
        sc = V(sx * 0.19, yc2.y - 0.06, yc2.z)
        m.beam(V(sx * 0.215, yc2.y, yc2.z), sc + sdir * 0.07, 0.022, 0.022, node="lever", up=tuple(d))
        _grip(m, "lever", sc - sdir * 0.06, sc + sdir * 0.06)
        palm = _orthogonal(V(-sx, 0, 0), sdir)
        m.handle(f"semi_{tag}", sc, tuple(sdir), tuple(palm), GRIP_R, 0.11, "neutral", node="lever")
    m.pivot("lever", TBAR_PIVOT, (1, 0, 0), -35, 0, node="lever")
    m.params.update({"pivot": list(TBAR_PIVOT), "handleArm": TBAR_HANDLE, "restDeg": TBAR_REST, "footplateY": fp_y})
    return m


def lever_row_bent_over():
    m = Machine(
        "lever-row-bent-over",
        "Bent-Over Plate-Loaded Iso-Lateral Row",
        facing="Lifter stands on the platform facing +Z, hinged forward, between two levers that pivot low behind the heels and run forward outside the feet.",
        notes="`lever_L/R` turn about world X at the rear pivots; negative X rotation lifts the handles. Bind rests each lever on its stop, 10° above level. Plate horns stick out on each lever's front end.",
    )
    d = _lever_dir(TBAR_REST)
    up = d.cross(V(1, 0, 0)).normalized()
    deck_y = 0.10
    m.box((0, deck_y - 0.0125, -0.05), (0.46, 0.025, 0.56), "mat_frame", bevel=0.005, part="platform")
    m.box((0, deck_y + 0.0013, -0.05), (0.44, 0.003, 0.54), "mat_tread", bevel=0.001)
    m.footplate("platform", (0, deck_y, -0.32), (0, 1, 0), (0, 0, 1), 0.44, 0.0, 0.54)
    for sx in (1, -1):
        for z in (-0.28, 0.18):
            m.beam(V(sx * 0.18, 0.07, z), V(sx * 0.18, deck_y - 0.025, z), 0.04, 0.04, up=(0, 0, 1))
    px = 0.38
    _floor_rails(m, px + 0.12, -1.43, 0.62, cross=(-1.43, 0.58, -0.05))
    for sx, tag in SIDES:
        pivot = V(sx * px, TBAR_PIVOT.y + 0.04, TBAR_PIVOT.z)
        for dx in (-0.05, 0.05):
            m.box(V(sx * px + dx, 0.10, pivot.z), (0.012, 0.14, 0.12), "mat_frame", bevel=0.003)
        m.tube(V(sx * px - 0.07, pivot.y, pivot.z), V(sx * px + 0.07, pivot.y, pivot.z), 0.016, "mat_chrome", None, 14)
        n = f"lever_{tag}"
        m.node(n, pivot)
        m.disc(pivot, (1, 0, 0), 0.045, 0.05, "mat_frame", n, 24, chamfer=0.004)
        tip = pivot + d * (TBAR_HANDLE + 0.20)
        m.beam(pivot, tip, 0.05, 0.05, node=n, up=tuple(up), part=f"lever_{tag}")
        _horn(m, n, tip + V(sx * 0.03, 0, 0), (sx, 0, 0), tag, length=0.24)
        # Handle bracket: down from the lever and inward, a neutral grip along the lever and an overhand bar inward of it.
        hb = pivot + d * TBAR_HANDLE
        hc = hb - up * 0.06
        m.beam(hb, hc, 0.035, 0.035, node=n, up=tuple(d))
        m.beam(hc, V(sx * 0.15, hc.y, hc.z), 0.035, 0.035, node=n)
        nc = V(sx * 0.18, hc.y - 0.07, hc.z)
        m.beam(V(sx * 0.18, hc.y, hc.z), nc + d * 0.08, 0.025, 0.025, node=n, up=tuple(d))
        _grip(m, n, nc - d * 0.07, nc + d * 0.07)
        m.handle(f"neutral_{tag}", nc, tuple(d), (-sx, 0, 0), GRIP_R, 0.13, "neutral", node=n)
        o0, o1 = V(sx * 0.17, hc.y + 0.0, hc.z + 0.10), V(sx * 0.31, hc.y + 0.0, hc.z + 0.10)
        m.beam(V(sx * px, hc.y, hc.z), V(sx * px, o1.y, o1.z), 0.03, 0.03, node=n)
        m.tube(o1, V(sx * px, o1.y, o1.z), 0.0125, "mat_chrome", n, 14)
        _grip(m, n, o0, o1, caps=(True, False))
        m.handle(f"overhand_{tag}", (o0 + o1) / 2, (1, 0, 0), tuple(-d), GRIP_R, 0.13, "bar", node=n)
        stop_z = -0.45
        stop_y = pivot.y + (stop_z - pivot.z) * math.tan(math.radians(TBAR_REST)) - 0.037
        m.beam(V(sx * px, 0.07, stop_z), V(sx * px, stop_y - 0.012, stop_z), 0.05, 0.05, up=(0, 0, 1))
        _rubber_stop(m, V(sx * px, stop_y, stop_z), r=0.03)
        m.pivot(n, pivot, (1, 0, 0), -35, 0, node=n)
    m.params.update({"leverPivot": [px, TBAR_PIVOT.y + 0.04, TBAR_PIVOT.z], "handleArm": TBAR_HANDLE, "restDeg": TBAR_REST, "platformY": deck_y})
    return m


# ---------------------------------------------------------------------------
# Selectorized rows
# ---------------------------------------------------------------------------


def pin_row_machine():
    m = Machine(
        "pin-row-machine",
        "Chest-Supported Pin-Loaded Row",
        facing="Lifter sits facing +Z with the chest on the upright pad; each lever pivots low in front and swings its handles back and a little down; the stack stands ahead of the levers.",
        notes="`lever_L/R` turn about world X at their pivots; negative X rotation draws the handles back. Bind holds the levers upright, handles at full reach. `seat` slides in Y, `chest_pad` in Z. The stack lifts with the levers' mean angle.",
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
    # Chest pad on a carriage that slides fore and aft along a horizontal sleeve on its post.
    m.node("chest_pad", (0, 0.98, -0.10))
    c, c_up, c_n = _chest_pad(m, (0, 0.80, -0.10), 8, 0.34, 0.22, node="chest_pad")
    m.beam(c - c_n * 0.06 - c_up * 0.08, V(0, 0.86, 0.10), 0.05, 0.05, node="chest_pad", up=(1, 0, 0))
    m.rail("chest_pad", (0, 0.98, -0.10), (0, 0, 1), -0.12, 0.04, node="chest_pad")
    m.beam((0, 0.07, 0.10), (0, 0.80, 0.10), 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    m.box((0, 0.86, 0.12), (0.08, 0.08, 0.20), "mat_frame", bevel=0.006)
    A.pop_pin(m, (0.04, 0.86, 0.16), (1, 0, 0))
    _floor_rails(m, 0.46, -0.62, 1.10, cross=(-0.62, 0.62, 1.10))
    m.beam((0, 0.042, -0.62), (0, 0.042, 1.10), 0.07, 0.06)
    # Footplate angled on the base ahead of the levers' pivots.
    fa = math.radians(25)
    f_n = V(0, math.cos(fa), -math.sin(fa))
    f_up = V(0, math.sin(fa), math.cos(fa))
    f0 = V(0, 0.07, 0.30)
    fc = f0 + f_up * 0.12
    m.box(fc - f_n * 0.012, (0.44, 0.024, 0.26), "mat_frame", rot=frame_quat(f_up, f_n), bevel=0.005, part="footplate")
    m.box(fc + f_n * 0.0015, (0.42, 0.003, 0.24), "mat_tread", rot=frame_quat(f_up, f_n), bevel=0.001)
    m.footplate("feet", f0, f_n, f_up, 0.42, 0.0, 0.24)
    py, pz, px = 0.45, 0.36, 0.40
    for sx, tag in SIDES:
        n = f"lever_{tag}"
        pivot = V(sx * px, py, pz)
        m.beam((sx * 0.46, 0.07, pz), (sx * 0.46, py + 0.05, pz), 0.07, 0.07, up=(0, 0, 1))
        m.tube((sx * 0.43, py, pz), (sx * 0.50, py, pz), 0.02, "mat_chrome", None, 16)
        m.node(n, pivot)
        m.disc(pivot, (1, 0, 0), 0.055, 0.05, "mat_frame", n, 28, chamfer=0.004)
        top = V(sx * 0.32, 1.19, pz)
        m.beam(pivot, top, 0.06, 0.05, node=n, up=(0, 0, 1), part=f"lever_{tag}")
        g = V(sx * 0.22, 1.10, pz + 0.02)
        m.beam(top + V(0, -0.02, 0), V(sx * 0.22, 1.23, pz + 0.02), 0.03, 0.03, node=n, up=(0, 0, 1))
        _grip(m, n, g + V(0, -0.11, 0), g + V(0, 0.12, 0), caps=(True, False))
        m.handle(f"neutral_{tag}", g, (0, 1, 0), (-sx, 0, 0), GRIP_R, 0.20, "neutral", node=n)
        # One long horizontal bar above it: overhand in its middle, underhand nearer the centre, wide at its outer end.
        o0 = V(sx * 0.14, 1.29, pz + 0.02)
        o1 = V(sx * 0.46, 1.29, pz + 0.02)
        m.beam(V(sx * 0.315, 1.19, pz), V(sx * 0.315, 1.29, pz + 0.02), 0.03, 0.03, node=n, up=(0, 0, 1))
        _grip(m, n, o0, o1)
        m.handle(f"overhand_{tag}", V(sx * 0.255, o0.y, o0.z), (1, 0, 0), (0, -1, 0), GRIP_R, 0.10, "bar", node=n)
        m.handle(f"underhand_{tag}", V(sx * 0.215, o0.y, o0.z), (1, 0, 0), (0, 1, 0), GRIP_R, 0.10, "bar", node=n)
        m.handle(f"wide_{tag}", V(sx * 0.38, o0.y, o0.z), (1, 0, 0), (0, -1, 0), GRIP_R, 0.10, "bar", node=n)
        # Cam behind the pivot, cabled forward to the stack.
        cam = pivot + V(0, -0.05, 0.12)
        m.beam(pivot, cam, 0.04, 0.04, node=n, up=(1, 0, 0))
        m.point(f"cam_{tag}", cam, node=n)
        _cable(m, [V(sx * px, py - 0.05, pz + 0.14), V(sx * 0.12, 0.30, 0.70), V(0, 0.14, 0.92)])
        m.pivot(n, pivot, (1, 0, 0), -50, 10, node=n)
    travel, _ = A.stack_tower(m, 0, 0.95, -1, "stack", height=1.55, plates=14, part="tower")
    m.params.update({"leverPivot": [px, py, pz], "stackTravel": travel})
    return m


def pin_row_incline():
    m = Machine(
        "pin-row-incline",
        "Pin-Loaded Incline Row (chest-supported)",
        facing="Lifter stands on the raised footplate facing +Z, leaning on the inclined chest pad; two levers pivot on the front uprights and their handles rise up and back.",
        notes="Geometry is a depiction, not a confirmed model (see the doc). `lever_L/R` turn about world X at the front pivots; positive X rotation lifts the handles. Bind rests the levers on their stops, arms hanging straight.",
    )
    a = math.radians(40)
    along = V(0, math.sin(a), math.cos(a))
    nrm = V(0, math.cos(a), -math.sin(a))
    pad_top = V(0, 0.98, 0.42)
    pad_len = 0.46
    pad_c = pad_top - along * (pad_len / 2) - nrm * 0.035
    m.pad(pad_c, (0.28, 0.07, pad_len), rot=frame_quat(along, nrm), radius=0.026, part="chest_pad")
    m.box(pad_c - nrm * 0.042, (0.22, 0.012, pad_len - 0.05), "mat_frame", rot=frame_quat(along, nrm), bevel=0.002)
    m.surface("chest", pad_top - along * pad_len, nrm, along)
    m.beam((0, 0.07, 0.12), pad_c - nrm * 0.06, 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    fa = math.radians(35)
    f_up = V(0, -math.sin(fa), math.cos(fa))
    f_n = V(0, math.cos(fa), math.sin(fa))
    f0 = V(0, 0.26, -0.78)
    q = frame_quat(f_up, f_n)
    f_c = f0 + f_up * 0.16
    m.box(f_c - f_n * 0.015, (0.50, 0.03, 0.34), "mat_frame", rot=q, bevel=0.006, part="footplate")
    m.box(f_c - f_n * 0.0005, (0.46, 0.003, 0.30), "mat_tread", rot=q, bevel=0.001)
    m.footplate("feet", f0, f_n, f_up, 0.46, 0.0, 0.32)
    m.beam((0, 0.07, -0.78), f_c - f_n * 0.04 - f_up * 0.08, 0.06, 0.06, up=(1, 0, 0))
    A.floor_beam_z(m, 0, -0.98, 1.62, w=0.09)
    _floor_rails(m, 0.40, 0.70, 1.62, cross=(0.70,))
    m.beam((-0.30, 0.042, -0.98), (0.30, 0.042, -0.98), 0.07, 0.06)
    for x in (0.30, -0.30):
        A.floor_foot(m, x, -0.98, 0.07, 0.08)
    py, pz, px = 0.72, 1.20, 0.33
    for sx, tag in SIDES:
        m.beam((sx * 0.40, 0.07, pz), (sx * 0.40, py + 0.06, pz), 0.07, 0.07, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((sx * 0.40, py, pz), (sx * (px + 0.04), py, pz), 0.05, 0.05)
        n = f"lever_{tag}"
        pivot = V(sx * px, py, pz)
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0), r=0.05)
        hand = V(sx * 0.20, 0.26, 0.40)
        yoke = V(sx * px, hand.y + 0.03, hand.z + 0.02)
        m.beam(pivot, yoke, 0.05, 0.05, node=n, up=(1, 0, 0), part=f"lever_{tag}")
        lever_dir = (yoke - pivot).normalized()
        # Neutral: along the lever, inward of the arm, palms facing in.
        nc = V(sx * 0.18, hand.y, hand.z)
        m.beam(yoke, V(sx * 0.18, yoke.y, yoke.z), 0.03, 0.03, node=n)
        _grip(m, n, nc - lever_dir * 0.07, nc + lever_dir * 0.07)
        m.beam(V(sx * 0.18, yoke.y, yoke.z), nc + lever_dir * 0.07, 0.025, 0.025, node=n, up=(1, 0, 0))
        m.handle(f"neutral_{tag}", nc, tuple(lever_dir), (-sx, 0, 0), GRIP_R, 0.13, "neutral", node=n)
        # Overhand: a horizontal bar outward, in front of the neutral grip.
        o0, o1 = V(sx * 0.20, hand.y + 0.01, hand.z + 0.13), V(sx * 0.34, hand.y + 0.01, hand.z + 0.13)
        m.beam(yoke, V(sx * px, o1.y, o1.z), 0.03, 0.03, node=n)
        _grip(m, n, o0, o1)
        m.handle(f"overhand_{tag}", (o0 + o1) / 2, (1, 0, 0), (0, 0, -1), GRIP_R, 0.12, "bar", node=n)
        stop_z = hand.z + 0.15
        stop_y = yoke.y + (stop_z - yoke.z) / (pivot.z - yoke.z) * (pivot.y - yoke.y) - 0.025 - 0.012
        m.beam(V(sx * px, 0.07, stop_z), V(sx * px, stop_y - 0.012, stop_z), 0.04, 0.04, up=(0, 0, 1))
        _rubber_stop(m, V(sx * px, stop_y, stop_z), r=0.025)
        cam = pivot + V(0, 0.12, 0.05)
        m.beam(pivot, cam, 0.04, 0.04, node=n, up=(1, 0, 0))
        _cable(m, [V(sx * px, py + 0.12, pz + 0.06), V(sx * 0.10, 1.10, 1.38), V(0, 1.30, 1.45)])
        m.pivot(n, pivot, (1, 0, 0), 0, 35, node=n)
    travel, _ = A.stack_tower(m, 0, 1.47, -1, "stack", height=1.40, plates=14, part="tower")
    m.params.update({"leverPivot": [px, py, pz], "stackTravel": travel})
    return m


DIV_TILT = 12.7


def pin_row_diverging():
    m = Machine(
        "pin-row-diverging",
        "Diverging Seated Row (no chest support)",
        facing="Lifter sits facing +Z on the low seat with the feet on the angled footplates; two arms hang from axles overhead and swing back and apart.",
        notes="`lever_L/R` turn about their pivot anchors' axes, tilted 12.7° from X so the handles diverge; positive rotation about that axis draws the handles back and out. Bind holds the arms at their front stops.",
    )
    seat_top = 0.42
    m.params["seatTopY"] = seat_top
    m.pad((0, seat_top - 0.035, -0.55), (0.34, 0.07, 0.34), part="seat_pad")
    m.box((0, seat_top - 0.076, -0.55), (0.28, 0.012, 0.28), "mat_frame", bevel=0.002)
    m.surface("seat", (0, seat_top, -0.55), (0, 1, 0), (0, 0, 1))
    m.beam((0, 0.07, -0.55), (0, seat_top - 0.08, -0.55), 0.07, 0.07, up=(0, 0, 1), part="seat_post")
    A.floor_beam_z(m, 0, -0.80, 1.10, w=0.10)
    for z in (-0.78, 1.05):
        m.beam((-0.40, 0.042, z), (0.40, 0.042, z), 0.07, 0.06)
        for x in (0.40, -0.40):
            A.floor_foot(m, x, z, 0.07, 0.08)
    tilt = math.radians(20)
    fn = V(0, math.sin(tilt), -math.cos(tilt))
    fu = V(0, math.cos(tilt), math.sin(tilt))
    m.beam((0, 0.07, 0.40), (0, 0.24, 0.40), 0.06, 0.06, up=(0, 0, 1))
    m.beam((-0.26, 0.24, 0.42), (0.26, 0.24, 0.42), 0.05, 0.05)
    for sx, tag in SIDES:
        c = V(sx * 0.15, 0.30, 0.40)
        m.box(c, (0.17, 0.30, 0.02), "mat_frame", rot=frame_quat(-fn, fu), bevel=0.005, part=f"footplate_{tag}")
        m.box(c + fn * 0.012, (0.15, 0.28, 0.004), "mat_tread", rot=frame_quat(-fn, fu), bevel=0.001)
        m.box(c - fu * 0.15 + fn * 0.03, (0.17, 0.02, 0.06), "mat_frame", rot=frame_quat(-fn, fu), bevel=0.004)
        m.footplate(f"foot_{tag}", c - fu * 0.15 + fn * 0.012, fn, fu, 0.15, 0.0, 0.30)
    # Overhead: a boom from the stack tower back over the lifter's knees carrying both axles.
    py, pz = 1.75, 0.04
    m.beam((0, 1.86, 0.95), (0, 1.86, pz - 0.06), 0.09, 0.09, part="boom")
    m.beam((-0.24, 1.80, pz), (0.24, 1.80, pz), 0.06, 0.06)
    m.beam((0, 1.83, pz), (0, 1.80, pz), 0.05, 0.05)
    b = math.radians(DIV_TILT)
    start = V(0.12, 0.75, 0.15)
    for sx, tag in SIDES:
        axis = V(1, 0, sx * math.tan(b)).normalized()
        px = start.x + (start.z - pz) * math.tan(b)
        pivot = V(sx * px, py, pz)
        n = f"lever_{tag}"
        m.box(V(sx * px, 1.77, pz), (0.05, 0.04, 0.05), "mat_frame", bevel=0.004)
        m.node(n, pivot)
        _hub(m, n, pivot, tuple(axis), r=0.045)
        g = V(sx * start.x, start.y, start.z)
        mount = g + V(0, 0.10, -0.02)
        m.beam(pivot, mount, 0.045, 0.04, node=n, up=tuple(axis), part=f"lever_{tag}")
        # Grip turned 50° from neutral toward overhand: palms down and in.
        r50 = math.radians(50)
        gaxis = V(-sx * math.sin(r50), math.cos(r50), 0)
        palm = V(-sx * math.cos(r50), -math.sin(r50), 0)
        m.beam(mount, g + gaxis * 0.08, 0.03, 0.03, node=n)
        _grip(m, n, g - gaxis * 0.065, g + gaxis * 0.065)
        m.handle(f"handle_{tag}", g, tuple(gaxis), tuple(palm), GRIP_R, 0.12, "bar", node=n)
        cam = pivot + V(0, 0.09, 0.04)
        m.beam(pivot, cam, 0.03, 0.03, node=n, up=(1, 0, 0))
        _cable(m, [cam + V(0, 0.01, 0), V(sx * 0.05, 1.90, 0.50), V(0, 1.55, 0.92)])
        m.pivot(n, pivot, tuple(axis), -5, 32, node=n)
    travel, _ = A.stack_tower(m, 0, 0.95, -1, "stack", height=1.80, plates=14, part="tower")
    m.params.update({"divergeDeg": DIV_TILT, "stackTravel": travel})
    return m


MACHINES = [
    assisted_dip_chin,
    assisted_dip_chin_plate,
    lever_row_low,
    lever_row_dy,
    lever_row_high,
    lever_row_bent_over,
    standing_t_bar_row,
    pin_row_machine,
    pin_row_high,
    pin_row_incline,
    pin_row_diverging,
]
