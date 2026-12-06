import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { CameraHint, ExerciseSpec, FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { adjustableBenchMachine, dumbbellProp, propHandles } from "../machines";
import { benchRiserPlate, riserDeclineDeg } from "../machines/existing-equipment-props";
import { checkFlatBack, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored } from "../solver";
import { benchContacts, lieOnBench, stayOnBenchCheck, upperArmsOffPad, type BenchSeat } from "./_bench";
import { checkControlledLowering } from "./_tempo";
import { bothWithin, dumbbellsClearOfBody, dumbbellsOffTrunk, feetFlatCheck, worstOver } from "./_dumbbells";

export interface DumbbellPress {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** Backrest above horizontal, in degrees: 0 flat, 90 fully upright. */
  backAngle: number;
  /** A plate of this many kg under the bench's foot end, pitching it head-down a couple of degrees. */
  riserKg?: number;
  /** Bench press (arms angle out from the torso) or overhead press (elbows out under the hands). */
  kind: "bench" | "overhead";
  /** Elbow flare at the bottom the instructions allow, in degrees, in the instruction's own measure. */
  flare: [number, number];
  /** Palms toward each other: the handles run along the body instead of along the upper arms. */
  neutral?: true;
  /** How far up the seat the sit bones rest, or for a flat bench how far down the pad the sacrum sits. */
  seatAlong: number;
  /** Heels this far either side of the midline: lying flat the legs straddle the bench. */
  stanceX?: number;
  heelZ: number;
  cues: {
    feet: string;
    bench: string;
    blades: string;
    back: string;
    flare: string;
    flareLabel: string;
    forearms: string;
    handles: string;
    top: string;
    bottom: string;
    lower: string;
  };
  /** The camera the rep opens on in the app. */
  camera: CameraHint;
}

const torsoUp = new Vector3();
const torsoOut = new Vector3();
const torsoLeft = new Vector3();
const arm = new Vector3();

function torsoAxes(body: Body, frame: Frame) {
  const q = frame.rot[body.index.thoracic];
  torsoUp.set(0, 1, 0).applyQuaternion(q);
  torsoOut.set(0, 0, 1).applyQuaternion(q);
  torsoLeft.set(1, 0, 0).applyQuaternion(q);
}

/**
 * Angle between the upper arm and the torso seen square onto the chest, in degrees: 0 is tucked against the side,
 * 90 a "T". This is the bench press's "viewed from above".
 */
export function benchFlare(body: Body, frame: Frame, side: Side): number {
  torsoAxes(body, frame);
  const s = side === "L" ? 1 : -1;
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  // Signed toward the lifter's own side, so an arm swung in across the chest reads negative, not as a flare.
  return deg(Math.atan2(s * arm.dot(torsoLeft), -arm.dot(torsoUp)));
}

/**
 * The overhead press's flare, in degrees: 0 with the elbows straight in front of the shoulders, 90 with them
 * straight out to the sides, seen from above along the torso.
 */
export function overheadFlare(body: Body, frame: Frame, side: Side): number {
  torsoAxes(body, frame);
  const s = side === "L" ? 1 : -1;
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  return deg(Math.atan2(s * arm.dot(torsoLeft), arm.dot(torsoOut)));
}

const fore = new Vector3();
/** How far the forearm leans off vertical, in degrees, hand above elbow. */
export function forearmTilt(body: Body, frame: Frame, side: Side): number {
  fore.subVectors(anchorPoint(body, frame, `press_${side}`), frame.pos[body.index[`elbow_${side}`]]).normalize();
  return deg(Math.acos(Math.max(-1, Math.min(1, fore.y))));
}

const thumb = new Vector3();
const along = new Vector3();
/**
 * How far the dumbbell's handle turns off a direction, both seen square to the forearm, in degrees (0 to 90):
 * the upper arm for "handles parallel to your upper arms", the body's length for palms facing each other.
 */
function handleOff(body: Body, frame: Frame, side: Side, direction: Vector3): number {
  fore.subVectors(anchorPoint(body, frame, `press_${side}`), frame.pos[body.index[`elbow_${side}`]]).normalize();
  thumb.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
  thumb.addScaledVector(fore, -thumb.dot(fore));
  along.copy(direction).addScaledVector(fore, -direction.dot(fore));
  if (thumb.lengthSq() < 1e-8 || along.lengthSq() < 1e-8) return 0;
  const a = deg(thumb.angleTo(along));
  return a > 90 ? 180 - a : a;
}

export function handleOffUpperArm(body: Body, frame: Frame, side: Side): number {
  const upper = new Vector3().subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  return handleOff(body, frame, side, upper);
}

export function handleOffBody(body: Body, frame: Frame, side: Side): number {
  torsoAxes(body, frame);
  return handleOff(body, frame, side, torsoUp.clone());
}

const hingeAxis = new Vector3();
const DOWN = new Vector3(0, -1, 0);
/**
 * How far the forearm leans off plumb within the elbow's own bending plane, in degrees, signed so that positive
 * is the side where the dumbbell's weight would fold the elbow and the triceps hold it.
 */
function forearmFoldLean(body: Body, frame: Frame, side: Side): number {
  fore.subVectors(anchorPoint(body, frame, `press_${side}`), frame.pos[body.index[`elbow_${side}`]]).normalize();
  hingeAxis.set(1, 0, 0).applyQuaternion(frame.rot[body.index[`elbow_${side}`]]);
  // Elbow flexion turns the forearm about the elbow's -X on both sides, so a moment along -X folds the elbow.
  return -deg(Math.asin(Math.max(-1, Math.min(1, fore.cross(DOWN).dot(hingeAxis)))));
}

/** How far the hand sits out to its own side of the shoulder joint, in metres. */
function handOutsideShoulder(body: Body, frame: Frame, side: Side): number {
  const s = side === "L" ? 1 : -1;
  return s * (anchorPoint(body, frame, `press_${side}`).x - frame.pos[body.index[`shoulder_${side}`]].x);
}

function elbowOutsideShoulder(body: Body, frame: Frame, side: Side): number {
  const s = side === "L" ? 1 : -1;
  return s * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);
}

