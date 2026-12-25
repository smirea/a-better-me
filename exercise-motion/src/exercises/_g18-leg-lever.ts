import { Vector3 } from "three";
import type { Body, Frame, Side } from "../body";
import type { PivotSpec } from "../contracts";
import type { FormCheck, LoadAttachment } from "../exercise";
import { everyFrame } from "../checks";
import { deg, rad, type Vec3 } from "../math";

export const sideName = (side: Side) => (side === "L" ? "Left" : "Right");

/** How far a knee joint sits off a lever's axle (about world X), in the side view, in metres. */
export function kneeOffAxle(body: Body, frame: Frame, side: Side, pivot: PivotSpec): number {
  const k = frame.pos[body.index[`knee_${side}`]];
  return Math.hypot(k.y - pivot.origin[1], k.z - pivot.origin[2]);
}

export function checkKneesOnAxle(sides: Side[], pivot: PivotSpec, cue: string, limitCm = 3): FormCheck {
  return {
    id: "knees-on-axle",
    label: sides.length > 1 ? "Knees in line with the pivot" : "Knee in line with the pivot",
    cue,
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...sides.map((s) => kneeOffAxle(context.body, frame, s, pivot))) * 100, limitCm, " cm from the axle"),
  };
}

/**
 * A stop plane shifted from a pad's skin to the shin's axis, where the load's anchor (`ankleCuff`) sits: the weight
 * rests on its pins while the limb lies on the pad at the lever's rest.
 */
export function stopAtAnchor(stop: NonNullable<LoadAttachment["stop"]>, padNormal: Vec3, depth: number): NonNullable<LoadAttachment["stop"]> {
  const o = new Vector3(...stop.origin).addScaledVector(new Vector3(...padNormal), depth);
  return { origin: [o.x, o.y, o.z], normal: stop.normal };
}

/**
 * Plates on a horn of a leg lever, which the catalog's plate-loaded machines carry and the pin-loaded models here
 * don't draw: the horn sits `reach` out from the axle and lies level (its moment largest) when the lever has turned
 * `levelAt` degrees from where the pad sits at bind, the way it lifts the plates. `lifts` is the way the lever turns
 * (about the pivot's axis) as the limb works.
 */
export function padHornLoad(
  pivot: PivotSpec,
  padAtBind: Vec3,
  anchor: string,
  share: number,
  options: { reach: number; levelAt: number; lifts: 1 | -1; stop: LoadAttachment["stop"] },
): LoadAttachment {
  const o = new Vector3(...pivot.origin);
  const axis = new Vector3(...pivot.axis).normalize();
  if (Math.abs(axis.x) < 0.99) throw new Error("padHornLoad: the leg levers here turn about world X");
  // Level, the plates' moment about the axle, mg·z·axis.x, opposes the way the lever lifts them.
  const level = new Vector3(0, 0, -options.lifts * Math.sign(axis.x) * options.reach);
  // `at` and `handle` must be read at the same moment of the arm's turn: the pad at bind, the horn turned back to bind.
  const horn = level.applyAxisAngle(axis, -options.lifts * rad(options.levelAt)).add(o);
  return {
    anchor,
    share,
    grip: "rest",
    lever: { pivot: pivot.origin, axis: pivot.axis, horn: { at: [horn.x, horn.y, horn.z], handle: padAtBind } },
    ...(options.stop ? { stop: options.stop } : {}),
  };
}

/**
 * The share of a pin-loaded leg machine's logged weight the shin feels at `anchorAtBind`: the cam lifts the stack a fixed
 * height per radian of the lever, so the stack's moment is weight x lift per radian, felt over the anchor's reach from
 * the axle and split between the `legs` on the pad. The lift is read off the machine's own stack node.
 */
export function camShare<S extends object>(
  at: (state: Partial<S>) => { nodeStates: Record<string, { posOffset?: Vec3 }> },
  state: keyof S & string,
  rest: number,
  away: 1 | -1,
  pivot: PivotSpec,
  anchorAtBind: Vec3,
  legs: number,
): number {
  const turn = 20;
  const lift = (deg: number) => at({ [state]: deg } as Partial<S>).nodeStates.stack?.posOffset?.[1] ?? 0;
  const perRad = Math.abs(lift(rest + away * turn) - lift(rest)) / rad(turn);
  if (perRad < 1e-3) throw new Error(`camShare: the stack doesn't rise as "${state}" turns from ${rest}`);
  const reach = Math.hypot(anchorAtBind[1] - pivot.origin[1], anchorAtBind[2] - pivot.origin[2]);
  return perRad / reach / legs;
}

/** How far a shank has turned from `straight` (its knee-to-ankle direction in the side view), in radians. */
export function shankTurn(body: Body, frame: Frame, side: Side, straight: [number, number]): number {
  const k = frame.pos[body.index[`knee_${side}`]];
  const a = frame.pos[body.index[`ankle_${side}`]];
  const dy = a.y - k.y;
  const dz = a.z - k.z;
  const cos = (dy * straight[0] + dz * straight[1]) / (Math.hypot(dy, dz) * Math.hypot(...straight));
  return Math.acos(Math.max(-1, Math.min(1, cos)));
}

/**
 * The plane a lever's weight rests on at `rest`, for a machine whose definition doesn't name its rest: through where
 * the pad sits there, moved `depth` along its face's normal to the limb's axis, facing the way the pad leaves it.
 */
export function padStop<S extends object>(
  at: (state: Partial<S>) => { surfaces?: Record<string, { origin: Vec3; normal: Vec3 }> },
  pad: string,
  state: keyof S & string,
  rest: number,
  away: 1 | -1,
  depth: number,
): NonNullable<LoadAttachment["stop"]> {
  const here = at({ [state]: rest } as Partial<S>).surfaces![pad];
  const next = at({ [state]: rest + away * 0.5 } as Partial<S>).surfaces![pad];
  const normal = new Vector3(...next.origin).sub(new Vector3(...here.origin)).normalize();
  const o = new Vector3(...here.origin).addScaledVector(new Vector3(...here.normal), depth);
  return { origin: [o.x, o.y, o.z], normal: [normal.x, normal.y, normal.z] };
}

/** A leg curl keeps its ankle pulled up and still. */
export function checkAnkleHeld(side: Side, cue: string): FormCheck {
  return {
    id: `ankle-held-${side}`,
    label: `${sideName(side)} ankle pulled up and held`,
    cue,
    evaluate: (context) => {
      const dorsi = context.angles.map((a) => deg(a[`ankle_${side}.dorsi`]));
      const lo = Math.min(...dorsi);
      const hi = Math.max(...dorsi);
      return { pass: lo >= 8 && hi <= 22 && hi - lo <= 6, measured: `ankle dorsiflexed ${lo.toFixed(0)}° to ${hi.toFixed(0)}°` };
    },
  };
}

/** The legs not curling stay straight. */
export function checkFreeKnees(free: Side[], cue: string): FormCheck[] {
  return free.map(
    (side): FormCheck => ({
      id: `free-straight-${side}`,
      label: `${sideName(side)} knee stays straight`,
      cue,
      evaluate: (context) => everyFrame(context, (_, a) => deg(a[`knee_${side}.flex`]), 5, "° of knee bend"),
    }),
  );
}
