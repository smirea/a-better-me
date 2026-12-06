import { Quaternion, Vector3 } from "three";
import { anchorPoint, fk, makePose, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, LoadAttachment } from "../exercise";
import { holdGrasp } from "../grasp";
import { leverAngle } from "../lever-force";
import { deg, type Vec3 } from "../math";
import { standingCalfMachine } from "../machines";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { angleWithin, lockAngle, mirrored, pin, within, type Goal } from "../solver";

const LOAD_KG = 90;
/** Balls of the feet this far either side of the midline: hip width. */
const STANCE_X = 0.1;
const TOE_OUT = 0.12;

const still = standingCalfMachine();
const pivot = still.pivots!.lever;
const block = still.footplates!.block.surface;
const blockTop = block.origin[1];
const yoke = { L: still.surfaces!.yoke_L, R: still.surfaces!.yoke_R };
/** The trap and deltoid skin stands this far above the `shoulderTop` anchors, so the pads bear on it there. */
const SKIN_ABOVE_SHOULDER_TOP = 0.02;
/** Where the `shoulderTop` anchors sit under the yoke at bind, midway between them. */
const yokeBind: Vec3 = [0, yoke.L.origin[1] - SKIN_ABOVE_SHOULDER_TOP, yoke.L.origin[2]];

const shoulders = (body: Body, frame: Frame): Vec3 => {
  const l = anchorPoint(body, frame, "shoulderTop_L");
  const r = anchorPoint(body, frame, "shoulderTop_R");
  return [0, (l.y + r.y) / 2, (l.z + r.z) / 2];
};

/** How far the trunk tilts off vertical, in degrees, either way. */
function trunkTilt(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, up.y)));
}

/**
 * Stands a foot with its toe joint over the block's edge and the toes flat on the block, at `ball` under the joint,
 * so the heel rises and drops as the foot rolls about the metatarsal heads. `plantFootOnEdge` pins the sole under
 * them instead, which lifts as the heel rises, and the solve between the keys then settles the heel back down.
 */
function rollOverEdge(body: Body, side: Side, ball: Vector3, yaw: number, weight: number): Goal[] {
  const rest = fk(body, makePose(body, {}));
  const sole = anchorPoint(body, rest, `forefoot_${side}`);
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), sideSign(side) * yaw);
  const place = (at: Vector3) => at.clone().sub(sole).applyQuaternion(turn).add(ball);
  const joint = place(rest.pos[body.index[`toes_${side}`]]);
  const toe = place(anchorPoint(body, rest, `toe_${side}`));
  const tip = place(anchorPoint(body, rest, `toeTip_${side}`));
  return [pin(body, `toes_${side}`, () => joint, weight), pin(body, `toe_${side}`, () => toe, weight * 0.6), pin(body, `toeTip_${side}`, () => tip, weight * 0.6)];
}

const heelBelowBlock = (body: Body, frame: Frame, side: Side) => blockTop - anchorPoint(body, frame, `heel_${side}`).y;

const cues = {
  upright: "Straighten your knees to stand fully upright, lifting the shoulder pads up with your shoulders.",
  stretch: "Lower your heels as far as you can below the balls of your feet to stretch your calves.",
  raise: "Raise your heels fully upward by pushing through the balls of your feet as high upward as your ankle mobility permits.",
  still: "The rest of your body should remain stationary throughout your set.",
  balls: "Keep the balls of your feet firmly planted on the foot platform throughout your set.",
  lower: "Lower your heels in a slow and controlled manner until you feel a stretch in your calves.",
};

const checks: FormCheck[] = [
  {
    id: "upright",
    label: "Knees straight under the yoke",
    cue: cues.upright,
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 6, "° of knee bend"),
  },
  {
    id: "trunk-upright",
    label: "Trunk stays upright",
    cue: cues.upright,
    evaluate: (context) => everyFrame(context, (frame) => trunkTilt(context.body, frame), 8, "° of trunk tilt"),
  },
  {
    id: "stretch",
    label: "Heels drop below the block",
    cue: cues.stretch,
    evaluate: ({ body, frames, angles, top }) => {
      const drop = Math.min(...SIDES.map((s) => heelBelowBlock(body, frames[top], s))) * 100;
      const dorsi = Math.min(deg(angles[top]["ankle_L.dorsi"]), deg(angles[top]["ankle_R.dorsi"]));
      return { pass: drop >= 3.5 && dorsi >= 18, measured: `heels ${drop.toFixed(1)} cm below the block, ankles ${dorsi.toFixed(0)}° dorsiflexed` };
    },
  },
  {
    id: "full-raise",
    label: "Heels rise through the ankles' range",
    cue: cues.raise,
    evaluate: ({ angles, bottom }) => {
      const plantar = -Math.max(deg(angles[bottom]["ankle_L.dorsi"]), deg(angles[bottom]["ankle_R.dorsi"]));
      return { pass: plantar >= 34, measured: `ankles plantarflex ${plantar.toFixed(0)}° at the top` };
    },
  },
  {
    id: "body-rise",
    label: "The body rises with the yoke",
    cue: cues.raise,
    evaluate: ({ body, frames, top, bottom }) => {
      const rise = (shoulders(body, frames[bottom])[1] - shoulders(body, frames[top])[1]) * 100;
      return { pass: rise >= 11, measured: `shoulders rise ${rise.toFixed(1)} cm` };
    },
  },
  {
    id: "still-body",
    label: "Only the ankles move",
    cue: cues.still,
    evaluate: ({ angles, top, bottom }) => {
      const change = Math.max(...["hip_L.flex", "hip_R.flex", "knee_L.flex", "knee_R.flex"].map((k) => Math.abs(deg(angles[bottom][k]) - deg(angles[top][k]))));
      return { pass: change <= 5, measured: `hips and knees change ${change.toFixed(1)}° bottom to top` };
    },
  },
  {
    id: "balls-on-block",
    label: "Balls of the feet stay on the block",
    cue: cues.balls,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.flatMap((s) => ["ballIn", "ballOut"].map((a) => Math.abs(anchorPoint(context.body, frame, `${a}_${s}`).y - blockTop)))) * 1000,
        15,
        " mm off the block",
      ),
  },
  checkControlledLowering(cues.lower, "toEnd"),
];

