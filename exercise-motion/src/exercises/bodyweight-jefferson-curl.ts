import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import type { CheckContext, FormCheck, Sequence } from "../exercise";
import { deg } from "../math";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, mirrored, within, type Goal } from "../solver";
import { angleEveryFrame, girdleRhythm } from "./_g01-p3";

const STANCE_X = 0.15;
const HEEL_Z = -0.08;
const STAND = "Stand tall";

/** The arm's lean off plumb seen from the side and front: the wrist's horizontal distance from the shoulder, in metres. */
const armOffPlumb = (body: Body, frame: Frame, side: string) => {
  const s = frame.pos[body.index[`shoulder_${side}`]];
  const w = frame.pos[body.index[`wrist_${side}`]];
  return Math.hypot(w.x - s.x, w.z - s.z);
};

/**
 * Key 1 has to be the bottom, so the loop starts one part before it, with the spine curled and the hands at the knees,
 * and reaches the standing key in the middle. The standing frame is where the part labelled `STAND` arrives.
 */
const standFrame = (sequence: Sequence) => sequence.phases.find((p) => p.label === STAND)!.to;

/** The frames of the descent (standing → bottom, across the loop's seam) and of the ascent (bottom → standing). */
function halves({ sequence, bottom, frames }: CheckContext) {
  const stand = standFrame(sequence);
  const down = [...Array.from({ length: frames.length - stand }, (_, i) => stand + i), ...Array.from({ length: bottom + 1 }, (_, i) => i)];
  const up = Array.from({ length: stand - bottom + 1 }, (_, i) => bottom + i);
  return { stand, down, up };
}

/** How far a joint has travelled from standing toward the bottom, 0 to 1, on a frame. */
const travel = (context: CheckContext, stand: number, key: string) => {
  const from = deg(context.angles[stand][key]);
  const to = deg(context.angles[context.bottom][key]);
  return (f: number) => (deg(context.angles[f][key]) - from) / (to - from);
};

const firstAt = (frames: number[], value: (f: number) => number, test: (v: number) => boolean) => {
  const i = frames.findIndex((f) => test(value(f)));
  return i < 0 ? frames.length : i;
};

const DOWN = "Tuck your chin to your chest and lower your hands toward the floor in a slow and controlled manner by bending over and rounding your whole back through what is your comfortable range of motion while keeping your knees and elbows straight.";

