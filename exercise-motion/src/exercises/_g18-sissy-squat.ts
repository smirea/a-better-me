import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type Contact, type FormCheck } from "../exercise";
import { graspProp, keepGraspSpan, type Grasp } from "../grasp";
import { deg } from "../math";
import { kettlebellProp, machineSpec, propHandles, sissySquatMachine } from "../machines";
import { carryRigid } from "../machines/existing-equipment-props";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, plantFootFlat, within, type Goal } from "../solver";

/** Ankles this far either side of the midline: hip width, under the foot rollers. */
const STANCE_X = 0.1;
/** The heel's anchor sits this far behind the ankle joint. */
const HEEL_BEHIND_ANKLE = 0.05;

const machine = sissySquatMachine();
const deck = machine.footplates!.deck;
const deckY = deck.surface.origin[1];
const pad = machine.surfaces!.calf_pad;
const padPoint = new Vector3(...pad.origin);
const padNormal = new Vector3(...pad.normal);
const ankleZ = machineSpec("sissy-squat").params.ankleZ as number;

/**
 * The fullest point of the upper calf, measured on the posed skin with the shins locked in the machine: 12.5 cm below
 * the knee and 11 cm behind it, well behind `shinBack`, so it is what meets the pad's top half.
 */
const CALF_BELLY = new Vector3(0, -0.125, -0.111);

/** How far the back of a calf stands off the pad's face, in metres; negative is pressed into it. */
function calfOffPad(body: Body, frame: Frame, side: Side): number {
  return worldPoint(frame, body.index[`knee_${side}`], CALF_BELLY).sub(padPoint).dot(padNormal);
}

/** How far the torso leans off vertical, in degrees, positive forward. */
function torsoLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

/** How far a shin tips off vertical, in degrees, positive with the knee ahead of the ankle. */
function shinTilt(body: Body, frame: Frame, side: Side): number {
  const knee = frame.pos[body.index[`knee_${side}`]];
  const ankle = frame.pos[body.index[`ankle_${side}`]];
  return deg(Math.atan2(knee.z - ankle.z, knee.y - ankle.y));
}

/** The thigh's hip above its knee, in metres; zero is parallel to the floor. */
const thighAboveParallel = (body: Body, frame: Frame) => frame.pos[body.index.hip_L].y - frame.pos[body.index.knee_L].y;

const cues = {
  pad: "While keeping your torso in a vertical position and your calves in contact with the leg pad, bend at your knees and hips to squat down in a controlled manner until your thighs are approximately parallel to the ground or somewhat below this point.",
  soles: "Keep the soles of your feet fully in contact with the foot plate.",
  knees: "Keep your knees aligned with your feet rather than letting either knee cave inward relative to that side’s foot.",
  depth: "When your thighs are parallel to the ground, your knees and hips should be bent by approximately 90 degrees (as demonstrated by the angle between your thighs and trunk for your hips and the angle between your shins and thighs for your knees).",
  top: "Reverse the movement by pressing through the foot plate to squat up as you extend (straighten) your knees and hips until you have returned to the starting position with your torso fully lifted up and your knees straightened.",
};

/** What the hands do: held out in front, or a kettlebell by its horns at the chest (the goblet position). */
export type SissyHold = "arms-forward" | "goblet";

const kb = kettlebellProp("kb");
const horns = propHandles("prop-kettlebell");
const gobletGrasps: Grasp[] = [graspProp("L", "kb", horns.horn_L), graspProp("R", "kb", horns.horn_R)];

const hands = (body: Body, frame: Frame) => anchorPoint(body, frame, "grip_L").add(anchorPoint(body, frame, "grip_R")).multiplyScalar(0.5);

