import { Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { HandleSpec } from "../contracts";
import { footContact, type Contact, type FormCheck, type RequiredContact } from "../exercise";
import { graspProp, holdGrasp, type Grasp } from "../grasp";
import { deg } from "../math";
import { dumbbellProp } from "../machines";
import type { PropState } from "../equipment";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, kneeOffFootLine, lockAngle, mirrored, plantFoot, restOnPlane, within, type Goal } from "../solver";
import { holdShouldersSet } from "./_arms";
import { sideName, SOLE_POINTS } from "./_dumbbells";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Glute bridges on the floor with a dumbbell lying across the hip crease: both feet flat (`both`), one foot with the
 * other leg held up straight (`single`), or the soles pressed together with the knees out (`frog`, the frog pump).
 */
export type BridgeKind = "both" | "single" | "frog";

const FLOOR = new Vector3();
const UP = new Vector3(0, 1, 0);
/**
 * The shoulder blades stay on the floor while the hips rise and the trunk tips head-down: the upper back rounds a
 * little and the neck bends, so the head rests on the floor ("you can rest the back of your head on the ground")
 * rather than the neck's base driving into it.
 */
const BLADES = ["blade_L", "blade_R"];

/** The dumbbell's handle centre from the hip joints, in the frame halfway between the pelvis and the thighs. */
const DUMBBELL_AT = new Vector3(0, -0.01, 0.222);
/** A dumbbell's head outer-top bevel: where each cupped hand steadies the dumbbell on the hips. */
const HEAD_X = 0.145;
const HEAD_TOP = 0.078;

const pelvisTurn = new Quaternion();
const crease = new Quaternion();
const xAxis = new Vector3(1, 0, 0);
const thigh = new Vector3();
const toPelvis = new Quaternion();

/** A hip's flexion read off the frame, in radians: the thigh's swing forward of the pelvis's long axis. */
function hipFlexion(body: Body, frame: Frame, side: Side): number {
  toPelvis.copy(frame.rot[body.index.pelvis]).invert();
  thigh.subVectors(frame.pos[body.index[`knee_${side}`]], frame.pos[body.index[`hip_${side}`]]).applyQuaternion(toPelvis);
  return Math.atan2(thigh.z, -thigh.y);
}

/**
 * The dumbbell lying across the hip crease: turned halfway between the pelvis and the thighs, so it sits in the fold
 * whatever the hips do, its handle running across the body.
 */
function dumbbellOnHips(body: Body, frame: Frame): PropState {
  const flex = (hipFlexion(body, frame, "L") + hipFlexion(body, frame, "R")) / 2;
  pelvisTurn.copy(frame.rot[body.index.pelvis]).multiply(crease.setFromAxisAngle(xAxis, -Math.max(0, flex) / 2));
  const pos = DUMBBELL_AT.clone()
    .applyQuaternion(pelvisTurn)
    .add(new Vector3().addVectors(frame.pos[body.index.hip_L], frame.pos[body.index.hip_R]).multiplyScalar(0.5));
  return { pos: [pos.x, pos.y, pos.z], quat: [pelvisTurn.x, pelvisTurn.y, pelvisTurn.z, pelvisTurn.w] };
}

/** A cupped hand gripping the top-outer bevel of one dumbbell head, fingers curled over the head. */
const headTop = (side: Side): HandleSpec => ({
  pos: [sideSign(side) * HEAD_X, 0.01, HEAD_TOP],
  axis: [-0.4 * sideSign(side), 0.92, 0],
  palmNormal: [-0.45 * sideSign(side), 0, -0.89],
  radius: 0.08,
  length: 0,
  grip: "ball",
});

const v = new Vector3();
const w = new Vector3();
/**
 * The angle at the hip from the knee to the shoulder, seen from the side, in degrees: 180 is one straight line, less
 * is the hips sagging below it, more the hips pushed past it.
 */
export function kneeHipShoulder(body: Body, frame: Frame, side: Side): number {
  const hip = frame.pos[body.index[`hip_${side}`]];
  v.subVectors(frame.pos[body.index[`knee_${side}`]], hip);
  w.subVectors(frame.pos[body.index[`shoulder_${side}`]], hip);
  const a = Math.atan2(v.y, v.z);
  const b = Math.atan2(w.y, w.z);
  let d = deg(a - b);
  while (d < 0) d += 360;
  while (d >= 360) d -= 360;
  return d;
}

