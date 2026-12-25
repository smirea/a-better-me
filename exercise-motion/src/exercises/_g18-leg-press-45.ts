import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Side, otherSide } from "../body";
import { footContact, type FormCheck, type RequiredContact } from "../exercise";
import { carried, holdGrasp, type LiveProps } from "../grasp";
import { legPress45Machine } from "../machines";
import { checkFlatBack, checkJointRange, checkNeutralNeck, POSTURE_HINTS, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, pin, plantFootFlat, restOnPlane, within, type Goal } from "../solver";
import { pointOnPad } from "../equipment";
import {
  checkKnees,
  checkKneesOverToes,
  checkRestingLegStill,
  sideName,
  workingSides,
  type PressFeet,
} from "./_g18-press-common";

/** Along the 45° rails, only that share of the sled's weight pushes back on the feet. */
const ALONG_RAIL = Math.SQRT1_2;
const MIDLINE = new Vector3();
export const SEATED_45 = { "root.y": 0.52, "root.z": -0.4 };
export const ARMS = { "shoulder.elev": 25, "shoulder.plane": 60, "elbow.flex": 20, "forearm.pron": 0, "clavicle.prot": 0, "clavicle.elev": 0 };

export interface LegPress45Options {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  feet: PressFeet;
  /** Heels this far up the footplate from its lower edge. */
  heelAlong: number;
  /** Heels this far either side of the midline; a single foot sits this far toward its own side. */
  stanceX: number;
  toeOut: number;
  /** The top's sled travel, a seed the solve settles from, and the knee the top key asks for. */
  sledTop: number;
  topKnee?: number;
  /** Knee and hip hints at the bottom, and the knee the bottom key asks for. */
  bottom: { knee: number; hip: number; ankle: number };
  /** The bottom knee window the catalog's depth cue allows. */
  depth: { cue: string; lo: number; hi: number };
  cues: { lockout: string; knees: string; range: string; back: string; neck: string; rest?: string };
  extraChecks?: (body: Body) => FormCheck[];
}

export const SEAT_45_REQUIRED: RequiredContact[] = [
  { label: "Seat", anchor: "pelvisBottom", part: "leg-press-45.seat_pad" },
  { label: "Backrest", anchor: "upperBack", part: "leg-press-45.back_pad" },
  { label: "Head", anchor: "occiput", part: "leg-press-45.back_pad" },
];

/** Seated on the 45° press: back and head on the reclined pad, buttocks on the seat, hands on the fixed handles. */
export function seatOn45(body: Body, machine: ReturnType<typeof legPress45Machine>, live: LiveProps): Goal[] {
  const seat = machine.surfaces!.seat;
  const back = machine.surfaces!.back;
  return [
    // The sacrum settles wherever the seat lets it; pinning it in the corner lifts the pelvis off the seat.
    ...restBackOnPad(body, back, { sacrumAlong: null }),
    restOnPlane(body, "occiput", new Vector3(...back.origin), new Vector3(...back.normal), 30, 0.004),
    restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 30, 0.01),
    ...SIDES.flatMap((side) => holdGrasp(body, machine.grasp(side, `handle_${side}`), live, { style: "neutral" })),
  ];
}

/**
 * "Situating the resting leg's foot under the platform with a bent knee": the seat runs too far forward for the foot to
 * reach the floor, so the thigh lies along the seat and the shin hangs under the sled, as in the catalog photo. Held to
 * an angle rather than to a spot on the seat, which the pelvis rolls against as the other leg presses.
 */
export function restingLegOn45(body: Body, free: Side) {
  return {
    hints: { [`hip_${free}.flex`]: 70, [`hip_${free}.abd`]: 6, [`knee_${free}.flex`]: 85, [`ankle_${free}.dorsi`]: 0 },
    goals: [
      angleWithin(body, `knee_${free}.flex`, 80, 90, 40),
      angleWithin(body, `hip_${free}.flex`, 66, 74, 40),
      angleWithin(body, `hip_${free}.abd`, 2, 10, 30),
      lockAngle(body, `ankle_${free}.dorsi`, 0, 6),
    ] as Goal[],
  };
}

