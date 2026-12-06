import { Vector3 } from "three";
import { anchorPoint, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type Contact, type FormCheck, type LoadAttachment, type RequiredContact } from "../exercise";
import { holdGrasp } from "../grasp";
import { padOnLimb, restOnPad } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import {
  hornPlates,
  kickbackKneelingMachine,
  kickbackKneelingPlateMachine,
  kickbackStandingMachine,
  kickbackStandingPlateMachine,
  machineSpec,
  type GluteKickbackState,
  type MachineInstance,
} from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, plantFootFlat, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const FACTORIES = {
  "kickback-standing": kickbackStandingMachine,
  "kickback-standing-plate": kickbackStandingPlateMachine,
  "kickback-kneeling": kickbackKneelingMachine,
  "kickback-kneeling-plate": kickbackKneelingPlateMachine,
};
type KickbackId = keyof typeof FACTORIES;

const side = new Vector3();
/** How far the pelvis turns off facing straight ahead, in degrees, positive toward the lifter's left. */
export function pelvisYaw(body: Body, frame: Frame) {
  side.set(1, 0, 0).applyQuaternion(frame.rot[0]);
  return deg(Math.atan2(-side.z, side.x));
}
/** How far the pelvis tips sideways, in degrees, positive with the left hip higher. */
export function pelvisRoll(body: Body, frame: Frame) {
  side.set(1, 0, 0).applyQuaternion(frame.rot[0]);
  return deg(Math.asin(Math.max(-1, Math.min(1, side.y))));
}

const trunkUp = new Vector3();
/** How far the chest leans forward from upright, in degrees. */
export function trunkLean(body: Body, frame: Frame) {
  trunkUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(trunkUp.z, trunkUp.y));
}

/**
 * How far `point` has swung back about an axle along world X through `pivot`, in degrees from hanging plumb below
 * it. A machine arm's own angle, read from the limb by `padOnLimb`, is no progress measure: any limb pose that meets
 * the pad's plane gives one, so a knot held to it can drop the limb off the pad's arc to save effort.
 */
export function swingAbout(point: Vector3, pivot: Vec3) {
  return deg(Math.atan2(-(point.z - pivot[2]), -(point.y - pivot[1])));
}
/** The distance of `point` from an axle along world X through `pivot`. */
export function radiusAbout(point: Vector3, pivot: Vec3) {
  return Math.hypot(point.y - pivot[1], point.z - pivot[2]);
}

const headUp = new Vector3();
const chestUp = new Vector3();
/** Degrees between the head's long axis and the chest's, read from the two bones whatever the neck's angles say. */
export function headOffChest(body: Body, frame: Frame) {
  headUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.neck]);
  chestUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.max(-1, Math.min(1, headUp.dot(chestUp)))));
}

/**
 * Keeps a ball joint's stored rotation vector shorter than `maxRad`. A vector near a full turn is the same pose as one
 * near zero, but the frames drawn between two knots stored either way spin the joint all the way round.
 */
export function noWrap(body: Body, joint: string, maxRad: number, weight = 200): Goal {
  const at = body.joints[body.index[joint]];
  if (at?.kind !== "ball") throw new Error(`noWrap: ${joint} is not a ball joint`);
  const i = at.dofStart;
  return ({ q, push }) => push(weight * Math.max(0, Math.hypot(q[i], q[i + 1], q[i + 2]) - maxRad));
}

/** One-sided lifts keep no spine or neck neutral of their own: the lifter holds his back square and his head in line. */
export function squareSpine(body: Body, weight = 60): Goal[] {
  return [
    ...["lumbar", "thoracic", "neck"].map((j) => noWrap(body, j, 1.2)),
    ...["hip_L", "hip_R"].map((j) => noWrap(body, j, 2.6)),
    within(({ frame }) => headOffChest(body, frame), 0, 10, 8),
    lockAngle(body, "lumbar.twist", 0, weight),
    lockAngle(body, "thoracic.twist", 0, weight),
    lockAngle(body, "lumbar.bend", 0, weight),
    lockAngle(body, "thoracic.bend", 0, weight),
    lockAngle(body, "neck.bend", 0, weight),
    lockAngle(body, "neck.twist", 0, weight),
    angleWithin(body, "neck.flex", -8, 10, weight),
  ];
}

