import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { cableEyeAt, cableRope, cableTether, type CableRope, singleCableTowerMachine } from "../machines";
import { checkFlatBack, plantBothFeet, POSTURE_HINTS } from "../postures";
import type { PropDef } from "../equipment";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 10;
/** Near hip height, clearly below the chest, so the cable runs diagonally up to the face. */
const PULLEY_Y = 0.95;
/** The lifter has stepped back from the tower until the stack lifts with the arms outstretched. */
const TOWER_Z = 1.75;
const REST_CABLE = 0.25;
/**
 * One strand of a long rope (or of two standard ropes each pulled to one side), hub to stopper. A rope's strands
 * only pull, so the hands can spread as far as they reach; the cue prefers a long rope for the finish with the
 * hands above the elbows, and a shorter one would bring the hub back into the face.
 */
const STRAND = 0.5;
/** How far the hub rides from the line between the hands at a typical width, for the muscle solve's one rigid bar. */
const HUB = 0.38;
const STANCE_X = 0.12;

const tower = (knot?: PropDef) =>
  singleCableTowerMachine({
    pos: [0, 0, TOWER_Z],
    pulleyY: PULLEY_Y,
    restCable: REST_CABLE,
    handle: (_frame, _extras, propStates) => cableEyeAt(knot!, propStates[0]),
  });
const PULLEY = new Vector3(...tower().pulleys!.pulley.pos);
const ROPE = { strand: STRAND, stopper: "thumb" } as const;

const torsoUp = new Vector3();
/** How far the torso tips from upright, any way, in degrees. */
function torsoTilt(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, torsoUp.y)));
}

const inChest = new Vector3();
/** A body point relative to the middle of the chest, in the chest's frame. */
function fromChest(body: Body, frame: Frame, point: Vector3) {
  return inChest.subVectors(point, frame.pos[body.index.thoracic]).applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
}

const arm = new Vector3();
/** How far an upper arm points in front of (positive) or behind the chest's side line, in degrees, seen from above. */
function armForward(body: Body, frame: Frame, side: Side) {
  arm
    .subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
  return deg(Math.atan2(arm.z, sideSign(side) * arm.x));
}

/** How far an upper arm is raised from hanging, in degrees. */
function armRaise(body: Body, frame: Frame, side: Side) {
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return deg(Math.acos(Math.max(-1, Math.min(1, -arm.y))));
}

/** How far in front of its elbow a hand sits, in the chest's frame, in metres. */
function handAheadOfElbow(body: Body, frame: Frame, side: Side) {
  const hand = fromChest(body, frame, anchorPoint(body, frame, `grip_${side}`)).z;
  return hand - fromChest(body, frame, frame.pos[body.index[`elbow_${side}`]].clone()).z;
}

const handGap = (body: Body, frame: Frame) =>
  anchorPoint(body, frame, "grip_L").distanceTo(anchorPoint(body, frame, "grip_R"));

const palm = new Vector3();
/** How far a palm faces down, as the cosine of its angle from straight down. */
function palmDown(body: Body, frame: Frame, side: Side) {
  return -palm.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).y;
}

/** How far a palm faces forward, as the cosine of its angle from straight ahead. */
function palmForward(body: Body, frame: Frame, side: Side) {
  return palm.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).z;
}

const thumb = new Vector3();
/** How far a thumb points up, as the cosine of its angle from vertical. */
function thumbUp(body: Body, frame: Frame, side: Side) {
  return thumb.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).y;
}

const thumbDir = new Vector3();
const hubAt = new Vector3();
const handAt = new Vector3();
function thumbOffHub(body: Body, rope: CableRope, side: Side, weight: number): Goal {
  return ({ frame, push }) => {
    thumbDir.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
    hubAt.fromArray(rope.states(frame, PULLEY)[0].pos);
    anchorPoint(body, frame, `grip_${side}`, handAt);
    push(weight * Math.max(0, thumbDir.dot(hubAt.sub(handAt).normalize()) - 0.2));
  };
}

const eyeLevel = (body: Body, frame: Frame) => (anchorPoint(body, frame, "forehead").y + anchorPoint(body, frame, "mouth").y) / 2;

