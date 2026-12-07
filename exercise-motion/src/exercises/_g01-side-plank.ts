import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { Contact, FormCheck, RequiredContact } from "../exercise";
import { deg } from "../math";
import { bodyBrace, handOnHip } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, palmFlatOn, pin, restOnPlane, within, type Goal } from "../solver";
import { offLine } from "./_g01-p3";
import { checkControlledLowering } from "./_tempo";

/**
 * The right side down, as the dossier depicts it: the bottom forearm on the floor pointing forward (+Z) with the palm
 * flat ("Alternatively, you can keep your palm flat on the ground"), the top hand on the hip, the top leg resting on
 * the bottom one.
 */
const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();
/** The bottom forearm's resting point, under the shoulder. */
const ELBOW = new Vector3(-0.5, 0, 0.11);
const PALM = new Vector3(-0.52, 0, 0.37);

/** The elbow's horizontal distance from straight under the shoulder, in metres. */
function elbowOffShoulder(body: Body, frame: Frame) {
  const s = frame.pos[body.index.shoulder_R];
  const e = frame.pos[body.index.elbow_R];
  return Math.hypot(s.x - e.x, s.z - e.z);
}

export type SidePlankKind = "straight" | "knees" | "lift" | "liftHold";

const mid = (a: Vector3, b: Vector3) => a.clone().add(b).multiplyScalar(0.5);

/** The front-view line: the head, the navel and the point between the feet (or knees). */
function frontLine(body: Body, frame: Frame, end: "ankle" | "knee") {
  const between = mid(frame.pos[body.index[`${end}_L`]], frame.pos[body.index[`${end}_R`]]);
  return offLine(anchorPoint(body, frame, "belly"), frame.pos[body.index.neck], between);
}

/** The top-view line: the bottom heel (or knee), the bottom hip and the bottom shoulder, seen from above. */
function topLine(body: Body, frame: Frame, end: "ankle" | "knee") {
  const flat = (v: Vector3) => new Vector3(v.x, 0, v.z);
  return offLine(flat(frame.pos[body.index.hip_R]), flat(frame.pos[body.index.shoulder_R]), flat(frame.pos[body.index[`${end}_R`]]));
}

const SAG = "Avoid letting your lower hip sag, which would prevent you from drawing a line through the midline of your body when viewed from the front.";