/** Knee bend at the stretch, degrees: the foot bar or plate sits under the bent knee. */
const START_KNEE = 110;

const KICK_CUES = {
  lean: "When you lean forward, keep your back near a neutral position, like when you are normally standing upright. You should lean forward at your hips rather than simply rounding over at your back.",
  arch: "Particularly avoid excessively arching your lower back or turning your imaginary belt buckle to the side, both of which are common technique errors that can occur when striving to push the foot bar further backward than what your hip mobility permits.",
  aligned: "When viewed from the front, your foot should be aligned with your knee rather than being positioned to either the right or left side of your knee.",
  drive: "Drive your knee backward in an arcing manner to push your heel and the foot bar backward through the full range of motion that your hip mobility permits.",
  forward: "You should finish in the starting position with your knee positioned as far forward as the machine permits while keeping your foot on the foot bar.",
  lower: "Reverse the movement in a controlled manner by allowing your knee to arc forward while naturally bending.",
  still: "Strive to have all the movement come from your working leg while keeping the rest of your body stationary.",
};

export interface KickbackOptions {
  id: string;
  catalogId: string;
  name: string;
  machine: KickbackId;
  loadKg: number;
  /** Foot bar or plate along the arm (m, positive further from the axle). */
  footOffset: number;
  /** Standing pin model: chest pad along its slope (m). Kneeling: knee pad across (m). */
  padOffset?: number;
  /** Trunk lean from upright through the rep, degrees (standing), or the trunk's pitch below level (kneeling). */
  lean: [number, number];
  /** Working hip flexion at the stretch and at the squeeze, degrees, each as the range the cue allows. */
  startHip: [number, number];
  endHip: [number, number];
  /** Knee bend at the squeeze the machine's arc leaves, degrees. */
  endKnee: [number, number];
  /** The pad the trunk rests on, and what rests on it. */
  trunk: { pad: string; on: string[]; along: [number, number] };
  cues: { pad: string; planted: string };
  /** The pin models' stack taps the rest of the stack at the stretch: the arm starts about hanging. */
  tapAtStretch?: boolean;
  checks?: FormCheck[];
}

/**
 * A glute kickback machine: the right sole pushes a bar or plate on an arm that hangs from an axle above the right
 * hip, while the lifter stands on the left foot (standing models) or kneels on the left knee (kneeling models) with
 * the trunk on a pad and the hands on the handles. The arm's angle is read from the sole every frame. The pin models'
 * cam lifts the stack with the same moment at every angle; the plate models' horn hangs under the axle, so their
 * moment grows as the arm swings back.
 */
