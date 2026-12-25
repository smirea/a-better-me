import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck, Tempo } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg, rad } from "../math";
import { cableAttachment, cableEye, cableEyeAt, cableTether, latPulldownMachine, propHandles } from "../machines";
import { plantBothFeet, POSTURE_HINTS, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, pin, restOnPlane, within, type Goal } from "../solver";
import { controlledReturn, PULL_PHASES } from "./_rows";
import { rowStation } from "./_g16-row-station";
import { torsoLean } from "./_g16-pulldown-shared";

/** A pull's tempo with the half-second hold at the contraction the dossier asks for (g16, family I). */
const SCAPULA_TEMPO: Tempo = { lower: 1.5, bottom: 0.5, raise: 2.2, top: 0.4 };

const span = (context: CheckContext, read: (frame: Frame) => number) => {
  const v = context.frames.map(read);
  return Math.max(...v) - Math.min(...v);
};
const barMid = (body: Body, frame: Frame) => anchorPoint(body, frame, "grip_L").add(anchorPoint(body, frame, "grip_R")).multiplyScalar(0.5);

function elbowsStraight(cue: string): FormCheck {
  return {
    id: "elbows-straight",
    label: "Elbows straight",
    cue,
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 10, "° of elbow bend"),
  };
}

function torsoStill(body: Body, cue: string): FormCheck {
  return {
    id: "torso-still",
    label: "Torso held still",
    cue,
    evaluate: (context) => {
      const moved = span(context, (frame) => torsoLean(body, frame));
      return { pass: moved <= 5, measured: `torso lean changes ${moved.toFixed(1)}°` };
    },
  };
}

function barTravel(body: Body, cue: string, lo: number, hi: number): FormCheck {
  return {
    id: "bar-travel",
    label: `Bar travels ${lo}–${hi} cm`,
    cue,
    evaluate: ({ frames, top, bottom }) => {
      const cm = barMid(body, frames[top]).distanceTo(barMid(body, frames[bottom])) * 100;
      return { pass: cm >= lo && cm <= hi, measured: `bar moves ${cm.toFixed(1)} cm` };
    },
  };
}

function clavicleRange(key: "elev" | "prot", label: string, cue: string, fall: number): FormCheck {
  return {
    id: `blades-${key}`,
    label,
    cue,
    evaluate: ({ angles, top, bottom }) => {
      const drop = Math.min(...SIDES.map((s) => deg(angles[top][`clavicle_${s}.${key}`] - angles[bottom][`clavicle_${s}.${key}`])));
      return { pass: drop >= fall, measured: `shoulder blades move ${drop.toFixed(0)}°` };
    },
  };
}

/**
 * "Without bending your elbows or leaning your torso back, pull your shoulder blades backward and in toward each
 * other": on the seated cable row with the lat bar, only the shoulder blades move.
 */
