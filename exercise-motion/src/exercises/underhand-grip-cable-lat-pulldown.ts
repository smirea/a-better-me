import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { angleWithin, capsulePenetration, capsulesInWorld, newCapsules, within, type Goal } from "../solver";
import { cablePulldown } from "./_pulldown";

/** How far an elbow sits outside its wrist, seen from the front, in metres. */
const flare = (frame: { pos: { x: number }[] }, elbow: number, wrist: number, sign: number) =>
  sign * (frame.pos[elbow].x - frame.pos[wrist].x);

const elbowsOverWrists: FormCheck = {
  id: "elbows-over-wrists",
  label: "Elbows stay in line with the wrists",
  cue: "Predominantly keep your elbows aligned with your wrists, rather than meaningfully flaring them out away from your sides.",
  evaluate: (context) =>
    everyFrame(
      context,
      (frame) =>
        Math.max(
          ...SIDES.map((side) =>
            flare(frame, context.body.index[`elbow_${side}`], context.body.index[`wrist_${side}`], side === "L" ? 1 : -1),
          ),
        ) * 100,
      6,
      " cm of elbow outside the wrist",
    ),
};

/**
 * The upper arms sweep down past the front of the ribcage with the elbows tucked over the wrists. The solve's
 * general collision term gives way to the effort of holding them a centimetre wider; this holds them out of the chest.
 */
function armsClearOfChest(body: Body, weight: number): Goal {
  const capsules = newCapsules(body);
  const chest = body.colliderIndex.chest;
  const arms = SIDES.map((side) => body.colliderIndex[`upperarm_${side}`]);
  return ({ frame, push }) => {
    capsulesInWorld(body, frame, capsules);
    for (const arm of arms) push(weight * Math.max(0, capsulePenetration(body, capsules, arm, chest) - SOFT_TISSUE));
  };
}
/** How far soft tissue lets an upper arm press into the chest, as the self-collision check allows. */
const SOFT_TISSUE = 0.035;

const upper = new Vector3();
const lower = new Vector3();

export const spec = cablePulldown({
  id: "underhand-grip-cable-lat-pulldown",
  catalogId: "1a15c6f170d880b2a97ec3d948120f99",
  name: "Underhand Grip Cable Lat Pulldown",
  loadKg: 55,
  // "Near shoulder-width": the hands just outside the shoulder joints, which sit 0.19 m off the midline, and inside the
  // deltoids' outer edge.
  grip: 0.22,
  style: "underhand",
  hints: {
    up: { "forearm.pron": -55, "shoulder.plane": 70, "shoulder.twist": -10 },
    down: { "forearm.pron": -80, "shoulder.elev": 22, "shoulder.plane": -50, "shoulder.twist": -10, "elbow.flex": 120 },
  },
  cues: {
    lean: "In the seated position, slightly lean your torso backward at your hips. Maintain this slight backward lean throughout your set.",
    armsUp:
      "From this position, your elbows should be straight, with your arms overhead and slightly forward (rather than completely vertical).",
    barToChest:
      "When pulling through your full range of motion, you should finish with the bar touching your upper chest or very close to doing so.",
    elbowsDown:
      "Pull the bar down toward your upper chest by driving your elbows down toward your sides as you progressively bend them.",
    scapulaeDown: "Simultaneosuly pull your shoulder blades down away from your ears.",
    feetFlat:
      "Adjust the thigh pad to a height that lets you position your thighs snugly against it while sitting with your feet flat on the floor.",
  },
  goals: (body) => [
    armsClearOfChest(body, 300),
    ...SIDES.flatMap((side) => [
      // The upper arm can't hang plumb with the hands at the chest: it would sit in the ribs, and the shoulder's
      // swing loses its plane there.
      angleWithin(body, `shoulder_${side}.elev`, 15, 180, 60),
      within(
        ({ frame }) => flare(frame, body.index[`elbow_${side}`], body.index[`wrist_${side}`], side === "L" ? 1 : -1),
        0.015,
        0.05,
        300,
      ),
    ]),
  ],
  checks: [elbowsOverWrists],
  // Pulling in front of the face, the hands' first few centimetres of drop take most of the elbow's bend: timed by
  // the drop alone, the elbows snap at the top. Part elbow, part drop spreads it over the rep.
  progress: (body, frame) => {
    const shoulder = frame.pos[body.index.shoulder_L];
    const elbow = frame.pos[body.index.elbow_L];
    const wrist = frame.pos[body.index.wrist_L];
    const bend = upper.subVectors(elbow, shoulder).angleTo(lower.subVectors(wrist, elbow));
    return -anchorPoint(body, frame, "grip_L").y + 0.15 * bend;
  },
});
