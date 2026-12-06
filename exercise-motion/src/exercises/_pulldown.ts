import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, worldPoint, type Body, type Frame, type PoseHints } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { clamp, deg, rad } from "../math";
import {
  cableAttachment,
  cableEye,
  cableEyeAt,
  cableTether,
  latPulldownMachine,
  propHandles,
} from "../machines";
import type { CableAttachment } from "../machines";
import { plantBothFeet, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { lockAngle, mirrored, restOnPlane, within, type Goal } from "../solver";
import { controlledReturn, PULL_PHASES, PULL_TEMPO } from "./_rows";

/** Thigh rollers lowered onto the seated thighs. */
const THIGH_PAD = -0.005;
/** How far the rollers press into the thighs' skin: about the flesh's give, well inside what the foam adds to it. */
const THIGH_PRESS = 0.02;
/**
 * Cable length, pulley to the bar's eye, with the stack on its pin. The resting bar hangs above a seated lifter's
 * reach: you stand to take it and sit down with the stack already lifted, so at the top of a rep the arms can be
 * as straight and as upright as the lifter likes with the cable still loaded.
 */
const REST_CABLE = 0.15;
/** How far the cranked bar's eye rides above the grips. */
const EYE_ABOVE_GRIPS = 0.07;
const bar = cableAttachment("bar", "prop-lat-bar");
const handles = propHandles("prop-lat-bar");

/**
 * Where the bar finishes: the upper chest, a band on the front of the ribcage from just under the collarbones down
 * to the top of the breastbone's body, in the thorax's frame. Where in the band is the lifter's choice.
 */
const UPPER_CHEST = [new Vector3(0, 0.225, 0.135), new Vector3(0, 0.265, 0.12)];
const bandLow = new Vector3();
const bandHigh = new Vector3();
/** The point of the upper chest level with a height in the world. */
function upperChest(body: Body, frame: Frame, height: number, out = new Vector3()) {
  worldPoint(frame, body.index.thoracic, UPPER_CHEST[0], bandLow);
  worldPoint(frame, body.index.thoracic, UPPER_CHEST[1], bandHigh);
  return out.lerpVectors(bandLow, bandHigh, clamp((height - bandLow.y) / (bandHigh.y - bandLow.y), 0, 1));
}

/** Pulls both hands to the upper chest, the bar `clear` in front of it. End key only. */
function handsAtChest(body: Body, weight: number, clear: number): Goal {
  const hand = new Vector3();
  const chest = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, hand);
      upperChest(body, frame, hand.y, chest);
      push(weight * (hand.y - chest.y));
      push(weight * (hand.z - (chest.z + clear)));
    }
  };
}

const torsoUp = new Vector3();

/** How far the torso leans back, in radians. */
function torsoLean(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return Math.atan2(-torsoUp.z, torsoUp.y);
}

/** Holds the torso's backward lean inside a range of degrees, and leaves it alone there. */
function leanWithin(body: Body, lo: number, hi: number, weight: number): Goal {
  return ({ frame, push }) => {
    const lean = deg(torsoLean(body, frame));
    push(weight * rad(Math.max(0, lo - lean) + Math.max(0, lean - hi)));
  };
}

/** The bar stays in front of the upper chest: it can touch it and never pass into it. */
function barClearOfChest(body: Body, weight: number, clear: number): Goal {
  const hand = new Vector3();
  const chest = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, hand);
      upperChest(body, frame, hand.y, chest);
      push(weight * Math.min(0, hand.z - (chest.z + clear)));
    }
  };
}

/** Scapulohumeral rhythm: the collarbones rise with the arms and drop as the bar comes down. */
function claviclesWithArms(weight: number): Goal {
  return ({ angles: a, push }) => {
    for (const side of SIDES) {
      const want = rad(clavicleRhythm(deg(a[`shoulder_${side}.elev`])));
      push(weight * (a[`clavicle_${side}.elev`] - want));
    }
  };
}

/** How far the gripped part of the bar finishes from the upper chest. The bar is cranked, so its middle rides higher. */
function barToChest(context: CheckContext, index: number): number {
  const frame = context.frames[index];
  const left = anchorPoint(context.body, frame, "grip_L");
  const right = anchorPoint(context.body, frame, "grip_R");
  const chest = upperChest(context.body, frame, (left.y + right.y) / 2);
  return Math.hypot((left.y + right.y) / 2 - chest.y, (left.z + right.z) / 2 - chest.z);
}