const checks: FormCheck[] = [
  {
    id: "outstretched",
    label: "Starts with straight arms angled down along the cable, palms down, hands together with the stoppers between them",
    cue: "You should finish in the starting position with your elbows straightened and arms angled forward and downward in front of you.",
    evaluate: ({ body, frames, angles, top }) => {
      const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      const down = Math.min(...SIDES.map((side) => palmDown(body, frames[top], side)));
      const gap = handGap(body, frames[top]) * 100;
      const raise = Math.max(...SIDES.map((side) => armRaise(body, frames[top], side)));
      return {
        pass: elbow <= 15 && down >= 0.7 && gap <= 22 && raise <= 80,
        measured: `elbows bent ${elbow.toFixed(0)}°, arms ${raise.toFixed(0)}° up from hanging, palms ${deg(Math.acos(Math.min(1, down))).toFixed(0)}° off facing down, hands ${gap.toFixed(0)} cm apart`,
      };
    },
  },
  {
    id: "t-shape",
    label: "Elbows finish out to the sides, upper arms level",
    cue: "At the end of this motion, your elbows should be pointing straight out to your sides, and your upper arms should be approximately parallel with the ground as they form a “T-shape” with your torso.",
    evaluate: ({ body, frames, bottom }) => {
      const raise = SIDES.map((side) => armRaise(body, frames[bottom], side));
      const forward = SIDES.map((side) => armForward(body, frames[bottom], side));
      return {
        pass: raise.every((r) => r >= 82 && r <= 100) && forward.every((f) => Math.abs(f) <= 15),
        measured: `upper arms ${Math.min(...raise).toFixed(0)}° up from hanging, ${Math.max(...forward.map(Math.abs)).toFixed(0)}° off the chest's side line`,
      };
    },
  },
  {
    id: "hands-back",
    label: "Hands finish as far back as the elbows",
    cue: "The end position should resemble a double biceps flexing pose with your hands pulled as far backward as your elbows, as opposed to your hands remaining in front of your elbows like they would during a row.",
    evaluate: ({ body, frames, bottom }) => {
      const ahead = Math.max(...SIDES.map((side) => handAheadOfElbow(body, frames[bottom], side))) * 100;
      return { pass: ahead <= 6, measured: `hands finish ${ahead.toFixed(0)} cm in front of the elbows` };
    },
  },
  {
    id: "hands-up",
    label: "Hands finish above the elbows",
    cue: "If you are using a long rope attachment or two ropes together, strive to finish with your hands vertically above your elbows with your elbows bent by about 90 degrees.",
    evaluate: ({ body, frames, angles, bottom }) => {
      const above = Math.min(
        ...SIDES.map((side) => anchorPoint(body, frames[bottom], `grip_${side}`).y - frames[bottom].pos[body.index[`elbow_${side}`]].y),
      ) * 100;
      const bend = Math.max(...SIDES.map((side) => Math.abs(deg(angles[bottom][`elbow_${side}.flex`]) - 90)));
      return {
        pass: above >= 12 && bend <= 30,
        measured: `hands ${above.toFixed(0)} cm above the elbows, elbows ${bend.toFixed(0)}° from a right angle`,
      };
    },
  },
  {
    id: "to-the-eyes",
    label: "Pulls the rope up toward the eyes",
    cue: "Drive your elbows diagonally backward and upward while flaring them out away from your sides. Simultaneously spread your hands apart as you pull the cable up toward your eyes.",
    evaluate: ({ body, frames, bottom }) => {
      const hands = (anchorPoint(body, frames[bottom], "grip_L").y + anchorPoint(body, frames[bottom], "grip_R").y) / 2;
      const off = (hands - eyeLevel(body, frames[bottom])) * 100;
      return { pass: Math.abs(off) <= 12, measured: `hands finish ${off.toFixed(0)} cm from eye level` };
    },
  },
  {
    id: "retracted",
    label: "Shoulder blades finish pulled together, chest up",
    cue: "Finish pulling with your shoulder blades fully pulled back together and your chest up in a “proud chest” posture.",
    evaluate: ({ angles, frames, body, top, bottom }) => {
      const prot = Math.max(deg(angles[bottom]["clavicle_L.prot"]), deg(angles[bottom]["clavicle_R.prot"]));
      const start = Math.min(deg(angles[top]["clavicle_L.prot"]), deg(angles[top]["clavicle_R.prot"]));
      const tilt = torsoTilt(body, frames[bottom]);
      return {
        pass: prot <= -10 && start - prot >= 15 && tilt <= 8,
        measured: `shoulder blades go from ${start.toFixed(0)}° to ${prot.toFixed(0)}° of protraction, torso ${tilt.toFixed(0)}° from upright`,
      };
    },
  },
  checkFlatBack("Finish pulling with your shoulder blades fully pulled back together and your chest up in a “proud chest” posture.", 8),
  {
    id: "knees",
    label: "Hip-width stance, knees slightly bent",
    cue: "With your feet hip-width apart, slightly bend your knees, and adopt a staggered stance with one foot slightly in front of the other, or keep your feet symmetrical.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => Math.max(...SIDES.map((side) => {
          const bend = deg(a[`knee_${side}.flex`]);
          return Math.max(0, 3 - bend, bend - 20);
        })),
        0,
        "° outside a slight knee bend",
      ),
  },
  {
    id: "feet-flat",
    label: "Feet stay flat",
    cue: "Utilize whichever stance helps you feel the most stable and balanced.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.flatMap((side) =>
              ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y)),
            ),
          ) * 1000,
        12,
        " mm off the floor",
      ),
  },
];

