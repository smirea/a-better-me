"""Squat and press machines the lifter stands, lies or sits in while the machine carries him or his feet.

Every model here is placed from the canonical lifter (`src/body.ts`: thigh 0.436, shank 0.438, sole 0.0735 under the
ankle, the back's skin 0.115 behind the hip axis, the tops of the shoulders 0.54 up the trunk): a design pose says
where his ankle, hip and trunk are at the ends of the rep, and the pads, axles and rails follow from it. A lever whose
pads carry the trunk turns about the one point that takes the trunk's bottom pose onto its top pose, so the lifter
rides it without his back sliding on the pad. The geometry and its sources are in `docs/machines/leg-squat-machines.md`.
"""

import math

from mathutils import Vector

import assemblies as A
from lever_machines import _horn, _hub
from lib import Machine, frame_quat, quat_from_to

S2 = math.sqrt(0.5)
SIDES = ((1, "L"), (-1, "R"))

THIGH, SHANK, SOLE = 0.436, 0.438, 0.0735
# Trunk-frame offsets from the hip axis, measured on the canonical body: the back's skin, the tops of the shoulders.
BACK_F = -0.112
SHOULDER_U = 0.54


def yz(y, z):
    return Vector((0.0, y, z))


def rad(d):
    return math.radians(d)


class Trunk:
    """The lifter's trunk in the sagittal plane: `u` up the spine, `f` out of the chest, from the hip axis.

    `deg` is the spine's lean from vertical, positive toward +Z.
    """

    def __init__(self, hip, deg):
        a = rad(deg)
        self.h = Vector(hip)
        self.deg = deg
        self.u = yz(math.cos(a), math.sin(a))
        self.f = yz(-math.sin(a), math.cos(a))

    def p(self, x, u, f):
        return self.h + Vector((x, 0, 0)) + self.u * u + self.f * f


def leg_hip(ankle, shank_deg, knee_deg):
    """Hip axis for an ankle, the shank's lean from vertical (positive toward +Z) and the knee's bend."""
    s = rad(shank_deg)
    knee = Vector(ankle) + yz(SHANK * math.cos(s), SHANK * math.sin(s))
    t = s - rad(knee_deg)
    return knee + yz(THIGH * math.cos(t), THIGH * math.sin(t))


def rot_center(h1, a1, h2, a2):
    """The axle (about X) that turns a trunk at hip `h1`, lean `a1` onto hip `h2`, lean `a2`."""
    d = rad(a2 - a1)
    c, s = math.cos(d), math.sin(d)
    rh = (c * h1.y - s * h1.z, s * h1.y + c * h1.z)
    b = (h2.y - rh[0], h2.z - rh[1])
    m00, m01, m10, m11 = 1 - c, s, -s, 1 - c
    det = m00 * m11 - m01 * m10
    return yz((b[0] * m11 - m01 * b[1]) / det, (m00 * b[1] - b[0] * m10) / det)


def rotate_x(p, pivot, deg):
    """A point turned about the X axis through `pivot`; positive turns +Y toward +Z, as three's rotation does."""
    c, s = math.cos(rad(deg)), math.sin(rad(deg))
    v = Vector(p) - pivot
    return pivot + Vector((v.x, c * v.y - s * v.z, s * v.y + c * v.z))


def plate_dirs(deg):
    """A footplate tilted `deg` toes-up from level, toes toward +Z: its up-the-plate direction and its normal."""
    a = rad(deg)
    return yz(math.sin(a), math.cos(a)), yz(math.cos(a), -math.sin(a))


def heel_edge_for(ankle, deg, heel_along):
    """Rear edge of a toes-up footplate that puts a flat foot's heel `heel_along` up it with the ankle at `ankle`."""
    up, n = plate_dirs(deg)
    heel = Vector(ankle) - n * SOLE - up * 0.06
    return heel - up * heel_along


def footplate(m, name, edge, deg, width, length, node=None, frame=True):
    """Treaded footplate rising `length` from its rear edge at `deg` toes-up. Its anchor is that edge."""
    up, n = plate_dirs(deg)
    q = frame_quat(up, n)
    c = Vector(edge) + up * (length / 2)
    m.box(c - n * 0.014, (width + 0.04, 0.028, length + 0.02), "mat_frame", node=node, rot=q, bevel=0.008, part=f"{name}_plate")
    m.box(c + n * 0.0015, (width, 0.004, length - 0.03), "mat_tread", node=node, rot=q, bevel=0.002)
    for k in range(int(length / 0.07)):
        m.box(c + n * 0.004 + up * (-length / 2 + 0.05 + k * 0.07), (width - 0.02, 0.003, 0.012), "mat_tread", node=node, rot=q, bevel=0.001)
    if frame:
        for sx in (1, -1):
            m.beam(Vector(edge) - n * 0.05 + Vector((sx * (width / 2 - 0.04), 0, 0)), Vector(edge) + up * length - n * 0.05 + Vector((sx * (width / 2 - 0.04), 0, 0)), 0.05, 0.05, node=node, up=n)
    m.footplate(name, edge, n, up, width, 0.0, length, node=node)
    return up, n


# ---------------------------------------------------------------------------
# The back-pad and shoulder-pad assembly every back-pad squat shares
# ---------------------------------------------------------------------------


def back_assembly(m, node, t, back=(-0.18, 0.46), width=0.32, head=True, handles=True, handle_at=(0.26, 0.78, 0.10)):
    """Back pad, head pad, two shoulder pads and two neutral handles, placed on the trunk `t` of the design pose.

    The back pad's face sits on the back's skin, the shoulder pads' undersides on the tops of the shoulders, tilted
    20° up toward the neck as the trapezius rises, and the handles stand out from the shoulder pads beside the ears.
    """
    q = frame_quat(t.u, t.f)
    lo, hi = back
    length = hi - lo
    m.pad(t.p(0, (lo + hi) / 2, BACK_F - 0.035), (width, 0.07, length), node=node, rot=q, part="back_pad")
    m.box(t.p(0, (lo + hi) / 2, BACK_F - 0.076), (width - 0.06, 0.012, length - 0.04), "mat_frame", node=node, rot=q, bevel=0.002)
    m.surface("back", t.p(0, lo, BACK_F), t.f, t.u, node=node)
    if head:
        m.pad(t.p(0, 0.69, BACK_F + 0.01 - 0.035), (0.15, 0.07, 0.30), node=node, rot=q, part="head_pad")
        m.box(t.p(0, 0.69, BACK_F + 0.01 - 0.076), (0.11, 0.012, 0.26), "mat_frame", node=node, rot=q, bevel=0.002)
        m.surface("head", t.p(0, 0.56, BACK_F + 0.01), t.f, t.u, node=node)
    tilt = rad(20)
    for sx, tag in SIDES:
        # Pad up: away from the shoulder, leaning outward, so its underside rises toward the neck as the trapezius does.
        pad_up = t.u * math.cos(tilt) + Vector((sx, 0, 0)) * math.sin(tilt)
        under = t.p(sx * 0.135, SHOULDER_U + 0.025, -0.005)
        m.pad(under + pad_up * 0.04, (0.10, 0.08, 0.22), node=node, rot=frame_quat(t.f, pad_up), radius=0.03, part=f"shoulder_pad_{tag}")
        m.surface(f"shoulder_{tag}", under, -pad_up, t.f, node=node)
        # Bracket from the pad's back to the frame behind the back pad.
        m.beam(under + pad_up * 0.08 - t.f * 0.08, t.p(sx * 0.12, SHOULDER_U + 0.10, BACK_F - 0.10), 0.05, 0.04, node=node, up=t.f)
        if handles:
            hx, hu, hf = handle_at
            c = t.p(sx * hx, hu, hf)
            g0, g1 = c - t.f * 0.07, c + t.f * 0.07
            root = t.p(sx * hx, hu, BACK_F - 0.04)
            m.beam(t.p(sx * 0.14, SHOULDER_U + 0.10, BACK_F - 0.10), root - t.f * 0.02, 0.04, 0.04, node=node, up=t.u)
            m.tube(root, g0, 0.013, "mat_chrome", node, 14)
            m.tube(g0, g1, 0.016, "mat_grip", node, 18, chamfer=0.003)
            m.disc(g1 + t.f * 0.006, t.f, 0.022, 0.012, "mat_rubber", node, 18)
            m.handle(f"handle_{tag}", c, t.f, (-sx, 0, 0), 0.016, 0.14, "neutral", node=node)
    # Spine behind the pads that everything bolts to.
    m.beam(t.p(0, lo + 0.04, BACK_F - 0.11), t.p(0, SHOULDER_U + 0.12, BACK_F - 0.11), 0.12, 0.06, node=node, up=t.f, part="carriage_spine")
    m.beam(t.p(-0.14, SHOULDER_U + 0.10, BACK_F - 0.10), t.p(0.14, SHOULDER_U + 0.10, BACK_F - 0.10), 0.05, 0.05, node=node, up=t.u)


