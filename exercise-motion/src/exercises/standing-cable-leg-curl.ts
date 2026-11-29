import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { PropState } from "../equipment";
import { footContact, palmContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { aerobicStepMachine, cableAttachment, cableEyeAt, cableTether, singleCableTowerMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { angleWithin, braceHandOnSurface, lockAngle, plantFootFlat, within } from "../solver";

const LOAD_KG = 25;
/** The cable at its lowest. */
const PULLEY_Y = 0.28;
/** The tower stands in front of the lifter, its low pulley a short way ahead of the working ankle. */
const TOWER_Z = 0.85;
const REST_CABLE = 0.25;
/**
 * The non-working foot stands on an aerobic step, one of the raised surfaces the cue offers, so the working foot
 * hangs clear of the floor. The step sits to that side, its edge just inside the working foot.
 */
const STEP_X = 0.6;
const STEP_Z = 0.08;
const STEP_TOP = 0.15;
const STEP_HALF_WIDTH = 0.46;
const FOOT_X = 0.21;
const HEEL_Z = -0.05;
/** The tower's column: 9 cm square, 10 cm toward the lifter from the tower's origin. */
const COLUMN_Z = TOWER_Z - 0.1;
const COLUMN_HALF = 0.045;
/** Where the hands hold the column, about chest height. */
const HOLD_Y = 1.15;

const cuff = cableAttachment("cuff", "prop-ankle-cuff");

const tower = () =>
  singleCableTowerMachine({
    pos: [0, 0, TOWER_Z],
    pulleyY: PULLEY_Y,
    restCable: REST_CABLE,
    handle: (_frame, _extras, propStates) => cableEyeAt(cuff, propStates[0]),
  });
const PULLEY = new Vector3(...tower().pulleys!.pulley.pos);

/** The cuff strapped just above the working ankle, turned with the shin, its ring to the front. */
function cuffState(body: Body, frame: Frame): PropState {
  const at = anchorPoint(body, frame, "ankleCuff_R");
  const q = frame.rot[body.index.knee_R];
  return { pos: [at.x, at.y, at.z], quat: [q.x, q.y, q.z, q.w] };
}

const thigh = new Vector3();
/** How far the working thigh tips from vertical, forward positive, in degrees. */
function thighTilt(body: Body, frame: Frame) {
  thigh.subVectors(frame.pos[body.index.hip_R], frame.pos[body.index.knee_R]);
  return deg(Math.atan2(-thigh.z, thigh.y));
}

const torsoUp = new Vector3();
/** How far the chest leans forward from upright, in degrees. */
function chestLean(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(torsoUp.z, torsoUp.y));
}

/** How much higher the left hip sits than the right, in metres. */
const hipTilt = (body: Body, frame: Frame) => frame.pos[body.index.hip_L].y - frame.pos[body.index.hip_R].y;

/** The lowest point of the working foot above the floor, in metres. */
const footClearance = (body: Body, frame: Frame) =>
  Math.min(...["heel_R", "ballIn_R", "ballOut_R", "toe_R", "toeTip_R"].map((name) => anchorPoint(body, frame, name).y));

/** How far the working foot's nearest edge stays off the step's edge, sideways, in metres. */
const offTheStep = (body: Body, frame: Frame) =>
  STEP_X - STEP_HALF_WIDTH - Math.max(...["heel_R", "ballIn_R", "ballOut_R", "toe_R"].map((name) => anchorPoint(body, frame, name).x));

/** Where a hand's palm meets the column, as the face the hand presses. */
const columnFace = (side: Side) => {
  const s = side === "L" ? 1 : -1;
  return {
    origin: [s * COLUMN_HALF, HOLD_Y, COLUMN_Z] as [number, number, number],
    normal: [s, 0, 0] as [number, number, number],
    up: [0, 1, 0] as [number, number, number],
  };
};

const checks: FormCheck[] = [
  {
    id: "toes-up",
    label: "Ankle held pulled up",
    cue: "Pull your toes upward and back toward your shin by moving at your ankle. Maintain this ankle position throughout your set.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(0, 8 - deg(a["ankle_R.dorsi"])), 0, "° short of a pulled-up ankle"),
  },
  {
    id: "past-90",
    label: "The knee bends past 90°",
    cue: "Strive to bend your knee through your full comfortable range of motion, which should result in you bending your knee by at least 90 degrees.",
    evaluate: ({ angles, bottom }) => {
      const bend = deg(angles[bottom]["knee_R.flex"]);
      return { pass: bend >= 90, measured: `the knee bends ${bend.toFixed(0)}°` };
    },
  },
  {
    id: "straight-start",
    label: "The knee straightens fully",
    cue: "Reverse the movement by allowing your knee to extend progressively in a controlled manner until it has fully straightened.",
    evaluate: ({ angles, top }) => {
      const bend = deg(angles[top]["knee_R.flex"]);
      return { pass: bend <= 10, measured: `the knee starts ${bend.toFixed(0)}° bent` };
    },
  },
  {
    id: "thigh-vertical",
    label: "The thigh stays vertical",
    cue: "Drive your heel toward your buttock by bending your knee while keeping your thigh fixed in a vertical position.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(thighTilt(context.body, frame)), 10, "° of thigh off vertical"),
  },
  {
    id: "hips-level",
    label: "Hips stay level",
    cue: "Aim to keep the rest of your body stationary throughout your set. This will involve keeping your hip bones level with each other and avoiding letting your knee swing forward or backward via hip motion.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(hipTilt(context.body, frame)) * 100, 1.5, " cm between the hips' heights"),
  },
  {
    id: "standing-knee-straight",
    label: "The standing knee stays straight",
    cue: "Straighten your non-working side's knee to lift your other foot off the ground without letting the cable pull your working leg forward.",
    evaluate: (context) => everyFrame(context, (_, a) => deg(a["knee_L.flex"]), 10, "° of standing knee bend"),
  },
  {
    id: "foot-hangs",
    label: "The working foot hangs clear",
    cue: "The appropriate positioning of the plate (or a viable alternative like an aerobic step or deadlift block) should allow your working leg's foot to hang fully off it.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(0, 0.01 - footClearance(context.body, frame), 0.01 - offTheStep(context.body, frame)) * 100,
        0,
        " cm short of hanging clear of the floor and the step",
      ),
  },
  {
    id: "holds-station",
    label: "Hands hold the station",
    cue: "With your torso mildly leaned forward at your hips, grasp part of the cable station (with your fingers away from the weight stack) with your hands. Continue holding part of the cable station from now onward for additional stability.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...(["L", "R"] as const).map(
              (side) => (Math.abs(Math.abs(anchorPoint(context.body, frame, `palm_${side}`).x) - COLUMN_HALF) * 100),
            ),
          ),
        2,
        " cm of palm off the column",
      ),
  },
  {
    id: "mild-lean",
    label: "Torso mildly leaned forward",
    cue: "With your torso mildly leaned forward at your hips, grasp part of the cable station (with your fingers away from the weight stack) with your hands.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => {
          const lean = chestLean(context.body, frame);
          return Math.max(0, 4 - lean, lean - 30);
        },
        0,
        "° outside a mild forward lean",
      ),
  },
];

