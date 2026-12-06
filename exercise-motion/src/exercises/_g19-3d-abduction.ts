import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { Contact, FormCheck, LoadAttachment, RequiredContact } from "../exercise";
import { holdGrasp } from "../grasp";
import { livePad, padOnLimb, restOnPad, type SkinPoint } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import { hipAbductor3dMachine, hornPlates, machineSpec, type HipAbductor3dState, type MachineInstance } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const MACHINE = "hip-abductor-3d";
const spec = machineSpec(MACHINE);
/** The skin the lower-leg pad presses: the outside of the calf at its widest, 0.15 m below the knee. */
const on = (s: Side) => `calfOuter_${s}`;
/** The outer shin just below the knee, where the pad's top end lies; with the calf it keeps the shin along the pad. */
const shinTop = (s: Side): SkinPoint => ({ joint: `knee_${s}`, local: [(s === "L" ? 1 : -1) * 0.056, -0.05, -0.005] });

const side = (s: Side) => (s === "L" ? "Left" : "Right");
const kneeSpread = (body: Body, frame: Frame) => frame.pos[body.index.knee_L].x - frame.pos[body.index.knee_R].x;

const ka = new Vector3();
const kb = new Vector3();
/** The knee's bend from straight, in degrees. */
function kneeBend(body: Body, frame: Frame, s: Side) {
  const knee = frame.pos[body.index[`knee_${s}`]];
  ka.subVectors(frame.pos[body.index[`hip_${s}`]], knee);
  kb.subVectors(frame.pos[body.index[`ankle_${s}`]], knee);
  return 180 - deg(ka.angleTo(kb));
}

/** The lower back's bend, pelvis to chest, in radians. */
const lumbarBend = (body: Body, frame: Frame) =>
  ka.set(0, 1, 0).applyQuaternion(frame.rot[body.index.pelvis]).angleTo(kb.set(0, 1, 0).applyQuaternion(frame.rot[body.index.lumbar]));
const kneeDrop = (body: Body, from: Frame, to: Frame) =>
  Math.min(...SIDES.map((s) => from.pos[body.index[`knee_${s}`]].y - to.pos[body.index[`knee_${s}`]].y));

const up = new Vector3();
/** How far the chest leans forward of vertical, in degrees (back past vertical is negative). */
function trunkLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

/** Distance from a hip joint to its arm's tilted axle: the pad stays put on the leg only with the hip on it. */
function offAxle(body: Body, frame: Frame, s: Side) {
  const pivot = spec.anchors.pivots![`arm_${s}`];
  const axis = new Vector3(...pivot.axis).normalize();
  const h = new Vector3().subVectors(frame.pos[body.index[`hip_${s}`]], new Vector3(...pivot.origin));
  return h.addScaledVector(axis, -h.dot(axis)).length();
}

export type Recline = "upright" | "reclined";

/** Backrest recline past its bind (10° behind vertical) and the trunk lean it sets, for each version. */
const POSTURES: Record<Recline, { recline: number; lean: [number, number]; hipFlex: number }> = {
  upright: { recline: 0, lean: [-13, -7], hipFlex: 85 },
  reclined: { recline: 25, lean: [-38, -32], hipFlex: 58 },
};

export interface Abduction3dOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  recline: Recline;
  cues: { back: string; curve: string };
}

const CUES = {
  pads: "Place your feet on the foot bar with the outer aspect of your knees and/or lower thighs contacting the knee pads.",
  together: "After doing so, you should now be in the starting position with your legs as close together as the machine permits.",
  spread: "Push out against the pads to spread your legs fully apart.",
  descend: "Your legs will naturally descend closer to the ground when you focus on spreading your legs apart along the machine’s path of motion.",
  belt: "If your machine has a seatbelt, snugly fasten it around your hips.",
  lower: "There is no need to perform this step with an extremely slow tempo, but you should avoid letting the machine’s resistance abruptly swing your legs together.",
  handles: "Grasp the handles for additional stability and continue holding them throughout your set.",
};

