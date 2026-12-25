import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck, type RequiredContact } from "../exercise";
import type { HandleSpec } from "../contracts";
import { carryProp, graspProp, holdGrasp, keepGraspSpan, propPointWorld, type LiveProps } from "../grasp";
import { clamp, deg, type Vec3 } from "../math";
import { adjustableBenchMachine, carryPlumb, powerRackMachine, propHandles, rackHeightsFor, type LoadedImplement } from "../machines";
import { PAD_RESTING, plantBothFeet, POSTURE_HINTS, restBackOnPad } from "../postures";
import { composeExercise, type SceneBodyPlan } from "../scene";
import { checkControlledLowering } from "./_tempo";
import { angleWithin, lockAngle, mirrored, restOnPlane, within, type Goal } from "../solver";
import { solesOnFloor } from "./_dumbbells";

const STANCE_X = 0.2;
const HEEL_Z = 0.5;
const RACK_Z = -0.2575;
const LOWER_CHEST = [new Vector3(0, 0.06, 0.142), new Vector3(0, 0.13, 0.145)];

export interface SpecialtyBenchOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  loaded: LoadedImplement;
  glb: string;
  /** The handle each hand holds. */
  handles: [string, string];
  style: "overhand" | "neutral";
  /**
   * How the bar's roll is set: by the palms (a cambered bar held camber-up against its own weight, as the catalog asks)
   * or hanging plumb (a bowed bar, whose centre then rises over the chest).
   */
  roll: "palms" | "plumb";
  /** The bar's radius where it touches. */
  barRadius: number;
  /** Points on the bar, in its frame, that may touch the chest at the bottom: the lowest metal over the ribcage. */
  touch: Vec3[];
  /** Where the safeties sit: under the lowest point the bar's outer shaft reaches. */
  safetyY: number;
  /** How far toward the head the rack moves from the stock bench's place, for a bar whose path runs nearer the hooks. */
  rackBack?: number;
  hints: { start: Record<string, number>; end: Record<string, number> };
  checks: FormCheck[];
}

const lo = new Vector3();
const hi = new Vector3();
const near = new Vector3();

/** The smallest gap from the given bar points to the lower-chest band, along the chest's normal. */
export function touchGap(body: Body, frame: Frame, points: Vector3[]): number {
  worldPoint(frame, body.index.thoracic, LOWER_CHEST[0], lo);
  worldPoint(frame, body.index.thoracic, LOWER_CHEST[1], hi);
  const normal = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  const span = hi.clone().sub(lo);
  let best = Infinity;
  for (const p of points) {
    const t = clamp(span.dot(p.clone().sub(lo)) / span.lengthSq(), 0, 1);
    near.lerpVectors(lo, hi, t);
    best = Math.min(best, p.clone().sub(near).dot(normal));
  }
  return best;
}

export function barCentre(body: Body, frame: Frame, at = new Vector3()) {
  return anchorPoint(body, frame, "press_L", at).add(anchorPoint(body, frame, "press_R")).multiplyScalar(0.5);
}

/** How far the bar sits toward the feet from the shoulder joints, in metres. */
export function barPastShoulders(body: Body, frame: Frame): number {
  const shoulders = (frame.pos[body.index.shoulder_L].z + frame.pos[body.index.shoulder_R].z) / 2;
  return barCentre(body, frame).z - shoulders;
}

export function forearmLean(body: Body, frame: Frame, side: Side): number {
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(Math.abs(wrist.z - elbow.z), wrist.y - elbow.y));
}

/** Angle between the upper arm and the torso seen from above the bench, as `barbell-bench-press.ts` measures it. */
export function elbowFlareDeg(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const hip = frame.pos[body.index[`hip_${side}`]];
  const ax = elbow.x - shoulder.x;
  const az = elbow.z - shoulder.z;
  const tx = hip.x - shoulder.x;
  const tz = hip.z - shoulder.z;
  const arm = Math.hypot(ax, az);
  const torso = Math.hypot(tx, tz);
  if (arm < 0.06 || torso < 0.05) return 0;
  return deg(Math.acos(clamp((ax * tx + az * tz) / (arm * torso), -1, 1)));
}

export function handsPastShoulders(body: Body, frame: Frame): number {
  const shoulders = (frame.pos[body.index.shoulder_L].z + frame.pos[body.index.shoulder_R].z) / 2;
  return (anchorPoint(body, frame, "press_L").z + anchorPoint(body, frame, "press_R").z) / 2 - shoulders;
}

/** What holds the lifter up on a flat bench: the shoulder blades are pinned between the bar's push and the pad, which carries them. */
export const benchSupport = (): SceneBodyPlan["support"] => ({
  kind: "lying",
  passive: ["lumbar", "thoracic", "neck", "clavicle"],
  bars: [["press_L", "press_R"]],
  contacts: SIDES.map((side) => footContact(side)),
});

export const benchRequired = (): RequiredContact[] => [
  { label: "Buttocks", anchor: "pelvisBottom", part: "adjustable-bench.seat_pad" },
  { label: "Upper back", anchor: "upperBack", part: "adjustable-bench.back_pad" },
  { label: "Head", anchor: "occiput", part: "adjustable-bench.back_pad" },
  ...solesOnFloor(),
];