const checks: FormCheck[] = [
  {
    id: "top-down",
    label: "Rounds down from the top of the spine",
    cue: "As a cue, you can think about rounding forward each segment of your spine successively until your entire spine has achieved a rounded posture.",
    evaluate: (context) => {
      const { stand, down } = halves(context);
      const [neck, lumbar, hip] = ["neck.flex", "lumbar.flex", "hip_L.flex"].map((k) => travel(context, stand, k));
      const neckDone = firstAt(down, neck, (v) => v >= 0.8);
      const lumbarHalf = firstAt(down, lumbar, (v) => v >= 0.5);
      const lumbarDone = firstAt(down, lumbar, (v) => v >= 0.8);
      const hipHalf = firstAt(down, hip, (v) => v >= 0.5);
      const fps = context.sequence.fps;
      return {
        pass: neckDone < lumbarHalf && lumbarDone < hipHalf,
        measured: `neck 80% at ${(neckDone / fps).toFixed(1)} s, lumbar 50% at ${(lumbarHalf / fps).toFixed(1)} s and 80% at ${(lumbarDone / fps).toFixed(1)} s, hips 50% at ${(hipHalf / fps).toFixed(1)} s into the descent`,
      };
    },
  },
  {
    id: "uncoils",
    label: "Uncoils from the bottom of the spine",
    cue: "Reverse the movement by gradually transitioning from the bent-over position to the upright position in which you started by progressively uncoiling your back.",
    evaluate: (context) => {
      const { stand, up } = halves(context);
      const [neck, lumbar, hip] = ["neck.flex", "lumbar.flex", "hip_L.flex"].map((k) => travel(context, stand, k));
      const hipBack = firstAt(up, hip, (v) => v <= 0.2);
      const lumbarHalf = firstAt(up, lumbar, (v) => v <= 0.5);
      const lumbarBack = firstAt(up, lumbar, (v) => v <= 0.2);
      const neckHalf = firstAt(up, neck, (v) => v <= 0.5);
      const fps = context.sequence.fps;
      return {
        pass: hipBack < lumbarHalf && lumbarBack < neckHalf,
        measured: `hips back at ${(hipBack / fps).toFixed(1)} s, lumbar half back at ${(lumbarHalf / fps).toFixed(1)} s and back at ${(lumbarBack / fps).toFixed(1)} s, neck half back at ${(neckHalf / fps).toFixed(1)} s into the ascent`,
      };
    },
  },
  {
    id: "whole-back-rounds",
    label: "The whole back rounds",
    cue: DOWN,
    evaluate: ({ angles, bottom }) => {
      const lumbar = deg(angles[bottom]["lumbar.flex"]);
      const thoracic = deg(angles[bottom]["thoracic.flex"]);
      return { pass: lumbar + thoracic >= 65, measured: `lumbar ${lumbar.toFixed(0)}° and thoracic ${thoracic.toFixed(0)}° of flexion at the bottom` };
    },
  },
  {
    id: "hands-down",
    label: "Arms point at the floor and the hands reach it",
    cue: "Your arms should be directed down toward the ground throughout the exercise.",
    evaluate: ({ body, frames, bottom }) => {
      const f = frames[bottom];
      const off = Math.max(...SIDES.map((s) => armOffPlumb(body, f, s))) * 100;
      const reach = Math.min(...SIDES.map((s) => anchorPoint(body, f, `fingertips_${s}`).y)) * 100;
      return { pass: off <= 10 && reach <= 8, measured: `wrists ${off.toFixed(1)} cm off plumb under the shoulders, fingertips ${reach.toFixed(1)} cm off the floor at the bottom` };
    },
  },
  angleEveryFrame("knees-straight", "Knees stay straight", DOWN, "knee.flex", 10),
  angleEveryFrame("elbows-straight", "Elbows stay straight", DOWN, "elbow.flex", 10),
  {
    id: "slow",
    label: "Slow both ways",
    cue: DOWN,
    evaluate: (context) => {
      const { down, up } = halves(context);
      const fps = context.sequence.fps;
      return { pass: down.length / fps >= 3 && up.length / fps >= 3, measured: `down in ${(down.length / fps).toFixed(1)} s, up in ${(up.length / fps).toFixed(1)} s` };
    },
  },
  {
    id: "looks-ahead",
    label: "Chin untucked at the top",
    cue: "At the end of the ascent, untuck your chin and look straight ahead.",
    evaluate: (context) => {
      const neck = deg(context.angles[standFrame(context.sequence)]["neck.flex"]);
      return { pass: Math.abs(neck) <= 8, measured: `neck flexed ${neck.toFixed(0)}° standing` };
    },
  },
];