export function kelsoShrug(o: { id: string; catalogId: string; name: string; kg: number }) {
  const SEAT_Z = -0.6;
  const station = rowStation({ grip: 0.24, seatZ: SEAT_Z, restCable: 0.3 });
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    machines: station.machine,
    setup(body, ctx) {
      const m = ctx.machine! as ReturnType<typeof station.machine>;
      const s = station.setup(body, m, ctx.live);
      const sit = {
        ...POSTURE_HINTS.seated,
        "root.y": s.seat.origin[1] + 0.09,
        "root.z": SEAT_Z,
        "root.pitch": 0,
        "hip.flex": 82,
        "hip.abd": 6,
        "knee.flex": 32,
        "ankle.dorsi": -5,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        "clavicle.elev": 2,
        "shoulder.elev": 65,
        "shoulder.plane": 90,
        "elbow.flex": 4,
        "forearm.pron": 80,
      };
      const seatAt = new Vector3(0, s.seat.origin[1] - 0.006, SEAT_Z);
      const goals: Goal[] = [
        ...s.feet,
        pin(body, "pelvisBottom", () => seatAt, 400),
        ...s.hands,
        ...s.armsAlongCable(30),
        mirrored(body, 40),
        within(({ frame }) => rad(torsoLean(body, frame)), rad(-5), rad(5), 300),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 15, 40, 60),
          angleWithin(body, `elbow_${side}.flex`, 0, 6, 80),
          angleWithin(body, `clavicle_${side}.elev`, -2, 3, 60),
        ]),
        lockAngle(body, "lumbar.flex", -2, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "neck.flex", 0, 8),
      ];
      return {
        hints: { start: { ...sit, "clavicle.prot": 21 }, end: { ...sit, "clavicle.prot": -21 } },
        goals,
        effort: true,
        steady: [(frame) => rad(torsoLean(body, frame)), (frame) => 2 * frame.pos[body.index.knee_L].y, (frame) => 2 * frame.pos[body.index.knee_R].y],
        keyGoals: {
          start: SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 18, 25, 80)),
          end: SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -18, 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -barMid(body, frame).z,
        ground: "pelvisBottom",
        props: s.props,
        propState: s.propState,
        grasps: s.grasps,
        tethers: s.tethers,
        tetherState: s.tetherState,
        loads: s.loads,
        support: { kind: "seated", passive: ["hip", "knee", "ankle"], bars: s.bars },
        required: s.required,
        tempo: SCAPULA_TEMPO,
        phaseLabels: PULL_PHASES,
        checks: [
          elbowsStraight("Without bending your elbows or leaning your torso back, pull your shoulder blades backward and in toward each other as far as you can."),
          torsoStill(body, "Avoid bending your elbows, leaning forward at your hips, or rounding your lower back."),
          clavicleRange(
            "prot",
            "Shoulder blades from slouched to squeezed",
            "At the end of this motion, your shoulder girdles should resemble a slouched posture as they are pulled forward beyond their normal resting position, which often produces a stretching sensation in your upper back muscles.",
            30,
          ),
          barTravel(body, "In contrast to a row, the bar will only move a short distance during this variation, since you are isolating motion of your shoulder blades without moving your arms directly.", 6, 14),
          s.feetOnPlates("Sit down on the seat and place your feet in contact with the foot plates, as your knees are bent enough to position the bar within your reach after leaning forward."),
          controlledReturn("Reverse the motion by allowing your shoulder blades to move forward and spread apart from each other as far as they can in a controlled manner."),
        ],
        cameraHint: { view: "Back", azimuthDeg: -140, elevationDeg: 18, zoom: 1.1 },
      };
    },
  });
}

/** 3 cm above the cable pulldowns' setting: at the full shrug the bar's pull pressed the thighs 6 cm into the rollers. */
const THIGH_PAD = -0.02;
const PULLDOWN_REST = 0.15;
/** The pulldown's seat offset: the pelvis this far in front of the seat's centre, under the pulley. */
const PULLDOWN_SEAT_Z = 0.18;
const latBar = propHandles("prop-lat-bar");

/**
 * "While keeping your elbows straight and your torso upright, fully pull your shoulders down away from your ears": on
 * the lat pulldown, arms overhead in line with the cable, only the collarbones move, from a full shrug to depressed.
 */