/** The cues every cable pulldown in the catalog shares, quoted per exercise since its wording varies. */
export interface PulldownCues {
  lean: string;
  armsUp: string;
  barToChest: string;
  elbowsDown: string;
  scapulaeDown: string;
  feetFlat: string;
}

function pulldownChecks(cues: PulldownCues): FormCheck[] {
  return [
    {
      id: "lean",
      label: "Slight backward lean, held",
      cue: cues.lean,
      evaluate: (context) =>
        everyFrame(context, (frame) => {
          // The torso's lean, not the pelvis's: the upper back is what a coach sees rock back.
          const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[context.body.index.thoracic]);
          const lean = deg(Math.atan2(-up.z, up.y));
          return Math.max(0, 6 - lean, lean - 18);
        }, 0, "° outside a slight backward lean"),
    },
    {
      id: "arms-up",
      label: "Arms overhead, elbows straight",
      cue: cues.armsUp,
      evaluate: ({ body, frames, angles, top }) => {
        const a = angles[top];
        const elbow = Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"]));
        const forward = Math.max(...SIDES.map((side) => armForward(body, frames[top], side)));
        return {
          pass: elbow <= 15 && forward >= 5 && forward <= ARMS_FORWARD,
          measured: `elbows ${elbow.toFixed(0)}°, arms ${forward.toFixed(0)}° forward of straight up at the top`,
        };
      },
    },
    {
      id: "bar-to-chest",
      label: "Bar reaches the upper chest",
      cue: cues.barToChest,
      evaluate: (context) => {
        const gap = barToChest(context, context.bottom) * 100;
        return { pass: gap <= 8, measured: `bar finishes ${gap.toFixed(1)} cm from the upper chest` };
      },
    },
    {
      id: "elbows-down",
      label: "Elbows drive down",
      cue: cues.elbowsDown,
      evaluate: ({ body, frames, angles, bottom }) => {
        const a = angles[bottom];
        const elbow = Math.min(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"]));
        let below = Infinity;
        for (const side of SIDES) {
          const drop =
            frameY(body, frames[bottom], `shoulder_${side}`) - frameY(body, frames[bottom], `elbow_${side}`);
          below = Math.min(below, drop);
        }
        return {
          pass: elbow >= 70 && below >= 0.02,
          measured: `elbows bend ${elbow.toFixed(0)}° and finish ${(below * 100).toFixed(0)} cm below the shoulders`,
        };
      },
    },
    {
      id: "scapulae-down",
      label: "Shoulder blades pull down",
      cue: cues.scapulaeDown,
      evaluate: ({ angles, top, bottom }) => {
        const start = Math.max(deg(angles[top]["clavicle_L.elev"]), deg(angles[top]["clavicle_R.elev"]));
        const peak = Math.max(deg(angles[bottom]["clavicle_L.elev"]), deg(angles[bottom]["clavicle_R.elev"]));
        return {
          pass: peak <= start - 8,
          measured: `shoulder blades finish ${(start - peak).toFixed(0)}° lower than at the top`,
        };
      },
    },
    {
      id: "feet-flat",
      label: "Feet stay flat",
      cue: cues.feetFlat,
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
  ];
}

/** How far an elbow sits outside its wrist, seen from the front, in metres: negative is tucked inside it. */
function elbowOutsideWrist(body: Body, frame: Frame, side: "L" | "R") {
  return (side === "L" ? 1 : -1) * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`wrist_${side}`]].x);
}

/**
 * On a wide bar the forearms stay stacked under the hands seen from the front, so they pull along the cable on the
 * way down and the arms open into the catalog's "Y". Seen from the side they can't: the bar finishes on the chest
 * with the elbows at the sides, so the forearms slant back at the bottom, as on any pulldown to the chest.
 */
function forearmsUnderBar(cue: string): FormCheck {
  return {
    id: "forearms-under-bar",
    label: "Forearms stay under the bar",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(...SIDES.map((side) => Math.abs(elbowOutsideWrist(context.body, frame, side)))) * 100,
        6,
        " cm of elbow off the line under the hand",
      ),
  };
}

function frameY(body: Body, frame: Frame, joint: string): number {
  return frame.pos[body.index[joint]].y;
}

/** The slight backward lean the instructions ask for, in degrees. Where in it the torso sits is the lifter's choice. */
const LEAN_RANGE = [7, 17];
const LEAN = 10;
/**
 * The most the arms reach forward of straight up at the top, in degrees, seen from the side. The cue is about the
 * room, not the ribcage: measured against a leaned-back torso, the same arms read lower and get dragged behind
 * the cable.
 */
const ARMS_FORWARD = 30;

