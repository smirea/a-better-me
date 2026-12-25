import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import type { FormCheck } from "../exercise";
import { deg } from "../math";
import { cableEyeAt, cableRope, cableTether, singleCableTowerMachine } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, checkShouldersSet, checkWristsNeutral, holdShouldersSet, LIFT_FIRST, SHOULDERS_SET, type ShouldersSet } from "./_arms";
import { armFromTorso, checkLeanHeld, kneeBend, shinLean, handSpan, pelvisTilt, spanOf } from "./_standing-cable";
import { torsoLean } from "./_dumbbells";
import { soleContacts } from "./_smith";
import { elbowBend } from "./_arm-lever";

const LOAD_KG = 25;
/** The pulley's outlet, this far in front of the midline between the heels' front edge: one step back from the column. */
const PULLEY_Z = 0.4;
const HEEL_Z = -0.08;
/** Cable paid out from the outlet to the rope's eye with the stack on its pin. */
const REST_CABLE = 0.3;
/** "Slightly lean forward by hinging at your hips", in degrees. */
const LEAN: [number, number] = [5, 20];
/** Upper arms "at your sides": how far forward or back of the torso's line they may sit, in degrees. */
const AT_SIDES: [number, number] = [-20, 20];

function sideArms(body: Body, frame: Frame) {
  return SIDES.map((side) => armFromTorso(body, frame, side));
}

/**
 * No shrug and no rolling forward over the rope at lockout, but the shoulder blades may draw back further than on a bar:
 * held as tight as a bar's through the push, the solve crosses the forearms as the fists part, so the rep still draws
 * them back about 25° early in the push (see `docs/form/arms.md`).
 */
const ROPE_SHOULDERS: ShouldersSet = { elev: SHOULDERS_SET.elev, prot: [-27, 16] };

