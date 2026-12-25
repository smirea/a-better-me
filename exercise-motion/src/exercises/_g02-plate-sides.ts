import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, gripCenter, handles, type Grasp } from "../grasp";
import { deg } from "../math";
import { machineSpec } from "../machines/core";
import { canonicalProp, plateGlbId } from "../machines/existing-equipment-props";
import { checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { solesOnFloor, torsoLean } from "./_dumbbells";
import { checkControlledLowering } from "./_tempo";

/**
 * Plates at the sides (g02 dossier): standing upright, hip-width, a plate hanging by the side of the thigh from a
 * straight arm. The pinches hold one or two plates still in the left hand, gripped across their top edge with the
 * fingers on the outer face and the thumb on the inner one; the shrug lifts a plate in each hand by the shoulder
 * blades alone. The shrug's plates have no grip holes in the canonical model, so the same rim pinch stands in for
 * "hook the tips of your four long fingers under the lip while positioning your thumbs on the other side".
 */

const STANCE_X = 0.11;
const GAP = 0.002;

/** How far the trunk leans to the right, away from a load in the left hand, in degrees. */
function sideLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.x, up.y));
}

/** Plates gripped as one block by their top edge: `count` plates of `kg` pressed face to face. */
interface PlateBlock {
  kg: number;
  count: number;
}

function blockOf(o: PlateBlock) {
  const glb = plateGlbId(o.kg);
  const params = machineSpec(glb).params;
  const radius = params.radius as number;
  const thickness = params.thickness as number;
  return { glb, radius, thickness, width: o.count * thickness + (o.count - 1) * GAP };
}

/**
 * The plates one hand pinches, and their grasps. The fingers lie on the outer face and the thumb on the inner, so
 * each plate's local X (its disc axis) points inward and the rim tangent under the thumb runs forward. With more than
 * one plate, the hand grasps the first (inner) plate by a handle as thick as the whole block, centred on the block.
 */
export function pinchedPlates(side: Side, o: PlateBlock) {
  const b = blockOf(o);
  const face = -sideSign(side) as 1 | -1;
  const props = Array.from({ length: o.count }, (_, k) => canonicalProp(`plate_${side}${o.count > 1 ? k : ""}`, b.glb));
  // Plate k's centre sits this far along the block's local X from the block's centre (plate 0 innermost, at +X).
  const along = (k: number) => (b.width - b.thickness) / 2 - k * (b.thickness + GAP);
  const handle = { ...handles.plateRim(b.radius, b.width, 90, face), pos: [along(0), 0.85 * b.radius, 0] as [number, number, number] };
  const grasp = graspProp(side, props[0].id, handle, "pinch");
  const states = (body: Body, frame: Frame) => {
    const first = carryProp(body, frame, props[0], [grasp]);
    const q = first.quat;
    const x = new Vector3(1, 0, 0).applyQuaternion({ x: q[0], y: q[1], z: q[2], w: q[3] } as never);
    return props.map((_, k) => {
      const shift = x.clone().multiplyScalar(along(k) - along(0));
      return { pos: [first.pos[0] + shift.x, first.pos[1] + shift.y, first.pos[2] + shift.z] as [number, number, number], quat: q };
    });
  };
  // The pinch closes the thumb and fingers across the block, so the hand sits as deep in it as it is thick.
  const contacts = Object.fromEntries(props.map((p) => [`${p.id}.`, { [`hand_${side}`]: b.width, [`fingers_${side}`]: b.width }]));
  return { props, grasp, states, contacts, ...b };
}

/** How far the block's inner face stands outside the thigh's outer skin, in metres. */
function offThigh(body: Body, frame: Frame, side: Side, grasp: Grasp, width: number): number {
  const centre = gripCenter(body, frame, side, grasp.grip, grasp.handle.radius);
  const thigh = Math.max(...["hipOuter", "thighOuterMid"].map((a) => sideSign(side) * anchorPoint(body, frame, `${a}_${side}`).x));
  return sideSign(side) * centre.x - width / 2 - thigh;
}

const stand: PoseHints = {
  ...POSTURE_HINTS.standing,
  "hip.flex": 0,
  "hip.abd": 3,
  "knee.flex": 3,
  "clavicle.elev": 0,
  "shoulder.elev": 10,
  "shoulder.plane": -5,
  "shoulder.twist": 0,
  "elbow.flex": 4,
  "forearm.pron": 0,
  "wrist.flex": 0,
  "lumbar.flex": 0,
  "thoracic.flex": 0,
  "neck.flex": 0,
};