export const spec = composeExercise({
  id: "bodyweight-jefferson-curl",
  catalogId: "1ec5c6f170d880ba8e43cf305531982d",
  name: "Bodyweight Jefferson Curl",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const stand = {
      ...POSTURE_HINTS.standing,
      "hip.flex": 2,
      "knee.flex": 3,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
      "shoulder.elev": 12,
      "shoulder.plane": 90,
      "elbow.flex": 3,
      "forearm.pron": 80,
      "wrist.flex": 0,
    };
    const chin = { ...stand, "root.z": -0.02, "thoracic.flex": 30, "neck.flex": 38, "shoulder.elev": 30 };
    const curled = { ...chin, "root.z": -0.08, "root.pitch": 4, "hip.flex": 4, "lumbar.flex": 46, "shoulder.elev": 80 };
    const folded = { ...curled, "root.z": -0.15, "root.y": 0.93, "root.pitch": 48, "hip.flex": 48, "shoulder.elev": 138 };
    const spine = (lumbar: [number, number], thoracic: [number, number], neck: [number, number], hip: [number, number]): Goal[] => [
      angleWithin(body, "lumbar.flex", ...lumbar, 40),
      angleWithin(body, "thoracic.flex", ...thoracic, 40),
      angleWithin(body, "neck.flex", ...neck, 30),
      ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, ...hip, 40)),
    ];
    const armsHang = SIDES.map((side) => within(({ frame }) => armOffPlumb(body, frame, side), 0, 0.06, 200));
    const handsY = (frame: Frame) => -Math.min(anchorPoint(body, frame, "fingertips_L").y, anchorPoint(body, frame, "fingertips_R").y);
    const curledKey = (label: string) => ({
      hints: curled,
      goals: [...spine([42, 50], [27, 35], [32, 45], [-2, 8]), ...armsHang],
      duration: 1.2,
      hold: 0,
      progress: handsY,
      label,
    });
    const chinKey = (label: string, duration: number) => ({
      hints: chin,
      goals: [...spine([-2, 6], [25, 35], [30, 45], [-2, 6]), ...armsHang],
      duration,
      hold: 0,
      progress: handsY,
      label,
    });
    return {
      hints: { start: curled, end: folded },
      waypoints: [
        curledKey("Curl the lower back"),
        {
          hints: folded,
          goals: [
            ...spine([42, 50], [27, 35], [32, 45], [40, 60]),
            ...armsHang,
            within(({ frame }) => -handsY(frame), 0.005, 0.05, 200),
          ],
          duration: 1.3,
          hold: 0.6,
          progress: handsY,
          label: "Fold at the hips",
        },
        { ...curledKey("Hips back over the feet"), duration: 1.3 },
        chinKey("Uncurl the lower back", 1.2),
        {
          hints: stand,
          goals: [
            ...spine([-4, 4], [-4, 4], [-2, 6], [0, 6]),
            ...SIDES.map((side) => within(({ frame }) => anchorPoint(body, frame, `palm_${side}`).z - anchorPoint(body, frame, `thighFrontMid_${side}`).z, 0.03, 0.05, 300)),
          ],
          duration: 1.0,
          hold: 0.6,
          progress: handsY,
          label: STAND,
        },
        chinKey("Tuck the chin and round the upper back", 1.0),
      ],
      loopMode: "cycle",
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.1, 0, 140),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 1, 5, 60),
          angleWithin(body, `elbow_${side}.flex`, 0, 6, 60),
          angleWithin(body, `forearm_${side}.pron`, 60, 90, 20),
          angleWithin(body, `clavicle_${side}.prot`, -4, 8, 40),
          girdleRhythm(body, side),
          angleWithin(body, `wrist_${side}.flex`, -10, 10, 60),
          angleWithin(body, `wrist_${side}.dev`, -10, 10, 40),
          // The hands stay in front of the thighs, never into them.
          within(({ frame }) => anchorPoint(body, frame, `palm_${side}`).z - anchorPoint(body, frame, `thighFrontMid_${side}`).z, 0.03, 1, 300),
          keepAbove(body, `fingertips_${side}`, 0, 60),
          keepAbove(body, `knuckles_${side}`, 0, 60),
        ]),
        angleWithin(body, "neck.bend", -3, 3, 30),
        angleWithin(body, "neck.twist", -3, 3, 30),
        mirrored(body, 40),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: handsY,
      ground: "heel_L",
      grips: "relaxed",
      loads: [],
      support: { kind: "standing" },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${side} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
      ),
      checks,
      waivers: [
        {
          rule: "neck-off",
          reason: "Catalog: \"Tuck your chin to your chest and lower your hands toward the floor\" ... \"At the end of the ascent, untuck your chin and look straight ahead.\"",
        },
      ],
      cameraHint: { view: "Side", azimuthDeg: -75, elevationDeg: 12, zoom: 1.1 },
    };
  },
});