export const spec = composeExercise({
  id: "standing-machine-calf-raise",
  catalogId: "1a15c6f170d880518057cd4d484cbecb",
  name: "Standing Machine Calf Raise",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  // The yoke rides the shoulders: the lever turns as far as carries the pads' bind point to where the shoulders are.
  machines: (body) =>
    standingCalfMachine({ drive: (frame) => ({ raiseDeg: deg(leverAngle(pivot.origin, pivot.axis, yokeBind, shoulders(body, frame))) }) }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const arms = {
      "shoulder.elev": 30,
      "shoulder.plane": 60,
      "shoulder.twist": 0,
      "elbow.flex": 130,
      "forearm.pron": 0,
    };
    const bottom = {
      "root.y": blockTop + 0.88,
      "root.z": 0.0,
      "root.pitch": 0,
      "hip.flex": 0,
      "hip.abd": 3,
      "hip.rot": 6,
      "knee.flex": 2,
      "ankle.dorsi": 22,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
      ...arms,
    };
    // The stack resists with a constant moment about the yoke's axle; the arm falls back by turning negatively.
    const loads: LoadAttachment[] = SIDES.map((side) => ({
      anchor: `shoulderTop_${side}`,
      share: 0.5,
      grip: "rest",
      lever: { pivot: pivot.origin, axis: pivot.axis.map((v) => -v) as Vec3 },
    }));
    return {
      hints: {
        start: bottom,
        end: { ...bottom, "root.y": blockTop + 1.01, "root.z": 0.04, "ankle.dorsi": -38, "toes.ext": 40 },
      },
      goals: [
        ...SIDES.flatMap((side) => [
          ...rollOverEdge(body, side, new Vector3(sideSign(side) * STANCE_X, blockTop, block.origin[2] - 0.11), TOE_OUT, 200),
          angleWithin(body, `knee_${side}.flex`, 0, 5, 80),
          angleWithin(body, `hip_${side}.flex`, -2, 4, 60),
          // The shoulders stay under their pads, which only move up and down with the lever.
          within(({ frame }) => anchorPoint(body, frame, `shoulderTop_${side}`).z - yoke[side].origin[2], -0.03, 0.03, 120),
          // The elbows hang under the grips rather than flaring back behind the yoke.
          within(({ frame }) => frame.pos[body.index[`shoulder_${side}`]].y - frame.pos[body.index[`elbow_${side}`]].y, 0.15, 1, 100),
          within(({ frame }) => frame.pos[body.index[`elbow_${side}`]].z - frame.pos[body.index[`shoulder_${side}`]].z, -0.04, 1, 100),
        ]),
        // The grips point forward at shoulder height, held palms in with the forearms up and the thumbs back toward the
        // lifter; a "neutral" style would turn the thumbs forward.
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 300 })),
        mirrored(body, 40),
        within(({ frame }) => trunkTilt(body, frame), 0, 6, 60),
        lockAngle(body, "lumbar.flex", 0, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      keyGoals: {
        start: [
          within(({ frame }) => shoulders(body, frame)[1] - yokeBind[1], -0.006, 0.006, 400),
          ...SIDES.map((side) => angleWithin(body, `ankle_${side}.dorsi`, 20, 24, 80)),
        ],
        end: SIDES.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -40, -36, 80)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      progress: (frame) => anchorPoint(body, frame, "heel_L").y,
      ground: "forefoot_L",
      props: [],
      propState: () => [],
      grasps,
      loads,
      // The solver sees the machine at rest, yoke at the stretch; the drive carries it up with the shoulders, so it must
      // not stop them rising. The drawn-mesh check still measures the yoke where the drive puts it.
      contacts: {
        "standing-calf.yoke_pad_": { girdle: 0.2, neck: 0.2, head: 0.2, chest: 0.2, upperarm_L: 0.2, upperarm_R: 0.2 },
        "standing-calf.grip_": { hand_L: 0.2, hand_R: 0.2, forearm_L: 0.2, forearm_R: 0.2 },
      },
      support: {
        kind: "standing",
        contacts: SIDES.map((side) => ({ kind: "rest" as const, anchors: ["ballIn", "ballOut", "forefoot", "toe"].map((p) => `${p}_${side}`) })),
        // The yoke presses the shoulder girdle down; the pads carry it there rather than the traps holding it up.
        passive: ["clavicle"],
      },
      required: SIDES.flatMap((side) => (["forefoot", "toe"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: "standing-calf.block" }))),
      checks,
      phaseLabels: ["Raise", "Top", "Lower", "Stretch"],
      cameraHint: { view: "Side", azimuthDeg: 60, elevationDeg: 10 },
    };
  },
});
