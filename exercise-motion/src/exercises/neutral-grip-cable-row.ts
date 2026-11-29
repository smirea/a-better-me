import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import type { CheckContext, FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg, rad } from "../math";
import { cableAttachment, cableEye, cableEyeAt, cableTether, propHandles, seatedCableRowMachine } from "../machines";
import { POSTURE_HINTS, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, plantFootFlat, within, type Goal } from "../solver";
import { controlledReturn, PULL_PHASES, PULL_TEMPO } from "./_rows";

const LOAD_KG = 50;
/**
 * Cable length, pulley to the V-bar's eye, with the stack on its pin: just short of where the outstretched arms hold
 * the bar, so the stack lifts off its pin as the lifter sits up with the handles, as the instructions set it up.
 */
const REST_CABLE = 0.3;
/** How far up each footplate the heels sit, in metres. */
const HEEL_ALONG = 0.04;
const bar = cableAttachment("bar", "prop-v-bar");
const handles = propHandles("prop-v-bar");
/** How far the V-bar's eye sits ahead of its handles, toward the pulley. */
const EYE = cableEye("prop-v-bar")[2];

const up = new Vector3();
/** How far the torso leans back of vertical, in degrees: negative leans forward. */
function torsoLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.z, up.y));
}

/** How far an elbow sits in front of the shoulders' plane, in metres; negative is behind the torso. */
function elbowAhead(body: Body, frame: Frame, side: "L" | "R") {
  return frame.pos[body.index[`elbow_${side}`]].z - frame.pos[body.index[`shoulder_${side}`]].z;
}

/** How far an elbow sits out from its shoulder, in metres, seen from above. */
function elbowOut(body: Body, frame: Frame, side: "L" | "R") {
  return sideSign(side) * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);
}

/** How far a range of a joint angle spans over the rep, in degrees. */
function span(context: CheckContext, key: string) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const a of context.angles) {
    lo = Math.min(lo, deg(a[key]));
    hi = Math.max(hi, deg(a[key]));
  }
  return hi - lo;
}

const palm = new Vector3();