export function scapularPulldown(o: { id: string; catalogId: string; name: string; kg: number; grip: number }) {
  const bar = cableAttachment("bar", "prop-lat-bar");
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    machines: () => latPulldownMachine({ thighPadOffset: THIGH_PAD, restCable: PULLDOWN_REST, bar: (_frame, _extras, propStates) => cableEyeAt(bar, propStates[0]) }),
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat = machine.surfaces!.seat;
      const padL = machine.surfaces!.thigh_pad_L;
      const padR = machine.surfaces!.thigh_pad_R;
      const pulley = machine.pulleys!.pulley.pos as [number, number, number];
      const grasps = SIDES.map((side) => graspProp(side, "bar", latBar.grip));
      const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", bar, [bar]);
      const seatZ = seat.origin[2] + PULLDOWN_SEAT_Z;
      const sit = {
        ...POSTURE_HINTS.seated,
        "root.y": seat.origin[1] + 0.09,
        "root.z": seatZ,
        "root.pitch": -3,
        "hip.flex": 90,
        "knee.flex": 78,
        "ankle.dorsi": 2,
        "lumbar.flex": -2,
        "thoracic.flex": 0,
        "neck.flex": 0,
        "shoulder.elev": 165,
        "shoulder.plane": 80,
        "elbow.flex": 4,
        "forearm.pron": 80,
      };
      const goals: Goal[] = [
        ...plantBothFeet(body, 0.16, 0.04, 0.1, 0, 80),
        ...sitOnSeat(body, seat.origin[1], seatZ, 0.006, 400),
        restOnPlane(body, "thighFront_L", new Vector3(...padL.origin), new Vector3(...padL.normal), 50, 0.004),
        restOnPlane(body, "thighFront_R", new Vector3(...padR.origin), new Vector3(...padR.normal), 50, 0.004),
        // "Torso upright": a lean of up to 8° back keeps the bar clear of the face at the shrug.
        within(({ frame }) => rad(torsoLean(body, frame)), rad(0), rad(8), 300),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          lockAngle(body, `hip_${side}.flex`, 92, 12),
          lockAngle(body, `knee_${side}.flex`, 78, 10),
          lockAngle(body, `ankle_${side}.dorsi`, 2, 14),
          angleWithin(body, `elbow_${side}.flex`, 0, 6, 80),
        ]),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "overhand", at: sideSign(g.side) * o.grip, weight: 90, align: 16 })),
        ...SIDES.flatMap((side) => [angleWithin(body, `wrist_${side}.flex`, -15, 20, 80), angleWithin(body, `wrist_${side}.dev`, -10, 10, 60)]),
        lockAngle(body, "lumbar.flex", -3, 20),
        lockAngle(body, "thoracic.flex", -3, 20),
        lockAngle(body, "neck.flex", 0, 6),
      ];
      return {
        hints: { start: { ...sit, "clavicle.elev": 28 }, end: { ...sit, "clavicle.elev": -7, "shoulder.elev": 160 } },
        goals,
        effort: true,
        steady: [(frame) => rad(torsoLean(body, frame))],
        keyGoals: {
          start: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, 25, 32, 80)),
          end: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, -10, -5, 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -barMid(body, frame).y,
        ground: "pelvisBottom",
        props: [bar],
        propState: (frame) => [carryProp(body, frame, bar, grasps, { toward: pulley })],
        grasps,
        tethers: [cable.def],
        tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates)],
        loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang", pulley, eye: Math.hypot(...cableEye("prop-lat-bar")), rest: PULLDOWN_REST }],
        support: { kind: "seated", passive: ["hip", "knee", "ankle"], bars: [["grip_L", "grip_R"]] },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: "lat-pulldown.seat_pad" },
          { label: "Left thigh", anchor: "thighFront_L", prop: "lat-pulldown.thigh_pad" },
          { label: "Right thigh", anchor: "thighFront_R", prop: "lat-pulldown.thigh_pad" },
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
          ),
        ],
        tempo: SCAPULA_TEMPO,
        phaseLabels: PULL_PHASES,
        checks: [
          elbowsStraight("While keeping your elbows straight and your torso upright, fully pull your shoulders down away from your ears"),
          torsoStill(body, "While keeping your elbows straight and your torso upright, fully pull your shoulders down away from your ears"),
          clavicleRange("elev", "Shoulders from a full shrug to pulled down", "Reverse the motion in a controlled manner by allowing the cable’s resistance to pull your shoulders upward into a fully shrugged position.", 25),
          barTravel(body, "While the range of motion for this exercise may vary among different individuals, this exercise involves a low amplitude of total movement.", 4, 12),
          controlledReturn("Reverse the motion in a controlled manner by allowing the cable’s resistance to pull your shoulders upward into a fully shrugged position."),
        ],
        cameraHint: { view: "Back", azimuthDeg: -145, elevationDeg: 12 },
      };
    },
  });
}
