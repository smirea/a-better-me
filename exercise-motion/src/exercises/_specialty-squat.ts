import { Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { HandleSpec } from "../contracts";
import type { CheckContext, FormCheck } from "../exercise";
import type { PropState } from "../equipment";
import { graspProp, holdGrasp, type Grasp, type LiveProps } from "../grasp";
import { deg, type Vec3 } from "../math";
import { powerRackMachine, propHandles, type LoadedImplement } from "../machines";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, mirrored, within } from "../solver";
import { hipKneeMomentRatio, hipShoulderLean, trunkLeanAtBottom } from "./_squat";
import { thighAboveParallel } from "./_smith";

const STANCE_X = 0.24;
const HEEL_Z = -0.04;
const TOP_PITCH = 16;

export interface SpecialtySquatOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  loaded: LoadedImplement;
  glb: string;
  /**
   * Where the part of the bar that rests on the traps sits in the bar's frame, how far off the skin its centre is, and
   * how far that offset tips from straight back toward straight up, in degrees: a thin shaft sits in the shelf behind
   * the traps (0), a padded yoke on top of them.
   */
  seat: { at: Vec3; offset: number; upDeg?: number };
  /**
   * Whether the bar keeps level (a straight shaft on the traps, its drops hanging plumb below it) or turns with the
   * upper back (a yoke whose pad and handles ride the thorax).
   */
  turnsWithBack: boolean;
  handles: [string, string];
  /** Where along each handle the hand sits, for a handle long enough to choose. */
  at?: [number, number];
  style: "overhand" | "neutral";
  arms: Record<string, number>;
  rack: { hookY: number; safetyY: number };
  checks?: FormCheck[];
}

const seatWorld = new Vector3();

/** The bar's pose with the given point of it resting on the traps. */
function barOnTraps(body: Body, frame: Frame, o: SpecialtySquatOptions): PropState {
  const thorax = frame.rot[body.index.thoracic];
  const quat = o.turnsWithBack ? thorax.clone() : new Quaternion();
  const tip = ((o.seat.upDeg ?? 0) * Math.PI) / 180;
  const away = new Vector3(0, Math.sin(tip), -Math.cos(tip)).applyQuaternion(thorax);
  anchorPoint(body, frame, "traps", seatWorld).addScaledVector(away, o.seat.offset);
  const pos = seatWorld.sub(new Vector3(...o.seat.at).applyQuaternion(quat));
  return { pos: [pos.x, pos.y, pos.z], quat: [quat.x, quat.y, quat.z, quat.w] };
}

/**
 * The back squat's pose and solver goals, shared with `barbell-back-squat.ts`. Standing, the torso tips forward far
 * enough to carry the bar over the base of the spine: bolt upright, a bar on the traps sits behind the spine and the
 * abdominals have to hold the lifter from folding backward. The rep ends where the cue says it may: thighs "fairly
 * close to parallel", the hip within a few centimetres above the knee or just below it, the trunk leaning at least
 * `minLean` degrees.
 */
export function squatPose(
  body: Body,
  live: LiveProps | undefined,
  o: { arms: Record<string, number>; grasps: Grasp[]; at?: [number, number]; style: "overhand" | "neutral"; minLean: number },
) {
  const tall = {
    ...POSTURE_HINTS.standing,
    "root.pitch": TOP_PITCH,
    "hip.flex": TOP_PITCH - 1,
    "hip.abd": 16,
    "hip.rot": 8,
    "knee.flex": 6,
    "ankle.dorsi": 4,
    "lumbar.flex": -4,
    "thoracic.flex": -4,
    "neck.flex": 0,
    ...o.arms,
  };
  return {
    hints: {
      start: tall,
      end: {
        ...tall,
        "root.y": 0.5,
        "root.z": -0.06,
        "root.pitch": 42,
        "hip.flex": 124,
        "hip.abd": 28,
        "hip.rot": 20,
        "knee.flex": 124,
        "ankle.dorsi": 28,
      },
    },
    goals: [
      ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.52, 0, 140),
      mirrored(body, 40),
      ...SIDES.flatMap((side) => {
        const i = side === "L" ? 0 : 1;
        return [
          ...holdGrasp(body, o.grasps[i], live, { at: o.at?.[i], style: o.style, weight: 80, align: o.style === "neutral" ? 8 : 3 }),
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
        ];
      }),
      lockAngle(body, "lumbar.flex", -4, 60),
      lockAngle(body, "thoracic.flex", -4, 60),
      lockAngle(body, "neck.flex", 0, 8),
    ],
    effort: true,
    keyGoals: {
      start: [lockAngle(body, "knee_L.flex", 6, 60), lockAngle(body, "knee_R.flex", 6, 60)],
      end: [
        ...SIDES.map((side) => within(({ frame }) => thighAboveParallel(body, frame, side), -0.02, 0.04, 300)),
        within(({ frame }) => hipShoulderLean(body, frame), o.minLean, 50, 30),
      ],
    },
    stiffness: { default: 0.3, root: 0.3 },
    progress: (frame: Frame) => -frame.pos[body.index.hip_L].y,
    ground: "heel_L",
  };
}

