import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import type { Contact, FormCheck, RequiredContact } from "../exercise";
import { deg, rad, type Vec3 } from "../math";
import { backExtensionBenchMachine } from "../machines";
import { plantFootFlat, within, type Goal } from "../solver";
import { padGap, sideName, type Pad } from "./_g16-ghd";

/**
 * Where along the plate the heel anchor sits, measured from its toe end: the back of the heel 7 mm short of the
 * roller, which stands over the plate's heel end 8.7 cm up the body line, and the Achilles against it. The bench is
 * 2 cm shallower from the pad's face to the roller than the lifter is from the front of the thigh to the Achilles, so
 * with the legs square to the plate the thighs sink about 2 cm into the pad, within the padding's give: pushed out of
 * it, the legs tipped back and the heels came off the plate.
 */
const HEEL_ALONG = 0.2;

const a = new Vector3();
const b = new Vector3();
const p = new Vector3();

/**
 * How far a body capsule's skin stands off a flat pad's face, in metres, over the part of the capsule in front of the
 * face's extent along `up`: negative is pressed in.
 */
export function faceGap(body: Body, frame: Frame, collider: string, face: Face) {
  const c = body.colliders.find((k) => k.id === collider);
  if (!c) throw new Error(`faceGap: unknown collider ${collider}`);
  worldPoint(frame, c.joint, c.a, a);
  worldPoint(frame, c.joint, c.b, b);
  let gap = Infinity;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    p.lerpVectors(a, b, t).sub(face.origin);
    if (Math.abs(p.dot(face.up)) > face.half) continue;
    gap = Math.min(gap, p.dot(face.normal) - (c.ra + (c.rb - c.ra) * t) + c.slack);
  }
  return gap;
}

export interface Face {
  origin: Vector3;
  normal: Vector3;
  up: Vector3;
  half: number;
}

/** A box pad's face, centred across X: the surface `key` and the half-length along it of the part `partId`. */
export function padFace(machine: { surfaces?: Record<string, { origin: Vec3; normal: Vec3; up: Vec3 }>; equipment: { id: string; size: number[] }[] }, key: string, partId: string): Face {
  const surface = machine.surfaces![key];
  const part = machine.equipment.find((q) => q.id === partId);
  if (!part) throw new Error(`padFace: no part ${partId}`);
  return { origin: new Vector3(0, surface.origin[1], surface.origin[2]), normal: new Vector3(...surface.normal), up: new Vector3(...surface.up), half: part.size[2] / 2 };
}

/** How far the torso bends off the line of the legs, in degrees: 0 in line, positive hinged forward. */
export function hingeOffLegs(body: Body, frame: Frame) {
  const i = body.index;
  const mid = (l: number, r: number) => frame.pos[l].clone().add(frame.pos[r]).multiplyScalar(0.5);
  const legs = mid(i.hip_L, i.hip_R).sub(mid(i.knee_L, i.knee_R)).normalize();
  const trunk = mid(i.shoulder_L, i.shoulder_R).sub(mid(i.hip_L, i.hip_R)).normalize();
  const angle = deg(legs.angleTo(trunk));
  // Hinged forward, the trunk turns from the legs' line toward the floor.
  return trunk.y < legs.y ? angle : -angle;
}

const up = new Vector3();
/** How far the pelvis pitches forward from upright, in radians. */
export function pelvisForward(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return Math.atan2(up.z, up.y);
}

/**
 * Keeps the pelvis under 117° of forward pitch. Past 120° the trunk-twist rule reads the pelvis's yaw on another
 * branch, 180° off the way the lifter faces (the engine agents are fixing it); a hinge that starts at 45° on the bench
 * can't be written the GHD's way, turned and rolled 180°, since under 60° the same rule then reads it 180° off.
 */
export function pelvisUnder120(body: Body): Goal {
  return within(({ frame }) => pelvisForward(body, frame), -Math.PI, rad(117), 300);
}

/**
 * The 45° Roman chair (`back-extension-bench`) with its hip pad at `travel` along the rail: the soles on the plate,
 * toes down toward its low end, the Achilles under the ankle roller and the fronts of the thighs on the pad.
 */
export function romanChair(travel: number) {
  const machine = backExtensionBenchMachine({ hipPadTravel: travel });
  const feet = machine.surfaces!.feet;
  const plate = { origin: new Vector3(...feet.origin), normal: new Vector3(...feet.normal), up: new Vector3(...feet.up) };
  const rollerPart = machine.equipment.find((q) => q.id === "back-extension-bench.ankle_roller")!;
  const roller: Pad = { center: new Vector3(...(rollerPart.pos as Vec3)), radius: rollerPart.size[0] };
  const padSurface = machine.surfaces!.hip_pad_L;
  const face = padFace(machine, "hip_pad_L", "back-extension-bench.hip_pad");
  /** The top edge of the pad's face. */
  const padTop = face.origin.clone().addScaledVector(face.up, face.half);
  const rollerNormal = machine.surfaces!.ankle_roller_L.normal as Vec3;
  return {
    machine,
    plate,
    roller,
    face,
    padTop,
    /** Each sole flat on the plate, `x` out from the middle, heel `heel` along it from the toe end. */
    foot: (body: Body, side: Side, x: number, weight = 150, heel = HEEL_ALONG): Goal[] =>
      plantFootFlat(body, side, feet, pointOnPad(feet, heel, 0, sideSign(side) * x), Math.PI, weight),
    /** The Achilles pressed against the roller. */
    calf: (body: Body, side: Side, weight = 150): Goal => within(({ frame }) => padGap(body, frame, `shank_${side}`, roller), -0.015, 0, weight),
    /** The front of the thigh on the pad, sunk up to 2 cm into it. */
    thigh: (body: Body, side: Side, weight = 200): Goal => within(({ frame }) => faceGap(body, frame, `thigh_${side}`, face), -0.022, 0, weight),
    calfContact: (sides: readonly Side[]): Contact => ({ kind: "rest", anchors: sides.map((s) => `heelBack_${s}`), normal: rollerNormal }),
    soleContact: (sides: readonly Side[]): Contact => ({ kind: "rest", anchors: sides.flatMap((s) => [`heel_${s}`, `ballIn_${s}`, `ballOut_${s}`]), normal: feet.normal as Vec3 }),
    padContact: (anchors: string[]): Contact => ({ kind: "rest", anchors, normal: padSurface.normal as Vec3 }),
    required: (sides: readonly Side[], thighs: readonly Side[] = sides): RequiredContact[] => [
      ...sides.flatMap((side): RequiredContact[] => [
        ...(["heel", "ballIn"] as const).map((part) => ({ label: `${sideName(side)} ${part} on the plate`, anchor: `${part}_${side}`, part: "back-extension-bench.footplate" })),
        { label: `${sideName(side)} Achilles under the roller`, anchor: `heelBack_${side}`, part: "back-extension-bench.ankle_roller" },
      ]),
      ...thighs.map((side) => ({ label: `${sideName(side)} thigh on the pad`, anchor: `thighFrontMid_${side}`, part: "back-extension-bench.hip_pad" })),
    ],
    checkFeet: (cue: string, sides: readonly Side[] = SIDES): FormCheck => ({
      id: "feet-on-plate",
      label: "Soles on the footplate",
      cue,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...sides.flatMap((s) => ["heel", "ballIn", "ballOut"].map((q) => Math.abs(anchorPoint(context.body, frame, `${q}_${s}`).sub(plate.origin).dot(plate.normal))))) * 100,
          2,
          " cm off the plate",
        ),
    }),
  };
}

export type RomanChair = ReturnType<typeof romanChair>;
