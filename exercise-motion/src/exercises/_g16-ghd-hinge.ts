import { Vector3 } from "three";
import { SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { deg, rad } from "../math";
import { checkFlatBack, checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { armHold, ghdStation, mirroredLegs, PAD, PAD_CURVE, padGap, thighsOnPad, type ArmHold } from "./_g16-ghd";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Where the carriage puts the hip joints 8–12 cm past the pad's apex with the legs straight: "the pad [supports] your
 * thighs without contacting your hip bones". Any closer, the belly folds onto the pad at the vertical bottom.
 */
const TRAVEL = -0.04;

/**
 * How far the torso bends off the line of the legs, in degrees: 0 with the shoulders on the line from the knees through
 * the hips, positive hinged down.
 */
export function hingeOffLegs(body: Body, frame: Frame) {
  const i = body.index;
  const mid = (l: number, r: number, k: "y" | "z") => (frame.pos[l][k] + frame.pos[r][k]) / 2;
  const legY = mid(i.hip_L, i.hip_R, "y") - mid(i.knee_L, i.knee_R, "y");
  const legZ = mid(i.hip_L, i.hip_R, "z") - mid(i.knee_L, i.knee_R, "z");
  const trunkY = mid(i.shoulder_L, i.shoulder_R, "y") - mid(i.hip_L, i.hip_R, "y");
  const trunkZ = mid(i.shoulder_L, i.shoulder_R, "z") - mid(i.hip_L, i.hip_R, "z");
  return -deg(Math.atan2(legZ * trunkY - legY * trunkZ, legY * trunkY + legZ * trunkZ));
}

const leftAxis = new Vector3();

export const HINGE_CUES = {
  pad: "Horizontally adjust the machine's footplate to a setting that will allow the pad to support your thighs without contacting your hip bones when you set up with your feet on the foot plate.",
  top: "Squeeze your glutes to keep your torso up such that you can draw approximately a straight line from your legs through your hips and to your shoulders when viewed from the side.",
  hinge:
    "Without rounding your back, hinge at your hips through your available range of motion in a controlled manner to angle your torso downward. If you have the flexibility to hinge until your torso is completely vertical, stop once you reach this point.",
  back: "As opposed to bending over at your back, nearly all the motion should occur from you moving at your hips as you statically keep your trunk near a neutral position with your lower back mildly arched or flat.",
  neck: "Throughout your set, keep your lower back and neck near a neutral position, like you have when you are normally standing upright and looking straight ahead.",
  knees: "Maintain a straight knee position, but avoid intentionally locking your knees out by squeezing your quads.",
  feet: "The back of your lower legs should be snugly pressed into the top pair of leg rollers slightly above your heels. Your knees should be straight, and your soles should be firmly contacting the footplate.",
  arms: "Maintain this arm position throughout your set.",
};

export interface GhdHingeOptions {
  id: string;
  catalogId: string;
  name: string;
  arms: ArmHold;
}

/**
 * The GHD hip hinge: prone over the round pad with the soles on the plate and the calves under the top rollers, the
 * rigid trunk turning about the hips from in line with the legs down to vertical.
 */
export function ghdHinge(o: GhdHingeOptions) {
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
          id: "pad-under-thighs",
          label: "Thighs on the pad, hip joints past it",
          cue: HINGE_CUES.pad,
          evaluate: (context) => {
            const gap = everyFrame(context, (frame) => Math.max(...SIDES.map((s) => padGap(body, frame, `thigh_${s}`))) * 100, 1, " cm between thigh and pad");
            const past = (context.frames[context.top].pos[body.index.pelvis].z - PAD.center.z) * 100;
            return { pass: gap.pass && past >= 5, measured: `${gap.measured}; hip joints ${past.toFixed(0)} cm past the pad's apex at the top` };
          },
        },
        {
          id: "in-line-at-top",
          label: "Torso in line with the legs at the top",
          cue: HINGE_CUES.top,
          evaluate: ({ frames, top }) => {
            const off = hingeOffLegs(body, frames[top]);
            return { pass: Math.abs(off) <= 8, measured: `torso ${off.toFixed(0)}° off the line of the legs at the top` };
          },
        },
        {
          id: "depth",
          label: "Hinges down toward vertical",
          cue: HINGE_CUES.hinge,
          evaluate: ({ angles, bottom }) => {
            const hip = Math.min(deg(angles[bottom]["hip_L.flex"]), deg(angles[bottom]["hip_R.flex"]));
            return { pass: hip >= 65 && hip <= 92, measured: `hips flexed ${hip.toFixed(0)}° at the bottom` };
          },
        },
        checkFlatBack(HINGE_CUES.back, 8),
        checkNeutralNeck(HINGE_CUES.neck, 12),
        {
          id: "knees-straight",
          label: "Knees straight, not locked",
          cue: HINGE_CUES.knees,
          evaluate: (context) => everyFrame(context, (_f, q) => Math.max(deg(q["knee_L.flex"]), deg(q["knee_R.flex"])), 10, "° of knee bend"),
        },
        station.checkFeet(HINGE_CUES.feet),
        arms.held(HINGE_CUES.arms),
        checkControlledLowering("Without rounding your back, hinge at your hips through your available range of motion in a controlled manner to angle your torso downward.", "toStart"),
      ];
      const prone = {
        "root.y": 1.25,
        "root.z": PAD.center.z + 0.1,
        // Turned 180° about the vertical and rolled 180° is the same pose as pitched 79° forward. Written this way the
        // pelvis, which pitches past 120° at the bottom where the trunk-twist rule reads its yaw as −180°, is seen to
        // face the way it started.
        "root.yaw": -180,
        "root.roll": 180,
        "root.pitch": 180 - 79,
        "hip.flex": 0,
        "hip.abd": 3,
        "knee.flex": 4,
        "ankle.dorsi": -8,
        "lumbar.flex": -2,
        "thoracic.flex": 2,
        "neck.flex": 0,
        ...arms.hints,
      };
      return {
        hints: { start: prone, end: { ...prone, "root.pitch": 180 - 155, "hip.flex": 76 } },
        goals: [
          ...station.feet(body),
          ...thighsOnPad(body, 200),
          o.arms === "crossed" ? mirroredLegs(body, 40) : mirrored(body, 40),
          ...SIDES.flatMap((side) => [
            lockAngle(body, `knee_${side}.flex`, 5, 60),
            angleWithin(body, `hip_${side}.abd`, 3, 9, 40),
            angleWithin(body, `hip_${side}.rot`, -8, 8, 40),
          ]),
          // Turned a degree to its left about the vertical. Past 120° of pitch the trunk-twist rule reads the pelvis's yaw
          // as ±180° and compares it with the hint's −180° unwrapped, so square on, the reading flips between 0° and 360°.
          within(({ frame }) => {
            leftAxis.set(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
            return Math.atan2(-leftAxis.z, leftAxis.x);
          }, rad(0.5), rad(2), 200),
          lockAngle(body, "lumbar.flex", -2, 80),
          lockAngle(body, "thoracic.flex", 2, 80),
          lockAngle(body, "neck.flex", 0, 30),
          ...arms.goals,
        ],
        effort: true,
        keyGoals: {
          start: [within(({ frame }) => rad(hingeOffLegs(body, frame)), rad(-3), rad(3), 300)],
          // "Stop once you reach [vertical]": the trunk hangs plumb, about 79° off the legs that rise 11° to the pad.
          end: SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 74, 82, 200)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => rad(hingeOffLegs(body, frame)),
        ground: "heel_L",
        loads: [],
        ...arms.plan,
        support: {
          kind: "planted",
          passive: ["knee", "ankle"],
          contacts: [{ kind: "rest", anchors: ["pelvisFront", ...SIDES.flatMap((s) => [`thighFront_${s}`, `thighFrontMid_${s}`])], curve: PAD_CURVE }, ...station.contacts],
          braces: arms.braces,
        },
        required: station.required,
        grips: arms.grips,
        checks,
        tempo: hypertrophyTempo("toStart"),
        phaseLabels: ["Hinge down", "Stretch", "Lift", "Top"],
        cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 8 },
      };
    },
  });
}
