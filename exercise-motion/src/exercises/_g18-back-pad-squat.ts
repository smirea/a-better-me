import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { footContact, type Contact, type FormCheck, type LoadAttachment, type RequiredContact, type Tempo } from "../exercise";
import { holdGrasp, type LiveProps } from "../grasp";
import { padLoad, padOnLimb, restOnPad, rideContact } from "../machine-contacts";
import { hackSquatMachine, leverageSquatMachine, pendulumSquatMachine, pinLoadedSquatMachine, vSquatMachine } from "../machines";
import { machineSpec, type MachineInstance } from "../machines/core";
import type { Vec3 } from "../math";
import { checkFlatBack, checkJointRange, checkNeutralNeck, plantBothFeetOnPlate, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, type Goal } from "../solver";
import { checkKnees, checkKneesOverToes } from "./_g18-press-common";
import { HANDS_BY_HEAD } from "./_leg-machines";
import { checkControlledLowering } from "./_tempo";

/**
 * The back-pad squats: the hack squat's carriage on 45° rails, and the pendulum, V and pin-loaded squats' arms. The
 * leverage squat's yoke carries shoulder pads alone, with no back pad, as the lifter faces its column.
 */
export type BackPadKind = "hack" | "pendulum" | "v" | "pin" | "leverage";

/** Skin of the back the pad carries: the shoulder blades and the buttocks, with the lower back's curve between them. */
const BACK = ["blade_L", "blade_R", "glute_L", "glute_R"];

const at = new Vector3();

interface Rig {
  machine: MachineInstance<object>;
  drive(body: Body): MachineInstance<object>;
  /** How far the moving part sits off its bottom stop for a frame: metres of carriage, degrees of arm. */
  travel(frame: Frame): number;
  loads(): LoadAttachment[];
  contacts(): Contact[];
  /** Where the buttocks sit on the moving part, which stays the same while the lifter rides it without sliding. */
  seat?(body: Body): (frame: Frame) => number;
}

/**
 * The carriage or arm follows the left shoulder under its pad, read every frame from the body, so the pads ride the
 * lifter through the whole rep instead of being interpolated on their own and drifting off him.
 */
function rig(kind: BackPadKind): Rig {
  if (kind === "hack") {
    const still = hackSquatMachine();
    let travel: (frame: Frame) => number = () => 0;
    const machine = hackSquatMachine({ drive: (frame) => ({ carriageTravel: travel(frame) }) });
    return {
      machine,
      drive(body) {
        travel = padOnLimb(body, still, "shoulder_L", "carriageTravel", "shoulderTop_L");
        return machine;
      },
      travel: (frame) => travel(frame),
      // The plates ride the carriage with its own 45 kg, resisting with their share along the rails.
      loads: () => SIDES.map((side) => padLoad(machine, `shoulder_${side}`, "carriageTravel", `shoulderTop_${side}`, 0.5, { plates: true, kg: 22.5 })),
      contacts: () => [rideContact(machine, "back", "carriageTravel", BACK)],
      seat(body) {
        const dir = machine.rails!.carriage.dir;
        return (frame) => {
          const p = anchorPoint(body, frame, "glute_L", at);
          return p.x * dir[0] + p.y * dir[1] + p.z * dir[2] - travel(frame);
        };
      },
    };
  }
  const build = { pendulum: pendulumSquatMachine, v: vSquatMachine, pin: pinLoadedSquatMachine, leverage: leverageSquatMachine }[kind];
  const still = build({});
  let lift: (frame: Frame) => number = () => 0;
  const machine = build({ drive: (frame) => ({ liftDeg: lift(frame) }) });
  const horns = machineSpec(machine.id).anchors.points ?? {};
  // The V-squat's counterbalanced lever starts at 24.5 kg with no plates on it.
  const kg = kind === "v" ? 24.5 / 2 : undefined;
  return {
    machine,
    drive(body) {
      lift = padOnLimb(body, still, "shoulder_L", "liftDeg", "shoulderTop_L");
      return machine;
    },
    travel: (frame) => lift(frame),
    loads: () =>
      SIDES.map((side) => {
        // The rep turns above the arm's stop, as the catalog's safety sits under the deepest squat: the load never rests.
        const load = padLoad(machine, `shoulder_${side}`, "liftDeg", `shoulderTop_${side}`, 0.5, { stop: false, ...(kg ? { kg } : {}) });
        const horn = horns[`horn_${side}`];
        // A stack on a cam resists alike at every angle; plates on a horn resist with their moment about the axle.
        if (kind === "pin" || !horn || !load.lever) return load;
        return { ...load, lever: { ...load.lever, horn: { at: horn.pos as Vec3, handle: still.surfaces![`shoulder_${side}`].origin as Vec3 } } };
      }),
    contacts: () => (kind === "leverage" ? [] : [rideContact(machine, "back", "liftDeg", BACK)]),
    seat:
      kind === "leverage"
        ? undefined
        : (body) => {
            const axle = machine.pivots![kind === "v" ? "lever" : "arm"].origin;
            return (frame) => {
              const p = anchorPoint(body, frame, "glute_L", at);
              return Math.hypot(p.y - axle[1], p.z - axle[2]);
            };
          },
  };
}

