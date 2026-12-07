import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { Contact, FormCheck, LoadAttachment, RequiredContact } from "../exercise";
import { deg } from "../math";
import { ankleWeightState, smallProp } from "../machines";
import { handOnHip } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, restOnPlane, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Lying on the right side with the top hand on the hip, the bottom arm reaching overhead along the floor under the head,
 * the outside of the bottom ribs, hip, thigh, knee and foot on the floor, the bottom leg marched forward with its knee
 * bent, the top (left) leg straight and in line with the trunk. The catalog's photos prop the trunk on the bottom
 * forearm, which takes about 50° of side bend this body's spine doesn't have; its instructions lie flat instead ("rest the
 * bottom side of your head on the hand of your bottom arm by situating your upper arm out to the side").
 */
const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();
const LOAD_KG = 3;

/** The belt buckle's laser: the pelvis's forward direction tipped up off level, in degrees. */
function buckleTilt(body: Body, frame: Frame) {
  const ahead = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.max(-1, Math.min(1, ahead.y))));
}

export function sideLyingAbduction(config: { id: string; catalogId: string; name: string; weighted: boolean }) {
  const { weighted } = config;
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: weighted ? LOAD_KG : 0,
    loadUnit: weighted ? "perSide" : "total",
    laterality: "unilateral",
    setup(body) {
      const hip = handOnHip(body, "L");
      const lying: Record<string, number> = {
        "root.x": 0.05,
        "root.y": 0.18,
        "root.roll": 88,
        "shoulder_R.elev": 172,
        "shoulder_R.plane": 0,
        "elbow_R.flex": 10,
        "forearm_R.pron": 0,
        "shoulder_L.elev": 20,
        "elbow_L.flex": 90,
        "hip_R.flex": 54,
        "hip_R.abd": -2,
        "knee_R.flex": 86,
        "hip_L.flex": 0,
        "hip_L.abd": -8,
        "knee_L.flex": 2,
        "ankle.dorsi": 0,
      };
      const raised = { ...lying, "hip_L.abd": 32 };
      const bottom = ["hipOuter_R", "thighOuterMid_R", "kneeOuter_R", "footOuter_R"];
      /** Whichever side of the upper arm turns down carries it: the contact rests on its lowest. */
      const arm = ["upperArmInner_R", "upperArmBack_R", "upperArmFront_R", "upperArmBackHigh_R"];
      const lock = (key: string, lo: number, hi: number, weight = 40) => angleWithin(body, key, lo, hi, weight);
      const goals: Goal[] = [
        restOnPlane(body, "upperArmInner_R", FLOOR, UP, 60, -0.022),
        ...bottom.map((a) => restOnPlane(body, a, FLOOR, UP, a === "kneeOuter_R" ? 200 : 120, a === "hipOuter_R" ? 0.002 : a === "kneeOuter_R" ? -0.002 : -0.007)),
        ...arm.map((a) => keepAbove(body, a, 0.02, 60)),
        keepAbove(body, "flank_R", 0.028, 60),
        ...["elbowTip_R", "forearmMid_R", "wristCuff_R", "palm_R", "handBack_R", "knuckles_R", "fingertips_R"].map((a) => keepAbove(body, a, 0.012, 40)),
        keepAbove(body, "headSide_R", 0.008, 40),
        ...["calfOuter_R", "calf_R", "shin_R", "ankleOuter_R"].map((a) => keepAbove(body, a, 0.018, 80)),
        ...hip.goals,
        lock("shoulder_R.elev", 165, 175),
        lock("shoulder_R.plane", -10, 10, 20),
        lock("shoulder_R.twist", -10, 10, 20),
        lock("elbow_R.flex", 5, 15),
        lock("wrist_R.flex", -10, 10),
        lock("wrist_R.dev", -10, 10),
        lock("hip_R.flex", 50, 58, 60),
        lock("hip_R.abd", -8, 2),
        lock("hip_R.rot", -4, 4),
        lock("knee_R.flex", 82, 92, 60),
        lock("ankle_R.dorsi", -5, 5),
        ...SIDES.flatMap((side) => [lock(`toes_${side}.ext`, 0, 5, 20), lock(`clavicle_${side}.elev`, 0, 10), lock(`clavicle_${side}.prot`, -5, 5)]),
        lock("hip_L.flex", -4, 6, 60),
        lock("hip_L.rot", -3, 3, 80),
        lock("knee_L.flex", 2, 6, 60),
        lock("ankle_L.dorsi", -10, 10, 30),
        lock("lumbar.flex", -4, 6, 30),
        lock("thoracic.flex", -2, 4, 30),
        lock("lumbar.bend", -4, 4, 30),
        lock("thoracic.bend", -4, 4, 30),
        lock("lumbar.twist", -3, 3, 30),
        lock("thoracic.twist", -3, 3, 30),
        lock("neck.flex", -3, 6, 25),
        lock("neck.bend", -6, 6, 25),
        lock("neck.twist", -3, 3, 25),
        within(({ frame }) => buckleTilt(body, frame), -6, 6, 6),
      ];
      const contacts: Contact[] = [
        { kind: "rest", anchors: arm },
        { kind: "rest", anchors: bottom },
      ];
      const required: RequiredContact[] = bottom.map((anchor) => ({ label: anchor, anchor, surfaceY: 0 }));
      // One cuff, on the working leg: the bottom leg's would sit between its ankle and the floor.
      const props = weighted ? [smallProp("weight_L", "prop-ankle-weight")] : [];
      const loads: LoadAttachment[] = weighted ? [{ anchor: "ankleCuff_L", share: 1, grip: "hang" }] : [];
      const checks: FormCheck[] = [
        {
          id: "range",
          label: "Top leg lifts through its range",
          cue: "Lift your top leg straight upward through your hip’s available range of motion while keeping that side’s knee straight and the rest of your body stationary.",
          evaluate: ({ angles, bottom: peak }) => {
            const abd = deg(angles[peak]["hip_L.abd"]);
            const knee = deg(angles[peak]["knee_L.flex"]);
            return { pass: abd >= 25 && knee <= 8, measured: `top hip abducted ${abd.toFixed(0)}°, knee ${knee.toFixed(0)}° at the top` };
          },
        },
        {
          id: "thigh-in-line",
          label: "Top leg stays in line with the trunk",
          cue: "Avoid rolling your hips backward or bringing your top leg forward toward your chest during this exercise, which are common technical errors.",
          evaluate: (context) =>
            everyFrame(context, (_, a) => Math.max(deg(a["hip_L.flex"]), -5 - deg(a["hip_L.flex"])), 10, "° of top hip flexion"),
        },
        {
          id: "buckle-level",
          label: "Belt buckle points straight ahead",
          cue: "Strive to keep the laser beam pointing straight forward, parallel to the ground, throughout the movement.",
          evaluate: (context) => {
            const start = buckleTilt(context.body, context.frames[context.top]);
            return everyFrame(context, (frame) => Math.abs(buckleTilt(context.body, frame) - start), 5, "° of the buckle tipping");
          },
        },
        {
          id: "foot-touches",
          label: "Top foot comes back down to the floor",
          cue: "Reverse the motion by allowing your top leg to descend in a controlled manner until the inner aspect of its foot lightly contacts the ground.",
          evaluate: ({ body: b, frames, top }) => {
            const gap = Math.min(anchorPoint(b, frames[top], "ballIn_L").y, anchorPoint(b, frames[top], "ankleInner_L").y) * 100;
            return { pass: gap <= 2 && gap >= -0.8, measured: `inner foot ${gap.toFixed(1)} cm off the floor at the bottom` };
          },
        },
        checkControlledLowering("Reverse the motion by allowing your top leg to descend in a controlled manner", "toEnd"),
      ];
      return {
        hints: { start: lying, end: raised },
        goals,
        effort: true,
        keyGoals: {
          start: [restOnPlane(body, "ballIn_L", FLOOR, UP, 60, 0), keepAbove(body, "ballIn_L", -0.002, 100)],
          end: [angleWithin(body, "hip_L.abd", 28, 38, 60)],
        },
        steady: ["hipOuter_R", "kneeOuter_R", "footOuter_R", "upperArmInner_R"].flatMap((a) => [
          (frame: Frame) => anchorPoint(body, frame, a).x,
          (frame: Frame) => anchorPoint(body, frame, a).z,
        ]),
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[body.index.ankle_L].y,
        ground: "hipOuter_R",
        grips: { L: "open", R: "relaxed" },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Lift", "Top", "Lower", "Down"],
        props,
        propState: weighted ? (frame) => [ankleWeightState(body, frame, "L")] : undefined,
        loads,
        support: { kind: "planted", contacts, braces: [hip.brace] },
        required,
        checks,
        cameraHint: { view: "Front", azimuthDeg: -25, elevationDeg: 18, zoom: 1.1 },
      };
    },
  });
}