const lowestGlute = (body: Body, frame: Frame) => Math.min(...["glute_L", "glute_R", "gluteLow_L", "gluteLow_R"].map((n) => anchorPoint(body, frame, n).y));

/** The pelvis's roll off level, in degrees: one hip higher than the other. */
function pelvisRoll(body: Body, frame: Frame): number {
  const l = frame.pos[body.index.hip_L];
  const r = frame.pos[body.index.hip_R];
  return deg(Math.atan2(l.y - r.y, l.x - r.x));
}

interface Variant {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** The sides whose foot stays planted. */
  feet: Side[];
  cues: { top: string; arch: string; touch: string; feet: string };
}

const VARIANTS: Record<BridgeKind, Variant> = {
  both: {
    id: "dumbbell-glute-bridge",
    catalogId: "1a35c6f170d880c5867ce22eefbc7cb7",
    name: "Dumbbell Glute Bridge",
    loadKg: 30,
    feet: ["L", "R"],
    cues: {
      top: "At the end of the lifting phase, you should be able to draw a straight line from your knee through your hip to your shoulder when viewed from the side.",
      arch: "Focus on moving your hips and avoid excessively arching your lower back.",
      touch: "Reverse the movement by lowering your hips in a controlled manner until you can lightly contact the ground with your buttocks.",
      feet: "Lift your hips up off the ground by driving your heels into the ground and squeezing your glutes while continuing to hold the dumbbell in the crease of your hips.",
    },
  },
  single: {
    id: "single-leg-dumbbell-glute-bridge",
    catalogId: "2f45c6f170d8806cb6fdd5f6e6186759",
    name: "Single-Leg Dumbbell Glute Bridge",
    loadKg: 14,
    feet: ["L"],
    cues: {
      top: "At the top, you should be able to draw a straight line from your knee through your hip to your shoulder when viewed from the side (on the side of your body with the foot contacting the ground).",
      arch: "Focus on moving your hip and avoid excessively arching your lower back.",
      touch: "Reverse the movement by lowering your hips in a controlled manner until you can lightly contact the ground with your buttocks.",
      feet: "Lift your hips up off the ground by driving your heel into the ground and squeezing your glute while continuing to hold the dumbbell in the crease of your hips.",
    },
  },
  frog: {
    id: "dumbbell-frog-pump",
    catalogId: "2475c6f170d880a9a73df6833698d8c0",
    name: "Dumbbell Frog Pump",
    loadKg: 20,
    feet: ["L", "R"],
    cues: {
      top: "At the end of the lifting phase, you ideally should be able to draw a straight line from your knees through your hips to your shoulders when viewed from the side if you have the mobility to perform the full range of motion.",
      arch: "Focus on moving your hips and avoid arching your lower back excessively.",
      touch: "Reverse the movement by lowering your hips in a controlled manner until you are able to lightly contact the ground with your buttocks.",
      feet: "The outer aspect of your feet (on the side of your little toes) should be firmly in contact with the ground.",
    },
  },
};

/** Heels this far either side of the midline and this far toward the feet from where the hips start: "shoulder-width apart", ~0.5 m ahead of the hips. */
const STANCE_X = 0.145;
const HEEL_Z = 0.48;
/** "You can point your toes forward or slightly out to the sides": matched to the hip-to-ankle line at the start. */
const TOE_OUT = 0.235;

const pelvisAxis = new Vector3();
/** The pelvis's cranial (+Y) axis vertical component: stays above -0.485 so pitch stays inside the -120° Euler wrap. */
const pelvisCranialY = (frame: Frame) => pelvisAxis.set(0, 1, 0).applyQuaternion(frame.rot[0]).y;

