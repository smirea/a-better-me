import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body } from "../body";
import { footContact, type FormCheck, type RequiredContact } from "../exercise";
import { carried, holdGrasp, type LiveProps } from "../grasp";
import { pointOnPad } from "../equipment";
import { leverageLegPressMachine, seatedLegPressMachine } from "../machines";
import { checkFlatBack, checkNeutralNeck, POSTURE_HINTS, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, pin, plantFootFlat, restOnPlane, within, type Goal } from "../solver";
import { checkKnees, checkKneesOverToes, otherSide, sideName, workingSides, type PressFeet } from "./_g18-press-common";

export const ARMS = { "shoulder.elev": 25, "shoulder.plane": 60, "elbow.flex": 20, "forearm.pron": 0, "clavicle.prot": 0, "clavicle.elev": 0 };

/**
 * The two machines the family runs on. The pin press's sled rolls back on level rails and lifts the stack one for one,
 * so the feet are pushed square to the leaning plate; the leverage press's plate hangs from an overhead axle and its
 * arm pushes the soles square to itself, about 10° above level.
 */
export function rig(kind: "pin" | "leverage", seatOffset: number, buttocksBack?: number) {
  if (kind === "pin") {
    const machine = seatedLegPressMachine({ seatOffset, drive: (_frame, extras) => ({ sledTravel: extras[0] }) });
    const plate = machine.footplates!.sled.surface;
    const n = new Vector3(...plate.normal);
    return {
      machine,
      id: "seated-leg-press",
      plate,
      carrier: "sled",
      pitch: -25,
      buttocksBack: buttocksBack ?? 0.08,
      push: n,
      share: 1 / -n.z,
      topSeed: 0.3,
      // The bottom is where the selected plates come to rest on the stack.
      atStop: (q: Float64Array, body: Body) => 300 * q[body.dofCount],
    };
  }
  const machine = leverageLegPressMachine({ drive: (_frame, extras) => ({ pressDeg: extras[0] }) });
  const tilt = (10 * Math.PI) / 180;
  return {
    machine,
    id: "leverage-leg-press",
    plate: machine.footplates!.footplate.surface,
    carrier: "footplate",
    pitch: -35,
    buttocksBack: 0.06,
    push: new Vector3(0, -Math.sin(tilt), -Math.cos(tilt)),
    share: 1,
    topSeed: 25,
    // The bottom is the arm back on its stop.
    atStop: (q: Float64Array, body: Body) => 3 * q[body.dofCount],
  };
}

export type PressRig = ReturnType<typeof rig>;

export const seatRequired = (r: PressRig): RequiredContact[] => [
  { label: "Seat", anchor: "pelvisBottom", part: `${r.id}.seat_pad` },
  { label: "Backrest", anchor: "upperBack", part: `${r.id}.back_pad` },
];

/** Where the root sits for the solve's first guess: on the seat, pitched back to the backrest. */
export function seatedOn(r: PressRig) {
  const seat = r.machine.surfaces!.seat;
  return { "root.y": seat.origin[1] + 0.09, "root.z": seat.origin[2] - 0.04, "root.pitch": r.pitch };
}

/** Back and head on the backrest, buttocks on one spot of the seat, hands on the side handles. */
export function seatOnPress(body: Body, r: PressRig, live: LiveProps): Goal[] {
  const seat = r.machine.surfaces!.seat;
  const back = r.machine.surfaces!.back;
  const buttocks = new Vector3(0, seat.origin[1] - 0.01, seat.origin[2] - r.buttocksBack);
  return [
    ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null }),
    restOnPlane(body, "occiput", new Vector3(...back.origin), new Vector3(...back.normal), 30, 0.004),
    // "Keeping your buttocks firmly planted on the seat": one spot on it for the whole rep.
    pin(body, "pelvisBottom", () => buttocks, 80, "yz"),
    ...SIDES.flatMap((side) => holdGrasp(body, r.machine.grasp(side, `handle_${side}`), live, { style: "neutral" })),
  ];
}

export interface SeatedLegPressOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  machine: "pin" | "leverage";
  feet: PressFeet;
  heelAlong: number;
  stanceX: number;
  toeOut: number;
  /** The seat carriage's shift toward the plate (pin press only), which sets the knee bend with the weights down. */
  seatOffset?: number;
  bottom: { knee: number; hip: number; ankle: number };
  /**
   * Hip rotation for feet turned well out: the thighs turn out with them, held there with the ankles near flat, or the
   * solve takes the toe-out up in rolled ankles and inward-turned hips, flips basin mid-rep and folds the thighs into
   * the belly.
   */
  hipRot?: number;
  depth: { cue: string; lo: number; hi: number };
  /** Where the resting foot goes on a single-leg press, and the cue that says so. */
  freeFoot?: { x: number; z: number; cue: string };
  cues: { lockout: string; knees: string; back: string; neck: string };
  extraChecks?: (body: Body) => FormCheck[];
}