/** Standing still and straight, feet hip-width, both arms hanging with the elbows nearly straight. */
const facing = new Vector3();
/** How far the pelvis has turned off facing +Z, in degrees, positive toward the lifter's left. */
export function pelvisYaw(frame: Frame): number {
  facing.set(0, 0, 1).applyQuaternion(frame.rot[0]);
  return deg(Math.atan2(facing.x, facing.z));
}

function standingGoals(body: Body, elbow: [number, number]): Goal[] {
  return [
    ...plantBothFeet(body, STANCE_X, -0.04, 0.12, 0, 140),
    ...SIDES.flatMap((side) => [
      angleWithin(body, `knee_${side}.flex`, 1, 3.5, 80),
      angleWithin(body, `hip_${side}.flex`, -3, 4, 40),
      angleWithin(body, `hip_${side}.rot`, -3, 3, 40),
      angleWithin(body, `clavicle_${side}.prot`, -4, 4, 60),
      angleWithin(body, `elbow_${side}.flex`, elbow[0], elbow[1], 60),
      angleWithin(body, `shoulder_${side}.plane`, -15, 5, 30),
      angleWithin(body, `shoulder_${side}.twist`, -10, 10, 30),
      angleWithin(body, `forearm_${side}.pron`, -10, 10, 30),
      angleWithin(body, `wrist_${side}.flex`, -8, 8, 40),
    ]),
    within(({ frame }) => torsoLean(body, frame), -3, 3, 80),
    within(({ frame }) => sideLean(body, frame), -2, 2, 80),
    within(({ frame }) => pelvisYaw(frame), -2, 2, 150),
    lockAngle(body, "lumbar.flex", 0, 30),
    lockAngle(body, "thoracic.flex", 0, 30),
    lockAngle(body, "neck.flex", 0, 10),
    ...["lumbar", "thoracic", "neck"].flatMap((j) => [angleWithin(body, `${j}.bend`, -2, 2, 40), angleWithin(body, `${j}.twist`, -2, 2, 40)]),
  ];
}

const UPRIGHT_CUE = "Throughout the exercise, continue standing upright with straight legs, and look straight ahead to keep your neck near a neutral position.";

function uprightCheck(cue: string): FormCheck {
  return {
    id: "upright",
    label: "Stands upright",
    cue,
    evaluate: (context) =>
      everyFrame(context, (frame, a) => Math.max(Math.abs(torsoLean(context.body, frame)), Math.abs(sideLean(context.body, frame)), ...SIDES.map((s) => deg(a[`knee_${s}.flex`]))), 5, "° (trunk lean or knee bend)"),
  };
}

export interface PlatePinchOptions {
  id: string;
  catalogId: string;
  name: string;
  plate: PlateBlock;
  checks: FormCheck[];
}

/** A plate block pinched in the left hand by the side, held still; the right arm hangs free. */
export function platePinch(o: PlatePinchOptions) {
  const pinch = pinchedPlates("L", o.plate);
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.plate.kg * o.plate.count,
    loadUnit: "total",
    laterality: "unilateral",
    setup(body) {
      const hold: PoseHints = { ...stand, "shoulder_L.elev": 12 };
      return {
        hints: { start: hold, end: hold },
        isometric: true,
        keyGoals: { start: [], end: [] },
        goals: [
          ...standingGoals(body, [0, 5]),
          angleWithin(body, "shoulder_L.elev", 5, 12, 40),
          angleWithin(body, "wrist_L.dev", -10, 0, 40),
          // "hold the plates with your working arm by your side": the block's inner face a few centimetres off the thigh.
          within(({ frame }) => offThigh(body, frame, "L", pinch.grasp, pinch.width), 0.03, 0.06, 200),
          angleWithin(body, "shoulder_R.elev", 4, 12, 30),
          angleWithin(body, "clavicle_L.elev", -6, 2, 30),
          angleWithin(body, "clavicle_R.elev", -6, 2, 30),
        ],
        effort: true,
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[body.index.wrist_L].y,
        ground: "heel_L",
        props: pinch.props,
        propState: (frame) => pinch.states(body, frame),
        grasps: [pinch.grasp],
        grips: { L: "pinch", R: "relaxed" },
        contacts: pinch.contacts,
        loads: [{ anchor: "grip_L", share: 1, grip: "hang" }],
        support: { kind: "standing" },
        phaseLabels: ["Hold", "Hold", "Hold", "Hold"],
        required: solesOnFloor(),
        checks: [
          {
            id: "arm-by-side",
            label: "Working arm straight by the side",
            cue: "Stand upright to lift the plates off the elevated object or ground, and hold the plates with your working arm by your side.",
            evaluate: (context) =>
              everyFrame(context, (frame, a) => Math.max(deg(a["elbow_L.flex"]) - 10, (offThigh(context.body, frame, "L", pinch.grasp, pinch.width) - 0.1) * 100), 0, " (elbow past 10° or plate over 10 cm off the thigh)"),
          },
          {
            id: "no-lean",
            label: "Trunk doesn't lean away from the plate",
            cue: "Continue firmly holding the plates together while standing upright until you have completed your set's target duration.",
            evaluate: (context) => everyFrame(context, (frame) => Math.abs(sideLean(context.body, frame)), 3, "° of side lean"),
          },
          uprightCheck("Continue firmly holding the plates together while standing upright until you have completed your set's target duration."),
          ...o.checks,
        ],
        cameraHint: { view: "Angle", azimuthDeg: 40, elevationDeg: 10 },
      };
    },
  });
}

