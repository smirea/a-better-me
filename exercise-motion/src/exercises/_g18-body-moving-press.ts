import { SIDES, type Body, type Frame } from "../body";
import { footContact, type Contact, type FormCheck, type LoadAttachment, type RequiredContact } from "../exercise";
import { holdGrasp } from "../grasp";
import { padLoad, padOnLimb, restOnPad, rideContact } from "../machine-contacts";
import { horizontalHackMachine, seatedHackMachine } from "../machines";
import { checkFlatBack, checkJointRange, checkNeutralNeck, plantBothFeetOnPlate, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { lockAngle, mirrored, type Goal } from "../solver";
import { HANDS_BY_HEAD } from "./_leg-machines";
import { checkKnees, checkKneesOverToes } from "./_g18-press-common";

type HackKind = "lying" | "seated";

/**
 * The two body-moving presses: the plate stays put and the lifter rides a carriage away from it. The carriage's travel
 * is read from the body every frame, from the pad the legs push into: the shoulder pads on the lying machine, whose
 * back pad runs along its rail, and the seat on the seated one. The lying machine's stack pulls the shoulders toward
 * the plate through a cable; the seated machine's plates ride its carriage, resisting with their share along the rail.
 */
function hackRig(kind: HackKind) {
  if (kind === "lying") {
    const still = horizontalHackMachine();
    let travelOf: (frame: Frame) => number = () => 0;
    const machine = horizontalHackMachine({ drive: (frame) => ({ carriageTravel: travelOf(frame) }) });
    return {
      id: "horizontal-hack",
      platePart: "horizontal-hack.footplate",
      machine,
      plate: machine.footplates!.footplate.surface,
      drive(body: Body) {
        travelOf = padOnLimb(body, still, "shoulder_L", "carriageTravel", "shoulderTop_L");
        return machine;
      },
      travel: (frame: Frame) => travelOf(frame),
      ride: (body: Body, live: Parameters<typeof restOnPad>[3]): Goal[] => [
        ...restOnPad(body, machine, "back", live, "upperBack"),
        ...restOnPad(body, machine, "back", live, "sacrum"),
        ...SIDES.flatMap((side) => restOnPad(body, machine, `shoulder_${side}`, live, `shoulderTop_${side}`, { sink: 0.01, weight: 60 })),
      ],
      loads: (): LoadAttachment[] => SIDES.map((side) => padLoad(machine, `shoulder_${side}`, "carriageTravel", `shoulderTop_${side}`, 0.5)),
      contacts: (): Contact[] => [rideContact(machine, "back", "carriageTravel", ["upperBack", "sacrum"])],
      required: [
        { label: "Back pad", anchor: "upperBack", part: "horizontal-hack.back_pad" },
        { label: "Hips on the pad", anchor: "sacrum", part: "horizontal-hack.back_pad" },
        { label: "Left shoulder pad", anchor: "shoulderTop_L", part: "horizontal-hack.shoulder_pad_L" },
        { label: "Right shoulder pad", anchor: "shoulderTop_R", part: "horizontal-hack.shoulder_pad_R" },
      ] as RequiredContact[],
    };
  }
  const still = seatedHackMachine();
  let travelOf: (frame: Frame) => number = () => 0;
  const machine = seatedHackMachine({ drive: (frame) => ({ carriageTravel: travelOf(frame) }) });
  return {
    id: "horizontal-hack-seated",
    platePart: "horizontal-hack-seated.footplate_plate",
    machine,
    plate: machine.footplates!.footplate.surface,
    drive(body: Body) {
      travelOf = padOnLimb(body, still, "seat", "carriageTravel", "pelvisBottom");
      return machine;
    },
    travel: (frame: Frame) => travelOf(frame),
    ride: (body: Body, live: Parameters<typeof restOnPad>[3]): Goal[] => [
      ...restOnPad(body, machine, "seat", live, "pelvisBottom", { along: [-0.06, 0.06], weight: 60 }),
      ...restOnPad(body, machine, "back", live, "upperBack"),
      ...restOnPad(body, machine, "back", live, "sacrum"),
    ],
    loads: (): LoadAttachment[] => [padLoad(machine, "seat", "carriageTravel", "pelvisBottom", 1, { kg: 40, plates: true })],
    contacts: (): Contact[] => [
      rideContact(machine, "seat", "carriageTravel", ["pelvisBottom"]),
      rideContact(machine, "back", "carriageTravel", ["upperBack", "sacrum"]),
    ],
    required: [
      { label: "Seat", anchor: "pelvisBottom", part: "horizontal-hack-seated.seat_pad" },
      { label: "Backrest", anchor: "upperBack", part: "horizontal-hack-seated.back_pad" },
    ] as RequiredContact[],
  };
}

const footRequired = (part: string): RequiredContact[] =>
  SIDES.flatMap((side) => [
    { label: `${side === "L" ? "Left" : "Right"} heel`, anchor: `heel_${side}`, part },
    { label: `${side === "L" ? "Left" : "Right"} forefoot`, anchor: `ballIn_${side}`, part },
  ]);

/** The bottom of a rep is the selected weight back on its stop: the carriage at the end of its rails nearest the plate. */
function checkCarriageStops(travel: (frame: Frame) => number, cue: string): FormCheck {
  return {
    id: "stack-touches",
    label: "Weights touch down at the bottom",
    cue,
    evaluate: ({ frames, bottom }) => {
      const off = travel(frames[bottom]) * 100;
      return { pass: off <= 2, measured: `carriage ${off.toFixed(1)} cm off its stop at the bottom` };
    },
  };
}

export interface HackSquatOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  kind: HackKind;
  heelAlong: number;
  stanceX: number;
  toeOut: number;
  hints: { start: Record<string, number>; end: Record<string, number> };
  topKnee: number;
  depth: { cue: string; lo: number; hi: number };
  cues: { lockout: string; stop: string; knees: string; range: string; back: string; neck: string };
}

