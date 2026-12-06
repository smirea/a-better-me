import { Vector3 } from "three";
import { anchorPoint, centerOfMass, sideSign, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck, type RequiredContact, type Touch } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { aerobicStepMachine, dumbbellProp, propHandles } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { holdShouldersSet } from "./_arms";
import { angleWithin, kneeOffFootLine, lockAngle, plantFootFlat, within, type Goal } from "../solver";

const LOAD_KG = 12;
/** Feet hip width apart, each this far off the midline. */
const FOOT_X = 0.1;
/**
 * The 10 cm the catalog starts a beginner on, the club step's platform alone. With the rear knee straight and its heel
 * down behind the step, the hips can't rise over the lead foot: from 20 cm the lead knee folded to 85° and its ankle
 * past what it can hold, and from 15 cm to 81°.
 */
const STEP_Y = 0.1;
const DECK_HALF_DEPTH = 0.19;
/** The deck's near edge, just behind the lead heel, so the whole foot is on the step. */
const DECK_NEAR_Z = -0.04;
/** The rear heel on the floor: its toes just short of the step. */
const REAR_HEEL_Z = -0.34;
const stepAt = aerobicStepMachine({ height: STEP_Y, pos: [0, 0, DECK_NEAR_Z + DECK_HALF_DEPTH] });

const stand = POSTURE_HINTS.standing;

function torsoLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

/** How far the hip bones tip off level, in degrees. */
function pelvisTilt(body: Body, frame: Frame): number {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.min(1, Math.abs(across.y))));
}

/** How far the pelvis turns off facing the step, in degrees. */
function pelvisTurn(body: Body, frame: Frame): number {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.atan2(across.z, across.x));
}

/** How far an arm, shoulder to grip, hangs off plumb, in degrees. */
function armOffPlumb(body: Body, frame: Frame, side: "L" | "R"): number {
  const arm = anchorPoint(body, frame, `grip_${side}`).sub(frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return deg(Math.acos(Math.min(1, -arm.y)));
}

/** Each dumbbell hangs a hand's width outside its thigh. */
function atSides(body: Body, weight: number): Goal {
  const grip = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, grip);
      push(weight * Math.min(0, sideSign(side) * (grip.x - frame.pos[body.index[`hip_${side}`]].x) - 0.2));
    }
  };
}