/**
 * The 3D hip abductor: belted on the seat, back on the backrest, the outer calves against lower-leg pads on arms that
 * turn about tilted axles through the hip joints, so each leg turns as one piece with its pad, out and down. Each arm
 * follows its own calf; the plates sit on a weight arm behind the seat that turns half the arms' mean travel.
 */
export function abduction3d(o: Abduction3dOptions) {
  const posture = POSTURES[o.recline];
  const settings: Partial<HipAbductor3dState> = { reclineDeg: posture.recline };
  const still = hipAbductor3dMachine(settings);
  const open: Record<Side, (frame: Frame) => number> = { L: () => 0, R: () => 0 };
  const theta = (frame: Frame) => (open.L(frame) + open.R(frame)) / 2;

  const loads = (): LoadAttachment[] => {
    // Plates on horns 0.40 m behind the weight arm's axle, which turns `weightArmRatio` of the arms' mean travel: each
    // arm carries half that moment, pushed on the calf at its distance from the arm's tilted axle.
    const horns = machineSpec(MACHINE).anchors.points!;
    const axle = spec.anchors.pivots!.weight_arm.origin;
    const horn = Math.abs(horns.horn_L.pos[2] - axle[2]);
    const moment = (horn * (spec.params!.weightArmRatio as number)) / 2;
    return SIDES.map((s): LoadAttachment => {
      const pivot = still.pivots![`arm_${s}`];
      const axis = new Vector3(...pivot.axis).normalize();
      const pad = new Vector3(...still.surfaces![`shin_pad_${s}`].origin).sub(new Vector3(...pivot.origin));
      const reach = pad.addScaledVector(axis, -pad.dot(axis)).length();
      const closed = new Vector3(...still.surfaces![`shin_pad_${s}`].origin);
      const opened = new Vector3(...still.at({ [s === "L" ? "openDegL" : "openDegR"]: 2 }).surfaces![`shin_pad_${s}`].origin);
      const away = opened.sub(closed).normalize();
      return {
        anchor: on(s),
        share: moment / reach,
        grip: "rest",
        lever: { pivot: pivot.origin, axis: [-axis.x, -axis.y, -axis.z] as Vec3 },
        stop: { origin: [closed.x, closed.y, closed.z], normal: [away.x, away.y, away.z] },
      };
    });
  };

  const padGap = (machine: MachineInstance<HipAbductor3dState>, body: Body, frame: Frame) => {
    const m = machine.atFrame(frame, [], []);
    return Math.max(
      ...SIDES.map((s) => {
        const pad = m.surfaces![`shin_pad_${s}`];
        return Math.abs(anchorPoint(body, frame, on(s)).sub(new Vector3(...pad.origin)).dot(new Vector3(...pad.normal)));
      }),
    );
  };

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "total",
    machines: (body) => {
      // Each arm's own opening is optional in the state (unset follows `openDeg`), which `padOnLimb`'s keys exclude.
      const sided = still as unknown as MachineInstance<Required<HipAbductor3dState>>;
      for (const s of SIDES) open[s] = padOnLimb(body, sided, `shin_pad_${s}`, s === "L" ? "openDegL" : "openDegR", on(s));
      return hipAbductor3dMachine({ ...settings, drive: (frame) => ({ openDegL: open.L(frame), openDegR: open.R(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<HipAbductor3dState>;
      const plates = hornPlates(machine, o.loadKg / 2);
      const back = machine.surfaces!.back;
      const grasps = SIDES.map((s) => machine.grasp(s, `handle_${s}`));
      const padAlong = SIDES.map((s) => {
        const at = livePad(machine, `shin_pad_${s}`, ctx.live);
        const p = new Vector3();
        const t = new Vector3();
        return within(
          ({ frame, q }) => {
            const pad = at(frame, q);
            t.set(...pad.up).cross(new Vector3(...pad.normal));
            return anchorPoint(body, frame, on(s), p).sub(new Vector3(...pad.origin)).dot(t);
          },
          -0.025,
          0.005,
          150,
        );
      });
      const contacts: Contact[] = [
        { kind: "rest", anchors: ["blade_L", "blade_R"], normal: back.normal as Vec3 },
        ...grasps.map((g): Contact => ({ kind: "hold", anchors: [`grip_${g.side}`] })),
      ];
      const required: RequiredContact[] = [
        { label: "Seat", anchor: "seat", part: `${MACHINE}.seat_pad` },
        ...SIDES.map((s) => ({ label: `${side(s)} shoulder blade on the backrest`, anchor: `blade_${s}`, part: `${MACHINE}.back_pad` })),
        ...SIDES.map((s) => ({ label: `${side(s)} calf on its pad`, anchor: on(s), part: `${MACHINE}.shin_pad_${s}` })),
      ];
      const checks: FormCheck[] = [
        {
          id: "pads-on-legs",
          label: "Lower legs stay on the pads",
          cue: CUES.pads,
          evaluate: (context) => everyFrame(context, (frame) => padGap(machine, body, frame) * 100, 2, " cm between a calf and its pad"),
        },
        {
          id: "together",
          label: "Legs as close together as the machine permits",
          cue: CUES.together,
          evaluate: ({ frames, top }) => {
            const spread = kneeSpread(body, frames[top]);
            return { pass: spread <= 0.25, measured: `knee centres ${(spread * 100).toFixed(0)} cm apart` };
          },
        },
        {
          id: "spread",
          label: "Legs spread apart",
          cue: CUES.spread,
          evaluate: ({ frames, top, bottom }) => {
            const from = kneeSpread(body, frames[top]);
            const to = kneeSpread(body, frames[bottom]);
            return { pass: to - from >= 0.3, measured: `knee centres ${(from * 100).toFixed(0)} → ${(to * 100).toFixed(0)} cm apart` };
          },
        },
        {
          id: "descend",
          label: "Legs descend as they spread",
          cue: CUES.descend,
          evaluate: ({ frames, top, bottom }) => {
            const drop = kneeDrop(body, frames[top], frames[bottom]);
            return { pass: drop >= 0.06, measured: `knees ${(drop * 100).toFixed(1)} cm lower at the end` };
          },
        },
        {
          id: "belted",
          label: "Hips stay belted to the seat",
          cue: CUES.belt,
          evaluate: (context) =>
            everyFrame(context, (frame) => frame.pos[body.index.pelvis].distanceTo(context.frames[context.top].pos[body.index.pelvis]) * 100, 2, " cm of pelvis travel"),
        },
        {
          id: "back-curve",
          label: "Natural curve of the back held",
          cue: o.cues.curve,
          evaluate: ({ angles }) => {
            const v = angles.map((a) => deg(a["lumbar.flex"]));
            const lo = Math.min(...v);
            const hi = Math.max(...v);
            return { pass: lo >= -5 && hi <= 10 && hi - lo <= 5, measured: `lumbar flexion ${lo.toFixed(1)}..${hi.toFixed(1)}°` };
          },
        },
        {
          id: "back-on-backrest",
          label: "Back stays on the backrest",
          cue: o.cues.back,
          evaluate: ({ frames }) => {
            const lean = frames.map((f) => trunkLean(body, f));
            const change = Math.max(...lean) - Math.min(...lean);
            return { pass: change <= 4, measured: `trunk angle changes ${change.toFixed(1)}°` };
          },
        },
        checkControlledLowering(CUES.lower, "toEnd"),
      ];
      const base = {
        ...POSTURE_HINTS.seated,
        "root.x": 0,
        "root.y": spec.params!.hipY as number,
        "root.z": 0,
        "root.pitch": (posture.lean[0] + posture.lean[1]) / 2,
        "hip.flex": posture.hipFlex,
        "hip.abd": 0,
        "hip.rot": 0,
        "knee.flex": 90,
        "ankle.dorsi": -10,
        "lumbar.flex": 2,
        "thoracic.flex": 0,
        "neck.flex": 0,
        "shoulder.elev": 25,
        "shoulder.plane": 60,
        "elbow.flex": 20,
        "forearm.pron": 0,
      };
      return {
        hints: {
          start: base,
          end: { ...base, "hip.flex": posture.hipFlex - 15, "hip.abd": 35, "hip.rot": 0 },
        },
        goals: [
          ...restOnPad(body, machine, "seat", ctx.live, "seat", { weight: 200 }),
          ...SIDES.flatMap((s) => restOnPad(body, machine, "back", ctx.live, `blade_${s}`, { weight: 200 })),
          // Two points of the calf held at their places on the pad: a single point lets the shin roll round it, the hip
          // turning in to swing the feet out while the knees stay together, and a loose one lets the leg slide up the
          // pad as it opens instead of following it out and down.
          ...SIDES.flatMap((s) => restOnPad(body, machine, `shin_pad_${s}`, ctx.live, on(s), { along: [-0.03, -0.01], weight: 200 })),
          ...SIDES.flatMap((s) => restOnPad(body, machine, `shin_pad_${s}`, ctx.live, shinTop(s), { along: [0.06, 0.12], weight: 200 })),
          ...SIDES.map((s) => within(({ frame }) => (s === "L" ? 1 : -1) * frame.pos[body.index[`ankle_${s}`]].x, 0.06, 1, 150)),
          ...padAlong,
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
          ...SIDES.map((s) => within(({ frame }) => offAxle(body, frame, s), 0, 0.02, 400)),
          // A pad's face is a plane a calf could also meet from the far side, crossing the knees: keep each on its own side.
          ...SIDES.map((s) => within(({ frame }) => (s === "L" ? 1 : -1) * frame.pos[body.index[`knee_${s}`]].x, 0.08, 1, 200)),
          ...SIDES.map((s) => angleWithin(body, `knee_${s}.flex`, 80, 95, 60)),
          within(({ frame }) => trunkLean(body, frame), posture.lean[0], posture.lean[1], 200),
          within(({ frame }) => open.L(frame) - open.R(frame), -1.5, 1.5, 100),
          angleWithin(body, "lumbar.flex", -2, 6, 60),
          angleWithin(body, "neck.flex", -5, 10, 40),
          mirrored(body, 100),
        ],
        effort: true,
        steady: [
          (frame) => trunkLean(body, frame),
          (frame) => 5 * frame.pos[0].y,
          (frame) => 5 * frame.pos[0].z,
          ...SIDES.map((s) => (frame: Frame) => kneeBend(body, frame, s)),
          (frame) => deg(lumbarBend(body, frame)),
        ],
        keyGoals: {
          start: [within(({ frame }) => theta(frame), 0, 2, 150)],
          end: [within(({ frame }) => theta(frame), 55, 61, 150)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Spread", "Open", "Return", "Together"],
        progress: (frame) => theta(frame),
        ground: "seat",
        grasps,
        props: plates.props,
        propState: plates.states,
        loads: loads(),
        support: { kind: "seated", passive: ["knee", "ankle"], contacts },
        required,
        checks,
        // Three-quarter rather than square on: from the front the backrest hides the plates behind the seat.
        cameraHint: { view: "Angle", azimuthDeg: -35, elevationDeg: 25 },
      };
    },
  });
}

export const ABDUCTION_3D_CUES = {
  uprightBack: "Sit down on the machine's seat with your torso upright against the backrest and the back of your hip bones against the backrest.",
  uprightCurve: "Maintain the natural curvature of your back throughout the set rather than excessively arching it or rounding during the exercise.",
  reclinedBack: "Lean back at your hips and place your back on the backrest.",
  reclinedCurve: "Maintain the natural curvature of your lower back throughout the set rather than excessively arching it.",
  handles: CUES.handles,
};