export function legPress45(o: LegPress45Options) {
  const machine = legPress45Machine({ drive: (_frame, extras) => ({ sledTravel: extras[0] }) });
  const sides = workingSides(o.feet);
  const lead = sides[0];
  const checks = (body: Body): FormCheck[] => [
    ...checkKnees(sides, "depth", "knee bends to the depth the hips allow", o.depth.cue, "peak", o.depth.lo, o.depth.hi),
    ...checkKnees(sides, "soft-lockout", "knee straight or just bent at the top", o.cues.lockout, "start", 0, 15),
    checkKneesOverToes(body, sides, o.cues.knees),
    checkJointRange("knee-range", `${sideName(lead)} knee travels through the rep`, o.cues.range, `knee_${lead}.flex`, 55),
    checkFlatBack(o.cues.back),
    checkNeutralNeck(o.cues.neck),
    ...(o.feet === "both" ? [] : [checkRestingLegStill(otherSide(o.feet), o.cues.rest!)]),
    ...(o.extraChecks?.(body) ?? []),
  ];
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    laterality: o.feet === "both" ? "bilateral" : "unilateral",
    machines: machine,
    setup(body, ctx) {
      const plate = machine.footplates!.sled.surface;
      const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
      const s = POSTURE_HINTS.incline45;
      const sled = carried(machine.carrier("sled")!, ctx.live);
      const feet: Goal[] = sides.flatMap((side) =>
        plantFootFlat(body, side, plate, pointOnPad(plate, o.heelAlong, 0, sideSign(side) * o.stanceX), o.toeOut, 40, 0, sled),
      );
      const free = o.feet === "both" ? null : otherSide(o.feet);
      const required: RequiredContact[] = [
        ...SEAT_45_REQUIRED,
        ...sides.flatMap((side) => [
          { label: `${sideName(side)} heel`, anchor: `heel_${side}`, part: "leg-press-45.footplate" },
          { label: `${sideName(side)} forefoot`, anchor: `ballIn_${side}`, part: "leg-press-45.footplate" },
        ]),
      ];
      const resting = free ? restingLegOn45(body, free) : null;
      return {
        hints: {
          start: { ...s, ...SEATED_45, ...ARMS, "hip.flex": 62, "hip.abd": 12, "hip.rot": 10, "knee.flex": 18, "ankle.dorsi": 0, ...resting?.hints },
          end: {
            ...s,
            ...SEATED_45,
            ...ARMS,
            "hip.flex": o.bottom.hip,
            "hip.abd": 16,
            "hip.rot": 10,
            "knee.flex": o.bottom.knee,
            "ankle.dorsi": o.bottom.ankle,
            ...resting?.hints,
          },
        },
        extras: 1,
        extraStart: [o.sledTop],
        goals: [
          ...seatOn45(body, machine, ctx.live),
          ...feet,
          ...(resting?.goals ?? []),
          // One leg pushing off-centre slides the pelvis across the seat toward the resting side; it stays centred.
          ...(free ? [pin(body, "pelvisBottom", () => MIDLINE, 60, "x")] : []),
          ...(free ? sides.map((side) => within(({ frame }) => kneeOffFootLine(body, frame, side), -0.03, 0.03, 300)) : [mirrored(body, 6)]),
        ],
        keyGoals: {
          start: [lockAngle(body, `knee_${lead}.flex`, o.topKnee ?? 6, 60), ({ q, push }) => push(q[body.dofCount] - o.sledTop)],
          end: [lockAngle(body, `knee_${lead}.flex`, o.bottom.knee, 10)],
        },
        stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
        progress: (frame) => anchorPoint(body, frame, `heel_${lead}`).y,
        ground: "sacrum",
        grasps,
        loads: [],
        support: {
          kind: "supported",
          rail: true,
          passive: ["lumbar", "thoracic", "neck"],
          // The sled presses the working soles down its rails with the part of its weight the rails don't carry.
          contacts: [
            { kind: "rest", anchors: sides.flatMap((side) => footContact(side).anchors), normal: [0, -Math.SQRT1_2, -Math.SQRT1_2], share: ALONG_RAIL },
          ],
        },
        required,
        checks: checks(body),
        cameraHint: { view: "Side", elevationDeg: 15, zoom: 0.92 },
      };
    },
  });
}