const checks: FormCheck[] = [
  {
    id: "knees-mild",
    label: "Knees mildly bent",
    cue: "Allow your knees to bend to an angle that allows you to feel stable and comfortable, which can be a mild to moderately mild knee bend for many people.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => {
        let worst = 0;
        for (const side of SIDES) {
          const bend = deg(a[`knee_${side}.flex`]);
          worst = Math.max(worst, 10 - bend, bend - 45);
        }
        return worst;
      }, 0, "° outside a mild knee bend"),
  },
  {
    id: "upright",
    label: "Torso upright",
    cue: "While holding the handles with straight elbows, lean your torso backward at your hips until you are sitting with an upright torso.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 10, "° from upright"),
  },
  {
    id: "still-trunk",
    label: "Knees, hips and lower back stay still",
    cue: "Movement should occur at your shoulders, shoulder blades, and elbows, but your knees, hips, and lower back should remain nearly stationary in a stable position throughout the set.",
    evaluate: (context) => {
      const moved = Math.max(
        span(context, "knee_L.flex"),
        span(context, "knee_R.flex"),
        span(context, "hip_L.flex"),
        span(context, "hip_R.flex"),
        span(context, "lumbar.flex"),
      );
      return { pass: moved <= 6, measured: `knees, hips and lower back move at most ${moved.toFixed(1)}°` };
    },
  },
  {
    id: "arms-out",
    label: "Arms fully outstretched",
    cue: "Finish with your arms fully outstretched in front of you.",
    evaluate: ({ angles, top }) => {
      const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      return { pass: elbow <= 15, measured: `elbows bent ${elbow.toFixed(0)}° at full reach` };
    },
  },
  {
    id: "elbows-back",
    label: "Elbows finish level with or behind the torso",
    cue: "Pull through your available range of motion or until the handles are directly in front of your torso, which will typically result in your elbows being level with your torso or slightly behind your torso at the end of the lifting phase.",
    evaluate: ({ body, frames, bottom }) => {
      const ahead = Math.max(...SIDES.map((side) => elbowAhead(body, frames[bottom], side))) * 100;
      const hands = (anchorPoint(body, frames[bottom], "grip_L").z - anchorPoint(body, frames[bottom], "belly").z) * 100;
      return {
        pass: ahead <= 2 && hands <= 15,
        measured: `elbows finish ${ahead.toFixed(1)} cm ahead of the shoulders, hands ${hands.toFixed(1)} cm in front of the belly`,
      };
    },
  },
  {
    id: "elbows-tucked",
    label: "Elbows tucked by the sides",
    cue: "Move your elbows through a path of motion that feels comfortable to you, typically keeping them tucked fairly close to your sides with this neutral grip, rather than flaring them away from your sides.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => elbowOut(context.body, frame, side))) * 100,
        8,
        " cm of elbow out from the shoulder",
      ),
  },
  {
    id: "blades-together",
    label: "Shoulder blades pull together",
    cue: "Pull the handles back toward your torso by driving your elbows backward while simultaneously bending them and pulling your shoulder blades together.",
    evaluate: ({ angles, top, bottom }) => {
      const reach = Math.min(deg(angles[top]["clavicle_L.prot"]), deg(angles[top]["clavicle_R.prot"]));
      const pulled = Math.max(deg(angles[bottom]["clavicle_L.prot"]), deg(angles[bottom]["clavicle_R.prot"]));
      return {
        pass: pulled <= reach - 12,
        measured: `shoulder blades draw back ${(reach - pulled).toFixed(0)}° from full reach`,
      };
    },
  },
  {
    id: "palms-in",
    label: "Palms face each other",
    cue: "Lean forward at your hips until you can grasp the handles firmly with straight elbows and your palms facing each other.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.map((side) => {
              palm.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[context.body.index[`wrist_${side}`]]);
              return deg(Math.acos(Math.min(1, -sideSign(side) * palm.x)));
            }),
          ),
        30,
        "° of palm off facing in",
      ),
  },
  {
    id: "feet-on-plates",
    label: "Feet stay on the footplates",
    cue: "Position your feet in contact with the machine’s foot plates or the base of the adjustable cable station.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => {
          let worst = 0;
          for (const side of SIDES) {
            for (const part of ["heel", "ballIn", "ballOut", "toe"]) {
              const p = anchorPoint(context.body, frame, `${part}_${side}`);
              worst = Math.max(worst, Math.abs(p.clone().sub(PLATE_ORIGIN).dot(PLATE_NORMAL)));
            }
          }
          return worst * 1000;
        },
        12,
        " mm off the footplate",
      ),
  },
  controlledReturn(
    "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
  ),
];

const machine = seatedCableRowMachine();
const PLATE_ORIGIN = new Vector3(...machine.surfaces!.foot_L.origin);
const PLATE_NORMAL = new Vector3(...machine.surfaces!.foot_L.normal);

/** Holds the trunk upright within a range of degrees of vertical. */
function uprightWithin(body: Body, lo: number, hi: number, weight: number): Goal {
  return within(({ frame }) => torsoLean(body, frame), lo, hi, weight);
}

