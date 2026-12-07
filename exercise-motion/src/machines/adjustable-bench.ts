import { Matrix4 } from "three";
import { clamp, rad } from "../math";
import { BACK_PAD, defineMachine, rotX, SEAT_PAD, specParam } from "./core";

export interface AdjustableBenchState {
  /** Backrest above horizontal: 0 flat, 30/45 incline, 90 fully upright. */
  backAngleDeg: number;
  /** Seat front raised, 0–20°. Defaults to 12° once the back is inclined past 15°. */
  seatTiltDeg?: number;
  /**
   * The whole bench pitched head-down by something under its front foot (0–5°), turning about the rear foot's back
   * edge: a 20 kg plate (38 mm) is 1.8°, a bumper (55 mm) 2.6°. `riserDeclineDeg` and `benchRiserPlate` (`existing-equipment-props.ts`) give the angle and the plate for one.
   */
  declineDeg?: number;
}

export const adjustableBenchMachine = defineMachine<AdjustableBenchState>({
  id: "adjustable-bench",
  defaults: { backAngleDeg: 0 },
  normalize: (s) => ({
    backAngleDeg: clamp(s.backAngleDeg, 0, 90),
    seatTiltDeg: clamp(s.seatTiltDeg ?? (s.backAngleDeg >= 15 ? 12 : 0), 0, 20),
    declineDeg: clamp(s.declineDeg ?? 0, 0, 5),
  }),
  base(s, spec) {
    if (!s.declineDeg) return new Matrix4();
    const z = (spec.anchors.points!.tip_rear.pos as number[])[2];
    return new Matrix4()
      .makeTranslation(0, 0, z)
      .multiply(new Matrix4().makeRotationX(-rad(s.declineDeg)))
      .multiply(new Matrix4().makeTranslation(0, 0, -z));
  },
  nodes(s, spec) {
    const theta = rad(s.backAngleDeg);
    // The strut hangs from the backrest and its foot must land on the ladder line: solve that closure.
    const hinge = spec.params.hinge as number[];
    const strut = spec.nodes.back_strut.pivot;
    const ay = hinge[1] + (strut[1] - hinge[1]) * Math.cos(theta) - (strut[2] - hinge[2]) * Math.sin(theta);
    const length = specParam(spec, "strutLength");
    const dy = specParam(spec, "ladderY") - ay;
    const dz = -Math.sqrt(Math.max(length * length - dy * dy, 0));
    const phi = Math.atan2(dy, -dz) - theta;
    return {
      backrest: rotX(theta),
      back_strut: rotX(phi),
      seat: rotX(-rad(s.seatTiltDeg ?? 0)),
    };
  },
  contacts: (p) => ({ [`${p}.back_pad`]: BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD }),
  cameraHint: { view: "Side" },
});