const checks: FormCheck[] = [
  checkControlledLowering("Reverse the motion by bending your elbows to raise the rope in a controlled manner as your hands move closer to each other until you have returned to the starting position."),
  checkShouldersSet(SIDES, ROPE_SHOULDERS),
  checkWristsNeutral("Push the rope down with the wrists in line with the forearms, not bent back over the rope or curled under it.", SIDES),
  checkLeanHeld(
    "Take a step backward and slightly lean forward by hinging at your hips. Maintain this slight torso lean throughout the set.",
    LEAN[0],
    LEAN[1],
  ),
  {
    id: "arms-at-sides",
    label: "Upper arms stay at the sides",
    cue: "Pull your upper arms down and back until they are at your sides... Maintain this upper arm position throughout your set.",
    evaluate: (context) => {
      const { lo, hi, range } = spanOf(context, (frame) => {
        const [l, r] = sideArms(context.body, frame);
        return (l + r) / 2;
      });
      return {
        pass: lo >= AT_SIDES[0] && hi <= AT_SIDES[1] && range <= 12,
        measured: `upper arms sit ${lo.toFixed(0)}° to ${hi.toFixed(0)}° forward of the torso`,
      };
    },
  },
  {
    id: "start-bent",
    label: "Starts with the elbows nearly fully bent, hands together at the chest",
    cue: "Pull your upper arms down and back until they are at your sides, with your elbows close to fully bent, so your hands are close together in front of your chest.",
    evaluate: ({ body, frames, angles, top }) => {
      const elbow = Math.min(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      const span = handSpan(body, frames[top]);
      const chest = anchorPoint(body, frames[top], "sternum");
      const hands = SIDES.map((side) => anchorPoint(body, frames[top], `grip_${side}`));
      const inFront = Math.min(...hands.map((hand) => hand.z - chest.z));
      return {
        pass: elbow >= 130 && span <= 0.24 && inFront >= 0.05,
        measured: `elbows bend ${elbow.toFixed(0)}°, hands ${(span * 100).toFixed(0)} cm apart and ${(inFront * 100).toFixed(0)} cm in front of the chest`,
      };
    },
  },
  {
    id: "elbows-straight",
    label: "Elbows straighten",
    cue: "Push the rope downward and spread it apart by extending your elbows until they are straightened.",
    evaluate: ({ angles, bottom }) => {
      const elbow = Math.max(deg(angles[bottom]["elbow_L.flex"]), deg(angles[bottom]["elbow_R.flex"]));
      return { pass: elbow <= 10, measured: `elbows finish ${elbow.toFixed(0)}° from straight` };
    },
  },
  {
    id: "hands-by-thighs",
    label: "Hands finish by the outer thighs, spread apart",
    cue: "At the end of this motion, your hands should be near the outer aspects of your thighs, and they should be farther apart from each other compared to when you were in the starting position.",
    evaluate: ({ body, frames, top, bottom }) => {
      const frame = frames[bottom];
      const spread = handSpan(body, frame) - handSpan(body, frames[top]);
      // Beside the thigh: outside its middle and no further out than a hand's breadth past its outer face.
      const lateral = SIDES.map((side) => {
        const s = side === "L" ? 1 : -1;
        const hand = anchorPoint(body, frame, `grip_${side}`);
        const middle = anchorPoint(body, frame, `thighFront_${side}`);
        const outer = anchorPoint(body, frame, `thighOuter_${side}`);
        return { out: s * (hand.x - middle.x), past: s * (hand.x - outer.x), y: hand.y, hip: frame.pos[body.index[`hip_${side}`]].y, knee: frame.pos[body.index[`knee_${side}`]].y };
      });
      const beside = lateral.every((l) => l.out >= 0 && l.past <= 0.1 && l.y <= l.hip && l.y >= l.knee);
      return {
        pass: spread >= 0.05 && beside,
        measured: `hands spread ${(spread * 100).toFixed(0)} cm wider and sit ${lateral.map((l) => (l.out * 100).toFixed(0)).join("/")} cm outside the thighs' middle`,
      };
    },
  },
  {
    id: "neutral-grip",
    label: "Palms face in",
    cue: "In this position, your palms should be facing inward.",
    evaluate: ({ angles, top }) => {
      const worst = Math.max(...SIDES.map((side) => Math.abs(deg(angles[top][`forearm_${side}.pron`]))));
      return { pass: worst <= 30, measured: `forearms turned ${worst.toFixed(0)}° from palms-in at the start` };
    },
  },
];

const stand = POSTURE_HINTS.standing;
const top = {
  ...stand,
  "root.pitch": 12,
  "hip.flex": 14,
  "knee.flex": 8,
  "lumbar.flex": 0,
  "thoracic.flex": 0,
  "neck.flex": -4,
  "clavicle.elev": 0,
  "clavicle.prot": 0,
  "shoulder.elev": 18,
  "shoulder.plane": 70,
  "shoulder.twist": 20,
  "elbow.flex": 125,
  "forearm.pron": 5,
  "wrist.flex": 0,
  "wrist.dev": 0,
};

export const spec = composeExercise({
  id: "cable-rope-triceps-pushdown",
  catalogId: "1a15c6f170d880479d38c49a76cb6b10",
  name: "Cable Rope Triceps Pushdown",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const rope = cableRope(body, "rope");
    return singleCableTowerMachine({
      pulleyY: 5,
      pos: [0, 0, PULLEY_Z + 0.31],
      restCable: REST_CABLE,
      handle: (_frame, _extras, propStates) => cableEyeAt(rope.knot, propStates[0]),
    });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const pulley = machine.pulleys!.pulley.pos;
    const rope = cableRope(body, "rope");
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", rope.knot, rope.props);
    return {
      hints: {
        start: top,
        end: { ...top, "shoulder.elev": 16, "shoulder.plane": 30, "shoulder.twist": 10, "elbow.flex": 4, "forearm.pron": 15 },
      },
      goals: [
        ...plantBothFeet(body, 0.13, HEEL_Z, 0.1, 0, 140),
        mirrored(body, 40),
        within(({ frame }) => torsoLean(body, frame), LEAN[0] + 3, LEAN[1] - 3, 4),
        ...SIDES.flatMap((side) => [
          within(({ frame }) => armFromTorso(body, frame, side), AT_SIDES[0] + 4, AT_SIDES[1] - 4, 4),
          angleWithin(body, `forearm_${side}.pron`, -10, 25, 40),
          angleWithin(body, `knee_${side}.flex`, 2, 12, 60),
          // The rope runs through the fist, so it pulls along the hand as much as off the palm: the wrist neither cocks back nor curls.
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 80),
          // Elbows beside the ribs, not pressed into them.
          within(({ frame }) => {
            const s = side === "L" ? 1 : -1;
            return s * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);
          }, -0.01, 0.08, 200),
        ]),
        rope.spanWithin(),
        rope.alongStrands(pulley),
        // The clamp hangs in front of the hips and belly, never between the hands where the body is.
        ...["pelvisFront", "belly"].map((anchor) =>
          within(({ frame }) => rope.states(frame, pulley)[0].pos[2] - anchorPoint(body, frame, anchor).z, 0.05, 1, 300),
        ),
        within(({ frame }) => handSpan(body, frame), 0.15, 1, 300),
        ...holdShouldersSet(body, SIDES, ROPE_SHOULDERS, 15),
        lockAngle(body, "lumbar.flex", 0, 60),
        lockAngle(body, "thoracic.flex", 0, 60),
        lockAngle(body, "neck.flex", -4, 8),
      ],
      effort: true,
      steady: [
        (frame) => torsoLean(body, frame),
        (frame) => pelvisTilt(body, frame),
        (frame) => kneeBend(body, frame),
        (frame) => shinLean(body, frame),
        (frame) => (armFromTorso(body, frame, "L") + armFromTorso(body, frame, "R")) / 2,
      ],
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 118, 140, 60)),
          within(({ frame }) => handSpan(body, frame), 0.15, 0.2, 300),
          ...SIDES.map((side) =>
            within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - anchorPoint(body, frame, "sternum").z, 0.1, 0.25, 300),
          ),
        ],
        end: [
          ...holdShouldersSet(body, SIDES, ROPE_SHOULDERS),
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 6, 60)),
          ...SIDES.map((side) =>
            within(({ frame }) => {
              const s = side === "L" ? 1 : -1;
              return s * (anchorPoint(body, frame, `grip_${side}`).x - anchorPoint(body, frame, `thighFront_${side}`).x);
            }, 0.05, 0.11, 300),
          ),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -elbowBend(body, frame, "L"),
      tempo: LIFT_FIRST,
      phaseLabels: ["Push", "Lockout", "Return", "Stretch"],
      ground: "heel_L",
      props: rope.props,
      propState: (frame) => rope.states(frame, pulley),
      grasps: rope.grasps,
      tethers: [cable.def, ...rope.strands],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates), ...rope.strandStates(frame, propStates[0])],
      loads: [
        {
          anchor: "grip_L",
          with: "grip_R",
          share: 1,
          // The cable pulls the rope up and the fists push it down through the stoppers: a press, not a hang.
          grip: "press",
          pulley: [pulley[0], pulley[1], pulley[2]],
          eye: rope.eyeFromHands(0.2),
          rest: REST_CABLE,
        },
      ],
      support: { kind: "standing" },
      required: soleContacts(),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 12, zoom: 1.2 },
    };
  },
});
