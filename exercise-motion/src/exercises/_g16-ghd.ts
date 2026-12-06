import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import type { PerHandGrip } from "../contracts";
import type { Brace, CheckContext, FormCheck, RequiredContact, RuleWaiver } from "../exercise";
import { deg, type Vec3 } from "../math";
import { ghdMachine, machineSpec } from "../machines";
import { bodyBrace, type BodyBrace } from "../postures";
import { angleWithin, keepApart, lockAngle, plantFootFlat, type Goal } from "../solver";

const hipPad = machineSpec("ghd").parts.find((p) => p.id === "hip_pad")!;
export interface Pad {
  center: Vector3;
  radius: number;
}
/** The round hip pad: a cylinder across X. */
export const PAD: Pad = { center: new Vector3(...(hipPad.pos as Vec3)), radius: hipPad.size[0] };
/** The pad as a curved contact surface. */
export const PAD_CURVE = { center: PAD.center.toArray() as Vec3, radius: PAD.radius, axis: [1, 0, 0] as Vec3 };
/** Half the distance between the feet on the plate. */
const STANCE_X = 0.09;
/** The ankle joint sits 7.3 cm off the sole and 5 cm along the foot from the back of the heel. */
const ANKLE_OFF_SOLE = 0.073;
const ANKLE_FROM_HEEL = 0.05;

export const sideName = (side: Side) => (side === "L" ? "Left" : "Right");

const a = new Vector3();
const b = new Vector3();
/**
 * How far a body capsule's skin stands off the pad, in metres, seen along the pad's axis: negative is pressed in. The
 * pad meets a thigh between its skin anchors, and where along the thigh moves as the leg rolls over the pad.
 */
export function padGap(body: Body, frame: Frame, collider: string, pad: Pad = PAD) {
  const c = body.colliders.find((k) => k.id === collider);
  if (!c) throw new Error(`padGap: unknown collider ${collider}`);
  worldPoint(frame, c.joint, c.a, a);
  worldPoint(frame, c.joint, c.b, b);
  let gap = Infinity;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const y = a.y + (b.y - a.y) * t - pad.center.y;
    const z = a.z + (b.z - a.z) * t - pad.center.z;
    gap = Math.min(gap, Math.hypot(y, z) - pad.radius - (c.ra + (c.rb - c.ra) * t) + c.slack);
  }
  return gap;
}

/** Keeps each thigh on the pad, pressed in by `sink`: equipment avoidance keeps it from going deeper. */
export function thighsOnPad(body: Body, weight: number, sink = 0.004, pad: Pad = PAD): Goal[] {
  return SIDES.map((side) => ({ frame, push }) => push(weight * (padGap(body, frame, `thigh_${side}`, pad) + sink)));
}

export type ArmHold = "crossed" | "behindHead" | "sides";

/**
 * Fingertips on the sides of the back of the head: each hand on its own side, so the two don't meet behind the head
 * as `handBehindHead`'s fingers pointing across do.
 */
const fingertipsOnHead = (body: Body, side: Side, weight: number) =>
  bodyBrace(body, `palm_${side}`, "headBack", { weight, at: new Vector3(sideSign(side) * 0.06, 0, 0), fingers: new Vector3(-sideSign(side) * 0.3, 1, 0) });

/**
 * "Cross your arms across your chest with bent elbows to position each hand on the front of the opposite shoulder":
 * the palm on the opposite pectoral with the fingers reaching up toward the front of the shoulder. Palms set higher, on
 * the shoulder itself, pressed the hands into the deltoids and the upper arms into the chest.
 */
const handOnShoulderFront = (body: Body, side: Side, weight: number) =>
  bodyBrace(body, `palm_${side}`, `pec_${side === "L" ? "R" : "L"}`, { weight, fingers: new Vector3(-0.5 * sideSign(side), 1, 0) });

const CROSSED_CUE = "Cross your arms across your chest with bent elbows to position each hand on the front of the opposite shoulder.";

