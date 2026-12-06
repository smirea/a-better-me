"""Hip and glute machines: the multi-hip, standing and kneeling glute kickbacks, seated hip thrust machines, the Glute
Drive and the standing hip thrust.

Each machine is laid out round the library's one lifter (`src/body.ts`, hip joints 0.176 m apart): where the working
hip, the pelvis and the feet sit is written into `params` as the station the geometry was fitted to, and
`docs/machines/hip-glute-machines.md` gives the sources and the fit. Every pad a limb pushes rides a lever node with
identity rotation at its axle, so a TypeScript `rotOffset` about world X turns it; settings slide their node on a rail.
"""

import math

from mathutils import Vector

import assemblies as A
from lib import Machine, frame_quat, quat_from_to

SIDES = ((1, "L"), (-1, "R"))
PAD_R = 0.022


def _hub(m, node, center, r=0.06, width=0.04):
    """A lever's hub about world X: a frame disc on the node with an accent cap, turning on a static chrome axle."""
    c = Vector(center)
    m.disc(c, (1, 0, 0), r, width, "mat_frame", node, 28, chamfer=0.004)
    m.disc(c + Vector((width / 2 + 0.004, 0, 0)), (1, 0, 0), r * 0.45, 0.008, "mat_accent", node, 20)
    m.disc(c - Vector((width / 2 + 0.004, 0, 0)), (1, 0, 0), r * 0.45, 0.008, "mat_accent", node, 20)


def _roller(m, part, center, axis, r, length, node=None, shaft_from=None):
    """Upholstered roller of `length` along `axis` centred at `center`, on a chrome shaft, with a cylinder collider."""
    ax = Vector(axis).normalized()
    c = Vector(center)
    start = c - ax * (length / 2)
    m.revolve(start, ax, [(0, 0), (r - 0.008, 0), (r, 0.012), (r, length - 0.012), (r - 0.008, length), (0, length)], "mat_pad", node, 28)
    a = Vector(shaft_from) if shaft_from is not None else start - ax * 0.02
    m.tube(a, c + ax * (length / 2 + 0.012), 0.014, "mat_chrome", node, 14)
    m.collider(part, "cylinder", (r, length, 0), c, quat_from_to((1, 0, 0), ax), "mat_pad", node)


def _grip(m, name, a, b, palm, node=None, grip="neutral", r=0.016, cap=True):
    """A rubber grip from `a` to `b` with an end cap past `b`, and its handle anchor."""
    a, b = Vector(a), Vector(b)
    axis = (b - a).normalized()
    m.tube(a, b, r, "mat_grip", node, 18, chamfer=0.003)
    if cap:
        m.disc(b + axis * 0.006, axis, r + 0.007, 0.012, "mat_rubber", node, 18)
    m.handle(name, (a + b) / 2, axis, palm, r, (b - a).length, grip, node=node)


def _horn(m, node, base, out, tag, length=0.24, collar=0.0):
    """Plate horn along `out`: a collar `collar` out along the sleeve to stop the plates, then a 50 mm sleeve;
    `horn_<tag>`/`hornTip_<tag>` points."""
    d = Vector(out).normalized()
    b = Vector(base)
    m.disc(b + d * (collar + 0.006), d, 0.05, 0.012, "mat_chrome", node, 24, chamfer=0.002)
    m.tube(b + d * 0.012, b + d * length, 0.0245, "mat_chrome", node, 20, chamfer=0.003)
    m.point(f"horn_{tag}", b + d * (collar + 0.014), node=node)
    m.point(f"hornTip_{tag}", b + d * length, node=node)


def _tread(m, center, size, node=None, part=None, skirt=0.05):
    """A treaded standing platform: tread skin on a steel tray, its top at `center.y`."""
    c = Vector(center)
    m.box(c - Vector((0, 0.006, 0)), (size[0] - 0.01, 0.012, size[1] - 0.01), "mat_tread", node=node, bevel=0.003, part=part)
    m.box(c - Vector((0, 0.012 + skirt / 2, 0)), (size[0], skirt, size[1]), "mat_frame", node=node, bevel=0.006)


def _pad(m, face_center, normal, up, size, node=None, part=None, thick=0.07):
    """Upholstered pad whose contact face is centred at `face_center` facing `normal`, `size` = (across X, along `up`).

    No steel backing board: the skin validator reads a body sunk into a pad with a board flush behind it as sunk into
    the board, at the board's smaller allowance.
    """
    n = Vector(normal).normalized()
    u = Vector(up).normalized()
    c = Vector(face_center)
    m.pad(c - n * (thick / 2), (size[0], thick, size[1]), node=node, rot=frame_quat(u, n), part=part)
    return c - n * thick


# ---------------------------------------------------------------------------
# Multi-hip
# ---------------------------------------------------------------------------


