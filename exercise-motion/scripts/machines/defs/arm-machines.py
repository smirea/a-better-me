"""Arm machines: curl, triceps, lateral raise, multi flight, pullover and rotator cuff machines (dossier g20).

Every model is fitted to the 1.78 m lifter: each lever's axle runs through the joint it turns (elbow or shoulder) at
the posture the dossier gives, measured on `createBody()`. Every lever is one node at its axle, bound with the
working joint at one end of its range (named in each machine's notes), and turned by the TypeScript factory about
the pivot's axis, positive in the direction the lifter moves it. Pin-loaded models lift a `stack` node at
`stackLiftPerRad` metres per radian; plate-loaded ones carry `horn_*` / `hornTip_*` points on their levers, placed so
the plates resist the lift through its whole range. The pin and plate version of one machine come from one builder.
"""

import math

from mathutils import Quaternion, Vector

import assemblies as A
from lever_machines import SIDES, _back_pad, _horn, _hub, _seat
from lib import Machine, frame_quat, quat_from_to

# Stack rise per radian of lever travel: a flat moment of (stack kg x g x LIFT) about the axle.
LIFT = 0.12


def V(x, y, z):
    return Vector((x, y, z))


def mx(p, sx):
    """Mirror a point authored for the lifter's left (+X) onto side `sx`."""
    return Vector((p[0] * sx, p[1], p[2]))


def turn(vec, axis, deg):
    return Quaternion(Vector(axis).normalized(), math.radians(deg)) @ Vector(vec)


def grip(m, name, node, center, axis, palm, length, kind, r=0.017, cap=True):
    """A rubber grip sleeve on a chrome core, with its handle anchor."""
    a = Vector(axis).normalized()
    c = Vector(center)
    g0, g1 = c - a * (length / 2), c + a * (length / 2)
    m.tube(g0, g1, r, "mat_grip", node, 18, chamfer=0.003)
    if cap:
        m.disc(g1 + a * 0.006, a, r + 0.007, 0.012, "mat_rubber", node, 18)
    m.handle(name, c, a, palm, r, length, kind, node=node)


def stack_cable(m, points):
    m.sweep(points, 0.004, "mat_cable", None, 8)


def floor_frame_x(m, x, z):
    A.floor_beam_x(m, -x, x, z)


def side_post(m, x, z, y1, w=0.07, part=None):
    m.beam((x, 0.07, z), (x, y1, z), w, w, up=(0, 0, 1), part=part)


# ---------------------------------------------------------------------------
# 1. Pad-supported curl / triceps lever machines (pin-loaded variants of the plate preacher)
# ---------------------------------------------------------------------------