/** How far forward of straight up an arm points, in degrees, seen from the side. */
function armForward(body: Body, frame: Frame, side: "L" | "R") {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const grip = anchorPoint(body, frame, `grip_${side}`);
  return deg(Math.atan2(grip.z - shoulder.z, grip.y - shoulder.y));
}
const SEAT_Z = 0.18;

const UP = {
  "root.pitch": -LEAN - 1,
  "hip.flex": 100,
  "hip.abd": 6,
  "hip.rot": 4,
  "knee.flex": 78,
  "ankle.dorsi": 4,
  "lumbar.flex": -4,
  "thoracic.flex": -2,
  "neck.flex": 0,
  "clavicle.prot": -4,
  "shoulder.elev": 140,
  "shoulder.plane": 48,
  "shoulder.twist": 8,
  "elbow.flex": 6,
  "forearm.pron": 45,
  "wrist.flex": 6,
  "wrist.dev": -4,
};

const DOWN = {
  ...UP,
  "clavicle.elev": 2,
  "shoulder.elev": 30,
  "shoulder.plane": 35,
  "shoulder.twist": 10,
  "elbow.flex": 108,
  "forearm.pron": 75,
  "wrist.flex": 0,
  "wrist.dev": -6,
};

export interface PulldownOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** Half the distance between the hands, in metres, on the straight part of the bar. */
  grip: number;
  style: "overhand" | "underhand" | "neutral";
  /** Keep the forearms under the hands seen from the front: a wide grip, whose elbows travel out under the bar. */
  forearmsStacked?: boolean;
  cues: PulldownCues;
  /** Seeds for the top and bottom poses, over the overhand defaults: an underhand grip turns the forearms over. */
  hints?: { up?: PoseHints; down?: PoseHints };
  /** Cues of this grip only, as goals the whole rep keeps and as checks. */
  goals?: (body: Body) => Goal[];
  checks?: FormCheck[];
  /** How far through the rep a pose is (the hands' drop by default), for a grip whose elbows bend unevenly along it. */
  progress?: (body: Body, frame: Frame) => number;
  /** Where the thigh roller sits on its rail, when this grip seats the lifter differently from the straight bar. */
  thighPadOffset?: number;
  /** An attachment held by a handle per hand instead of the lat bar's straight grip, such as the parallel-grip bar. */
  attachment?: {
    kind: CableAttachment;
    handles: Record<"L" | "R", string>;
    /** How far in front of the upper chest the hands stop, so a crossbar riding above them clears the chest. */
    clearance: number;
  };
}

/**
 * A seated cable pulldown on the straight part of a lat bar: thighs under the rollers, feet flat, a slight backward
 * lean held through the rep, arms straight overhead at the top and the bar at the upper chest at the bottom. The
 * grip's width and which way the palms face are what the catalog's pulldowns differ in.
 */