export function seatedLegPress(o: SeatedLegPressOptions) {
  const r = rig(o.machine, o.seatOffset ?? 0);
  const { machine, plate } = r;
  const sides = workingSides(o.feet);
  const lead = sides[0];
  const free = o.feet === "both" ? null : otherSide(o.feet);
  if (free && !o.freeFoot) throw new Error(`${o.id}: a single-leg press says where the resting foot goes`);
  const checks = (body: Body): FormCheck[] => [
    ...checkKnees(sides, "depth", "knee bent about 90° at the bottom", o.depth.cue, "peak", o.depth.lo, o.depth.hi),
    ...checkKnees(sides, "lockout", "knee straight or just bent at the top", o.cues.lockout, "start", 0, 15),
    ...(o.machine === "pin"
      ? [
          {
            id: "stack-touches",
            label: "Weights touch down at the bottom",
            cue: "A sign of an appropriately controlled movement is having the weights you selected lightly contact the rest of the weight stack at the end range.",
            evaluate: ({ sequence, bottom }) => {
              const travel = sequence.glbStates?.[bottom]?.[0]?.find((p) => p.node === "sled")?.posOffset?.[2] ?? Infinity;
              return { pass: travel <= 0.01, measured: `sled ${(travel * 100).toFixed(1)} cm off its stop at the bottom` };
            },
          } satisfies FormCheck,
        ]
      : []),
    checkKneesOverToes(body, sides, o.cues.knees),
    checkFlatBack(o.cues.back),
    checkNeutralNeck(o.cues.neck),
    ...(free
      ? [
          {
            id: "free-foot-down",
            label: `${sideName(free)} foot rests off the platform`,
            cue: o.freeFoot!.cue,
            evaluate: ({ frames }) => {
              const lift = Math.max(...frames.map((f) => anchorPoint(body, f, `heel_${free}`).y)) * 100;
              return { pass: lift <= 2, measured: `resting heel at most ${lift.toFixed(1)} cm off the floor` };
            },
          } satisfies FormCheck,
        ]
      : []),
    ...(o.extraChecks?.(body) ?? []),
  ];
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    laterality: free ? "unilateral" : "bilateral",
    machines: machine,
    setup(body, ctx) {
      const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
      const s = POSTURE_HINTS.seated;
      const seatedAt = seatedOn(r);
      const onPlate = carried(machine.carrier(r.carrier)!, ctx.live);
      const freeHints = free ? { [`hip_${free}.flex`]: 70, [`hip_${free}.abd`]: o.freeFoot!.x > 0.3 ? 22 : 8, [`knee_${free}.flex`]: 90, [`ankle_${free}.dorsi`]: 0 } : {};
      const freeGoals: Goal[] = free ? plantFootFlat(body, free, 0, new Vector3(sideSign(free) * o.freeFoot!.x, 0, o.freeFoot!.z), 0.1, 60) : [];
      const required: RequiredContact[] = [
        ...seatRequired(r),
        ...sides.flatMap((side) => [
          { label: `${sideName(side)} heel`, anchor: `heel_${side}`, part: `${r.id}.footplate` },
          { label: `${sideName(side)} forefoot`, anchor: `ballIn_${side}`, part: `${r.id}.footplate` },
        ]),
        ...(free ? [{ label: `${sideName(free)} foot resting on the floor`, anchor: `heel_${free}`, surfaceY: 0 }] : []),
      ];
      return {
        hints: {
          start: { ...s, ...seatedAt, ...ARMS, "hip.flex": 72, "hip.abd": 12, "hip.rot": o.hipRot ?? 10, "knee.flex": 10, "ankle.dorsi": -8, ...freeHints },
          end: {
            ...s,
            ...seatedAt,
            ...ARMS,
            "hip.flex": o.bottom.hip,
            "hip.abd": 13,
            "hip.rot": o.hipRot ?? 10,
            "knee.flex": o.bottom.knee,
            "ankle.dorsi": o.bottom.ankle,
            ...freeHints,
          },
        },
        extras: 1,
        extraStart: [r.topSeed],
        goals: [
          ...seatOnPress(body, r, ctx.live),
          ...sides.flatMap((side) =>
            plantFootFlat(body, side, plate, pointOnPad(plate, o.heelAlong, 0, sideSign(side) * o.stanceX), o.toeOut, 120, 0, onPlate),
          ),
          ...freeGoals,
          ...sides.map((side) => within(({ frame }) => kneeOffFootLine(body, frame, side), -0.03, 0.03, 300)),
          ...(o.hipRot === undefined
            ? []
            : sides.flatMap((side) => [
                angleWithin(body, `hip_${side}.rot`, o.hipRot! - 8, o.hipRot! + 8, 30),
                angleWithin(body, `ankle_${side}.inv`, -4, 6, 30),
              ])),
          ...(free ? [] : [mirrored(body, 6)]),
        ],
        keyGoals: {
          start: [lockAngle(body, `knee_${lead}.flex`, 6, 60)],
          end: [({ q, push }) => push(r.atStop(q, body))],
        },
        stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
        progress: (frame) => -anchorPoint(body, frame, `heel_${lead}`).z,
        ground: "sacrum",
        grasps,
        loads: [],
        support: {
          kind: "supported",
          rail: true,
          passive: ["lumbar", "thoracic", "neck"],
          contacts: [
            { kind: "rest", anchors: sides.flatMap((side) => footContact(side).anchors), normal: [r.push.x, r.push.y, r.push.z], share: r.share },
            ...(free ? [footContact(free)] : []),
          ],
        },
        required,
        checks: checks(body),
        cameraHint: { view: "Side", elevationDeg: 8, zoom: 1.1 },
      };
    },
  });
}