export const spec = composeExercise({
  id: "neutral-grip-cable-row",
  catalogId: "1a15c6f170d88048b1ccfe9a74551d08",
  name: "Neutral Grip Cable Row",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () =>
    seatedCableRowMachine({
      restCable: REST_CABLE,
      handle: (_frame, _extras, propStates) => cableEyeAt(bar, propStates[0]),
    }),
  setup(body, ctx) {
    const m = ctx.machine!;
    const seat = m.surfaces!.seat;
    const pulley = m.pulleys!.pulley.pos;
    const gL = graspProp("L", "bar", handles.grip_L);
    const gR = graspProp("R", "bar", handles.grip_R);
    const cable = cableTether("cable", m as unknown as Parameters<typeof cableTether>[1], "pulley", bar, [bar]);
    const seatZ = -0.6;
    const sit = {
      ...POSTURE_HINTS.seated,
      "root.y": seat.origin[1] + 0.09,
      "root.z": seatZ,
      "root.pitch": 0,
      "hip.flex": 80,
      "hip.abd": 6,
      "hip.rot": 6,
      "knee.flex": 30,
      "ankle.dorsi": -5,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    const reach = {
      ...sit,
      "clavicle.prot": 15,
      "clavicle.elev": 4,
      "shoulder.elev": 80,
      "shoulder.plane": 90,
      "shoulder.twist": 0,
      "elbow.flex": 5,
      "forearm.pron": 0,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    const pulled = {
      ...sit,
      "clavicle.prot": -18,
      "clavicle.elev": 0,
      "shoulder.elev": 35,
      "shoulder.plane": -70,
      "shoulder.twist": 0,
      "elbow.flex": 105,
      "forearm.pron": 0,
    };
    return {
      hints: { start: reach, end: pulled },
      goals: [
        ...SIDES.flatMap((side) =>
          plantFootFlat(body, side, m.surfaces![`foot_${side}`], pointOnPad(m.surfaces![`foot_${side}`], HEEL_ALONG, 0), 0, 80),
        ),
        ...sitOnSeat(body, seat.origin[1], seatZ, 0.006, 400),
        uprightWithin(body, -6, 6, 300),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [angleWithin(body, `knee_${side}.flex`, 15, 40, 60)]),
        // "Your knees, hips, and lower back should remain nearly stationary".
        lockAngle(body, "lumbar.flex", -3, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "neck.flex", 0, 8),
        // The pull ends where the arms meet the torso: the narrow handles bring the forearms in across the belly.
        keepApart(
          body,
          SIDES.flatMap((side): [string, string][] => [
            [`forearm_${side}`, "chest"],
            [`forearm_${side}`, "abdomen"],
          ]),
        ),
        // Weaker on the upper arms, which pass the ribs on the way back: as firm as the forearms, the path from arms
        // out in front to elbows at the sides has no smooth way round and pops.
        keepApart(
          body,
          SIDES.map((side): [string, string] => [`upperarm_${side}`, "chest"]),
          130,
        ),
        ...holdGrasp(body, gL, ctx.live, { style: "neutral", weight: 90, align: 16, wrist: 1 }),
        ...holdGrasp(body, gR, ctx.live, { style: "neutral", weight: 90, align: 16, wrist: 1 }),
      ],
      effort: true,
      // The knees and the hips hold still with the trunk: with shoes that grip the footplate, least effort would
      // rock on them a little to help the pull.
      steady: [
        (frame) => rad(torsoLean(body, frame)),
        (frame) => 2 * frame.pos[body.index.pelvis].z,
        (frame) => 2 * frame.pos[body.index.knee_L].y,
        (frame) => 2 * frame.pos[body.index.knee_R].y,
      ],
      keyGoals: {
        start: [
          angleWithin(body, "elbow_L.flex", 0, 8, 60),
          angleWithin(body, "elbow_R.flex", 0, 8, 60),
          // The weight pulls the shoulder blades apart at full reach.
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
        ],
        end: [
          // "Elbows being level with your torso or slightly behind your torso", the blades squeezed together.
          ...SIDES.map((side) => within(({ frame }) => elbowAhead(body, frame, side), -0.1, -0.02, 300)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "grip_L").z,
      ground: "pelvisBottom",
      props: [bar],
      propState: (frame) => [carryProp(body, frame, bar, [gL, gR], { toward: pulley })],
      grasps: [gL, gR],
      tethers: [cable.def],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates)],
      loads: [
        {
          anchor: "grip_L",
          with: "grip_R",
          share: 1,
          grip: "hang",
          pulley: [pulley[0], pulley[1], pulley[2]],
          eye: EYE,
          rest: REST_CABLE,
        },
      ],
      support: { kind: "seated", passive: ["hip", "knee", "ankle"] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "seated-cable-row.seat_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            part: `seated-cable-row.footplate_${side}`,
          })),
        ),
      ],
      tempo: PULL_TEMPO,
      phaseLabels: PULL_PHASES,
      checks,
      cameraHint: { view: "Back", azimuthDeg: -130, elevationDeg: 18, zoom: 1.08 },
    };
  },
});