def horn_pair(m, node, center, out_from=0.30, length=0.26):
    """Two plate horns sticking out along ±X from a cross tube at `center`."""
    c = Vector(center)
    m.tube(c - Vector((out_from, 0, 0)), c + Vector((out_from, 0, 0)), 0.03, "mat_frame", node, 18)
    for sx, tag in SIDES:
        _horn(m, node, c + Vector((sx * out_from, 0, 0)), (sx, 0, 0), tag, length)


# ---------------------------------------------------------------------------
# 1. 45° linear hack squat
# ---------------------------------------------------------------------------

HACK_DEG = 45
HACK_TOP_HIP = yz(0.925, -0.265)
HACK_LOCKOUT = 0.55
HACK_PLATE_DEG = 25


def hack_squat():
    m = Machine(
        "hack-squat",
        "Hack Squat (45° linear, plate-loaded)",
        facing="Lifter stands on the footplate facing +Z with his back on the pad; the carriage rides two rails up and back at 45°.",
        notes="Bind is the carriage on its bottom stops; `rails.carriage` runs 0 to 0.70 m up the rails. `footplate` hinges at its heel edge (20 to 30° toes-up).",
    )
    d = yz(S2, -S2)
    # Design pose: straight legs leaning back along the rails, the carriage at its lockout travel; bind is that pose
    # slid down the rails by the lockout travel, so the carriage sits on its stops with the hips at their deepest.
    t = Trunk(HACK_TOP_HIP - d * HACK_LOCKOUT, -HACK_DEG)
    ankle = yz(0.31, 0.45)
    edge = heel_edge_for(ankle, HACK_PLATE_DEG, 0.15)
    m.node("footplate", edge)
    footplate(m, "footplate", edge, HACK_PLATE_DEG, 0.74, 0.55, node="footplate")
    up, n = plate_dirs(HACK_PLATE_DEG)
    # Hinge block and the pedestal under it, and a prop under the toe end on the base.
    m.box(edge - n * 0.05, (0.70, 0.06, 0.06), "mat_frame", node="footplate", bevel=0.006)
    m.beam((0, 0.07, edge.z), edge - n * 0.07, 0.62, 0.06, up=(0, 0, 1), part="plate_pedestal")
    m.tube(edge - n * 0.05 + Vector((-0.38, 0, 0)), edge - n * 0.05 + Vector((0.38, 0, 0)), 0.014, "mat_chrome", None, 12)
    toe = edge + up * 0.45 - n * 0.06
    m.beam((0.30, 0.07, toe.z), toe + Vector((0.30, 0, 0)), 0.05, 0.05, up=(0, 0, 1))
    m.beam((-0.30, 0.07, toe.z), toe + Vector((-0.30, 0, 0)), 0.05, 0.05, up=(0, 0, 1))
    m.pivot("footplate", edge, (1, 0, 0), -5, 5, node="footplate")

    # Rails under the carriage, parallel to the back pad.
    rail_f = BACK_F - 0.16
    r0, r1 = t.p(0, -0.30, rail_f), t.p(0, 1.22, rail_f)
    for sx, tag in SIDES:
        a, b = r0 + Vector((sx * 0.17, 0, 0)), r1 + Vector((sx * 0.17, 0, 0))
        m.tube(a, b, 0.025, "mat_chrome", None, 20, part=f"rail_{tag}")
        m.beam(a - t.f * 0.07, b - t.f * 0.07, 0.07, 0.06, up=t.f)
        m.revolve(t.p(sx * 0.17, -0.24, rail_f), d, [(0.0, 0.0), (0.045, 0.0), (0.045, 0.05), (0.0, 0.05)], "mat_rubber", None, 20)
        # Rail feet: low at the front, tall posts at the back.
        m.beam((sx * 0.17, 0.07, a.z + 0.02), a - t.f * 0.10, 0.07, 0.07, up=(0, 0, 1))
        m.beam((sx * 0.42, 0.07, b.z - 0.10), (sx * 0.42, b.y + 0.04, b.z - 0.10), 0.075, 0.075, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((sx * 0.42, b.y - 0.02, b.z - 0.10), b - t.f * 0.08 + Vector((sx * 0.04, 0, 0)), 0.06, 0.06, up=(0, 1, 0))
        mid = t.p(sx * 0.17, 0.55, rail_f) - t.f * 0.10
        m.beam((sx * 0.42, 0.07, mid.z), mid + Vector((sx * 0.04, 0, 0)), 0.06, 0.06, up=(0, 0, 1))
    m.beam((-0.42, r1.y + 0.04, r1.z - 0.10), (0.42, r1.y + 0.04, r1.z - 0.10), 0.07, 0.07)
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.42, r1.z - 0.18, edge.z + 0.55, w=0.08)
    for z in (r1.z - 0.18, edge.z + 0.55, edge.z):
        m.beam((-0.42, 0.042, z), (0.42, 0.042, z), 0.08, 0.06)

    # Carriage.
    pivot = t.p(0, 0, rail_f)
    m.node("carriage", pivot)
    back_assembly(m, "carriage", t)
    for u_ in (-0.14, 0.46):
        for sx in (1, -1):
            b = t.p(sx * 0.17, u_, rail_f)
            m.box(b, (0.09, 0.09, 0.12), "mat_frame", node="carriage", rot=frame_quat(t.u, t.f), bevel=0.012)
        m.beam(t.p(-0.17, u_, rail_f + 0.045), t.p(0.17, u_, rail_f + 0.045), 0.05, 0.05, node="carriage", up=t.f)
        m.beam(t.p(0, u_, rail_f + 0.045), t.p(0, u_, BACK_F - 0.12), 0.05, 0.05, node="carriage", up=t.u)
    horn_pair(m, "carriage", t.p(0, 0.16, rail_f - 0.02), out_from=0.30, length=0.27)
    for sx in (1, -1):
        m.beam(t.p(sx * 0.17, 0.16, rail_f), t.p(sx * 0.30, 0.16, rail_f - 0.02), 0.05, 0.05, node="carriage", up=t.f)
    m.rail("carriage", pivot, d, 0.0, 0.70, node="carriage")
    m.params.update({
        "railDeg": HACK_DEG,
        "lockoutTravel": HACK_LOCKOUT,
        "carriageKg": 45,
        "footplateDeg": HACK_PLATE_DEG,
    })
    return m


# ---------------------------------------------------------------------------
# 2. Lever squats: the back and shoulder pads on an arm (pendulum, V-squat, pin-loaded)
# ---------------------------------------------------------------------------


def lever_design(ankle, plate_deg, top, bottom):
    """Hip and trunk at the top and bottom of the rep, and the axle that carries one onto the other.

    `top`/`bottom` are (shank lean, knee bend, trunk lean) in degrees.
    """
    h1, h2 = leg_hip(ankle, top[0], top[1]), leg_hip(ankle, bottom[0], bottom[1])
    axle = rot_center(h2, bottom[2], h1, top[2])
    return Trunk(h2, bottom[2]), Trunk(h1, top[2]), axle, top[2] - bottom[2]


PENDULUM = {"ankle": yz(0.38, 0.0), "plate": 20, "top": (-12, 8, -10), "bottom": (6, 134, -35)}
V_SQUAT = {"ankle": yz(0.30, 0.0), "plate": 10, "top": (-3, 6, -3), "bottom": (22, 115, 20)}
PIN_SQUAT = {"ankle": yz(0.17, 0.0), "plate": 0, "top": (0, 6, 0), "bottom": (30, 110, 25)}


def _squat_base(m, x, z0, z1, cross):
    for sx in (1, -1):
        A.floor_beam_z(m, sx * x, z0, z1, w=0.08)
    for z in cross:
        m.beam((-x, 0.042, z), (x, 0.042, z), 0.08, 0.06)


def _fixed_footplate(m, cfg, width=0.70, length=0.55, heel_along=0.12):
    edge = heel_edge_for(cfg["ankle"], cfg["plate"], heel_along)
    m.node("footplate", edge)
    up, n = footplate(m, "footplate", edge, cfg["plate"], width, length, node="footplate")
    m.box(edge - n * 0.05, (width - 0.06, 0.06, 0.06), "mat_frame", node="footplate", bevel=0.006)
    m.beam((0, 0.07, edge.z), edge - n * 0.07, width - 0.12, 0.05, up=(0, 0, 1), part="plate_pedestal")
    if cfg["plate"] > 3:
        toe = edge + up * (length - 0.10) - n * 0.06
        for sx in (1, -1):
            m.beam((sx * 0.25, 0.07, toe.z), toe + Vector((sx * 0.25, 0, 0)), 0.05, 0.05, up=(0, 0, 1))
    m.pivot("footplate", edge, (1, 0, 0), -10, 10, node="footplate")
    return edge


