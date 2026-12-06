import { Vector3 } from "three";
import type { LoadAttachment } from "./exercise";
import { clamp } from "./math";

/** How far off its stop a load takes to act in full, in metres: the stack lifting off its pins. */
export const STOP_FADE = 0.015;

/**
 * A latex band's tension against its elongation, over its tension at 100% (twice its rest length, where bands are
 * rated): Thera-Band black, measured by Uchida et al. (2016). Steep to 50% and close to linear after.
 */
const BAND_CURVE: [elongation: number, tension: number][] = [
  [0, 0],
  [0.25, 0.39],
  [0.5, 0.66],
  [0.75, 0.84],
  [1, 1],
  [1.25, 1.16],
  [1.5, 1.32],
  [1.75, 1.45],
  [2, 1.59],
  [2.5, 1.93],
];

function bandCurve(elongation: number) {
  if (elongation <= 0) return 0;
  for (let i = 1; i < BAND_CURVE.length; i++) {
    const [e1, t1] = BAND_CURVE[i];
    if (elongation <= e1) {
      const [e0, t0] = BAND_CURVE[i - 1];
      return t0 + ((t1 - t0) * (elongation - e0)) / (e1 - e0);
    }
  }
  const [ea, ta] = BAND_CURVE[BAND_CURVE.length - 2];
  const [eb, tb] = BAND_CURVE[BAND_CURVE.length - 1];
  return tb + ((tb - ta) * (elongation - eb)) / (eb - ea);
}

/**
 * What share of its logged pull a band of `rest` length pulls with stretched to `length`: 1 at `rated` (twice its
 * rest length unless given), nothing slack.
 */
export function bandFactor(band: NonNullable<LoadAttachment["band"]>, length: number) {
  const rated = band.rated ?? 2 * band.rest;
  return bandCurve(length / band.rest - 1) / bandCurve(rated / band.rest - 1);
}

/** How much of a load acts with its anchor at `at`: none on its stop, all of it `STOP_FADE` clear of it. */
export function stopFactor(stop: NonNullable<LoadAttachment["stop"]>, at: Vector3) {
  const [o, n] = [stop.origin, stop.normal];
  return clamp(((at.x - o[0]) * n[0] + (at.y - o[1]) * n[1] + (at.z - o[2]) * n[2]) / STOP_FADE, 0, 1);
}

/**
 * The pull of a band or a load toward a point (`pulley`, or `partner` for a load `toward` another anchor) on the body
 * at `at`, for `kg` of logged weight, in newtons. A band's pull follows its stretch.
 */
export function pullForce(load: LoadAttachment, at: Vector3, toward: Vector3, kg: number, g: number, out: Vector3) {
  out.subVectors(toward, at);
  const length = out.length();
  if (length < 1e-8) return out.set(0, 0, 0);
  out.multiplyScalar(1 / length);
  const factor = load.band ? bandFactor(load.band, length) : 1;
  return out.multiplyScalar(kg * g * factor);
}
