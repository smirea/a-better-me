import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { Contact, FormCheck, LoadAttachment, RequiredContact, RuleWaiver } from "../exercise";
import { carryProp, graspProp, gripCenter, gripShaft, keepGraspSpan, type Grasp } from "../grasp";
import { deg } from "../math";
import { propHandles } from "../machines";
import { canonicalProp, plateGlbId, plateRimContacts } from "../machines/existing-equipment-props";
import { bodyBrace } from "../postures";
import { angleWithin, keepAbove, palmFlatOn, restOnPlane, within, type Goal } from "../solver";

/** What the supine trunk exercises of the bodyweight-core dossier (g01) share: the floor, the arms, the curl checks. */

export const FLOOR = new Vector3();
export const UP = new Vector3(0, 1, 0);

export const both = (name: string) => SIDES.map((side) => `${name}_${side}`);
export const sideName = (side: Side) => (side === "L" ? "Left" : "Right");

/** Anchors resting on the floor wherever the body lands: held on it, carrying, and checked. */
export function floorRest(body: Body, anchors: string[], weight = 40, sink = 0.004) {
  return {
    goals: anchors.map((anchor) => restOnPlane(body, anchor, FLOOR, UP, weight, sink)),
    contact: { kind: "rest", anchors } as Contact,
    required: anchors.map((anchor): RequiredContact => ({ label: anchor, anchor, surfaceY: 0 })),
  };
}

/** Anchors kept off the floor by `height`. */
export const offFloor = (body: Body, anchors: string[], height = 0, weight = 35): Goal[] =>
  anchors.map((anchor) => keepAbove(body, anchor, height, weight));

/** How far the thorax is curled up off the floor, in degrees: 0 lying flat, 90 sitting upright. */
export function thoraxUp(body: Body, frame: Frame): number {
  const spine = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(spine.y, -spine.z));
}

/** How far the chest's outward normal leans from straight up, in degrees: 0 facing the ceiling, 90 facing the feet. */
export function chestOffVertical(body: Body, frame: Frame): number {
  const out = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.max(-1, Math.min(1, out.y))));
}

/** The lowest of the shoulder blades' skin above the floor, in metres. */
export const bladesUp = (body: Body, frame: Frame) => Math.min(...SIDES.map((side) => anchorPoint(body, frame, `blade_${side}`).y));

/** The higher of the buttocks' skin above the floor, in metres. */
export const pelvisUp = (body: Body, frame: Frame) => Math.max(...SIDES.map((side) => anchorPoint(body, frame, `glute_${side}`).y));

/** Lumbar plus thoracic flexion, in degrees. */
export const spineCurl = (a: Record<string, number>) => deg(a["lumbar.flex"] + a["thoracic.flex"]);

/** Arms resting along a lying body, palms down on the floor, fingers toward the feet. */
export function palmsOnFloor(body: Body, xLo: number, xHi: number, y = 0): Goal[] {
  return SIDES.flatMap((side) => [
    ...palmFlatOn(body, side, y, new Vector3(0, 0, 1), 60),
    angleWithin(body, `shoulder_${side}.elev`, 6, 25, 30),
    angleWithin(body, `elbow_${side}.flex`, 0, 20, 30),
    ({ frame, push }) => {
      const x = sideSign(side) * anchorPoint(body, frame, `palm_${side}`).x;
      push(60 * (Math.min(0, x - xLo) + Math.max(0, x - xHi)));
    },
    ...offFloor(body, [`upperArmBackHigh_${side}`, `forearmProx_${side}`, `elbowTip_${side}`], -0.004, 60),
  ]);
}

/**
 * Each palm on its own side of the back of the head, fingertips toward the crown and just short of the other hand's,
 * elbows out: lying, the head rests on the hands, which lie on the floor under it. They touch the head without holding
 * it, so no brace carries load between hand and head.
 */
