import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { deg, type Vec3 } from "../math";
import { armMultiFlightMachine, type MultiFlightState } from "../machines";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { checkOnAxle, handleReach, holdOnAxle, leverAngles, stackLoads, type LeverRig } from "./_arm-lever";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { spanOf } from "./_standing-cable";

const MACHINE = "arm-multi-flight";
const sideName = (side: Side) => (side === "L" ? "Left" : "Right");

/** "You can keep your elbow fully straight or maintain a slight bend in your elbow throughout the exercise." */
const SIDE_ON_ELBOW = [4, 18] as const;
/**
 * Where the hand holds the side-on handle, from its centre toward its tip (m). The placement leaves the tip 5 cm
 * outside the thigh, so the handle sweeps past it; the arm hangs a few degrees out from the side to reach.
 */
const SIDE_ON_AT = 0.15;

/**
 * How far the right upper arm points forward of hanging in the sagittal plane, in degrees: 90 is level in front, 180
 * straight up, negative behind the body.
 */
function armForward(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  return deg(Math.atan2(elbow.z - shoulder.z, shoulder.y - elbow.y));
}

const facing = new Vector3();
/** How far the pelvis has turned off facing +Z, in degrees, positive toward the lifter's left. */
function pelvisYaw(frame: Frame): number {
  facing.set(0, 0, 1).applyQuaternion(frame.rot[0]);
  return deg(Math.atan2(facing.x, facing.z));
}

function restHandBesideThigh(body: Body, side: Side, weight: number): Goal {
  const hand = new Vector3();
  const thigh = new Vector3();
  return ({ frame, push }) => {
    anchorPoint(body, frame, `palm_${side}`, hand);
    anchorPoint(body, frame, `thighOuter_${side}`, thigh);
    push(weight * (hand.x - thigh.x - sideSign(side) * 0.04));
    push(weight * (hand.y - thigh.y - 0.06));
    // The elbow hangs straight under its shoulder and its slight bend carries the hand forward, which sets how the
    // upper arm is turned.
    const shoulder = frame.pos[body.index[`shoulder_${side}`]];
    const elbow = frame.pos[body.index[`elbow_${side}`]];
    push(weight * (elbow.x - shoulder.x - sideSign(side) * 0.02));
    push(weight * (elbow.z - shoulder.z));
    push(weight * (hand.z - elbow.z - 0.045));
  };
}

/**
 * A ball joint's raw rotation kept small. Its angle windows read the limb's orientation, which a rotation that has wound
 * a full turn round reads as unchanged, so they alone let the solve spin the joint through a turn in a frame or two.
 */
function unwound(body: Body, joint: string, maxRad: number, weight = 100): Goal {
  const start = body.joints.find((j) => j.name === joint)!.dofStart;
  return ({ q, push }) => {
    for (let k = 0; k < 3; k++) push(weight * Math.max(0, Math.abs(q[start + k]) - maxRad));
  };
}

/** The spine and neck held square: no side bend or twist, which a one-handed lever otherwise pulls the trunk into. */
function squareTrunk(body: Body): Goal[] {
  return [
    ...["lumbar", "thoracic"].flatMap((j) => [angleWithin(body, `${j}.bend`, -2, 2, 80), angleWithin(body, `${j}.twist`, -2, 2, 80)]),
    angleWithin(body, "neck.twist", -4, 4, 40),
    angleWithin(body, "neck.bend", -4, 4, 40),
    unwound(body, "neck", 0.3),
    within(({ frame }) => pelvisYaw(frame), -3, 3, 200),
  ];
}

export interface SideOnOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /**
   * Front raise and pullover face away from the unused arm, which hangs behind the lifter; the shoulder extension
   * faces it, so it hangs in front and the working arm sweeps behind.
   */
  move: "front-raise" | "pullover" | "extension";
  cues: { pivot: string; grip: string; elbow: string; start: string; finish: string; still: string; lower: string; feet: string; chest?: string; blade?: string };
}

/**
 * The standing multi flight turned side-on (`yawDeg: 90`), its axles along the lifter's X: the right shoulder on one
 * carriage's axle, the right arm swinging forward or back in the sagittal plane, the left hand by the side. The
 * lifter stands off to the side of the working lever so his hand takes the long handle near its tip, and the handle
 * never crosses his body.
 */
