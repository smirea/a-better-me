"""Hip abductor/adductor machines and reverse hypers (`docs/machines/hip-abductor-reverse-hyper.md`).

Every model here is fitted to the canonical lifter (`src/body.ts`): its moving pads turn about axes that pass through
the joint the limb turns about (the hips for the seated and 3D abductors, the ankles for the standing abductor, the
prone hip joints for the reverse hyper's roller lever), so a pad stays where it was put on the limb through the rep.
Bind poses are the lifter's start of the rep with the stack at rest; TypeScript factories turn the nodes from there.
"""

import math

from mathutils import Vector

import assemblies as A
from lib import Machine, frame_quat

SIDES = ((1, "L"), (-1, "R"))

# Seated lifter: the pelvis joint sits 0.085 m above the seat top, the hip joints 0.088 m either side of the midline.
HIP_ABOVE_SEAT = 0.085
HIP_X = 0.088


def _axle_hub(m, node, center, axis, r=0.05, thick=0.05, stub=0.05):
    """Hub of an arm on a fixed axle: the disc and its accent cap turn with `node`, the chrome axle stays put."""
    a = Vector(axis).normalized()
    c = Vector(center)
    m.disc(c, a, r, thick, "mat_frame", node, 28, chamfer=0.005)
    m.disc(c + a * (thick / 2 + 0.005), a, r * 0.45, 0.01, "mat_accent", node, 20)
    m.tube(c - a * (thick / 2 + stub), c + a * (thick / 2 + 0.012), 0.016, "mat_chrome", None, 14)


def _horn(m, node, base, out, tag, length=0.22):
    """Plate horn along `out`: a collar, then a 50 mm sleeve. Exports `horn_<tag>` and `hornTip_<tag>`."""
    d = Vector(out).normalized()
    b = Vector(base)
    m.disc(b + d * 0.006, d, 0.05, 0.012, "mat_chrome", node, 24, chamfer=0.002)
    m.tube(b + d * 0.012, b + d * length, 0.0245, "mat_chrome", node, 20, chamfer=0.003)
    m.point(f"horn_{tag}", b + d * 0.014, node=node)
    m.point(f"hornTip_{tag}", b + d * length, node=node)


def _backrest(m, bottom, length, width, hinge_back=0.08, bind_deg=10, recline=25, thick=0.07):
    """A backrest on a hinge behind its lower edge, bound `bind_deg` from vertical; it reclines `recline` more.

    Its front face starts at `bottom` and is the `back` surface. Returns the front face's up and normal at bind.
    """
    a = math.radians(bind_deg)
    up = Vector((0, math.cos(a), -math.sin(a)))
    nrm = Vector((0, math.sin(a), math.cos(a)))
    b0 = Vector(bottom)
    hinge = b0 - nrm * hinge_back - up * 0.02
    m.node("backrest", hinge)
    q = frame_quat(up, nrm)
    m.pad(b0 + up * (length / 2) - nrm * (thick / 2), (width, thick, length), node="backrest", rot=q, part="back_pad")
    m.box(b0 + up * (length / 2) - nrm * (thick + 0.006), (width - 0.08, 0.012, length - 0.04), "mat_frame", node="backrest", rot=q, bevel=0.002)
    m.beam(hinge, b0 + up * (length * 0.75) - nrm * (thick + 0.03), 0.06, 0.05, node="backrest", up=(1, 0, 0))
    m.disc(hinge, (1, 0, 0), 0.035, 0.09, "mat_frame", "backrest", 20, chamfer=0.004)
    m.tube(hinge - Vector((0.07, 0, 0)), hinge + Vector((0.07, 0, 0)), 0.012, "mat_chrome", None, 12)
    A.pop_pin(m, hinge + Vector((0.05, 0, 0)), (1, 0, 0))
    m.surface("back", b0, nrm, up, node="backrest")
    # Reclining tips the top back, a negative turn about +X.
    m.pivot("backrest", hinge, (1, 0, 0), -recline, 0, node="backrest")
    return up, nrm, hinge


def _seat_pad(m, top, z0, z1, width=0.40, part="seat_pad"):
    zc = (z0 + z1) / 2
    m.pad((0, top - 0.035, zc), (width, 0.07, z1 - z0), part=part)
    m.box((0, top - 0.076, zc), (width - 0.08, 0.012, z1 - z0 - 0.06), "mat_frame", bevel=0.002)
    m.surface("seat", (0, top, zc), (0, 1, 0), (0, 0, 1))


# Side grips just below the seat top, run fore-aft and centred under the reclined shoulder: a fore-aft grip is held
# with the forearm across it, so the arm hangs nearly straight beside the seat as on the leg press. Raised or forward
# fore-aft grips leave no forearm direction that holds them, and the solver shrugs and wings the arm instead.
HANDLE_ABOVE_SEAT = -0.08