/** Each palm turned toward the other hand, as the bell's vertical horns need. */
function palmsFacing(body: Body, weight: number): Goal {
  return ({ frame, push }) => {
    const across = frame.pos[body.index.wrist_R].clone().sub(frame.pos[body.index.wrist_L]).normalize();
    for (const side of SIDES) {
      const palm = new Vector3(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
      push(weight * (1 - palm.dot(across) * (side === "L" ? 1 : -1)));
    }
  };
}

/** How far the hands sit in front of the chest's skin, in metres. */
const handsOffChest = (body: Body, frame: Frame) => hands(body, frame).z - anchorPoint(body, frame, "chestFront").z;

function holdChecks(hold: SissyHold): FormCheck[] {
  if (hold === "arms-forward") {
    return [
      {
        id: "arms-forward",
        label: "Arms held out in front",
        cue: "Stand fully upright and place your arms in your preferred position, which may be crossed in front of your chest or held outstretched in front of you parallel to the ground.",
        evaluate: (context) =>
          everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`shoulder_${s}.elev`]) - 90))), 15, "° off level"),
      },
    ];
  }
  return [
    {
      id: "weight-at-chest",
      label: "Weight held close to the chest",
      cue: "Squat or hinge down to pick up the weight and hold it with both hands right next to your chest with bent elbows as your upper arms are slightly in front of your sides (i.e., in the goblet position).",
      evaluate: (context) => everyFrame(context, (frame) => handsOffChest(context.body, frame) * 100, 16, " cm in front of the chest"),
    },
  ];
}

export interface SissySquatOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  hold: SissyHold;
  /** The cue that keeps the shoulders over the hips, worded for each hold. */
  upright: string;
}

