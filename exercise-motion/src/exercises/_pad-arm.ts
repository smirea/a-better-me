import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../body";
import type { FormCheck, LoadAttachment } from "../exercise";
import { everyFrame } from "../checks";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, preacherCurlMachine, stackShare, type MachineInstance } from "../machines";
import type { PivotSpec } from "../contracts";
import type { PropDef, PropState } from "../equipment";
import { checkFeetPlanted, plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkShouldersSet, checkWristsNeutral, holdShouldersSet } from "./_arms";
import { BIACROMIAL } from "./_form";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * How far the back of the upper arm is off the pad, in metres. The elbow is read at its joint centre, less the arm's
 * own half-thickness behind it: the olecranon's tip turns away from the pad as the elbow bends, though the elbow
 * still rests on it.
 */
const ARM_HALF = 0.045;
const STRAIGHT = 6;

export interface PadArmOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  rig: PadArmRig;
  /** A curl lifts the load as the elbows bend; an extension, as they straighten from bent. */
  mode: "curl" | "extension";
  style: "underhand" | "overhand" | "neutral";
  /** Elbow bend at the bent end of the rep (deg): the handles close on the face or the head past it. */
  bentDeg: number;
  /** The seated posture both ends share, without the elbows. */
  sitting: Record<string, number>;
  /** The base of the neck's depth behind the pad's top edge (m): the armpits sit just over it. */
  shouldersBehindPad: [number, number];
  cues: { pad: string; pivot: string; grip: string; wrists: string; start: string; still: string; lower: string; feet: string };
}

// oxlint-disable-next-line typescript/no-explicit-any -- each rig's own state stays behind `make`.
type AnyMachine = MachineInstance<any>;

interface RigLoads {
  loads: LoadAttachment[];
  props?: PropDef[];
  propState?: (frame: Frame, extras: number[]) => PropState[];
}

/** A pad-supported lever machine as the pad-arm reps drive and load it. */
export interface PadArmRig {
  machineId: string;
  /** The machine with its lever at `curlDeg` of elbow bend each frame, or at rest without a drive. */
  make(curlDeg?: (frame: Frame) => number): AnyMachine;
  /** Degrees of curl per degree the lever turns about its pivot's own axis. */
  curlPerTurn: 1 | -1;
  loads(o: { grasps: Grasp[]; machine: AnyMachine; still: AnyMachine; pivot: PivotSpec; bindHandles: Record<Side, Vec3>; curl: boolean; loadKg: number }): RigLoads;
}

/** The pin-loaded pad levers (`arm-pad-levers.ts`): the stack resists with the same moment at every angle. */
export function stackRig(machineId: string, factory: (o?: { drive?: (frame: Frame) => { curlDeg: number } }) => AnyMachine): PadArmRig {
  const spec = machineSpec(machineId);
  const share = stackShare(spec, spec.params.reach as number, 2);
  return {
    machineId,
    make: (curlDeg) => factory(curlDeg ? { drive: (frame) => ({ curlDeg: curlDeg(frame) }) } : {}),
    curlPerTurn: 1,
    // The stack falls back by turning the lever back toward where the pins rest it.
    loads: ({ grasps, pivot, curl }) => ({ loads: grasps.map((g) => leverLoad(g, share, pivot, curl ? -1 : 1)) }),
  };
}

/**
 * The plate-loaded preacher (`preacherCurlMachine`), its horn re-pinned behind the lever for extensions. Its lever
 * curls by turning negatively about +X.
 */
export function platePreacherRig(mode: "curl" | "extension"): PadArmRig {
  const horn = machineSpec("preacher-curl-machine").anchors.points!.horn_L;
  return {
    machineId: "preacher-curl-machine",
    make: (curlDeg) => preacherCurlMachine({ mode, ...(curlDeg ? { drive: (frame: Frame) => ({ curlDeg: curlDeg(frame) }) } : {}) }),
    curlPerTurn: -1,
    loads: ({ grasps, machine, still, pivot, bindHandles, loadKg }) => {
      const at = still.pointAt(horn.pos as Vec3, horn.node);
      const plates = hornPlates(machine, loadKg);
      // One plate horn on the lever, shared by both hands.
      return { loads: grasps.map((g) => hornLoad(g, 0.5, pivot, at, bindHandles[g.side], "hang")), props: plates.props, propState: plates.states };
    },
  };
}