def multi_hip():
    m = Machine(
        "multi-hip",
        "Multi-Hip Machine",
        facing=(
            "Three stations on one platform, the right (working) hip on the hub's axle each time: flexion and extension "
            "stand side-on facing +Z, pelvis at x = 0; abduction stands back to the tower facing +X, pelvis at "
            "(-0.088, z -0.088); adduction faces the tower (-X), pelvis at (-0.088, z +0.088)."
        ),
        notes=(
            "`arm` turns about world X at the hub; positive X rotation swings the roller from under the hub toward -Z. "
            "`roller` slides along the arm (rail `roller`, 0.25-0.45 m from the hub); `platform` rises on its rail."
        ),
    )
    plat_top = 0.15
    hub_y = plat_top + 0.935
    # The roller's inner end sits 0.13 m outside the working hip joint at the primary station (Cybex: hub face beside
    # the greater trochanter); the arm and its hub stay outside that plane.
    xf = -0.088 - 0.13
    arm_x = xf - 0.025
    hub = Vector((arm_x, hub_y, 0.0))
    m.params.update(
        {
            "asymmetric": "The tower and hub stand on the lifter's right (-X); x = 0 is the lifter's midline at the flexion/extension station.",
            "platformTopY": plat_top,
            "hubY": hub_y,
            "rollerRadius": 0.05,
            "rollerLength": 0.21,
            "armLength": 0.40,
            "stationExtension": {"pelvis": [0.0, hub_y, 0.0], "facing": [0, 0, 1], "workingHip": [-0.088, hub_y, 0.0]},
            "stationAbduction": {"pelvis": [-0.088, hub_y, -0.088], "facing": [1, 0, 0], "workingHip": [-0.088, hub_y, 0.0]},
            "stationAdduction": {"pelvis": [-0.088, hub_y, 0.088], "facing": [-1, 0, 0], "workingHip": [-0.088, hub_y, 0.0]},
        }
    )

    # Tower with the stack, its +X face carrying the hub.
    travel, _ = A.stack_tower(m, -0.52, 0.0, 1, "stack", height=1.60, plates=12, part="stack_tower")
    m.params["stackTravel"] = travel
    face_x = -0.32
    m.box((face_x + 0.015, (0.42 + hub_y + 0.16) / 2, 0.0), (0.03, hub_y + 0.16 - 0.42, 0.22), "mat_frame", bevel=0.004, part="hub_plate")
    m.disc((face_x + 0.045, hub_y, 0.0), (1, 0, 0), 0.085, 0.03, "mat_frame", None, 28, chamfer=0.004)
    m.tube((face_x + 0.03, hub_y, 0.0), (xf + 0.004, hub_y, 0.0), 0.02, "mat_chrome", None, 14)
    m.sweep([(face_x + 0.03, hub_y + 0.09, 0.0), (face_x - 0.04, hub_y + 0.30, 0.0), (-0.52, 1.50, 0.0)], 0.004, "mat_cable", None, 8)
    m.point("hub", hub)

    # Lever arm hanging from the hub; the roller carriage slides along it.
    m.node("arm", hub)
    _hub(m, "arm", hub, r=0.07, width=0.03)
    m.beam(hub, hub - Vector((0, 0.53, 0)), 0.026, 0.07, node="arm", up=(0, 0, 1))
    m.revolve(hub - Vector((0, 0.53, 0)), (0, -1, 0), [(0.03, 0), (0.03, 0.01), (0, 0.016)], "mat_rubber", "arm", 14)
    m.pivot("arm", hub, (1, 0, 0), -120, 120, node="arm")
    rc = hub - Vector((0, 0.40, 0))
    m.node("roller", rc, parent="arm")
    m.box(rc, (0.05, 0.10, 0.10), "mat_frame", node="roller", bevel=0.006)
    A.pop_pin(m, rc + Vector((0, 0, 0.05)), (0, 0, 1), node="roller")
    roller_c = Vector((xf + 0.004 + 0.105, rc.y, 0.0))
    _roller(m, "roller", roller_c, (1, 0, 0), 0.05, 0.21, node="roller", shaft_from=rc)
    for name, s in (("roller_front", 1), ("roller_rear", -1)):
        m.surface(name, roller_c + Vector((0, 0, s * 0.05)), (0, 0, s), (0, -1, 0), node="roller")
    m.point("roller_center", roller_c, node="roller")
    # 0.25-0.45 m from the hub: a bent-knee extension sets it high on the thigh so the calf clears it.
    m.rail("roller", rc, (0, -1, 0), -0.15, 0.05, node="roller")

    # Platform on a rail: the lifter stands on it in every station.
    px0, px1, pz = -0.30, 0.33, 0.32
    pc = Vector(((px0 + px1) / 2, plat_top, 0.0))
    m.node("platform", pc)
    _tread(m, pc, (px1 - px0, 2 * pz), node="platform", part="platform")
    m.footplate("platform", pc, (0, 1, 0), (0, 0, 1), px1 - px0 - 0.02, -pz + 0.01, pz - 0.01, node="platform")
    m.rail("platform", pc, (0, 1, 0), -0.06, 0.10, node="platform")
    for z in (-0.26, 0.26):
        A.floor_beam_x(m, -0.66, 0.30, z)

    # Handlebar: along the tower's face (adduction grips), across the front (flexion/extension), down the far side
    # (abduction), on two posts.
    hy = 1.25
    bx, fz, rz, far_x = -0.29, 0.55, -0.40, 0.46
    m.sweep([(bx, hy, -0.30), (bx, hy, fz), (far_x, hy, fz), (far_x, hy, rz)], 0.017, "mat_frame", None, 14, fillet=0.08)
    m.box((bx, hy, -0.30), (0.05, 0.05, 0.03), "mat_frame", bevel=0.004)
    m.beam((face_x, hy, -0.30), (bx, hy, -0.30), 0.04, 0.04)
    m.beam((face_x, hy, 0.12), (bx, hy, 0.12), 0.04, 0.04)
    for z in (fz, rz):
        m.beam((far_x, 0.05, z), (far_x, hy - 0.02, z), 0.045, 0.045, up=(0, 0, 1))
    A.floor_beam_z(m, far_x, rz, fz, w=0.07)
    m.beam((face_x - 0.05, 0.042, fz), (far_x, 0.042, fz), 0.07, 0.06)
    gl = 0.14
    for tag, x in (("L", 0.20), ("R", -0.20)):
        _grip(m, f"front_{tag}", (x - gl / 2, hy, fz), (x + gl / 2, hy, fz), (0, -1, 0), grip="bar", r=0.02, cap=False)
    # Abduction faces +X (the lifter's left is -Z); adduction faces -X (the lifter's left is +Z). Grips a shoulder width apart round
    # each station's midline.
    for tag, z in (("L", -0.088 - 0.21), ("R", -0.088 + 0.21)):
        _grip(m, f"abduction_{tag}", (far_x, hy, z - gl / 2), (far_x, hy, z + gl / 2), (0, -1, 0), grip="bar", r=0.02, cap=False)
    for tag, z in (("L", 0.088 + 0.21), ("R", 0.088 - 0.21)):
        _grip(m, f"adduction_{tag}", (bx, hy, z - gl / 2), (bx, hy, z + gl / 2), (0, -1, 0), grip="bar", r=0.02, cap=False)
    return m