const sole = (side: "L" | "R", name: string, at: Pick<RequiredContact, "surfaceY" | "part">): RequiredContact[] =>
  (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${name} ${part}`, anchor: `${part}_${side}`, ...at }));

// Held to the deck's height rather than its part: the step's collider tops out 1 cm under the deck it draws.
const DECK = { surfaceY: STEP_Y };

/** How far the centre of mass sits ahead of the lead heel, in metres. */
const overLead = (body: Body, frame: Frame) => centerOfMass(body, frame).z - anchorPoint(body, frame, "heel_L").z;

const checks: FormCheck[] = [
  {
    id: "lead-sole",
    label: "Lead foot stays flat on the step",
    cue: "Keep the entire sole (including the heel, outer aspect of the midfoot, and inner aspect of the midfoot) of your elevated foot firmly planted on the step.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...["heel_L", "ballIn_L", "ballOut_L"].map((a) => Math.abs(anchorPoint(context.body, frame, a).y - STEP_Y))) * 1000,
        12,
        " mm off the step",
      ),
  },
  {
    // `top` is the rep's start key, the rear foot on the floor; `bottom` its peak, standing on the step.
    id: "rear-knee-straight",
    label: "Rear knee straight at the start",
    cue: "In this starting position for the exercise, your rear leg’s knee should be straight.",
    evaluate: ({ angles, top }) => {
      const knee = deg(angles[top]["knee_R.flex"]);
      return { pass: knee <= 10, measured: `rear knee bent ${knee.toFixed(0)}° at the start` };
    },
  },
  {
    id: "weight-on-lead",
    label: "Weight over the lead foot",
    cue: "Shift your weight into your lead foot as you mildly lean your torso forward from hinging at your hip.",
    evaluate: ({ body, frames, top }) => {
      const ahead = overLead(body, frames[top]) * 100;
      return { pass: ahead >= 3, measured: `centre of mass ${ahead.toFixed(1)} cm ahead of the lead heel at the start` };
    },
  },
  {
    id: "mild-lean",
    label: "Torso leans mildly forward at the start",
    cue: "Shift your weight into your lead foot as you mildly lean your torso forward from hinging at your hip.",
    evaluate: ({ body, frames, top }) => {
      const lean = torsoLean(body, frames[top]);
      return { pass: lean >= 5 && lean <= 30, measured: `torso ${lean.toFixed(0)}° forward at the start` };
    },
  },
  {
    id: "tall-on-top",
    label: "Stands tall on the step",
    cue: "Your lead leg’s knee should be straight, and your torso should be upright by the time you place your other foot onto the step.",
    evaluate: ({ body, frames, angles, bottom }) => {
      const knee = deg(angles[bottom]["knee_L.flex"]);
      const lean = torsoLean(body, frames[bottom]);
      return { pass: knee <= 10 && Math.abs(lean) <= 8, measured: `lead knee ${knee.toFixed(0)}°, torso ${lean.toFixed(0)}° on top` };
    },
  },
  {
    id: "hips-level",
    label: "Hip bones stay level",
    cue: "Keep the top of your hip bones level with each other to the best of your ability, rather than letting the hip bone on the side of your rear leg drop down.",
    evaluate: (context) => everyFrame(context, (frame) => pelvisTilt(context.body, frame), 6, "° of pelvic tilt"),
  },
  {
    id: "knee-over-foot",
    label: "Lead knee stays over the foot",
    cue: "Continue keeping your working leg’s knee stacked over your foot.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(kneeOffFootLine(context.body, frame, "L")) * 100, 4, " cm off the foot line"),
  },
  {
    id: "arms-down",
    label: "Arms hang by the sides",
    cue: "Stand upright while firmly holding the dumbbells at your sides with straight elbows as your palms face in toward your thighs and your arms are directed down toward the ground.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 20, "° of elbow bend"),
  },
];

export const spec = composeExercise({
  id: "dumbbell-step-up",
  catalogId: "1a25c6f170d880e09445d806733a82a2",
  name: "Dumbbell Step-Up",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  laterality: "asymmetrical",
  machines: stepAt,
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const arms = {
      "shoulder.elev": 8,
      "shoulder.plane": 10,
      "elbow.flex": 4,
      "forearm.pron": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    const onTop = { ...stand, ...arms, "root.x": 0.06, "root.y": 0.94 + STEP_Y, "root.z": 0.08, "hip.abd": 3 };
    const below = {
      ...onTop,
      "root.y": 0.88,
      "root.z": 0.0,
      "root.pitch": 16,
      "hip_L.flex": 70,
      "knee_L.flex": 58,
      "ankle_L.dorsi": 15,
      "hip_R.flex": -8,
      "knee_R.flex": 4,
      "ankle_R.dorsi": 6,
    };
    const touches: Touch[] = [
      {
        name: "right floor",
        goals: plantFootFlat(body, "R", 0, new Vector3(-FOOT_X, 0, REAR_HEEL_Z), 0, 300),
        contacts: [footContact("R")],
        required: sole("R", "Rear", { surfaceY: 0 }),
      },
      {
        name: "right step",
        goals: plantFootFlat(body, "R", STEP_Y, new Vector3(-FOOT_X - 0.04, STEP_Y, 0), 0, 300),
        contacts: [footContact("R")],
        required: sole("R", "Rear", DECK),
        // Up and over the step's edge rather than through it.
        lift: 0.1,
      },
    ];
    // Through each step the weight stays over the lead foot, which alone carries it: least effort left it over the
    // heel, where the swinging leg's momentum tipped the centre of pressure off the back of the foot. The torso's lean
    // takes it there at the start, not the hips: with the rear leg straight they can't reach over the lead foot
    // without folding that knee past 80° and the ankle past its range.
    const midFoot = (frame: Frame) =>
      ["heel_L", "ballIn_L", "ballOut_L"].reduce((sum, a) => sum.add(anchorPoint(body, frame, a)), new Vector3()).multiplyScalar(1 / 3);
    const overLeadFoot = [
      within(({ frame }) => centerOfMass(body, frame).x - midFoot(frame).x, -0.015, 0.015, 300),
      within(({ frame }) => centerOfMass(body, frame).z - midFoot(frame).z, -0.05, 0.02, 300),
    ];
    return {
      hints: { start: below, end: onTop },
      // Key 1 is the top, the rep's peak. The rear foot leaves and lands with the weight already over the lead foot,
      // which alone carries the lifter between: "without pushing off the ground through your rear foot".
      waypoints: [
        {
          hints: below,
          touching: ["right floor"],
          goals: [
            angleWithin(body, "knee_R.flex", 0, 6, 60),
            within(({ frame }) => torsoLean(body, frame), 10, 22, 3),
          ],
          along: overLeadFoot,
          duration: 1.5,
          hold: 0.3,
          label: "Lower",
        },
        {
          hints: onTop,
          touching: ["right step"],
          goals: [
            angleWithin(body, "knee_L.flex", 2, 6, 60),
            angleWithin(body, "knee_R.flex", 2, 6, 60),
            within(({ frame }) => torsoLean(body, frame), -2, 4, 3),
          ],
          along: overLeadFoot,
          duration: 1.3,
          // The rear foot only touches the step: "while you are bearing your weight into the foot that started on the
          // step, lift your other foot". Paused there, the weight shared onto it and the lead calf let go and took
          // the load back again.
          hold: 0,
          label: "Step up",
        },
      ],
      touches,
      goals: [
        ...plantFootFlat(body, "L", STEP_Y, new Vector3(FOOT_X, STEP_Y, 0), 0, 300),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 3, 10, 60),
          angleWithin(body, `shoulder_${side}.elev`, 0, 15, 60),
          within(({ frame }) => armOffPlumb(body, frame, side), 0, 12, 3),
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - frame.pos[body.index[`shoulder_${side}`]].z, -0.01, 0.01, 300),
          angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
          // A hanging arm turns freely about its length.
          angleWithin(body, `shoulder_${side}.twist`, -12, 12, 60),
          angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
          angleWithin(body, `wrist_${side}.dev`, -8, 8, 60),
        ]),
        atSides(body, 200),
        within(({ frame }) => kneeOffFootLine(body, frame, "L"), -0.03, 0.03, 300),
        within(({ frame }) => pelvisTilt(body, frame), 0, 4, 3),
        within(({ frame }) => pelvisTurn(body, frame), -4, 4, 3),
        // The rear knee tracks between its hip and its foot, seen from the front, and clear of the lead thigh as it
        // swings past: with the hips over the lead foot the thighs met 1 cm deep. It lands a little wider on the step
        // for the same reason.
        within(({ frame }) => {
          const { pos } = frame;
          return pos[body.index.knee_R].x - (pos[body.index.hip_R].x + pos[body.index.ankle_R].x) / 2;
        }, -0.03, 0.03, 300),
        within(({ frame }) => frame.pos[body.index.knee_L].x - frame.pos[body.index.knee_R].x, 0.19, 0.5, 300),
        within(({ frame }) => torsoLean(body, frame), -2, 24, 3),
        lockAngle(body, "lumbar.flex", 0, 16),
        lockAngle(body, "thoracic.flex", 0, 40),
        // The shoulders stay set as the torso leans and straightens, rather than rolling forward 16° at the start.
        ...holdShouldersSet(body, SIDES, { elev: [-6, 10], prot: [-8, 4] }),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.twist", 0, 20),
        lockAngle(body, "neck.bend", 0, 20),
        lockAngle(body, "lumbar.twist", 0, 20),
        lockAngle(body, "thoracic.twist", 0, 20),
        // The weight goes over the lead foot by the hips moving across, not the trunk bending to it.
        lockAngle(body, "lumbar.bend", 0, 40),
        lockAngle(body, "thoracic.bend", 0, 40),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.pelvis].y,
      ground: "heel_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
      support: { kind: "standing", contacts: [footContact("L")], stance: "staggered" },
      required: sole("L", "Lead", DECK),
      checks,
      cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 8, zoom: 1.1 },
    };
  },
});
