import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { cableEyeAt, cableRope, cableTether, type CableRope, singleCableTowerMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import type { PropDef } from "../equipment";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, plantFootOnToeBreak, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Heavy for a pin, as cable crunches are loaded: leaning 45° forward, the torso's own weight bends the spine
 * forward harder than a light cable pulls it back, and the back extensors would do the work instead of the abs.
 */
const LOAD_KG = 80;
/** The cable at its highest. */
const PULLEY_Y = 1.94;
/**
 * The lifter kneels facing the station with the pulley above his hands, as in the catalog's frames. The text has his
 * back to it, but from there the cable runs back over his head at about 45° and the hips and arms take what the abs
 * should: the hanging cable is what bends the spine harder the further it curls.
 */
const TOWER_Z = 0.95;
const REST_CABLE = 0.3;
/** One strand of the rope, hub to stopper: long enough for the strands to pass either side of the head. */
const STRAND = 0.38;
/** How far the hub rides from the line between the hands, for the muscle solve's one rigid bar. */
const HUB = 0.32;
/** Knees about hip width apart. */
const KNEE_X = 0.1;
/** Where the balls of the tucked feet rest, behind the knees. */
const BALL_Z = -0.42;

const tower = (knot?: PropDef) =>
  singleCableTowerMachine({
    pos: [0, 0, TOWER_Z],
    pulleyY: PULLEY_Y,
    restCable: REST_CABLE,
    handle: (_frame, _extras, propStates) => cableEyeAt(knot!, propStates[0]),
  });
const PULLEY = new Vector3(...tower().pulleys!.pulley.pos);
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
const toKnees = new Vector3();
/** The angle between a line straight out of the middle of the chest and the point between the knees, in degrees. */
function laserOffKnees(body: Body, frame: Frame) {
  beam.set(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  const chest = anchorPoint(body, frame, "chestFront");
  toKnees
    .addVectors(anchorPoint(body, frame, "kneeFront_L"), anchorPoint(body, frame, "kneeFront_R"))
    .multiplyScalar(0.5)
    .sub(chest)
    .normalize();
  return deg(Math.acos(Math.max(-1, Math.min(1, beam.dot(toKnees)))));
}

/** Rests a knee on the floor. */
function kneelOn(body: Body, side: Side, weight: number): Goal {
  const knee = new Vector3();
  return ({ frame, push }) => {
    anchorPoint(body, frame, `kneeFront_${side}`, knee);
    push(weight * knee.y);
    push(weight * (knee.x - sideSign(side) * KNEE_X));
    push(weight * knee.z);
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
    label: "The chest points toward the knees at the finish",
    cue: "Try to point the imaginary laser beam shooting out from the middle of your chest closer toward the middle point between your knees.",
    evaluate: ({ body, frames, top, bottom }) => {
      const start = laserOffKnees(body, frames[top]);
      const end = laserOffKnees(body, frames[bottom]);
      return { pass: end <= 40 && end < start - 20, measured: `the chest points ${start.toFixed(0)}° then ${end.toFixed(0)}° off the knees` };
    },
  },
  {
    id: "torso-45",
    label: "Torso inclined about 45°",
    cue: "You can initially try bending your hips until your torso is approximately 45 degrees inclined and adjust from there based on what feels best to you.",
    evaluate: ({ body, frames, top }) => {
      const lean = chestLean(body, frames[top]);
      return { pass: lean >= 25 && lean <= 65, measured: `the torso leans ${lean.toFixed(0)}° forward at the start` };
    },
  },
  {
    id: "knees-down",
    label: "Kneels on both knees, about hip width apart",
    cue: "Kneel down with both knees on the ground (or the soft object you placed on the ground) about hip width apart from each other.",
    evaluate: (context) => {
      const gap = everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(anchorPoint(context.body, frame, `kneeFront_${side}`).y))) * 1000,
        15,
        " mm of knee off the floor",
      );
      const frame = context.frames[context.top];
      const width = (anchorPoint(context.body, frame, "kneeFront_L").x - anchorPoint(context.body, frame, "kneeFront_R").x) * 100;
      return { pass: gap.pass && width >= 14 && width <= 32, measured: `${gap.measured}; knees ${width.toFixed(0)} cm apart` };
    },
  },
];

