import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { PivotSpec } from "../contracts";
import type { FormCheck, LoadAttachment } from "../exercise";
import type { PropDef, PropState } from "../equipment";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { armHighCurlMachine, armHighCurlPlateMachine, armPreacherCurlStackMachine, hornPlates, machineSpec, preacherCurlMachine, stackShare } from "../machines";
import { checkFeetPlanted, plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, lockAngle, mirrored, restOnPlane, within, type Goal } from "../solver";
import { checkOnAxle, hornLoads, holdOnAxle, leverAngles, stackLoads, handleReach, type AnyMachine, type LeverRig } from "./_arm-lever";
import { checkShouldersSet, checkWristsNeutral, holdShouldersSet } from "./_arms";
import { BIACROMIAL } from "./_form";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { pelvisYaw } from "./_g02-plate-sides";

/**
 * How far the back of the upper arm is off the pad, in metres. The elbow is read at its joint centre, less the arm's
 * own half-thickness behind it: the olecranon's tip turns away from the pad as the elbow bends, though the elbow
 * still rests on it.
 */
const ARM_HALF = 0.045;
const STRAIGHT = 6;
const PREACHER_TOP = 132;
const HIGH_TOP = 128;

const sideName = (side: Side) => (side === "L" ? "Left" : "Right");

export const elbowOffAxle = (body: Body, pivot: PivotSpec, frame: Frame, side: Side) => {
  const e = frame.pos[body.index[`elbow_${side}`]];
  return Math.hypot(e.y - pivot.origin[1], e.z - pivot.origin[2]);
};

/** The upper arms flat on the preacher pad, the elbows in line with the lever's pivot. */
export function preacherPadChecks(body: Body, sides: Side[], padPoint: Vector3, padNormal: Vector3, pivot: PivotSpec, cues: { pad: string; pivot: string }): FormCheck[] {
  return [
    {
      id: "arms-on-pad",
      label: sides.length > 1 ? "Elbows and upper arms stay on the pad" : "Elbow and upper arm stay on the pad",
      cue: cues.pad,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) =>
            Math.max(
              ...sides.flatMap((s) =>
                [anchorPoint(body, frame, `upperArmBack_${s}`).sub(padPoint).dot(padNormal), frame.pos[body.index[`elbow_${s}`]].clone().sub(padPoint).dot(padNormal) - ARM_HALF].map((gap) => gap * 100),
              ),
            ),
          2,
          " cm off the pad",
        ),
    },
    {
      id: "elbows-on-axle",
      label: sides.length > 1 ? "Elbows in line with the lever's pivot" : "Elbow in line with the lever's pivot",
      cue: cues.pivot,
      evaluate: (context) => everyFrame(context, (frame) => Math.max(...sides.map((s) => elbowOffAxle(body, pivot, frame, s))) * 100, 4, " cm from the axle"),
    },
  ];
}

export function trunkStill(body: Body, cue: string): FormCheck {
  return {
    id: "body-still",
    label: "Trunk stays still",
    cue,
    evaluate: ({ frames }) => {
      const neck = frames.map((frame) => anchorPoint(body, frame, "traps"));
      const worst = Math.max(...neck.map((p) => p.distanceTo(neck[0]))) * 100;
      return { pass: worst <= 3, measured: `top of the trunk moves ${worst.toFixed(1)} cm through the rep` };
    },
  };
}

function elbowRange(sides: Side[], cues: { start: string; top: string }, startMax: number, topMin: number): FormCheck[] {
  return sides.flatMap((side): FormCheck[] => [
    {
      id: `straight-${side}`,
      label: `${sideName(side)} elbow starts straight`,
      cue: cues.start,
      evaluate: ({ angles }) => {
        const flex = deg(angles[0][`elbow_${side}.flex`]);
        return { pass: flex <= startMax, measured: `${flex.toFixed(0)}° of elbow bend at the start` };
      },
    },
    {
      id: `full-curl-${side}`,
      label: `${sideName(side)} elbow fully bent`,
      cue: cues.top,
      evaluate: ({ angles, sequence }) => {
        const flex = deg(angles[sequence.phases[0].to][`elbow_${side}.flex`]);
        return { pass: flex >= topMin, measured: `${flex.toFixed(0)}° of elbow bend at the top` };
      },
    },
  ]);
}