export function handsBehindHead(body: Body): Goal[] {
  return SIDES.flatMap((side) => {
    const s = sideSign(side);
    const hand = bodyBrace(body, `palm_${side}`, "headBack", {
      weight: 60,
      at: new Vector3(s * 0.055, -0.015, 0),
      fingers: new Vector3(-s * 0.6, 1, 0),
    });
    return [
      ...hand.goals,
      angleWithin(body, `shoulder_${side}.plane`, -10, 25, 30),
      angleWithin(body, `shoulder_${side}.elev`, 95, 135, 30),
      angleWithin(body, `wrist_${side}.flex`, -20, 20, 40),
      angleWithin(body, `wrist_${side}.dev`, -15, 15, 40),
      ...offFloor(body, [`handBack_${side}`, `knuckles_${side}`, `fingertips_${side}`], -0.002, 60),
      // Lying back on the hands, the shoulders ride a little up off the floor: at rest the joint's 6 cm of skin
      // beneath it sinks in deeper than the floor gives, and a turned chest drops the elbow onto it.
      within(({ frame }) => frame.pos[body.index[`shoulder_${side}`]].y, 0.052, 2, 200),
      within(({ frame }) => frame.pos[body.index[`elbow_${side}`]].y, 0.055, 2, 200),
    ];
  });
}

/** The shortest distance between segments a-b and c-d. */
function segmentGap(a: Vector3, b: Vector3, c: Vector3, d: Vector3) {
  const u = b.clone().sub(a);
  const v = d.clone().sub(c);
  const w = a.clone().sub(c);
  const uu = u.dot(u);
  const uv = u.dot(v);
  const vv = v.dot(v);
  const uw = u.dot(w);
  const vw = v.dot(w);
  const den = uu * vv - uv * uv;
  let sc = den < 1e-9 ? 0 : Math.max(0, Math.min(1, (uv * vw - vv * uw) / den));
  let tc = vv < 1e-9 ? 0 : Math.max(0, Math.min(1, (uv * sc + vw) / vv));
  sc = uu < 1e-9 ? 0 : Math.max(0, Math.min(1, (uv * tc - uw) / uu));
  tc = vv < 1e-9 ? 0 : Math.max(0, Math.min(1, (uv * sc + vw) / vv));
  return a.clone().addScaledVector(u, sc).distanceTo(c.clone().addScaledVector(v, tc));
}

/**
 * Each palm on the front of the opposite shoulder, the arms crossed on the chest: the upper arms reach forward and in
 * (the dossier's elevation 50 to 70 in plane 110 to 135), the elbows held off the ribs, and the left forearm stacked
 * over the right, its elbow further forward, so the two cross with room between them.
 */
export function handsOnShoulders(body: Body): Goal[] {
  const apart: Goal = ({ frame, push }) => {
    const at = (name: string) => frame.pos[body.index[name]];
    const knuckles = (side: Side) => anchorPoint(body, frame, `knuckles_${side}`);
    push(200 * Math.max(0, 0.08 - segmentGap(at("elbow_L"), knuckles("L"), at("elbow_R"), knuckles("R"))));
    push(200 * Math.max(0, 0.1 - segmentGap(at("shoulder_L"), at("elbow_L"), at("shoulder_R"), at("elbow_R"))));
  };
  const elbowForward: Record<Side, [number, number]> = { L: [0.33, 0.37], R: [0.26, 0.29] };
  return [
    apart,
    ...SIDES.flatMap((side) => {
      const other: Side = side === "L" ? "R" : "L";
      const s = sideSign(side);
      const hand = bodyBrace(body, `palm_${side}`, `frontRack_${other}`, {
        weight: 60,
        at: side === "L" ? new Vector3(s * 0.01, 0.01, 0.035) : new Vector3(s * 0.01, -0.03, 0.012),
        fingers: new Vector3(-s, 0.4, 0),
      });
      const elbow = (frame: Frame) => thoraxLocal(body, frame, frame.pos[body.index[`elbow_${side}`]].clone());
      return [
        ...hand.goals,
        angleWithin(body, `shoulder_${side}.elev`, 50, 72, 40),
        angleWithin(body, `shoulder_${side}.plane`, 108, 135, 40),
        angleWithin(body, `elbow_${side}.flex`, 125, 145, 40),
        within(({ frame }) => elbow(frame).z, ...elbowForward[side], 300),
        within(({ frame }) => s * elbow(frame).x, -0.02, 0.07, 100),
      ];
    }),
  ];
}