export const spec = composeExercise({
  id: "standing-cable-leg-curl",
  catalogId: "2a25c6f170d8807cbb7bfbd8af135b9f",
  name: "Standing Cable Leg Curl",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  laterality: "unilateral",
  machines: () => [tower(), aerobicStepMachine({ pos: [STEP_X, 0, STEP_Z] })],
  setup(body, ctx) {
    const machine = ctx.machines[0];
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", cuff, [cuff]);
    const s = POSTURE_HINTS.standing;
    const straight = {
      ...s,
      "root.y": 0.947 + STEP_TOP + 0.01,
      "root.x": FOOT_X / 2,
      "root.pitch": 14,
      "hip.flex": 14,
      "hip.abd": 3,
      "knee.flex": 3,
      "ankle_L.dorsi": 3,
      "ankle_R.dorsi": 18,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "shoulder.elev": 70,
      "shoulder.plane": 85,
      "elbow.flex": 25,
      "forearm.pron": 0,
    };
    return {
      hints: {
        start: straight,
        end: { ...straight, "knee_R.flex": 105 },
      },
      goals: [
        ...plantFootFlat(body, "L", STEP_TOP, new Vector3(FOOT_X, STEP_TOP, HEEL_Z), 0.1, 300),
        ...(["L", "R"] as const).flatMap((side) =>
          braceHandOnSurface(body, side, columnFace(side), new Vector3(...columnFace(side).origin), new Vector3(0, 0.3, 1), 120),
        ),
        angleWithin(body, "ankle_R.dorsi", 10, 18, 100),
        lockAngle(body, "toes_R.ext", 0, 40),
        angleWithin(body, "knee_L.flex", 1, 7, 100),
        within(({ frame }) => thighTilt(body, frame) / 57, -4 / 57, 4 / 57, 300),
        within(({ frame }) => hipTilt(body, frame), -0.008, 0.008, 300),
        // The weight stays over the standing foot, the hands only steadying it, and the hanging leg a hip's width
        // from the standing one.
        within(({ frame }) => frame.pos[body.index.pelvis].x - FOOT_X, -0.05, 0, 300),
        // Knees about hip width apart: the working leg hangs straight under its hip and curls straight back.
        within(({ frame }) => frame.pos[body.index.knee_R].x - frame.pos[body.index.hip_R].x, -0.03, 0.01, 300),
        within(({ frame }) => anchorPoint(body, frame, "heel_R").x - frame.pos[body.index.hip_R].x, -0.04, 0.01, 300),
        within(({ frame }) => chestLean(body, frame) / 57, 8 / 57, 22 / 57, 200),
        within(({ frame }) => footClearance(body, frame), 0.02, 2, 300),
        within(({ frame }) => offTheStep(body, frame), 0.02, 2, 300),
        lockAngle(body, "lumbar.flex", -2, 40),
        lockAngle(body, "thoracic.flex", -2, 40),
        lockAngle(body, "lumbar.twist", 0, 100),
        lockAngle(body, "thoracic.twist", 0, 100),
        lockAngle(body, "lumbar.bend", 0, 100),
        lockAngle(body, "thoracic.bend", 0, 100),
        lockAngle(body, "neck.flex", 5, 10),
      ],
      effort: true,
      keyGoals: {
        start: [angleWithin(body, "knee_R.flex", 2, 8, 300)],
        end: [angleWithin(body, "knee_R.flex", 100, 112, 300)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Curl", "Top", "Lower", "Bottom"],
      progress: (frame) => anchorPoint(body, frame, "heel_R").y,
      ground: "heel_L",
      props: [cuff],
      propState: (frame) => [cuffState(body, frame)],
      tethers: [cable.def],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates)],
      grips: "flat-floor",
      // A 2:1 pulley: the ankle feels the pinned weight times the cable's travel ratio.
      loads: [
        {
          anchor: "ankleCuff_R",
          share: machine.pulleys!.pulley.travelRatio ?? 1,
          grip: "rest",
          pulley: [PULLEY.x, PULLEY.y, PULLEY.z],
          rest: REST_CABLE,
        },
      ],
      support: {
        kind: "planted",
        contacts: [
          footContact("L"),
          palmContact("L", { normal: [1, 0, 0] }),
          palmContact("R", { normal: [-1, 0, 0] }),
        ],
      },
      contacts: { "single-cable-tower.column": { hand_L: 0.02, hand_R: 0.02 } },
      required: [
        ...(["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `Left ${part}`, anchor: `${part}_L`, surfaceY: STEP_TOP })),
        ...SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} palm`, anchor: `palm_${side}`, part: "single-cable-tower.column" })),
      ],
      checks: [...checks, checkControlledLowering("There is no need to use an extremely slow tempo, but you should be actively controlling the weight the entire time, rather than letting the cable abruptly swing your lower leg down.", "toEnd")],
      cameraHint: { view: "Side" },
    };
  },
});