export function sissySquat(o: SissySquatOptions) {
  const goblet = o.hold === "goblet";
  const grasps = goblet ? gobletGrasps : [];
  const checks: FormCheck[] = [
    {
      id: "calves-on-pad",
      label: "Calves stay on the pad",
      cue: cues.pad,
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...SIDES.map((s) => calfOffPad(context.body, frame, s))) * 100, 1.5, " cm off the pad"),
    },
    {
      id: "soles-down",
      label: "Soles stay on the foot plate",
      cue: cues.soles,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...SIDES.flatMap((s) => ["heel", "ballIn", "ballOut"].map((a) => Math.abs(anchorPoint(context.body, frame, `${a}_${s}`).y - deckY)))) * 1000,
          10,
          " mm off the deck",
        ),
    },
    {
      id: "torso-vertical",
      label: "Torso stays vertical",
      cue: o.upright,
      evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 12, "° off vertical"),
    },
    {
      id: "knees-over-feet",
      label: "Knees stay over the feet",
      cue: cues.knees,
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(context.body, frame, s)))) * 100, 4, " cm off the foot line"),
    },
    {
      id: "thighs-parallel",
      label: "Thighs reach parallel",
      cue: cues.depth,
      evaluate: ({ body, frames, angles, bottom }) => {
        const above = thighAboveParallel(body, frames[bottom]) * 100;
        const knee = deg(angles[bottom]["knee_L.flex"]);
        return { pass: above <= 5 && knee >= 80, measured: `hip ${above.toFixed(1)} cm above the knee, knee ${knee.toFixed(0)}° at the bottom` };
      },
    },
    {
      id: "stands-tall",
      label: "Knees straight at the top",
      cue: cues.top,
      evaluate: ({ angles, top }) => {
        const knee = Math.max(deg(angles[top]["knee_L.flex"]), deg(angles[top]["knee_R.flex"]));
        return { pass: knee <= 10, measured: `knees bent ${knee.toFixed(0)}° at the top` };
      },
    },
    ...holdChecks(o.hold),
    checkControlledLowering(cues.pad, "toStart"),
  ];
  const armGoals = (body: Body): Goal[] =>
    goblet
      ? [
          keepGraspSpan(body, gobletGrasps[0], gobletGrasps[1], kb, 300),
          // "Right next to your chest": the bell clears the sternum.
          within(({ frame }) => handsOffChest(body, frame), 0.06, 0.15, 100),
          palmsFacing(body, 200),
          // The kettlebell hammer curl's top, held still: the bell tilts with the fists, so the horns lie in the closed
          // fingers. Left as windows, the arms flicked between poses that each met them, and the shoulders shrugged.
          ...SIDES.flatMap((s) => [
            // "Your upper arms are slightly in front of your sides".
            lockAngle(body, `shoulder_${s}.elev`, 28, 60),
            lockAngle(body, `shoulder_${s}.plane`, 70, 40),
            lockAngle(body, `elbow_${s}.flex`, 128, 60),
            lockAngle(body, `clavicle_${s}.elev`, 0, 60),
            lockAngle(body, `clavicle_${s}.prot`, 0, 60),
            lockAngle(body, `forearm_${s}.pron`, 0, 30),
            lockAngle(body, `wrist_${s}.flex`, 0, 30),
            lockAngle(body, `wrist_${s}.dev`, 0, 30),
          ]),
        ]
      : SIDES.flatMap((s) => [angleWithin(body, `shoulder_${s}.elev`, 82, 95, 40), angleWithin(body, `elbow_${s}.flex`, 0, 10, 40)]);
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    machines: machine,
    setup(body) {
      const arms = goblet
        ? { "shoulder.elev": 28, "shoulder.plane": 70, "shoulder.twist": 0, "elbow.flex": 128, "forearm.pron": 0 }
        : { "shoulder.elev": 88, "shoulder.plane": 88, "shoulder.twist": 0, "elbow.flex": 4, "forearm.pron": 80 };
      const tall = {
        ...POSTURE_HINTS.standing,
        ...arms,
        "root.y": deckY + 0.947,
        "root.z": ankleZ - 0.02,
        "hip.abd": 2,
        "hip.rot": 0,
        "knee.flex": 2,
        "ankle.dorsi": 0,
      };
      const contacts: Contact[] = [
        footContact("L"),
        footContact("R"),
        { kind: "rest", anchors: ["shinBack_L", "shinBack_R"], normal: pad.normal as [number, number, number] },
        { kind: "rest", anchors: ["instep_L", "instep_R"], normal: [0, -1, 0] },
      ];
      return {
        hints: {
          start: tall,
          end: { ...tall, "root.y": deckY + 0.55, "root.z": ankleZ - 0.42, "hip.flex": 88, "knee.flex": 90, "ankle.dorsi": 0 },
        },
        goals: [
          ...SIDES.flatMap((s) => plantFootFlat(body, s, deckY, new Vector3(sideSign(s) * STANCE_X, deckY, ankleZ - HEEL_BEHIND_ANKLE), 0, 300)),
          ...SIDES.flatMap((s) => [
            within(({ frame }) => calfOffPad(body, frame, s), -0.008, 0, 400),
            within(({ frame }) => shinTilt(body, frame, s), 0, 3, 400),
          ]),
          ...armGoals(body),
          within(({ frame }) => torsoLean(body, frame), -5, 5, 300),
          mirrored(body, 60),
          lockAngle(body, "lumbar.flex", 0, 60),
          lockAngle(body, "thoracic.flex", 0, 60),
          lockAngle(body, "neck.flex", 0, 8),
        ],
        // Not posed by least effort: with the feet locked under the rollers, the calf pad holds the lifter's lean,
        // which a least-effort pose balancing on the soles would trade for a forward lean.
        keyGoals: {
          start: SIDES.map((s) => angleWithin(body, `knee_${s}.flex`, 0, 6, 60)),
          end: [
            within(({ frame }) => thighAboveParallel(body, frame), -0.03, 0.02, 300),
            ...SIDES.map((s) => angleWithin(body, `knee_${s}.flex`, 85, 100, 60)),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -frame.pos[body.index.pelvis].y,
        ground: "heel_L",
        props: goblet ? [kb] : [],
        propState: (frame) => (goblet ? [carryRigid(body, frame, kb, grasps)] : []),
        ...(goblet ? { grasps } : { grips: "open" as const }),
        loads: goblet ? [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" as const }] : [],
        // The rollers over the insteps and the pad behind the calves hold the lifter as much as the soles do, so the
        // contacts carry the lifter rather than balance on the feet alone.
        support: { kind: "planted", contacts, ...(goblet ? { bars: [["grip_L", "grip_R"]] as [string, string][] } : {}) },
        // The calves' contact is the "Calves stay on the pad" check: `shinBack`, the rig's only anchor behind the shin,
        // sits low where the calf tapers, 4 cm in front of the skin that meets the pad.
        required: SIDES.flatMap((s) =>
          (["heel", "ballIn", "ballOut"] as const).map((a) => ({ label: `${s === "L" ? "Left" : "Right"} ${a}`, anchor: `${a}_${s}`, part: "sissy-squat.deck" })),
        ),
        checks,
        tempo: hypertrophyTempo("toStart"),
        phaseLabels: ["Lower", "Bottom", "Rise", "Top"],
        cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 10 },
      };
    },
  });
}