/** The motion rules an arm setting breaks on purpose: crossed arms stack one forearm over the other. */
export function curlArmWaivers(arms: CurlArms): RuleWaiver[] {
  return arms === "shoulders"
    ? [{ rule: "asymmetric-path", reason: 'One forearm lies over the other: "Hands on shoulders: arms crossed on the chest" (dossier)' }]
    : [];
}

/** Points, joints or skin anchors, held at one place in `joint`'s frame through the rep: three `steady` reads each. */
export function heldIn(body: Body, joint: string, points: string[]): ((frame: Frame) => number)[] {
  const local = (frame: Frame, point: string) => {
    const p = body.index[point] !== undefined ? frame.pos[body.index[point]].clone() : anchorPoint(body, frame, point);
    return p.sub(frame.pos[body.index[joint]]).applyQuaternion(frame.rot[body.index[joint]].clone().invert());
  };
  return points.flatMap((point) => (["x", "y", "z"] as const).map((axis) => (frame: Frame) => local(frame, point)[axis]));
}

/** Points held at one place on the floor through the rep, across it and along it: two `steady` reads each. */
export function heldOnFloor(body: Body, points: string[]): ((frame: Frame) => number)[] {
  const at = (frame: Frame, point: string) => (body.index[point] !== undefined ? frame.pos[body.index[point]].clone() : anchorPoint(body, frame, point));
  return points.flatMap((point) => [(frame: Frame) => at(frame, point).x, (frame: Frame) => at(frame, point).z]);
}

/** The pelvis held where it lies: its place and its turn, as `steady` reads. */
export function pelvisHeld(body: Body): ((frame: Frame) => number)[] {
  const axis = (frame: Frame, v: Vector3) => v.applyQuaternion(frame.rot[body.index.pelvis]);
  return [
    (frame) => frame.pos[body.index.pelvis].x,
    (frame) => frame.pos[body.index.pelvis].y,
    (frame) => frame.pos[body.index.pelvis].z,
    (frame) => axis(frame, new Vector3(0, 1, 0)).y,
    (frame) => axis(frame, new Vector3(0, 1, 0)).z,
    (frame) => axis(frame, new Vector3(1, 0, 0)).y,
  ];
}

/** The neck kept from tilting or turning to one side. */
export const neckSquare = (body: Body): Goal[] => [angleWithin(body, "neck.bend", -2, 2, 40), angleWithin(body, "neck.twist", -2, 2, 40)];

/** What the head lies on at the start: the floor, or the hands laced under it. */
export function headDown(body: Body, arms: CurlArms) {
  return arms === "behind-head" ? floorRest(body, both("handBack"), 30) : floorRest(body, ["skullBack"], 30);
}

/** The fingers' grip for hands laid on the body. */
export const OPEN = { L: "open", R: "open" } as const;
export const FLAT = { L: "flat-floor", R: "flat-floor" } as const;

/**
 * The lower half of the back stays on the floor: the buttocks and the small of the back rise no more than `limitCm`
 * above where they lay at the start, every frame.
 */
export function checkLowBackDown(cue: string, limitCm = 1.5, anchors = [...both("glute"), "beltBack", "lowBack"]): FormCheck {
  const low = (body: Body, frame: Frame) => anchors.map((a) => anchorPoint(body, frame, a).y);
  return {
    id: "low-back-down",
    label: "Lower back stays on the floor",
    cue,
    evaluate: (context) => {
      const start = low(context.body, context.frames[0]);
      return everyFrame(context, (frame) => Math.max(...low(context.body, frame).map((y, i) => y - start[i])) * 100, limitCm, " cm of rise off the floor");
    },
  };
}

/** The shoulder blades leave the floor by at least `minCm` at the top. */
export function checkBladesUp(cue: string, minCm: number, maxCm = Infinity): FormCheck {
  return {
    id: "blades-up",
    label: "Shoulder blades leave the floor",
    cue,
    evaluate: ({ body, frames, bottom }) => {
      const up = bladesUp(body, frames[bottom]) * 100;
      return { pass: up >= minCm && up <= maxCm, measured: `shoulder blades ${up.toFixed(1)} cm off the floor at the top` };
    },
  };
}