export interface BackPadSquatOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  kind: BackPadKind;
  stanceX: number;
  toeOut: number;
  /** Heels this far up the footplate from its lower edge. */
  heelAlong: number;
  /** Seeds for the top and the bottom: the root's height and depth, the trunk's pitch, hip, knee and ankle angles. */
  top: { y: number; z: number; pitch: number; hip: number; knee: number; ankle: number };
  bottom: { y: number; z: number; pitch: number; hip: number; knee: number; ankle: number };
  /** Where in the depth cue's window the rep bottoms out: a carriage or arm reaching its bottom stop sets the limit. */
  bottomKnee: [number, number];
  /** The knee window the catalog's depth cue allows at the bottom, and at the top. */
  depth: { lo: number; hi: number; cue: string };
  lockout: { lo: number; hi: number; cue: string };
  cues: { knees: string; back: string; neck: string; lower: string };
  tempo?: Tempo;
  extraChecks?: FormCheck[];
  /** Arm seeds for handles away from the head, and the footplate's part when the machine names it otherwise. */
  arms?: Record<string, number>;
  /** Holds beyond the pads, feet and grasps, where no back pad steadies the lifter. */
  extraGoals?: (body: Body) => Goal[];
  footPart?: string;
  /** The hips' window at the top, where nothing behind the lifter stands them up. */
  topHip?: [number, number];
  /**
   * Metres the sacrum travels back for each metre it drops, where no back pad keeps the hips on a path: a straight
   * line between the top and the bottom bends the hips and knees together instead of hinging first.
   */
  hipPath?: number;
}

/** The hack squat's setup and cues, which its paused variant shares word for word. */
export const HACK_SQUAT_CUES = {
  stanceX: 0.17,
  toeOut: 0.25,
  heelAlong: 0.15,
  top: { y: 0.87, z: -0.21, pitch: -45, hip: 6, knee: 12, ankle: -22 },
  bottom: { y: 0.6, z: 0.07, pitch: -45, hip: 95, knee: 110, ankle: 25 },
  bottomKnee: [105, 112] as [number, number],
  depth: {
    lo: 90,
    hi: 125,
    cue: "People can commonly descend until their knees are bent by at least 90 degrees, and some lifters can reach the point at which their thighs touch their calves with their knees fully bent.",
  },
  lockout: { lo: 0, hi: 20, cue: "Your knees should now be straight or just slightly bent." },
  cues: {
    knees: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    back: "Rather than being rounded in a slouched posture, your back should be near a neutral position, like when you are normally standing upright.",
    neck: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
    lower: "While you do not have to perform an extremely slow lowering phase, you should be actively in control the entire time.",
  },
};

/** The pendulum and V-squat word their cues alike; the pin-loaded squat, which has none, borrows them. */
export const LEVER_SQUAT_CUES = {
  depth: {
    lo: 90,
    hi: 135,
    cue: "People can commonly descend until their knees are bent by at least 90 degrees, and some lifters can reach the point at which their thighs touch their calves with their knees fully bent.",
  },
  lockout: { lo: 0, hi: 20, cue: "Your knees should now be straight or just slightly bent." },
  cues: {
    knees: HACK_SQUAT_CUES.cues.knees,
    back: "Continue squatting down through the full range of motion you can comfortably perform while keeping your heels fully on the foot plate, along with your back flat against the back pad.",
    neck: HACK_SQUAT_CUES.cues.neck,
    lower: "While you do not have to perform an extremely slow lowering phase, you should be actively in control the entire time.",
  },
};

function hipLine(body: Body, back: number): (frame: Frame) => number {
  const p = new Vector3();
  return (frame) => {
    anchorPoint(body, frame, "sacrum", p);
    return p.z - back * p.y;
  };
}

/**
 * Facing the leverage squat's column with the yoke on the shoulders and the hands on its neutral handles. The handles
 * hang off the yoke's front cross bar: elbows down and out keep the forearms under the bar and outside the arms
 * reaching back over the shoulders.
 */
export const LEVERAGE_SETUP = {
  kind: "leverage" as const,
  footPart: "platform",
  arms: { "clavicle.elev": 4, "clavicle.prot": 0, "shoulder.elev": 50, "shoulder.plane": 35, "shoulder.twist": 0, "elbow.flex": 110, "forearm.pron": 0 },
  goals: (body: Body): Goal[] => [
    ...SIDES.flatMap((side) => [lockAngle(body, `shoulder_${side}.plane`, 35, 2), lockAngle(body, `clavicle_${side}.elev`, 4, 6)]),
    // No back pad holds the spine straight here, and the builder's locks let the top round 8°.
    lockAngle(body, "lumbar.flex", 0, 60),
    lockAngle(body, "thoracic.flex", 0, 60),
  ],
};