# ---------------------------------------------------------------------------
# Glute kickbacks: a pendulum arm hung beside the lifter, its foot bar or plate pushed back and up by the sole
# ---------------------------------------------------------------------------


def _kickback(mid, name, kneeling, plate):
    """Shared layout of the four kickback machines.

    The working hip `H` is where the lifter's right hip joint sits in the fitted posture (standing: trunk on the chest
    or forearm pad, stance knee soft; kneeling: left knee on its pad, thigh vertical). The arm's axle and length were
    searched so the sole stays on the bar or plate from the stretched start to the extended finish while it pushes
    nearly square to it (see the docs).
    """
    hx = -0.088
    if kneeling:
        knee_top = 0.48
        H = Vector((hx, knee_top + 0.055 + 0.436, 0.0))
        axle = H + (Vector((0, 0.76, 0.0)) if plate else Vector((0, 0.68, 0.16)))
        reach = 1.10 if plate else 1.07
    else:
        H = Vector((hx, 0.90 if plate else 0.93, 0.0))
        axle = H + (Vector((0, 0.40, -0.24)) if plate else Vector((0, 0.40, -0.10)))
        reach = 0.79 if plate else 0.89
    arm_x = -0.33
    axle.x = arm_x
    facing = (
        "Kneels facing +Z: left knee on the knee pad, chest on the torso pad, forearms on their pads, right sole on the "
        + ("foot plate." if plate else "foot bar.")
        if kneeling
        else "Stands facing +Z on the left foot, "
        + ("trunk on the low trunk pad, " if plate else "chest on the tilted chest pad, ")
        + ("right sole on the tall foot plate." if plate else "right sole on the foot bar.")
    )
    m = Machine(
        mid,
        name,
        facing=facing,
        notes=(
            "`arm` hangs from its axle beside the right hip; positive X rotation swings the foot "
            + ("plate" if plate else "bar")
            + " back (-Z) and up. The "
            + ("plate" if plate else "bar")
            + " slides along the arm (rail `foot`)."
        ),
    )
    m.params.update(
        {
            "asymmetric": "The arm hangs on the lifter's right (-X), the working side; x = 0 is the lifter's midline.",
            "workingHip": [H.x, H.y, H.z],
            "armReach": reach,
            "axle": [axle.x, axle.y, axle.z],
        }
    )

    # The arm, hanging straight down at bind, and what the sole pushes at `reach` from the axle.
    m.node("arm", axle)
    _hub(m, "arm", axle, r=0.065, width=0.04)
    m.tube(axle + Vector((-0.09, 0, 0)), axle + Vector((0.03, 0, 0)), 0.02, "mat_chrome", None, 14)
    arm_len = reach + (0.27 if plate else 0.12)
    m.beam(axle, axle - Vector((0, arm_len, 0)), 0.035, 0.065, node="arm", up=(0, 0, 1))
    m.revolve(axle - Vector((0, arm_len, 0)), (0, -1, 0), [(0.03, 0), (0.03, 0.01), (0, 0.016)], "mat_rubber", "arm", 14)
    m.pivot("arm", axle, (1, 0, 0), -30, 95 if kneeling else 80, node="arm")
    fc = axle - Vector((0, reach, 0))
    m.node("foot", fc, parent="arm")
    m.box(fc + Vector((0, 0, -0.005)), (0.055, 0.11, 0.085), "mat_frame", node="foot", bevel=0.006)
    A.pop_pin(m, fc + Vector((-0.0275, 0, 0)), (-1, 0, 0), node="foot")
    m.rail("foot", fc, (0, -1, 0), -0.10, 0.10, node="foot")
    inner = -0.02
    if plate:
        # Tall plate the whole sole pushes, its face square to the arm's swing (+Z at bind), 0.35 m along the arm.
        face_z = axle.z + 0.06
        pc = Vector(((arm_x + 0.03 + inner) / 2, fc.y, face_z))
        w = inner - (arm_x + 0.03)
        m.box(pc - Vector((0, 0, 0.015)), (w, 0.35, 0.03), "mat_frame", node="foot", bevel=0.005, part="foot_plate")
        m.box(pc + Vector((0, 0, 0.0035)), (w - 0.03, 0.32, 0.007), "mat_tread", node="foot", bevel=0.002)
        m.beam(fc + Vector((0.02, 0, 0)), Vector((arm_x + 0.035, fc.y, face_z - 0.03)), 0.03, 0.05, node="foot")
        m.footplate("foot_plate", pc + Vector((0, -0.175, 0.007)), (0, 0, 1), (0, 1, 0), w - 0.03, 0.0, 0.35, node="foot")
        m.surface("foot_contact", pc + Vector((0, 0, 0.007)), (0, 0, 1), (0, -1, 0), node="foot")
        _horn(m, "arm", axle - Vector((0.02, reach - 0.24, 0)), (-1, 0, 0), "R", length=0.26)
    else:
        # Padded foot bar under the sole, running inward from the arm past the working foot.
        bc = Vector(((arm_x + 0.03 + inner) / 2, fc.y, fc.z + 0.01))
        _roller(m, "foot_bar", bc, (1, 0, 0), 0.032, inner - (arm_x + 0.03), node="foot", shaft_from=fc)
        m.surface("foot_bar", bc + Vector((0, 0, 0.032)), (0, 0, 1), (0, -1, 0), node="foot")
        m.point("foot_bar_axis", bc, node="foot")

    # Pin models lift a stack in a tower in front; plate models stand on an open frame.
    # The kneeling lifter's head and hands reach to z = 1.0 over the forearm pads; the front frame stands clear of them.
    front_z = 1.30 if kneeling else 0.98
    beam_y = axle.y + 0.10
    rail_x = -0.43
    if not plate:
        travel, top = A.stack_tower(m, 0.0, front_z, -1, "stack", height=max(1.62, beam_y + 0.12), plates=12, part="stack_tower")
        m.params["stackTravel"] = travel
        m.sweep([axle + Vector((-0.03, 0.07, 0)), (rail_x + 0.03, beam_y - 0.03, axle.z), (rail_x + 0.03, beam_y - 0.03, front_z), (0.0, beam_y - 0.03, front_z)], 0.004, "mat_cable", None, 8)
        tower_front = front_z - 0.15
    else:
        tower_front = front_z
        for sx in (1, -1):
            m.beam((sx * 0.30, 0.05, front_z), (sx * 0.30, beam_y + 0.02, front_z), 0.07, 0.07, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((-0.30, beam_y, front_z), (0.30, beam_y, front_z), 0.07, 0.07)
        A.floor_beam_x(m, -0.36, 0.36, front_z)
    # Top beam out from the front frame over the lifter's right side to the axle, with a drop plate to it.
    m.beam((rail_x, beam_y, tower_front + (0.13 if not plate else 0.0)), (rail_x, beam_y, axle.z - 0.12), 0.07, 0.07, part="top_beam")
    if not plate:
        m.beam((rail_x, beam_y, front_z), (-0.20, beam_y, front_z), 0.07, 0.07)
    m.box((rail_x + 0.012, (axle.y + beam_y) / 2, axle.z), (0.045, beam_y - axle.y + 0.06, 0.11), "mat_frame", bevel=0.004)
    brace_z = tower_front - 0.30
    m.beam((rail_x, 0.06, brace_z), (rail_x, beam_y - 0.03, axle.z + 0.30), 0.06, 0.06, up=(1, 0, 0), part="brace")
    A.floor_beam_z(m, rail_x, brace_z - 0.05, front_z + 0.12, w=0.075)

    if kneeling:
        # Knee pad for the left (support) knee, slid sideways on its rail; the shin lies back along it.
        kc = Vector((0.088, knee_top, -0.10))
        m.node("knee_pad", kc)
        m.pad(kc - Vector((0, 0.035, 0)), (0.25, 0.07, 0.30), node="knee_pad", part="knee_pad")
        m.beam(kc - Vector((0, 0.07, 0)), (kc.x, 0.06, kc.z), 0.06, 0.06, node="knee_pad", up=(0, 0, 1))
        m.surface("knee_pad", kc, (0, 1, 0), (0, 0, 1), node="knee_pad")
        m.rail("knee_pad", kc, (1, 0, 0), -0.20, 0.06, node="knee_pad")
        A.floor_beam_x(m, -0.36, 0.30, kc.z)
        m.beam((kc.x, 0.05, kc.z), (kc.x, 0.05, front_z), 0.07, 0.05)
        # Torso pad under the chest, rising 12 degrees toward the head; the belly hangs free behind it.
        # Short enough to stay under the chest: a longer pad's rear end digs into the belly as the trunk dips.
        tilt = math.radians(15)
        tn = Vector((0, math.cos(tilt), -math.sin(tilt)))
        tu = Vector((0, math.sin(tilt), math.cos(tilt)))
        tc = Vector((0, 0.95, 0.47))
        back = _pad(m, tc, tn, tu, (0.26, 0.30), part="torso_pad")
        m.surface("torso_pad", tc, tn, tu)
        m.beam(back, (0, 0.06, tc.z + 0.05), 0.07, 0.07, up=(0, 0, 1), part="torso_post")
        # Forearm pads either side, a handle rising at the front end of each.
        for sx, tag in SIDES:
            fz0, fz1, fy = 0.55, 0.90, 0.80
            fpc = Vector((sx * 0.21, fy, (fz0 + fz1) / 2))
            m.pad(fpc - Vector((0, 0.03, 0)), (0.09, 0.06, fz1 - fz0), part=f"forearm_pad_{tag}")
            m.surface(f"forearm_pad_{tag}", fpc, (0, 1, 0), (0, 0, 1))
            m.beam((sx * 0.21, fy - 0.06, fpc.z), (sx * 0.21, 0.06, fpc.z), 0.05, 0.05, up=(0, 0, 1))
            # The fist closes round the grip at forearm height, so the grip's support stays below the hand.
            gz = fz1 + 0.07
            m.beam((sx * 0.21, fy - 0.075, gz + 0.02), (sx * 0.21, fy - 0.075, fpc.z), 0.04, 0.04)
            _grip(m, f"handle_{tag}", (sx * 0.21, fy - 0.03, gz), (sx * 0.21, fy + 0.13, gz), (-sx, 0, 0))
            m.beam((sx * 0.21, fy - 0.035, gz), (sx * 0.21, fy - 0.095, gz), 0.04, 0.04, up=(0, 0, 1))
        m.beam((-0.21, 0.06, 0.725), (0.21, 0.06, 0.725), 0.06, 0.05)
        m.beam((0, 0.06, kc.z), (0, 0.06, front_z), 0.07, 0.05)
        m.params.update({"kneePadTopY": knee_top, "torsoPadTilt": 15})
    elif not plate:
        # Chest pad tilted 45 degrees on a slide (rail `chest_pad`), with neutral handles beside it.
        tilt = math.radians(45)
        cn = Vector((0, math.sin(tilt), -math.cos(tilt)))
        cu = Vector((0, math.cos(tilt), math.sin(tilt)))
        cc = Vector((0, 1.13, 0.36))
        m.node("chest_pad", cc)
        back = _pad(m, cc, cn, cu, (0.30, 0.40), node="chest_pad", part="chest_pad")
        m.beam(back, (0, back.y, front_z - 0.12), 0.07, 0.07, node="chest_pad")
        m.surface("chest_pad", cc, cn, cu, node="chest_pad")
        m.rail("chest_pad", cc, cu, -0.15, 0.15, node="chest_pad")
        hz = 0.58
        m.beam((-0.25, 0.95, hz), (0.25, 0.95, hz), 0.05, 0.05)
        m.beam((0, 0.95, hz), (0, 0.95, front_z - 0.12), 0.06, 0.06)
        for sx, tag in SIDES:
            _grip(m, f"handle_{tag}", (sx * 0.25, 0.97, hz), (sx * 0.25, 1.13, hz), (-sx, 0, 0))
        m.params["chestPadTilt"] = 45
        A.floor_beam_x(m, -0.36, 0.36, front_z - 0.20)
    else:
        # Trunk pad 25 degrees off level under the chest of a lifter leaning 62 degrees, handles at its front end.
        tilt = math.radians(28)
        tn = Vector((0, math.cos(tilt), -math.sin(tilt)))
        tu = Vector((0, math.sin(tilt), math.cos(tilt)))
        tc = Vector((0, 0.975, 0.42)) + tu * 0.05
        back = _pad(m, tc, tn, tu, (0.30, 0.32), part="trunk_pad")
        m.surface("trunk_pad", tc, tn, tu)
        m.beam(back, (0, back.y - 0.05, front_z), 0.07, 0.07, part="trunk_arm")
        hz = 0.72
        m.beam((-0.24, 0.86, hz), (0.24, 0.86, hz), 0.05, 0.05)
        m.beam((0, 0.86, hz), (0, 0.86, front_z), 0.06, 0.06)
        for sx, tag in SIDES:
            _grip(m, f"handle_{tag}", (sx * 0.24, 0.88, hz), (sx * 0.24, 1.04, hz + 0.04), (-sx, 0, 0))
        m.params["trunkPadTilt"] = 28
    return m


def kickback_standing():
    return _kickback("kickback-standing", "Standing Glute Kickback (Pin-Loaded)", kneeling=False, plate=False)


def kickback_standing_plate():
    return _kickback("kickback-standing-plate", "Standing Glute Kickback (Plate-Loaded)", kneeling=False, plate=True)


def kickback_kneeling():
    return _kickback("kickback-kneeling", "Kneeling Glute Kickback (Pin-Loaded)", kneeling=True, plate=False)


def kickback_kneeling_plate():
    return _kickback("kickback-kneeling-plate", "Kneeling Glute Kickback (Plate-Loaded)", kneeling=True, plate=True)


# ---------------------------------------------------------------------------
# Seated hip thrust machines and the Glute Drive
# ---------------------------------------------------------------------------


def _thrust_frame(m, back_edge, back_len, back_slope_deg, foot_heel, foot_slope_deg, rail_z0, rail_z1, seat_top=None):
    """Back pad pivoting the upper back on its front edge, an inclined footplate, an optional seat, and the base."""
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.30, rail_z0, rail_z1, w=0.075)
    for z in (rail_z0 + 0.05, rail_z1 - 0.05):
        m.beam((-0.30, 0.042, z), (0.30, 0.042, z), 0.07, 0.06)
    # Back pad: a bench whose rounded front edge the shoulder blades turn on; it slides fore and aft (rail `back_pad`).
    be = Vector(back_edge)
    s = math.radians(back_slope_deg)
    along = Vector((0, math.sin(s), -math.cos(s)))
    normal = Vector((0, math.cos(s), math.sin(s)))
    m.node("back_pad", be)
    thick, bev = 0.08, 0.035
    center = be + along * (back_len / 2) - normal * (thick / 2)
    m.box(center, (0.45, thick, back_len), "mat_pad", node="back_pad", rot=frame_quat(along, normal), bevel=bev, segments=5, part="back_pad")
    m.surface("back_pad", be + along * (back_len / 2), normal, along, node="back_pad")
    edge_axis = be - normal * bev + along * bev
    ed = (normal - along).normalized()
    m.surface("back_edge", edge_axis + ed * bev, ed, along, node="back_pad")
    m.point("back_edge_axis", edge_axis, node="back_pad")
    m.params["backEdgeRadius"] = bev
    post_top = be + along * (back_len / 2) - normal * thick
    m.beam(post_top, (0, 0.30, post_top.z), 0.07, 0.07, node="back_pad", up=(0, 0, 1))
    m.beam((0, 0.072, post_top.z), (0, 0.36, post_top.z), 0.09, 0.09, up=(0, 0, 1), part="back_post")
    m.rail("back_pad", be, (0, 0, 1), -0.15, 0.15, node="back_pad")
    # Footplate rising toward the toes, the heels at `foot_heel`.
    fs = math.radians(foot_slope_deg)
    fn = Vector((0, math.cos(fs), -math.sin(fs)))
    fu = Vector((0, math.sin(fs), math.cos(fs)))
    heel = Vector(foot_heel)
    f0 = heel - fu * 0.14
    depth, width = 0.45, 0.55
    fcen = f0 + fu * (depth / 2)
    m.box(fcen - fn * 0.012, (width, 0.024, depth), "mat_frame", rot=frame_quat(fu, fn), bevel=0.004, part="footplate")
    m.box(fcen + fn * 0.0035, (width - 0.03, 0.007, depth - 0.03), "mat_tread", rot=frame_quat(fu, fn), bevel=0.002)
    m.footplate("footplate", f0, fn, fu, width - 0.03, 0.0, depth, None)
    for sx in (1, -1):
        lo = f0 - fn * 0.024
        hi = f0 + fu * depth - fn * 0.024
        m.beam((sx * 0.22, 0.07, lo.z + 0.03), (sx * 0.22, lo.y, lo.z + 0.03), 0.05, 0.05, up=(0, 0, 1))
        m.beam((sx * 0.22, 0.07, hi.z - 0.03), (sx * 0.22, hi.y - 0.01, hi.z - 0.03), 0.05, 0.05, up=(0, 0, 1))
    m.beam((-0.30, 0.07, f0.z + 0.03), (0.30, 0.07, f0.z + 0.03), 0.05, 0.05)
    m.beam((-0.30, 0.07, (f0 + fu * depth).z - 0.03), (0.30, 0.07, (f0 + fu * depth).z - 0.03), 0.05, 0.05)
    if seat_top is not None:
        sc = Vector((0, seat_top, 0.04))
        m.node("seat", sc)
        m.pad(sc - Vector((0, 0.035, 0)), (0.35, 0.07, 0.30), node="seat", part="seat_pad")
        m.beam(sc - Vector((0, 0.07, 0)), (0, seat_top - 0.30, sc.z), 0.052, 0.052, node="seat", up=(0, 0, 1))
        m.beam((0, 0.072, sc.z), (0, seat_top - 0.20, sc.z), 0.075, 0.075, up=(0, 0, 1), part="seat_post")
        A.pop_pin(m, (0, seat_top - 0.235, sc.z + 0.0375), (0, 0, 1))
        m.surface("seat", sc, (0, 1, 0), (0, 0, 1), node="seat")
        m.rail("seat", sc, (0, 1, 0), -0.08, 0.09, node="seat")
        for sx, tag in SIDES:
            m.beam((sx * 0.30, 0.07, sc.z - 0.10), (sx * 0.30, 0.36, sc.z - 0.10), 0.045, 0.045, up=(0, 0, 1))
            _grip(m, f"seat_{tag}", (sx * 0.30, 0.38, sc.z - 0.10), (sx * 0.30, 0.38, sc.z + 0.06), (-sx, 0, 0))
        m.params["seatTopY"] = seat_top
    m.params.update({"footSlope": foot_slope_deg, "backPadSlope": back_slope_deg})