def pendulum_squat():
    m = Machine(
        "pendulum-squat",
        "Pendulum Squat",
        facing="Lifter stands on the footplate facing +Z toward the axle with his back on the pad; the arm swings the pad up and back about an axle high in front.",
        notes="`arm` turns about world X at the front axle; positive X rotation raises the pad. Bind rests the arm on its bottom stop (0°); lockout for the canonical lifter is about 25°, the top stop 35°.",
    )
    cfg = PENDULUM
    bot, top, axle, swing = lever_design(cfg["ankle"], cfg["plate"], cfg["top"], cfg["bottom"])
    edge = _fixed_footplate(m, cfg, width=0.74, length=0.60)
    m.node("arm", axle)
    back_assembly(m, "arm", bot)
    # In the pad's frame the axle sits level with the hips, 1.3 m in front, so the arm runs straight back from it as two
    # side beams beside the hips, outside the legs and far below the elbows, to a cross bar behind the pad.
    cross = bot.p(0, 0.06, BACK_F - 0.14)
    for sx, tag in SIDES:
        m.beam(Vector((sx * 0.47, axle.y, axle.z)), cross + Vector((sx * 0.47, 0, 0)), 0.06, 0.09, node="arm", up=(1, 0, 0), part=f"arm_{tag}")
    m.beam(cross - Vector((0.50, 0, 0)), cross + Vector((0.50, 0, 0)), 0.08, 0.08, node="arm", up=bot.u)
    m.beam(cross, bot.p(0, 0.06, BACK_F - 0.11), 0.06, 0.06, node="arm", up=bot.u)
    m.beam(axle - Vector((0.50, 0, 0)), axle + Vector((0.50, 0, 0)), 0.08, 0.08, node="arm")
    for sx in (1, -1):
        _hub(m, "arm", axle + Vector((sx * 0.55, 0, 0)), (1, 0, 0), r=0.08)
    m.tube(axle - Vector((0.64, 0, 0)), axle + Vector((0.64, 0, 0)), 0.03, "mat_chrome", None, 18)
    # Horns behind the pad, low on its back.
    horn_pair(m, "arm", bot.p(0, 0.30, BACK_F - 0.24), out_from=0.22, length=0.26)
    m.beam(bot.p(0, 0.30, BACK_F - 0.11), bot.p(0, 0.30, BACK_F - 0.24), 0.06, 0.06, node="arm", up=bot.u)
    # Three-sided frame: front uprights carrying the axle, side rails back past the pad, a stop under the cross bar.
    fx = 0.68
    _squat_base(m, fx, -1.15, axle.z + 0.20, (-1.15, edge.z, axle.z + 0.20))
    for sx, tag in SIDES:
        m.beam((sx * fx, 0.07, axle.z), (sx * fx, axle.y + 0.18, axle.z), 0.08, 0.08, up=(0, 0, 1), part=f"upright_{tag}")
        m.beam((sx * fx, axle.y, axle.z), (sx * 0.62, axle.y, axle.z), 0.06, 0.06)
        m.beam((sx * fx, 0.07, -1.10), (sx * fx, 1.20, -1.10), 0.07, 0.07, up=(0, 0, 1))
        m.beam((sx * fx, 1.20, -1.10), (sx * fx, axle.y + 0.14, axle.z), 0.07, 0.07, up=(1, 0, 0))
    m.beam((-fx, axle.y + 0.18, axle.z), (fx, axle.y + 0.18, axle.z), 0.08, 0.08)
    stop = cross - Vector((0, 0.075, 0))
    m.beam((0, 0.07, stop.z), stop - Vector((0, 0.03, 0)), 0.07, 0.07, up=(0, 0, 1))
    m.disc(stop, (0, 1, 0), 0.04, 0.03, "mat_rubber", None, 20)
    m.pivot("arm", axle, (1, 0, 0), 0, 35, node="arm")
    m.params.update({"lockoutDeg": round(swing, 2), "footplateDeg": cfg["plate"]})
    return m


def v_squat():
    m = Machine(
        "pendulum-squat-v-squat",
        "V-Squat (plate-loaded lever)",
        facing="Lifter stands on the footplate facing +Z with his back on the pad; the lever runs back from the pads to an axle high behind him. Reverse V-squat: face -Z with the chest on the same pad.",
        notes="`lever` turns about world X at the rear axle; negative X rotation raises the pads. Bind rests the lever on its bottom stop (0°); lockout for the canonical lifter is about 23°, the top stop 32°.",
    )
    cfg = V_SQUAT
    bot, top, axle, swing = lever_design(cfg["ankle"], cfg["plate"], cfg["top"], cfg["bottom"])
    edge = _fixed_footplate(m, cfg, width=0.66, length=0.52)
    m.node("lever", axle)
    back_assembly(m, "lever", bot)
    # Two lever beams from the pad's back to the rear axle, joined behind the pad, with the horns between them.
    for sx, tag in SIDES:
        a = bot.p(sx * 0.16, 0.20, BACK_F - 0.11)
        b = Vector((sx * 0.16, axle.y, axle.z))
        m.beam(a, b, 0.06, 0.09, node="lever", up=(0, 1, 0), part=f"lever_{tag}")
        m.beam(bot.p(sx * 0.16, SHOULDER_U + 0.10, BACK_F - 0.11), bot.p(sx * 0.16, 0.20, BACK_F - 0.11), 0.05, 0.05, node="lever", up=bot.f)
    m.beam(bot.p(-0.16, 0.20, BACK_F - 0.11), bot.p(0.16, 0.20, BACK_F - 0.11), 0.06, 0.06, node="lever", up=bot.u)
    _hub(m, "lever", axle, (1, 0, 0), r=0.08)
    horn_c = axle.lerp(bot.p(0, 0.20, BACK_F - 0.11), 0.45)
    horn_pair(m, "lever", horn_c, out_from=0.20, length=0.28)
    # Counterweight past the axle, so the empty lever weighs what the maker quotes, not its full mass.
    cw = axle + (axle - horn_c).normalized() * 0.32
    m.beam(axle, cw, 0.08, 0.08, node="lever", up=(1, 0, 0))
    m.box(cw, (0.30, 0.16, 0.16), "mat_plate", node="lever", bevel=0.02)
    # Rear A-frame carrying the axle; base rails; a stop under the lever.
    _squat_base(m, 0.40, axle.z - 0.55, edge.z + 0.60, (axle.z - 0.55, edge.z, edge.z + 0.60))
    for sx, tag in SIDES:
        foot_f, foot_b = Vector((sx * 0.40, 0.07, axle.z + 0.45)), Vector((sx * 0.40, 0.07, axle.z - 0.45))
        m.beam(foot_f, Vector((sx * 0.36, axle.y + 0.05, axle.z)), 0.08, 0.08, up=(1, 0, 0), part=f"aframe_{tag}")
        m.beam(foot_b, Vector((sx * 0.36, axle.y + 0.05, axle.z)), 0.08, 0.08, up=(1, 0, 0))
        m.beam((sx * 0.36, axle.y, axle.z), (sx * 0.20, axle.y, axle.z), 0.06, 0.06)
    m.tube(axle - Vector((0.36, 0, 0)), axle + Vector((0.36, 0, 0)), 0.03, "mat_chrome", None, 18)
    stop = bot.p(0, 0.10, BACK_F - 0.30)
    m.beam((0, 0.07, stop.z), stop - Vector((0, 0.03, 0)), 0.07, 0.07, up=(0, 0, 1))
    m.disc(stop, (0, 1, 0), 0.04, 0.03, "mat_rubber", None, 20)
    m.pivot("lever", axle, (1, 0, 0), -32, 0, node="lever")
    m.params.update({"lockoutDeg": round(-swing, 2), "footplateDeg": cfg["plate"], "startKg": 24.5})
    return m


