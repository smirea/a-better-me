import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, sideSign, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { graspProp, keepGraspSpan, type Grasp } from "../grasp";
import { kettlebellProp, propHandles } from "../machines";
import { carryRigid } from "../machines/existing-equipment-props";
import { lockAngle, within, type Goal } from "../solver";
import { armHold, checkArmsHeld, type ArmHold } from "./_g16-ghd";

/**
 * A kettlebell held goblet-style to the chest by its horns (`carryRigid` tilts the bell with the fists so it stays
 * clear of the sternum and abdomen). Every weighted chest-hold variant in g16 lists kettlebell in the catalog; a
 * weight plate ran through the pad and thighs, and a 28 cm medicine ball sank into the chest and hip pad.
 */
const kb = kettlebellProp("kb");
const horns = propHandles("prop-kettlebell");
const grasps: Grasp[] = [graspProp("L", "kb", horns.horn_L), graspProp("R", "kb", horns.horn_R)];

const handsMid = (body: Body, frame: Frame) => anchorPoint(body, frame, "grip_L").add(anchorPoint(body, frame, "grip_R")).multiplyScalar(0.5);
const chestNormal = new Vector3();
/** How far the hands sit in front of the chest's skin along the thorax's forward axis, in metres. */
const handsOffChest = (body: Body, frame: Frame) => {
  chestNormal.set(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  return handsMid(body, frame).sub(anchorPoint(body, frame, "chestFront")).dot(chestNormal);
};

/** Each palm turned toward the other hand, as the bell's vertical horns need. */
export function palmsFacing(body: Body, weight: number): Goal {
  return ({ frame, push }) => {
    const across = frame.pos[body.index.wrist_R].clone().sub(frame.pos[body.index.wrist_L]).normalize();
    for (const side of SIDES) {
      const palm = new Vector3(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
      push(weight * (1 - palm.dot(across) * (side === "L" ? 1 : -1)));
    }
  };
}

export function chestKettlebell(body: Body, high = false) {
  const elev = high ? 82 : 58;
  const elbow = high ? 108 : 124;
  return {
    goals: [
      keepGraspSpan(body, grasps[0], grasps[1], kb, 300),
      within(({ frame }) => handsOffChest(body, frame), 0.07, 0.15, 150),
      palmsFacing(body, 200),
      ...SIDES.flatMap((s) => [
        lockAngle(body, `shoulder_${s}.elev`, elev, 60),
        lockAngle(body, `shoulder_${s}.plane`, 92, 50),
        lockAngle(body, `elbow_${s}.flex`, elbow, 60),
        lockAngle(body, `clavicle_${s}.elev`, clavicleRhythm(elev), 60),
        lockAngle(body, `clavicle_${s}.prot`, 0, 60),
        lockAngle(body, `forearm_${s}.pron`, 0, 30),
        lockAngle(body, `wrist_${s}.flex`, 0, 30),
        lockAngle(body, `wrist_${s}.dev`, 0, 30),
      ]),
    ] as Goal[],
    hints: { "shoulder.elev": elev, "shoulder.plane": 92, "shoulder.twist": 0, "elbow.flex": elbow, "forearm.pron": 0 },
    held: (cue: string): FormCheck[] => [
      {
        id: "weight-at-chest",
        label: "Weight held to the chest",
        cue,
        evaluate: (context) => everyFrame(context, (frame) => handsOffChest(context.body, frame) * 100, 18, " cm in front of the chest"),
      },
      checkArmsHeld(cue, 10),
    ],
    plan: {
      props: [kb],
      propState: (frame: Frame) => [carryRigid(body, frame, kb, grasps)],
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" as const }],
    },
    bars: [["grip_L", "grip_R"]] as [string, string][],
  };
}

export type ChestHold = ArmHold | "ball";

/** The arms as a spec spreads them: the catalog's empty-handed holds, or the kettlebell goblet-style at the chest. */
export function heldArms(body: Body, hold: ChestHold, high = false) {
  if (hold === "ball") {
    const k = chestKettlebell(body, high);
    return { goals: k.goals, hints: k.hints, checks: k.held, braces: [], bars: k.bars, plan: k.plan };
  }
  const a = armHold(body, hold);
  return {
    goals: a.goals,
    hints: a.hints,
    checks: (cue: string): FormCheck[] => [a.held(cue)],
    braces: a.braces,
    bars: [] as [string, string][],
    plan: { ...a.plan, grips: a.grips },
  };
}