def _hip_pad_lever(m, axle, pad_c, pad_n, plate, arm_x=0.30, horn_x=None, handles="pad"):
    """Two arms from axles at ±arm_x to a hip pad across the hip creases: flat on the pin model, a roller on the plate."""
    ax = Vector(axle)
    pc = Vector(pad_c)
    n = Vector(pad_n).normalized()
    m.node("lever", Vector((0, ax.y, ax.z)))
    for sx, tag in SIDES:
        a = Vector((sx * arm_x, ax.y, ax.z))
        _hub(m, "lever", a, r=0.06, width=0.04)
        m.tube(a + Vector((sx * 0.025, 0, 0)), a + Vector((sx * 0.07, 0, 0)), 0.02, "mat_chrome", None, 14)
        end = Vector((sx * arm_x, pc.y - n.y * 0.06, pc.z - n.z * 0.06))
        m.beam(a, end, 0.05, 0.06, node="lever", up=(1, 0, 0))
        m.beam(end, Vector((sx * 0.21, end.y, end.z)), 0.045, 0.045, node="lever")
    # The pad's up runs across the hip crease toward the knees.
    up = Vector((0, n.z, -n.y))
    if up.z < 0:
        up = -up
    if plate:
        _roller(m, "hip_pad", pc, (1, 0, 0), 0.07, 0.42, node="lever", shaft_from=(-arm_x, pc.y, pc.z))
        m.tube((0.21, pc.y, pc.z), (arm_x, pc.y, pc.z), 0.014, "mat_chrome", "lever", 14)
        m.surface("hip_pad", pc + n * 0.07, n, up, node="lever", radius=0.07)
        m.point("hip_pad_axis", pc, node="lever")
        m.params["hipPadRadius"] = 0.07
    else:
        back = _pad(m, pc + n * 0.06, n, up, (0.40, 0.16), node="lever", part="hip_pad", thick=0.06)
        m.beam(back, Vector((0.21, back.y, back.z)), 0.04, 0.04, node="lever")
        m.beam(back, Vector((-0.21, back.y, back.z)), 0.04, 0.04, node="lever")
        m.surface("hip_pad", pc + n * 0.06, n, up, node="lever")
    if horn_x is not None:
        for sx, tag in SIDES:
            base = Vector((sx * (arm_x + 0.03), pc.y - n.y * 0.06, pc.z - n.z * 0.06 + 0.10))
            m.beam(Vector((sx * arm_x, base.y, base.z - 0.10)), Vector((sx * arm_x, base.y, base.z)), 0.045, 0.045, node="lever")
            # The collar stands 7 cm out along the horn, so the plates clear the hand on the arm's grip beside them.
            _horn(m, "lever", base, (sx, 0, 0), tag, length=horn_x - arm_x - 0.03, collar=0.07)
    if handles == "pad":
        for sx, tag in SIDES:
            g = Vector((sx * (arm_x + 0.045), pc.y - n.y * 0.06 + 0.04, pc.z - n.z * 0.06))
            m.beam(Vector((sx * arm_x, g.y - 0.04, g.z)), Vector((sx * (arm_x + 0.045), g.y - 0.04, g.z)), 0.03, 0.03, node="lever")
            # The grip starts 8 cm over its stub so the fist round its middle clears the lever's steel.
            m.tube(g - Vector((0, 0.03, 0)), g + Vector((0, 0.045, 0)), 0.012, "mat_chrome", "lever", 14)
            _grip(m, f"pad_{tag}", g + Vector((0, 0.04, 0)), g + Vector((0, 0.20, 0.035)), (-sx, 0, 0), node="lever")
    return Vector((0, ax.y, ax.z))