export function sideOnFlight(o: SideOnOptions) {
  // Turned a quarter, machine +Z runs to the lifter's left and machine +X backward; the column stands to his right.
  const facingUnused = o.move === "extension";
  const arm: "L" | "R" = facingUnused ? "L" : "R";
  const other: "L" | "R" = arm === "L" ? "R" : "L";
  const place = { yawDeg: 90, pos: [-0.36, 0, facingUnused ? 0.1 : -0.28] as Vec3 };
  // The working arm's start: hanging just forward (front raise), just behind (extension) or up overhead (pullover).
  const [startDeg, endDeg] = { "front-raise": [8, 92], extension: [-8, -45], pullover: [140, 8] }[o.move];
  // The swing from hanging, positive to the machine arm's own side: forward for arm_R, back for arm_L.
  const swing = (forward: number) => (arm === "R" ? forward : -forward);
  // The pullover's highest start pin holds the arm up in front of the face, clear of the head.
  const restDeg = o.move === "pullover" ? swing(147) : 0;
  const keyState = (s: Partial<MultiFlightState>) => ({ ...s, [`restDeg${arm}`]: restDeg }) as Partial<MultiFlightState>;
  const rig: LeverRig = {
    still: armMultiFlightMachine({ ...place, ...keyState({}) }),
    // Only the right hand holds a handle; the rig's left entry names the unused arm so the two never share a cam.
    pivot: { L: `arm_${other}`, R: `arm_${arm}` },
    handle: { L: `handle_${other}`, R: `handle_${arm}` },
  };
  // Each move swings the arm positively away from its start pin, except the pullover, which comes down off its high pin.
  const falls = o.move === "pullover" ? 1 : -1;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "perSide",
    laterality: "unilateral",
    machines: (body) => {
      const angles = leverAngles(body, rig);
      return armMultiFlightMachine({ ...place, ...keyState({}), drive: (frame) => ({ [`swingDeg${arm}`]: angles(frame).R }) as Partial<MultiFlightState> });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const deck = machine.surfaces!.deck;
      // Facing the unused arm, the working handle's set facing is forward; the hand holds it from behind, palm back.
      const grasp: Grasp = { ...machine.grasp("R", `handle_${arm}`), ...(facingUnused ? { orient: false } : {}) };
      const forward = (frame: Frame) => armForward(body, frame, "R");
      const checks: FormCheck[] = [
        checkOnAxle(body, rig, "shoulder", o.cues.pivot, 5, ["R"]),
        {
          id: "arm-start",
          label: o.move === "pullover" ? "Starts with the arm overhead" : "Starts with the arm pointing down",
          cue: o.cues.start,
          evaluate: ({ frames }) => {
            const a = forward(frames[0]);
            const pass = o.move === "pullover" ? a >= 132 : Math.abs(a) <= 15;
            return { pass, measured: `upper arm ${a.toFixed(0)}° forward of hanging at the start` };
          },
        },
        {
          id: "arm-finish",
          label: { "front-raise": "Handle lifted to shoulder height", pullover: "Arm swept down to the thigh", extension: "Arm driven behind the body" }[o.move],
          cue: o.cues.finish,
          evaluate: ({ frames, sequence }) => {
            const a = forward(frames[sequence.phases[0].to]);
            const pass = o.move === "front-raise" ? a >= 85 && a <= 125 : o.move === "pullover" ? a <= 15 : a <= -40;
            return { pass, measured: `upper arm ${a.toFixed(0)}° forward of hanging at the end of the ${o.move === "pullover" ? "pull" : "lift"}` };
          },
        },
        {
          id: "elbow-straight",
          label: "Elbow straight or slightly bent",
          cue: o.cues.elbow,
          evaluate: (context) => everyFrame(context, (_, a) => deg(a["elbow_R.flex"]), 25, "° of elbow bend"),
        },
        {
          id: "palm-back",
          label: "Overhand grip",
          cue: o.cues.grip,
          evaluate: ({ angles }) => {
            const pron = deg(angles[0]["forearm_R.pron"]);
            return { pass: pron >= 50, measured: `forearm turned ${pron.toFixed(0)}° palm-back at the start` };
          },
        },
        {
          id: "body-still",
          label: "Legs and torso stay still",
          cue: o.cues.still,
          evaluate: (context) => {
            const { range } = spanOf(context, (frame) => anchorPoint(body, frame, "sternum").z);
            return { pass: range * 100 <= 3, measured: `chest moves ${(range * 100).toFixed(1)} cm fore and aft` };
          },
        },
        ...(o.cues.chest
          ? [
              {
                id: "ribs-down",
                label: "Proud chest, no arched low back",
                cue: o.cues.chest,
                evaluate: (context) => everyFrame(context, (_, a) => -deg(a["lumbar.flex"]), 10, "° of low-back arch"),
              } satisfies FormCheck,
            ]
          : []),
        ...(o.cues.blade
          ? [
              {
                id: "blade-back",
                label: "Shoulder blade pulled back at the end",
                cue: o.cues.blade,
                evaluate: ({ angles, sequence }) => {
                  const prot = deg(angles[sequence.phases[0].to]["clavicle_R.prot"]);
                  return { pass: prot <= 0, measured: `shoulder blade ${prot.toFixed(0)}° protracted at the end` };
                },
              } satisfies FormCheck,
            ]
          : []),
        {
          id: "feet-on-deck",
          label: "Feet flat on the foot plate",
          cue: o.cues.feet,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => Math.max(...SIDES.flatMap((s) => ["heel", "ballIn"].map((p) => Math.abs(anchorPoint(body, frame, `${p}_${s}`).y - deck.origin[1])))) * 100,
              1.5,
              " cm off the foot plate",
            ),
        },
        checkControlledLowering(o.cues.lower, "toEnd"),
      ];
      const stand = {
        ...POSTURE_HINTS.standing,
        "root.y": POSTURE_HINTS.standing["root.y"] + deck.origin[1],
        "root.z": -0.1,
        "hip.flex": 4,
        "knee.flex": 5,
        "shoulder_R.plane": startDeg < 0 ? -90 : 90,
        "shoulder_R.elev": Math.abs(startDeg),
        "shoulder_R.twist": 0,
        "elbow_R.flex": 10,
        "forearm_R.pron": 80,
        "shoulder_L.elev": 6,
        "shoulder_L.plane": 40,
        "elbow_L.flex": 10,
        "forearm_L.pron": 10,
      };
      const end = { ...stand, "shoulder_R.plane": endDeg < 0 ? -90 : 90, "shoulder_R.elev": Math.abs(endDeg), ...(o.move === "extension" ? { "clavicle_R.prot": -12 } : {}) };
      const goals: Goal[] = [
        // The pullover's stack pulls the raised hand back over the head, so the feet stand further back under it.
        ...plantBothFeet(body, 0.12, o.move === "pullover" ? -0.25 : -0.2, 0.1, deck.origin[1], 140),
        ...holdOnAxle(body, rig, "shoulder", 0.02, 400, ["R"]),
        // Near the handle's tip, beside the thigh: the hand hangs under its shoulder and the handle runs out from it.
        ...holdGrasp(body, grasp, ctx.live, { style: "overhand", weight: 400, align: 16, at: SIDE_ON_AT }),
        angleWithin(body, "elbow_R.flex", SIDE_ON_ELBOW[0], SIDE_ON_ELBOW[1], 60),
        // The working shoulder stays down: the lever, not a shrug, carries the arm past the head.
        // The extension's blade only ever draws back as the arm drives behind; it never rolls forward first.
        ...(o.move === "extension" ? [angleWithin(body, "clavicle_R.prot", -18, 0, 80)] : [angleWithin(body, "clavicle_R.elev", -4, 6, 80)]),
        // The arm sweeps in one plane beside the body, just outside its shoulder.
        within(({ frame }) => frame.pos[body.index.shoulder_R].x - frame.pos[body.index.elbow_R].x, 0.01, 0.06, 200),
        angleWithin(body, "forearm_R.pron", 60, 88, 60),
        angleWithin(body, "wrist_R.flex", -10, 10, 40),
        // The free arm hangs relaxed by the side. Its shoulder angles are undefined while it hangs, so its hand is placed instead.
        restHandBesideThigh(body, "L", 300),
        unwound(body, "shoulder_L", 0.6),
        angleWithin(body, "clavicle_L.elev", -4, 4, 60),
        angleWithin(body, "clavicle_L.prot", -4, 6, 60),
        lockAngle(body, "elbow_L.flex", 10, 60),
        angleWithin(body, "forearm_L.pron", 0, 30, 40),
        angleWithin(body, "wrist_L.flex", -8, 8, 40),
        ...squareTrunk(body),
        ...SIDES.map((s) => angleWithin(body, `hip_${s}.rot`, -4, 8, 60)),
        // "Proud chest": the trunk upright and the low back neither rounded nor arched.
        angleWithin(body, "lumbar.flex", -6, 4, 60),
        angleWithin(body, "thoracic.flex", -6, 4, 60),
        angleWithin(body, "knee_L.flex", 2, 10, 40),
        angleWithin(body, "knee_R.flex", 2, 10, 40),
        angleWithin(body, "neck.flex", -4, 6, 80),
      ];
      return {
        hints: { start: stand, end },
        goals,
        effort: true,
        steady: [
          (frame) => anchorPoint(body, frame, "sternum").z,
          (frame) => frame.pos[0].x,
          (frame) => frame.pos[0].y,
          (frame) => frame.pos[0].z,
          (frame) => frame.pos[body.index.elbow_L].x,
          (frame) => frame.pos[body.index.elbow_L].z,
          (frame) => frame.pos[body.index.neck].x,
          (frame) => frame.pos[body.index.neck].z,
          (frame) => 5 * frame.rot[0].x,
        ],
        keyGoals: {
          start: [within(({ frame }) => forward(frame), startDeg - 4, startDeg + 4, 20)],
          end: [
            within(({ frame }) => forward(frame), endDeg - 4, endDeg + 4, 20),
            ...(o.move === "extension" ? [angleWithin(body, "clavicle_R.prot", -20, -8, 60)] : []),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        // The extension starts just behind hanging, where an arm swaying forward would read as progress too.
        progress: (frame) => (o.move === "extension" ? startDeg - forward(frame) : Math.abs(forward(frame) - startDeg)),
        ground: "heel_L",
        grasps: [grasp],
        // The stack lifts as the arm swings off its start pin; it falls back toward that pin.
        loads: stackLoads(rig, MACHINE, [grasp], handleReach(rig, "R"), falls, "hang"),
        support: { kind: "standing" },
        required: SIDES.flatMap((side) =>
          (["heel", "ballIn"] as const).map((p) => ({ label: `${sideName(side)} ${p}`, anchor: `${p}_${side}`, part: `${MACHINE}.deck` })),
        ),
        checks,
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: o.move === "pullover" ? ["Pull", "Bottom", "Return", "Stretch"] : ["Raise", "Top", "Lower", "Bottom"],
        // The extension sweeps the arm behind the body, seen from behind its free side; the column hides it from the other.
        cameraHint: { view: "Side", azimuthDeg: o.move === "extension" ? 150 : 70, elevationDeg: 12 },
      };
    },
  });
}