/** How far the hand sits off plumb over its shoulder, in metres, seen from above. */
function handOffShoulder(body: Body, frame: Frame, side: Side): number {
  const hand = anchorPoint(body, frame, `press_${side}`);
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  return Math.hypot(hand.x - shoulder.x, hand.z - shoulder.z);
}

/** The front of the upper chest, just under the collarbones, in the thorax's frame. */
const UPPER_CHEST = new Vector3(0, 0.24, 0.13);
const chestPoint = new Vector3();

/**
 * How far the handle sits above the front of the upper chest, in metres of height: "hands level with the chest".
 * On an incline this is height in the room, not distance out from the chest, which would sink the elbows to 140°;
 * and the upper chest, which the incline press aims at, not the middle of the breastbone.
 */
function aboveChest(body: Body, frame: Frame, side: Side): number {
  worldPoint(frame, body.index.thoracic, UPPER_CHEST, chestPoint);
  return anchorPoint(body, frame, `press_${side}`).y - chestPoint.y;
}

/** How far the elbow sits below the shoulder joint, in metres. */
function elbowBelowShoulder(body: Body, frame: Frame, side: Side): number {
  return frame.pos[body.index[`shoulder_${side}`]].y - frame.pos[body.index[`elbow_${side}`]].y;
}

/** A two-dumbbell press from a bench: the bench's angle and the grip are what tell the variants apart. */
export function dumbbellPress(c: DumbbellPress): ExerciseSpec {
  const flat = c.backAngle < 10;
  const bench = adjustableBenchMachine({ backAngleDeg: c.backAngle, seatTiltDeg: 0, declineDeg: c.riserKg ? riserDeclineDeg(c.riserKg) : 0 });
  const flare = c.kind === "bench" ? benchFlare : overheadFlare;
  const handleRead = c.neutral ? handleOffBody : handleOffUpperArm;

  return composeExercise({
    id: c.id,
    catalogId: c.catalogId,
    name: c.name,
    defaultLoadKg: c.loadKg,
    loadUnit: "perSide",
    machines: bench,
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat: BenchSeat = {
        seat: machine.surfaces!.seat,
        back: machine.surfaces!.back,
        seatAlong: c.seatAlong,
        stanceX: c.stanceX ?? 0.2,
        heelZ: c.heelZ,
        head: true,
        flat,
      };
      const handle = propHandles("prop-dumbbell").grip;
      const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
      const grasps = [graspProp("L", "dbL", handle, "press"), graspProp("R", "dbR", handle, "press")];
      const riser = c.riserKg ? benchRiserPlate(bench, "riser", c.riserKg) : null;

      const base = flat
        ? { ...POSTURE_HINTS.supineFlat, "root.y": 0.6, "root.z": 0.05, "root.pitch": -88, "hip.flex": 10, "knee.flex": 80 }
        : c.backAngle > 70
          ? { ...POSTURE_HINTS.seated, "root.y": seat.seat.origin[1] + 0.1, "root.z": seat.seat.origin[2] + c.seatAlong, "root.pitch": -(c.backAngle - 80) - 8, "hip.flex": 80 }
          : {
              ...POSTURE_HINTS.incline45,
              "root.y": seat.seat.origin[1] + 0.1,
              "root.z": seat.seat.origin[2] + c.seatAlong,
              "root.pitch": -c.backAngle,
              "hip.flex": 85 - c.backAngle,
            };
      const top =
        c.kind === "bench"
          ? { ...base, "lumbar.flex": -4, "thoracic.flex": -2, "neck.flex": 4, "clavicle.prot": -14, "shoulder.elev": 80, "shoulder.plane": 85, "shoulder.twist": 0, "elbow.flex": 8, "forearm.pron": c.neutral ? 0 : 50, "wrist.flex": -10 }
          : { ...base, "lumbar.flex": -4, "thoracic.flex": -2, "neck.flex": 4, "clavicle.prot": -6, "shoulder.elev": 165, "shoulder.plane": 40, "shoulder.twist": 0, "elbow.flex": 8, "forearm.pron": 60, "wrist.flex": -10 };
      const bottom =
        c.kind === "bench"
          ? { ...top, "clavicle.prot": -18, "shoulder.elev": c.neutral ? 40 : 65, "shoulder.plane": c.neutral ? -10 : 20, "shoulder.twist": -40, "elbow.flex": 100 }
          : { ...top, "clavicle.prot": -10, "shoulder.elev": 85, "shoulder.plane": 20, "shoulder.twist": -70, "elbow.flex": 100, "forearm.pron": 80 };

      const checks: FormCheck[] = [
        stayOnBenchCheck(c.cues.bench, seat),
        checkControlledLowering(c.cues.lower, "toStart"),
        feetFlatCheck(c.cues.feet),
        checkFlatBack(c.cues.back, 8),
        {
          id: "blades-back",
          label: "Shoulder blades held back",
          cue: c.cues.blades,
          evaluate: (context) =>
            everyFrame(
              context,
              (_, a) => Math.max(deg(a["clavicle_L.prot"]), deg(a["clavicle_R.prot"])),
              -6,
              "° of protraction (retracted is negative)",
            ),
        },
        {
          id: "flare",
          label: c.cues.flareLabel,
          cue: c.cues.flare,
          evaluate: ({ body, frames, bottom: b }) => {
            const values = SIDES.map((side) => flare(body, frames[b], side));
            return {
              pass: values.every((v) => v >= c.flare[0] - 3 && v <= c.flare[1] + 3),
              measured: `elbow flare ${values.map((v) => v.toFixed(0)).join("° and ")}° at the bottom (${c.flare[0]}° to ${c.flare[1]}°)`,
            };
          },
        },
        {
          id: "forearms-vertical",
          label: "Forearms stay vertical",
          cue: c.cues.forearms,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => Math.max(...SIDES.map((side) => forearmTilt(context.body, frame, side))),
              15,
              "° of forearm lean",
            ),
        },
        {
          id: "handles",
          label: c.neutral ? "Palms face each other" : "Handles along the upper arms",
          cue: c.cues.handles,
          evaluate: (context) =>
            c.neutral
              ? everyFrame(context, (frame) => Math.max(...SIDES.map((side) => handleOffBody(context.body, frame, side))), 25, "° off the body's length")
              : (() => {
                  const off = Math.max(...SIDES.map((side) => handleOffUpperArm(context.body, context.frames[context.bottom], side)));
                  return { pass: off <= 25, measured: `handles ${off.toFixed(0)}° off the upper arms at the bottom` };
                })(),
        },
        {
          id: "lockout",
          label: c.kind === "bench" ? "Arms straight up over the shoulders" : "Elbows straight, dumbbells over the shoulders",
          cue: c.cues.top,
          evaluate: ({ body, frames, angles, top: t }) => {
            const elbow = Math.max(deg(angles[t]["elbow_L.flex"]), deg(angles[t]["elbow_R.flex"]));
            const off = Math.max(...SIDES.map((side) => handOffShoulder(body, frames[t], side)));
            const limit = 15;
            return {
              pass: elbow <= limit && off <= 0.08,
              measured: `elbows ${elbow.toFixed(0)}° bent, hands ${(off * 100).toFixed(1)} cm off plumb over the shoulders at the top`,
            };
          },
        },
        c.kind === "bench"
          ? {
              id: "depth",
              label: "Hands reach chest level",
              cue: c.cues.bottom,
              evaluate: ({ body, frames, bottom: b }) => {
                const above = Math.max(...SIDES.map((side) => aboveChest(body, frames[b], side)));
                return { pass: above <= 0.02, measured: `handles finish ${(above * 100).toFixed(1)} cm above the front of the chest` };
              },
            }
          : {
              id: "depth",
              label: "Elbows finish below the shoulders",
              cue: c.cues.bottom,
              evaluate: (context) => {
                const below = worstOver(context, (frame, side) => elbowBelowShoulder(context.body, frame, side), "max");
                return { pass: below >= 0.02, measured: `elbows reach ${(below * 100).toFixed(1)} cm below the shoulders at the bottom` };
              },
            },
      ];

      const flareGoal = (lo: number, hi: number, weight: number) => bothWithin((frame, side) => flare(body, frame, side), lo, hi, weight);
      return {
        hints: { start: top, end: bottom },
        goals: [
          ...lieOnBench(body, seat),
          mirrored(body, 120),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `clavicle_${side}.prot`, -28, -10, 60),
            // "Mostly straight wrists... a stable grip that you will maintain throughout your set".
            angleWithin(body, `wrist_${side}.flex`, -25, 0, 60),
            // Cocked back this far, the handle in the heel of the palm sits over the forearm.
            lockAngle(body, `wrist_${side}.flex`, -20, 30),
            angleWithin(body, `wrist_${side}.dev`, -10, 10, 60),
            angleWithin(body, `ankle_${side}.inv`, -3, 3, 60),
          ]),
          // "Forearms vertical... wrists and dumbbells stacked over the elbows" through the whole press.
          bothWithin((frame, side) => forearmTilt(body, frame, side), 0, 11, 4),
          // Pressing "upward and inward" keeps the hands a touch inside the line of the elbows, so the triceps hold
          // the elbow through the whole rep instead of the load passing first one side of it and then the other.
          c.kind === "bench"
            ? bothWithin((frame, side) => forearmFoldLean(body, frame, side), 5, 10, 4)
            : bothWithin((frame, side) => forearmFoldLean(body, frame, side), 7, 9, 8),
          bothWithin((frame, side) => handleRead(body, frame, side), 0, 15, 2),
          // The press runs from beside the chest to over the shoulders; the hands never come in past the shoulders.
          bothWithin((frame, side) => handOutsideShoulder(body, frame, side) * 100, -2, 40, 6),
          // ...and the elbows travel out to the sides, never swinging in under the dumbbells.
          bothWithin((frame, side) => elbowOutsideShoulder(body, frame, side) * 100, 0, 60, 6),
          // Overhead the elbows keep their flare the whole way, "upward and inward" and back "outward and downward";
          // seen from above along the torso the flare is defined at every height.
          ...(c.kind === "overhead" ? [flareGoal(c.flare[0] + 4, c.flare[1], 2)] : []),
          dumbbellsClearOfBody(body, 150),
          dumbbellsOffTrunk(body, 300, ["chest", "abdomen"]),
          upperArmsOffPad(body, ctx.equipment, "adjustable-bench.back_pad", 300),
          lockAngle(body, "lumbar.flex", -4, 20),
          lockAngle(body, "thoracic.flex", -2, 20),
        ],
        effort: true,
        keyGoals: {
          start: [
            // Dumbbells finish just short of a locked elbow, clear of the 3° to 12° where the joint's stop takes over
            // from the triceps: finishing inside it switches them off and back on at every lockout.
            ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 12.5, 14, 120)),
            bothWithin((_frame, side) => handOffShoulder(body, _frame, side) * 100, 0, 5, 3),
            // Over the shoulders and a touch toward where the dumbbells come down (the chest, or the sides of the
            // shoulders overhead), so the load stays on one side of the shoulder as the descent starts instead of
            // rocking across it.
            c.kind === "bench"
              ? bothWithin((frame, side) => (anchorPoint(body, frame, `press_${side}`).z - frame.pos[body.index[`shoulder_${side}`]].z) * 100, 3, 6, 6)
              : bothWithin((frame, side) => handOutsideShoulder(body, frame, side) * 100, 2, 5, 6),
          ],
          end: [
            flareGoal(c.flare[0] + 4, c.flare[1] - 2, 3),
            c.kind === "bench"
              ? bothWithin((frame, side) => aboveChest(body, frame, side) * 100, -2, 1, 40)
              : bothWithin((frame, side) => elbowBelowShoulder(body, frame, side) * 100, 3, 8, 6),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        // A controlled press, a little slower than the default rep: arms held plumb at lockout carry almost no
        // torque at the shoulder, so a brisk stop there swings the load from one side of the joint to the other.
        tempo: { lower: 2.2, bottom: 0.3, raise: 2, top: 0.4 },
        progress: (frame) => -anchorPoint(body, frame, "press_L").y,
        ground: flat ? "sacrum" : "pelvisBottom",
        props: riser ? [...props, riser.prop] : props,
        propState: (frame) => [...props.map((prop) => carryProp(body, frame, prop, grasps)), ...(riser ? [riser.state] : [])],
        grasps,
        loads: SIDES.map((side) => ({ anchor: `press_${side}`, share: 1, grip: "press" as const })),
        support: { kind: flat ? "lying" : "seated", passive: ["hip", "knee", "ankle", "lumbar", "thoracic", "neck"] },
        required: benchContacts(seat),
        checks,
        cameraHint: c.camera,
      };
    },
  });
}
