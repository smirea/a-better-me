import { anchorPoint, SIDES } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { graspProp, holdGrasp } from "../grasp";
import { deg } from "../math";
import { carryPlumb, loadedTBell, propHandles, plyoBoxMachine } from "../machines";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, within } from "../solver";
import { platesBottom, TRAP_TOP } from "./_trap-pull";

const LOAD_KG = 22.7;
const BOX_TOP = 0.51;
/** Each box's centre off the midline: the 0.76 m long boxes leave a 44 cm gap for the plates to sink through. */
const BOX_X = 0.6;
const STANCE_X = 0.34;
const HEEL_Z = -0.1;
/** Hands side by side on the T handle. */
const HAND = 0.055;

/**
 * Stood on two boxes with the T-bell hanging between them, so the plates sink below the feet at the bottom. Two 10 kg
 * plates at most: 32 cm across, they fit the gap with 6 cm to spare each side.
 */
export const spec = composeExercise({
  id: "ukranian-deadlift",
  catalogId: "3015c6f170d8800e9031f437108c44ff",
  name: "Ukranian Deadlift",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => SIDES.map((side) => plyoBoxMachine({ height: BOX_TOP, pos: [side === "L" ? BOX_X : -BOX_X, 0, 0], idPrefix: `box_${side}` })),
  setup(body, ctx) {
    const handle = propHandles("prop-t-bell").grip;
    const loaded = loadedTBell("bell", LOAD_KG, { maxPlateKg: 10 });
    const grasps = [graspProp("L", "bell", handle, "hang"), graspProp("R", "bell", handle, "hang")];
    const place = (frame: Parameters<typeof carryPlumb>[1]) => carryPlumb(body, frame, loaded, grasps);
    const top = {
      ...TRAP_TOP,
      "root.y": POSTURE_HINTS.standing["root.y"] + BOX_TOP,
      "hip.abd": 24,
      "hip.rot": 30,
      "shoulder.elev": 20,
      "shoulder.plane": 75,
      "forearm.pron": 80,
    };
    const checks: FormCheck[] = [
      {
        id: "below-the-boxes",
        label: "Plates sink below the boxes",
        cue: "Lower the T-bell between the boxes until the plates pass below your feet.",
        evaluate: ({ frames, bottom }) => {
          const below = (BOX_TOP - platesBottom(loaded, place(frames[bottom]))) * 100;
          return { pass: below >= 3, measured: `plates ${below.toFixed(1)} cm below the box tops at the bottom` };
        },
      },
      {
        id: "lockout",
        label: "Stands fully upright",
        cue: "Stand fully upright with your hips and knees straight.",
        evaluate: ({ angles, top: t }) => {
          const knee = Math.max(deg(angles[t]["knee_L.flex"]), deg(angles[t]["knee_R.flex"]));
          const hip = Math.max(deg(angles[t]["hip_L.flex"]), deg(angles[t]["hip_R.flex"]));
          return { pass: knee <= 10 && hip <= 12, measured: `knees ${knee.toFixed(0)}°, hips ${hip.toFixed(0)}° at the top` };
        },
      },
      {
        id: "on-the-boxes",
        label: "Feet stay planted on the boxes",
        cue: "Keep your feet flat on the boxes.",
        evaluate: (context) =>
          everyFrame(context, (frame) => {
            let worst = 0;
            for (const side of SIDES)
              for (const part of ["heel", "ballIn", "ballOut", "toe"]) worst = Math.max(worst, Math.abs(anchorPoint(body, frame, `${part}_${side}`).y - BOX_TOP));
            return worst * 1000;
          }, 12, " mm off the boxes"),
      },
      checkNeutralNeck("Keep your neck neutral."),
      checkFlatBack("Keep your back flat as you sit down between the boxes.", 8),
    ];
    return {
      hints: {
        start: top,
        end: { ...top, "root.y": 0.62 + BOX_TOP, "root.z": -0.1, "root.pitch": 40, "hip.flex": 95, "hip.abd": 40, "hip.rot": 35, "knee.flex": 95, "ankle.dorsi": 22, "shoulder.elev": 40 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.6, BOX_TOP, 140),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { at: side === "L" ? HAND : -HAND, style: "overhand", weight: 80, align: 6, wrist: 1 }),
          angleWithin(body, `elbow_${side}.flex`, 2, 8, 60),
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - anchorPoint(body, frame, "pelvisFront").z, 0.08, 0.4, 100),
        ]),
        lockAngle(body, "lumbar.flex", -2, 30),
        lockAngle(body, "thoracic.flex", -2, 24),
        lockAngle(body, "neck.flex", 2, 8),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.flatMap((side) => [angleWithin(body, `hip_${side}.flex`, 0, 8, 60), angleWithin(body, `knee_${side}.flex`, 2, 8, 60)]),
        end: [within(({ frame }) => BOX_TOP - platesBottom(loaded, place(frame)), 0.04, 0.08, 300)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -(anchorPoint(body, frame, "grip_L").y + anchorPoint(body, frame, "grip_R").y) / 2,
      ground: "heel_L",
      props: loaded.props,
      propState: (frame) => loaded.states(place(frame)),
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
      support: { kind: "standing", bars: [["grip_L", "grip_R"]] },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          part: `box_${side}.box`,
        })),
      ),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -35, elevationDeg: 10 },
    };
  },
});