def pin_loaded_squat():
    m = Machine(
        "pendulum-squat-pin-loaded",
        "Pin-Loaded Squat (selectorized lever)",
        facing="Lifter stands on the platform facing +Z, away from the tower, with his back on the pad; the arm pivots at the tower's top.",
        notes="`arm` turns about world X at the tower axle; negative X rotation raises the pads. Bind rests the arm on its bottom stop (0°); lockout for the canonical lifter is about 25°, the top stop 34°. The stack lifts 0.09 m per radian.",
    )
    cfg = PIN_SQUAT
    bot, top, axle, swing = lever_design(cfg["ankle"], cfg["plate"], cfg["top"], cfg["bottom"])
    # Flat platform with the tread on top.
    plat_y = cfg["ankle"].y - SOLE
    m.box((0, plat_y / 2, 0.05), (0.80, plat_y, 0.70), "mat_frame", bevel=0.01, part="footplate_plate")
    m.box((0, plat_y + 0.0015, 0.05), (0.70, 0.004, 0.60), "mat_tread", bevel=0.002)
    m.footplate("footplate", (0, plat_y, -0.25), (0, 1, 0), (0, 0, 1), 0.70, 0.0, 0.60)
    tower_z = axle.z - 0.10
    travel, _ = A.stack_tower(m, 0, tower_z - 0.05, 1, "stack", height=axle.y + 0.25, plates=16, part="stack_tower")
    m.node("arm", axle)
    back_assembly(m, "arm", bot)
    for sx, tag in SIDES:
        a = bot.p(sx * 0.14, SHOULDER_U + 0.10, BACK_F - 0.11)
        b = Vector((sx * 0.14, axle.y, axle.z + 0.05))
        m.beam(a, b, 0.06, 0.08, node="arm", up=(0, 1, 0), part=f"arm_{tag}")
        m.beam(bot.p(sx * 0.14, 0.05, BACK_F - 0.11), a, 0.05, 0.05, node="arm", up=bot.f)
    _hub(m, "arm", axle, (1, 0, 0), r=0.07)
    m.beam((0, axle.y, tower_z), (0, axle.y, axle.z + 0.02), 0.10, 0.10)
    m.tube(axle - Vector((0.22, 0, 0)), axle + Vector((0.22, 0, 0)), 0.025, "mat_chrome", None, 16)
    # Cam cable from the axle to the stack.
    m.sweep([axle + Vector((0, 0.09, 0)), Vector((0, axle.y + 0.18, tower_z - 0.02)), Vector((0, axle.y + 0.18, tower_z - 0.05))], 0.004, "mat_cable", None, 8)
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.40, tower_z - 0.20, 0.45, w=0.08)
    m.beam((-0.40, 0.042, 0.45), (0.40, 0.042, 0.45), 0.08, 0.06)
    m.pivot("arm", axle, (1, 0, 0), -34, 0, node="arm")
    m.params.update({"lockoutDeg": round(-swing, 2), "stackTravel": travel, "camRadius": 0.09, "footplateDeg": 0})
    return m


# ---------------------------------------------------------------------------
# 3. Leverage squat: shoulder-pad yoke on a lever, lifter facing the column
# ---------------------------------------------------------------------------

LEVERAGE = {"platform": 0.10, "top": yz(1.59, 0.0), "bottom": yz(1.08, -0.05), "axle_z": 1.15}


def leverage_squat():
    m = Machine(
        "leverage-squat",
        "Leverage Squat (shoulder-pad lever)",
        facing="Lifter stands on the platform facing +Z toward the column with the yoke's pads on his shoulders; the lever pivots on the column and the yoke comes down and a little back.",
        notes="`lever` turns about world X at the column axle; positive X rotation raises the yoke. Bind rests the lever on its stopper (0°), the yoke a little under the canonical lifter's deepest squat; his standing height is about 28°, the top stop 36°.",
    )
    cfg = LEVERAGE
    top, bottom = cfg["top"], cfg["bottom"]
    # Axle on the column level with the middle of the shoulders' path, so the yoke drops nearly straight.
    az = cfg["axle_z"]
    ay = ((top.y ** 2 + (top.z - az) ** 2) - (bottom.y ** 2 + (bottom.z - az) ** 2)) / (2 * (top.y - bottom.y))
    axle = yz(ay, az)
    lockout = math.degrees(math.atan2(top.y - ay, az - top.z) - math.atan2(bottom.y - ay, az - bottom.z))
    # Bind is a few degrees under the bottom, the yoke's pads at the shoulders of the deepest squat.
    yoke = rotate_x(bottom, axle, -4)
    plat = cfg["platform"]
    m.box((0, plat / 2, 0.0), (0.90, plat, 0.80), "mat_frame", bevel=0.01, part="platform")
    m.box((0, plat + 0.0015, 0.0), (0.80, 0.004, 0.70), "mat_tread", bevel=0.002)
    m.footplate("footplate", (0, plat, -0.35), (0, 1, 0), (0, 0, 1), 0.80, 0.0, 0.70)
    # Column.
    m.beam((0, 0.07, az + 0.06), (0, ay + 0.30, az + 0.06), 0.12, 0.12, up=(0, 0, 1), part="column")
    A.floor_beam_z(m, 0, -0.45, az + 0.40, w=0.10)
    for z in (-0.45, az + 0.40):
        m.beam((-0.45, 0.042, z), (0.45, 0.042, z), 0.08, 0.06)
        for x in (0.45, -0.45):
            A.floor_foot(m, x, z, 0.07, 0.08)
    m.tube(axle - Vector((0.12, 0, 0)), axle + Vector((0.12, 0, 0)), 0.025, "mat_chrome", None, 16)
    # Stopper under the lever, on the column.
    m.box(Vector((0, ay - 0.16, az - 0.04)), (0.10, 0.04, 0.10), "mat_rubber", bevel=0.01)

    m.node("lever", axle)
    _hub(m, "lever", axle, (1, 0, 0), r=0.07)
    # The lever ends at a cross bar in front of the face; two arms reach back from it over the shoulders.
    front = yoke + Vector((0, 0.10, 0.34))
    m.beam(axle, front, 0.08, 0.08, node="lever", up=(1, 0, 0), part="lever_beam")
    m.beam(front + Vector((-0.34, 0, 0)), front + Vector((0.34, 0, 0)), 0.07, 0.07, node="lever")
    for sx, tag in SIDES:
        pad_c = yoke + Vector((sx * 0.135, 0.04, 0.0))
        arm0 = front + Vector((sx * 0.17, 0, 0))
        arm1 = pad_c + Vector((sx * 0.035, 0.07, -0.02))
        m.beam(arm0, arm1, 0.05, 0.05, node="lever", up=(1, 0, 0))
        m.pad(pad_c, (0.11, 0.08, 0.24), node="lever", radius=0.035, part=f"shoulder_pad_{tag}")
        m.surface(f"shoulder_{tag}", pad_c - Vector((0, 0.04, 0)), (0, -1, 0), (0, 0, 1), node="lever")
        # Neutral handles beside the pads, out from the cross bar's ends.
        g = front + Vector((sx * 0.30, -0.02, -0.12))
        m.beam(front + Vector((sx * 0.30, 0, 0)), g + Vector((0, 0.08, 0)), 0.035, 0.035, node="lever", up=(0, 0, 1))
        m.tube(g - Vector((0, 0.07, 0)), g + Vector((0, 0.07, 0)), 0.016, "mat_grip", "lever", 18, chamfer=0.003)
        m.disc(g - Vector((0, 0.076, 0)), (0, 1, 0), 0.022, 0.012, "mat_rubber", "lever", 18)
        m.handle(f"handle_{tag}", g, (0, 1, 0), (-sx, 0, 0), 0.016, 0.14, "neutral", node="lever")
    horn_pair(m, "lever", axle.lerp(front, 0.45) + Vector((0, 0.04, 0)), out_from=0.12, length=0.26)
    m.point("yoke", yoke, node="lever")
    m.pivot("lever", axle, (1, 0, 0), 0, 36, node="lever")
    m.params.update({"lockoutDeg": round(lockout + 4, 2), "platformY": plat})
    return m


# ---------------------------------------------------------------------------
# 4. Belt squats
# ---------------------------------------------------------------------------

BELT_PLATFORM = 0.20


def _belt_platform(m):
    p = BELT_PLATFORM
    m.box((0, p / 2, 0.0), (1.24, p, 0.61), "mat_frame", bevel=0.008, part="platform")
    m.box((0, p + 0.0015, 0.0), (1.20, 0.004, 0.56), "mat_tread", bevel=0.002)
    m.footplate("platform", (0, p, -0.28), (0, 1, 0), (0, 0, 1), 1.20, 0.0, 0.56)