const palmsUp = (sides: Side[], cue: string, limit: number): FormCheck => ({
  id: "palms-up",
  label: "Palms angled upward",
  cue,
  evaluate: (context) => everyFrame(context, (_, a) => Math.max(...sides.map((s) => deg(a[`forearm_${s}.pron`]) + limit)), 0, `° short of palms up (forearm rotation + ${limit})`),
});

export interface PreacherOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  plate: boolean;
  /** The arms that curl: both, or the right alone with the left hand holding the top of the pad. */
  working: Side[];
  cues: { pad: string; pivot: string; grip: string; wrists: string; start: string; still: string; lower: string; feet: string; free?: string };
}

/**
 * The preacher curl on the 45° pad: the plate-loaded `preacher-curl-machine` (one horn on the lever) or the pin-loaded
 * `arm-preacher-curl-stack`. Both carry both handles on one lever, which follows the mean of the working hands.
 */
export function preacherCurl(o: PreacherOptions) {
  const both = o.working.length === 2;
  const free: Side | undefined = both ? undefined : o.working[0] === "R" ? "L" : "R";
  const machineId = o.plate ? "preacher-curl-machine" : "arm-preacher-curl-stack";
  // The plate lever curls by turning negatively about +X, the stack lever positively about -X.
  const make = (curl?: (frame: Frame) => number) =>
    o.plate
      ? preacherCurlMachine(curl ? { drive: (frame: Frame) => ({ curlDeg: curl(frame) }) } : {})
      : armPreacherCurlStackMachine(curl ? { drive: (frame: Frame) => ({ curlDeg: curl(frame) }) } : {});
  const curlPerTurn = o.plate ? -1 : 1;
  const still = make() as AnyMachine;
  const pivot: PivotSpec = still.pivots!.lever;
  const bindHandles: Record<Side, Vec3> = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
  const part = (name: string) => `${machineId}.${name}`;
  const hornAt = o.plate
    ? (() => {
        const horn = machineSpec("preacher-curl-machine").anchors.points!.horn_L;
        return still.pointAt(horn.pos as Vec3, horn.node);
      })()
    : undefined;

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: both ? "total" : "perSide",
    ...(both ? {} : { laterality: "unilateral" as const }),
    machines: (body) => {
      const follow = o.working.map((side) => handOnLever(body, still.grasp(side, `handle_${side}`), pivot, bindHandles[side]));
      return make((frame) => (curlPerTurn * deg(follow.reduce((sum, f) => sum + f(frame), 0))) / follow.length);
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat = machine.surfaces!.seat;
      const pad = machine.surfaces!.arm_pad;
      const padPoint = new Vector3(...pad.origin);
      const padNormal = new Vector3(...pad.normal);
      const padDown = new Vector3(...pad.up);
      const grasps = o.working.map((side) => machine.grasp(side, `handle_${side}`));
      let loads: LoadAttachment[];
      let props: PropDef[] | undefined;
      let propState: ((frame: Frame, extras: number[]) => PropState[]) | undefined;
      const share = both ? 0.5 : 1;
      if (o.plate) {
        const plates = hornPlates(machine as AnyMachine, o.loadKg);
        props = plates.props;
        propState = plates.states;
        loads = grasps.map((g) => hornLoad(g, share, pivot, hornAt!, bindHandles[g.side], "hang"));
      } else {
        // The stack falls back by turning the lever back toward where the pins rest it.
        const cam = stackShare(machineSpec(machineId), machineSpec(machineId).params.reach as number, both ? 2 : 1);
        loads = grasps.map((g) => leverLoad(g, cam, pivot, -1));
      }
      const checks: FormCheck[] = [
        ...preacherPadChecks(body, o.working, padPoint, padNormal, pivot, o.cues),
        ...(both
          ? [
              {
                id: "grip-width",
                label: "Hands about shoulder width apart",
                cue: o.cues.grip,
                evaluate: ({ frames }) => {
                  const [l, r] = grasps.map((g) => gripCenter(body, frames[0], g.side, g.grip, g.handle.radius));
                  const ratio = l.distanceTo(r) / BIACROMIAL;
                  return { pass: ratio >= 0.7 && ratio <= 1.25, measured: `hands ${(l.distanceTo(r) * 100).toFixed(0)} cm apart, ${ratio.toFixed(2)} shoulder widths` };
                },
              } satisfies FormCheck,
            ]
          : []),
        palmsUp(o.working, o.cues.grip, 45),
        checkWristsNeutral(o.cues.wrists, o.working),
        ...elbowRange(o.working, { start: o.cues.start, top: o.cues.pad }, 12, PREACHER_TOP - 8),
        trunkStill(body, o.cues.still),
        checkShouldersSet(SIDES),
        checkFeetPlanted(o.cues.feet),
        checkControlledLowering(o.cues.lower, "toEnd"),
      ];
      const freeGoals: Goal[] = [];
      if (free) {
        // The free hand holds the pad near the middle of its top, the forearm lying across it below the chest and the
        // upper arm hanging beside it, clear of the working arm's handle.
        const at = padPoint.clone().addScaledVector(padDown, 0.12);
        freeGoals.push(
          ...braceHandOnSurface(body, free, pad, at, new Vector3(-sideSign(free), 0, 0), 80),
          // One arm working, the trunk still has to stay square: nothing else keeps it from leaning on the free hand.
          angleWithin(body, "lumbar.twist", -3, 3, 60),
          angleWithin(body, "thoracic.twist", -3, 3, 60),
          angleWithin(body, "lumbar.bend", -3, 3, 60),
          angleWithin(body, "thoracic.bend", -3, 3, 60),
          angleWithin(body, "neck.twist", -3, 3, 100),
          angleWithin(body, "neck.bend", -3, 3, 100),
          ...SIDES.map((s) => angleWithin(body, `hip_${s}.abd`, 6, 10, 60)),
          within(({ frame }) => pelvisYaw(frame), -3, 3, 200),
          // Centred on the seat, square behind the pad: the one loaded arm otherwise draws the hips toward its side.
          within(({ frame }) => frame.pos[0].x, -0.01, 0.01, 200),
        );
        checks.push({
          id: "free-hand-on-pad",
          label: "Other hand holds the top of the pad",
          cue: o.cues.free!,
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.abs(anchorPoint(body, frame, `palm_${free}`).sub(padPoint).dot(padNormal)) * 100, 2, " cm off the pad"),
        });
      }
      const pron = o.plate ? -75 : -70;
      const sitting: Record<string, number> = {
        "root.y": seat.origin[1] + 0.085,
        "root.z": seat.origin[2] + 0.1,
        "root.pitch": 12,
        "hip.flex": 80,
        "hip.abd": 8,
        "knee.flex": 70,
        "lumbar.flex": 4,
        "thoracic.flex": 6,
        "shoulder.elev": 60,
        "shoulder.plane": 88,
        "shoulder.twist": 0,
        "forearm.pron": pron,
      };
      if (free)
        Object.assign(sitting, {
          [`shoulder_${free}.elev`]: 45,
          [`shoulder_${free}.plane`]: 70,
          [`shoulder_${free}.twist`]: 70,
          [`elbow_${free}.flex`]: 95,
          [`forearm_${free}.pron`]: 80,
        });
      const work = (flex: number) => Object.fromEntries(o.working.map((s) => [`elbow_${s}.flex`, flex]));
      return {
        hints: {
          start: { ...sitting, ...work(STRAIGHT) },
          end: { ...sitting, ...work(PREACHER_TOP) },
        },
        goals: [
          ...plantBothFeet(body, 0.15, seat.origin[2] + 0.3, 0.12, 0, 80),
          restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
          ...o.working.flatMap((s) => [
            restOnPlane(body, `upperArmBack_${s}`, padPoint, padNormal, 200, 0.008),
            within(({ frame }) => frame.pos[body.index[`elbow_${s}`]].clone().sub(padPoint).dot(padNormal), ARM_HALF - 0.01, ARM_HALF + 0.005, 300),
            within(({ frame }) => sideSign(s) * frame.pos[body.index[`elbow_${s}`]].x, 0.16, 0.19, 300),
            within(({ frame }) => elbowOffAxle(body, pivot, frame, s), 0, 0.012, 600),
            angleWithin(body, `wrist_${s}.flex`, -15, 15, 30),
          ]),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "underhand", weight: free ? 800 : 400, align: 16 })),
          ...(both ? [mirrored(body, 40)] : []),
          ...freeGoals,
          ...holdShouldersSet(body, SIDES),
          // Shoulders behind the pad's top edge, armpits over it: leaning further puts the weight of the trunk on the arms.
          within(({ frame }) => anchorPoint(body, frame, "traps").z - pad.origin[2], -0.16, -0.08, 200),
          // Sitting forward on the seat, close in behind the pad.
          within(({ frame }) => anchorPoint(body, frame, "pelvisBottom").z - seat.origin[2], 0.03, 0.1, 200),
          angleWithin(body, "lumbar.flex", -8, 6, 80),
          angleWithin(body, "thoracic.flex", -5, 8, 80),
          lockAngle(body, "neck.flex", 0, 6),
        ],
        effort: true,
        // The elbow rests on the axle: nothing else stops it sliding along it, across the pad.
        // The upper arm lies still on the pad: the shoulder holds its place as the elbow holds the axle.
        steady: [
          (frame) => frame.pos[body.index.thoracic].z,
          (frame) => frame.pos[body.index.thoracic].y,
          (frame) => frame.pos[0].x,
          (frame) => frame.pos[0].z,
          (frame) => frame.pos[body.index.neck].x,
          (frame) => frame.pos[body.index.neck].z,
          // Still on the pad, the upper arm must not roll on it either.
          ...(free ? o.working.flatMap((s) => (["x", "y", "z", "w"] as const).map((c) => (frame: Frame) => frame.rot[body.index[`shoulder_${s}`]][c])) : []),
          ...o.working.flatMap((s) => [
            (frame: Frame) => frame.pos[body.index[`shoulder_${s}`]].x,
            (frame: Frame) => frame.pos[body.index[`elbow_${s}`]].x,
            (frame: Frame) => frame.pos[body.index[`shoulder_${s}`]].y,
            (frame: Frame) => frame.pos[body.index[`shoulder_${s}`]].z,
          ]),
        ],
        keyGoals: {
          start: o.working.map((s) => angleWithin(body, `elbow_${s}.flex`, 2, 8, 60)),
          end: o.working.map((s) => angleWithin(body, `elbow_${s}.flex`, PREACHER_TOP - 4, PREACHER_TOP + 8, 60)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => anchorPoint(body, frame, `grip_${o.working[0]}`).y,
        ground: "pelvisBottom",
        grasps,
        ...(free ? { grips: { ...({ L: grasps[0].grip, R: grasps[0].grip } as const), [free]: "flat-floor" as const } } : {}),
        loads,
        props,
        propState,
        // The pad takes the push the curl puts back through each upper arm, as a seat takes the pelvis.
        support: {
          kind: "seated",
          passive: ["hip", "knee", "ankle"],
          contacts: [
            ...o.working.map((s) => ({ kind: "rest" as const, anchors: [`upperArmBack_${s}`], normal: pad.normal })),
            ...(free ? [{ kind: "rest" as const, anchors: [`palm_${free}`], normal: pad.normal }] : []),
          ],
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: part("seat_pad") },
          ...o.working.map((side) => ({ label: `${sideName(side)} upper arm on pad`, anchor: `upperArmBack_${side}`, part: part("arm_pad") })),
          ...(free ? [{ label: `${sideName(free)} hand on the pad`, anchor: `palm_${free}`, part: part("arm_pad") }] : []),
          ...SIDES.flatMap((side) => (["heel", "ballIn"] as const).map((p) => ({ label: `${sideName(side)} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 }))),
        ],
        checks,
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Curl", "Top", "Lower", "Stretch"],
        cameraHint: { view: "Angle", azimuthDeg: -20, elevationDeg: 30 },
      };
    },
  });
}

export interface HighCurlOptions {
  id: string;
  catalogId: string;
  name: string;
  /** Per arm: one stack or one horn each. */
  loadKg: number;
  plate: boolean;
}

/** The seat raised to put the shoulders level with the arm pads. */
const HIGH_SEAT = 0.04;

const highCues = {
  pads: "While keeping the backside of your upper arms snugly in contact with the arm pads, fully bend your elbows to curl the handles back toward you.",
  pivot: "With your palms facing up, reach forward and firmly grasp the handles while resting the backside of your upper arms on the arm pads, and aligning your elbows with the pivot points on each side of the machine.",
  wrists: "Your wrists should be mostly straight throughout your set after grasping the handles.",
  straight: "In the starting position, your elbows should be straight.",
  still: "While your forearms move in an arc through elbow motion, the rest of your body should remain stationary throughout your set as you continue keeping your elbows aligned with the pivot points.",
  lower: "Reverse the motion by letting the handles move forward in a controlled manner as your elbows straighten toward the starting position.",
  seat: "After selecting your desired weight with the machine’s loading pin(s), sit down on the seat",
};

/** How far a point sits along a pivot's axle from its origin (m). */
function alongAxle(p: Vector3, pivot: { origin: number[]; axis: number[] }) {
  const [ox, oy, oz] = pivot.origin;
  const [ax, ay, az] = pivot.axis;
  return ((p.x - ox) * ax + (p.y - oy) * ay + (p.z - oz) * az) / Math.hypot(ax, ay, az);
}

/** The iso-lateral high curl (`arm-high-curl`, `arm-high-curl-plate`): each arm on its own lever, its own stack or horn. */
export function highCurl(o: HighCurlOptions) {
  const factory = o.plate ? armHighCurlPlateMachine : armHighCurlMachine;
  const machineId = o.plate ? "arm-high-curl-plate" : "arm-high-curl";
  const rig: LeverRig = { still: factory({ seatOffset: HIGH_SEAT }), pivot: { L: "arm_L", R: "arm_R" }, handle: { L: "handle_L", R: "handle_R" } };
  const cues = { ...highCues, seat: o.plate ? "After adding weight plates of your desired load to the machine, sit down on the seat" : highCues.seat };
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "perSide",
    machines: (body) => {
      const angles = leverAngles(body, rig);
      return factory({
        seatOffset: HIGH_SEAT,
        drive: (frame) => {
          const a = angles(frame);
          return { curlDegL: a.L, curlDegR: a.R };
        },
      });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat = machine.surfaces!.seat;
      const chest = machine.surfaces!.chest_pad;
      const pads = Object.fromEntries(SIDES.map((s) => [s, machine.surfaces![`arm_pad_${s}`]]));
      const grasps: Grasp[] = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      // Each stack or horn falls back by uncurling its own arm.
      const load = o.plate
        ? hornLoads(rig, machine as AnyMachine, grasps, o.loadKg, "hang")
        : { loads: stackLoads(rig, machineId, grasps, handleReach(rig, "L"), -1), props: undefined, propState: undefined };
      const checks: FormCheck[] = [
        {
          id: "arms-on-pads",
          label: "Upper arms stay on the pads",
          cue: cues.pads,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => Math.max(...SIDES.map((s) => anchorPoint(body, frame, `upperArmBack_${s}`).sub(new Vector3(...pads[s].origin)).dot(new Vector3(...pads[s].normal)) * 100)),
              2,
              " cm off the pad",
            ),
        },
        checkOnAxle(body, rig, "elbow", cues.pivot),
        palmsUp(SIDES, cues.pivot, 50),
        checkWristsNeutral(cues.wrists, SIDES),
        ...elbowRange(SIDES, { start: cues.straight, top: cues.pads }, 15, HIGH_TOP - 8),
        trunkStill(body, cues.still),
        checkShouldersSet(SIDES),
        checkFeetPlanted(cues.seat),
        checkControlledLowering(cues.lower, "toEnd"),
      ];
      const sitting = {
        "root.y": seat.origin[1] + 0.085,
        "root.z": seat.origin[2] - 0.05,
        "root.pitch": 2,
        "hip.flex": 88,
        "hip.abd": 10,
        "knee.flex": 80,
        "lumbar.flex": 0,
        "thoracic.flex": 2,
        "shoulder.elev": 86,
        "shoulder.plane": 45,
        "shoulder.twist": 0,
        "forearm.pron": -80,
      };
      return {
        hints: { start: { ...sitting, "elbow.flex": 8 }, end: { ...sitting, "elbow.flex": HIGH_TOP } },
        goals: [
          ...plantBothFeet(body, 0.17, seat.origin[2] + 0.22, 0.12, 0, 80),
          restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
          ...SIDES.map((s) => restOnPlane(body, `upperArmBack_${s}`, new Vector3(...pads[s].origin), new Vector3(...pads[s].normal), 200, 0.008)),
          ...holdOnAxle(body, rig, "elbow"),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "underhand", weight: 800, align: 16 })),
          mirrored(body, 40),
          ...holdShouldersSet(body, SIDES),
          ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -10, 10, 60)),
          // The chest against its pad, the trunk upright.
          within(({ frame }) => anchorPoint(body, frame, "sternum").z - chest.origin[2], -0.02, 0.005, 200),
          angleWithin(body, "lumbar.flex", -8, 6, 80),
          angleWithin(body, "thoracic.flex", -5, 8, 80),
          lockAngle(body, "neck.flex", 0, 6),
        ],
        effort: true,
        // Each elbow rests on its axle: nothing else stops it sliding along it, across the pad.
        steady: [
          (frame) => frame.pos[body.index.thoracic].z,
          (frame) => frame.pos[body.index.thoracic].y,
          ...SIDES.flatMap((s) => [
            (frame: Frame) => alongAxle(frame.pos[body.index[`elbow_${s}`]], rig.still.pivots![`arm_${s}`]),
            (frame: Frame) => frame.pos[body.index[`shoulder_${s}`]].x,
            (frame: Frame) => frame.pos[body.index[`shoulder_${s}`]].y,
            (frame: Frame) => frame.pos[body.index[`shoulder_${s}`]].z,
          ]),
        ],
        keyGoals: {
          start: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 4, 12, 60)),
          end: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, HIGH_TOP - 4, HIGH_TOP + 4, 60)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -anchorPoint(body, frame, "grip_L").distanceTo(frame.pos[body.index.shoulder_L]),
        ground: "pelvisBottom",
        grasps,
        loads: load.loads,
        props: load.props,
        propState: load.propState,
        support: {
          kind: "seated",
          passive: ["hip", "knee", "ankle"],
          contacts: SIDES.map((s) => ({ kind: "rest" as const, anchors: [`upperArmBack_${s}`], normal: pads[s].normal })),
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: `${machineId}.seat_pad` },
          ...SIDES.flatMap((side) => [
            { label: `${sideName(side)} upper arm on pad`, anchor: `upperArmBack_${side}`, part: `${machineId}.arm_pad_${side}` },
            ...(["heel", "ballIn"] as const).map((p) => ({ label: `${sideName(side)} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 })),
          ]),
        ],
        checks,
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Curl", "Top", "Lower", "Stretch"],
        cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 25 },
      };
    },
  });
}