/** A back squat in the power rack with a specialty bar on the traps, as `barbell-back-squat.ts` sets it up. */
export function specialtySquat(o: SpecialtySquatOptions) {
  const seatGap = (context: CheckContext, index: number) => {
    const placed = barOnTraps(context.body, context.frames[index], o).pos;
    const pos = context.sequence.propStates[index][0].pos;
    return Math.hypot(pos[0] - placed[0], pos[1] - placed[1], pos[2] - placed[2]);
  };
  const checks: FormCheck[] = [
    {
      id: "upright-top",
      label: "Stands tall at the top",
      cue: "Reverse the movement by driving through the ground while extending (straightening) your knees and hips to stand upright.",
      evaluate: ({ angles, top }) => {
        const knee = Math.max(deg(angles[top]["knee_L.flex"]), deg(angles[top]["knee_R.flex"]));
        const hip = Math.max(deg(angles[top]["hip_L.flex"]), deg(angles[top]["hip_R.flex"]));
        return { pass: knee <= 12 && hip <= 18, measured: `knees ${knee.toFixed(0)}°, hips ${hip.toFixed(0)}° at the top` };
      },
    },
    {
      id: "parallel",
      label: "Thighs reach parallel",
      cue: "People can often descend at least until their thighs are fairly close to being parallel to the ground.",
      evaluate: ({ body, frames, bottom }) => {
        const above = Math.max(...SIDES.map((side) => thighAboveParallel(body, frames[bottom], side)));
        return { pass: above <= 0.06, measured: `hip finishes ${(above * 100).toFixed(1)} cm above the knee` };
      },
    },
    {
      id: "knees-over-toes",
      label: "Knees stay over the feet",
      cue: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(context.body, frame, side)))) * 100, 4, " cm off the toe line"),
    },
    {
      id: "bar-on-back",
      label: "Bar stays on the upper back",
      cue: "Keep the bar snugly on your upper back throughout your set.",
      evaluate: (context) => everyFrame(context, (_frame, _angles, index) => seatGap(context, index) * 1000, 8, " mm off the traps"),
    },
    trunkLeanAtBottom("Let your torso naturally lean forward at your hips to maintain your balance, but avoid letting your lower back round or chest cave down.", 30, 53),
    hipKneeMomentRatio("Initiate the descent by starting to sit your buttocks back.", 0.8, 1.7),
    checkNeutralNeck("Throughout your set, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright."),
    checkFlatBack("Progressively bend at your knees and hips to squat down in a controlled manner while keeping your chest up and back flat.", 8),
    ...(o.checks ?? []),
  ];
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "total",
    machines: () => powerRackMachine(o.rack),
    setup(body, ctx) {
      const handles = propHandles(o.glb);
      const handle = (k: string): HandleSpec => {
        const h = handles[k];
        if (!h) throw new Error(`${o.glb} has no handle ${k}`);
        return h;
      };
      const grasps = [graspProp("L", "bar", handle(o.handles[0])), graspProp("R", "bar", handle(o.handles[1]))];
      return {
        ...squatPose(body, ctx.live, { arms: o.arms, grasps, at: o.at, style: o.style, minLean: 32 }),
        props: o.loaded.props,
        propState: (frame) => o.loaded.states(barOnTraps(body, frame, o)),
        grasps,
        loads: [{ anchor: "traps", share: 1, grip: "hang" }],
        support: { kind: "standing" },
        required: SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            surfaceY: 0,
          })),
        ),
        checks,
        cameraHint: { view: "Angle", azimuthDeg: 25, elevationDeg: 15 },
      };
    },
  });
}