def belt_squat_lever():
    m = Machine(
        "belt-squat-lever",
        "Lever-Arm Belt Squat",
        facing="Lifter stands on the platform facing +Z, the lever running back between his feet from its front pivot; the belt's chain hangs from the hook under his hips.",
        notes="`lever` turns about world X at the front pivot; positive X rotation raises the hook. Bind holds the lever level (0°); it runs from -12° (hook just over the platform) to +22°. `safety_arm` swings out from under the lever about Y.",
    )
    _belt_platform(m)
    p = BELT_PLATFORM
    pivot = yz(0.45, 1.10)
    arm = 1.15
    m.node("lever", pivot)
    hook = pivot + yz(0, -arm)
    _hub(m, "lever", pivot, (1, 0, 0), r=0.07)
    m.beam(pivot, hook + yz(0, 0.03), 0.07, 0.09, node="lever", part="lever_beam")
    m.tube(hook + yz(0.02, 0.02), hook + yz(0.02, -0.02), 0.012, "mat_chrome", "lever", 12)
    m.torus(hook + yz(-0.035, 0.0), (1, 0, 0), 0.025, 0.007, "mat_chrome", "lever", 20, 8)
    m.hook("chain", hook + yz(-0.06, 0.0), node="lever")
    m.point("hook", hook + yz(-0.06, 0.0), node="lever")
    post = pivot + yz(0.0, -0.45)
    m.beam(post + yz(0.04, 0), post + yz(0.06, 0), 0.10, 0.10, node="lever")
    m.disc(post + yz(0.07, 0), (0, 1, 0), 0.05, 0.012, "mat_chrome", "lever", 24)
    m.tube(post + yz(0.07, 0), post + yz(0.07 + 0.42, 0), 0.025, "mat_chrome", "lever", 20, chamfer=0.003)
    m.point("horn", post + yz(0.09, 0), node="lever")
    m.point("hornTip", post + yz(0.49, 0), node="lever")
    # Pivot uprights and base.
    for sx in (1, -1):
        m.beam((sx * 0.12, 0.07, pivot.z), (sx * 0.12, pivot.y + 0.08, pivot.z), 0.07, 0.07, up=(0, 0, 1))
    m.tube(pivot - Vector((0.16, 0, 0)), pivot + Vector((0.16, 0, 0)), 0.022, "mat_chrome", None, 16)
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.62, -0.50, 1.25, w=0.08)
    for z in (-0.50, 0.40, 1.25):
        m.beam((-0.62, 0.042, z), (0.62, 0.042, z), 0.08, 0.06)
    # Safety arm: a swing-out stop under the lever's middle.
    sa = yz(0.07, 0.55) + Vector((0.12, 0, 0))
    m.node("safety_arm", sa)
    m.beam(sa, sa + yz(0.28, 0), 0.05, 0.05, node="safety_arm", up=(0, 0, 1))
    m.beam(sa + yz(0.28, 0), sa + yz(0.28, 0) + Vector((-0.12, 0, 0)), 0.05, 0.05, node="safety_arm")
    m.box(sa + yz(0.31, 0) + Vector((-0.12, 0, 0)), (0.08, 0.02, 0.08), "mat_rubber", node="safety_arm", bevel=0.005)
    m.pivot("safety_arm", sa, (0, 1, 0), 0, 90, node="safety_arm")
    # Handlebar on two uprights in front of the platform.
    hz, hy = 0.55, 1.40
    for sx in (1, -1):
        m.beam((sx * 0.45, 0.07, hz + 0.05), (sx * 0.45, hy + 0.06, hz + 0.05), 0.07, 0.07, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
    m.beam((-0.45, hy + 0.06, hz + 0.05), (0.45, hy + 0.06, hz + 0.05), 0.06, 0.06)
    for sx in (1, -1):
        m.beam((sx * 0.38, hy + 0.04, hz + 0.05), (sx * 0.38, hy, hz), 0.04, 0.04, up=(0, 0, 1))
    m.tube((-0.42, hy, hz), (0.42, hy, hz), 0.016, "mat_grip", None, 18, chamfer=0.003)
    m.handle("bar", (0, hy, hz), (1, 0, 0), (0, 0, 1), 0.016, 0.84, "bar")
    for sx, tag in SIDES:
        m.point(f"grip_{tag}", (sx * 0.22, hy, hz))
    m.pivot("lever", pivot, (1, 0, 0), -12, 22, node="lever")
    m.params.update({"platformY": p, "leverLength": arm})
    return m


def belt_squat_pulley():
    m = Machine(
        "belt-squat-pulley",
        "Pulley Belt Squat",
        facing="Lifter stands on the platform facing +Z; the cable comes straight up out of the hole between his feet. The plate trolley rides the column behind him.",
        notes="The cable leaves `pulleys.belt` straight up; `trolley` rises one for one with the cable paid out (`travelRatio` 1).",
    )
    p = BELT_PLATFORM
    m.box((0, p / 2, 0.0), (1.20, p, 0.90), "mat_frame", bevel=0.008, part="platform")
    for sx in (1, -1):
        m.box((sx * 0.33, p + 0.0015, 0.0), (0.50, 0.004, 0.84), "mat_tread", bevel=0.002)
    m.revolve((0, p, 0), (0, 1, 0), [(0.03, 0), (0.12, 0), (0.12, 0.02), (0.03, 0.02)], "mat_rubber", None, 28)
    m.footplate("platform", (0, p, -0.42), (0, 1, 0), (0, 0, 1), 1.10, 0.0, 0.84)
    A.sheave(m, (0, p - 0.06, 0.0), (1, 0, 0), r=0.05)
    m.pulley("belt", (0, p + 0.02, 0), (0, 1, 0), stack="trolley", ratio=1.0, stack_travel=0.9)
    # Column and trolley behind the platform; the cable runs under the deck and up the column.
    cz = -0.70
    m.beam((0, 0.07, cz), (0, 2.10, cz), 0.10, 0.10, up=(0, 0, 1), part="column")
    A.sheave(m, (0, 2.06, cz + 0.06), (1, 0, 0), r=0.05)
    A.sheave(m, (0, 0.10, cz + 0.06), (1, 0, 0), r=0.05)
    m.sweep([(0, p - 0.06, -0.05), (0, 0.10, -0.05), (0, 0.05, cz + 0.06), (0, 2.11, cz + 0.06), (0, 2.11, cz + 0.10), (0, 0.80, cz + 0.10)], 0.004, "mat_cable", None, 8)
    ty = 0.45
    m.node("trolley", (0, ty, cz + 0.12))
    m.box((0, ty, cz + 0.12), (0.16, 0.30, 0.10), "mat_frame", node="trolley", bevel=0.01, part="trolley")
    for sx in (1, -1):
        m.disc((sx * 0.09, ty, cz + 0.14), (1, 0, 0), 0.045, 0.02, "mat_frame", "trolley", 24)
        m.tube((sx * 0.08, ty, cz + 0.14), (sx * 0.34, ty, cz + 0.14), 0.025, "mat_chrome", "trolley", 20, chamfer=0.003)
        m.point(f"horn_{'L' if sx > 0 else 'R'}", (sx * 0.10, ty, cz + 0.14), node="trolley")
    m.box((0, 0.16, cz + 0.14), (0.20, 0.06, 0.08), "mat_rubber", bevel=0.01)
    m.rail("trolley", (0, ty, cz + 0.12), (0, 1, 0), 0.0, 0.9, node="trolley")
    # Uprights either side with D-handles turned in.
    for sx, tag in SIDES:
        x = sx * 0.52
        for z in (-0.25, 0.25):
            m.beam((x, p, z), (x, 1.75, z), 0.07, 0.07, up=(0, 0, 1))
        m.beam((x, 1.75, -0.25), (x, 1.75, 0.25), 0.07, 0.07)
        g = Vector((sx * 0.38, 1.05, 0.15))
        m.beam((x, 1.13, 0.25), (sx * 0.38, 1.13, 0.15), 0.035, 0.035)
        m.beam((x, 0.97, 0.25), (sx * 0.38, 0.97, 0.15), 0.035, 0.035)
        m.tube(g - Vector((0, 0.08, 0)), g + Vector((0, 0.08, 0)), 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", g, (0, 1, 0), (-sx, 0, 0), 0.016, 0.14, "neutral")
    for z in (-0.45, 0.45):
        m.beam((-0.70, 0.042, z), (0.70, 0.042, z), 0.08, 0.06)
        for x in (0.70, -0.70):
            A.floor_foot(m, x, z, 0.07, 0.08)
    A.floor_beam_z(m, 0, cz - 0.30, -0.45, w=0.10)
    m.beam((-0.40, 0.042, cz - 0.30), (0.40, 0.042, cz - 0.30), 0.08, 0.06)
    m.params.update({"platformY": p})
    return m


# ---------------------------------------------------------------------------
# 5. Body-moving presses: the lifter rides a carriage away from a fixed footplate
# ---------------------------------------------------------------------------

HHACK = {"deg": -80, "top_hip": yz(0.60, -0.10), "lockout": 0.38}


def horizontal_hack():
    m = Machine(
        "horizontal-hack",
        "Horizontal Hack Squat (pin-loaded)",
        facing="Lifter lies on the carriage, head toward -Z, shoulders under the pads, feet on the upright plate at +Z; pressing slides him and the carriage away up a 10° rail.",
        notes="Bind is the carriage on its stop nearest the plate; `rails.carriage` runs 0 to 0.62 m. The stack beside the plate lifts one for one.",
    )
    t_top = Trunk(HHACK["top_hip"], HHACK["deg"])
    d = t_top.u
    t = Trunk(HHACK["top_hip"] - d * HHACK["lockout"], HHACK["deg"])
    # Footplate: square to the straight leg at the top, the heels about a quarter of the way up.
    ankle = t_top.p(0, -0.87, 0)
    sole = ankle - t_top.u * SOLE
    edge = sole - t_top.f * 0.25
    q = frame_quat(t_top.f, t_top.u)
    c = edge + t_top.f * 0.31
    m.box(c - t_top.u * 0.014, (0.74, 0.028, 0.64), "mat_frame", rot=q, bevel=0.008, part="footplate")
    m.box(c + t_top.u * 0.0015, (0.70, 0.004, 0.58), "mat_tread", rot=q, bevel=0.002)
    for k in range(8):
        m.box(c + t_top.u * 0.004 + t_top.f * (-0.25 + k * 0.07), (0.68, 0.003, 0.012), "mat_tread", rot=q, bevel=0.001)
    m.footplate("footplate", edge, t_top.u, t_top.f, 0.70, 0.0, 0.62)
    for sx in (1, -1):
        m.beam((sx * 0.30, 0.07, edge.z + 0.12), edge + t_top.f * 0.55 - t_top.u * 0.04 + Vector((sx * 0.30, 0, 0)), 0.06, 0.06, up=(1, 0, 0))
    # Rails along the pad, under the carriage.
    rail_f = BACK_F - 0.20
    r0, r1 = t.p(0, -0.35, rail_f), t.p(0, 1.45, rail_f)
    for sx, tag in SIDES:
        a, b = r0 + Vector((sx * 0.16, 0, 0)), r1 + Vector((sx * 0.16, 0, 0))
        m.tube(a, b, 0.024, "mat_chrome", None, 20, part=f"rail_{tag}")
        for e in (a, b):
            m.beam((e.x, 0.07, e.z), e - Vector((0, 0.02, 0)), 0.06, 0.06, up=(0, 0, 1))
        # The carriage's foot blocks reach 0.30 m below the hips; the stops end there, meeting them at bind.
        m.revolve(t.p(sx * 0.16, -0.34, rail_f), d, [(0.0, 0.0), (0.04, 0.0), (0.04, 0.04), (0.0, 0.04)], "mat_rubber", None, 20)
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.30, r1.z - 0.10, edge.z + 0.15, w=0.08)
    for z in (r1.z - 0.10, r0.z, edge.z + 0.15):
        m.beam((-0.30, 0.042, z), (0.30, 0.042, z), 0.08, 0.06)
    for sx in (1, -1):
        m.beam((sx * 0.16, 0.07, r0.z), (sx * 0.30, 0.07, r0.z), 0.06, 0.06)
        m.beam((sx * 0.16, 0.07, r1.z), (sx * 0.30, 0.07, r1.z), 0.06, 0.06)
    # Carriage.
    pivot = t.p(0, 0, rail_f)
    m.node("carriage", pivot)
    back_assembly(m, "carriage", t, back=(-0.30, 0.46), width=0.36)
    for u_ in (-0.24, 0.40):
        for sx in (1, -1):
            m.box(t.p(sx * 0.16, u_, rail_f), (0.08, 0.08, 0.12), "mat_frame", node="carriage", rot=frame_quat(t.u, t.f), bevel=0.012)
        m.beam(t.p(-0.16, u_, rail_f + 0.04), t.p(0.16, u_, rail_f + 0.04), 0.05, 0.05, node="carriage", up=t.f)
        m.beam(t.p(0, u_, rail_f + 0.04), t.p(0, u_, BACK_F - 0.12), 0.05, 0.05, node="carriage", up=t.u)
    m.rail("carriage", pivot, d, 0.0, 0.62, node="carriage")
    # Stack on the lifter's left, beside the footplate, its cable taken from the carriage's foot end.
    travel, _ = A.stack_tower(m, 0.62, edge.z - 0.10, -1, "stack", height=1.55, plates=15, part="stack_tower")
    m.beam((0.30, 0.042, edge.z - 0.10), (0.42, 0.042, edge.z - 0.10), 0.08, 0.06)
    m.sweep([t.p(0.0, -0.30, rail_f - 0.04), Vector((0.0, 0.16, edge.z - 0.30)), Vector((0.62, 0.16, edge.z - 0.30)), Vector((0.62, 0.16, edge.z - 0.10))], 0.004, "mat_cable", None, 8)
    m.params.update({
        "railDeg": 10,
        "lockoutTravel": HHACK["lockout"],
        "stackTravel": travel,
        "stackRatio": 1.0,
        "asymmetric": "The weight stack stands on the lifter's left; x = 0 is the lifter's midline.",
    })
    return m


SEATED_HACK = {"rail": 35, "seat_top": 0.62}


def seated_hack():
    m = Machine(
        "horizontal-hack-seated",
        "Seated Hack Squat (plate-loaded)",
        facing="Lifter sits on the carriage facing +Z with his feet on the fixed ramp footplate; pressing slides him and the carriage up and back along 35° rails.",
        notes="Bind is the carriage on its bottom stop, nearest the plate; `rails.carriage` runs 0 to 0.50 m up the rails. Plates load on the carriage's horns.",
    )
    ra = rad(SEATED_HACK["rail"])
    d = yz(math.sin(ra), -math.cos(ra))
    seat_top = SEATED_HACK["seat_top"]
    seat_c = yz(seat_top, -0.05)
    pivot = seat_c + yz(-0.20, 0)
    m.node("carriage", pivot)
    # A short seat, ending just ahead of the hips: the thighs slope down to the plate at lockout and clear its front edge.
    m.pad(seat_c + yz(-0.035, -0.07), (0.40, 0.07, 0.26), node="carriage", part="seat_pad")
    m.box(seat_c + yz(-0.076, -0.07), (0.34, 0.012, 0.22), "mat_frame", node="carriage", bevel=0.002)
    m.surface("seat", seat_c + yz(0, -0.16), (0, 1, 0), (0, 0, 1), node="carriage")
    # Back pad 20° off upright, its foot at the seat's back edge.
    ba = rad(20)
    bu = yz(math.cos(ba), -math.sin(ba))
    bn = yz(math.sin(ba), math.cos(ba))
    b0 = seat_c + yz(0.03, -0.19)
    q = frame_quat(bu, bn)
    m.pad(b0 + bu * 0.30 - bn * 0.035, (0.38, 0.07, 0.60), node="carriage", rot=q, part="back_pad")
    m.box(b0 + bu * 0.30 - bn * 0.076, (0.32, 0.012, 0.56), "mat_frame", node="carriage", rot=q, bevel=0.002)
    m.surface("back", b0, bn, bu, node="carriage")
    m.beam(b0 + bu * 0.10 - bn * 0.10, b0 + bu * 0.55 - bn * 0.10, 0.10, 0.06, node="carriage", up=bn)
    # Carriage body under the seat on its bearings, and horns either side.
    body = pivot
    m.box(body, (0.30, 0.20, 0.36), "mat_frame", node="carriage", bevel=0.02, part="carriage_body")
    m.beam(seat_c + yz(-0.08, 0), body + yz(0.10, 0), 0.08, 0.08, node="carriage", up=(0, 0, 1))
    rail_off = yz(-0.16, -0.02)
    for sx, tag in SIDES:
        b = body + rail_off + Vector((sx * 0.17, 0, 0))
        m.box(b, (0.08, 0.08, 0.16), "mat_frame", node="carriage", rot=frame_quat(d, (0, 1, 0)), bevel=0.012)
        m.beam(body + Vector((sx * 0.13, -0.06, 0)), b + Vector((-sx * 0.03, 0.02, 0)), 0.05, 0.05, node="carriage")
        # Side handles beside the hips, set back toward the reclined shoulders so the hands reach them with the elbows
        # softly bent: level with the hips they sit 0.66 m from the shoulder, past a straight arm. The forearm reaches
        # down and forward to them about 36° off vertical, so the grip rises 45° toward the plate to lie across the palm.
        g = seat_c + Vector((sx * 0.32, -0.03, -0.09))
        ga = Vector((0, 0.7071, 0.7071))
        m.beam(body + Vector((sx * 0.15, 0.05, 0.0)), g - ga * 0.09, 0.035, 0.035, node="carriage", up=(0, 1, 0))
        m.tube(g - ga * 0.09, g + ga * 0.09, 0.016, "mat_grip", "carriage", 18, chamfer=0.003)
        m.handle(f"handle_{tag}", g, tuple(ga), (-sx, 0, 0), 0.016, 0.18, "neutral", node="carriage")
    horn_pair(m, "carriage", body + yz(0.0, -0.10), out_from=0.16, length=0.26)
    m.rail("carriage", pivot, d, 0.0, 0.50, node="carriage")
    # Rails: from the bottom stop ahead of the seat up and back past the carriage's top travel.
    rc = body + rail_off
    r0, r1 = rc - d * 0.20, rc + d * 0.80
    for sx, tag in SIDES:
        a, b = r0 + Vector((sx * 0.17, 0, 0)), r1 + Vector((sx * 0.17, 0, 0))
        m.tube(a, b, 0.024, "mat_chrome", None, 20, part=f"rail_{tag}")
        m.beam((a.x, 0.07, a.z), a - yz(0.03, 0), 0.06, 0.06, up=(0, 0, 1))
        m.beam((b.x, 0.07, b.z), b - yz(0.03, 0), 0.06, 0.06, up=(0, 0, 1))
        m.revolve(rc - d * 0.14 + Vector((sx * 0.17, 0, 0)), d, [(0.0, 0.0), (0.04, 0.0), (0.04, 0.04), (0.0, 0.04)], "mat_rubber", None, 20)
    # Footplate high in front of the knees, leaning back 65°: with the carriage on its stop the canonical lifter's knees
    # bend about 100°, and about 0.30 m up the rails straightens them along a leg line some 22° below level, which keeps
    # the thighs off the seat's front edge.
    fdeg = 65
    ankle = yz(0.52, 0.42)
    edge = heel_edge_for(ankle, fdeg, 0.10)
    up, n = footplate(m, "footplate", edge, fdeg, 0.70, 0.50)
    for sx in (1, -1):
        m.beam((sx * 0.30, 0.07, edge.z), edge - n * 0.06 + Vector((sx * 0.30, 0, 0)), 0.06, 0.06, up=(0, 0, 1))
        top = edge + up * 0.46 - n * 0.06 + Vector((sx * 0.30, 0, 0))
        m.beam((sx * 0.30, 0.07, top.z), top, 0.06, 0.06, up=(0, 0, 1))
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.34, r1.z - 0.10, edge.z + 0.45, w=0.08)
    for z in (r1.z - 0.10, edge.z + 0.45):
        m.beam((-0.34, 0.042, z), (0.34, 0.042, z), 0.08, 0.06)
    m.params.update({"railDeg": SEATED_HACK["rail"], "seatTopY": seat_top, "footplateDeg": fdeg, "carriageKg": 40})
    return m