/** The catalog's empty-handed arm positions, held through the set. */
function emptyHands(body: Body, hold: ArmHold): { goals: Goal[]; braces: Brace[]; grips: PerHandGrip | "relaxed"; hints: Record<string, number> } {
  if (hold === "sides") {
    return {
      goals: SIDES.flatMap((side) => [
        // Hung straight down, the upper arms pressed into the sides of the chest.
        angleWithin(body, `shoulder_${side}.elev`, 8, 16, 60),
        // Barely raised, the arm's plane and twist are free to wander: they swung it behind the body, into the lats.
        angleWithin(body, `shoulder_${side}.plane`, -20, 20, 40),
        lockAngle(body, `shoulder_${side}.twist`, 0, 40),
        angleWithin(body, `elbow_${side}.flex`, 2, 8, 60),
        angleWithin(body, `clavicle_${side}.prot`, -4, 8, 60),
        angleWithin(body, `clavicle_${side}.elev`, -3, 5, 60),
      ]),
      braces: [],
      grips: "relaxed",
      hints: { "shoulder.elev": 12, "shoulder.plane": 0, "elbow.flex": 3, "forearm.pron": 0 },
    };
  }
  const held: BodyBrace[] = SIDES.map((side) => (hold === "crossed" ? handOnShoulderFront(body, side, 60) : fingertipsOnHead(body, side, 60)));
  const [elevLo, elevHi] = hold === "crossed" ? [70, 100] : [110, 145];
  return {
    goals: [
      ...held.flatMap((h) => h.goals),
      ...SIDES.flatMap((side) => [
        angleWithin(body, `shoulder_${side}.elev`, elevLo, elevHi, 40),
        angleWithin(body, `wrist_${side}.flex`, -20, 20, 40),
        angleWithin(body, `clavicle_${side}.prot`, -4, 10, 60),
        angleWithin(body, `clavicle_${side}.elev`, -3, 8, 60),
      ]),
      // "Elbows directed out": the upper arms stay out to the sides, not drawn forward round the face.
      ...(hold === "behindHead" ? SIDES.map((side) => angleWithin(body, `shoulder_${side}.plane`, 0, 25, 40)) : []),
      // Crossed, one forearm lies over the other, and neither arm presses into the other or the chest.
      ...(hold === "crossed"
        ? [
            keepApart(body, [
              ["forearm_L", "forearm_R"],
              ["hand_L", "hand_R"],
              ...SIDES.flatMap((side): [string, string][] => {
                const o = side === "L" ? "R" : "L";
                return [
                  [`upperarm_${side}`, `forearm_${o}`],
                  [`upperarm_${side}`, `hand_${o}`],
                  [`deltoid_${side}`, `hand_${o}`],
                  [`deltoid_${side}`, `forearm_${o}`],
                  [`deltoid_${side}`, `fingers_${o}`],
                  [`deltoid_${side}`, `fingersOuter_${o}`],
                  [`hand_${side}`, `forearm_${o}`],
                  [`armShaft_${side}`, "pecs"],
                ];
              }),
            ]),
          ]
        : []),
    ],
    braces: held.map((h) => h.brace),
    grips: { L: "open", R: "open" },
    hints:
      hold === "crossed"
        ? { "shoulder.elev": 85, "shoulder.plane": 125, "shoulder.twist": 0, "elbow.flex": 135, "forearm.pron": 0 }
        : { "shoulder.elev": 130, "shoulder.plane": 15, "shoulder.twist": -70, "elbow.flex": 130, "forearm.pron": 0 },
  };
}

/** The arms as the catalog sets them. */
export function armHold(body: Body, hold: ArmHold) {
  const h = emptyHands(body, hold);
  const plan: { waivers?: RuleWaiver[] } =
    hold === "crossed" ? { waivers: [{ rule: "asymmetric-path", reason: `The arms are crossed, one forearm over the other: "${CROSSED_CUE}"` }] } : {};
  return { ...h, plan, held: (cue: string) => checkArmsHeld(cue, 10, hold !== "sides") };
}

const LEGS = /^(hip|knee|ankle|toes)_/;
/**
 * The legs mirror each other and the spine and pelvis stay square, but the arms are left to their braces: crossed on
 * the chest, one forearm lies over the other, which a full mirror pushes through each other.
 */
export function mirroredLegs(body: Body, weight: number): Goal {
  const pairs: [number, number, number][] = [];
  const zero: number[] = [0, 4, 5];
  for (const joint of body.joints) {
    if (joint.side === null && joint.kind === "ball") zero.push(joint.dofStart + 1, joint.dofStart + 2);
    if (joint.side !== "L" || !LEGS.test(joint.name)) continue;
    const twin = body.joints[body.index[`${joint.name.slice(0, -2)}_R`]];
    if (joint.kind === "ball") pairs.push([joint.dofStart, twin.dofStart, 1], [joint.dofStart + 1, twin.dofStart + 1, -1], [joint.dofStart + 2, twin.dofStart + 2, -1]);
    else joint.dofs.forEach((_, n) => pairs.push([joint.dofStart + n, twin.dofStart + n, 1]));
  }
  return ({ q, push }) => {
    for (const [left, right, sign] of pairs) push(weight * (q[left] - sign * q[right]));
    for (const index of zero) push(weight * q[index]);
  };
}