export function sidePlankExercise(config: { id: string; catalogId: string; name: string; kind: SidePlankKind; cues: { front: string; top: string; lift?: string; rotate?: string; lower?: string } }) {
  const { kind } = config;
  const knees = kind === "knees";
  const lifts = kind === "lift" || kind === "liftHold";
  const end = knees ? "knee" : "ankle";
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: "unilateral",
    setup(body) {
      const hip = handOnHip(body, "L");
      // The top foot (knee) rests on the bottom one a little ahead of it: stacked straight over it, the thighs press
      // further into each other than this body's flesh gives.
      const feet = knees
        ? bodyBrace(body, "kneeInner_L", "kneeInner_R", { at: new Vector3(0, 0.04, 0.22) })
        : bodyBrace(body, "ankleInner_L", "ankleInner_R", { at: new Vector3(0, 0.04, 0.18) });
      const plank: Record<string, number> = {
        "root.x": 0.05,
        "root.y": knees ? 0.37 : 0.43,
        "root.z": 0,
        "root.roll": knees ? 66 : 70,
        "shoulder_R.elev": knees ? 68 : 95,
        "shoulder_R.plane": 10,
        "elbow_R.flex": 90,
        "forearm_R.pron": 80,
        "wrist_R.flex": -5,
        "shoulder_L.elev": 20,
        "elbow_L.flex": 90,
        "hip.flex": knees ? 5 : 0,
        "hip.abd": 0,
        "knee.flex": knees ? 90 : 3,
        "ankle.dorsi": knees ? -10 : 5,
      };
      const bottom: string[] = knees ? ["kneeOuter_R", "ballOut_R"] : ["footOuter_R", "heelOuter_R"];
      const forearm = ["forearmProx_R"];
      const goals: Goal[] = [
        // The outer edge of the foot rests a couple of millimetres proud of its anchors: its drawn sole rolls under them.
        ...forearm.map((a) => restOnPlane(body, a, FLOOR, UP, 150, 0.002)),
        ...bottom.map((a) => restOnPlane(body, a, FLOOR, UP, 250, knees ? (a === "ballOut_R" ? -0.01 : -0.004) : a === "heelOuter_R" ? 0 : -0.004)),
        pin(body, "forearmProx_R", () => ELBOW, 60, "xz"),
        ...palmFlatOn(body, "R", 0, new Vector3(0, 0, 1), 40),
        keepAbove(body, "forearmFront_R", -0.006, 60),
        keepAbove(body, "forearmBack_R", -0.006, 60),
        angleWithin(body, "elbow_R.flex", 80, 100, 30),
        angleWithin(body, "wrist_R.flex", -6, 6, 40),
        pin(body, "palm_R", () => PALM, 40, "xz"),
        within(({ frame }) => elbowOffShoulder(body, frame), 0, 0.06, 300),
        ...(knees
          ? [
              ...["calfOuter_R", "calf_R", "shin_R"].map((a) => keepAbove(body, a, 0.02, 120)),
              ...["ballIn_R", "heel_R", "heelOuter_R", "toe_R", "ankleOuter_R"].map((a) => keepAbove(body, a, 0.01, 120)),
              keepAbove(body, "ballOut_R", 0.01, 160),
              angleWithin(body, "ankle_R.inv", -5, 5, 60),
            ]
          : [
              ...["ankleOuter_R", "footOuter_R", "ballOut_R", "heel_R", "toe_R"].map((a) => keepAbove(body, a, 0.004, 120)),
              keepAbove(body, "hipOuter_R", kind === "lift" ? 0.32 : 0.3, kind === "lift" ? 100 : 80),
            ]),
        ...SIDES.map((side) => angleWithin(body, `ankle_${side}.dorsi`, knees && side === "R" ? 0 : knees ? -20 : -5, 15, 40)),
        ...hip.goals,
        ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, knees ? 0 : -4, side === "L" ? (knees ? 26 : 16) : knees ? 12 : 6, 40)),
        ...SIDES.map((side) => angleWithin(body, `hip_${side}.rot`, -8, 8, 30)),
        ...(knees ? SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 80, 100, 40)) : SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 2, 6, 40))),
        angleWithin(body, "hip_R.abd", 0, 5, 40),
        angleWithin(body, "hip_R.flex", knees ? 0 : -2, knees ? 8 : 3, 40),
        ...SIDES.map((side) => angleWithin(body, `toes_${side}.ext`, 0, 6, 40)),
        angleWithin(body, "thoracic.flex", -2, 12, 30),
        angleWithin(body, "lumbar.twist", -3, 3, 60),
        angleWithin(body, "thoracic.twist", -5, 5, 30),
        angleWithin(body, "neck.twist", -5, 5, 30),
        angleWithin(body, "lumbar.flex", -4, 6, 30),
        angleWithin(body, "lumbar.bend", -5, 5, 30),
        angleWithin(body, "thoracic.bend", -5, 5, 30),
        angleWithin(body, "neck.flex", -5, 10, 25),
        angleWithin(body, "neck.bend", -5, 5, 30),
        angleWithin(body, "clavicle_R.elev", -5, 12, 40),
        angleWithin(body, "clavicle_R.prot", -8, 8, 40),
        within(({ frame }) => frontLine(body, frame, end), 0, 0.02, 200),
        within(({ frame }) => topLine(body, frame, end), 0, 0.02, 200),
      ];
      const contacts: Contact[] = [
        { kind: "rest", anchors: forearm },
        { kind: "rest", anchors: ["palmHeel_R", "knuckles_R", "fingertips_R"] },
        { kind: "rest", anchors: bottom },
      ];
      const required: RequiredContact[] = [...forearm, "palm_R", ...bottom].map((anchor) => ({ label: anchor, anchor, surfaceY: 0 }));
      const braces = [hip.brace];
      // The top leg rests its foot (knee, on the knees) on the bottom one wherever it is down.
      const restTop: Goal[] = feet.goals;
      if (!lifts) {
        goals.push(
          ...restTop,
          angleWithin(body, "hip_L.abd", knees ? 5 : 3, knees ? 10 : 8, 40),
          within(({ angles }) => deg(angles["hip_L.flex"] - angles["hip_R.flex"]), knees ? 16 : 7, knees ? 22 : 12, 6),
        );
        braces.push(feet.brace);
      }
      const liftTo = kind === "lift" ? [30, 40] : [28, 35];
      const raised: Goal[] = [
        angleWithin(body, "hip_L.abd", liftTo[0], liftTo[1], 60),
        angleWithin(body, "hip_L.rot", -6, 6, 60),
        angleWithin(body, "hip_L.flex", -3, 6, 60),
      ];
      const checks: FormCheck[] = [
        {
          id: "front-line",
          label: "Straight line seen from the front",
          cue: config.cues.front,
          evaluate: (context) => everyFrame(context, (frame) => frontLine(context.body, frame, end) * 100, 4, ` cm of the navel off the head–${end}s line`),
        },
        {
          id: "top-line",
          label: "Straight line seen from above",
          cue: config.cues.top,
          evaluate: (context) => everyFrame(context, (frame) => topLine(context.body, frame, end) * 100, 4, ` cm of the hip off the ${end}–shoulder line`),
        },
        {
          id: "no-sag",
          label: "Bottom hip held up",
          cue: SAG,
          evaluate: (context) =>
            everyFrame(context, (frame) => -anchorPoint(context.body, frame, "hipOuter_R").y * 100, knees ? -12 : -15, " cm (negative: the bottom hip this high)"),
        },
        {
          id: "elbow-under-shoulder",
          label: "Elbow under the shoulder, upper arm vertical",
          cue: "Your elbow should be close to being stacked directly underneath your shoulder.",
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => elbowOffShoulder(context.body, frame) * 100,
              8,
              " cm from elbow to under the shoulder",
            ),
        },
      ];
      if (lifts) {
        checks.push(
          {
            id: "leg-lift",
            label: "Top leg lifted straight up",
            cue: config.cues.lift!,
            evaluate: ({ angles, bottom: peak }) => {
              const abd = deg(angles[peak]["hip_L.abd"]);
              return { pass: abd >= 25, measured: `top hip abducted ${abd.toFixed(0)}° at the top` };
            },
          },
          {
            id: "no-rotation",
            label: "Kneecap and toes point forward",
            cue: config.cues.rotate!,
            evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["hip_L.rot"])), 10, "° of top hip rotation"),
          },
        );
      }
      if (kind === "lift") checks.push(checkControlledLowering(config.cues.lower!, "toEnd"));
      const start = { ...plank };
      const top = { ...plank, "hip_L.abd": kind === "lift" ? 35 : 30 };
      const hold = kind !== "lift";
      return {
        hints: { start: kind === "liftHold" ? top : start, end: kind === "straight" || kind === "knees" ? start : top },
        isometric: hold || undefined,
        goals: [...goals, ...(kind === "liftHold" ? raised : [])],
        effort: true,
        keyGoals:
          kind === "lift"
            ? {
                start: [
                  ...restTop,
                  angleWithin(body, "hip_L.abd", 2, 6, 40),
                  within(({ angles }) => deg(angles["hip_L.flex"] - angles["hip_R.flex"]), 6, 12, 6),
                ],
                end: raised,
              }
            : { start: [], end: [] },
        steady: [(frame) => anchorPoint(body, frame, "footOuter_R").x, (frame) => anchorPoint(body, frame, "footOuter_R").z],
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[body.index.ankle_L].y,
        ground: "forearmProx_R",
        grips: { L: "open", R: "flat-floor" },
        tempo: hold ? undefined : { lower: 1.8, bottom: 0.3, raise: 2.2, top: 0.3 },
        phaseLabels: hold ? ["Hold", "Hold", "Hold", "Hold"] : ["Lift", "Top", "Lower", "Down"],
        loads: [],
        support: { kind: "planted", contacts, braces },
        required,
        checks,
        cameraHint: { view: "Front", azimuthDeg: -25, elevationDeg: 18, zoom: 1.1 },
      };
    },
  });
}