# ---------------------------------------------------------------------------
# 6. Vertical leg press
# ---------------------------------------------------------------------------


def vertical_leg_press():
    m = Machine(
        "vertical-leg-press",
        "Vertical Leg Press (plate-loaded)",
        facing="Lifter lies on his back on the pad, head toward -Z, hips under the footplate, which rides vertical rails overhead.",
        notes="Bind is the sled on its bottom stop; `rails.sled` runs 0 to 0.62 m straight up. Plates load on the sled's horns.",
    )
    # Pad: the hips at its foot end, the back rising 10° toward the head, the hip axis just over z = 0.
    pad_y = 0.32
    m.pad((0, pad_y - 0.035, -0.40), (0.40, 0.07, 0.95), part="back_pad")
    m.box((0, pad_y - 0.076, -0.40), (0.34, 0.012, 0.90), "mat_frame", bevel=0.002)
    m.surface("back", (0, pad_y, 0.05), (0, 1, 0), (0, 0, -1))
    m.pad((0, pad_y - 0.035 + 0.02, -0.95), (0.24, 0.07, 0.18), part="head_pad")
    m.surface("head", (0, pad_y + 0.02, -0.88), (0, 1, 0), (0, 0, -1))
    for z in (-0.70, -0.05):
        m.beam((0, 0.07, z), (0, pad_y - 0.08, z), 0.08, 0.08, up=(0, 0, 1))
    # Handles beside the hips, their tops leaning 30° toward the head along the fist's oblique grip line.
    ha = Vector((0, math.cos(rad(30)), -math.sin(rad(30))))
    for sx, tag in SIDES:
        g = Vector((sx * 0.29, pad_y + 0.08, 0.0))
        lo = g - ha * 0.07
        m.beam((sx * 0.18, pad_y - 0.06, lo.z), (sx * 0.29, pad_y - 0.06, lo.z), 0.04, 0.04)
        m.beam((sx * 0.29, pad_y - 0.06, lo.z), lo - ha * 0.01, 0.035, 0.035, up=(0, 0, 1))
        m.tube(lo, g + ha * 0.06, 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", g, ha, (-sx, 0, 0), 0.016, 0.12, "neutral")
    # Rails and frame: two posts either side of the hips, behind and in front.
    plate_y = 0.92
    plate_z = -0.05
    for sx, tag in SIDES:
        x = sx * 0.40
        m.tube((x, 0.10, plate_z), (x, 1.80, plate_z), 0.025, "mat_chrome", None, 20, part=f"rail_{tag}")
        m.beam((x, 0.07, plate_z + 0.08), (x, 1.84, plate_z + 0.08), 0.07, 0.07, up=(0, 0, 1), part=f"post_{tag}")
        m.beam((x, 1.80, plate_z), (x, 1.80, plate_z + 0.08), 0.05, 0.05)
        m.beam((x, 0.10, plate_z), (x, 0.10, plate_z + 0.08), 0.05, 0.05)
        m.revolve((x, plate_y - 0.16, plate_z), (0, 1, 0), [(0.0, 0.0), (0.045, 0.0), (0.045, 0.04), (0.0, 0.04)], "mat_rubber", None, 20)
    m.beam((-0.40, 1.84, plate_z + 0.08), (0.40, 1.84, plate_z + 0.08), 0.07, 0.07)
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.40, -1.10, 0.40, w=0.08)
    for z in (-1.10, -0.40, 0.40):
        m.beam((-0.40, 0.042, z), (0.40, 0.042, z), 0.08, 0.06)
    # Sled: a footplate facing down over the hips, its bearings on the rails, horns out the sides.
    m.node("sled", (0, plate_y, plate_z))
    q = frame_quat((0, 0, 1), (0, -1, 0))
    m.box((0, plate_y + 0.014, plate_z), (0.66, 0.028, 0.50), "mat_frame", node="sled", rot=q, bevel=0.008, part="footplate")
    m.box((0, plate_y - 0.0015, plate_z), (0.62, 0.004, 0.46), "mat_tread", node="sled", bevel=0.002)
    m.box((0, plate_y + 0.08, plate_z), (0.70, 0.10, 0.20), "mat_frame", node="sled", bevel=0.012)
    for sx, tag in SIDES:
        m.box((sx * 0.40, plate_y + 0.06, plate_z), (0.09, 0.16, 0.09), "mat_frame", node="sled", bevel=0.01)
        _horn(m, "sled", Vector((sx * 0.45, plate_y + 0.08, plate_z)), (sx, 0, 0), tag, 0.27)
    # Supine with the legs raised, the toes point toward the head: the plate's along-direction runs to -Z from the edge
    # over the hips.
    m.footplate("sled", (0, plate_y, plate_z + 0.23), (0, -1, 0), (0, 0, -1), 0.62, 0.0, 0.46, node="sled")
    m.rail("sled", (0, plate_y, plate_z), (0, 1, 0), 0.0, 0.62, node="sled")
    m.params.update({"sledKg": 30})
    return m