/** The chest faces between forward and up at the top: its normal `lo` to `hi` degrees off vertical. */
export function checkChestAngle(cue: string, lo = 30, hi = 60): FormCheck {
  return {
    id: "chest-angle",
    label: "Chest faces between forward and up at the top",
    cue,
    evaluate: ({ body, frames, bottom }) => {
      const a = chestOffVertical(body, frames[bottom]);
      return { pass: a >= lo && a <= hi, measured: `chest ${a.toFixed(0)}° off facing straight up at the top (want ${lo}–${hi}°)` };
    },
  };
}

/** The spine curls by at least `minDeg`, lumbar and thoracic together, from the start to the top. */
export function checkSpineCurls(cue: string, minDeg: number): FormCheck {
  return {
    id: "spine-curls",
    label: "The back rounds as it lifts",
    cue,
    evaluate: ({ angles, top, bottom }) => {
      const curl = spineCurl(angles[bottom]) - spineCurl(angles[top]);
      return { pass: curl >= minDeg, measured: `spine curls ${curl.toFixed(0)}° from the start to the top` };
    },
  };
}

/** A joint moves no more than `maxDeg` over the rep, on both sides. */
export function checkJointStill(id: string, label: string, cue: string, key: string, maxDeg: number): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: ({ angles }) => {
      const spans = SIDES.map((side) => {
        const [joint, motion] = key.split(".");
        const values = angles.map((a) => deg(a[`${joint}_${side}.${motion}`] ?? a[key]));
        return Math.max(...values) - Math.min(...values);
      });
      const span = Math.max(...spans);
      return { pass: span <= maxDeg, measured: `${key} moves ${span.toFixed(1)}° over the rep (limit ${maxDeg}°)` };
    },
  };
}

/** A hand stays where it was on the head: the palm's distance from its place on the head changes by at most `limitCm`. */
export function checkHandsOnHead(cue: string, limitCm = 2): FormCheck {
  return {
    id: "hands-on-head",
    label: "Hands stay lightly on the head",
    cue,
    evaluate: (context) => {
      const { body, frames } = context;
      const local = (frame: Frame, side: Side) =>
        anchorPoint(body, frame, `palm_${side}`)
          .sub(frame.pos[body.index.neck])
          .applyQuaternion(frame.rot[body.index.neck].clone().invert());
      const start = SIDES.map((side) => local(frames[0], side));
      return everyFrame(context, (frame) => Math.max(...SIDES.map((side, i) => local(frame, side).distanceTo(start[i]))) * 100, limitCm, " cm of hand travel on the head");
    },
  };
}

/** How the arms are held through a supine curl. */
export type CurlArms = "behind-head" | "floor" | "shoulders" | "chest-weight" | "overhead-weight" | "reach";

/** Hint angles for each arm setting. */
export const ARM_HINTS: Record<CurlArms, Record<string, number>> = {
  "behind-head": { "shoulder.elev": 115, "shoulder.plane": 10, "shoulder.twist": -60, "elbow.flex": 135, "forearm.pron": 0 },
  floor: { "shoulder.elev": 14, "shoulder.plane": 0, "elbow.flex": 8, "forearm.pron": 80 },
  shoulders: { "shoulder.elev": 60, "shoulder.plane": 120, "shoulder.twist": 20, "elbow.flex": 135, "forearm.pron": 0 },
  "chest-weight": { "shoulder.elev": 45, "shoulder.plane": 40, "shoulder.twist": 30, "elbow.flex": 105, "forearm.pron": 0 },
  "overhead-weight": { "shoulder.elev": 90, "shoulder.plane": 90, "shoulder.twist": 0, "elbow.flex": 4, "forearm.pron": 0 },
  reach: { "shoulder.elev": 10, "shoulder.plane": 90, "elbow.flex": 4, "forearm.pron": 0 },
};

