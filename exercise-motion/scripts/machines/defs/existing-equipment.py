"""Equipment the existing machines and props were missing: a wall, the club step's riser heights, a bar pad, and the
handles that slide onto a landmine bar's sleeve. Sources and fit notes: `docs/machines/existing-equipment.md`."""

import math

from mathutils import Vector

import assemblies as A
from lib import Machine
from machines import STEP_HEIGHTS, aerobic_step


def wall_panel():
    m = Machine(
        "wall-panel",
        "Wall",
        facing="Working face in the plane z = 0, facing +Z: the lifter stands in front of it, back to the wall.",
        notes="A free-standing 1.40 × 2.40 m slab standing in for a gym wall: wall sits and squats, wall slides, tib raises, handstands.",
    )
    w, h, d = 1.40, 2.40, 0.08
    face = 0.012
    m.params.update({"width": w, "height": h, "depth": d})
    m.box((0, h / 2, -d / 2 - face / 2), (w, h, d - face), "mat_frame", bevel=0.008, part="slab")
    m.pad((0, (h + 0.06) / 2, -face / 2), (w - 0.04, h - 0.06, face), radius=0.004, part="face")
    # Feet behind the slab keep it standing; nothing reaches them from the working side.
    for sx in (1, -1):
        m.box((sx * (w / 2 - 0.10), 0.03, -d - 0.16), (0.08, 0.06, 0.40), "mat_frame", bevel=0.006)
        A.floor_foot(m, sx * (w / 2 - 0.10), -d - 0.32, 0.08, 0.08)
    m.surface("face", (0, h / 2, 0), (0, 0, 1), (0, 1, 0))
    m.surface("top", (0, h, -d / 2), (0, 1, 0), (0, 0, 1))
    return m


def _step(top):
    return lambda: aerobic_step(top)


def prop_bar_pad():
    m = Machine(
        "prop-bar-pad",
        "Bar Pad",
        kind="prop",
        facing="Foam sleeve along X centred on the origin: slide it onto a bar's middle by giving it the bar's state.",
        notes="0.40 m long, 0.096 m across, for a 25–29 mm bar: hip thrusts, a Smith bar under a rear foot.",
    )
    r, half, bore = 0.048, 0.20, 0.0155
    m.params.update({"radius": r, "length": 2 * half, "bore": bore})
    prof = [(bore, -half + 0.01), (r - 0.012, -half), (r, -half + 0.014), (r, half - 0.014), (r - 0.012, half), (bore, half - 0.01)]
    m.revolve((0, 0, 0), (1, 0, 0), prof, "mat_pad", None, 32, closed=True)
    m.collider("pad", "capsule", (r, 2 * half - 2 * r, 0), (0, 0, 0), mat="mat_pad")
    m.surface("top", (0, r, 0), (0, 1, 0), (0, 0, 1))
    return m


def _sleeve_mount(m, length):
    """A collar that slides over a 50 mm bar sleeve: its bore along +X from the origin, the bar's tip at x = 0."""
    m.tube((-length, 0, 0), (0, 0, 0), 0.034, "mat_frame", None, 24, chamfer=0.003, part="mount")
    m.disc((-length - 0.004, 0, 0), (1, 0, 0), 0.036, 0.008, "mat_rubber", None, 24)
    A.pop_pin(m, (-length / 2, 0.034, 0), (0, 1, 0), knob=0.012)


def prop_landmine_viking_handle():
    m = Machine(
        "prop-landmine-viking-handle",
        "Landmine Viking Press Handle",
        kind="prop",
        facing="Slides onto the bar's free sleeve: bar axis along X, the bar's tip at the origin. Crossbar along Z below the bar, two neutral grips at z = ±0.225 at right angles to the bar.",
        notes="Grips 0.45 m apart (Bells of Steel and Titan 0.41 m, Mirafit and Body Iron 0.69–0.75 m), 32 mm, 0.20 m long.",
    )
    gz, drop, grip_len, gr = 0.225, 0.10, 0.20, 0.016
    m.params.update({"gripSpacing": 2 * gz, "gripDrop": drop})
    _sleeve_mount(m, 0.22)
    m.beam((-0.11, -0.03, 0), (-0.11, -drop, 0), 0.05, 0.05, up=(1, 0, 0))
    m.beam((-0.11, -drop, -gz - 0.03), (-0.11, -drop, gz + 0.03), 0.05, 0.05)
    for s, tag in ((1, "L"), (-1, "R")):
        a = Vector((-0.11, -drop - 0.02, s * gz))
        b = a + Vector((0, -grip_len, 0))
        m.tube(a + Vector((0, 0.02, 0)), b, 0.0125, "mat_chrome", None, 16)
        m.tube(a - Vector((0, 0.01, 0)), b + Vector((0, 0.01, 0)), gr, "mat_grip", None, 20, chamfer=0.003)
        m.disc(b, (0, 1, 0), 0.024, 0.01, "mat_rubber", None, 20)
        m.handle(f"grip_{tag}", (a + b) / 2, (0, 1, 0), (0, 0, -s), gr, grip_len - 0.02, "neutral")
    m.point("tip", (0, 0, 0))
    return m


def prop_landmine_row_handle():
    m = Machine(
        "prop-landmine-row-handle",
        "Landmine Row Handle",
        kind="prop",
        facing="Slides onto the bar's free sleeve: bar axis along X, the bar's tip at the origin. A crossbar under the bar with grips running across it (along Z).",
        notes="Overhand grips centred 0.55 m apart, hands just outside the shoulders (estimate from the catalog photo; no spec sheet found).",
    )
    drop, gr = 0.12, 0.016
    m.params.update({"gripSpacing": 0.55, "gripDrop": drop})
    _sleeve_mount(m, 0.18)
    m.beam((-0.09, -0.03, 0), (-0.09, -drop, 0), 0.05, 0.05, up=(1, 0, 0))
    m.tube((-0.09, -drop, -0.35), (-0.09, -drop, 0.35), 0.0145, "mat_chrome", None, 18, part="crossbar")
    for s, tag in ((1, "L"), (-1, "R")):
        m.tube((-0.09, -drop, s * 0.20), (-0.09, -drop, s * 0.345), gr, "mat_grip", None, 20, chamfer=0.003)
        m.disc((-0.09, -drop, s * 0.352), (0, 0, 1), 0.022, 0.012, "mat_rubber", None, 20)
        m.handle(f"grip_{tag}", (-0.09, -drop, s * 0.275), (0, 0, 1), (0, -1, 0), gr, 0.145, "bar")
    m.point("tip", (0, 0, 0))
    return m


MACHINES = [wall_panel, *[_step(t) for t in STEP_HEIGHTS if abs(t - 0.15) > 1e-6]]
PROPS = [prop_bar_pad, prop_landmine_viking_handle, prop_landmine_row_handle]