export function cablePulldown(options: PulldownOptions) {
  const { grip, style } = options;
  const attached = options.attachment;
  const held = attached ? cableAttachment("bar", attached.kind) : bar;
  const heldHandles = attached ? propHandles(attached.kind) : null;
  const graspOf = (side: "L" | "R") => graspProp(side, "bar", heldHandles ? heldHandles[attached!.handles[side]] : handles.grip);
  // A crossbar with its handles on posts rides the eye well above the grips once the cable stands it up.
  const eyeAbove = attached ? Math.hypot(...cableEye(attached.kind)) : EYE_ABOVE_GRIPS;
  const chestClear = attached?.clearance ?? 0.02;
  // holdGrasp's neutral style points the thumbs forward, but overhead and at the chest they point back toward the face,
  // so an attachment's parallel handles orient the hands by their palm normals instead.
  const handOptions = (at: number) => (attached ? { weight: 150, palm: 12, ...(style === "neutral" ? {} : { style }) } : { style, at });
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: options.loadKg,
    loadUnit: "total",
    machines: () =>
      latPulldownMachine({
        thighPadOffset: options.thighPadOffset ?? THIGH_PAD,
        restCable: REST_CABLE,
        bar: (_frame, _extras, propStates) => cableEyeAt(held, propStates[0]),
      }),
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat = machine.surfaces!.seat;
      const padL = machine.surfaces!.thigh_pad_L;
      const padR = machine.surfaces!.thigh_pad_R;
      const pulley = machine.pulleys!.pulley.pos;
      const gL = graspOf("L");
      const gR = graspOf("R");
      const cable = cableTether(
        "cable",
        machine as unknown as Parameters<typeof cableTether>[1],
        "pulley",
        held,
        [held],
      );
      const up = { ...UP, ...options.hints?.up };
      const down = { ...DOWN, ...options.hints?.down };
      return {
        hints: {
          start: { ...up, "root.y": seat.origin[1] + 0.09, "root.z": seat.origin[2] + SEAT_Z },
          end: { ...down, "root.y": seat.origin[1] + 0.08, "root.z": seat.origin[2] + SEAT_Z },
        },
        goals: [
          ...plantBothFeet(body, 0.16, 0.04, 0.1, 0, 80),
          ...sitOnSeat(body, seat.origin[1], seat.origin[2] + SEAT_Z, 0.006, 400),
          restOnPlane(body, "thighFrontMid_L", new Vector3(...padL.origin), new Vector3(...padL.normal), 50, THIGH_PRESS),
          restOnPlane(body, "thighFrontMid_R", new Vector3(...padR.origin), new Vector3(...padR.normal), 50, THIGH_PRESS),
          leanWithin(body, LEAN_RANGE[0], LEAN_RANGE[1], 300),
          lockAngle(body, "hip_L.flex", 92, 12),
          lockAngle(body, "hip_R.flex", 92, 12),
          lockAngle(body, "knee_L.flex", 78, 10),
          lockAngle(body, "knee_R.flex", 78, 10),
          lockAngle(body, "ankle_L.dorsi", 2, 14),
          lockAngle(body, "ankle_R.dorsi", 2, 14),
          mirrored(body, 40),
          barClearOfChest(body, 300, chestClear),
          claviclesWithArms(36),
          ...holdGrasp(body, gL, ctx.live, { weight: 90, align: 16, wrist: 1, ...handOptions(grip) }),
          ...holdGrasp(body, gR, ctx.live, { weight: 90, align: 16, wrist: 1, ...handOptions(-grip) }),
          lockAngle(body, "lumbar.flex", -3, 20),
          lockAngle(body, "thoracic.flex", -3, 20),
          lockAngle(body, "neck.flex", 0, 6),
          ...(options.forearmsStacked
            ? SIDES.map((side) => within(({ frame }) => elbowOutsideWrist(body, frame, side), -0.04, 0.04, 100))
            : []),
          ...(options.goals?.(body) ?? []),
        ],
        effort: true,
        steady: [(frame) => torsoLean(body, frame)],
        keyGoals: {
          start: [
            // "Arms overhead and slightly forward".
            ({ frame, push }) => {
              for (const side of SIDES)
                push(120 * rad(Math.max(0, armForward(body, frame, side) - ARMS_FORWARD)));
            },
            lockAngle(body, "elbow_L.flex", 5, 30),
            lockAngle(body, "elbow_R.flex", 5, 30),
          ],
          end: [handsAtChest(body, 300, chestClear)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        extras: 0,
        extraStart: [],
        progress: options.progress
          ? (frame) => options.progress!(body, frame)
          : (frame) => -anchorPoint(body, frame, "grip_L").y,
        ground: "pelvisBottom",
        props: [held],
        propState: (frame) => [carryProp(body, frame, held, [graspOf("L"), graspOf("R")], { toward: [pulley[0], pulley[1], pulley[2]] })],
        grasps: [gL, gR],
        tethers: [cable.def],
        tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates)],
        loads: [
          {
            anchor: "grip_L",
            with: "grip_R",
            share: 1,
            grip: "hang",
            pulley: [pulley[0], pulley[1], pulley[2]],
            eye: eyeAbove,
            rest: REST_CABLE,
          },
        ],
        support: { kind: "seated", passive: ["hip", "knee", "ankle"] },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: "lat-pulldown.seat_pad" },
          { label: "Left thigh", anchor: "thighFrontMid_L", prop: "lat-pulldown.thigh_pad" },
          { label: "Right thigh", anchor: "thighFrontMid_R", prop: "lat-pulldown.thigh_pad" },
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
              label: `${side === "L" ? "Left" : "Right"} ${part}`,
              anchor: `${part}_${side}`,
              surfaceY: 0,
            })),
          ),
        ],
        tempo: PULL_TEMPO,
        phaseLabels: PULL_PHASES,
        cameraHint: { view: "Back", azimuthDeg: -145, elevationDeg: 12 },
        checks: [
          ...pulldownChecks(options.cues),
          controlledReturn(
            "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arms up in an uncontrolled fashion.",
          ),
          ...(options.forearmsStacked ? [forearmsUnderBar(options.cues.elbowsDown)] : []),
          ...(options.checks ?? []),
        ],
      };
    },
  });
}