const thoraxLocal = (body: Body, frame: Frame, point: Vector3) =>
  point.sub(frame.pos[body.index.thoracic]).applyQuaternion(frame.rot[body.index.thoracic].clone().invert());

/** The point between the two hands' grips. */
export function gripsMid(body: Body, frame: Frame, grasps: Grasp[]) {
  const [l, r] = grasps.map((g) => gripCenter(body, frame, g.side, g.grip, g.handle.radius));
  return l.add(r).multiplyScalar(0.5);
}

/** How far an arm, shoulder to wrist, leans off straight up, in degrees. */
export function armOffVertical(body: Body, frame: Frame, side: Side) {
  const d = frame.pos[body.index[`wrist_${side}`]].clone().sub(frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return deg(Math.acos(Math.max(-1, Math.min(1, d.y))));
}

/** How far an arm, shoulder to wrist, points off level, in degrees: positive above level. */
export function armOffLevel(body: Body, frame: Frame, side: Side) {
  const d = frame.pos[body.index[`wrist_${side}`]].clone().sub(frame.pos[body.index[`shoulder_${side}`]]);
  return deg(Math.atan2(d.y, Math.hypot(d.x, d.z)));
}

/** The thumbs, which carry the plate's roll, point along the chest toward the head. */
function thumbsUpChest(body: Body, grasps: Grasp[]): Goal {
  const sum = new Vector3();
  const up = new Vector3();
  return ({ frame, push }) => {
    sum.set(0, 0, 0);
    for (const g of grasps) sum.add(gripShaft(g.grip).applyQuaternion(frame.rot[body.index[`wrist_${g.side}`]]));
    sum.normalize();
    up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
    push(60 * Math.min(0, sum.dot(up) - 0.92));
  };
}

/** A plate held in both hands by its rim at 3 and 9 o'clock, `kg` of it: the prop, the grasps, and its rim allowances. */
export function heldPlate(kg: number) {
  const plate = canonicalProp("plate", plateGlbId(kg));
  const rims = propHandles(plateGlbId(kg));
  const grasps: Grasp[] = [graspProp("L", "plate", rims.rim_L), graspProp("R", "plate", rims.rim_R)];
  return { plate, grasps, contacts: plateRimContacts(plate) };
}

/** Wrists near straight under a held plate. */
const neutralWrists = (body: Body): Goal[] =>
  SIDES.flatMap((side) => [angleWithin(body, `wrist_${side}.flex`, -12, 12, 80), angleWithin(body, `wrist_${side}.dev`, -12, 12, 80)]);

/** The goals that hold the arms in their setting through the rep; `held` is the plate for the weighted settings. */
export function curlArms(body: Body, arms: CurlArms, held?: ReturnType<typeof heldPlate>): Goal[] {
  switch (arms) {
    case "behind-head":
      return [
        ...handsBehindHead(body),
        ...offFloor(body, [...both("elbowTip"), ...both("upperArmBackHigh")], 0.02, 40),
      ];
    case "floor":
      return palmsOnFloor(body, 0.2, 0.32);
    case "shoulders":
      return handsOnShoulders(body);
    case "chest-weight":
      return [
        keepGraspSpan(body, held!.grasps[0], held!.grasps[1], held!.plate, 300),
        thumbsUpChest(body, held!.grasps),
        // The plate's centre just over the lower sternum, its underside 2 to 4 cm off the chest.
        within(({ frame }) => thoraxLocal(body, frame, gripsMid(body, frame, held!.grasps)).z, 0.2, 0.225, 300),
        within(({ frame }) => thoraxLocal(body, frame, gripsMid(body, frame, held!.grasps)).y, 0.12, 0.17, 300),
        ...offFloor(body, [...both("elbowTip"), ...both("upperArmBackHigh")], 0.01, 40),
        ...neutralWrists(body),
      ];
    case "overhead-weight":
      return [
        keepGraspSpan(body, held!.grasps[0], held!.grasps[1], held!.plate, 300),
        ...SIDES.flatMap((side) => [within(({ frame }) => armOffVertical(body, frame, side), 0, 5, 200), angleWithin(body, `elbow_${side}.flex`, 0, 6, 60)]),
        ...neutralWrists(body),
      ];
    case "reach":
      return SIDES.flatMap((side) => [
        // "Lift your arms slightly off the ground, pointing forward": level or a little above it.
        within(({ frame }) => armOffLevel(body, frame, side), 0, 9, 100),
        angleWithin(body, `elbow_${side}.flex`, 0, 8, 60),
        angleWithin(body, `shoulder_${side}.plane`, 75, 100, 40),
        // The arm's turn runs one way as it swings from beside the hips to in front of the curled trunk; left free, it
        // turned back on itself as the hands cleared the thighs.
        angleWithin(body, `shoulder_${side}.twist`, -60, -15, 60),
        // No narrower than the shoulders: drawn in toward the midline, the upper arms pressed into the chest.
        ...[`elbow_${side}`, `wrist_${side}`].map((joint) =>
          within(({ frame }) => sideSign(side) * (frame.pos[body.index[joint]].x - frame.pos[body.index[`shoulder_${side}`]].x), -0.01, 0.3, 100),
        ),
        angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
        angleWithin(body, `wrist_${side}.dev`, -15, 15, 60),
        ...offFloor(body, [`fingertips_${side}`, `knuckles_${side}`, `elbowTip_${side}`, `palmHeel_${side}`], 0.025, 60),
      ]);
  }
}

/** The checks the arm setting's own cue asks for. */
export function curlArmChecks(arms: CurlArms, cue: string | undefined, held?: ReturnType<typeof heldPlate>): FormCheck[] {
  if (!cue) return [];
  switch (arms) {
    case "behind-head":
      return [checkHandsOnHead(cue)];
    case "chest-weight":
      return [
        {
          id: "weight-near-chest",
          label: "The weight stays close to the chest",
          cue,
          evaluate: (context) =>
            everyFrame(context, (frame) => gripsMid(context.body, frame, held!.grasps).distanceTo(anchorPoint(context.body, frame, "chestFront")) * 100, 12, " cm from the chest"),
        },
      ];
    case "overhead-weight":
      return [
        {
          id: "arms-vertical",
          label: "Arms point straight up",
          cue,
          evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((side) => armOffVertical(context.body, frame, side))), 10, "° off vertical"),
        },
      ];
    case "reach":
      return [
        {
          id: "arms-forward",
          label: "Arms point forward, just off the floor",
          cue,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) =>
                Math.max(
                  ...SIDES.map((side) => Math.abs(armOffLevel(context.body, frame, side))),
                  ...SIDES.map((side) => (anchorPoint(context.body, frame, `fingertips_${side}`).y < 0.01 ? 99 : 0)),
                ),
              10,
              "° off level",
            ),
        },
      ];
    default:
      return [];
  }
}

