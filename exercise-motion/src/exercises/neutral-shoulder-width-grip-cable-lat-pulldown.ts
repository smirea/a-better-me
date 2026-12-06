import { Vector3 } from "three";
import { anchorPoint, SIDES } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { angleWithin, keepApart, within } from "../solver";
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

const upper = new Vector3();
const lower = new Vector3();

export const spec = cablePulldown({
  id: "neutral-shoulder-width-grip-cable-lat-pulldown",
  catalogId: "1ca5c6f170d88029b5f6c3464d50ea03",
  name: "Neutral Shoulder Width Grip Cable Lat Pulldown",
  loadKg: 55,
  // The parallel-grip bar's shoulder-width pair, 0.42 m apart, palms facing each other.
  grip: 0.21,
  style: "neutral",
  attachment: { kind: "prop-parallel-bar", handles: { L: "mid_L", R: "mid_R" }, clearance: 0.07 },
  // The straight-bar pulldowns' roller setting sinks the thighs 6.4 cm into it; this seats them 1 cm in, as the
  // dual-handle pulldown on the same seat does.
  thighPadOffset: -0.033,
  hints: {
    up: { "forearm.pron": 5, "shoulder.plane": 65, "shoulder.twist": -5 },
    down: { "forearm.pron": 5, "shoulder.elev": 25, "shoulder.plane": -40, "shoulder.twist": -5, "elbow.flex": 115 },
  },
  cues: {
    lean: "Maintain the slight backward lean of your torso you adopted while setting up, rather than leaning further backward.",
    armsUp:
      "From this position, your elbows should be straight, with your arms overhead and slightly forward (rather than completely vertical).",
    barToChest: "Pull the handles down toward your upper chest by driving your elbows down toward your sides as you progressively bend them.",
    elbowsDown:
      "Pull through your full range of motion, which should result in your elbows finishing in line with your torso or slightly behind it at the bottom.",
    scapulaeDown: "Simultaneously pull your shoulder blades down away from your ears.",
    feetFlat:
      "Adjust the thigh pad to a height that lets you position your thighs snugly against it while sitting with your feet flat on the floor.",
  },
  goals: (body) => [
    // The upper arms sweep down past the front of the ribcage with the elbows tucked over the wrists.
    keepApart(body, [
      ["upperarm_L", "chest"],
      ["upperarm_R", "chest"],
    ]),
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