/** A flat bench press in the power rack on a specialty bar, as `barbell-bench-press.ts` sets it up. */
export function specialtyBench(o: SpecialtyBenchOptions) {
  const touchRadius = o.barRadius;
  const touchPoints = (live: LiveProps, frame: Frame, q: Float64Array) => {
    const { props, states } = live(frame, q);
    const i = props.findIndex((p) => p.id === "bar");
    return o.touch.map((p) => propPointWorld(props[i], states[i], p));
  };
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "total",
    machines: () => [
      adjustableBenchMachine({ backAngleDeg: 0 }),
      powerRackMachine({ hookY: rackHeightsFor(1.14, 0.685, 0.05).hookY, safetyY: o.safetyY, pos: [0, 0, RACK_Z - (o.rackBack ?? 0)], yawDeg: 180 }),
    ],
    setup(body, ctx) {
      const bench = ctx.machines[0];
      const back = bench.surfaces!.back;
      const seat = bench.surfaces!.seat;
      const handles = propHandles(o.glb);
      const handle = (k: string): HandleSpec => {
        const h = handles[k];
        if (!h) throw new Error(`${o.glb} has no handle ${k}`);
        return h;
      };
      const grip = o.style === "overhand" ? "press" : "neutral";
      const grasps = [graspProp("L", "bar", handle(o.handles[0]), grip), graspProp("R", "bar", handle(o.handles[1]), grip)];
      const bar = o.loaded.props[0];
      const touchAt: Goal = ({ frame, q, push }) => {
        const gap = touchGap(body, frame, touchPoints(ctx.live, frame, q)) - touchRadius;
        push(300 * Math.max(0, gap - 0.01));
        push(300 * Math.max(0, -gap));
      };
      return {
        hints: o.hints,
        goals: [
          ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, upperBackAlong: 0.55 }),
          restOnPlane(body, "occiput", new Vector3(...back.origin), new Vector3(...back.normal), 120, 0.008),
          restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 40, 0.006),
          // Only against lifting: weighted both ways, the seat goal that held the buttocks down pressed the pelvis into
          // the pad instead.
          ({ frame, push }) => {
            const up = anchorPoint(body, frame, "pelvisBottom").sub(new Vector3(...seat.origin)).dot(new Vector3(...seat.normal));
            push(300 * Math.max(0, up - 0.006));
          },
          ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.3, 0, 120),
          ...SIDES.flatMap((side) =>
            holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { style: o.style, weight: 80, align: 6 }),
          ),
          keepGraspSpan(body, grasps[0], grasps[1], bar, 60),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `clavicle_${side}.prot`, -28, -10, 40),
            angleWithin(body, `wrist_${side}.flex`, -30, 10, 40),
            within(({ frame }) => forearmLean(body, frame, side), 0, 12, 4),
          ]),
          mirrored(body, 40),
          lockAngle(body, "neck.flex", 4, 8),
        ],
        effort: true,
        keyGoals: {
          start: [
            lockAngle(body, "elbow_L.flex", 4, 60),
            lockAngle(body, "elbow_R.flex", 4, 60),
            within(({ frame }) => handsPastShoulders(body, frame), -0.03, 0.03, 300),
          ],
          // The stock bench press's flare: without it, least effort lifted the buttocks off the seat mid-rep.
          end: [touchAt, ...(o.style === "overhand" ? SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), 45, 75, 2)) : [])],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -(anchorPoint(body, frame, "press_L").y + anchorPoint(body, frame, "press_R").y) / 2,
        ground: "pelvisBottom",
        props: o.loaded.props,
        propState: (frame) =>
          o.loaded.states(o.roll === "plumb" ? carryPlumb(body, frame, o.loaded, grasps) : carryProp(body, frame, bar, grasps)),
        grasps,
        contacts: { "adjustable-bench.back_pad": { upperarm_L: PAD_RESTING.upperarm_L, upperarm_R: PAD_RESTING.upperarm_R } },
        loads: [{ anchor: "press_L", with: "press_R", share: 1, grip: "press" }],
        support: benchSupport(),
        required: benchRequired(),
        checks: [
          checkControlledLowering("Lower the bar toward your lower chest in a controlled manner.", "toStart"),
          {
            id: "lockout",
            label: "Elbows straight, bar over the shoulders",
            cue: "You should finish with your elbows fully straightened and the bar situated above your shoulders.",
            evaluate: ({ body: b, frames, angles, top }) => {
              const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
              const past = handsPastShoulders(b, frames[top]) * 100;
              return { pass: elbow <= 10 && Math.abs(past) <= 6, measured: `elbows ${elbow.toFixed(0)}°, hands ${past.toFixed(1)} cm from over the shoulders` };
            },
          },
          {
            id: "forearms-vertical",
            label: "Forearms stay near vertical",
            cue: "Strive to keep your elbows stacked underneath your wrists as your forearms remain close to vertical throughout the set when viewed from the side.",
            evaluate: (context) =>
              everyFrame(context, (frame) => Math.max(...SIDES.map((side) => forearmLean(context.body, frame, side))), 15, "° of forearm lean"),
          },
          ...o.checks,
        ],
        cameraHint: { view: "Angle", azimuthDeg: -22, elevationDeg: 45, zoom: 1.15 },
      };
    },
  });
}

export const LYING_TOP = {
  ...POSTURE_HINTS.supineFlat,
  "root.y": 0.555,
  "root.z": 0.08,
  "root.pitch": -84,
  "hip.flex": 12,
  "hip.abd": 14,
  "knee.flex": 80,
  "ankle.dorsi": 6,
  "lumbar.flex": -12,
  "thoracic.flex": -6,
  "neck.flex": 6,
  "clavicle.prot": -18,
  "clavicle.elev": 0,
  "shoulder.elev": 88,
  "shoulder.plane": 80,
  "shoulder.twist": 20,
  "elbow.flex": 4,
  "forearm.pron": 80,
  "wrist.flex": -15,
  "wrist.dev": 0,
};