def _pad_lever(mid, name, pad_deg, top, seat_top, seat_z, grips, extension, notes):
    """The plate preacher's layout with a stack tower ahead of the pad: one lever, the axle through the elbows 0.19 m
    down the pad from its top edge, handles 0.36 m out along the forearm.

    `grips`: "curl-bar" (one bar, grips angled 20° palms up-and-in), "straight" (palms up) or "neutral" (palms in).
    """
    m = Machine(
        mid,
        name,
        facing=f"Lifter sits facing +Z with the backs of the upper arms on the {pad_deg}° pad; the lever turns about the elbows.",
        notes=notes,
    )
    _seat(m, seat_top, seat_z - 0.15, seat_z + 0.15, width=0.34, post_z=seat_z)
    a = math.radians(pad_deg)
    up = V(0, math.sin(a), -math.cos(a))
    nrm = V(0, math.cos(a), math.sin(a))
    top = Vector(top)
    pad_len, pad_w = 0.40, 0.52
    m.pad(top - up * (pad_len / 2) - nrm * 0.025, (pad_w, 0.05, pad_len), rot=frame_quat(up, nrm), radius=0.022, part="arm_pad")
    m.box(top - up * (pad_len / 2) - nrm * 0.056, (pad_w - 0.1, 0.012, pad_len - 0.05), "mat_frame", rot=frame_quat(up, nrm), bevel=0.002)
    m.surface("arm_pad", top, nrm, -up)
    under = top - up * 0.22 - nrm * 0.09
    base_z = under.z + 0.30
    m.beam((0, 0.07, base_z), under, 0.07, 0.07, up=(0, 0, 1), part="pad_post")
    z0, z1 = seat_z - 0.30, base_z + 0.62
    A.floor_beam_z(m, 0, z0, z1, w=0.09)
    m.beam((-0.40, 0.042, base_z + 0.10), (0.40, 0.042, base_z + 0.10), 0.07, 0.06)
    m.beam((-0.26, 0.042, z0), (0.26, 0.042, z0), 0.07, 0.06)
    for x in (0.40, -0.40):
        A.floor_foot(m, x, base_z + 0.10, 0.07, 0.08)
    for x in (0.26, -0.26):
        A.floor_foot(m, x, z0, 0.07, 0.08)
    pivot = top - up * 0.19 + nrm * 0.045
    hub_x = pad_w / 2 + 0.09
    for sx in (1, -1):
        m.beam((sx * (hub_x + 0.06), 0.07, base_z + 0.10), (sx * (hub_x + 0.06), pivot.y, pivot.z), 0.06, 0.06, up=(1, 0, 0), part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((sx * (hub_x + 0.06), 0.042, base_z + 0.10), (sx * (hub_x + 0.06), 0.042, pivot.z), 0.06, 0.05)
    m.node("lever", pivot)
    forearm = -up
    reach = 0.36
    bar = pivot + forearm * reach + nrm * (0.035 if grips != "neutral" else 0.085)
    for sx, tag in SIDES:
        hub = V(sx * hub_x, pivot.y, pivot.z)
        _hub(m, "lever", hub, (1, 0, 0), r=0.055)
        m.beam(hub, V(sx * (hub_x - 0.01), bar.y, bar.z), 0.05, 0.04, node="lever", up=(1, 0, 0))
    if grips != "neutral":
        m.tube(V(-(hub_x - 0.01), bar.y, bar.z), V(hub_x - 0.01, bar.y, bar.z), 0.0145, "mat_chrome", "lever", 18)
    for sx, tag in SIDES:
        if grips == "neutral":
            # No bar between the hands: bent, it would pass through the head. Each grip hangs from a stub off its own
            # side arm, square to the forearm: palms face in, thumbs toward the stub.
            c = pivot + forearm * reach + V(sx * 0.15, 0, 0) + nrm * 0.005
            m.tube(V(sx * (hub_x - 0.01), bar.y, bar.z), V(sx * 0.15, bar.y, bar.z), 0.0145, "mat_chrome", "lever", 18)
            m.tube(V(sx * 0.15, bar.y, bar.z), c + nrm * 0.06, 0.012, "mat_chrome", "lever", 14)
            grip(m, f"handle_{tag}", "lever", c, nrm, V(-sx, 0, 0), 0.11, "neutral")
        else:
            tilt = 20 if grips == "curl-bar" else 0
            axis = turn(V(1, 0, 0), nrm, sx * tilt)
            c = V(sx * 0.18, bar.y, bar.z)
            m.tube(c - axis * 0.10, c + axis * 0.10, 0.017, "mat_grip", "lever", 18, chamfer=0.003)
            m.handle(f"handle_{tag}", c, axis, nrm, 0.017, 0.20, "hang", node="lever")
    # Cam at the left hub, cabled forward to the stack ahead of the pad.
    tower_z = max(pivot.z + 0.78, base_z + 0.45)
    travel, top_y = A.stack_tower(m, 0, tower_z, -1, "stack", height=1.55, plates=12, part="stack_tower")
    m.disc(V(hub_x + 0.04, pivot.y, pivot.z), (1, 0, 0), 0.075, 0.02, "mat_frame", "lever", 28, chamfer=0.003)
    stack_cable(m, [V(hub_x + 0.04, pivot.y - 0.07, pivot.z), V(hub_x + 0.04, 0.12, pivot.z + 0.1), V(0.12, 0.10, tower_z - 0.2), V(0.0, 1.62, tower_z)])
    m.pivot("lever", pivot, (-1, 0, 0), 0, 150, node="lever")
    m.params.update(
        {
            "seatTopY": seat_top,
            "reach": reach,
            "padAngleDeg": pad_deg,
            "stackTravel": travel,
            "stackLiftPerRad": LIFT,
            "mode": "extension" if extension else "curl",
        }
    )
    return m


def arm_preacher_curl_stack():
    return _pad_lever(
        "arm-preacher-curl-stack",
        "Pin-Loaded Preacher Curl",
        45,
        (0, 0.90, 0.02),
        0.52,
        -0.19,
        "curl-bar",
        False,
        "`lever` turns about -X through the elbows; positive `curlDeg` curls the bar up. 0 is straight elbows. The stack rises with the curl.",
    )


def arm_horizontal_curl():
    return _pad_lever(
        "arm-horizontal-curl",
        "Pin-Loaded Horizontal Biceps Curl",
        18,
        (0, 0.99, 0.13),
        0.47,
        -0.02,
        "straight",
        False,
        "`lever` turns about -X through the elbows; positive `curlDeg` curls the bar up. 0 is straight elbows. The 18° pad holds the upper arms near level with the trunk upright.",
    )


def arm_triceps_extension():
    return _pad_lever(
        "arm-triceps-extension",
        "Pin-Loaded Triceps Extension",
        35,
        (0, 0.95, 0.27),
        0.50,
        0.0,
        "neutral",
        True,
        "`lever` turns about -X through the elbows; `curlDeg` is the elbow bend the handles hold (0 straight, about 135 at the start). The stack rises as the elbows straighten.",
    )


# ---------------------------------------------------------------------------
# 2. Iso-lateral high biceps curl
# ---------------------------------------------------------------------------

HC_SEAT = 0.50
# The left elbow with the arm forward and out at 45°, 4° below level, seated at HC_SEAT (createBody, measured).
HC_ELBOW = V(0.425, 1.087, 0.223)
HC_DIR = V(0.704, -0.069, 0.704).normalized()
HC_AXIS = V(-0.707, 0.0, 0.707).normalized()
HC_REACH = 0.355


def _high_curl(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z, chest on the small pad, upper arms forward and out at 45° on the two arm pads.",
        notes=(
            "`arm_L/R` turn about their own horizontal axles, each square to its upper arm through the elbow; positive "
            "`curlDeg` curls the forearm up (0 straight). Each arm moves on its own"
            + (" and lifts its own stack (`stack_L/R`)." if not plate else " and carries one plate horn.")
        ),
    )
    _seat(m, HC_SEAT, -0.12, 0.18, width=0.36, post_z=0.02, travel=(-0.05, 0.10))
    # The front cross beam sits past the toes of feet planted under the knees.
    A.floor_beam_z(m, 0, -0.30, 0.62, w=0.09)
    # Chest pad on a post that rises between the knees.
    m.pad((0, 0.95, 0.165), (0.26, 0.28, 0.07), part="chest_pad")
    m.surface("chest_pad", (0, 0.95, 0.13), (0, 0, -1), (0, 1, 0))
    m.beam((0, 0.07, 0.32), (0, 0.84, 0.32), 0.05, 0.05, up=(0, 0, 1), part="chest_post")
    m.beam((0, 0.84, 0.32), (0, 0.92, 0.20), 0.05, 0.05, up=(1, 0, 0))
    m.beam((-0.62, 0.042, 0.62), (0.62, 0.042, 0.62), 0.07, 0.06)
    m.beam((-0.62, 0.042, -0.30), (0.62, 0.042, -0.30), 0.07, 0.06)
    for sx, tag in SIDES:
        e = mx(HC_ELBOW, sx)
        d = mx(HC_DIR, sx)
        # The axle's positive sense curls this arm: the mirror flips an axial vector, so the right one is negated.
        axis = HC_AXIS if sx > 0 else -mx(HC_AXIS, sx)
        lateral = -HC_AXIS if sx > 0 else axis
        palm_up = axis.cross(d).normalized()
        n = f"arm_{tag}"
        m.node(n, e)
        hub = e + lateral * 0.10
        _hub(m, n, hub, axis, r=0.05)
        end = hub + d * HC_REACH
        m.beam(hub, end, 0.045, 0.035, node=n, up=palm_up)
        c = e + d * HC_REACH + palm_up * 0.03
        m.tube(end + palm_up * 0.03, c + lateral * 0.065, 0.013, "mat_chrome", n, 14)
        grip(m, f"handle_{tag}", n, c, -lateral, palm_up, 0.13, "bar")
        m.pivot(n, e, axis, 0, 140, node=n)
        # Arm pad under the back of the distal upper arm, its far end 4 cm short of the elbow.
        pad_c = e - d * 0.14 - palm_up * 0.075
        m.pad(pad_c, (0.12, 0.06, 0.20), rot=frame_quat(d, palm_up), radius=0.02, part=f"arm_pad_{tag}")
        m.surface(f"arm_pad_{tag}", e - d * 0.14 - palm_up * 0.045, palm_up, -d)
        pad_post = V(pad_c.x, 0, pad_c.z)
        m.beam(pad_post + V(0, 0.07, 0), pad_c - palm_up * 0.03, 0.05, 0.05, up=(0, 0, 1), part=f"pad_post_{tag}")
        # The axle rides on a post below the hub, where neither the lever nor its horn ever swings.
        post = hub + lateral * 0.06
        m.beam(V(post.x, 0.07, post.z), post - V(0, 0.05, 0), 0.06, 0.06, up=(0, 0, 1), part=f"axle_post_{tag}")
        m.tube(hub, post, 0.018, "mat_chrome", None, 14)
        m.beam(V(pad_post.x, 0.042, pad_post.z), V(post.x, 0.042, post.z), 0.06, 0.05)
        A.floor_foot(m, post.x, post.z, 0.07, 0.08)
        if plate:
            horn_dir = turn(d, axis, -30)
            base = hub + horn_dir * 0.30 + lateral * 0.03
            m.beam(hub, hub + horn_dir * 0.31, 0.04, 0.035, node=n, up=palm_up)
            _horn(m, n, base, lateral, tag, length=0.19)
        else:
            tower = V(sx * 0.82, 0, -0.36)
            travel, _ = A.stack_tower(m, tower.x, tower.z, 1, f"stack_{tag}", height=1.55, plates=12, part=f"stack_tower_{tag}")
            m.params["stackTravel"] = travel
            stack_cable(m, [post + V(0, 0.06, 0), V(sx * 0.72, 1.2, -0.10), V(tower.x, 1.6, tower.z)])
    m.params.update({"seatTopY": HC_SEAT, "reach": HC_REACH, **({} if plate else {"stackLiftPerRad": LIFT})})
    return m


def arm_high_curl():
    return _high_curl("arm-high-curl", "Pin-Loaded Iso-Lateral High Biceps Curl", plate=False)


def arm_high_curl_plate():
    return _high_curl("arm-high-curl-plate", "Plate-Loaded Iso-Lateral High Biceps Curl", plate=True)


# ---------------------------------------------------------------------------
# 3 + 5. Seated curl with the arms at the sides, and the triceps pushdown: axles through the elbows by the hips
# ---------------------------------------------------------------------------

SIDE_SEAT = 0.45
SIDE_AXLE = V(0, 0.70, 0.045)
SIDE_HUB_X = 0.335
SIDE_ELBOW_X = 0.235
# Upper arm by the side, a little forward and out, as both families hold it (measured at the elbow on createBody).
SIDE_UPPER = V(0.12, -0.95, 0.22).normalized()


def _side_lever(mid, name, kind, plate):
    curl = kind == "curl"
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z against the upright backrest, upper arms by the sides, elbows on the axles beside the hips.",
        notes=(
            "`arm_L/R` turn about -X through the elbows; positive `bendDeg` bends the elbows (0 straight). "
            + ("Underhand bar grips: the curl lifts the plates." if curl else "Neutral grips: straightening the elbows lifts the load.")
            + (" Each arm moves on its own." if plate else " Both arms work one cam and stack; drive them together.")
        ),
    )
    back_deg = 82 if curl else 86
    _seat(m, SIDE_SEAT, -0.12, 0.20, width=0.30, post_z=0.04, travel=(-0.06, 0.10))
    # The front cross beam sits past the toes of feet planted under the knees.
    A.floor_beam_z(m, 0, -0.62, 0.66, w=0.09)
    m.beam((-0.55, 0.042, 0.66), (0.55, 0.042, 0.66), 0.07, 0.06)
    m.beam((-0.55, 0.042, -0.40), (0.55, 0.042, -0.40), 0.07, 0.06)
    bu, bn = _back_pad(m, (0, 0.50, -0.125), back_deg, 0.62, width=0.32)
    m.beam((0, 0.07, -0.34), (0, 1.08, -0.34), 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam((0, 0.95, -0.34), V(0, 0.95, -0.34) + V(0, 0, 0.11) - bu * 0.0, 0.05, 0.05)
    m.beam((0, 0.62, -0.34), (0, 0.62, -0.21), 0.05, 0.05)
    # Straight arm: the forearm continues the upper arm's line; the hand sits 0.355 m from the elbow.
    r0 = V(0, SIDE_UPPER.y, SIDE_UPPER.z).normalized()
    t0 = V(0, -r0.z, r0.y) * -1  # forward-and-up: the way the elbow bends
    if t0.z < 0:
        t0 = -t0
    reach = 0.355
    axis = V(-1, 0, 0)
    for sx, tag in SIDES:
        n = f"arm_{tag}"
        e = V(sx * SIDE_ELBOW_X, SIDE_AXLE.y, SIDE_AXLE.z)
        pivot = V(sx * SIDE_HUB_X, SIDE_AXLE.y, SIDE_AXLE.z)
        m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0), r=0.05)
        end = pivot + r0 * (reach + 0.03)
        m.beam(pivot, end, 0.045, 0.035, node=n, up=(1, 0, 0))
        if curl:
            c = V(sx * 0.245, 0, 0) + V(0, SIDE_AXLE.y, SIDE_AXLE.z) + r0 * reach + t0 * 0.02
            m.tube(V(sx * SIDE_HUB_X, c.y, c.z), V(sx * 0.31, c.y, c.z), 0.013, "mat_chrome", n, 14)
            grip(m, f"handle_{tag}", n, c, V(-sx, 0, 0), t0, 0.13, "bar")
        else:
            c = V(sx * 0.20, 0, 0) + V(0, SIDE_AXLE.y, SIDE_AXLE.z) + r0 * reach
            low = c - t0 * 0.075
            m.tube(V(sx * SIDE_HUB_X, low.y, low.z) + r0 * 0.0, low, 0.013, "mat_chrome", n, 14)
            m.beam(end, V(sx * SIDE_HUB_X, low.y, low.z), 0.035, 0.03, node=n, up=(1, 0, 0))
            grip(m, f"handle_{tag}", n, c, t0, V(-sx, 0, 0), 0.12, "neutral")
        m.pivot(n, pivot, axis, 0, 135 if curl else 130, node=n)
        # Arm pad behind the lower upper arm.
        up_arm = -mx(SIDE_UPPER, sx)
        back = V(0, -SIDE_UPPER.z, SIDE_UPPER.y) * -1
        if back.z > 0:
            back = -back
        pc = e + up_arm * 0.11 + back * 0.072
        m.pad(pc, (0.08, 0.05, 0.16), rot=frame_quat(up_arm, -back), radius=0.018, part=f"arm_pad_{tag}")
        m.surface(f"arm_pad_{tag}", e + up_arm * 0.11 + back * 0.047, -back, up_arm)
        # The pad's bracket comes in from the upright beside it, above the lever's sweep.
        m.beam(pc + back * 0.03, V(sx * 0.46, pc.y, pc.z + back.z * 0.03), 0.03, 0.03)
        # Upright beside the hub, the axle stub out to it, and a foot.
        px = sx * 0.46
        side_post(m, px, SIDE_AXLE.z, pc.y + 0.02, part=f"upright_{tag}")
        m.tube(pivot, V(px, SIDE_AXLE.y, SIDE_AXLE.z), 0.018, "mat_chrome", None, 14)
        m.beam(V(px, pc.y, SIDE_AXLE.z), V(px, pc.y, pc.z + back.z * 0.03), 0.04, 0.04)
        m.beam(V(px, 0.042, 0.66), V(px, 0.042, -0.40), 0.06, 0.05)
        if plate:
            # Plates resist the lift through the whole range and never swing through the upright under the axle.
            psi = 25 if curl else 179
            horn_dir = turn(r0, axis, psi)
            base = pivot + horn_dir * 0.40
            m.beam(pivot, base, 0.04, 0.035, node=n, up=(1, 0, 0))
            _horn(m, n, base + V(sx * 0.03, 0, 0), (sx, 0, 0), tag, length=0.20)
    if not plate:
        # The two arms share one cam and stack: a cross tube joins them behind the seat, below its rear edge.
        travel, _ = A.stack_tower(m, 0, -0.78, 1, "stack", height=1.6, plates=12, part="stack_tower")
        stack_cable(m, [V(0.46, SIDE_AXLE.y + 0.1, SIDE_AXLE.z), V(0.36, 1.25, -0.5), V(0, 1.65, -0.78)])
        m.params.update({"stackTravel": travel, "stackLiftPerRad": LIFT})
    m.params.update({"seatTopY": SIDE_SEAT, "reach": reach, "backAngleDeg": back_deg})
    return m