export function padArmExercise(o: PadArmOptions) {
  const curl = o.mode === "curl";
  const still = o.rig.make();
  const pivot = still.pivots!.lever;
  const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
  const part = (name: string) => `${o.rig.machineId}.${name}`;
  const elbowOffAxle = (body: Body, frame: Frame, side: Side) => {
    const e = frame.pos[body.index[`elbow_${side}`]];
    return Math.hypot(e.y - pivot.origin[1], e.z - pivot.origin[2]);
  };
  const [startFlex, endFlex] = curl ? [STRAIGHT, o.bentDeg] : [o.bentDeg, STRAIGHT];
  const label = (side: Side, what: string) => `${side === "L" ? "Left" : "Right"} elbow ${what}`;

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "total",
    machines: (body) => {
      const left = handOnLever(body, still.grasp("L", "handle_L"), pivot, bindHandles.L);
      const right = handOnLever(body, still.grasp("R", "handle_R"), pivot, bindHandles.R);
      // One lever under both hands follows their mean.
      return o.rig.make((frame) => o.rig.curlPerTurn * deg((left(frame) + right(frame)) / 2));
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat = machine.surfaces!.seat;
      const pad = machine.surfaces!.arm_pad;
      const padPoint = new Vector3(...pad.origin);
      const padNormal = new Vector3(...pad.normal);
      // The bar's palm normal is the curl's, palms up; held overhand, the thumbs alone set the roll.
      const grasps = SIDES.map((side) => ({ ...machine.grasp(side, `handle_${side}`), ...(o.style === "overhand" ? { orient: false } : {}) }));
      const load = o.rig.loads({ grasps, machine: machine as AnyMachine, still, pivot, bindHandles, curl, loadKg: o.loadKg });
      const checks: FormCheck[] = [
        {
          id: "arms-on-pad",
          label: "Elbows and upper arms stay on the pad",
          cue: o.cues.pad,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) =>
                Math.max(
                  ...SIDES.flatMap((s) =>
                    [anchorPoint(body, frame, `upperArmBack_${s}`).sub(padPoint).dot(padNormal), frame.pos[body.index[`elbow_${s}`]].clone().sub(padPoint).dot(padNormal) - ARM_HALF].map((gap) => gap * 100),
                  ),
                ),
              2,
              " cm off the pad",
            ),
        },
        {
          id: "elbows-on-axle",
          label: "Elbows in line with the lever's pivot",
          cue: o.cues.pivot,
          evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((s) => elbowOffAxle(body, frame, s))) * 100, 4, " cm from the axle"),
        },
        {
          id: "grip-width",
          label: curl ? "Hands about shoulder width apart" : "Hands on the handles, palms facing in",
          cue: o.cues.grip,
          evaluate: ({ frames }) => {
            const [l, r] = grasps.map((g) => gripCenter(body, frames[0], g.side, g.grip, g.handle.radius));
            const ratio = l.distanceTo(r) / BIACROMIAL;
            return { pass: ratio >= 0.7 && ratio <= 1.25, measured: `hands ${(l.distanceTo(r) * 100).toFixed(0)} cm apart, ${ratio.toFixed(2)} shoulder widths` };
          },
        },
        o.style === "overhand"
          ? {
              id: "palms-down",
              label: "Palms facing forward",
              cue: o.cues.grip,
              evaluate: (context) =>
                everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => 45 - deg(a[`forearm_${s}.pron`]))), 0, "° short of palms forward (45 - forearm rotation)"),
            }
          : o.style === "underhand"
          ? {
              id: "palms-up",
              label: "Palms angled upward",
              cue: o.cues.grip,
              evaluate: (context) =>
                everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`forearm_${s}.pron`]) + 45)), 0, "° short of palms up (forearm rotation + 45)"),
            }
          : {
              id: "palms-in",
              label: "Palms facing each other",
              cue: o.cues.grip,
              evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`forearm_${s}.pron`])))), 30, "° of forearm turn from neutral"),
            },
        checkWristsNeutral(o.cues.wrists, SIDES),
        ...SIDES.map(
          (side): FormCheck => ({
            id: `start-${side}`,
            label: label(side, curl ? "starts straight" : "starts bent"),
            cue: o.cues.start,
            evaluate: ({ angles }) => {
              const flex = deg(angles[0][`elbow_${side}.flex`]);
              return { pass: curl ? flex <= 12 : flex >= o.bentDeg - 8, measured: `${flex.toFixed(0)}° of elbow bend at the start` };
            },
          }),
        ),
        ...SIDES.map(
          (side): FormCheck => ({
            id: `full-range-${side}`,
            label: label(side, curl ? "fully bent" : "fully straight"),
            cue: o.cues.pad,
            evaluate: ({ angles, sequence }) => {
              const flex = deg(angles[sequence.phases[0].to][`elbow_${side}.flex`]);
              return { pass: curl ? flex >= o.bentDeg - 8 : flex <= 12, measured: `${flex.toFixed(0)}° of elbow bend at the end of the ${curl ? "curl" : "press"}` };
            },
          }),
        ),
        {
          id: "body-still",
          label: "Trunk stays still",
          cue: o.cues.still,
          evaluate: ({ frames }) => {
            const neck = frames.map((frame) => anchorPoint(body, frame, "traps"));
            const worst = Math.max(...neck.map((p) => p.distanceTo(neck[0]))) * 100;
            return { pass: worst <= 3, measured: `top of the trunk moves ${worst.toFixed(1)} cm through the rep` };
          },
        },
        checkShouldersSet(SIDES),
        checkFeetPlanted(o.cues.feet),
        checkControlledLowering(o.cues.lower, "toEnd"),
      ];
      const sitting = { "root.y": seat.origin[1] + 0.085, "root.z": seat.origin[2] + 0.1, ...o.sitting };
      return {
        hints: {
          start: { ...sitting, "elbow.flex": startFlex },
          end: { ...sitting, "elbow.flex": endFlex },
        },
        goals: [
          ...plantBothFeet(body, 0.15, seat.origin[2] + 0.3, 0.12, 0, 80),
          restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
          ...SIDES.flatMap((s) => [
            restOnPlane(body, `upperArmBack_${s}`, padPoint, padNormal, 200, 0.008),
            within(({ frame }) => frame.pos[body.index[`elbow_${s}`]].clone().sub(padPoint).dot(padNormal), ARM_HALF - 0.01, ARM_HALF + 0.005, 300),
            within(({ frame }) => sideSign(s) * frame.pos[body.index[`elbow_${s}`]].x, 0.15, 0.19, 300),
            within(({ frame }) => elbowOffAxle(body, frame, s), 0, 0.012, 600),
          ]),
          // A neutral grip takes its roll from the handle's palm normal: the style rule reads the thumb's way off the
          // live handle, which flips once the lever turns past about 110°.
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: o.style === "neutral" ? undefined : o.style, weight: 400, align: 16 })),
          mirrored(body, 40),
          ...holdShouldersSet(body, SIDES),
          ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -15, 15, 30)),
          ...(o.style === "neutral" ? SIDES.map((s) => angleWithin(body, `forearm_${s}.pron`, -20, 20, 40)) : []),
          within(({ frame }) => anchorPoint(body, frame, "traps").z - pad.origin[2], o.shouldersBehindPad[0], o.shouldersBehindPad[1], 200),
          // Sitting forward on the seat, close in behind the pad.
          within(({ frame }) => anchorPoint(body, frame, "pelvisBottom").z - seat.origin[2], 0.03, 0.1, 200),
          angleWithin(body, "lumbar.flex", -8, 6, 80),
          angleWithin(body, "thoracic.flex", -5, 8, 80),
          lockAngle(body, "neck.flex", 0, 6),
        ],
        effort: true,
        steady: [(frame) => frame.pos[body.index.thoracic].z, (frame) => frame.pos[body.index.thoracic].y],
        keyGoals: {
          start: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, startFlex - 4, startFlex + 4, 60)),
          end: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, endFlex - 4, endFlex + 4, 60)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => (curl ? -1 : 1) * anchorPoint(body, frame, "grip_L").distanceTo(frame.pos[body.index.shoulder_L]),
        ground: "pelvisBottom",
        grasps,
        loads: load.loads,
        props: load.props,
        propState: load.propState,
        // The pad takes the push the lift puts back through each upper arm, as a seat takes the pelvis.
        support: {
          kind: "seated",
          passive: ["hip", "knee", "ankle"],
          contacts: SIDES.map((s) => ({ kind: "rest" as const, anchors: [`upperArmBack_${s}`], normal: pad.normal })),
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: part("seat_pad") },
          ...SIDES.flatMap((side) => [
            { label: `${side === "L" ? "Left" : "Right"} upper arm on pad`, anchor: `upperArmBack_${side}`, part: part("arm_pad") },
            ...(["heel", "ballIn"] as const).map((p) => ({ label: `${side === "L" ? "Left" : "Right"} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 })),
          ]),
        ],
        checks,
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: curl ? ["Curl", "Top", "Lower", "Stretch"] : ["Press", "Lockout", "Return", "Stretch"],
        cameraHint: { view: "Angle", azimuthDeg: -20, elevationDeg: 30 },
      };
    },
  });
}