export function gluteKickback(o: KickbackOptions) {
  const factory = FACTORIES[o.machine];
  const settings: Partial<GluteKickbackState> = { footOffset: o.footOffset, padOffset: o.padOffset ?? 0 };
  const still = factory(settings);
  const spec = machineSpec(o.machine);
  const plate = o.machine.endsWith("plate");
  const kneeling = o.machine.startsWith("kickback-kneeling");
  const face = plate ? "foot_contact" : "foot_bar";
  const facePart = plate ? "foot_plate" : "foot_bar";
  const pivot = still.pivots!.arm;
  const faceAt = still.surfaces![face].origin;
  const reach = Math.hypot(faceAt[1] - pivot.origin[1], faceAt[2] - pivot.origin[2]);
  const part = (name: string) => `${o.machine}.${name}`;
  let kickOf: (frame: Frame) => number = () => 0;

  const loads = (machine: MachineInstance<GluteKickbackState>): { loads: LoadAttachment[]; plates?: ReturnType<typeof hornPlates> } => {
    if (!plate) {
      // The cam lifts the stack 0.12 m per radian of swing: at the foot that is the stack's weight times that over
      // the foot's reach from the axle. It pushes the arm back toward hanging.
      const falls: Vec3 = [-pivot.axis[0], -pivot.axis[1], -pivot.axis[2]];
      return { loads: [{ anchor: "heel_R", share: 0.12 / reach, grip: "rest", lever: { pivot: pivot.origin, axis: falls } }] };
    }
    const horn = spec.anchors.points!.horn_R;
    const at = still.pointAt(horn.pos as Vec3, horn.node);
    return {
      loads: [{ anchor: "heel_R", share: 1, grip: "rest", lever: { pivot: pivot.origin, axis: pivot.axis, horn: { at, handle: faceAt } } }],
      plates: hornPlates(machine, o.loadKg),
    };
  };

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "perSide",
    laterality: "unilateral",
    machines: (body) => {
      kickOf = padOnLimb(body, still, face, "kickDeg", "heel_R");
      return factory({ ...settings, drive: (frame) => ({ kickDeg: kickOf(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<GluteKickbackState>;
      const grasps = (["L", "R"] as const).map((s) => machine.grasp(s, `handle_${s}`));
      const load = loads(machine);
      const hip = spec.params!.workingHip as Vec3;
      const trunkPad = machine.surfaces![o.trunk.pad];
      const sole: Goal[] = plate
        ? ["heel_R", "ballIn_R", "ballOut_R"].flatMap((a) => restOnPad(body, machine, face, ctx.live, a, { lateral: [-0.1, 0.1], along: [-0.17, 0.17], weight: 300 }))
        : restOnPad(body, machine, face, ctx.live, "heel_R", { lateral: [-0.03, 0.03], along: [-0.01, 0.01], weight: 300 });
      // The heel rides the plate's or bar's arc about the axle.
      const heelReach = plate ? [reach - 0.12, reach + 0.04] : [reach - 0.015, reach + 0.015];
      sole.push(within(({ frame }) => radiusAbout(anchorPoint(body, frame, "heel_R"), pivot.origin), heelReach[0], heelReach[1], 400));
      const support: Goal[] = [];
      const contacts: Contact[] = [
        { kind: "rest", anchors: o.trunk.on, normal: trunkPad.normal as Vec3 },
        ...grasps.map((g): Contact => ({ kind: "hold", anchors: [`grip_${g.side}`] })),
      ];
      const required: RequiredContact[] = [
        ...o.trunk.on.map((a) => ({ label: `${a} on the pad`, anchor: a, part: part(o.trunk.pad) })),
        { label: "Right heel on the foot " + (plate ? "plate" : "bar"), anchor: "heel_R", part: part(facePart) },
      ];
      let base: Record<string, number>;
      if (kneeling) {
        const knee = machine.surfaces!.knee_pad;
        support.push(
          ...restOnPad(body, machine, "knee_pad", ctx.live, "kneecap_L", { along: [-0.02, 0.06], lateral: [-0.04, 0.04], weight: 200 }),
          ...restOnPad(body, machine, "knee_pad", ctx.live, "shin_L", { weight: 120 }),
          ...(["L", "R"] as const).flatMap((s) => restOnPad(body, machine, `forearm_pad_${s}`, ctx.live, `forearmMid_${s}`, { along: [-0.15, 0.15], lateral: [-0.03, 0.03], weight: 80 })),
          angleWithin(body, "ankle_L.dorsi", -40, -10, 30),
          // The kneeling shank lies straight back along the pad, clear of the working foot's path.
          within(({ frame }) => frame.pos[body.index.ankle_L].x - frame.pos[body.index.knee_L].x, -0.03, 0.03, 300),
        );
        contacts.push(
          { kind: "rest", anchors: ["kneecap_L", "shin_L"], normal: knee.normal as Vec3 },
          { kind: "rest", anchors: ["forearmMid_L", "forearmMid_R"], normal: [0, 1, 0] },
        );
        required.push({ label: "Left knee on the knee pad", anchor: "kneecap_L", part: part("knee_pad") });
        base = {
          ...POSTURE_HINTS.kneeling,
          "root.x": 0,
          "root.y": hip[1],
          "root.z": hip[2],
          "root.pitch": 75,
          "hip_L.flex": 80,
          "knee_L.flex": 90,
          "ankle_L.dorsi": -25,
          "lumbar.flex": 0,
          "thoracic.flex": 0,
          "neck.flex": -15,
          "shoulder.elev": 80,
          "shoulder.plane": 85,
          "elbow.flex": 90,
          "forearm.pron": 0,
        };
      } else {
        support.push(...plantFootFlat(body, "L", 0, new Vector3(0.1, 0, hip[2] - 0.06), 0.08, 400), angleWithin(body, "knee_L.flex", 3, 9, 80));
        contacts.push(footContact("L"));
        required.push(...(["heel", "ballIn", "ballOut", "toe"] as const).map((a) => ({ label: `Left ${a}`, anchor: `${a}_L`, surfaceY: 0 })));
        base = {
          ...POSTURE_HINTS.standing,
          "root.x": 0,
          "root.y": hip[1],
          "root.z": hip[2],
          "root.pitch": (o.lean[0] + o.lean[1]) / 2,
          "hip_L.flex": (o.lean[0] + o.lean[1]) / 2,
          "knee_L.flex": 8,
          "ankle_L.dorsi": 5,
          "lumbar.flex": 0,
          "thoracic.flex": 2,
          "neck.flex": -5,
          "shoulder.elev": 55,
          "shoulder.plane": 80,
          "elbow.flex": 70,
          "forearm.pron": 0,
        };
      }
      const startHip = (o.startHip[0] + o.startHip[1]) / 2;
      const endHip = (o.endHip[0] + o.endHip[1]) / 2;
      const endKnee = (o.endKnee[0] + o.endKnee[1]) / 2;
      const leanOf = kneeling ? (frame: Frame) => 90 - trunkLean(body, frame) : (frame: Frame) => trunkLean(body, frame);
      const checks: FormCheck[] = [
        {
          id: "hinge-not-round",
          label: "Lean from the hips, back neutral",
          cue: KICK_CUES.lean,
          evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["lumbar.flex"])), 10, "° of lumbar bend"),
        },
        {
          id: "no-arch",
          label: "No arching at the top",
          cue: KICK_CUES.arch,
          evaluate: ({ angles, top, bottom }) => {
            const change = deg(angles[top]["lumbar.flex"] - angles[bottom]["lumbar.flex"]);
            return { pass: change <= 8, measured: `${change.toFixed(1)}° more lumbar extension at the top` };
          },
        },
        {
          id: "belt-buckle",
          label: "Belt buckle points straight ahead",
          cue: KICK_CUES.arch,
          evaluate: (context) => {
            const y0 = pelvisYaw(body, context.frames[0]);
            const r0 = pelvisRoll(body, context.frames[0]);
            return everyFrame(context, (frame) => Math.max(Math.abs(pelvisYaw(body, frame) - y0), Math.abs(pelvisRoll(body, frame) - r0)), 5, "° of pelvis turn or tilt");
          },
        },
        {
          id: "foot-over-knee",
          label: "Foot in line with the knee",
          cue: KICK_CUES.aligned,
          evaluate: (context) => everyFrame(context, (frame) => Math.abs(anchorPoint(body, frame, "heel_R").x - frame.pos[body.index.knee_R].x) * 100, 4, " cm between heel and knee, seen from the front"),
        },
        {
          id: "trunk-still",
          label: "Trunk stays on the pad",
          cue: o.cues.pad,
          evaluate: ({ frames }) => {
            const lean = frames.map(leanOf);
            const change = Math.max(...lean) - Math.min(...lean);
            return { pass: change <= 4, measured: `trunk angle changes ${change.toFixed(1)}°` };
          },
        },
        {
          id: "stretch",
          label: "Knee as far forward as the machine permits",
          cue: KICK_CUES.forward,
          evaluate: ({ angles, top }) => {
            const flex = deg(angles[top]["hip_R.flex"]);
            return { pass: flex >= o.startHip[0] - 2, measured: `hip flexed ${flex.toFixed(0)}° at the start` };
          },
        },
        {
          id: "squeeze",
          label: "Knee driven back behind the hip",
          cue: KICK_CUES.drive,
          evaluate: ({ angles, bottom }) => {
            const flex = deg(angles[bottom]["hip_R.flex"]);
            return { pass: flex <= o.endHip[1] + 2, measured: `hip ${flex.toFixed(0)}° at the top` };
          },
        },
        {
          id: "body-still",
          label: "The rest of the body stays still",
          cue: o.cues.planted,
          evaluate: ({ angles }) => {
            const key = kneeling ? "hip_L.flex" : "knee_L.flex";
            const v = angles.map((a) => deg(a[key]));
            const change = Math.max(...v) - Math.min(...v);
            return { pass: change <= 8, measured: `${key} changes ${change.toFixed(1)}°` };
          },
        },
        checkControlledLowering(KICK_CUES.lower, "toEnd"),
        ...(o.checks ?? []),
      ];
      return {
        hints: {
          start: { ...base, "hip_R.flex": startHip, "knee_R.flex": START_KNEE, "ankle_R.dorsi": 5 },
          end: { ...base, "hip_R.flex": endHip, "knee_R.flex": endKnee, "ankle_R.dorsi": 5 },
        },
        goals: [
          ...support,
          ...sole,
          ...o.trunk.on.flatMap((a) => restOnPad(body, machine, o.trunk.pad, ctx.live, a, { along: o.trunk.along, lateral: [-0.04, 0.04], weight: 300 })),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
          within(({ frame }) => leanOf(frame), o.lean[0], o.lean[1], 200),
          within(({ frame }) => pelvisYaw(body, frame), -3, 3, 300),
          within(({ frame }) => pelvisRoll(body, frame), -3, 3, 300),
          // The working foot stays in line with its knee and the leg swings in the hip's own plane.
          within(({ frame }) => anchorPoint(body, frame, "heel_R").x - frame.pos[body.index.knee_R].x, -0.025, 0.025, 300),
          within(({ frame }) => frame.pos[body.index.knee_R].x - frame.pos[body.index.hip_R].x, -0.03, 0.02, 300),
          // With the heel on its arc and the swing held, the leg has two shapes, knee up or knee down; between the keys
          // the solve hops from one to the other unless the knee opens in step with the hip.
          within(({ angles }) => {
            const t = (deg(angles["hip_R.flex"]) - startHip) / (endHip - startHip);
            return deg(angles["knee_R.flex"]) - (START_KNEE + t * (endKnee - START_KNEE));
          }, -25, 25, 150),
          angleWithin(body, "lumbar.flex", -2, 4, 100),
          angleWithin(body, "hip_R.rot", -8, 8, 40),
          angleWithin(body, "ankle_R.dorsi", -25, 20, 60),
          ...squareSpine(body),
        ],
        effort: true,
        steady: [
          (frame) => leanOf(frame),
          (frame) => 5 * frame.pos[0].x,
          (frame) => 5 * frame.pos[0].y,
          (frame) => 5 * frame.pos[0].z,
          // The sole stays where it was set on the bar or plate, and the trunk and kneeling knee where they rest.
          (frame) => 20 * radiusAbout(anchorPoint(body, frame, "heel_R"), pivot.origin),
          (frame) => 20 * anchorPoint(body, frame, "heel_R").x,
          // Kneeling, the trunk lies along its pad and slides on it unless held harder than standing on a tilted pad.
          ...o.trunk.on.flatMap((a) => [(frame: Frame) => (kneeling ? 60 : 20) * anchorPoint(body, frame, a).y, (frame: Frame) => (kneeling ? 60 : 20) * anchorPoint(body, frame, a).z]),
          ...(kneeling ? [(frame: Frame) => 20 * anchorPoint(body, frame, "kneecap_L").z] : []),
        ],
        keyGoals: {
          start: [
            angleWithin(body, "hip_R.flex", o.startHip[0], o.startHip[1], 120),
            ...(o.tapAtStretch ? [within(({ frame }) => kickOf(frame), -2, 6, 120)] : []),
          ],
          end: [angleWithin(body, "hip_R.flex", o.endHip[0], o.endHip[1], 120), angleWithin(body, "knee_R.flex", o.endKnee[0], o.endKnee[1], 60)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Kick back", "Squeeze", "Return", "Stretch"],
        progress: (frame) => swingAbout(anchorPoint(body, frame, "heel_R"), pivot.origin),
        ground: kneeling ? "kneecap_L" : "heel_L",
        grasps,
        ...(load.plates ? { props: load.plates.props, propState: load.plates.states } : {}),
        loads: load.loads,
        support: kneeling ? { kind: "planted", contacts } : { kind: "standing", feet: ["L"], contacts },
        required,
        checks,
        cameraHint: kneeling ? { view: "Side", azimuthDeg: -90, elevationDeg: 10 } : { view: "Side", azimuthDeg: -70, elevationDeg: 10 },
      };
    },
  });
}

export const STANDING_CUES = {
  planted: "Keep the foot of your non-working leg firmly planted on the ground from this point onward.",
};

export const KNEELING_CUES = {
  pad: "During the entire set, keep your torso snugly against the torso pad and your imaginary belt buckle pointing in the same direction as it was in the starting position.",
  planted: "Keep the knee of your non-working leg firmly planted on the knee pad from this point onward.",
};