export const spec = composeExercise({
  id: "low-pulley-cable-face-pull",
  catalogId: "2ab5c6f170d88056b4b7ecef4d1ae9b4",
  name: "Low Pulley Cable Face Pull",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => tower(cableRope(body, "rope", ROPE).knot),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const pulley = PULLEY;
    const rope = cableRope(body, "rope", ROPE);
    const { grasps, props } = rope;
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", rope.knot, props);
    const s = POSTURE_HINTS.standing;
    const reach = {
      ...s,
      "hip.flex": 4,
      "knee.flex": 8,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "clavicle.prot": 12,
      "clavicle.elev": 8,
      "shoulder.elev": 62,
      "shoulder.plane": 88,
      "shoulder.twist": 0,
      "elbow.flex": 6,
      "forearm.pron": 80,
      "wrist.flex": 0,
    };
    return {
      hints: {
        start: reach,
        end: { ...reach, "clavicle.prot": -15, "shoulder.elev": 85, "shoulder.plane": 5, "shoulder.twist": -70, "elbow.flex": 100, "forearm.pron": 0 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.05, 0.15, 0, 300),
        mirrored(body, 120),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 5, 15, 60),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
          angleWithin(body, `wrist_${side}.dev`, -15, 15, 60),
          angleWithin(body, `forearm_${side}.pron`, -78, 85, 200),
          // No thumb convention: the thumbs point forward at the start and back at the finish.
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { weight: 90, align: 16, wrist: 1 }),
        ]),
        // The elbows travel round at about shoulder height, each hand on its own side.
        ...SIDES.flatMap((side) => [
          within(({ frame }) => armRaise(body, frame, side) / 57, 40 / 57, 100 / 57, 300),
          within(({ frame }) => sideSign(side) * fromChest(body, frame, anchorPoint(body, frame, `grip_${side}`)).x, 0.03, 2, 300),
        ]),
        // The strand leaves each fist on the little-finger side, so the thumb, on the stopper's side, never turns to
        // the hub.
        ...SIDES.map((side) => thumbOffHub(body, rope, side, 300)),
        // The rope's strands only reach so far: the hands can spread no wider than two strands.
        within(({ frame }) => handGap(body, frame), 0, 2 * STRAND - 0.08, 300),
        within(({ frame }) => torsoTilt(body, frame) / 57, 0, 7.5 / 57, 300),
        lockAngle(body, "lumbar.flex", -2, 60),
        lockAngle(body, "thoracic.flex", -2, 60),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          // Palms down, the stoppers point at each other between the fists, and touch with the grips 20 cm apart.
          within(({ frame }) => handGap(body, frame), 0.2, 0.215, 300),
          // The shoulder blades spread forward with the arms along the cable.
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 4, 18, 200)),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `elbow_${side}.flex`, 3, 10, 200),
            within(({ frame }) => palmDown(body, frame, side), 0.85, 1, 200),
          ]),
        ],
        end: [
          within(({ frame }) => (anchorPoint(body, frame, "grip_L").y + anchorPoint(body, frame, "grip_R").y) / 2 - eyeLevel(body, frame), -0.06, 0.06, 300),
          ...SIDES.flatMap((side) => [
            within(({ frame }) => armRaise(body, frame, side) / 57, 86 / 57, 95 / 57, 300),
            within(({ frame }) => armForward(body, frame, side) / 57, -8 / 57, 8 / 57, 300),
            within(({ frame }) => handAheadOfElbow(body, frame, side), -0.05, 0.01, 300),
            angleWithin(body, `elbow_${side}.flex`, 80, 115, 200),
            within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).y - frame.pos[body.index[`elbow_${side}`]].y, 0.15, 0.35, 300),
            angleWithin(body, `clavicle_${side}.prot`, -22, -12, 200),
            // The double biceps pose: fists thumb up beside the head, palms turned forward, the strands leaving the
            // bottom of each fist for the hub.
            within(({ frame }) => palmForward(body, frame, side), -0.2, 1, 200),
            within(({ frame }) => thumbUp(body, frame, side), 0.4, 1, 200),
          ]),
        ],
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -(armForward(body, frame, "L") + armForward(body, frame, "R")),
      ground: "heel_L",
      props,
      propState: (frame) => rope.states(frame, PULLEY),
      grasps,
      tethers: [cable.def, ...rope.strands],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates), ...rope.strandStates(frame, propStates[0])],
      // A 2:1 pulley: the hands feel the pinned weight times the cable's travel ratio. The rope is solved as one
      // bar between the hands with its hub at a typical distance: strands only pull, as the bar's hands may here.
      loads: [
        {
          anchor: "grip_L",
          with: "grip_R",
          share: machine.pulleys!.pulley.travelRatio ?? 1,
          grip: "hang",
          pulley: [pulley.x, pulley.y, pulley.z],
          eye: HUB,
          rest: REST_CABLE,
        },
      ],
      support: { kind: "standing" },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      checks: [...checks, checkControlledLowering("You do not have to perform this lowering phase with an extremely slow tempo, but you should actively control it the entire time rather than letting the cable abruptly pull your arms forward.", "toEnd")],
      cameraHint: { view: "Side", azimuthDeg: -135, elevationDeg: 15 },
    };
  },
});