export const spec = composeExercise({
  id: "kneeling-cable-crunch",
  catalogId: "1a35c6f170d8807c8999d24ee4aaf939",
  name: "Kneeling Cable Crunch",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => tower(cableRope(body, "rope", ROPE).knot),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const rope = cableRope(body, "rope", ROPE);
    const { grasps, props } = rope;
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", rope.knot, props);
    const kneel = {
      ...POSTURE_HINTS.kneeling,
      "root.y": 0.5,
      "root.pitch": 40,
      "hip.flex": 46,
      "hip.abd": 4,
      "knee.flex": 92,
      "ankle.dorsi": 20,
      "toes.ext": 60,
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
        start: kneel,
        end: { ...kneel, "lumbar.flex": 30, "thoracic.flex": 25, "neck.flex": 20 },
      },
      goals: [
        ...SIDES.map((side) => kneelOn(body, side, 200)),
        // Toes tucked under, the balls of the feet on the floor behind the knees.
        ...SIDES.flatMap((side) =>
          plantFootOnToeBreak(body, side, 0, new Vector3(sideSign(side) * KNEE_X, 0, BALL_Z), 0, { weight: 200 }),
        ),
        mirrored(body, 120),
        ...SIDES.flatMap((side) => [
          // Without moving the hips: the spine does all the curling.
          angleWithin(body, `hip_${side}.flex`, 43, 49, 300),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
          angleWithin(body, `wrist_${side}.dev`, -15, 15, 60),
          // No thumb convention: the strand leaves each fist on the thumb's side, so the thumbs follow the hub.
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { weight: 90, align: 16, wrist: 1 }),
          thumbTowardHub(body, rope, side, 100),
          // The hands sit beside the head, as in the catalog's frames: the rope then pulls close to the shoulders,
          // so the arms hold it with little leverage against them.
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).distanceTo(anchorPoint(body, frame, `headSide_${side}`)), 0.06, 0.13, 200),
        ]),
        // A fist either side of the head, not both under the chin with the strands through the face.
        within(({ frame }) => anchorPoint(body, frame, "grip_L").distanceTo(anchorPoint(body, frame, "grip_R")), 0.2, 0.4, 300),
        // Thighs about upright: the buttocks don't sit back toward the heels.
        within(({ frame }) => frame.pos[body.index.pelvis].z - (anchorPoint(body, frame, "kneeFront_L").z + anchorPoint(body, frame, "kneeFront_R").z) / 2, -0.08, 0.04, 200),
        lockAngle(body, "neck.flex", 10, 30),
      ],
      effort: true,
      // The hips and the hands hold still while the spine does the moving.
      steady: [
        (frame) => frame.pos[body.index.pelvis].y,
        (frame) => frame.pos[body.index.pelvis].z,
        (frame) => 3 * handFromChest(body, frame, "L", hold).y,
        (frame) => 3 * handFromChest(body, frame, "L", hold).z,
        (frame) => 3 * handFromChest(body, frame, "L", hold).x,
      ],
      keyGoals: {
        start: [
          angleWithin(body, "lumbar.flex", -14, -6, 200),
          angleWithin(body, "thoracic.flex", -12, -4, 200),
          within(({ frame }) => chestLean(body, frame) / 57, 35 / 57, 55 / 57, 300),
        ],
        // The whole back rounds, the chest's part as well as the lower back's.
        end: [angleWithin(body, "lumbar.flex", 30, 42, 200), angleWithin(body, "thoracic.flex", 26, 34, 200)],
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.neck].z - frame.pos[body.index.neck].y,
      ground: "kneeFront_L",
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
          share: machine.pulleys!.pulley.travelRatio ?? 1,
          grip: "hang",
          pulley: [PULLEY.x, PULLEY.y, PULLEY.z],
          eye: HUB,
          rest: REST_CABLE,
        },
      ],
      support: {
        kind: "planted",
        contacts: SIDES.flatMap((side) => [{ kind: "rest" as const, anchors: [`kneeFront_${side}`] }, footContact(side)]),
      },
      required: SIDES.flatMap((side) => [
        { label: `${side === "L" ? "Left" : "Right"} knee`, anchor: `kneeFront_${side}`, surfaceY: 0 },
        { label: `${side === "L" ? "Left" : "Right"} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
        { label: `${side === "L" ? "Left" : "Right"} toes`, anchor: `toe_${side}`, surfaceY: 0 },
      ]),
      checks: [...checks, checkControlledLowering("Without moving your hips or arms, arch your back in a controlled manner through the range of motion that feels comfortable to your lower back.", "toEnd")],
      cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 10 },
    };
  },
});
