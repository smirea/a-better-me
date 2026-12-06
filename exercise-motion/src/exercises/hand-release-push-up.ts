import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame } from "../body";
import { footContact, palmContact, type FormCheck, type Touch } from "../exercise";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, lockAngle, pin, within, type Goal } from "../solver";
import { chestToFloor, elbowFlareDeg, FLARE, flatHands, pushUpSetup, type PushUpVariant } from "./_g02-push-up";

/**
 * A push-up that rests the chest and thighs on the floor at the bottom and lifts the hands off it before pressing
 * back up. The palms are a `Touch`: down through the lowering, up for the lift, and back where they were for the
 * press. The chest and thighs share one contact with the toes, so they carry only while they are down.
 */

const HAND_X = 0.31;
const HAND_Z = 0.25;
/** "lift your hands just slightly off the ground": the palms' centres this high at the lift. */
const LIFT = 0.045;
const FINGERS_OUT = 10;

const RESTING = ["pec_L", "pec_R", "thighFrontMid_L", "thighFrontMid_R"];

const variant: PushUpVariant = {
  id: "hand-release-push-up",
  catalogId: "2305c6f170d8809683abf39935685d38",
  name: "Hand Release Push-Up",
  hands: flatHands(HAND_X, HAND_Z, FINGERS_OUT),
  flare: FLARE.moderate,
  depth: chestToFloor(),
};

/**
 * The palm faces the floor, down or lifted. Between keys a touch that stays down holds only where its anchors landed,
 * and the hand rolled onto its little-finger edge until the drawn fingers dug into the floor.
 */
function palmDown(body: Body, side: "L" | "R", weight = 25): Goal {
  const j = body.index[`wrist_${side}`];
  const s = sideSign(side);
  const palm = new Vector3();
  return ({ frame, push }) => {
    palm.set(-s, 0, 0).applyQuaternion(frame.rot[j]);
    push(weight * palm.x);
    push(weight * (palm.y + 1));
    push(weight * palm.z);
  };
}

const phaseFrames = (frames: { label?: string; from: number; to: number }[], label: string) => frames.find((p) => p.label === label)!;

const restingHeight = (body: Body, frame: Frame) => Math.max(...RESTING.map((a) => anchorPoint(body, frame, a).y));

const controlled: FormCheck = {
  id: "controlled-lowering",
  label: "Lowered under control, no faster than the press",
  cue: "There is no need to lower yourself extremely slowly, but you should actively control the entire descent, rather than dropping in an uncontrolled fashion.",
  evaluate: ({ sequence }) => {
    const seconds = (label: string) => {
      const phase = phaseFrames(sequence.phases, label);
      return (phase.to - phase.from + 1) / sequence.fps;
    };
    const down = seconds("Lower");
    const up = seconds("Press up");
    return { pass: up >= 1 && up <= 2 && down >= up && down >= 1.5 && down <= 3, measured: `presses in ${up.toFixed(1)} s, lowers in ${down.toFixed(1)} s` };
  },
};

const handsLift: FormCheck = {
  id: "hands-lift",
  label: "Hands lift just off the floor",
  cue: "Once your chest and thighs are resting on the ground, lift your hands just slightly off the ground by driving your elbows up toward the ceiling.",
  evaluate: ({ body, frames, sequence }) => {
    const at = phaseFrames(sequence.phases, "Lift hands").to;
    const lowest = Math.min(...SIDES.flatMap((side) => ["palmHeel", "knuckles", "fingertips"].map((a) => anchorPoint(body, frames[at], `${a}_${side}`).y)));
    const rest = restingHeight(body, frames[at]);
    return {
      pass: lowest >= 0.01 && lowest <= 0.08 && rest <= 0.025,
      measured: `hands ${(lowest * 100).toFixed(1)} cm off the floor, chest and thighs within ${(rest * 100).toFixed(1)} cm of it`,
    };
  },
};