export function dumbbellBridge(kind: BridgeKind) {
  const variant = VARIANTS[kind];
  const single = kind === "single";
  const frog = kind === "frog";
  const props = [dumbbellProp("db")];
  const grasps: Grasp[] = SIDES.map((side) => graspProp(side, "db", headTop(side)));
  const working: Side = "L";

  const footPoints = (side: Side) => (frog ? [`footOuter_${side}`, `heelOuter_${side}`] : SOLE_POINTS.map((p) => `${p}_${side}`));
  const feetRequired: RequiredContact[] = variant.feet.flatMap((side) =>
    footPoints(side).map((anchor) => ({ label: `${sideName(side)} ${anchor.replace(/_[LR]$/, "")}`, anchor, surfaceY: 0 })),
  );

  const checks: FormCheck[] = [
    {
      id: "straight-line-top",
      label: "Knee, hip and shoulder in a line at the top",
      cue: variant.cues.top,
      evaluate: ({ body, frames, bottom }) => {
        const line = kneeHipShoulder(body, frames[bottom], working);
        return { pass: line >= 168 && line <= 190, measured: `knee–hip–shoulder ${line.toFixed(0)}° at the top` };
      },
    },
    {
      id: "no-arch",
      label: "Lower back doesn't arch",
      cue: variant.cues.arch,
      evaluate: (context) => everyFrame(context, (_, a) => -deg(a["lumbar.flex"]), 5, "° of lumbar extension"),
    },
    {
      id: "light-touch",
      label: "Buttocks lightly touch at the bottom",
      cue: variant.cues.touch,
      evaluate: ({ body, frames, top }) => {
        const gap = lowestGlute(body, frames[top]) * 100;
        return { pass: gap >= -0.5 && gap <= 1.5, measured: `buttocks ${gap.toFixed(1)} cm off the floor at the bottom` };
      },
    },
    {
      id: "feet-planted",
      label: frog ? "Outer edges of the feet stay down" : "Working feet stay flat",
      cue: variant.cues.feet,
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...feetRequired.map((r) => Math.abs(anchorPoint(context.body, frame, r.anchor).y))) * 1000, 12, " mm off the floor"),
    },
    checkControlledLowering(variant.cues.touch, "toEnd"),
  ];
  if (single) {
    checks.push(
      {
        id: "free-leg-up",
        label: "The other foot stays off the ground, knee straight",
        cue: "Keep one foot off the ground throughout the set you perform with your other side.",
        evaluate: (context) =>
          everyFrame(
            context,
            (frame, a) => Math.max(0.1 - anchorPoint(context.body, frame, "heel_R").y, 0) * 100 + Math.max(0, deg(a["knee_R.flex"]) - 15),
            0,
            " (cm the heel sits under 10 cm, plus degrees of knee bend past 15)",
          ),
      },
      {
        id: "pelvis-level",
        label: "Pelvis stays level",
        cue: "At the top, you should be able to draw a straight line from your knee through your hip to your shoulder when viewed from the side (on the side of your body with the foot contacting the ground).",
        evaluate: (context) => everyFrame(context, (frame) => Math.abs(pelvisRoll(context.body, frame)), 6, "° of pelvic roll"),
      },
    );
  }
  if (frog) {
    checks.push(
      {
        id: "soles-together",
        label: "Soles stay pressed together",
        cue: "Keep the soles of your feet pressed together and your knees spread apart.",
        evaluate: (context) =>
          everyFrame(context, (frame) => anchorPoint(context.body, frame, "ballIn_L").distanceTo(anchorPoint(context.body, frame, "ballIn_R")) * 100, 3, " cm between the soles"),
      },
      {
        id: "knees-out",
        label: "Knees spread apart",
        cue: "Keep the soles of your feet pressed together and your knees spread apart.",
        evaluate: (context) =>
          everyFrame(context, (frame) => -(frame.pos[context.body.index.knee_L].x - frame.pos[context.body.index.knee_R].x) * 100, -50, " cm (negative: the knees this far apart)"),
      },
    );
  }

  return composeExercise({
    id: variant.id,
    catalogId: variant.catalogId,
    name: variant.name,
    defaultLoadKg: variant.loadKg,
    loadUnit: "total",
    laterality: single ? "unilateral" : undefined,
    setup(body, ctx) {
      const lying: PoseHints = {
        "root.y": 0.1,
        "root.pitch": -90,
        "hip.flex": 50,
        "hip.abd": 2,
        "knee.flex": 120,
        "ankle.dorsi": -10,
        "shoulder.elev": 20,
        "shoulder.plane": 30,
        "elbow.flex": 100,
        "forearm.pron": 0,
        "neck.flex": 5,
      };
      const freeLeg: PoseHints = single ? { "hip_R.flex": 50, "knee_R.flex": 4, "ankle_R.dorsi": -10, "hip_R.abd": 4 } : {};
      const frogLegs: PoseHints = frog ? { "hip.flex": 55, "hip.abd": 42, "hip.rot": 30, "knee.flex": 108, "ankle.inv": 22, "ankle.dorsi": -15 } : {};
      const bottom = { ...lying, ...frogLegs, ...freeLeg };
      const top = {
        ...bottom,
        "root.y": 0.28,
        "root.pitch": -115,
        "hip.flex": frog ? 5 : 0,
        ...(single ? { "hip_R.flex": 25 } : {}),
        "knee.flex": frog ? 104 : 108,
        "ankle.dorsi": -20,
        "elbow.flex": 70,
        "thoracic.flex": 12,
        "neck.flex": 25,
      };
      const hands = grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 260, align: 4, palm: 2, wrist: 2 }));
      const feetGoals: Goal[] = frog
        ? [
            // The outer edges' anchors sit inside the drawn foot, so they rest a little above the floor.
            ...SIDES.flatMap((side) => [
              restOnPlane(body, `footOuter_${side}`, FLOOR, UP, 500, -0.008),
              restOnPlane(body, `heelOuter_${side}`, FLOOR, UP, 600, -0.002),
              keepAbove(body, `ballOut_${side}`, 0.005, 150),
              angleWithin(body, `ankle_${side}.dorsi`, -30, -5, 30),
            ]),
            ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 95, 112, 40)),
            within(({ frame }) => anchorPoint(body, frame, "ballIn_L").distanceTo(anchorPoint(body, frame, "ballIn_R")), 0.018, 0.025, 450),
            within(({ frame }) => anchorPoint(body, frame, "heel_L").distanceTo(anchorPoint(body, frame, "heel_R")), 0, 0.03, 200),
            ...SIDES.flatMap((side) => [angleWithin(body, `hip_${side}.abd`, 36, 44, 40), angleWithin(body, `ankle_${side}.inv`, 15, 28, 40)]),
          ]
        : variant.feet.flatMap((side) => [
            ...plantFoot(body, side, new Vector3(sideSign(side) * STANCE_X, 0, HEEL_Z), TOE_OUT, 600),
            within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
            angleWithin(body, `hip_${side}.rot`, -6, 6, 40),
            angleWithin(body, `hip_${side}.flex`, -2, 68, 80),
            angleWithin(body, `ankle_${side}.dorsi`, -41, 10, 20),
            angleWithin(body, `ankle_${side}.inv`, -4, 4, 40),
          ]);
      const freeLegGoals: Goal[] = single
        ? [
            angleWithin(body, "knee_R.flex", 4, 10, 60),
            angleWithin(body, "hip_R.abd", 6, 12, 40),
            angleWithin(body, "hip_R.rot", -5, 5, 30),
            angleWithin(body, "ankle_R.dorsi", -5, 10, 30),
            // The free thigh stays in line with the working one.
            within(({ frame }) => deg(hipFlexion(body, frame, "R") - hipFlexion(body, frame, "L")), -4, 4, 2),
            within(({ frame }) => anchorPoint(body, frame, "heel_R").y, 0.14, 1, 200),
            within(({ frame }) => pelvisRoll(body, frame), -3, 3, 20),
            within(({ frame }) => (frame.pos[body.index.hip_L].x + frame.pos[body.index.hip_R].x) / 2, -0.01, 0.01, 300),
          ]
        : [];
      const contacts: Contact[] = [
        ...(frog
          ? SIDES.map((side) => ({ kind: "rest" as const, anchors: footPoints(side) }))
          : variant.feet.map((side) => footContact(side))),
        { kind: "rest", anchors: BLADES },
        { kind: "rest", anchors: ["occiput"] },
      ];
      return {
        hints: { start: bottom, end: top },
        goals: [
          ...BLADES.map((anchor) => restOnPlane(body, anchor, FLOOR, UP, 500, 0.002)),
          restOnPlane(body, "occiput", FLOOR, UP, 20, -0.024),
          keepAbove(body, "skullBack", 0.036, 250),
          keepAbove(body, "headBack", 0.036, 250),
          within(({ frame }) => pelvisCranialY(frame), -0.485, 0.1, 160),
          ...feetGoals,
          ...freeLegGoals,
          ...hands,
          ...(single ? [] : [mirrored(body, 40)]),
          // The knees rise straight over the feet.
          ...(frog ? [] : variant.feet.map((side) => angleWithin(body, `hip_${side}.abd`, 0, 8, 60))),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `shoulder_${side}.elev`, 36, 44, 45),
            angleWithin(body, `shoulder_${side}.plane`, 22, 34, 35),
            angleWithin(body, `wrist_${side}.flex`, -22, 22, 80),
            angleWithin(body, `wrist_${side}.dev`, -12, 12, 80),
          ]),
          ...["elbowTip_L", "elbowTip_R", "upperArmBack_L", "upperArmBack_R", "upperArmBackHigh_L", "upperArmBackHigh_R", "upperArmBackLow_L", "upperArmBackLow_R"].map((a) => keepAbove(body, a, 0.005, 80)),
          ...["glute_L", "glute_R", "gluteLow_L", "gluteLow_R"].map((a) => keepAbove(body, a, 0, 60)),
          ...holdShouldersSet(body, SIDES, { elev: [-8, 12], prot: [-10, 6] }),
          lockAngle(body, "lumbar.flex", 0, 120),
          lockAngle(body, "lumbar.twist", 0, 80),
          angleWithin(body, "thoracic.flex", -2, 11, 60),
          ...["lumbar", "thoracic"].flatMap((segment) => ["bend", "twist"].map((motion) => angleWithin(body, `${segment}.${motion}`, -2, 2, 60))),
          angleWithin(body, "neck.flex", 0, 16, 120),
          angleWithin(body, "neck.bend", -5, 5, 30),
          angleWithin(body, "neck.twist", -5, 5, 30),
        ],
        // The shoulders and the feet stay where they are set on the floor.
        steady: [
          ...[...BLADES, ...(frog ? ["footOuter_L", "footOuter_R", "heelOuter_L", "heelOuter_R"] : [])].flatMap((anchor) => [
            (frame: Frame) => anchorPoint(body, frame, anchor).x,
            (frame: Frame) => anchorPoint(body, frame, anchor).z,
          ]),
          (frame: Frame) => frame.pos[body.index.pelvis].x,
        ],
        effort: true,
        keyGoals: {
          start: [
            within(({ frame }) => lowestGlute(body, frame), 0.002, 0.008, 600),
            angleWithin(body, "thoracic.flex", -2, 4, 80),
            ...(frog ? [] : [within(({ frame }) => frame.pos[body.index.pelvis].z, 0.0, 0.05, 200)]),
            ...(frog ? [] : variant.feet.map((side) => angleWithin(body, `knee_${side}.flex`, 98, 116, 40))),
          ],
          end: [
            within(({ frame }) => kneeHipShoulder(body, frame, working), 170, 176, 12),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd", 0.5),
        progress: (frame) => frame.pos[body.index.pelvis].y,
        ground: frog ? "heelOuter_L" : "heel_L",
        props,
        propState: (frame) => [dumbbellOnHips(body, frame)],
        grasps,
        loads: [{ anchor: "pelvisFront", share: 1, grip: "rest" }],
        support: { kind: "planted", contacts, passive: ["neck"] },
        required: [
          ...feetRequired,
          ...BLADES.map((anchor) => ({ label: `${anchor === "blade_L" ? "Left" : "Right"} shoulder blade`, anchor, surfaceY: 0 })),
        ],
        checks,
        waivers: frog
          ? undefined
          : [
              {
                rule: "toe-out",
                reason:
                  "Lying on the back, the pelvis tips past vertical as the hips rise, so the direction it faces points at the head while the feet point along the body as the catalog sets them: \"Based on what feels comfortable to you, you can point your toes forward or slightly out to the sides.\"",
              },
            ],
        cameraHint: { view: "Side", elevationDeg: 10 },
      };
    },
  });
}
