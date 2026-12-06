import type { Side } from "../body";
import { clamp, deg, rad, type Vec3 } from "../math";
import { ARMS, defineMachine, HANDS, rotX, SEAT_PAD, slideY, specParam, type MachineSpec, type NodeStates } from "./core";

export type ForearmAttachment = "wristBar" | "roller" | "rotation" | "gripper";

export interface MultiForearmState {
  /** Which attachment sits on the head; the other three hang on the tower's pegs. */
  attachment: ForearmAttachment;
  /** The wrist bar's turn about the wrists from straight ahead (deg): + drops it (-80..70). */
  barDeg: number;
  /** The roller's spin about its own axis (deg); negative X rotation, the top rolling back, winds the strap. */
  rollerDeg: number;
  /** How far the mounted side's hand has turned palm-down from neutral on the rotation handle (deg, -85..85). */
  pronationDeg: number;
  /** Which hand the rotation handle sits in front of. */
  rotationSide: Side;
  /** The turn the stack resists on the rotation handle. */
  rotationResists: "pronation" | "supination";
  /** How far the gripping lever's front bar has closed toward the back bar (deg, 0..`gripperCloseDeg`). */
  gripDeg: number;
  seatOffset: number;
}

/** Stack lift per radian of the head, the rotation disc and the gripping lever (their cam radius). */
const CAM = 0.08;
/** Where the wrist bar rests on its stop, and the rotation disc on its stops, with the stack down. */
const BAR_STOP = 70;
const ROTATION_STOP = 80;

const limits = (spec: MachineSpec, pivot: string): [number, number] => {
  const p = spec.anchors.pivots![pivot];
  return [deg(p.minAngleRad), deg(p.maxAngleRad)];
};

const parked = (spec: MachineSpec, node: string): Vec3 => (spec.params.parkOffsets as Record<string, Vec3>)[node];

/**
 * Atlantis-style multi-forearm: a seat, a forearm pad, and a head on the wrist axis carrying one of four attachments:
 * the wrist bar (wrist curl and extension), the roller, the pronation/supination handle, or the gripping lever.
 */
export const multiForearmMachine = defineMachine<MultiForearmState>({
  id: "forearm-machine-multi",
  defaults: {
    attachment: "wristBar",
    barDeg: BAR_STOP,
    rollerDeg: 0,
    pronationDeg: 0,
    rotationSide: "R",
    rotationResists: "pronation",
    gripDeg: 0,
    seatOffset: 0,
  },
  normalize: (s, spec) => {
    const [barLo, barHi] = limits(spec, "head");
    const [, gripHi] = limits(spec, "grip_lever").map(Math.abs).sort((a, b) => a - b);
    const seat = spec.anchors.rails!.seat;
    return {
      ...s,
      barDeg: clamp(s.barDeg, barLo, barHi),
      pronationDeg: clamp(s.pronationDeg, -85, 85),
      gripDeg: clamp(s.gripDeg, 0, gripHi),
      seatOffset: clamp(s.seatOffset, seat.minTravel, seat.maxTravel),
    };
  },
  nodes: (s, spec) => {
    const mount = (node: string, extra: Vec3 = [0, 0, 0]): Vec3 => {
      const o = parked(spec, node);
      return [extra[0] - o[0], extra[1] - o[1], extra[2] - o[2]];
    };
    const on = (a: ForearmAttachment) => s.attachment === a;
    const sideX = s.rotationSide === "L" ? -2 * specParam(spec, "rotationHandleX") : 0;
    // Pronation turns a right hand's thumb toward +X, a negative turn about the forearm (+Z); a left hand's the other way.
    const twist = (s.rotationSide === "R" ? -1 : 1) * rad(s.pronationDeg);
    const rotationLift = s.rotationResists === "pronation" ? s.pronationDeg + ROTATION_STOP : ROTATION_STOP - s.pronationDeg;
    const lift = {
      wristBar: CAM * rad(BAR_STOP - s.barDeg),
      roller: specParam(spec, "rollerRadius") * rad(Math.max(0, -s.rollerDeg)),
      rotation: CAM * rad(rotationLift),
      gripper: CAM * rad(s.gripDeg),
    }[s.attachment];
    const states: NodeStates = {
      seat: slideY(s.seatOffset),
      stack: slideY(clamp(lift, 0, specParam(spec, "stackTravel"))),
      head: rotX(on("wristBar") ? rad(s.barDeg) : 0),
      wrist_bar: on("wristBar") ? { posOffset: mount("wrist_bar"), rotOffset: [rad(s.barDeg), 0, 0] } : {},
      roller_mount: on("roller") ? { posOffset: mount("roller_mount") } : {},
      roller: rotX(rad(s.rollerDeg)),
      rotation_mount: on("rotation") ? { posOffset: mount("rotation_mount", [sideX, 0, 0]) } : {},
      rotation_disc: { rotOffset: [0, 0, on("rotation") ? twist : 0] },
      gripper_mount: on("gripper") ? { posOffset: mount("gripper_mount") } : {},
      grip_lever: rotX(-rad(s.gripDeg)),
    };
    return states;
  },
  contacts: (p) => ({
    [`${p}.forearm_pad`]: { ...ARMS, hand_L: 0.02, hand_R: 0.02 },
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.grip_`]: HANDS,
    [`${p}.wrist_bar`]: HANDS,
    [`${p}.roller`]: HANDS,
    [`${p}.rotation_disc`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});

export interface SeatedGripperState {
  /** How far the front handles have closed toward the fixed back handles (deg, 0..`closeDeg`). */
  gripDeg: number;
  seatOffset: number;
}

/** Seated plate-loaded gripper: fixed back handles, front handles on one lever hinged low on the inclined frame. */
export const seatedGripperMachine = defineMachine<SeatedGripperState>({
  id: "forearm-machine-seated-gripper",
  defaults: { gripDeg: 0, seatOffset: 0 },
  normalize: (s, spec) => {
    const seat = spec.anchors.rails!.seat;
    return { gripDeg: clamp(s.gripDeg, 0, specParam(spec, "closeDeg")), seatOffset: clamp(s.seatOffset, seat.minTravel, seat.maxTravel) };
  },
  nodes: (s) => ({ lever: rotX(-rad(s.gripDeg)), seat: slideY(s.seatOffset) }),
  contacts: (p) => ({ [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Angle" },
});

export interface StandingGripperState {
  /** How far the carriage, with the lower bar and the plates, has risen toward the fixed top bar (m, 0..`gap`). */
  lift: number;
}

/** Standing plate-loaded gripper: a fixed top bar and a lower bar on a carriage that carries the plate post. */
export const standingGripperMachine = defineMachine<StandingGripperState>({
  id: "forearm-machine-standing-gripper",
  defaults: { lift: 0 },
  normalize: (s, spec) => ({ lift: clamp(s.lift, 0, specParam(spec, "gap")) }),
  nodes: (s) => ({ carriage: slideY(s.lift) }),
  contacts: (p) => ({ [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Angle" },
});
