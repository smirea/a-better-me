import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { armSideCurlMachine, armSideCurlPlateMachine, armTricepsPushdownMachine, armTricepsPushdownPlateMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet, restBackOnPad, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkOnAxle, handleReach, holdOnAxle, hornLoads, leverAngles, stackLoads, type AnyMachine, type LeverRig } from "./_arm-lever";
import { checkShouldersSet, checkWristsNeutral, holdShouldersSet } from "./_arms";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const STRAIGHT = 6;

export interface SideArmOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** A curl bends the elbows against the stack; a pushdown straightens them from bent. */
  kind: "curl" | "pushdown";
  /** Plate-loaded: each arm on its own horn, moving on its own. Pin-loaded: both arms ride one cam. */
  plate: boolean;
  /** Elbow bend at the bent end of the rep (deg). */
  bentDeg: number;
  cues: { pads: string; grip: string; start: string; full: string; still: string; lower: string; seat: string };
}

/**
 * The side-lever arm machines (`arm-side-levers.ts`): seated against the backrest, the upper arms by the sides against
 * their pads, the elbows on axles beside the hips.
 */
export function sideArmExercise(o: SideArmOptions) {
  const curl = o.kind === "curl";
  const machineId = `${curl ? "arm-side-curl" : "arm-triceps-pushdown"}${o.plate ? "-plate" : ""}`;
  const factory = curl ? (o.plate ? armSideCurlPlateMachine : armSideCurlMachine) : o.plate ? armTricepsPushdownPlateMachine : armTricepsPushdownMachine;
  const rig: LeverRig = { still: factory(), pivot: { L: "arm_L", R: "arm_R" }, handle: { L: "handle_L", R: "handle_R" }, shared: !o.plate };
  const [startFlex, endFlex] = curl ? [STRAIGHT, o.bentDeg] : [o.bentDeg, STRAIGHT];
  const label = (side: Side, what: string) => `${side === "L" ? "Left" : "Right"} elbow ${what}`;

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    // One stack for both arms, or one horn per arm.
    loadUnit: o.plate ? "perSide" : "total",
    machines: (body) => {
      const angles = leverAngles(body, rig);
      return factory({
        drive: (frame) => {
          const a = angles(frame);
          return o.plate ? { bendDeg: a.L, bendDegL: a.L, bendDegR: a.R } : { bendDeg: a.L };
        },
      });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat = machine.surfaces!.seat;
      const back = machine.surfaces!.back;
      const pads = Object.fromEntries(SIDES.map((s) => [s, machine.surfaces![`arm_pad_${s}`]]));
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const grip = curl ? "hang" : "press";
      // A curl lifts the stack as the arms turn positively; a pushdown, as they turn back from the bent rest.
      const load = o.plate
        ? hornLoads(rig, machine as AnyMachine, grasps, o.loadKg, grip)
        : { loads: stackLoads(rig, machineId, grasps, handleReach(rig, "L"), curl ? -1 : 1, grip), props: undefined, propState: undefined };
      const checks: FormCheck[] = [
        {
          id: "arms-on-pads",
          label: "Upper arms stay against the pads",
          cue: o.cues.pads,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => Math.max(...SIDES.map((s) => anchorPoint(body, frame, `upperArmBack_${s}`).sub(new Vector3(...pads[s].origin)).dot(new Vector3(...pads[s].normal)) * 100)),
              2,
              " cm off the pad",
            ),
        },
        checkOnAxle(body, rig, "elbow", o.cues.pads),
        curl
          ? {
              id: "palms-forward",
              label: "Palms facing forward",
              cue: o.cues.grip,
              evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`forearm_${s}.pron`]) + 50)), 0, "° short of palms forward (forearm rotation + 50)"),
            }
          : {
              id: "palms-in",
              label: "Palms facing each other",
              cue: o.cues.grip,
              evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`forearm_${s}.pron`])))), 30, "° of forearm turn from neutral"),
            },
        checkWristsNeutral(o.cues.grip, SIDES),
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
            cue: o.cues.full,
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
        checkFeetPlanted(o.cues.seat),
        checkControlledLowering(o.cues.lower, "toEnd"),
      ];
      const sitting = {
        "root.y": seat.origin[1] + 0.085,
        "root.z": back.origin[2] + 0.12,
        "root.pitch": -6,
        "hip.flex": 84,
        "hip.abd": 10,
        "knee.flex": 82,
        "shoulder.elev": 16,
        "shoulder.plane": 60,
        "shoulder.twist": 0,
        "forearm.pron": curl ? -80 : 0,
      };
      return {
        hints: { start: { ...sitting, "elbow.flex": startFlex }, end: { ...sitting, "elbow.flex": endFlex } },
        goals: [
          ...plantBothFeet(body, 0.17, seat.origin[2] + 0.3, 0.12, 0, 80),
          ...sitOnSeat(body, seat.origin[1], back.origin[2] + 0.09, 0.008, 300),
          ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, weight: 200 }),
          ...SIDES.map((s) => restOnPlane(body, `upperArmBack_${s}`, new Vector3(...pads[s].origin), new Vector3(...pads[s].normal), 200, 0.008)),
          ...holdOnAxle(body, rig, "elbow"),
          // Elbows tucked against the pads, inside the hubs.
          ...SIDES.map((s) => within(({ frame }) => sideSign(s) * frame.pos[body.index[`elbow_${s}`]].x, 0.21, 0.245, 300)),
          // A neutral grip takes its roll from the handle's palm normal: the style rule reads the thumb's way off the
          // live handle, which flips as the lever turns.
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: curl ? "underhand" : undefined, weight: 400, align: 16 })),
          mirrored(body, 40),
          ...holdShouldersSet(body, SIDES),
          ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -15, 15, 30)),
          ...SIDES.map((s) => (curl ? angleWithin(body, `forearm_${s}.pron`, -90, -58, 40) : angleWithin(body, `forearm_${s}.pron`, -20, 20, 40))),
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
        support: {
          kind: "seated",
          passive: ["hip", "knee", "ankle"],
          contacts: [{ kind: "rest" as const, anchors: ["upperBack"], normal: back.normal }, ...SIDES.map((s) => ({ kind: "rest" as const, anchors: [`upperArmBack_${s}`], normal: pads[s].normal }))],
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: `${machineId}.seat_pad` },
          { label: "Backrest", anchor: "upperBack", part: `${machineId}.back_pad` },
          ...SIDES.flatMap((side) => [
            { label: `${side === "L" ? "Left" : "Right"} upper arm on pad`, anchor: `upperArmBack_${side}`, part: `${machineId}.arm_pad_${side}` },
            ...(["heel", "ballIn"] as const).map((p) => ({ label: `${side === "L" ? "Left" : "Right"} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 })),
          ]),
        ],
        checks,
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: curl ? ["Curl", "Top", "Lower", "Stretch"] : ["Press", "Lockout", "Return", "Stretch"],
        cameraHint: { view: "Angle", azimuthDeg: -35, elevationDeg: 20 },
      };
    },
  });
}