# ---------------------------------------------------------------------------
# 7. Leverage leg press: the footplate on a lever arm
# ---------------------------------------------------------------------------


def leverage_leg_press():
    m = Machine(
        "leverage-leg-press",
        "Leverage Leg Press (plate-loaded)",
        facing="Lifter reclines on the seat facing +Z with his feet on the footplate, which hangs from an overhead axle on two arms.",
        notes="`arm` turns about world X at the overhead axle; negative X rotation swings the plate up and away. Bind rests the arms on their stops with the plate nearest the seat (0°); the press runs to about -27°.",
    )
    seat_top = 0.42
    m.pad((0, seat_top - 0.035, -0.02), (0.42, 0.07, 0.38), part="seat_pad")
    m.box((0, seat_top - 0.076, -0.02), (0.36, 0.012, 0.34), "mat_frame", bevel=0.002)
    m.surface("seat", (0, seat_top, -0.02), (0, 1, 0), (0, 0, 1))
    ba = rad(35)
    bu = yz(math.sin(ba), -math.cos(ba))
    bn = yz(math.cos(ba), math.sin(ba))
    b0 = yz(seat_top + 0.02, -0.22)
    q = frame_quat(bu, bn)
    m.pad(b0 + bu * 0.42 - bn * 0.035, (0.42, 0.07, 0.84), rot=q, part="back_pad")
    m.box(b0 + bu * 0.40 - bn * 0.076, (0.36, 0.012, 0.78), "mat_frame", rot=q, bevel=0.002)
    m.surface("back", b0, bn, bu)
    m.beam((0, 0.07, -0.02), (0, seat_top - 0.08, -0.02), 0.08, 0.08, up=(0, 0, 1), part="seat_post")
    m.beam((0, 0.07, -0.80), b0 + bu * 0.60 - bn * 0.10, 0.07, 0.07, up=(1, 0, 0))
    for sx, tag in SIDES:
        c = Vector((sx * 0.30, 0.40, 0.02))
        axis = Vector((0, math.sin(rad(55)), math.cos(rad(55))))
        m.beam((sx * 0.16, seat_top - 0.10, c.z - 0.09), c - axis * 0.12, 0.04, 0.04)
        m.tube(c - axis * 0.11, c + axis * 0.11, 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", c, axis, (-sx, 0, 0), 0.016, 0.22, "neutral")
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.30, -0.90, 1.45, w=0.08)
    for z in (-0.90, 0.0, 1.45):
        m.beam((-0.30, 0.042, z), (0.30, 0.042, z), 0.08, 0.06)
    # The footplate hangs from an overhead axle on a long arm per side. The long radius keeps the plate's turn over the
    # stroke to about 25°, which the knee's own straightening cancels at the ankle, and the swing rises along the legs.
    t = rad(20)
    up = yz(math.cos(t), math.sin(t))
    nrm = yz(math.sin(t), -math.cos(t))
    e0 = yz(0.40, 0.44)
    length = 0.56
    pc = e0 + up * (length / 2)
    pivot = yz(1.60, pc.z - 0.17)
    m.node("arm", pivot)
    for sx, tag in SIDES:
        m.beam((sx * 0.56, 0.07, pivot.z), (sx * 0.56, pivot.y + 0.10, pivot.z), 0.08, 0.08, up=(0, 0, 1), part=f"post_{tag}")
        m.beam((sx * 0.56, 0.07, pivot.z + 0.70), (sx * 0.56, pivot.y - 0.10, pivot.z + 0.05), 0.06, 0.06, up=(1, 0, 0))
        A.floor_beam_z(m, sx * 0.56, pivot.z - 0.20, pivot.z + 0.80, w=0.08)
        _hub(m, "arm", pivot + Vector((sx * 0.46, 0, 0)), (1, 0, 0), r=0.07)
    m.beam((-0.56, pivot.y + 0.10, pivot.z), (0.56, pivot.y + 0.10, pivot.z), 0.08, 0.08)
    m.tube(pivot - Vector((0.52, 0, 0)), pivot + Vector((0.52, 0, 0)), 0.025, "mat_chrome", None, 16)
    q = frame_quat(up, nrm)
    m.box(pc - nrm * 0.014, (0.66, 0.028, length + 0.02), "mat_frame", node="arm", rot=q, bevel=0.008, part="footplate")
    m.box(pc + nrm * 0.0015, (0.62, 0.004, length - 0.04), "mat_tread", node="arm", rot=q, bevel=0.002)
    m.footplate("footplate", e0, nrm, up, 0.62, 0.0, length, node="arm")
    back = pc - nrm * 0.08
    m.box(back, (0.80, 0.06, 0.20), "mat_frame", node="arm", rot=q, bevel=0.012)
    for sx, tag in SIDES:
        m.beam(pivot + Vector((sx * 0.40, 0, 0)), back + Vector((sx * 0.40, 0, 0)), 0.07, 0.06, node="arm", up=(1, 0, 0), part=f"arm_{tag}")
    horn_pair(m, "arm", back - nrm * 0.10 + up * 0.10, out_from=0.40, length=0.27)
    # Rubber stops on the posts behind the arms: the arms rest on them with the plate nearest the seat.
    for sx in (1, -1):
        m.box((sx * 0.48, pivot.y - 0.35, pivot.z - 0.06), (0.08, 0.06, 0.06), "mat_rubber", bevel=0.01)
    m.pivot("arm", pivot, (1, 0, 0), -35, 0, node="arm")
    m.params.update({"seatTopY": seat_top})
    return m