export function hackSquat(o: HackSquatOptions) {
  const r = hackRig(o.kind);
  const checks = (body: Body): FormCheck[] => [
    ...checkKnees([...SIDES], "depth", "knee bends past 90°", o.depth.cue, "peak", o.depth.lo, o.depth.hi),
    ...checkKnees([...SIDES], "lockout", "knee straight or just bent at the top", o.cues.lockout, "start", 0, 20),
    checkCarriageStops(r.travel, o.cues.stop),
    checkKneesOverToes(body, [...SIDES], o.cues.knees),
    checkJointRange("knee-range", "Knees travel through the rep", o.cues.range, "knee_L.flex", 60),
    checkFlatBack(o.cues.back),
    checkNeutralNeck(o.cues.neck),
  ];
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    machines: (body) => r.drive(body),
    setup(body, ctx) {
      const grasps = [r.machine.grasp("L", "handle_L"), r.machine.grasp("R", "handle_R")];
      return {
        hints: o.hints,
        goals: [
          ...r.ride(body, ctx.live),
          ...plantBothFeetOnPlate(body, r.plate, o.stanceX, o.heelAlong, o.toeOut, 40),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, o.kind === "seated" ? { style: "neutral", weight: 120 } : {})),
          mirrored(body, 6),
        ],
        keyGoals: {
          start: [lockAngle(body, "knee_L.flex", o.topKnee, 60)],
          end: [({ frame, push }) => push(300 * r.travel(frame))],
        },
        stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
        progress: (frame) => r.travel(frame),
        ground: "heel_L",
        grasps,
        loads: r.loads(),
        support: {
          kind: "planted",
          passive: ["lumbar", "thoracic", "neck"],
          contacts: [...r.contacts(), ...SIDES.map((side) => footContact(side))],
        },
        required: [...r.required, ...footRequired(r.platePart)],
        checks: checks(body),
        cameraHint: { view: "Side", elevationDeg: o.kind === "seated" ? 8 : 10, zoom: o.kind === "seated" ? 1.0 : 0.9 },
      };
    },
  });
}

/** Lying hips and shoulders on the carriage: the arms reach up beside the head to the handles by the shoulder pads. */
export const LYING_HACK = { ...POSTURE_HINTS.supineFloor, ...HANDS_BY_HEAD, "root.pitch": -80, "hip.abd": 10, "hip.rot": 0 };
