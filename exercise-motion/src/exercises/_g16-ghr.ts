import { Vector3 } from "three";
import { SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, Tempo } from "../exercise";
import { deg, rad } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { armHold, ghdStation, mirroredLegs, PAD, PAD_CURVE, padGap, thighsOnPad, type ArmHold } from "./_g16-ghd";

/** Where the carriage puts the lower thighs against the back of the pad with the shins between the rollers. */
const TRAVEL = 0.1;
/** "You should actively be in control the entire time rather than letting gravity rapidly pull you downward." */
const GHR_TEMPO: Tempo = { lower: 2.5, bottom: 0.2, raise: 1.8, top: 0.3 };

const up = new Vector3();
/** How far the thorax points below level toward the head's side (+Z), in degrees: 0 lying level, −90 upright. */
export function thoraxBelowLevel(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.y, up.z));
}
/** How far the hips and shoulders sit ahead of the knees, in metres (the larger of the two). */
const aheadOfKnees = (body: Body, frame: Frame) => {
  const i = body.index;
  const knee = (frame.pos[i.knee_L].z + frame.pos[i.knee_R].z) / 2;
  return Math.max(Math.abs((frame.pos[i.hip_L].z + frame.pos[i.hip_R].z) / 2 - knee), Math.abs((frame.pos[i.shoulder_L].z + frame.pos[i.shoulder_R].z) / 2 - knee));
};

export const GHR_CUES = {
  pad: "Horizontally adjust the machine's footplate to a setting that will allow the lowest point of your thighs to contact the back (i.e., the end closer to the foot plate) of the pad once you are in the starting position.",
  feet: "Position the soles of your feet fully against the footplate with your lower legs between the leg rollers. The back of your lower legs should be snugly pressed into the top pair of leg rollers slightly above your heels.",
  top: "Assume an upright torso position, where your shoulders and hips are vertically stacked above your knees when viewed from the side.",
  line: "Throughout your set, you should be able to continue drawing a straight line from your knees through your hips to your shoulders.",
  bottom: "Continue leaning forward until you have straightened your knees with your whole body in a horizontal position.",
  neck: "Your back and neck should be near a neutral position with its natural curvature, like when you are normally standing upright and looking straight ahead.",
  lowering: "While you do not need to perform the lowering phase with an extremely slow tempo, you should actively be in control the entire time rather than letting gravity rapidly pull you downward.",
};

export interface GluteHamRaiseOptions {
  id: string;
  catalogId: string;
  name: string;
  arms: ArmHold;
  armsCue: string;
}

/**
 * The glute-ham raise: kneeling against the back of the round pad with the soles on the plate and the calves under the
 * top rollers, the body from the knees to the head held straight as it turns about the knees from upright to level.
 */
export function gluteHamRaise(o: GluteHamRaiseOptions) {
  const station = ghdStation(TRAVEL, "down");
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    machines: station.machine,
    setup(body) {
      const arms = armHold(body, o.arms);
      const checks: FormCheck[] = [
        {
          id: "thighs-on-pad",
          label: "Lower thighs on the pad",
          cue: GHR_CUES.pad,
          evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((s) => padGap(body, frame, `thigh_${s}`))) * 100, 1, " cm between thigh and pad"),
        },
        station.checkFeet(GHR_CUES.feet),
        {
          id: "stacked-at-top",
          label: "Hips and shoulders over the knees at the top",
          cue: GHR_CUES.top,
          evaluate: ({ frames, top }) => {
            const off = aheadOfKnees(body, frames[top]) * 100;
            return { pass: off <= 6, measured: `hips and shoulders within ${off.toFixed(1)} cm of over the knees` };
          },
        },
        {
          id: "straight-line",
          label: "Knees, hips and shoulders in a line",
          cue: GHR_CUES.line,
          evaluate: (context) =>
            everyFrame(context, (_f, q) => Math.max(Math.abs(deg(q["hip_L.flex"])), Math.abs(deg(q["hip_R.flex"])), Math.abs(deg(q["lumbar.flex"])) - 2), 10, "° off the line"),
        },
        {
          id: "level-at-bottom",
          label: "Knees straight, body level at the bottom",
          cue: GHR_CUES.bottom,
          evaluate: ({ frames, angles, bottom }) => {
            const level = thoraxBelowLevel(body, frames[bottom]);
            const knee = Math.max(deg(angles[bottom]["knee_L.flex"]), deg(angles[bottom]["knee_R.flex"]));
            return { pass: Math.abs(level) <= 10 && knee <= 12, measured: `thorax ${level.toFixed(0)}° below level, knees ${knee.toFixed(0)}° at the bottom` };
          },
        },
        {
          id: "neck",
          label: "Neck near neutral",
          cue: GHR_CUES.neck,
          evaluate: (context) => everyFrame(context, (_f, q) => Math.abs(deg(q["neck.flex"])), 12, "° of neck bend"),
        },
        arms.held(o.armsCue),
        {
          id: "controlled-lowering",
          label: "Lowered under control",
          cue: GHR_CUES.lowering,
          evaluate: ({ sequence }) => {
            const lower = sequence.phases.find((p) => p.name === "lower")!;
            const seconds = (lower.to - lower.from + 1) / sequence.fps;
            return { pass: seconds >= 2, measured: `lowers in ${seconds.toFixed(1)} s` };
          },
        },
      ];
      const kneel = {
        "root.y": 1.6,
        "root.z": PAD.center.z - 0.2,
        "hip.abd": 3,
        "hip.flex": 0,
        "ankle.dorsi": -10,
        "lumbar.flex": 0,
        "thoracic.flex": 2,
        "neck.flex": 0,
        ...arms.hints,
      };
      return {
        hints: {
          start: { ...kneel, "root.pitch": 0, "knee.flex": 90 },
          end: { ...kneel, "root.y": 1.25, "root.z": PAD.center.z + 0.35, "root.pitch": 82, "knee.flex": 8 },
        },
        goals: [
          ...station.feet(body),
          ...thighsOnPad(body, 200),
          o.arms === "crossed" ? mirroredLegs(body, 40) : mirrored(body, 40),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `hip_${side}.flex`, -4, 4, 120),
            angleWithin(body, `hip_${side}.abd`, 3, 9, 40),
            angleWithin(body, `hip_${side}.rot`, -8, 8, 40),
          ]),
          lockAngle(body, "lumbar.flex", 0, 80),
          lockAngle(body, "thoracic.flex", 2, 80),
          lockAngle(body, "neck.flex", 0, 30),
          ...arms.goals,
        ],
        effort: true,
        keyGoals: {
          start: [
            ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 85, 95, 120)),
            within(({ frame }) => aheadOfKnees(body, frame), 0, 0.04, 300),
          ],
          end: [
            ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 0, 10, 120)),
            within(({ frame }) => rad(thoraxBelowLevel(body, frame)), rad(-7), rad(6), 300),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => rad(thoraxBelowLevel(body, frame)),
        ground: "heel_L",
        loads: [],
        ...arms.plan,
        support: {
          kind: "planted",
          passive: ["ankle"],
          contacts: [{ kind: "rest", anchors: SIDES.flatMap((s) => [`kneecap_${s}`, `thighFrontLow_${s}`, `thighFront_${s}`]), curve: PAD_CURVE }, ...station.contacts],
          braces: arms.braces,
        },
        required: station.required,
        grips: arms.grips,
        checks,
        tempo: GHR_TEMPO,
        phaseLabels: ["Lower", "Level", "Raise", "Top"],
        cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 8 },
      };
    },
  });
}