/** What the arm setting puts in the plan: grips for free hands, or the plate, its grasps, load and allowances. */
export function curlArmPlan(body: Body, arms: CurlArms, held?: ReturnType<typeof heldPlate>) {
  // Arms that ride on the trunk hold their place on it: the shoulders, elbows and wrists in the thorax's frame.
  // Arms that hold a direction in the room keep at least the shoulders where they sit on the trunk.
  const steady =
    arms === "behind-head" || arms === "shoulders" || arms === "chest-weight"
      ? SIDES.flatMap((side) => heldIn(body, "thoracic", [`shoulder_${side}`, `elbow_${side}`, `wrist_${side}`]))
      : arms === "overhead-weight" || arms === "reach"
        ? SIDES.flatMap((side) => heldIn(body, "thoracic", [`shoulder_${side}`]))
        : [];
  if (!held)
    return {
      grips: arms === "floor" ? FLAT : OPEN,
      props: [],
      propState: () => [],
      loads: [] as LoadAttachment[],
      bars: undefined,
      steady,
    };
  return {
    steady,
    grasps: held.grasps,
    contacts: held.contacts,
    props: [held.plate],
    propState: (frame: Frame) => [carryProp(body, frame, held.plate, held.grasps)],
    loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }] as LoadAttachment[],
    bars: [["grip_L", "grip_R"]] as [string, string][],
  };
}
