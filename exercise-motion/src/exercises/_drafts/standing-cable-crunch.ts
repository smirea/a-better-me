/**
 * Not in the library yet. Backed onto the column with the pulley straight above the buttocks, the cable's line runs
 * close in front of the lower back, so through the rep it bends the spine little more than the leaning torso's own
 * weight does and the abs stay near idle. Leaning further, or loading the pin heavier, makes least effort pull the
 * hands off the head toward the chest, where the cable has less leverage on the arms, and the rope's strands then cut
 * through the shoulders. What it needs: the hands held at the head against the cable's pull without the solve trading
 * them away, or a stance whose cable line the catalog's frames would allow farther from the spine.
 */
import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../../body";
import { everyFrame } from "../../checks";
import { footContact, type FormCheck } from "../../exercise";
import { holdGrasp } from "../../grasp";
import { deg } from "../../math";
import { cableEyeAt, cableRope, cableTether, type CableRope, dualAdjustablePulleyMachine } from "../../machines";
import { plantBothFeet, POSTURE_HINTS } from "../../postures";
import type { PropDef } from "../../equipment";
import { composeExercise } from "../../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../../solver";

/** Heavy for a pin, as cable crunches are loaded: a light cable is outweighed by the forward-leaning torso. */
const LOAD_KG = 60;
/** The cable at its highest. */
const PULLEY_Y = 1.94;
/** Where the front of the column stands, behind the lifter: his buttocks sit back against it. */
const BEAM_Z = -0.17;
/**
 * The lifter backs onto one column of a functional trainer, as in the catalog's frames: its base runs front to back
 * under the column, between his feet, where a single tower's base crosses under them. Its 9 cm deep column stands
 * at the machine's origin.
 */
const MACHINE_Z = BEAM_Z - 0.045;
const COLUMN_X = 0.8;
const REST_CABLE = 0.3;
/** One strand of the rope, hub to stopper: long enough for the strands to pass either side of the head. */
const STRAND = 0.38;
/** How far the hub rides from the line between the hands, for the muscle solve's one rigid bar. */
const HUB = 0.32;
/** A near shoulder-width stance. */
const STANCE_X = 0.16;
const HEEL_Z = -0.02;

const trainer = (knot?: PropDef) =>
  dualAdjustablePulleyMachine({
    pos: [-COLUMN_X, 0, MACHINE_Z],
    pulleyY: PULLEY_Y,
    restCable: REST_CABLE,
    handles: (_frame, _extras, propStates) => ({ L: cableEyeAt(knot!, propStates[0]) }),
  });
const PULLEY = new Vector3(...trainer().pulleys!.pulley_L.pos);
const ROPE = { strand: STRAND, stopper: "little finger" } as const;

/** How far the spine is curled, lumbar and thoracic together, in degrees: negative is arched. */
const spineCurl = (angles: Record<string, number>) => deg(angles["lumbar.flex"] + angles["thoracic.flex"]);

const torsoUp = new Vector3();
/** How far the chest leans forward from upright, in degrees. */
function chestLean(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(torsoUp.z, torsoUp.y));
}

/** A hand's place against the chest, in the chest's frame: the arms hold it there through the set. */
function handFromChest(body: Body, frame: Frame, side: Side, out = new Vector3()) {
  return out
    .subVectors(anchorPoint(body, frame, `grip_${side}`), frame.pos[body.index.thoracic])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
}