export interface PlateShrugOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
}

/** A plate hanging by each thigh, lifted by shrugging the shoulders. */
export function plateShrug(o: PlateShrugOptions) {
  const hands = SIDES.map((side) => pinchedPlates(side, { kg: o.kg, count: 1 }));
  const shrugCue = "Shrug your shoulders straight up toward your earlobes through the full range of motion you can to lift the plates upward.";
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "perSide",
    setup(body) {
      const down: PoseHints = { ...stand, "clavicle.elev": -7 };
      return {
        hints: { start: down, end: { ...down, "clavicle.elev": 30 } },
        goals: [
          ...standingGoals(body, [0, 12]),
          mirrored(body, 200),
          ...SIDES.flatMap((side, i) => [
            angleWithin(body, `shoulder_${side}.elev`, 5, 12, 40),
            within(({ frame }) => offThigh(body, frame, side, hands[i].grasp, hands[i].width), 0.02, 0.05, 200),
          ]),
        ],
        effort: true,
        keyGoals: {
          start: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, -10, -5, 60)),
          end: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, 27, 34, 60)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => SIDES.reduce((sum, side) => sum + anchorPoint(body, frame, `shoulderTop_${side}`).y, 0),
        ground: "heel_L",
        props: hands.flatMap((h) => h.props),
        propState: (frame) => hands.flatMap((h) => h.states(body, frame)),
        grasps: hands.map((h) => h.grasp),
        contacts: Object.assign({}, ...hands.map((h) => h.contacts)),
        loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
        support: { kind: "standing" },
        tempo: { lower: 1.5, bottom: 0.4, raise: 2.0, top: 0.3 },
        phaseLabels: ["Shrug", "Top", "Lower", "Bottom"],
        required: solesOnFloor(),
        checks: [
          {
            id: "shrug-range",
            label: "Shoulders shrug through their range",
            cue: shrugCue,
            evaluate: ({ angles, top, bottom }) => {
              const rise = Math.min(...SIDES.map((side) => deg(angles[bottom][`clavicle_${side}.elev`] - angles[top][`clavicle_${side}.elev`])));
              return { pass: rise >= 25, measured: `shoulder blades rise ${rise.toFixed(0)}°` };
            },
          },
          {
            id: "stretched-bottom",
            label: "Shoulders drop below rest at the bottom",
            cue: "At the bottom, your shoulders should ideally be positioned a little lower than where they are normally situated while standing at rest due to the downward stretch that the weights can provide.",
            evaluate: ({ angles, top }) => {
              const elev = Math.max(...SIDES.map((side) => deg(angles[top][`clavicle_${side}.elev`])));
              return { pass: elev <= 0, measured: `shoulder blades ${elev.toFixed(0)}° from rest at the bottom` };
            },
          },
          {
            id: "no-upright-row",
            label: "Not an upright row",
            cue: "You should not turn this shrug into an upright row, but it is not problematic if your elbows naturally bend a bit rather than remaining completely straight.",
            evaluate: (context) => everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => deg(a[`elbow_${side}.flex`]))), 15, "° of elbow bend"),
          },
          uprightCheck(UPRIGHT_CUE),
          checkNeutralNeck(UPRIGHT_CUE),
          checkControlledLowering("Reverse the motion by allowing your shoulders to descend fully in a controlled manner to lower the plates.", "toEnd"),
        ],
        cameraHint: { view: "Front", azimuthDeg: 20, elevationDeg: 8 },
      };
    },
  });
}