def _side_handles(m, x, y, z0, z1, rear_z):
    """Neutral grips along Z beside the seat, on U frames running back to the seat's rear post."""
    for sx, tag in SIDES:
        g0 = Vector((sx * x, y, z0))
        g1 = Vector((sx * x, y, z1))
        m.tube(g0 - Vector((0, 0, 0.03)), g1, 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.disc(g1 + Vector((0, 0, 0.006)), (0, 0, 1), 0.022, 0.012, "mat_rubber", None, 18)
        m.handle(f"handle_{tag}", (g0 + g1) / 2, (0, 0, 1), (-sx, 0, 0), 0.016, z1 - z0, "neutral")
        m.beam((sx * x, y, z0 - 0.03), (sx * x, y - 0.20, rear_z), 0.035, 0.035, up=(1, 0, 0))
        m.beam((sx * x, y - 0.20, rear_z), (sx * 0.05, y - 0.20, rear_z), 0.035, 0.035)


def _weight_arm(m, pivot, length, horn_x=0.06, horn_len=0.22, lo=-5, hi=45):
    """Plate-loaded twin's resistance: one lever on an axle along X, plate horns at its free end pointing out either
    side. It lifts as the working arms turn (a linkage the factory reads as `weightArmRatio`); positive turn about +X
    raises the horns when the arm points back (-Z)."""
    p = Vector(pivot)
    m.node("weight_arm", p)
    for sx in (1, -1):
        m.beam((sx * 0.10, 0.07, p.z), (sx * 0.10, p.y + 0.04, p.z), 0.06, 0.06, up=(0, 0, 1))
    m.beam((-0.10, p.y + 0.06, p.z), (0.10, p.y + 0.06, p.z), 0.05, 0.05)
    _axle_hub(m, "weight_arm", p, (1, 0, 0), r=0.045, thick=0.08, stub=0.04)
    end = p + Vector((0, 0, -length))
    m.beam(p, end, 0.07, 0.05, node="weight_arm", up=(1, 0, 0))
    m.beam(end - Vector((horn_x, 0, 0)), end + Vector((horn_x, 0, 0)), 0.06, 0.06, node="weight_arm")
    for sx, tag in SIDES:
        _horn(m, "weight_arm", end + Vector((sx * horn_x, 0, 0)), (sx, 0, 0), tag, horn_len)
    # Rubber stop the arm rests on.
    m.box((0, 0.07 + (p.y - 0.12) / 2, end.z + 0.12), (0.06, p.y - 0.12, 0.06), "mat_frame", bevel=0.004)
    m.box((0, p.y - 0.045, end.z + 0.12), (0.07, 0.03, 0.07), "mat_rubber", bevel=0.004)
    m.point("stop_weight_arm", (0, p.y - 0.03, end.z + 0.12))
    m.pivot("weight_arm", p, (1, 0, 0), lo, hi, node="weight_arm")
    A.floor_beam_z(m, 0, end.z - 0.05, p.z + 0.10, w=0.08)


# ---------------------------------------------------------------------------
# Seated hip abductor/adductor combo
# ---------------------------------------------------------------------------

SEAT_TOP = 0.48
COMBO_HIP_Y = SEAT_TOP + HIP_ABOVE_SEAT
# The lifter's knees are 45° bent with the thighs level (reference frames: shins slope well forward to footrests low
# ahead of the knees); the soles rest on footrests square to the shins.
COMBO_KNEE_DEG = 45
THIGH = 0.436
SHANK = 0.438
SOLE = 0.0735
COMBO_PAD_ALONG = 0.38
# The lower thigh's skin at the pads, measured from the hip joint's line on the lifter: 0.047 m out, 0.0665 m in. The
# swivel post sits between them so the pad's face lands on the outer thigh at 0° and on the inner thigh at 180°.
COMBO_POST_X = HIP_X - (0.0665 - 0.047) / 2
COMBO_PAD_REACH = (0.0665 + 0.047) / 2


def _combo_leg_points():
    """Knee, ankle and the sole's frame of the bound (left) leg: thigh level, knee bent COMBO_KNEE_DEG, ankle neutral."""
    k = math.radians(COMBO_KNEE_DEG)
    knee = Vector((HIP_X, COMBO_HIP_Y, THIGH))
    shank = Vector((0, -math.sin(k), math.cos(k)))
    ankle = knee + shank * SHANK
    sole_n = -shank
    toes = Vector((0, math.cos(k), math.sin(k)))
    sole = ankle - sole_n * SOLE
    return knee, ankle, sole, sole_n, toes


def _hip_abductor_adductor(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter sits facing +Z, back on the backrest, soles on the footrests at the ends of the two leg arms, knee pads against the outer (abduction) or inner (adduction) knees.",
        notes=(
            "`arm_L/R` turn about vertical axles under the seated lifter's hip joints; positive Y rotation opens arm_L "
            "(+X), arm_R mirrors. `pad_L/R` swivel 180° about their posts to face the knees from inside for adduction. "
            "`backrest` reclines about its hinge (negative X rotation)."
            + (" `weight_arm` carries the plate horns and lifts as the arms leave their start." if plate else " `stack` lifts as the arms leave their start.")
        ),
    )
    knee, ankle, sole, sole_n, toes = _combo_leg_points()
    # Floor spine from behind the backrest to the stack (or weight arm) in front.
    front_z = 1.45 if not plate else 1.05
    rear_z = -0.62
    A.floor_beam_z(m, 0, rear_z, front_z, w=0.09)
    m.beam((-0.30, 0.042, rear_z), (0.30, 0.042, rear_z), 0.07, 0.06)
    for x in (0.30, -0.30):
        A.floor_foot(m, x, rear_z, 0.07, 0.08)
    # Axle housing under the seat: both arms' vertical axles run up into it from the floor plate.
    m.box((0, 0.025, 0.0), (0.36, 0.026, 0.22), "mat_frame", bevel=0.004)
    m.box((0, 0.28, 0.0), (0.34, 0.22, 0.20), "mat_frame", bevel=0.01, part="axle_housing")
    m.beam((0, 0.39, -0.10), (0, 0.39, -0.30), 0.08, 0.06)
    m.beam((0, 0.07, -0.30), (0, 0.43, -0.30), 0.08, 0.08, up=(0, 0, 1), part="rear_post")
    _seat_pad(m, SEAT_TOP, -0.14, 0.26)
    m.box((0, SEAT_TOP - 0.09, 0.06), (0.30, 0.03, 0.34), "mat_frame", bevel=0.004)
    _backrest(m, (0, SEAT_TOP + 0.02, -0.125), 0.62, 0.38)
    m.beam((0, 0.43, -0.30), (0, SEAT_TOP - 0.03, -0.22), 0.06, 0.05, up=(1, 0, 0))
    _side_handles(m, 0.26, SEAT_TOP + HANDLE_ABOVE_SEAT, -0.22, -0.02, -0.30)

    hub_y = 0.105
    post_top = 0.44
    pad_size = (0.05, 0.20, 0.16)
    pad_c = Vector((COMBO_POST_X + COMBO_PAD_REACH + pad_size[0] / 2, COMBO_HIP_Y, COMBO_PAD_ALONG))
    foot_c = sole + toes * 0.045
    for sx, tag in SIDES:
        arm = f"arm_{tag}"
        hub = Vector((sx * HIP_X, hub_y, 0))
        m.node(arm, hub)
        _axle_hub(m, arm, hub, (0, 1, 0), r=0.05, thick=0.05, stub=0.04)
        reach = foot_c.z - 0.04
        m.beam(hub + Vector((0, 0, 0.03)), Vector((hub.x, hub_y, reach)), 0.05, 0.05, node=arm, up=(0, 1, 0))
        # Footrest: a tread plate square to the shin, on a bracket rising from the arm's end.
        fc = Vector((sx * HIP_X, foot_c.y, foot_c.z))
        q = frame_quat(toes, sole_n)
        m.box(fc - sole_n * 0.012, (0.13, 0.02, 0.27), "mat_frame", node=arm, rot=q, bevel=0.004, part=f"footrest_{tag}")
        m.box(fc - sole_n * 0.0005, (0.12, 0.003, 0.25), "mat_tread", node=arm, rot=q, bevel=0.001)
        m.beam(Vector((hub.x, hub_y, reach)), fc - sole_n * 0.025, 0.04, 0.04, node=arm, up=(1, 0, 0))
        heel_end = Vector((sx * HIP_X, sole.y, sole.z)) - toes * 0.09
        m.footplate(f"foot_{tag}", heel_end + sole_n * 0.0015, sole_n, toes, 0.12, 0.0, 0.25, node=arm)
        # Knee pad on a post under the distal thigh. The pad's bracket swivels 180° about the post, from outside the
        # knee (abduction) to inside it (adduction): the post sits under the thigh's axis so both land on the knee.
        post = Vector((sx * COMBO_POST_X, post_top, pad_c.z))
        m.beam(Vector((post.x, hub_y, post.z)), post - Vector((0, 0.03, 0)), 0.04, 0.04, node=arm, up=(0, 0, 1))
        pad_node = f"pad_{tag}"
        m.node(pad_node, post, parent=arm)
        m.tube(post - Vector((0, 0.035, 0)), post + Vector((0, 0.02, 0)), 0.026, "mat_frame", pad_node, 18, chamfer=0.003)
        # The pop pin is the post's plunger, fixed to the arm: on the swivel it would point under the calf in adduction.
        A.pop_pin(m, post + Vector((0, 0, -0.026)), (0, 0, -1), node=arm)
        strut_x = sx * (pad_c.x + pad_size[0] / 2 + 0.02)
        m.beam(post, Vector((strut_x, post.y, post.z)), 0.035, 0.035, node=pad_node)
        m.beam(Vector((strut_x, post.y - 0.017, post.z)), Vector((strut_x, pad_c.y + 0.03, post.z)), 0.035, 0.035, node=pad_node, up=(0, 0, 1))
        pc = Vector((sx * pad_c.x, pad_c.y, pad_c.z))
        m.pad(pc, pad_size, node=pad_node, part=f"knee_pad_{tag}", radius=0.018)
        m.box(pc + Vector((sx * (pad_size[0] / 2 + 0.004), 0, 0)), (0.008, pad_size[1] - 0.03, pad_size[2] - 0.03), "mat_frame", node=pad_node, bevel=0.002)
        m.surface(f"knee_pad_{tag}", pc - Vector((sx * pad_size[0] / 2, 0, 0)), (-sx, 0, 0), (0, 1, 0), node=pad_node)
        m.pivot(pad_node, post, (0, 1, 0), 0, 180, node=pad_node)
        # Opening is a positive turn about +Y for the left arm, negative for the right: the pivot's axis says which.
        m.pivot(arm, hub, (0, sx, 0), -6, 55, node=arm)
    if plate:
        _weight_arm(m, (0, 0.30, -0.55), 0.40)
        # Linkage rods from each arm's hub back to the weight arm (drawn static, under the housing).
        m.sweep([(0.0, 0.06, -0.10), (0.0, 0.06, -0.45), (0.0, 0.22, -0.55)], 0.008, "mat_chrome", None, 8)
        m.params["weightArmRatio"] = 0.55
    else:
        travel, _ = A.stack_tower(m, 0, 1.32, -1, "stack", height=1.45, plates=14, part="stack_tower")
        m.sweep([(0, 0.06, 0.11), (0, 0.06, 1.10), (0, 0.10, 1.25)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
        # Stack lift per radian of one arm's turn away from where the selector stops it.
        m.params["stackPerRad"] = 0.12
    m.params.update(
        {
            "seatTopY": SEAT_TOP,
            "hipY": COMBO_HIP_Y,
            "hipX": HIP_X,
            "kneeDeg": COMBO_KNEE_DEG,
            "padAlongThigh": COMBO_PAD_ALONG,
        }
    )
    return m


def hip_abductor_adductor():
    return _hip_abductor_adductor("hip-abductor-adductor", "Hip Abductor/Adductor (Pin-Loaded)", plate=False)


def hip_abductor_adductor_plate():
    return _hip_abductor_adductor("hip-abductor-adductor-plate", "Hip Abductor/Adductor (Plate-Loaded)", plate=True)


# ---------------------------------------------------------------------------
# Standing hip abductor
# ---------------------------------------------------------------------------

STAND_PLATE_TOP = 0.25
STAND_FOOT_X = 0.15
STAND_ANKLE_Y = STAND_PLATE_TOP + SOLE
STAND_PAD_Y = 0.76
STAND_HUB_Z = 0.32


def _standing_hip_abductor(mid, name, plate):
    m = Machine(
        mid,
        name,
        facing="Lifter stands facing +Z on the two footplates, ankles over z = 0, outer knees against the pads, hands on the tall handles in front.",
        notes=(
            "`arm_L/R` turn about axles along Z on the ankles' line (hubs in front of the toes): a positive turn about each "
            "pivot's axis swings its pad out, so the pad stays on the knee as the shin tilts out over the planted foot. "
            "`pad_L/R` slide up and down their arms (`rails.pad_L/R`)."
            + (" `weight_arm` carries the plate horns." if plate else " `stack` lifts as the pads open.")
        ),
    )
    # Deck and footplates.
    m.box((0, 0.13, 0.04), (0.62, 0.22, 0.46), "mat_frame", bevel=0.01, part="deck")
    for sx, tag in SIDES:
        c = Vector((sx * 0.165, STAND_PLATE_TOP - 0.006, 0.04))
        m.box(c, (0.23, 0.012, 0.42), "mat_tread", bevel=0.002, part=f"footplate_{tag}")
        m.footplate(f"foot_{tag}", (sx * STAND_FOOT_X, STAND_PLATE_TOP, -0.15), (0, 1, 0), (0, 0, 1), 0.23, 0.0, 0.40)
    A.floor_beam_x(m, -0.42, 0.42, -0.24)
    A.floor_beam_x(m, -0.42, 0.42, 0.56)
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.42, -0.24, 0.56, feet=False)
    # Front posts carrying the two arm axles, in front of the toes.
    for sx, tag in SIDES:
        hub = Vector((sx * STAND_FOOT_X, STAND_ANKLE_Y, STAND_HUB_Z))
        m.beam((hub.x, 0.07, hub.z + 0.07), (hub.x, hub.y + 0.04, hub.z + 0.07), 0.06, 0.06, up=(0, 0, 1))
        m.tube(hub + Vector((0, 0, 0.02)), hub + Vector((0, 0, 0.09)), 0.016, "mat_chrome", None, 14)
        arm = f"arm_{tag}"
        m.node(arm, hub)
        m.disc(hub, (0, 0, 1), 0.05, 0.04, "mat_frame", arm, 28, chamfer=0.004)
        m.disc(hub - Vector((0, 0, 0.025)), (0, 0, 1), 0.022, 0.01, "mat_accent", arm, 20)
        out_x = sx * 0.30
        m.beam(hub, Vector((out_x, hub.y + 0.08, hub.z)), 0.045, 0.04, node=arm, up=(0, 0, 1))
        m.beam(Vector((out_x, hub.y + 0.06, hub.z)), Vector((out_x, 1.02, hub.z)), 0.045, 0.04, node=arm, up=(0, 0, 1))
        m.box((out_x, 1.025, hub.z), (0.05, 0.012, 0.045), "mat_rubber", node=arm, bevel=0.002)
        # Pad carriage: a collar on the arm's upright, a bracket back to the pad beside the knee.
        pad_node = f"pad_{tag}"
        collar = Vector((out_x, STAND_PAD_Y, hub.z))
        m.node(pad_node, collar, parent=arm)
        m.box(collar, (0.07, 0.10, 0.065), "mat_frame", node=pad_node, bevel=0.006)
        A.pop_pin(m, collar + Vector((sx * 0.035, 0, 0)), (sx, 0, 0), node=pad_node)
        pad_size = (0.05, 0.28, 0.15)
        pc = Vector((sx * (STAND_FOOT_X - 0.01 + 0.058 + pad_size[0] / 2), STAND_PAD_Y, 0.0))
        back_x = pc.x + sx * (pad_size[0] / 2 + 0.012)
        m.beam(Vector((back_x + sx * 0.012, STAND_PAD_Y, hub.z - 0.03)), Vector((back_x + sx * 0.012, STAND_PAD_Y, 0.0)), 0.035, 0.035, node=pad_node, up=(0, 1, 0))
        m.beam(Vector((back_x + sx * 0.012, STAND_PAD_Y, hub.z)), collar, 0.035, 0.035, node=pad_node)
        m.box(pc + Vector((sx * (pad_size[0] / 2 + 0.005), 0, 0)), (0.01, pad_size[1] - 0.03, pad_size[2] - 0.03), "mat_frame", node=pad_node, bevel=0.002)
        m.pad(pc, pad_size, node=pad_node, part=f"knee_pad_{tag}", radius=0.02)
        m.surface(f"knee_pad_{tag}", pc - Vector((sx * pad_size[0] / 2, 0, 0)), (-sx, 0, 0), (0, 1, 0), node=pad_node)
        m.rail(pad_node, collar, (0, 1, 0), -0.20, 0.10, node=pad_node)
        # A positive turn about the axis opens the pad: -Z for the left arm, +Z for the right.
        m.pivot(arm, hub, (0, 0, -sx), -4, 32, node=arm)
    # Tall handles in front, the grips on standoffs clear of the posts for the fingers.
    hz = 0.50
    GRIP_OFF = 0.075
    for sx, tag in SIDES:
        x = sx * 0.24
        m.beam((x, 0.07, hz), (x, 1.58, hz), 0.05, 0.05, up=(0, 0, 1), part=f"handle_post_{tag}")
        m.box((x, 1.585, hz), (0.048, 0.01, 0.048), "mat_rubber", bevel=0.002)
        g0 = Vector((x, 0.95, hz - GRIP_OFF))
        g1 = Vector((x, 1.50, hz - GRIP_OFF))
        m.beam((x, 0.92, hz), (x, 0.92, hz - GRIP_OFF), 0.03, 0.03, up=(0, 1, 0))
        m.beam((x, 1.53, hz), (x, 1.53, hz - GRIP_OFF), 0.03, 0.03, up=(0, 1, 0))
        m.tube(g0 - Vector((0, 0.03, 0)), g1 + Vector((0, 0.03, 0)), 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.handle(f"handle_{tag}", (x, 1.20, g0.z), (0, 1, 0), (-sx, 0, 0), 0.016, 0.20, "neutral")
        m.handle(f"handle_low_{tag}", (x, 1.02, g0.z), (0, 1, 0), (-sx, 0, 0), 0.016, 0.14, "neutral")
        m.handle(f"handle_high_{tag}", (x, 1.42, g0.z), (0, 1, 0), (-sx, 0, 0), 0.016, 0.14, "neutral")
        m.beam((x, 0.07, hz), (x, 0.07, 0.56), 0.05, 0.05)
    m.beam((-0.24, 1.55, hz), (0.24, 1.55, hz), 0.05, 0.05)
    if plate:
        _weight_arm(m, (0, 0.33, -0.42), 0.42)
        m.params["weightArmRatio"] = 0.8
    else:
        travel, _ = A.stack_tower(m, 0, -0.90, 1, "stack", height=1.55, plates=14, part="stack_tower")
        m.sweep([(0.15, 0.06, 0.30), (0.36, 0.06, 0.30), (0.36, 0.06, -0.78), (0, 0.10, -0.78)], 0.004, "mat_cable", None, 8)
        m.params["stackTravel"] = travel
        m.params["stackPerRad"] = 0.16
    m.params.update({"plateTopY": STAND_PLATE_TOP, "footX": STAND_FOOT_X, "padY": STAND_PAD_Y})
    return m


def standing_hip_abductor():
    return _standing_hip_abductor("standing-hip-abductor", "Standing Hip Abductor (Pin-Loaded)", plate=False)


def standing_hip_abductor_plate():
    return _standing_hip_abductor("standing-hip-abductor-plate", "Standing Hip Abductor (Plate-Loaded)", plate=True)


# ---------------------------------------------------------------------------
# 3D hip abductor
# ---------------------------------------------------------------------------

AB3D_SEAT_TOP = 0.60
AB3D_HIP_Y = AB3D_SEAT_TOP + HIP_ABOVE_SEAT
# Where the left arm's axle meets the floor plate, in front of the hanging feet. The axis runs from there through the
# left hip joint, so the leg turns with the pad as one piece: knees out 37° and 10° down after a 57° turn, the feet
# drifting in to 0.05 m of the midline (scripts in the doc).
AB3D_HUB = Vector((0.15, 0.10, 0.62))


def hip_abductor_3d():
    m = Machine(
        "hip-abductor-3d",
        "3D Hip Abductor",
        facing="Lifter sits facing +Z, hips belted, back on the backrest, knees bent 90° and feet hanging, outer shins against the lower-leg pads.",
        notes=(
            "`arm_L/R` turn about tilted axles from the floor in front of the feet up through the seated lifter's hip "
            "joints; a positive turn about each pivot's axis swings its pad out and down. `weight_arm` carries the plate "
            "horns behind the seat and lifts with the arms. `backrest` reclines about its hinge."
        ),
    )
    hip_l = Vector((HIP_X, AB3D_HIP_Y, 0.0))
    rear_z = -0.62
    A.floor_beam_z(m, 0, rear_z, 0.80, w=0.09)
    m.beam((-0.32, 0.042, rear_z), (0.32, 0.042, rear_z), 0.07, 0.06)
    m.beam((-0.32, 0.042, 0.80), (0.32, 0.042, 0.80), 0.07, 0.06)
    for x in (0.32, -0.32):
        A.floor_foot(m, x, rear_z, 0.07, 0.08)
        A.floor_foot(m, x, 0.80, 0.07, 0.08)
    m.beam((0, 0.07, 0.0), (0, AB3D_SEAT_TOP - 0.09, 0.0), 0.09, 0.09, up=(0, 0, 1), part="seat_post")
    m.beam((0, 0.07, -0.30), (0, AB3D_SEAT_TOP - 0.05, -0.30), 0.08, 0.08, up=(0, 0, 1), part="rear_post")
    m.beam((0, AB3D_SEAT_TOP - 0.10, -0.30), (0, AB3D_SEAT_TOP - 0.10, 0.10), 0.07, 0.05)
    # A short seat: the thighs tip 10° down as they open, so its front edge stops under the upper thigh.
    _seat_pad(m, AB3D_SEAT_TOP, -0.16, 0.13, width=0.38)
    m.box((0, AB3D_SEAT_TOP - 0.09, -0.02), (0.30, 0.03, 0.24), "mat_frame", bevel=0.004)
    _backrest(m, (0, AB3D_SEAT_TOP + 0.02, -0.125), 0.66, 0.38)
    m.beam((0, AB3D_SEAT_TOP - 0.05, -0.30), (0, AB3D_SEAT_TOP - 0.02, -0.22), 0.06, 0.05, up=(1, 0, 0))
    _side_handles(m, 0.26, AB3D_SEAT_TOP + HANDLE_ABOVE_SEAT, -0.22, -0.02, -0.30)
    # Lap belt: its two ends hang from the seat's sides behind the hip joints, where the thighs don't sweep as they
    # open and drop; the buckle closes over `pelvisFront` (`points.belt_*`).
    for sx, tag in SIDES:
        a = Vector((sx * 0.20, AB3D_SEAT_TOP - 0.03, -0.07))
        m.box(a + Vector((0, -0.01, 0)), (0.02, 0.04, 0.05), "mat_frame", bevel=0.003)
        m.box(a + Vector((sx * 0.012, 0.06, 0)), (0.006, 0.12, 0.045), "mat_rubber", bevel=0.0015)
        m.point(f"belt_{tag}", a + Vector((0, 0.03, 0)))
    m.point("belt_buckle", (0, AB3D_HIP_Y - 0.02, 0.12))
    m.beam((-0.20, AB3D_SEAT_TOP - 0.05, -0.07), (0.20, AB3D_SEAT_TOP - 0.05, -0.07), 0.03, 0.03)

    knee = hip_l + Vector((0, 0, THIGH))
    pad_size = (0.05, 0.24, 0.13)
    pad_c = knee + Vector((0.054 + pad_size[0] / 2, -0.14, 0))
    for sx, tag in SIDES:
        arm = f"arm_{tag}"
        hub = Vector((sx * AB3D_HUB.x, AB3D_HUB.y, AB3D_HUB.z))
        hip = Vector((sx * hip_l.x, hip_l.y, hip_l.z))
        # Mirrored axes, so a positive turn opens either pad: up the axle on the left, down it on the right.
        axis = (hip - hub).normalized() * sx
        m.node(arm, hub)
        # Floor bracket and a stub axle pointing up the tilted axis.
        m.box((hub.x, 0.035, hub.z + 0.02), (0.12, 0.035, 0.16), "mat_frame", bevel=0.004)
        up_axis = axis * sx
        m.beam((hub.x, 0.05, hub.z), hub - up_axis * 0.03, 0.05, 0.05, up=(1, 0, 0))
        m.disc(hub, up_axis, 0.045, 0.05, "mat_frame", arm, 28, chamfer=0.004)
        m.disc(hub + up_axis * 0.03, up_axis, 0.02, 0.01, "mat_accent", arm, 18)
        m.tube(hub - up_axis * 0.04, hub + up_axis * 0.04, 0.015, "mat_chrome", None, 12)
        pc = Vector((sx * pad_c.x, pad_c.y, pad_c.z))
        strut_x = sx * (pad_c.x + pad_size[0] / 2 + 0.03)
        p1 = Vector((sx * 0.25, 0.13, hub.z - 0.02))
        p2 = Vector((strut_x, pc.y - 0.05, pc.z + 0.03))
        m.beam(hub, p1, 0.045, 0.045, node=arm, up=(0, 1, 0))
        m.beam(p1, p2, 0.045, 0.045, node=arm, up=(1, 0, 0))
        m.beam(p2, Vector((strut_x, pc.y + 0.08, pc.z)), 0.04, 0.04, node=arm, up=(1, 0, 0))
        m.beam(Vector((strut_x, pc.y, pc.z)), pc + Vector((sx * pad_size[0] / 2, 0, 0)), 0.035, 0.035, node=arm)
        m.box(pc + Vector((sx * (pad_size[0] / 2 + 0.004), 0, 0)), (0.008, pad_size[1] - 0.03, pad_size[2] - 0.03), "mat_frame", node=arm, bevel=0.002)
        m.pad(pc, pad_size, node=arm, part=f"shin_pad_{tag}", radius=0.02)
        m.surface(f"shin_pad_{tag}", pc - Vector((sx * pad_size[0] / 2, 0, 0)), (-sx, 0, 0), (0, 1, 0), node=arm)
        m.pivot(arm, hub, axis, -4, 62, node=arm)
    _weight_arm(m, (0, 0.30, -0.52), 0.40)
    m.sweep([(0.15, 0.06, 0.55), (0.10, 0.06, 0.0), (0.0, 0.20, -0.52)], 0.008, "mat_chrome", None, 8)
    m.params.update(
        {
            "seatTopY": AB3D_SEAT_TOP,
            "hipY": AB3D_HIP_Y,
            "hipX": HIP_X,
            "weightArmRatio": 0.5,
        }
    )
    return m


# ---------------------------------------------------------------------------
# Reverse hypers
# ---------------------------------------------------------------------------

# One table for all three. Pad top 1.15 m: Rogue Z Hyper 45 in (1.14) and Gym Gear's lever model 1.153 overall; the
# Westside Scout's 1.18 is the tall end. The pad runs from its rear edge at z = 0 to z = 0.55 (the Scout's depth): the
# Rogue's 0.61 puts the prone lifter's face 3.5 cm into its front edge.
RH_PAD_TOP = 1.15
RH_PAD_DEPTH = 0.55
RH_PAD_W = 0.70
# The prone lifter's hip joints, with the tops of the hip bones (`pelvisFront`, 0.11 m in front of and 0.02 m above the
# hip line in the pelvis's frame) on the pad 0.03 m behind its rear edge: any closer and the hanging thighs press 3-4 cm
# into the edge (the dossier allows the hip bones up to 0.04 m behind it).
RH_HIP_Y = RH_PAD_TOP + 0.11
RH_HIP_Z = -0.05


def _rh_table(m, leg_x, base_x, steps=True):
    """Pad, its frame and legs, front handles. `leg_x` is where the legs meet the pad frame, `base_x` the floor."""
    pt, pd = RH_PAD_TOP, RH_PAD_DEPTH
    m.pad((0, pt - 0.04, pd / 2), (RH_PAD_W, 0.08, pd), part="pad", radius=0.03)
    m.box((0, pt - 0.087, pd / 2 + 0.03), (RH_PAD_W - 0.06, 0.014, pd - 0.12), "mat_frame", bevel=0.003)
    m.surface("pad", (0, pt, pd / 2), (0, 1, 0), (0, 0, 1))
    m.surface("pad_edge", (0, pt, 0.0), (0, 1, 0), (0, 0, 1))
    fy = pt - 0.11
    # The rear cross member sits 0.14 under the pad: at its edge it would push the hanging thighs 20° back.
    for z in (0.14, pd - 0.04):
        m.beam((-leg_x, fy, z), (leg_x, fy, z), 0.06, 0.05)
    for sx in (1, -1):
        m.beam((sx * leg_x, fy, 0.0), (sx * leg_x, fy, pd), 0.06, 0.05)
    for sx, tag in SIDES:
        m.beam((sx * leg_x, fy, 0.02), (sx * base_x, 0.07, -0.42), 0.07, 0.07, up=(0, 0, 1), part=f"rear_leg_{tag}")
        m.beam((sx * leg_x, fy, pd - 0.02), (sx * base_x, 0.07, pd + 0.40), 0.07, 0.07, up=(0, 0, 1), part=f"front_leg_{tag}")
        A.floor_beam_z(m, sx * base_x, -0.48, pd + 0.62, w=0.08)
    m.beam((-base_x, 0.042, -0.48), (base_x, 0.042, -0.48), 0.07, 0.06)
    m.beam((-base_x, 0.042, pd + 0.62), (base_x, 0.042, pd + 0.62), 0.07, 0.06)
    # Front handles: grips tilted 30° forward of vertical, reached with nearly straight elbows from the prone
    # shoulders (0.47 m in front of the pad's rear edge); the near prongs at the pad's corners for a bent-arm hold.
    # 0.51 m ahead of and 0.29 m below the prone shoulders: elbows bent about 20°.
    hz, hy = 0.98, 0.98
    tilt = math.radians(30)
    along = Vector((0, math.cos(tilt), math.sin(tilt)))
    for sx, tag in SIDES:
        x = sx * 0.22
        c = Vector((x, hy, hz))
        g0 = c - along * 0.08
        g1 = c + along * 0.08
        foot = Vector((x, 0.07, pd + 0.58))
        m.beam(foot, g0 - along * 0.02, 0.045, 0.045, up=(1, 0, 0), part=f"handle_post_{tag}")
        m.tube(g0 - along * 0.02, g1, 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.disc(g1 + along * 0.006, along, 0.022, 0.012, "mat_rubber", None, 18)
        m.handle(f"handle_{tag}", c, along, (-sx, 0, 0), 0.016, 0.16, "neutral")
        near = Vector((sx * 0.30, pt + 0.09, pd + 0.03))
        m.beam(Vector((sx * 0.30, fy, pd + 0.03)), near - Vector((0, 0.07, 0)), 0.035, 0.035, up=(0, 0, 1))
        m.tube(near - Vector((0, 0.08, 0)), near + Vector((0, 0.07, 0)), 0.016, "mat_grip", None, 18, chamfer=0.003)
        m.disc(near + Vector((0, 0.076, 0)), (0, 1, 0), 0.022, 0.012, "mat_rubber", None, 18)
        m.handle(f"handle_near_{tag}", near, (0, 1, 0), (-sx, 0, 0), 0.016, 0.14, "neutral")
    m.beam((-0.22, 0.07, pd + 0.58), (0.22, 0.07, pd + 0.58), 0.05, 0.05)
    if steps:
        # A step to climb on, low between the front legs.
        m.beam((-base_x, 0.32, pd + 0.30), (base_x, 0.32, pd + 0.30), 0.05, 0.05)
        m.box((0, 0.352, pd + 0.30), (0.40, 0.012, 0.11), "mat_tread", bevel=0.002)
    m.params.update({"padTopY": RH_PAD_TOP, "padDepth": RH_PAD_DEPTH, "hipY": RH_HIP_Y, "hipZ": RH_HIP_Z})


# Center pendulum: the swing arm hangs from under the pad, in front of the hanging legs; the strap is a loop hinged at
# the arm's foot that reaches back round both lower legs to a padded round bar behind them. Two links let the loop stay
# on the legs through the whole arc although the arm's pivot sits 0.28 m below the hips; the bar is round because the
# loop meets the legs at up to 50° from square near the top, where a flat band's edge digs in.
RH_PIVOT = Vector((0, 0.98, 0.10))
RH_ARM = 0.62
RH_STRAP = 0.45
RH_STRAP_R = 0.035
RH_STRAP_LEN = 0.36


def reverse_hyper():
    m = Machine(
        "reverse-hyper",
        "Reverse Hyper (Center Pendulum)",
        facing="Lifter lies prone on the pad, head toward +Z, the tops of the hip bones on its rear edge (z = 0), legs hanging through the strap, hands on the front handles.",
        notes=(
            "`pendulum` swings about X under the pad; positive X rotation swings its foot back (-Z) and up. `strap` is the "
            "leg loop hinged at the pendulum's foot (`pivots.strap`), bound pointing straight back; the factory solves "
            "both from where the loop meets the legs."
        ),
    )
    _rh_table(m, 0.33, 0.55)
    # Foot rails along each side for the free leg of a single-leg rep (catalog: "rest its foot on one of these steps").
    for sx, tag in SIDES:
        x = sx * 0.50
        m.beam((sx * 0.43, 0.55, -0.25), (x, 0.55, -0.25), 0.04, 0.04)
        m.beam((sx * 0.47, 0.55, 0.75), (x, 0.55, 0.75), 0.04, 0.04)
        m.tube((x, 0.55, -0.27), (x, 0.55, 0.77), 0.022, "mat_frame", None, 16)
        m.box((x, 0.575, 0.15), (0.10, 0.012, 0.36), "mat_tread", bevel=0.002, part=f"step_{tag}")
        m.surface(f"step_{tag}", (x, 0.581, 0.15), (0, 1, 0), (0, 0, 1))
    p = RH_PIVOT
    m.box((0, (RH_PAD_TOP - 0.115 + p.y + 0.04) / 2, p.z), (0.12, RH_PAD_TOP - 0.115 - p.y - 0.04 + 0.02, 0.06), "mat_frame", bevel=0.004)
    m.node("pendulum", p)
    _axle_hub(m, "pendulum", p, (1, 0, 0), r=0.045, thick=0.07, stub=0.04)
    pin = p + Vector((0, -RH_ARM, 0))
    m.beam(p, pin, 0.06, 0.05, node="pendulum", up=(1, 0, 0))
    # Plate sleeves either side of the arm's foot (Rogue: 10.5 in sleeves), collars clear of the legs.
    m.box(pin, (0.40, 0.06, 0.06), "mat_frame", node="pendulum", bevel=0.006)
    for sx, tag in SIDES:
        _horn(m, "pendulum", pin + Vector((sx * 0.20, 0, 0)), (sx, 0, 0), tag, length=0.22)
    m.pivot("pendulum", p, (1, 0, 0), -40, 110, node="pendulum")
    m.node("strap", pin, parent="pendulum")
    m.tube(pin - Vector((0.20, 0, 0)), pin + Vector((0.20, 0, 0)), 0.012, "mat_chrome", "strap", 12)
    # The loop: two side straps back from the pin, inside the plate sleeves and clear of the feet, to the padded bar.
    bar = pin + Vector((0, 0, -RH_STRAP))
    half = RH_STRAP_LEN / 2
    for sx in (1, -1):
        m.box(Vector((sx * (half + 0.006), pin.y, pin.z - RH_STRAP / 2)), (0.008, 0.045, RH_STRAP + 0.03), "mat_rubber", node="strap", bevel=0.002)
    m.tube(bar - Vector((half + 0.012, 0, 0)), bar + Vector((half + 0.012, 0, 0)), 0.01, "mat_chrome", "strap", 12)
    r = RH_STRAP_R
    m.revolve(bar - Vector((half, 0, 0)), (1, 0, 0), [(0, 0), (r - 0.008, 0), (r, 0.01), (r, 2 * half - 0.01), (r - 0.008, 2 * half), (0, 2 * half)], "mat_pad", "strap", 24)
    m.collider("strap", "capsule", (r, 2 * half - 2 * r, 0), bar, mat="mat_pad", node="strap")
    # The bar's face toward the pendulum (+Z at bind), which meets the backs of the lower legs; `strap_axis` is the
    # point the factory's strap solve places.
    m.surface("strap", bar + Vector((0, 0, r)), (0, 0, 1), (0, 1, 0), node="strap")
    m.point("strap_axis", bar, node="strap")
    m.pivot("strap", pin, (1, 0, 0), -120, 120, node="strap")
    m.params.update({"pendulumArm": RH_ARM, "strapLength": RH_STRAP, "strapRadius": RH_STRAP_R})
    return m


# Roller lever: the axle on the prone hip joints' line, so the roller stays where it was set on the legs.
RH_ROLLER_R = 0.05
RH_ROLLER_ARM = 0.78


def _rh_roller_lever(m, sides, roller_x0, roller_x1, lever_x):
    pivot = Vector((0, RH_HIP_Y, RH_HIP_Z))
    m.node("lever", pivot)
    for sx in sides:
        hub = Vector((sx * lever_x, pivot.y, pivot.z))
        # Riser from the rear leg's top to the axle, then the axle out to the hub.
        m.beam((sx * 0.33, RH_PAD_TOP - 0.11, 0.0), (sx * 0.33, pivot.y + 0.05, pivot.z), 0.06, 0.06, up=(1, 0, 0))
        m.tube((sx * 0.30, pivot.y, pivot.z), (sx * (lever_x + 0.05), pivot.y, pivot.z), 0.018, "mat_chrome", None, 14)
        m.disc(hub, (1, 0, 0), 0.06, 0.05, "mat_frame", "lever", 28, chamfer=0.005)
        m.disc(hub + Vector((sx * 0.03, 0, 0)), (1, 0, 0), 0.025, 0.012, "mat_accent", "lever", 20)
        m.beam(hub, hub + Vector((0, -(RH_ROLLER_ARM + 0.10), 0)), 0.06, 0.04, node="lever", up=(1, 0, 0))
    # The roller rides a carriage on the arm, set "slightly above your heels" (`rails.roller`).
    rc = pivot + Vector((0, -RH_ROLLER_ARM, -(0.05 + RH_ROLLER_R)))
    m.node("roller", rc, parent="lever")
    for sx in sides:
        m.box(Vector((sx * lever_x, rc.y, pivot.z)), (0.08, 0.10, 0.07), "mat_frame", node="roller", bevel=0.006)
        m.beam(Vector((sx * lever_x, rc.y, pivot.z)), Vector((sx * lever_x, rc.y, rc.z)), 0.04, 0.04, node="roller")
        A.pop_pin(m, Vector((sx * (lever_x + 0.04), rc.y, pivot.z)), (sx, 0, 0), node="roller")
    lo = min(roller_x0, roller_x1)
    hi = max(roller_x0, roller_x1)
    shaft_lo = min(lo, *(sx * lever_x for sx in sides))
    shaft_hi = max(hi, *(sx * lever_x for sx in sides))
    m.tube(Vector((shaft_lo, rc.y, rc.z)), Vector((shaft_hi, rc.y, rc.z)), 0.016, "mat_chrome", "roller", 14)
    length = hi - lo
    m.revolve(
        Vector((lo, rc.y, rc.z)),
        (1, 0, 0),
        [(0, 0), (RH_ROLLER_R - 0.008, 0), (RH_ROLLER_R, 0.01), (RH_ROLLER_R, length - 0.01), (RH_ROLLER_R - 0.008, length), (0, length)],
        "mat_pad",
        "roller",
        28,
    )
    m.collider("roller", "capsule", (RH_ROLLER_R, length - 2 * RH_ROLLER_R, 0), Vector(((lo + hi) / 2, rc.y, rc.z)), mat="mat_pad", node="roller")
    # The roller's face toward the legs at bind (+Z): the backs of the hanging lower legs.
    m.surface("roller", Vector(((lo + hi) / 2, rc.y, rc.z + RH_ROLLER_R)), (0, 0, 1), (0, 1, 0), node="roller")
    m.rail("roller", rc, (0, -1, 0), -0.10, 0.10, node="roller")
    # Swinging the roller back and up is a positive turn about +X; the stopper holds it 10° forward of plumb.
    m.pivot("lever", pivot, (1, 0, 0), -10, 100, node="lever")
    stop_x = sides[0] * lever_x
    stop = pivot + Vector((stop_x, 0, 0)) + Vector((0, -0.30 * math.cos(math.radians(10)) - 0.035, 0.30 * math.sin(math.radians(10)) + 0.035))
    stop.x = sides[0] * (lever_x - 0.06)
    m.box(stop, (0.05, 0.04, 0.04), "mat_rubber", bevel=0.004)
    m.point("stop_lever", stop)
    m.beam(Vector((sides[0] * 0.33, stop.y, stop.z)), stop, 0.04, 0.04)
    m.params.update({"rollerArm": RH_ROLLER_ARM, "rollerRadius": RH_ROLLER_R})
    return pivot


def reverse_hyper_lever():
    m = Machine(
        "reverse-hyper-lever",
        "Reverse Hyper (Side Plate-Loaded Lever)",
        facing="Lifter lies prone on the pad, head toward +Z, the tops of the hip bones on its rear edge (z = 0), the backs of the lower legs against the roller, hands on the front handles.",
        notes=(
            "`lever` turns about X on the prone hip joints' line, on the lifter's left (+X): positive X rotation swings the "
            "roller back and up. `roller` slides along the arm (`rails.roller`). One plate horn points out from the arm."
        ),
    )
    _rh_table(m, 0.33, 0.33)
    lever_x = 0.45
    pivot = _rh_roller_lever(m, (1,), -0.21, 0.21, lever_x)
    _horn(m, "lever", Vector((lever_x + 0.03, pivot.y - 0.45, pivot.z)), (1, 0, 0), "L", length=0.24)
    m.params["asymmetric"] = "The lever, its horn and the roller's carrier sit on the lifter's left; x = 0 is the pad's midline."
    return m


def reverse_hyper_pin():
    m = Machine(
        "reverse-hyper-pin",
        "Reverse Hyper (Pin-Loaded)",
        facing="Lifter lies prone on the pad, head toward +Z, the tops of the hip bones on its rear edge (z = 0), the backs of the lower legs against the roller, hands on the front handles.",
        notes=(
            "`lever` turns about X on the prone hip joints' line, carried on both sides: positive X rotation swings the "
            "roller back and up and turns the cam on the right that lifts `stack` behind the machine."
        ),
    )
    _rh_table(m, 0.33, 0.33)
    lever_x = 0.45
    pivot = _rh_roller_lever(m, (1, -1), -0.21, 0.21, lever_x)
    cam_c = Vector((-(lever_x + 0.06), pivot.y, pivot.z))
    m.revolve(cam_c, (1, 0, 0), [(0, -0.015), (0.13, -0.015), (0.14, -0.005), (0.14, 0.005), (0.13, 0.015), (0, 0.015)], "mat_frame", "lever", 32)
    m.disc(cam_c + Vector((-0.02, 0, 0)), (1, 0, 0), 0.04, 0.01, "mat_accent", "lever", 20)
    travel, _ = A.stack_tower(m, 0, -1.30, 1, "stack", height=1.45, plates=14, part="stack_tower")
    m.beam((-0.33, 0.07, -0.48), (-0.33, 0.07, -1.18), 0.07, 0.06)
    m.sweep([(cam_c.x, pivot.y + 0.14, pivot.z), (cam_c.x, pivot.y + 0.16, -0.60), (-0.10, 1.42, -1.25), (0, 1.40, -1.30)], 0.004, "mat_cable", None, 8)
    m.params.update({"stackTravel": travel, "stackPerRad": 0.14})
    return m


MACHINES = [
    hip_abductor_adductor,
    hip_abductor_adductor_plate,
    standing_hip_abductor,
    standing_hip_abductor_plate,
    hip_abductor_3d,
    reverse_hyper,
    reverse_hyper_lever,
    reverse_hyper_pin,
]