export function backPadSquat(o: BackPadSquatOptions) {
  const r = rig(o.kind);
  const part = (name: string) => `${r.machine.id}.${name}`;
  const checks = (body: Body): FormCheck[] => [
    ...checkKnees([...SIDES], "depth", "knee bends to depth", o.depth.cue, "peak", o.depth.lo, o.depth.hi),
    ...checkKnees([...SIDES], "lockout", "knee straight or just bent at the top", o.lockout.cue, "start", o.lockout.lo, o.lockout.hi),
    checkKneesOverToes(body, [...SIDES], o.cues.knees),
    checkJointRange("knee-range", "Knees travel through the rep", o.depth.cue, "knee_L.flex", 70),
    checkFlatBack(o.cues.back),
    checkNeutralNeck(o.cues.neck),
    checkControlledLowering(o.cues.lower, "toStart"),
    ...(o.extraChecks ?? []),
  ];
  const pose = (p: BackPadSquatOptions["top"]) => ({
    ...POSTURE_HINTS.standing,
    ...(o.arms ?? HANDS_BY_HEAD),
    "root.y": p.y,
    "root.z": p.z,
    "root.pitch": p.pitch,
    "hip.flex": p.hip,
    "hip.abd": 10,
    "hip.rot": 12,
    "knee.flex": p.knee,
    "ankle.dorsi": p.ankle,
  });
  const ride = (body: Body, live: LiveProps): Goal[] => [
    ...SIDES.flatMap((side) =>
      // With no back pad behind the lifter, nothing else keeps the shoulders from sliding along the shoulder pads.
      restOnPad(body, r.machine, `shoulder_${side}`, live, `shoulderTop_${side}`, { sink: 0.01, ...(r.seat ? { weight: 60 } : { weight: 200, along: [-0.01, 0.01] as [number, number] }) }),
    ),
    ...(r.seat ? BACK.flatMap((anchor) => restOnPad(body, r.machine, "back", live, anchor, { weight: 120 })) : []),
  ];
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    machines: (body) => r.drive(body),
    setup(body, ctx) {
      const plate = r.machine.footplates!.footplate.surface;
      const grasps = SIDES.map((side) => r.machine.grasp(side, `handle_${side}`));
      return {
        hints: { start: pose(o.top), end: pose(o.bottom) },
        goals: [
          ...ride(body, ctx.live),
          ...plantBothFeetOnPlate(body, plate, o.stanceX, o.heelAlong, o.toeOut, 100),
          // Fists beside the head with the elbows out: the thumbs point back toward the pad, which no grip style names.
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 120, wrist: 4 })),
          ...(o.extraGoals?.(body) ?? []),
          mirrored(body, 40),
          lockAngle(body, "lumbar.flex", 0, 20),
          lockAngle(body, "thoracic.flex", 0, 20),
          lockAngle(body, "neck.flex", 0, 6),
        ],
        effort: true,
        // "Continue keeping your back ... snugly in contact with the back pad": the lifter rides the pad, not slides on it.
        steady: r.seat ? [r.seat(body)] : o.hipPath !== undefined ? [hipLine(body, o.hipPath)] : [],
        stiffness: { default: 0.3, root: 0.3 },
        keyGoals: {
          start: SIDES.flatMap((side) => [
            angleWithin(body, `knee_${side}.flex`, o.lockout.lo + 2, o.lockout.hi - 2, 80),
            ...(o.topHip ? [angleWithin(body, `hip_${side}.flex`, o.topHip[0], o.topHip[1], 80)] : []),
          ]),
          end: SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, o.bottomKnee[0], o.bottomKnee[1], 80)),
        },
        progress: (frame) => -r.travel(frame),
        ground: "heel_L",
        grasps,
        loads: r.loads(),
        support: {
          kind: "planted",
          passive: ["lumbar", "thoracic", "neck"],
          contacts: [...r.contacts(), ...SIDES.map((side) => footContact(side, { normal: plate.normal as Vec3 }))],
        },
        required: [
          ...(r.seat
            ? [
                // The pad is crowned along its middle, where the spine meets it.
                { label: "Upper back on the pad", anchor: "upperBack", part: part("back_pad") },
                { label: "Hips on the pad", anchor: "glute_L", part: part("back_pad") },
              ]
            : []),
          ...SIDES.flatMap((side): RequiredContact[] => {
            const name = side === "L" ? "Left" : "Right";
            return [
              { label: `${name} shoulder pad`, anchor: `shoulderTop_${side}`, part: part(`shoulder_pad_${side}`) },
              { label: `${name} heel`, anchor: `heel_${side}`, part: part(o.footPart ?? "footplate_plate") },
              { label: `${name} forefoot`, anchor: `ballIn_${side}`, part: part(o.footPart ?? "footplate_plate") },
            ];
          }),
        ],
        checks: checks(body),
        tempo: o.tempo ?? { lower: 2, bottom: 0.3, raise: 1.5, top: 0.4 },
        phaseLabels: ["Lower", "Bottom", "Drive", "Top"],
        cameraHint: { view: "Side", elevationDeg: 10, zoom: 0.9 },
      };
    },
  });
}
