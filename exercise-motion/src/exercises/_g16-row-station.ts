import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import { footContact, type FormCheck, type RequiredContact } from "../exercise";
import { carryProp, graspProp, holdGrasp, type LiveProps } from "../grasp";
import { deg, type Vec3 } from "../math";
import { cableAttachment, cableEye, cableEyeAt, cableTether, propHandles, seatedCableRowMachine } from "../machines";
import { angleWithin, limbAlongForce, plantFoot, plantFootFlat, within, type Goal } from "../solver";

/** How far up each footplate the heels sit, in metres. */
const HEEL_ALONG = 0.04;
const latBar = propHandles("prop-lat-bar");
/** How far the lat bar's eye rides from the grips, toward the pulley. */
const EYE = Math.hypot(...cableEye("prop-lat-bar"));

const up = new Vector3();
/** How far the thorax leans back of vertical, in degrees: negative leans forward. */
export function torsoLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.z, up.y));
}
const pelvisUp = new Vector3();
/** How far the pelvis tips forward of upright, in degrees. */
export function pelvisTilt(body: Body, frame: Frame) {
  pelvisUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.atan2(pelvisUp.z, pelvisUp.y));
}
/** Shoulder joints' midpoint against the hip joints' midpoint, front to back, in metres: positive ahead of the hips. */
export function shouldersAheadOfHips(body: Body, frame: Frame) {
  const i = body.index;
  return (frame.pos[i.shoulder_L].z + frame.pos[i.shoulder_R].z - frame.pos[i.hip_L].z - frame.pos[i.hip_R].z) / 2;
}

export const sideName = (side: Side) => (side === "L" ? "Left" : "Right");

export interface RowStationOptions {
  /** Half the distance between the hands on the lat bar's straight part. */
  grip: number;
  /** Where the pelvis sits along the seat (z, m): closer to the plates bends the knees more. */
  seatZ: number;
  /** Cable paid out with the stack on its pin. */
  restCable: number;
  /** Feet on the plates: both, or one plate and the other foot flat on the floor beside the seat. */
  floorFoot?: { side: Side; x: number; z: number };
  /** How hard the feet keep flat on the plates. */
  plateWeight?: number;
}

/**
 * The seated cable row with the lat bar held overhand: the seat, the footplates, the bar on its cable and the hands on
 * the bar. A family adds its own posture, keys and checks.
 */
export function rowStation(o: RowStationOptions) {
  const bar = cableAttachment("bar", "prop-lat-bar");
  const machine = () => seatedCableRowMachine({ restCable: o.restCable, handle: (_frame, _extras, propStates) => cableEyeAt(bar, propStates[0]) });
  const plated = SIDES.filter((s) => s !== o.floorFoot?.side);
  const setup = (body: Body, m: ReturnType<typeof seatedCableRowMachine>, live: LiveProps) => {
    const seat = m.surfaces!.seat;
    const pulley = m.pulleys!.pulley.pos as Vec3;
    const grasps = SIDES.map((side) => graspProp(side, "bar", latBar.grip));
    const cable = cableTether("cable", m as unknown as Parameters<typeof cableTether>[1], "pulley", bar, [bar]);
    const plate = m.surfaces!.foot_L;
    const plateOrigin = new Vector3(...plate.origin);
    const plateNormal = new Vector3(...plate.normal);
    const floor = o.floorFoot;
    const feet: Goal[] = [
      ...plated.flatMap((side) => plantFootFlat(body, side, m.surfaces![`foot_${side}`], pointOnPad(m.surfaces![`foot_${side}`], HEEL_ALONG, 0), 0, o.plateWeight ?? 300)),
      ...(floor ? plantFoot(body, floor.side, new Vector3(floor.x, 0, floor.z), 0.15, 150) : []),
    ];
    const hands: Goal[] = [
      ...grasps.flatMap((g) => holdGrasp(body, g, live, { style: "overhand", at: sideSign(g.side) * o.grip, weight: 90, align: 16, wrist: 1 })),
      ...SIDES.flatMap((side) => [angleWithin(body, `wrist_${side}.flex`, -15, 20, 80), angleWithin(body, `wrist_${side}.dev`, -10, 10, 60)]),
    ];
    const required: RequiredContact[] = [
      { label: "Seat", anchor: "pelvisBottom", part: "seated-cable-row.seat_pad" },
      ...plated.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${sideName(side)} ${part}`, anchor: `${part}_${side}`, part: `seated-cable-row.footplate_${side}` })),
      ),
      ...(floor ? (["heel", "ballIn", "ballOut"] as const).map((part) => ({ label: `${sideName(floor.side)} ${part} on the floor`, anchor: `${part}_${floor.side}`, surfaceY: 0 })) : []),
    ];
    const feetOnPlates = (cue: string): FormCheck => ({
      id: "feet-on-plates",
      label: floor ? "Working foot on its plate, the other flat on the floor" : "Feet stay on the footplates",
      cue,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) =>
            Math.max(
              ...plated.flatMap((s) => ["heel", "ballIn", "ballOut", "toe"].map((p) => Math.abs(anchorPoint(body, frame, `${p}_${s}`).sub(plateOrigin).dot(plateNormal)))),
              ...(floor ? ["heel", "ballIn", "ballOut"].map((p) => Math.abs(anchorPoint(body, frame, `${p}_${floor.side}`).y)) : []),
            ) * 1000,
          12,
          " mm off the footplate or floor",
        ),
    });
    const pulleyAt = new Vector3(...pulley);
    const sideways = new Vector3(1, 0, 0);
    /**
     * Straight arms on the cable lie along it, from shoulder to bar, seen from the side: the bar hangs where the cable
     * holds it, so the wrists stay straight rather than cocked between a hanging arm and a level cable.
     */
    const armsAlongCable = (weight: number): Goal[] =>
      SIDES.map((side) => limbAlongForce(body, `shoulder_${side}`, `grip_${side}`, (at) => pulleyAt.clone().sub(at), weight, sideways));
    /**
     * The bar passes over the knees, not through them: the cable runs from the hands down to a 0.60 m pulley, and the
     * knees rise into its line when the trunk tips forward.
     */
    const barAboveKnees = (weight: number, clear = 0.07): Goal =>
      within(
        ({ frame }) =>
          Math.min(anchorPoint(body, frame, "grip_L").y, anchorPoint(body, frame, "grip_R").y) -
          Math.max(anchorPoint(body, frame, "kneecap_L").y, anchorPoint(body, frame, "kneecap_R").y),
        clear,
        1,
        weight,
      );
    return {
      seat,
      pulley,
      armsAlongCable,
      barAboveKnees,
      grasps,
      feet,
      hands,
      required,
      feetOnPlates,
      props: [bar],
      propState: (frame: Frame) => [carryProp(body, frame, bar, grasps, { toward: pulley })],
      tethers: [cable.def],
      tetherState: (frame: Frame, extras: Float64Array | number[], propStates: Parameters<typeof cable.state>[2]) => [cable.state(frame, extras as Parameters<typeof cable.state>[1], propStates)],
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" as const, pulley, eye: EYE, rest: o.restCable }],
      contacts: floor ? [footContact(floor.side)] : [],
      bars: [["grip_L", "grip_R"]] as [string, string][],
    };
  };
  return { machine, setup, plated };
}