def arm_side_curl():
    return _side_lever("arm-side-curl", "Pin-Loaded Biceps Curl With Arms at Sides", "curl", plate=False)


def arm_side_curl_plate():
    return _side_lever("arm-side-curl-plate", "Plate-Loaded Biceps Curl With Arms at Sides", "curl", plate=True)


def arm_triceps_pushdown():
    return _side_lever("arm-triceps-pushdown", "Pin-Loaded Triceps Pushdown", "pushdown", plate=False)


def arm_triceps_pushdown_plate():
    return _side_lever("arm-triceps-pushdown-plate", "Plate-Loaded Triceps Pushdown", "pushdown", plate=True)


# ---------------------------------------------------------------------------
# 4. Overhead triceps extension
# ---------------------------------------------------------------------------

OH_SEAT = 0.47
OH_AXLE = V(0, 1.43, -0.055)
# Lockout: the forearm continues the upper arm, 12° behind vertical with the backrest reclined 10°.
OH_R0 = V(0, 0.98, 0.195).normalized()


def _overhead(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z against the reclined backrest, elbows high beside the head on the axle line.",
        notes=(
            "`lever` (pin) or `arm_L/R` (plate) turn about -X through the elbows; positive `bendDeg` lowers the handles "
            "behind the head (0 locked out overhead, 145 the stretch)."
        ),
    )
    _seat(m, OH_SEAT, -0.10, 0.20, width=0.36, post_z=0.05, travel=(-0.05, 0.08))
    _back_pad(m, (0, 0.50, -0.11), 79.5, 0.52, width=0.30)
    m.beam((0, 0.07, -0.36), (0, 0.92, -0.36), 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam((0, 0.85, -0.36), (0, 0.85, -0.25), 0.05, 0.05)
    m.beam((0, 0.60, -0.36), (0, 0.60, -0.20), 0.05, 0.05)
    A.floor_beam_z(m, 0, -0.95 if not plate else -0.55, 0.45, w=0.09)
    m.beam((-0.50, 0.042, 0.30), (0.50, 0.042, 0.30), 0.07, 0.06)
    hub_x, post_x, post_z = 0.31, 0.44, 0.30
    axis = V(-1, 0, 0)
    t0 = V(0, -OH_R0.z, OH_R0.y)  # forward at lockout; the bend swings the handles back
    if t0.z < 0:
        t0 = -t0
    reach = 0.355
    for sx, tag in SIDES:
        # Posts in front of the axle carry it: the levers and horns sweep only above and behind it.
        side_post(m, sx * post_x, post_z, OH_AXLE.y + 0.04, part=f"upright_{tag}")
        m.beam(V(sx * post_x, OH_AXLE.y, post_z), V(sx * post_x, OH_AXLE.y, OH_AXLE.z), 0.06, 0.06)
        m.tube(V(sx * hub_x, OH_AXLE.y, OH_AXLE.z), V(sx * post_x, OH_AXLE.y, OH_AXLE.z), 0.018, "mat_chrome", None, 14)
        A.floor_foot(m, sx * post_x, post_z, 0.07, 0.08)
        m.beam(V(sx * post_x, 0.042, post_z), V(0, 0.042, post_z), 0.06, 0.05)
    nodes = {"L": "lever", "R": "lever"} if not plate else {"L": "arm_L", "R": "arm_R"}
    if not plate:
        m.node("lever", OH_AXLE)
    bar_r = 0.44
    for sx, tag in SIDES:
        n = nodes[tag]
        pivot = V(sx * hub_x, OH_AXLE.y, OH_AXLE.z)
        if plate:
            m.node(n, pivot)
        _hub(m, n, pivot, (1, 0, 0), r=0.05)
        m.beam(pivot, pivot + OH_R0 * bar_r, 0.045, 0.035, node=n, up=(1, 0, 0))
        # A grip square to the forearm, its front end splayed 20° out ("a bar with angled ends"), palms in.
        g_axis = turn(t0, OH_R0, -sx * 20)
        c = V(sx * 0.14, 0, 0) + OH_AXLE + OH_R0 * reach
        link_from = c + g_axis * 0.065
        bar_pt = V(sx * 0.14, 0, 0) + OH_AXLE + OH_R0 * bar_r
        m.tube(link_from, V(link_from.x, bar_pt.y, bar_pt.z) + t0 * (link_from - c).dot(t0), 0.012, "mat_chrome", n, 12)
        grip(m, f"handle_{tag}", n, c, g_axis, turn(V(-sx, 0, 0), OH_R0, -sx * 20), 0.12, "neutral")
        if plate:
            m.tube(pivot + OH_R0 * bar_r, V(sx * 0.10, 0, 0) + OH_AXLE + OH_R0 * bar_r, 0.0145, "mat_chrome", n, 16)
            horn_dir = turn(OH_R0, axis, 25)
            base = pivot + horn_dir * 0.30
            m.beam(pivot, base, 0.04, 0.035, node=n, up=(1, 0, 0))
            _horn(m, n, base + V(sx * 0.03, 0, 0), (sx, 0, 0), tag, length=0.19)
        m.pivot(n, pivot if plate else OH_AXLE, axis, 0, 145, node=n)
    if not plate:
        m.tube(V(-hub_x, 0, 0) + OH_AXLE + OH_R0 * bar_r, V(hub_x, 0, 0) + OH_AXLE + OH_R0 * bar_r, 0.0145, "mat_chrome", "lever", 16)
        m.disc(V(hub_x + 0.04, OH_AXLE.y, OH_AXLE.z), (1, 0, 0), 0.075, 0.02, "mat_frame", "lever", 28, chamfer=0.003)
        travel, _ = A.stack_tower(m, 0, -0.80, 1, "stack", height=1.75, plates=13, part="stack_tower")
        stack_cable(m, [V(post_x, OH_AXLE.y + 0.05, post_z), V(0.45, 1.85, -0.2), V(0, 1.82, -0.80)])
        m.params.update({"stackTravel": travel, "stackLiftPerRad": LIFT})
    # Setup foot pedal, beside the left foot; the rep never uses it.
    m.beam((0.30, 0.042, 0.30), (0.30, 0.10, 0.58), 0.04, 0.03, up=(1, 0, 0))
    m.box((0.30, 0.115, 0.62), (0.10, 0.025, 0.12), "mat_tread", bevel=0.005)
    m.params.update({"seatTopY": OH_SEAT, "reach": reach})
    return m


def arm_overhead_triceps():
    return _overhead("arm-overhead-triceps", "Pin-Loaded Overhead Triceps Extension", plate=False)


def arm_overhead_triceps_plate():
    return _overhead("arm-overhead-triceps-plate", "Plate-Loaded Overhead Triceps Extension", plate=True)


# ---------------------------------------------------------------------------
# 6. Seated lateral raise
# ---------------------------------------------------------------------------


def _seated_lateral(mid, name, plate):
    recline = 25 if plate else 6
    m = Machine(
        mid,
        name,
        facing=f"Lifter sits facing +Z, back on the pad ({recline}° back), elbows bent to 90° against the roller pads, hands on the short handles ahead.",
        notes=(
            "`arm_L/R` turn about fore-aft axles through the shoulders (square to the back pad); positive `raiseDeg` raises the "
            "elbows out. 0 is the rest stop, with the upper arm 12° off the side. The rollers carry the load; the handles only steady the hands."
        ),
    )
    seat = 0.45
    _seat(m, seat, -0.12, 0.22, width=0.36, post_z=0.05, travel=(-0.03, 0.10))
    A.floor_beam_z(m, 0, -0.80, 0.66, w=0.09)
    m.beam((-0.40, 0.042, 0.66), (0.40, 0.042, 0.66), 0.07, 0.06)
    m.beam((-0.40, 0.042, -0.62), (0.40, 0.042, -0.62), 0.07, 0.06)
    # Shoulder joint and the trunk's frame at this recline (createBody, seated at `seat`, elbows bent).
    shoulder = V(0.19, 0.975, -0.215) if plate else V(0.19, 1.03, -0.045)
    tilt = Quaternion(V(1, 0, 0), math.radians(recline))
    fwd = tilt @ V(0, 0, 1)
    down = tilt @ V(0, -1, 0)
    if plate:
        _back_pad(m, (0, 0.50, -0.111), 90 - recline, 0.62, width=0.24)
    else:
        _back_pad(m, (0, 0.50, -0.12), 90 - recline, 0.60, width=0.22)
    bu = tilt @ V(0, 1, 0)
    m.beam((0, 0.07, -0.42), (0, 0.80, -0.42), 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam((0, 0.70, -0.42), (0, 0.70, -0.25 if not plate else -0.30), 0.05, 0.05)
    rest = 12
    for sx, tag in SIDES:
        s = mx(shoulder, sx)
        axis = fwd if sx > 0 else -fwd
        n = f"arm_{tag}"
        m.node(n, s)
        # Lever authored with the arm hanging along the trunk, then turned out to the rest stop.
        out = V(sx, 0, 0)

        def at(p, s=s, axis=axis):
            return s + turn(p, axis, rest)

        hub = at(-fwd * 0.16)
        _hub(m, n, hub, axis, r=0.05)
        p1 = at(-fwd * 0.16 + out * 0.17)
        p2 = at(-fwd * 0.16 + out * 0.17 + down * 0.28)
        p3 = at(fwd * 0.0 + out * 0.17 + down * 0.28)
        p4 = at(fwd * 0.33 + out * 0.17 + down * 0.38)
        for a_, b_ in ((hub, p1), (p1, p2), (p2, p3), (p3, p4)):
            m.beam(a_, b_, 0.04, 0.04, node=n)
        # Roller pad on the outside of the arm just above the elbow, high enough that the bent forearm passes under it.
        # 0.105 out: a 4 cm roller just meets the side of this lifter's arm against the rest stop.
        roll_c = at(out * 0.105 + down * 0.25)
        roll_axis = at(fwd) - s
        m.tube(roll_c - roll_axis * 0.10, roll_c + roll_axis * 0.10, 0.012, "mat_chrome", n, 12)
        m.collider(f"arm_pad_{tag}", "cylinder", (0.04, 0.15, 0), roll_c, quat_from_to((1, 0, 0), roll_axis), mat="mat_pad", node=n)
        m.revolve(roll_c - roll_axis * 0.075, roll_axis, [(0, 0), (0.032, 0), (0.04, 0.01), (0.04, 0.14), (0.032, 0.15), (0, 0.15)], "mat_pad", n, 24)
        m.beam(at(out * 0.17 + down * 0.25), roll_c, 0.025, 0.025, node=n)
        inward = at(-out) - s
        m.surface(f"arm_pad_{tag}", roll_c + inward * 0.04, inward, at(-down) - s, node=n)
        # Short upright handle ahead of the pad: palms in, riding the same lever.
        hc = at(fwd * 0.36 - out * 0.04 + down * 0.31)
        low = at(fwd * 0.36 - out * 0.04 + down * 0.38)
        m.tube(p4, low, 0.013, "mat_chrome", n, 12)
        grip(m, f"handle_{tag}", n, hc, at(-down) - s, inward, 0.12, "neutral")
        m.pivot(n, s, axis, 0, 83, node=n)
        # Axle stub forward from a post behind the backrest.
        post = s - fwd * 0.30
        m.tube(hub, post, 0.018, "mat_chrome", None, 14)
        side_post(m, post.x, post.z, post.y + 0.05, part=f"axle_post_{tag}")
        m.beam(V(post.x, 0.042, post.z), V(0, 0.042, post.z), 0.06, 0.05)
        A.floor_foot(m, post.x, post.z, 0.07, 0.08)
        if plate:
            base = p2 - fwd * 0.03
            _horn(m, n, base + out * 0.0, -fwd, tag, length=0.20)
        else:
            stack_cable(m, [post + V(0, 0.06, 0), V(sx * 0.10, 1.55, -0.55), V(0, 1.70, -0.72)])
    if not plate:
        travel, _ = A.stack_tower(m, 0, -0.72, 1, "stack", height=1.65, plates=12, part="stack_tower")
        m.params.update({"stackTravel": travel, "stackLiftPerRad": LIFT})
    m.params.update({"seatTopY": seat, "restDeg": rest, "backAngleDeg": 90 - recline})
    return m


def arm_seated_lateral_raise():
    return _seated_lateral("arm-seated-lateral-raise", "Seated Pin-Loaded Lateral Raise", plate=False)


def arm_seated_lateral_raise_plate():
    return _seated_lateral("arm-seated-lateral-raise-plate", "Seated Plate-Loaded Lateral Raise", plate=True)


# ---------------------------------------------------------------------------
# 7. Standing lateral raise
# ---------------------------------------------------------------------------

SL_PLATE = 0.164
SL_SHOULDER = V(0.19, 1.60, -0.01)
SL_HUB_Z = 0.35
SL_REST = 10
SL_REACH = 0.655


def _standing_lateral(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter stands on the raised foot plate facing +Z (the machine), shoulders on the fore-aft hub axles, hands on the handles in front of the thighs.",
        notes=(
            "`arm_L/R` turn about +Z (left) / -Z (right) through the shoulders; positive `raiseDeg` raises the arm out. 0 "
            "is the rest stop at 10° of abduction. `foot_plate` slides on Y to put the shoulders on the axles."
        ),
    )
    # Raised foot plate on a telescoping post; its top is the standing surface.
    m.box((0, 0.025, 0.05), (0.66, 0.05, 0.50), "mat_frame", bevel=0.006)
    for x, z in ((0.30, -0.17), (-0.30, -0.17), (0.30, 0.27), (-0.30, 0.27)):
        A.floor_foot(m, x, z, 0.06, 0.06)
    m.node("foot_plate", (0, SL_PLATE, 0.05))
    m.box((0, SL_PLATE - 0.022, 0.05), (0.60, 0.04, 0.45), "mat_frame", node="foot_plate", bevel=0.006, part="foot_plate")
    m.box((0, SL_PLATE - 0.001, 0.05), (0.56, 0.003, 0.41), "mat_tread", node="foot_plate", bevel=0.0)
    m.beam((0, 0.05, 0.05), (0, SL_PLATE - 0.04, 0.05), 0.08, 0.08, node="foot_plate", up=(0, 0, 1))
    m.footplate("foot_plate", (0, SL_PLATE, 0.05), (0, 1, 0), (0, 0, 1), 0.56, -0.20, 0.20, node="foot_plate")
    m.rail("foot_plate", (0, SL_PLATE, 0.05), (0, 1, 0), 0.10 - SL_PLATE, 0.25 - SL_PLATE, node="foot_plate")
    # Column ahead of the lifter, with a head carrying the two hubs at shoulder height.
    col_z = 0.72
    if plate:
        for sx in (1, -1):
            side_post(m, sx * 0.14, col_z, 1.85, w=0.09)
        m.box((0, 1.88, col_z), (0.40, 0.08, 0.14), "mat_frame", bevel=0.01)
        m.box((0, 0.03, col_z), (0.50, 0.06, 0.40), "mat_frame", bevel=0.006)
        A.floor_beam_z(m, 0, 0.25, col_z + 0.20, w=0.09)
    else:
        travel, _ = A.stack_tower(m, 0, col_z, -1, "stack", height=1.95, plates=14, part="stack_tower")
        A.floor_beam_z(m, 0, 0.25, col_z - 0.10, w=0.09)
        m.params.update({"stackTravel": travel, "stackLiftPerRad": LIFT})
    head_z = SL_HUB_Z + 0.08
    m.beam((0, SL_SHOULDER.y + 0.10, col_z - 0.15), (0, SL_SHOULDER.y + 0.10, head_z), 0.08, 0.08, part="head_beam")
    m.beam((-0.30, SL_SHOULDER.y + 0.10, head_z), (0.30, SL_SHOULDER.y + 0.10, head_z), 0.07, 0.07)
    for sx, tag in SIDES:
        s = mx(SL_SHOULDER, sx)
        axis = V(0, 0, sx)
        n = f"arm_{tag}"
        pivot = V(s.x, s.y, s.z)
        m.node(n, pivot)
        hub = V(s.x, s.y, SL_HUB_Z)
        m.beam(V(s.x, s.y + 0.10, head_z), V(s.x, s.y + 0.04, head_z), 0.05, 0.05)
        m.tube(hub, V(s.x, s.y, head_z + 0.03), 0.02, "mat_chrome", None, 14)
        _hub(m, n, hub, (0, 0, 1), r=0.06)
        radial = turn(V(0, -1, 0), axis, SL_REST)
        end = hub + radial * SL_REACH - V(0, 0, 0.02)
        m.beam(hub - V(0, 0, 0.02), end, 0.05, 0.04, node=n, up=(0, 0, 1))
        hc = V(0, 0, 0) + pivot + radial * SL_REACH
        hc = V(hc.x, hc.y, 0.11)
        m.beam(end, V(hc.x, hc.y, 0.20), 0.035, 0.035, node=n, up=(0, 1, 0))
        grip(m, f"handle_{tag}", n, hc, V(0, 0, -1), V(-sx, 0, 0), 0.14, "neutral")
        m.pivot(n, pivot, axis, -SL_REST, 85, node=n)
        if plate:
            base = hub + radial * 0.40 + V(0, 0, 0.01)
            _horn(m, n, base, (0, 0, 1), tag, length=0.15)
        else:
            stack_cable(m, [V(s.x, s.y + 0.06, head_z + 0.04), V(sx * 0.05, 1.80, col_z - 0.1), V(0, 1.86, col_z)])
    m.params.update({"footPlateY": SL_PLATE, "reach": SL_REACH, "restDeg": SL_REST})
    return m


def arm_standing_lateral_raise():
    return _standing_lateral("arm-standing-lateral-raise", "Standing Pin-Loaded Lateral Raise", plate=False)


def arm_standing_lateral_raise_plate():
    return _standing_lateral("arm-standing-lateral-raise-plate", "Standing Plate-Loaded Lateral Raise", plate=True)


# ---------------------------------------------------------------------------
# 8. Standing multi flight
# ---------------------------------------------------------------------------

MF_DECK = 0.10
MF_AXLE_Y = 1.436 + MF_DECK
MF_AXLE_X = 0.19
MF_ARM_Z = -0.285
# The long end of the dossier's 0.60-0.66 m: a nearly straight arm (elbow <= 15°) reaches 0.66-0.68 m to the grip.
MF_REACH = 0.66


def arm_multi_flight():
    m = Machine(
        "arm-multi-flight",
        "Standing Multi Flight",
        facing="One column at the back (-Z); its two arms swing in the plane parallel to its face. Stand on the deck with the working shoulder on an axle's line: back to the column for a lateral raise, side-on for front raises, extensions and pullovers, facing it hinged for rear-delt flies.",
        notes=(
            "`carriage_L/R` slide on Y (axle height 0.85-1.75 m); `arm_L/R` turn about +Z (left) / -Z (right) at the carriage "
            "axle, positive swinging the handle out from hanging straight down. The long handles point +Z."
        ),
    )
    col_z = -0.52
    travel, _ = A.stack_tower(m, 0, col_z, 1, "stack", height=2.05, plates=15, part="stack_tower")
    # Two rails on the column face for the carriages.
    rail_z = -0.37
    for sx, tag in SIDES:
        x = sx * MF_AXLE_X
        m.tube((x, 0.10, rail_z), (x, 1.95, rail_z), 0.02, "mat_chrome", None, 14)
        m.beam((x, 1.97, rail_z), (x, 1.97, col_z), 0.05, 0.05)
        m.beam((x, 0.08, rail_z), (x, 0.08, col_z), 0.05, 0.05)
        n_c = f"carriage_{tag}"
        axle = V(x, MF_AXLE_Y, -0.30)
        m.node(n_c, axle)
        m.box(V(x, MF_AXLE_Y, rail_z), (0.10, 0.16, 0.07), "mat_frame", node=n_c, bevel=0.01, part=f"carriage_{tag}")
        A.pop_pin(m, V(x + sx * 0.05, MF_AXLE_Y + 0.05, rail_z), (sx, 0, 0), node=n_c)
        m.tube(V(x, MF_AXLE_Y, rail_z + 0.03), axle + V(0, 0, 0.01), 0.02, "mat_chrome", n_c, 14)
        m.rail(n_c, axle, (0, 1, 0), 0.85 - MF_AXLE_Y, 1.75 - MF_AXLE_Y, node=n_c)
        n = f"arm_{tag}"
        axis = V(0, 0, sx)
        m.node(n, axle, parent=n_c)
        hub = V(x, MF_AXLE_Y, MF_ARM_Z)
        _hub(m, n, hub, (0, 0, 1), r=0.055)
        end = hub + V(0, -MF_REACH, 0)
        m.beam(hub, end, 0.045, 0.04, node=n, up=(0, 0, 1))
        h0 = V(x, end.y, MF_ARM_Z + 0.02)
        h1 = V(x, end.y, MF_ARM_Z + 0.42)
        m.tube(h0, h0 + V(0, 0, 0.03), 0.016, "mat_chrome", n, 14)
        grip(m, f"handle_{tag}", n, (h0 + h1) / 2 + V(0, 0, 0.015), (0, 0, 1), V(-sx, 0, 0), 0.38, "neutral", r=0.016)
        m.pivot(n, axle, axis, -180, 180, node=n)
        stack_cable(m, [V(x, 1.99, col_z + 0.05), V(sx * 0.06, 2.02, col_z)])
    # Deck in front of the column.
    m.box((0, MF_DECK / 2, 0.15), (0.80, MF_DECK, 0.80), "mat_frame", bevel=0.008, part="deck")
    m.box((0, MF_DECK + 0.0006, 0.15), (0.74, 0.003, 0.74), "mat_tread", bevel=0.0)
    m.footplate("deck", (0, MF_DECK, 0.15), (0, 1, 0), (0, 0, 1), 0.74, -0.37, 0.37)
    m.params.update({"stackTravel": travel, "stackLiftPerRad": LIFT, "deckY": MF_DECK, "reach": MF_REACH, "bindAxleY": MF_AXLE_Y})
    return m


# ---------------------------------------------------------------------------
# 9. Pullover
# ---------------------------------------------------------------------------

PO_SEAT = 0.48
PO_AXLE = V(0, 1.06, -0.11)
# Elbows by the sides at the end of the pull: the upper arm 27° forward of plumb with the backrest reclined 10°.
PO_UPPER = V(0, -0.891, 0.453).normalized()


def _pullover(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z, back on the reclined pad and the lap belt over the thighs; the shoulders sit on the axle line and the backs of the upper arms on the elbow pads.",
        notes=(
            "`lever` turns about -X through the shoulders; positive `raiseDeg` lifts the elbows forward and overhead (0 elbows "
            "by the sides, 150 the stretch). The elbow pads carry the load; the hands only rest on the bar."
        ),
    )
    _seat(m, PO_SEAT, -0.10, 0.22, width=0.36, post_z=0.05, travel=(-0.06, 0.07))
    _back_pad(m, (0, 0.51, -0.115), 79.5, 0.60, width=0.30)
    m.beam((0, 0.07, -0.40), (0, 1.02, -0.40), 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam((0, 0.95, -0.40), (0, 0.95, -0.27), 0.05, 0.05)
    m.beam((0, 0.62, -0.40), (0, 0.62, -0.21), 0.05, 0.05)
    # The front cross beam runs ahead of the toes: the seated lifter's feet sit flat 0.3-0.5 m ahead of the seat.
    A.floor_beam_z(m, 0, -0.95 if not plate else -0.55, 0.72, w=0.09)
    post_x = 0.66
    for sx, tag in SIDES:
        side_post(m, sx * post_x, PO_AXLE.z, PO_AXLE.y + 0.06, part=f"upright_{tag}")
        m.beam(V(sx * post_x, 0.042, 0.72), V(sx * post_x, 0.042, -0.55), 0.06, 0.05)
        A.floor_foot(m, sx * post_x, 0.72, 0.07, 0.08)
        A.floor_foot(m, sx * post_x, -0.55, 0.07, 0.08)
    m.beam((-post_x, 0.042, 0.72), (post_x, 0.042, 0.72), 0.07, 0.06)
    m.beam((-post_x, 0.042, -0.55), (post_x, 0.042, -0.55), 0.07, 0.06)
    m.node("lever", PO_AXLE)
    axis = V(-1, 0, 0)
    back = V(0, -PO_UPPER.z, PO_UPPER.y)
    if back.z > 0:
        back = -back
    side_x = 0.37
    bar_dir = turn(PO_UPPER, axis, 8)
    bar_r = 0.46
    for sx, tag in SIDES:
        hub = V(sx * side_x, PO_AXLE.y, PO_AXLE.z)
        _hub(m, "lever", hub, (1, 0, 0), r=0.055)
        m.tube(hub, V(sx * post_x, PO_AXLE.y, PO_AXLE.z), 0.02, "mat_chrome", None, 14)
        bar_end = hub + bar_dir * bar_r
        m.beam(hub, bar_end, 0.045, 0.035, node="lever", up=(1, 0, 0))
        # Elbow pad on the back of the upper arm, 0.29 m out from the axle, on a bracket from the side arm.
        pc = V(sx * 0.21, 0, 0) + PO_AXLE + PO_UPPER * 0.29 + back * 0.072
        m.pad(pc, (0.10, 0.05, 0.18), rot=frame_quat(PO_UPPER, -back), radius=0.02, part=f"elbow_pad_{tag}", node="lever")
        m.surface(f"elbow_pad_{tag}", V(sx * 0.21, 0, 0) + PO_AXLE + PO_UPPER * 0.29 + back * 0.047, -back, -PO_UPPER, node="lever")
        m.beam(pc + back * 0.03, V(sx * side_x, pc.y + back.y * 0.03, pc.z + back.z * 0.03), 0.03, 0.03, node="lever")
        grip(m, f"handle_{tag}", "lever", V(sx * 0.12, 0, 0) + PO_AXLE + bar_dir * bar_r, (1, 0, 0), bar_dir, 0.16, "bar", r=0.019, cap=False)
        if plate:
            horn_dir = turn(PO_UPPER, axis, 168)
            base = hub + horn_dir * 0.60
            m.beam(hub, base, 0.045, 0.04, node="lever", up=(1, 0, 0))
            _horn(m, "lever", base + V(sx * 0.03, 0, 0), (sx, 0, 0), tag, length=0.20)
    m.tube(V(-side_x, 0, 0) + PO_AXLE + bar_dir * bar_r, V(side_x, 0, 0) + PO_AXLE + bar_dir * bar_r, 0.016, "mat_chrome", "lever", 16)
    m.pivot("lever", PO_AXLE, axis, 0, 150, node="lever")
    if not plate:
        m.disc(V(side_x + 0.05, PO_AXLE.y, PO_AXLE.z), (1, 0, 0), 0.08, 0.02, "mat_frame", "lever", 28, chamfer=0.003)
        travel, _ = A.stack_tower(m, 0, -0.85, 1, "stack", height=1.70, plates=14, part="stack_tower")
        stack_cable(m, [V(post_x, PO_AXLE.y + 0.08, PO_AXLE.z), V(0.4, 1.75, -0.5), V(0, 1.75, -0.85)])
        m.params.update({"stackTravel": travel, "stackLiftPerRad": LIFT})
        # Setup foot pedal ahead of the seat, beside the left foot.
        m.beam((0.32, 0.042, 0.72), (0.32, 0.10, 0.68), 0.04, 0.03, up=(1, 0, 0))
        m.box((0.32, 0.115, 0.66), (0.10, 0.025, 0.12), "mat_tread", bevel=0.005)
    # Lap belt, unbuckled, hanging down both sides of the seat.
    for sx in (1, -1):
        m.box((sx * 0.20, PO_SEAT - 0.08, 0.08), (0.006, 0.16, 0.05), "mat_rubber", bevel=0.001)
        m.box((sx * 0.20, PO_SEAT - 0.17, 0.08), (0.012, 0.035, 0.06), "mat_chrome", bevel=0.002)
    m.params.update({"seatTopY": PO_SEAT, "elbowPadReach": 0.29, "barReach": bar_r})
    return m


def arm_pullover():
    return _pullover("arm-pullover", "Pin-Loaded Pullover", plate=False)


def arm_pullover_plate():
    return _pullover("arm-pullover-plate", "Plate-Loaded Pullover", plate=True)


# ---------------------------------------------------------------------------
# 10. Rotator cuff machine
# ---------------------------------------------------------------------------

RC_SEAT = 0.45
RC_ELBOW = V(0.197, 0.703, 0.07)
RC_REACH = 0.345


def arm_rotator_cuff():
    m = Machine(
        "arm-rotator-cuff",
        "Rotator Cuff Machine",
        facing="Lifter sits facing +Z, the working upper arm by the side against its pad, elbow at 90° on the vertical axle, hand on the upright handle.",
        notes=(
            "`arm_L/R` turn about vertical axles through the elbows; positive `rotateDeg` turns the forearm in across the "
            "belly (internal rotation), negative turns it out. 0 points the forearm straight ahead. Which way the stack "
            "resists is the `direction` setting."
        ),
    )
    _seat(m, RC_SEAT, -0.12, 0.20, width=0.34, post_z=0.04, travel=(-0.05, 0.10))
    _back_pad(m, (0, 0.50, -0.125), 86, 0.56, width=0.30)
    m.beam((0, 0.07, -0.34), (0, 1.00, -0.34), 0.07, 0.07, up=(0, 0, 1), part="back_post")
    m.beam((0, 0.92, -0.34), (0, 0.92, -0.20), 0.05, 0.05)
    m.beam((0, 0.62, -0.34), (0, 0.62, -0.21), 0.05, 0.05)
    A.floor_beam_z(m, 0, -0.85, 0.40, w=0.09)
    post_x, post_z = 0.46, -0.10
    hub_y = RC_ELBOW.y - 0.058
    r0 = V(-0.042, 0, 0.342).normalized()
    for sx, tag in SIDES:
        e = mx(RC_ELBOW, sx)
        dirv = mx(r0, sx)
        axis = V(0, -sx, 0)
        n = f"arm_{tag}"
        m.node(n, e)
        hub = V(e.x, hub_y, e.z)
        m.disc(hub, (0, 1, 0), 0.04, 0.03, "mat_frame", n, 24, chamfer=0.004)
        m.disc(hub - V(0, 0.016, 0), (0, 1, 0), 0.016, 0.006, "mat_accent", n, 16)
        mid = hub + dirv * 0.24 + V(0, 0.012, 0)
        hlow = V(e.x, 0, e.z) + dirv * RC_REACH + V(0, 0.70, 0)
        m.beam(hub, mid, 0.035, 0.02, node=n, up=(0, 1, 0))
        m.beam(mid, hlow + V(0, 0.0, 0) - dirv * 0.01, 0.03, 0.02, node=n, up=(0, 1, 0))
        hc = V(e.x, 0, e.z) + dirv * RC_REACH + V(0, 0.785, 0)
        grip(m, f"handle_{tag}", n, hc, (0, 1, 0), V(-sx, 0, 0), 0.12, "neutral")
        m.tube(hlow, hc - V(0, 0.06, 0), 0.013, "mat_chrome", n, 12)
        m.pivot(n, e, axis, -80, 80, node=n)
        # Axle bracket from the upright beside the seat, under the hub.
        m.beam(V(sx * post_x, hub_y, post_z), V(sx * post_x, hub_y, e.z), 0.035, 0.03)
        m.tube(V(sx * post_x, hub_y, e.z), hub + V(sx * 0.04, 0, 0), 0.012, "mat_chrome", None, 12)
        side_post(m, sx * post_x, post_z, 0.98, part=f"upright_{tag}")
        m.beam(V(sx * post_x, 0.042, post_z), V(0, 0.042, post_z), 0.06, 0.05)
        A.floor_foot(m, sx * post_x, post_z, 0.07, 0.08)
        # Upper-arm pad on the outside of the arm.
        pad_c = V(sx * 0.272, 0.83, 0.03)
        m.pad(pad_c, (0.05, 0.18, 0.10), part=f"arm_pad_{tag}", radius=0.018)
        m.surface(f"arm_pad_{tag}", pad_c - V(sx * 0.025, 0, 0), (-sx, 0, 0), (0, 1, 0))
        m.beam(pad_c + V(sx * 0.025, 0, -0.02), V(sx * post_x, 0.83, -0.02), 0.03, 0.03)
        m.beam(V(sx * post_x, 0.83, -0.02), V(sx * post_x, 0.83, post_z), 0.03, 0.03)
        stack_cable(m, [V(sx * post_x, 0.98, post_z), V(sx * 0.10, 1.55, -0.55), V(0, 1.60, -0.72)])
    travel, _ = A.stack_tower(m, 0, -0.72, 1, "stack", height=1.55, plates=10, part="stack_tower")
    m.params.update({"seatTopY": RC_SEAT, "reach": RC_REACH, "stackTravel": travel, "stackLiftPerRad": LIFT})
    return m


MACHINES = [
    arm_preacher_curl_stack,
    arm_horizontal_curl,
    arm_triceps_extension,
    arm_high_curl,
    arm_high_curl_plate,
    arm_side_curl,
    arm_side_curl_plate,
    arm_triceps_pushdown,
    arm_triceps_pushdown_plate,
    arm_overhead_triceps,
    arm_overhead_triceps_plate,
    arm_seated_lateral_raise,
    arm_seated_lateral_raise_plate,
    arm_standing_lateral_raise,
    arm_standing_lateral_raise_plate,
    arm_multi_flight,
    arm_pullover,
    arm_pullover_plate,
    arm_rotator_cuff,
]