const beam = new Vector3();
const toFeet = new Vector3();
/** The angle between a line straight out of the middle of the chest and the point between the feet, in degrees. */
function laserOffFeet(body: Body, frame: Frame) {
  beam.set(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  const chest = anchorPoint(body, frame, "chestFront");
  toFeet
    .addVectors(anchorPoint(body, frame, "ballIn_L"), anchorPoint(body, frame, "ballIn_R"))
    .add(anchorPoint(body, frame, "heel_L"))
    .add(anchorPoint(body, frame, "heel_R"))
    .multiplyScalar(0.25)
    .sub(chest)
    .normalize();
  return deg(Math.acos(Math.max(-1, Math.min(1, beam.dot(toFeet)))));
}

/** Sits the buttocks back against the front of the column. */
function buttocksOnBeam(body: Body, weight: number): Goal {
  const sacrum = new Vector3();
  return ({ frame, push }) => {
    anchorPoint(body, frame, "sacrum", sacrum);
    push(weight * (sacrum.z - BEAM_Z));
    push(weight * sacrum.x);
  };
}

const thumb = new Vector3();
const hubAt = new Vector3();
const hand = new Vector3();
function thumbTowardHub(body: Body, rope: CableRope, side: Side, weight: number): Goal {
  return ({ frame, push }) => {
    thumb.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
    hubAt.fromArray(rope.states(frame, PULLEY)[0].pos);
    anchorPoint(body, frame, `grip_${side}`, hand);
    push(weight * Math.max(0, 0.3 - thumb.dot(hubAt.sub(hand).normalize())));
  };
}

const checks: FormCheck[] = [
  {
    id: "arched",
    label: "Starts with the back arched",
    cue: "Without moving your hips or arms, arch your back in a controlled manner through the range of motion that feels comfortable to your lower back.",
    evaluate: ({ angles, top }) => {
      const curl = spineCurl(angles[top]);
      return { pass: curl <= -5, measured: `spine ${(-curl).toFixed(0)}° arched at the start` };
    },
  },
  {
    id: "curled",
    label: "Finishes with the whole back rounded",
    cue: "Curl your spine as you pull the bottom of your ribs toward the tops of your hip bones in a controlled manner. Avoid moving your hips or arms as you round your entire back.",
    evaluate: ({ angles, top, bottom }) => {
      const end = spineCurl(angles[bottom]);
      const range = end - spineCurl(angles[top]);
      return { pass: end >= 35 && range >= 45, measured: `spine curls ${range.toFixed(0)}° to ${end.toFixed(0)}° rounded` };
    },
  },
  {
    id: "hips-still",
    label: "The hips stay still",
    cue: "If you finish the movement with your back fairly flat as opposed to rounded, you most likely are bending at your hips rather than curling your spine. Making sure to avoid sitting your buttocks back can help limit unintended hip motion.",
    evaluate: ({ angles }) => {
      const hips = angles.map((a) => deg(a["hip_L.flex"]));
      const span = Math.max(...hips) - Math.min(...hips);
      return { pass: span <= 8, measured: `the hips move ${span.toFixed(0)}°` };
    },
  },
  {
    id: "arms-still",
    label: "The hands stay put",
    cue: "Pull your hands down until they are approximately in front of your shoulders with your elbows bent. You will keep your hands in this position throughout your set.",
    evaluate: (context) => {
      const start = handFromChest(context.body, context.frames[context.top], "L");
      return everyFrame(context, (frame) => handFromChest(context.body, frame, "L").distanceTo(start) * 100, 5, " cm of hand travel against the chest");
    },
  },
  {
    id: "laser",
    label: "The chest points toward the feet at the finish",
    cue: "Try to point the imaginary laser beam shooting out from the middle of your chest closer toward the middle point between your feet.",
    evaluate: ({ body, frames, top, bottom }) => {
      const start = laserOffFeet(body, frames[top]);
      const end = laserOffFeet(body, frames[bottom]);
      return { pass: end <= 45 && end < start - 20, measured: `the chest points ${start.toFixed(0)}° then ${end.toFixed(0)}° off the feet` };
    },
  },
  {
    id: "mild-lean",
    label: "A mild forward lean, knees slightly bent",
    cue: "While allowing your knees to bend slightly, mildly lean forward at your hips. Simultaneously sit your buttocks back to contact the cable station's beam.",
    evaluate: ({ body, frames, angles, top }) => {
      const lean = chestLean(body, frames[top]);
      const knees = Math.max(...SIDES.map((side) => deg(angles[top][`knee_${side}.flex`])));
      return {
        pass: lean >= 10 && lean <= 45 && knees >= 4 && knees <= 30,
        measured: `the torso leans ${lean.toFixed(0)}° forward and the knees bend ${knees.toFixed(0)}° at the start`,
      };
    },
  },
  {
    id: "on-the-beam",
    label: "Buttocks stay against the beam",
    cue: "You will continue keeping your backside against the cable station for additional stability throughout your set.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.abs(anchorPoint(context.body, frame, "sacrum").z - BEAM_Z) * 100, 2, " cm off the beam"),
  },
  {
    id: "feet-flat",
    label: "Feet stay flat, near shoulder width",
    cue: "In a near shoulder width stance, stand under the rope with your back facing the cable station.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.flatMap((side) =>
              ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y)),
            ),
          ) * 1000,
        12,
        " mm off the floor",
      ),
  },
];