# ---------------------------------------------------------------------------
# 8. Lunge machine
# ---------------------------------------------------------------------------


def lunge_machine():
    m = Machine(
        "lunge-machine",
        "Lunge Machine (plate-loaded)",
        facing="Lifter stands facing +Z, away from the base, front foot on the fixed platform, rear forefoot on the slider behind; the levers either side carry low neutral handles.",
        notes="`lever_L/R` turn about world X at the rear axle; negative X rotation lifts the handles. Bind rests both on their stops (0°). `slider` glides along Z on its rail.",
    )
    py = 0.14
    # Front platform and the rear slider's rails.
    m.box((0, py / 2, 0.25), (0.56, py, 0.50), "mat_frame", bevel=0.01, part="platform")
    m.box((0, py + 0.0015, 0.25), (0.50, 0.004, 0.44), "mat_tread", bevel=0.002)
    m.footplate("front", (0, py, 0.03), (0, 1, 0), (0, 0, 1), 0.50, 0.0, 0.44)
    for sx in (1, -1):
        m.tube((sx * 0.12, py - 0.05, -1.05), (sx * 0.12, py - 0.05, -0.05), 0.02, "mat_chrome", None, 16)
    m.node("slider", (0, py, -0.55))
    m.box((0, py / 2 + 0.01, -0.55), (0.40, py - 0.02, 0.34), "mat_frame", node="slider", bevel=0.01, part="slider")
    m.box((0, py + 0.0015, -0.55), (0.36, 0.004, 0.30), "mat_tread", node="slider", bevel=0.002)
    m.footplate("slider", (0, py, -0.70), (0, 1, 0), (0, 0, 1), 0.36, 0.0, 0.30, node="slider")
    m.rail("slider", (0, py, -0.55), (0, 0, 1), -0.35, 0.30, node="slider")
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.48, -1.15, 0.55, w=0.08)
    for z in (-1.15, -0.05, 0.55):
        m.beam((-0.48, 0.042, z), (0.48, 0.042, z), 0.08, 0.06)
    # Levers on the rear axle, out past the platform, the handles beside the front knee.
    pivot_y, pivot_z = 0.62, -0.95
    for sx in (1, -1):
        m.beam((sx * 0.48, 0.07, pivot_z), (sx * 0.48, pivot_y + 0.06, pivot_z), 0.08, 0.08, up=(0, 0, 1))
    m.beam((-0.48, pivot_y + 0.06, pivot_z), (0.48, pivot_y + 0.06, pivot_z), 0.07, 0.07)
    for sx, tag in SIDES:
        n = f"lever_{tag}"
        pv = Vector((sx * 0.40, pivot_y, pivot_z))
        m.node(n, pv)
        _hub(m, n, pv, (1, 0, 0), r=0.06)
        end = Vector((sx * 0.40, 0.40, 0.10))
        m.beam(pv, end, 0.06, 0.07, node=n, up=(1, 0, 0), part=n)
        # Suitcase-style grip running fore and aft, held with the arm hanging at the side.
        g = Vector((sx * 0.31, 0.40, 0.01))
        for dz in (-0.085, 0.085):
            m.beam(Vector((sx * 0.40, 0.40, g.z + dz)), g + Vector((sx * 0.0, 0, dz)), 0.03, 0.03, node=n)
        m.beam(Vector((sx * 0.40, 0.40, g.z - 0.10)), end, 0.04, 0.04, node=n)
        m.tube(g - Vector((0, 0, 0.07)), g + Vector((0, 0, 0.07)), 0.016, "mat_grip", n, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", g, (0, 0, 1), (-sx, 0, 0), 0.016, 0.14, "neutral", node=n)
        _horn(m, n, pv.lerp(end, 0.55) + Vector((sx * 0.035, 0, 0)), (sx, 0, 0), tag, 0.25)
        m.pivot(n, pv, (1, 0, 0), -35, 0, node=n)
        m.box(Vector((sx * 0.40, 0.355, 0.02)), (0.06, 0.04, 0.06), "mat_rubber", bevel=0.008)
        m.beam(Vector((sx * 0.40, 0.07, 0.02)), Vector((sx * 0.40, 0.335, 0.02)), 0.05, 0.05, up=(0, 0, 1))
    m.params.update({"platformY": py})
    return m


MACHINES = [
    hack_squat,
    pendulum_squat,
    v_squat,
    pin_loaded_squat,
    leverage_squat,
    belt_squat_lever,
    belt_squat_pulley,
    horizontal_hack,
    seated_hack,
    vertical_leg_press,
    leverage_leg_press,
    lunge_machine,
]
