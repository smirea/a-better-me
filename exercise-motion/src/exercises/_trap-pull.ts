import { Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { HandleSpec } from "../contracts";
import type { PropState } from "../equipment";
import type { FormCheck } from "../exercise";
import { graspProp, holdGrasp } from "../grasp";
import { deg } from "../math";
import { carryPlumb, PULL_BLOCK_HEIGHT, propHandles, pullBlockStack, type LoadedImplement } from "../machines";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, within } from "../solver";

const STANCE_X = 0.14;
/** Heels this far behind the handles' centres, so the handles hang over the middle of the feet. */
const HEEL_Z = -0.1;

export interface TrapPullOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  loaded: LoadedImplement;
  glb: string;
  handles: [string, string];
  /**
   * Held by its low handles with the high ones turned down, as a two-sided bar is used: each hand takes the handle on
   * the far side of the bar's frame, and `carryProp` turns the bar over about its long axis to put it in the hand.
   */
  turnedOver?: boolean;
  /** Blocks stacked under each side's plates at the bottom; none pulls from the floor. */
  blocks: number;
  hints: { start: Record<string, number>; end: Record<string, number> };
  checks?: FormCheck[];
}

const centre = new Vector3();

/** The lowest point of any plate's rim: what rests on the floor or the blocks at the bottom. */
export function platesBottom(loaded: LoadedImplement, state: PropState): number {
  const q = new Quaternion(...state.quat);
  let low = Infinity;
  for (const { plate, centre: c } of loaded.plates) {
    centre.set(...c).applyQuaternion(q);
    low = Math.min(low, state.pos[1] + centre.y - plate.radius);
  }
  return low;
}

/** A trap bar pulled from the floor or from blocks, handles held palms in, as the catalog's trap bar deadlifts set up. */
export function trapPull(o: TrapPullOptions) {
  const restY = o.blocks * PULL_BLOCK_HEIGHT;
  const plateX = Math.max(...o.loaded.plates.map((p) => Math.abs(p.centre[0])));
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "total",
    machines: o.blocks
      ? () => SIDES.flatMap((side) => pullBlockStack(o.blocks, { pos: [side === "L" ? plateX : -plateX, 0, 0], idPrefix: `blocks_${side}` }))
      : undefined,
    setup(body, ctx) {
      const handles = propHandles(o.glb);
      const handle = (k: string): HandleSpec => {
        const h = handles[k];
        if (!h) throw new Error(`${o.glb} has no handle ${k}`);
        return h;
      };
      const [left, right] = o.turnedOver ? [o.handles[1], o.handles[0]] : o.handles;
      const grasps = [graspProp("L", "bar", handle(left), "neutral"), graspProp("R", "bar", handle(right), "neutral")];
      const place = (frame: Frame) => carryPlumb(body, frame, o.loaded, grasps);
      const checks: FormCheck[] = [
        {
          id: "plates-down",
          label: o.blocks ? "Plates return to the blocks" : "Plates return to the floor",
          cue: o.blocks
            ? "Reverse the movement by hinging at your hips while bending your knees to lower the bar until the plates have returned to resting on the blocks."
            : "Reverse the movement by hinging at your hips while bending your knees to lower the bar until the plates have returned to resting on the ground.",
          evaluate: ({ frames, bottom }) => {
            const gap = (platesBottom(o.loaded, place(frames[bottom])) - restY) * 100;
            return { pass: gap >= -0.5 && gap <= 1.5, measured: `plates ${gap.toFixed(1)} cm off their rest at the bottom` };
          },
        },
        {
          id: "lockout",
          label: "Stands fully upright",
          cue: "Continue extending your hips and knees until you are standing fully upright with your chest up and shoulders back.",
          evaluate: ({ angles, top }) => {
            const knee = Math.max(deg(angles[top]["knee_L.flex"]), deg(angles[top]["knee_R.flex"]));
            const hip = Math.max(deg(angles[top]["hip_L.flex"]), deg(angles[top]["hip_R.flex"]));
            return { pass: knee <= 10 && hip <= 12, measured: `knees ${knee.toFixed(0)}°, hips ${hip.toFixed(0)}° at the top` };
          },
        },
        {
          id: "elbows-straight",
          label: "Elbows stay straight",
          cue: "With your elbows fully straightened, firmly grasp the center of the handles with your palms facing in toward each other.",
          evaluate: (context) =>
            everyFrame(context, (_, angles) => Math.max(deg(angles["elbow_L.flex"]), deg(angles["elbow_R.flex"])), 12, "° of elbow bend"),
        },
        {
          id: "soles-planted",
          label: "Feet stay planted",
          cue: "Start pressing the middle of your feet into the ground.",
          evaluate: (context) =>
            everyFrame(context, (frame) => {
              let worst = 0;
              for (const side of SIDES) {
                for (const part of ["heel", "ballIn", "ballOut", "toe"]) {
                  worst = Math.max(worst, Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y));
                }
              }
              return worst * 1000;
            }, 12, " mm off the floor"),
        },
        checkNeutralNeck("Throughout this exercise, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright."),
        checkFlatBack("Prioritize keeping your chest up, lower back flat, and your core braced throughout the entire exercise.", 8),
        ...(o.checks ?? []),
      ];
      return {
        hints: o.hints,
        goals: [
          ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.15, 0, 140),
          mirrored(body, 40),
          ...SIDES.flatMap((side) => [
            ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { style: "neutral", weight: 80, align: 6, wrist: 1 }),
            angleWithin(body, `elbow_${side}.flex`, 2, 8, 60),
            within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
          ]),
          lockAngle(body, "lumbar.flex", -2, 30),
          lockAngle(body, "thoracic.flex", -2, 24),
          lockAngle(body, "neck.flex", 2, 8),
        ],
        effort: true,
        keyGoals: {
          start: SIDES.flatMap((side) => [angleWithin(body, `hip_${side}.flex`, 0, 8, 60), angleWithin(body, `knee_${side}.flex`, 2, 8, 60)]),
          end: [within(({ frame }) => platesBottom(o.loaded, place(frame)) - restY, 0.001, 0.008, 400)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -(anchorPoint(body, frame, "grip_L").y + anchorPoint(body, frame, "grip_R").y) / 2,
        ground: "heel_L",
        props: o.loaded.props,
        propState: (frame) => o.loaded.states(place(frame)),
        grasps,
        loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
        support: { kind: "standing", bars: [["grip_L", "grip_R"]] },
        required: SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            surfaceY: 0,
          })),
        ),
        checks,
        cameraHint: { view: "Angle", azimuthDeg: -50, elevationDeg: 12 },
      };
    },
  });
}

const stand = POSTURE_HINTS.standing;

/** Standing tall with the arms hanging at the sides, palms in. */
export const TRAP_TOP = {
  ...stand,
  "root.pitch": 2,
  "hip.flex": 2,
  "hip.abd": 6,
  "knee.flex": 4,
  "clavicle.prot": 0,
  "clavicle.elev": -4,
  "shoulder.elev": 12,
  "shoulder.plane": 20,
  "shoulder.twist": 0,
  "elbow.flex": 4,
  "forearm.pron": 0,
  "wrist.flex": 0,
  "wrist.dev": 0,
  "lumbar.flex": -2,
  "thoracic.flex": -2,
  "neck.flex": 0,
};
