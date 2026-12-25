import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, CheckContext } from "../exercise";
import { graspProp } from "../grasp";
import { deg } from "../math";
import { loadedBarbell, powerRackMachine, propHandles, rackHeightsFor } from "../machines";
import { checkFlatBack, checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine } from "../solver";
import { hipKneeMomentRatio, trunkLeanAtBottom } from "./_squat";
import { thighAboveParallel, soleContacts } from "./_smith";
import { soleLift } from "./_dumbbells";
import { squatPose } from "./_specialty-squat";

const LOAD_KG = 60;
const BAR_R = 0.0145;
/** Shaft centre sits this far off the traps, just clear of the skin. */
const BAR_SEAT = BAR_R + 0.006;
/** Just outside the shoulders. Closer than this, the forearm can't both reach the shaft and run across it. */
const GRIP = 0.39;
/**
 * Elbows down, forearms up to a bar on the traps. Searched against the traps seat: the grip centre
 * lands on the shaft and the fingers stay within about 15° of it, clear of the shoulder and wrist stops.
 */
const ARM = {
  "clavicle.prot": -22,
  "clavicle.elev": -4,
  "shoulder.elev": 36,
  "shoulder.plane": -37,
  "shoulder.twist": -80,
  "elbow.flex": 140,
  "forearm.pron": 6,
  "wrist.flex": -70,
  "wrist.dev": -5,
} as const;
/**
 * Underside of the shaft once the rep is solved: standing, then the bottom.
 * `rackHeightsFor` puts the J-hook lips just under the standing bar and the safeties just under the bottom.
 */
const RACK = rackHeightsFor(1.45, 0.972);

function barOnBack(body: Body, frame: Frame) {
  const traps = anchorPoint(body, frame, "traps");
  const back = new Vector3(0, 0, -1).applyQuaternion(frame.rot[body.index.thoracic]);
  traps.addScaledVector(back, BAR_SEAT);
  return { pos: [traps.x, traps.y, traps.z] as [number, number, number], quat: [0, 0, 0, 1] as [number, number, number, number] };
}

function barGap(context: CheckContext, index: number): number {
  const frame = context.frames[index];
  const traps = anchorPoint(context.body, frame, "traps");
  const pos = context.sequence.propStates[index][0].pos;
  return Math.hypot(pos[0] - traps.x, pos[1] - traps.y, pos[2] - traps.z);
}

const checks: FormCheck[] = [
  {
    id: "upright-top",
    label: "Stands tall at the top",
    cue: "Stand upright by straightening your knees and hips.",
    evaluate: ({ angles, top }) => {
      const a = angles[top];
      const knee = Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"]));
      const hip = Math.max(deg(a["hip_L.flex"]), deg(a["hip_R.flex"]));
      return {
        pass: knee <= 12 && hip <= 18,
        measured: `knees ${knee.toFixed(0)}°, hips ${hip.toFixed(0)}° at the top`,
      };
    },
  },
  {
    id: "parallel",
    label: "Thighs reach parallel",
    cue: "Descend at least until the thighs are fairly close to being parallel to the ground.",
    evaluate: ({ body, frames, bottom }) => {
      const above = Math.max(
        ...SIDES.map((side) => thighAboveParallel(body, frames[bottom], side)),
      );
      return {
        pass: above <= 0.06,
        measured: `hip finishes ${(above * 100).toFixed(1)} cm above the knee`,
      };
    },
  },
  {
    id: "knees-over-toes",
    label: "Knees stay over the feet",
    cue: "Keep each knee aligned with the second or third toe, and avoid letting the knees cave inward.",
    evaluate: (context) =>
      everyFrame(context, (frame) => {
        let worst = 0;
        for (const side of SIDES) worst = Math.max(worst, Math.abs(kneeOffFootLine(context.body, frame, side)));
        return worst * 100;
      }, 4, " cm off the toe line"),
  },
  {
    id: "soles-planted",
    label: "Soles stay planted",
    cue: "Keep the entire sole of each foot firmly planted on the ground.",
    evaluate: (context) => everyFrame(context, (frame) => soleLift(context.body, frame), 12, " mm off the floor"),
  },
  {
    id: "bar-on-back",
    label: "Bar stays on the upper back",
    cue: "The bar should be securely resting on the muscles of your upper back, and you maintain this bar position throughout the set.",
    evaluate: (context) =>
      everyFrame(context, (_frame, _angles, index) => Math.abs(barGap(context, index) - BAR_SEAT) * 1000, 8, " mm off the traps"),
  },
];

export const spec = composeExercise({
  id: "barbell-back-squat",
  catalogId: "1a25c6f170d8803d8231d083fdd65458",
  name: "Barbell Back Squat",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => powerRackMachine({ ...RACK }),
  setup(body, ctx) {
    const handle = propHandles("prop-barbell").grip;
    const loaded = loadedBarbell("bar", LOAD_KG);
    const props = loaded.props;
    const grasps = [graspProp("L", "bar", handle), graspProp("R", "bar", handle)];
    return {
      ...squatPose(body, ctx.live, { arms: ARM, grasps, at: [GRIP, -GRIP], style: "overhand", minLean: 35 }),
      props,
      propState: (frame) => loaded.states(barOnBack(body, frame)),
      grasps,
      loads: [{ anchor: "traps", share: 1, grip: "hang" }],
      support: { kind: "standing" },
      required: soleContacts(),
      checks: [
        ...checks,
        // A high-bar squat's trunk sits 46 ± 5° above horizontal at the bottom (Fry et al., 1993).
        trunkLeanAtBottom("Let your torso naturally lean forward at your hips to maintain your balance, but avoid letting your lower back round or chest cave down.", 34, 53),
        hipKneeMomentRatio("Initiate the descent by starting to sit your buttocks back.", 0.85, 1.7),
        checkNeutralNeck(
          "Keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
        ),
        checkFlatBack(
          "Squat down while keeping your chest up and back flat. Avoid letting your lower back round or your chest cave down.",
          8,
        ),
      ],
      cameraHint: { view: "Angle", azimuthDeg: 25, elevationDeg: 15 },
    };
  },
});