const bodyStill: FormCheck = {
  id: "body-still-on-release",
  label: "Body stays put while the hands lift",
  cue: "While you lift your hands up through the same shoulder motion that occurs at the end of a row, the rest of your body should remain stationary.",
  evaluate: ({ body, frames, sequence }) => {
    const from = phaseFrames(sequence.phases, "Lift hands").from;
    const to = phaseFrames(sequence.phases, "Replace hands").to;
    let worst = 0;
    for (let f = from; f <= to; f++) {
      const moved = frames[f].pos[body.index.pelvis].distanceTo(frames[from].pos[body.index.pelvis]);
      worst = Math.max(worst, moved, restingHeight(body, frames[f]));
    }
    return { pass: worst <= 0.025, measured: `the hips move and the chest and thighs rise at most ${(worst * 100).toFixed(1)} cm` };
  },
};

export const spec = composeExercise({
  id: variant.id,
  catalogId: variant.catalogId,
  name: variant.name,
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const base = pushUpSetup(variant, body, false);
    const top = base.hints.start;
    const bottom = base.hints.end;
    const touches: Touch[] = [
      {
        name: "hands",
        goals: SIDES.flatMap((side) => variant.hands.goals(body, side)),
        contacts: SIDES.map((side) => palmContact(side)),
        required: SIDES.flatMap((side) => variant.hands.required(side)),
        lift: LIFT,
      },
    ];
    const resting: Goal[] = [
      ({ frame, push }) => push(300 * (anchorPoint(body, frame, "chestFront").y - 0.006)),
      ...SIDES.map((side) => within(({ frame }) => anchorPoint(body, frame, `thighFrontMid_${side}`).y, 0, 0.012, 300)),
      ...SIDES.map((side) => keepAbove(body, `thighFrontMid_${side}`, 0, 180)),
    ];
    const atBottom: Goal[] = [
      ...SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), 50, 70, 2)),
      angleWithin(body, "clavicle_L.prot", -28, -10, 40),
      angleWithin(body, "clavicle_R.prot", -28, -10, 40),
      ...resting,
    ];
    return {
      ...base,
      goals: [
        ...base.goals,
        ...SIDES.map((side) => palmDown(body, side)),
        // Resting on the chest and thighs with the hands up, nothing but the trunk's own muscles keeps the back flat.
        angleWithin(body, "lumbar.flex", 0, 2, 60),
        angleWithin(body, "thoracic.flex", 0, 2, 60),
        angleWithin(body, "neck.flex", -5, 3, 30),
      ],
      keyGoals: { start: [], end: [] },
      waypoints: [
        {
          hints: top,
          touching: ["hands"],
          goals: [lockAngle(body, "elbow_L.flex", 5, 60), lockAngle(body, "elbow_R.flex", 5, 60)],
          duration: 1.5,
          hold: 0.35,
          label: "Press up",
        },
        { hints: bottom, touching: ["hands"], goals: atBottom, duration: 1.8, hold: 0.2, label: "Lower" },
        {
          hints: { ...bottom, "clavicle.prot": -22, "elbow.flex": 135 },
          touching: [],
          goals: [
            angleWithin(body, "clavicle_L.prot", -30, -16, 40),
            angleWithin(body, "clavicle_R.prot", -30, -16, 40),
            ...SIDES.flatMap((side) => [
              pin(body, `palm_${side}`, () => new Vector3(sideSign(side) * HAND_X, LIFT, HAND_Z), 100),
              ...["palmHeel", "knuckles", "fingertips"].map((part) => keepAbove(body, `${part}_${side}`, 0.02, 60)),
            ]),
            ...resting,
          ],
          along: resting,
          duration: 0.4,
          hold: 0.4,
          label: "Lift hands",
        },
        { hints: bottom, touching: ["hands"], goals: atBottom, along: resting, duration: 0.4, hold: 0.1, label: "Replace hands" },
      ],
      touches,
      support: {
        kind: "planted" as const,
        contacts: [{ kind: "rest" as const, anchors: [...SIDES.flatMap((side) => footContact(side).anchors), ...RESTING] }],
      },
      checks: [...base.checks.filter((check) => check.id !== "controlled-lowering"), controlled, handsLift, bodyStill],
    };
  },
});