export interface HingedFlyOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** The arms that fly: both, or the right alone with the left hand holding the other handle still. */
  working: Side[];
  cues: { setup: string; grip: string; finish: string; hinge: string; elbows: string; lower: string; feet: string; free?: string };
}

/**
 * Each carriage's swing toward the other at the start: the hands close together under the chest, not touching. One
 * arm alone starts "with the handle under your shoulder".
 */
const FLY_START = { both: -12, one: 0 };
const FLY_END = 82;
/** Where the hand holds the fly handle, from its centre toward its tip (m). */
const FLY_AT = 0.05;

/**
 * The rear delt fly on the multi flight, facing the column (`yawDeg: 180`) in a held hip hinge: the carriages lowered
 * to the shoulders, the axles running fore and aft through them, the arms swinging out from hanging under the chest
 * to level with the shoulders. Facing the column, the lifter's right hand holds the machine's left arm.
 */
export function hingedFly(o: HingedFlyOptions) {
  const both = o.working.length === 2;
  const free: Side | undefined = both ? undefined : o.working[0] === "R" ? "L" : "R";
  const ARM: Record<Side, "L" | "R"> = { L: "R", R: "L" };
  const start = both ? FLY_START.both : FLY_START.one;
  const AXLE_Y = 1.2;
  // Close enough that the hands, held near the handles' middles, hang straight under the shoulders.
  const place = { yawDeg: 180, pos: [0, 0, 0.08] as Vec3 };
  const state = { axleYL: AXLE_Y, axleYR: AXLE_Y, restDegL: start, restDegR: start };
  const rig: LeverRig = {
    still: armMultiFlightMachine({ ...place, ...state }),
    pivot: { L: `arm_${ARM.L}`, R: `arm_${ARM.R}` },
    handle: { L: `handle_${ARM.L}`, R: `handle_${ARM.R}` },
  };
  const swingOf = (body: Body) => leverAngles(body, rig);
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: both ? "total" : "perSide",
    ...(both ? {} : { laterality: "unilateral" as const }),
    machines: (body) => {
      const angles = swingOf(body);
      return armMultiFlightMachine({
        ...place,
        ...state,
        drive: (frame) => {
          const a = angles(frame);
          return {
            [`swingDeg${ARM.L}`]: free === "L" ? start : a.L,
            [`swingDeg${ARM.R}`]: free === "R" ? start : a.R,
          } as Partial<MultiFlightState>;
        },
      });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const deck = machine.surfaces!.deck;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${ARM[side]}`));
      const working = grasps.filter((g) => o.working.includes(g.side));
      const angles = swingOf(body);
      const trunkForward = (frame: Frame) => {
        const pelvis = frame.pos[0];
        const neck = frame.pos[body.index.neck];
        return deg(Math.atan2(neck.z - pelvis.z, neck.y - pelvis.y));
      };
      const checks: FormCheck[] = [
        checkOnAxle(body, rig, "shoulder", o.cues.setup, 5, o.working),
        {
          id: "elbows-shoulder-height",
          label: both ? "Elbows rise to shoulder height" : "Elbow rises to shoulder height",
          cue: o.cues.finish,
          evaluate: ({ frames, sequence }) => {
            const frame = frames[sequence.phases[0].to];
            const low = Math.max(...o.working.map((s) => frame.pos[body.index[`shoulder_${s}`]].y - frame.pos[body.index[`elbow_${s}`]].y));
            return { pass: low <= 0.05, measured: `elbow ${(low * 100).toFixed(1)} cm below the shoulder at the top` };
          },
        },
        {
          id: "held-hinge",
          label: "Hinged torso held still",
          cue: o.cues.hinge,
          evaluate: (context) => {
            const { lo, hi } = spanOf(context, (frame) => trunkForward(frame));
            return { pass: lo >= 45 && hi <= 80 && hi - lo <= 3, measured: `trunk ${lo.toFixed(0)}–${hi.toFixed(0)}° forward of upright` };
          },
        },
        checkFlatBack(o.cues.hinge, 8),
        checkNeutralNeck(o.cues.hinge),
        {
          id: "elbows-soft",
          label: "Elbows slightly bent and still",
          cue: o.cues.elbows,
          evaluate: (context) => {
            const worst = Math.max(...o.working.map((s) => spanOf(context, (_, i) => deg(context.angles[i][`elbow_${s}.flex`])).hi));
            const change = Math.max(...o.working.map((s) => spanOf(context, (_, i) => deg(context.angles[i][`elbow_${s}.flex`])).range));
            return { pass: worst <= 25 && change < 10, measured: `elbow bend up to ${worst.toFixed(0)}°, changing ${change.toFixed(0)}°` };
          },
        },
        {
          id: "palms-in",
          label: "Palms face each other",
          cue: o.cues.grip,
          evaluate: ({ angles: a }) => {
            const worst = Math.max(...o.working.map((s) => Math.abs(deg(a[0][`forearm_${s}.pron`]))));
            return { pass: worst <= 30, measured: `forearm turned ${worst.toFixed(0)}° from neutral at the start` };
          },
        },
        ...(both
          ? [
              {
                id: "hands-close",
                label: "Hands start close together",
                cue: o.cues.lower,
                evaluate: ({ frames }) => {
                  const [l, r] = grasps.map((g) => gripCenter(body, frames[0], g.side, g.grip, g.handle.radius));
                  const gap = l.distanceTo(r);
                  return { pass: gap >= 0.06 && gap <= 0.25, measured: `hands ${(gap * 100).toFixed(0)} cm apart at the start` };
                },
              } satisfies FormCheck,
            ]
          : []),
        {
          id: "feet-on-deck",
          label: "Feet flat on the foot plate",
          cue: o.cues.feet,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => Math.max(...SIDES.flatMap((s) => ["heel", "ballIn"].map((p) => Math.abs(anchorPoint(body, frame, `${p}_${s}`).y - deck.origin[1])))) * 100,
              1.5,
              " cm off the foot plate",
            ),
        },
        checkControlledLowering(o.cues.lower, "toEnd"),
      ];
      const hinge = {
        ...POSTURE_HINTS.standing,
        "root.y": 0.92 + deck.origin[1],
        "root.z": -0.12,
        "root.pitch": 60,
        "hip.flex": 68,
        "hip.abd": 4,
        "knee.flex": 20,
        "ankle.dorsi": 10,
        "lumbar.flex": 2,
        "thoracic.flex": 4,
        "neck.flex": -10,
        "shoulder.elev": 80,
        "shoulder.plane": 88,
        "shoulder.twist": 0,
        "elbow.flex": 14,
        "forearm.pron": 5,
      };
      const out = Object.fromEntries(o.working.flatMap((s) => [[`shoulder_${s}.plane`, 0], [`shoulder_${s}.elev`, 88], [`clavicle_${s}.prot`, -12]]));
      return {
        hints: { start: hinge, end: { ...hinge, ...out } },
        goals: [
          ...plantBothFeet(body, 0.13, -0.2, 0.1, deck.origin[1], 140),
          // Standing centred, both shoulders sit on their axles; a free hand holds its still handle where it hangs.
          ...holdOnAxle(body, rig, "shoulder", 0.02, 400, SIDES),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 400, align: 16, at: FLY_AT })),
          ...squareTrunk(body),
          ...SIDES.flatMap((s) => [
            angleWithin(body, `elbow_${s}.flex`, 8, 22, 60),
            angleWithin(body, `forearm_${s}.pron`, -15, 20, 40),
            angleWithin(body, `wrist_${s}.flex`, -12, 12, 40),
            angleWithin(body, `knee_${s}.flex`, 15, 28, 60),
            angleWithin(body, `hip_${s}.flex`, 55, 85, 60),
          ]),
          ...(both ? [mirrored(body, 40)] : []),
          within(({ frame }) => trunkForward(frame), 50, 70, 200),
          lockAngle(body, "lumbar.flex", 2, 60),
          lockAngle(body, "thoracic.flex", 5, 60),
          lockAngle(body, "neck.flex", -8, 8),
        ],
        effort: true,
        steady: [
          (frame) => 5 * frame.pos[0].y,
          (frame) => 5 * frame.pos[0].z,
          (frame) => trunkForward(frame),
          (frame) => 5 * frame.pos[body.index.knee_L].z,
        ],
        keyGoals: {
          start: o.working.map((s) => within(({ frame }) => angles(frame)[s], start - 2, start + 3, 20)),
          end: o.working.map((s) => within(({ frame }) => angles(frame)[s], FLY_END - 6, FLY_END + 4, 20)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => angles(frame)[o.working[0]],
        ground: "heel_L",
        grasps,
        // Each carriage arm falls back toward its start pin; the held arm sits on its pin and carries nothing.
        loads: stackLoads({ ...rig, shared: false }, MACHINE, working, handleReach(rig, o.working[0]), -1, "hang"),
        support: { kind: "standing" },
        required: SIDES.flatMap((side) =>
          (["heel", "ballIn"] as const).map((p) => ({ label: `${sideName(side)} ${p}`, anchor: `${p}_${side}`, part: `${MACHINE}.deck` })),
        ),
        checks,
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Fly", "Top", "Lower", "Bottom"],
        cameraHint: { view: "Angle", azimuthDeg: -130, elevationDeg: 20 },
      };
    },
  });
}