export const spec = composeExercise({
  id: "standing-cable-crunch",
  catalogId: "1a35c6f170d880cdb0ded0d7ed778004",
  name: "Standing Cable Crunch",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => trainer(cableRope(body, "rope", ROPE).knot),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const rope = cableRope(body, "rope", ROPE);
    const { grasps, props } = rope;
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley_L", rope.knot, props);
    const hinge = {
      ...POSTURE_HINTS.standing,
      "root.y": 0.9,
      "root.z": -0.08,
      "root.pitch": 38,
      "hip.flex": 46,
      "hip.abd": 6,
      "knee.flex": 12,
      "ankle.dorsi": 5,
      "lumbar.flex": -12,
      "thoracic.flex": -8,
      "neck.flex": 5,
      "shoulder.elev": 130,
      "shoulder.plane": 60,
      "shoulder.twist": 10,
      "elbow.flex": 140,
      "forearm.pron": 0,
    };
    const hold = new Vector3();
    return {
      hints: {
        start: hinge,
        end: { ...hinge, "lumbar.flex": 30, "thoracic.flex": 25, "neck.flex": 20 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.15, 0, 300),
        buttocksOnBeam(body, 300),
        mirrored(body, 120),
        ...SIDES.flatMap((side) => [
          // Without moving the hips: the spine does all the curling.
          // Leaning far enough forward at the hips for the cable to bend the spine: the cue's "lean forward further
          // by bending your hips until you feel tension". The pulley stands right above the buttocks.
          angleWithin(body, `hip_${side}.flex`, 42, 50, 300),
          angleWithin(body, `knee_${side}.flex`, 6, 18, 100),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
          angleWithin(body, `wrist_${side}.dev`, -15, 15, 60),
          // No thumb convention: the strand leaves each fist on the thumb's side, so the thumbs follow the hub.
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { weight: 90, align: 16, wrist: 1 }),
          thumbTowardHub(body, rope, side, 100),
          // The hands sit beside the head, as in the catalog's frames.
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).distanceTo(anchorPoint(body, frame, `headSide_${side}`)), 0.06, 0.13, 600),
        ]),
        lockAngle(body, "neck.flex", 10, 80),
      ],
      effort: true,
      // The hips and the hands hold still while the spine does the moving.
      steady: [
        (frame) => frame.pos[body.index.pelvis].y,
        (frame) => frame.pos[body.index.pelvis].z,
        (frame) => 3 * handFromChest(body, frame, "L", hold).y,
        (frame) => 3 * handFromChest(body, frame, "L", hold).z,
      ],
      keyGoals: {
        start: [
          angleWithin(body, "lumbar.flex", -14, -6, 200),
          angleWithin(body, "thoracic.flex", -12, -4, 200),
          within(({ frame }) => chestLean(body, frame) / 57, 30 / 57, 45 / 57, 300),
        ],
        // The whole back rounds, the chest's part as well as the lower back's.
        end: [angleWithin(body, "lumbar.flex", 30, 42, 200), angleWithin(body, "thoracic.flex", 26, 34, 200)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.neck].z - frame.pos[body.index.neck].y,
      ground: "heel_L",
      props,
      propState: (frame) => rope.states(frame, PULLEY),
      grasps,
      tethers: [cable.def, ...rope.strands],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates), ...rope.strandStates(frame, propStates[0])],
      // A 2:1 pulley: the hands feel the pinned weight times the cable's travel ratio. The rope is solved as one bar
      // between the hands with its hub at a typical distance.
      loads: [
        {
          anchor: "grip_L",
          with: "grip_R",
          share: machine.pulleys!.pulley_L.travelRatio ?? 1,
          grip: "hang",
          pulley: [PULLEY.x, PULLEY.y, PULLEY.z],
          eye: HUB,
          rest: REST_CABLE,
        },
      ],
      // The feet, and the column the buttocks lean back on, which pushes them forward.
      support: {
        kind: "standing",
        contacts: [...SIDES.map((side) => footContact(side)), { kind: "rest", anchors: ["sacrum"], normal: [0, 0, 1] }],
      },
      contacts: { "dual-adjustable-pulley.column_L": { pelvis: 0.035 } },
      required: [
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            surfaceY: 0,
          })),
        ),
        { label: "Buttocks on the beam", anchor: "sacrum", part: "dual-adjustable-pulley.column_L" },
      ],
      checks,
      cameraHint: { view: "Side" },
    };
  },
});