/** Each arm joint changes no more than this over the rep. */
export function checkArmsHeld(cue: string, maxDeg = 10, plane = true): FormCheck {
  // With the arms hanging the elevation plane is undefined and swings freely, so it isn't read.
  const keys = SIDES.flatMap((s) => [`shoulder_${s}.elev`, ...(plane ? [`shoulder_${s}.plane`] : []), `elbow_${s}.flex`]);
  return {
    id: "arms-held",
    label: "Arms held in place",
    cue,
    evaluate: ({ angles }) => {
      const moved = Math.max(...keys.map((k) => Math.max(...angles.map((q) => deg(q[k]))) - Math.min(...angles.map((q) => deg(q[k])))));
      return { pass: moved <= maxDeg, measured: `arm joints move at most ${moved.toFixed(1)}°` };
    },
  };
}

/**
 * The GHD for one exercise: the foot carriage at `travel`, the soles flat on the plate with the lower legs between the
 * rollers, toes up (seated on the pad facing the plate's side) or down (kneeling or lying over the pad).
 */
export function ghdStation(travel: number, toes: "up" | "down") {
  // Toes up, the lifter faces the plate: the machine turns to face them, since a lifter turned 180° sits where the
  // solver's rotation vector is singular and the solve flips between poses.
  const machine = ghdMachine({ footTravel: travel, yawDeg: toes === "up" ? 180 : 0 });
  const padPart = machine.equipment.find((p) => p.id === "ghd.hip_pad")!;
  const pad: Pad = { center: new Vector3(...(padPart.pos as Vec3)), radius: PAD.radius };
  const feet = machine.surfaces!.feet;
  const plate = { origin: new Vector3(...feet.origin), normal: new Vector3(...feet.normal) };
  const rollerY = [0, 1].map((k) => machine.equipment.find((p) => p.id === `ghd.ankle_roller_${k}`)!.pos[1]);
  const ankleY = (rollerY[0] + rollerY[1]) / 2;
  const heelY = toes === "up" ? ankleY - ANKLE_FROM_HEEL : ankleY + ANKLE_FROM_HEEL;
  const along = heelY - feet.origin[1];
  /** The shin anchor that the top roller bears on: the front of the shin with the toes up, the calf side with them down. */
  const underRoller = toes === "up" ? "shinFront" : "shinBack";
  /** Turned, the plate's own left points to the lifter's right. */
  const facing = toes === "up" ? -1 : 1;
  return {
    machine,
    plate,
    pad,
    padCurve: { center: pad.center.toArray() as Vec3, radius: pad.radius, axis: [1, 0, 0] as Vec3 },
    ankle: new Vector3(0, ankleY, plate.origin.z + plate.normal.z * ANKLE_OFF_SOLE),
    underRoller,
    feet: (body: Body, weight = 150): Goal[] =>
      SIDES.flatMap((side) => plantFootFlat(body, side, feet, pointOnPad(feet, along, 0, sideSign(side) * STANCE_X * facing), toes === "up" ? 0 : Math.PI, weight)),
    contacts: [
      { kind: "rest" as const, anchors: SIDES.map((side) => `${underRoller}_${side}`), normal: [0, -1, 0] as Vec3 },
      { kind: "rest" as const, anchors: SIDES.flatMap((side) => [`heel_${side}`, `ballIn_${side}`, `ballOut_${side}`]), normal: feet.normal as Vec3 },
    ],
    required: SIDES.flatMap((side): RequiredContact[] =>
      (["heel", "ballIn"] as const).map((part) => ({ label: `${sideName(side)} ${part} on the plate`, anchor: `${part}_${side}`, part: "ghd.footplate" })),
    ),
    checkFeet: (cue: string): FormCheck => ({
      id: "feet-on-plate",
      label: "Soles on the footplate",
      cue,
      evaluate: (context: CheckContext) =>
        everyFrame(
          context,
          (frame: Frame) =>
            Math.max(...SIDES.flatMap((s) => ["heel", "ballIn", "ballOut"].map((p) => Math.abs(anchorPoint(context.body, frame, `${p}_${s}`).sub(plate.origin).dot(plate.normal))))) *
            100,
          2,
          " cm off the plate",
        ),
    }),
  };
}