def _thrust_body():
    """The fitted thrust at its bottom: pelvis just over the seat, trunk 28 degrees up, upper back on the pad edge."""
    return {"backEdge": (0, 0.52, -0.44), "heel": (0, 0.10, 0.39)}


# Bottom of the seated thrust (dossier: trunk 25-35 degrees up, buttocks just over the seat): the pelvis at (0.43, 0),
# its front 0.11 m out along the trunk's front axis (0, cos 28, sin 28). The pad sits on the hip creases there.
_THRUST_FRONT = Vector((0, math.cos(math.radians(28)), math.sin(math.radians(28))))
_THRUST_CREASE = Vector((0, 0.43, 0.0)) + Vector((0, math.sin(math.radians(28)), -math.cos(math.radians(28)))) * 0.02 + _THRUST_FRONT * 0.11


def _shoulder_axle(m, edge, x):
    """Axles 14 cm under the back pad's edge, so the pad's arc and the hips' arc about the shoulder blades share a centre."""
    axle = Vector(edge) - Vector((0, 0.14, 0))
    for sx in (1, -1):
        m.beam((sx * x, 0.06, axle.z), (sx * x, axle.y + 0.05, axle.z), 0.07, 0.07, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((sx * 0.30, 0.06, axle.z), (sx * x, 0.06, axle.z), 0.06, 0.05)
    return axle


def hip_thrust_machine():
    m = Machine(
        "hip-thrust-machine",
        "Hip Thrust Machine (Pin-Loaded)",
        facing="Lifter lies back facing +Z: shoulder blades on the back pad's front edge, buttocks over the seat, soles on the footplate, the hip pad across the hip creases.",
        notes=(
            "`lever` turns about world X at axles under the back pad's edge; negative X rotation lifts the hip pad (the "
            "factory's `thrustDeg` is positive up), and a cable from the lever's cam runs under the base to the stack "
            "behind the back pad. Settings: `seat` height, `back_pad` fore-aft."
        ),
    )
    b = _thrust_body()
    _thrust_frame(m, b["backEdge"], 0.25, 0, b["heel"], 15, -0.90, 0.80, seat_top=0.36)
    axle = _shoulder_axle(m, b["backEdge"], 0.40)
    pivot = _hip_pad_lever(m, axle, _THRUST_CREASE + _THRUST_FRONT * 0.07, -_THRUST_FRONT, plate=False, arm_x=0.34)
    # The pad drops 12 degrees below its bind (about 0.11 m) for the seat's lowest setting.
    m.pivot("lever", pivot, (1, 0, 0), -40, 12, node="lever")
    m.disc(axle + Vector((0.40 - 0.07, 0, 0)), (1, 0, 0), 0.09, 0.03, "mat_accent", "lever", 28)
    travel, _ = A.stack_tower(m, 0.0, -1.03, 1, "stack", height=1.40, plates=12, part="stack_tower")
    m.sweep([(0.33, axle.y - 0.09, axle.z), (0.33, 0.10, axle.z - 0.02), (0.20, 0.10, -0.80), (0.0, 0.10, -0.86), (0.0, 0.20, -1.0)], 0.004, "mat_cable", None, 8)
    m.params.update({"stackTravel": travel, "lifterBottom": {"pelvis": [0, 0.43, 0], "rootPitch": -62}, "lifterTop": {"pelvis": [0, 0.625, 0.0], "rootPitch": -90}})
    return m


def hip_thrust_machine_plate():
    m = Machine(
        "hip-thrust-machine-plate",
        "Hip Thrust Machine (Plate-Loaded)",
        facing="Lifter lies back facing +Z: shoulder blades on the back pad's front edge, buttocks over the seat, soles on the footplate, the roller across the hip creases.",
        notes=(
            "`lever` turns about world X at axles under the back pad's edge; negative X rotation lifts the roller (the "
            "factory's `thrustDeg` is positive up). The lever rests on its safety stops at bind; horns beside the hips."
        ),
    )
    b = _thrust_body()
    _thrust_frame(m, b["backEdge"], 0.25, 0, b["heel"], 15, -0.80, 0.80, seat_top=0.36)
    axle = _shoulder_axle(m, b["backEdge"], 0.42)
    pivot = _hip_pad_lever(m, axle, _THRUST_CREASE + _THRUST_FRONT * 0.09, -_THRUST_FRONT, plate=True, arm_x=0.36, horn_x=0.70)
    # The pad drops 12 degrees below its bind (about 0.11 m) for the seat's lowest setting.
    m.pivot("lever", pivot, (1, 0, 0), -40, 12, node="lever")
    for sx in (1, -1):
        m.beam((sx * 0.36, 0.06, -0.20), (sx * 0.36, 0.40, -0.20), 0.05, 0.05, up=(0, 0, 1), part=f"safety_{'L' if sx > 0 else 'R'}")
        m.box((sx * 0.36, 0.415, -0.20), (0.06, 0.03, 0.06), "mat_rubber", bevel=0.004)
    m.params.update({"lifterBottom": {"pelvis": [0, 0.43, 0], "rootPitch": -62}, "lifterTop": {"pelvis": [0, 0.625, 0.0], "rootPitch": -90}})
    return m


def glute_drive():
    m = Machine(
        "glute-drive",
        "Glute Drive (Plate-Loaded Hip Thrust)",
        facing="Lifter lies back facing +Z, shoulder blades on the back pad's front edge, hips beyond it, soles on the raised footplate, the roller across the hip creases.",
        notes=(
            "`lever` turns about world X at axles under the back pad's front edge, so the roller's arc follows the hips "
            "as the trunk turns on the shoulder blades; negative X rotation lifts the roller (the factory's `thrustDeg` "
            "is positive up). The lever rests on its safety stops at bind. Long horns at hip level; handles on the arms."
        ),
    )
    edge = Vector((0, 0.56, -0.44))
    # Nearly level, as on the real bench: a steeper pad meets the head and chest when the trunk is level at the top.
    _thrust_frame(m, edge, 0.80, 3, (0, 0.16, 0.40), 20, -1.25, 0.72)
    for sx in (1, -1):
        m.beam((sx * 0.30, 0.07, -0.85), (sx * 0.12, 0.40, -0.85), 0.05, 0.05)
    # The axle sits 14 cm under the edge the shoulder blades turn on: the roller's arc and the hips' arc share a centre.
    axle = Vector((0, 0.42, -0.44))
    for sx in (1, -1):
        m.beam((sx * 0.43, 0.06, axle.z), (sx * 0.43, axle.y + 0.05, axle.z), 0.07, 0.07, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
        m.beam((sx * 0.30, 0.06, axle.z), (sx * 0.43, 0.06, axle.z), 0.06, 0.05)
    pivot = _hip_pad_lever(m, axle, (0, 0.53, 0.11), (0, -0.819, -0.574), plate=True, arm_x=0.36, horn_x=0.74)
    m.pivot("lever", pivot, (1, 0, 0), -38, 2, node="lever")
    # Safety stops the arms rest on at the bottom, under each arm's midpoint.
    for sx in (1, -1):
        m.beam((sx * 0.36, 0.06, -0.17), (sx * 0.36, 0.415, -0.17), 0.05, 0.05, up=(0, 0, 1), part=f"safety_{'L' if sx > 0 else 'R'}")
        m.box((sx * 0.36, 0.43, -0.17), (0.06, 0.03, 0.06), "mat_rubber", bevel=0.004)
        m.point(f"safety_{'L' if sx > 0 else 'R'}", (sx * 0.36, 0.445, -0.17))
    m.params.update(
        {
            "lifterBottom": {"pelvis": [0, 0.394, -0.02], "rootPitch": -55},
            "lifterTop": {"pelvis": [0, 0.665, 0.0], "rootPitch": -90},
            "thrustSign": -1,
        }
    )
    return m


# ---------------------------------------------------------------------------
# Standing hip thrust
# ---------------------------------------------------------------------------


def standing_hip_thrust():
    m = Machine(
        "standing-hip-thrust",
        "Standing Hip Thrust Machine",
        facing="Lifter stands facing +Z on the platform, the pad across the front of the hips, hands on the tall handles.",
        notes="`lever` turns about world X at its low front axles; positive X rotation carries the pad forward and up as the hips drive through. The pad slides along the arms (rail `pad`).",
    )
    top = 0.03
    _tread(m, (0, top, 0.02), (0.60, 0.60), part="platform", skirt=0.018)
    m.surface("platform", (0, top, 0.02), (0, 1, 0), (0, 0, 1))
    m.footplate("platform", (0, top, -0.28), (0, 1, 0), (0, 0, 1), 0.58, 0.0, 0.60, None)
    for sx in (1, -1):
        A.floor_beam_z(m, sx * 0.34, -0.30, 0.95, w=0.07)
    axle = Vector((0, 0.29, 0.58))
    arm_x = 0.26
    m.node("lever", axle)
    for sx in (1, -1):
        a = Vector((sx * arm_x, axle.y, axle.z))
        m.beam((sx * 0.34, 0.06, axle.z), (sx * 0.34, axle.y + 0.05, axle.z), 0.07, 0.07, up=(0, 0, 1))
        m.tube(a, (sx * 0.34, axle.y, axle.z), 0.02, "mat_chrome", None, 14)
        _hub(m, "lever", a, r=0.055, width=0.04)
    # The pad starts where the hinged hips are and swings forward as they stand tall.
    pc = Vector((0, 0.885, 0.005))
    m.node("pad", pc, parent="lever")
    for sx in (1, -1):
        m.beam((sx * arm_x, axle.y, axle.z), (sx * arm_x, pc.y - 0.10, pc.z + 0.10), 0.05, 0.06, node="lever", up=(1, 0, 0))
        m.beam((sx * arm_x, pc.y - 0.10, pc.z + 0.10), (sx * arm_x, pc.y + 0.10, pc.z + 0.12), 0.04, 0.04, node="pad")
        m.beam((sx * arm_x, pc.y, pc.z + 0.11), (sx * 0.18, pc.y, pc.z + 0.11), 0.04, 0.04, node="pad")
    n = Vector((0, -0.30, -0.954)).normalized()
    _roller(m, "pad", pc + Vector((0, 0, 0.11)) + n * 0.0, (1, 0, 0), 0.065, 0.36, node="pad", shaft_from=(-arm_x, pc.y, pc.z + 0.11))
    m.surface("pad", pc + Vector((0, 0, 0.11)) + n * 0.065, n, (0, 1, 0), node="pad")
    m.point("pad_axis", pc + Vector((0, 0, 0.11)), node="pad")
    m.rail("pad", pc, (0, 1, 0), -0.10, 0.10, node="pad")
    m.pivot("lever", axle, (1, 0, 0), -3, 35, node="lever")
    # Tall handles in front, hands anywhere along them from hip to chest height.
    hz = 0.62
    for sx, tag in SIDES:
        m.beam((sx * 0.30, 0.06, hz + 0.20), (sx * 0.30, 1.58, hz + 0.20), 0.06, 0.06, up=(0, 0, 1), part=f"upright_{'L' if sx > 0 else 'R'}")
        # One long vertical grip: hands sit low on it at the hinged start and high at lockout.
        m.beam((sx * 0.30, 0.78, hz + 0.20), (sx * 0.28, 0.78, hz), 0.04, 0.04)
        m.beam((sx * 0.30, 1.49, hz + 0.20), (sx * 0.28, 1.49, hz), 0.04, 0.04)
        _grip(m, f"handle_{tag}", (sx * 0.28, 0.80, hz), (sx * 0.28, 1.47, hz), (-sx, 0, 0), cap=False)
    m.beam((-0.30, 1.58, hz + 0.20), (0.30, 1.58, hz + 0.20), 0.06, 0.06)
    m.beam((-0.30, 0.40, hz + 0.20), (0.30, 0.40, hz + 0.20), 0.05, 0.05)
    A.floor_beam_x(m, -0.36, 0.36, hz + 0.20)
    m.params.update({"platformTopY": top, "lifterStart": {"pelvis": [0, 0.952, -0.149], "rootPitch": 55}, "lifterEnd": {"pelvis": [0, 0.975, 0.0], "rootPitch": 0}})
    return m


MACHINES = [
    multi_hip,
    kickback_standing,
    kickback_standing_plate,
    kickback_kneeling,
    kickback_kneeling_plate,
    hip_thrust_machine,
    hip_thrust_machine_plate,
    glute_drive,
    standing_hip_thrust,
]
