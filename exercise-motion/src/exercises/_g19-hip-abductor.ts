import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { Contact, FormCheck, LoadAttachment, RequiredContact } from "../exercise";
import { carried, holdGrasp, type Grasp } from "../grasp";
import { livePad, padOnLimb, restOnPad } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import {
  hipAbductorAdductorMachine,
  hipAbductorAdductorPlateMachine,
  hornPlates,
  machineSpec,
  type HipAbductorAdductorState,
  type MachineInstance,
} from "../machines";
import { bodyBrace, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, plantFootFlat, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export type AbductorPosture = "upright" | "leaned" | "reclined";

/** Backrest recline, trunk lean (degrees forward of vertical) and the hint's hip bend for each posture. */
const POSTURES: Record<AbductorPosture, { recline: number; lean: [number, number]; hipFlex: number }> = {
  upright: { recline: 0, lean: [-12, -8], hipFlex: 85 },
  leaned: { recline: 0, lean: [29, 33], hipFlex: 118 },
  reclined: { recline: 25, lean: [-37, -33], hipFlex: 55 },
};

export interface HipAbductorOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  plate: boolean;
  posture: AbductorPosture;
  adduction: boolean;
  checks?: FormCheck[];
  cues: { torso: string; lower: string };
}

const up = new Vector3();
/** How far the chest leans forward of vertical, in degrees (back past vertical is negative). */
export function trunkLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

const kneeSpread = (body: Body, frame: Frame) => frame.pos[body.index.knee_L].x - frame.pos[body.index.knee_R].x;

const CUES = {
  pads: "Place your feet on the footplates with the outer aspect of your knees and/or lower thighs contacting the knee pads.",
  padsIn: "Spread your legs apart to place your feet on the footplates with the inner aspect of your knees and/or lower thighs contacting the knee pads.",
  closed: "After doing so, you should now be in the starting position with your legs as close together as the machine permits.",
  closedIn: "Drive your knees in toward each other until your legs are situated directly in front of you.",
  open: "Spread your legs apart from each other through your hips’ available range of motion.",
  openIn: "Reverse the motion by allowing your knees to move out and away from each other in a controlled manner through the full range of motion your flexibility comfortably permits.",
  lowerOut: "Reverse the motion by allowing your legs to move in toward each other in a controlled manner.",
};

/**
 * The seated hip abductor/adductor combo: both thighs turn about vertical axles under the hip joints, the knee pads
 * pressed on the outer knees (abduction) or swivelled to the inner knees (adduction), the soles on footrests that
 * ride the arms. Each arm's angle is read from its own thigh every frame. Upright and reclined, the back rests on the
 * backrest and the hands hold the side handles; leaned forward, only the pelvis is back at the backrest and the hands
 * rest on the thighs, since the model has no front handles.
 */
export function hipAbductor(o: HipAbductorOptions) {
  const posture = POSTURES[o.posture];
  const mid = o.plate ? "hip-abductor-adductor-plate" : "hip-abductor-adductor";
  const factory = o.plate ? hipAbductorAdductorPlateMachine : hipAbductorAdductorMachine;
  const spec = machineSpec(mid);
  // Abduction: the stack rests with the arms together and lifts as they open. Adduction: it rests with them spread
  // a little past the start and lifts as they close.
  const startDeg = o.adduction ? 50 : 0;
  const settings: Partial<HipAbductorAdductorState> = { padDeg: o.adduction ? 180 : 0, startDeg, reclineDeg: posture.recline };
  const still = factory(settings);
  const on = (s: Side) => (o.adduction ? `thighInnerLow_${s}` : `thighOuterLow_${s}`);
  const open: Record<Side, (frame: Frame) => number> = { L: () => 0, R: () => 0 };
  // How far the knees have swung out about the arms' axles, read from the body: the arms' own angles come from where
  // the thighs meet the pads' planes, which any thigh pose does.
  const axleL = still.pivots!.arm_L.origin;
  const kneeOut = (body: Body, frame: Frame, s: Side) => {
    const k = frame.pos[body.index[`knee_${s}`]];
    return deg(Math.atan2(sideSign(s) * (k.x - sideSign(s) * axleL[0]), k.z - axleL[2]));
  };
  const opening = (body: Body, frame: Frame) => (kneeOut(body, frame, "L") + kneeOut(body, frame, "R")) / 2;
  // Abduction closes until the knees are straight ahead. Adduction's pads, swivelled inside the knees, stand 2.4 cm
  // past the midline at bind, so their rear corners meet with the arms about 7.4° open: the closed end is the arms
  // just past that, read from the arms themselves, with the knees about 0.30 m apart.
  const PADS_MEET = 7.4;
  const armMean = (frame: Frame) => (open.L(frame) + open.R(frame)) / 2;
  // Leaned forward the belly comes down between the thighs, which start a little apart to leave it room.
  const closedAt: [number, number] = o.adduction ? [PADS_MEET + 0.2, PADS_MEET + 1.2] : o.posture === "leaned" ? [3, 5] : [0, 3];
  // Leaned forward the hips are flexed past 115°, where the adductors run out of length sooner.
  const openAt: [number, number] = o.adduction ? [42, 47] : o.posture === "leaned" ? [33, 37] : [36, 44];
  const [startAt, endAt] = o.adduction ? [openAt, closedAt] : [closedAt, openAt];

  const padGap = (machine: MachineInstance<HipAbductorAdductorState>, body: Body, frame: Frame) => {
    const m = machine.atFrame(frame, [], []);
    return Math.max(
      ...SIDES.map((s) => {
        const pad = m.surfaces![`knee_pad_${s}`];
        return anchorPoint(body, frame, on(s)).sub(new Vector3(...pad.origin)).dot(new Vector3(...pad.normal));
      }),
    );
  };

  const loads = (machine: MachineInstance<HipAbductorAdductorState>): { loads: LoadAttachment[]; plates?: ReturnType<typeof hornPlates> } => {
    const pad = still.surfaces!.knee_pad_L;
    const axle = still.pivots!.arm_L.origin;
    const reach = Math.hypot(pad.origin[0] - axle[0], pad.origin[2] - axle[2]);
    // Moment each arm carries per kg·g. Pin: the cam lifts the stack `stackPerRad` per radian of the arms' mean
    // travel, so each arm carries half of that. Plate: the weight arm turns `weightArmRatio` of the arms' mean travel
    // and its horns sit `HORN` behind its axle at its height; the horns' cos(turn) (0.93 at a 40° spread) is left at 1.
    const HORN = 0.4;
    const moment = o.plate ? (HORN * (spec.params!.weightArmRatio as number)) / 2 : (spec.params!.stackPerRad as number) / 2;
    const attach = SIDES.map((s): LoadAttachment => {
      const pivot = still.pivots![`arm_${s}`];
      const sign = o.adduction ? 1 : -1;
      const axis: Vec3 = [sign * pivot.axis[0], sign * pivot.axis[1], sign * pivot.axis[2]];
      return { anchor: on(s), share: moment / reach, grip: "rest", lever: { pivot: pivot.origin, axis } };
    });
    return { loads: attach, ...(o.plate ? { plates: hornPlates(machine, o.loadKg / 2) } : {}) };
  };

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "total",
    machines: (body) => {
      // Each arm's own opening is optional in the state (unset follows `openDeg`), which `padOnLimb`'s keys exclude.
      const sided = still as unknown as MachineInstance<Required<HipAbductorAdductorState>>;
      for (const s of SIDES) open[s] = padOnLimb(body, sided, `knee_pad_${s}`, s === "L" ? "openDegL" : "openDegR", on(s));
      return factory({ ...settings, drive: (frame) => ({ openDegL: open.L(frame), openDegR: open.R(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<HipAbductorAdductorState>;
      const load = loads(machine);
      const back = machine.surfaces!.back;
      const leaned = o.posture === "leaned";
      const grasps: Grasp[] = leaned ? [] : SIDES.map((s) => machine.grasp(s, `handle_${s}`));
      // Leaned forward the side handles are behind the shoulders and the model has no front handles; the catalog
      // leaves the arms "in whichever comfortable position you prefer". Crossed over the chest the forearms overlap,
      // and on the low thigh the fingers reach the knee pads, so the palms rest mid-thigh, fingers turned in off the
      // pads and elbows out past the belly, and ride the thighs out.
      const hands = leaned
        ? SIDES.map((s) => bodyBrace(body, `palm_${s}`, `thighFrontMid_${s}`, { weight: 30, fingers: new Vector3(-0.5 * sideSign(s), -1, 0).normalize() }))
        : [];
      const elbowsOut = leaned ? SIDES.map((s) => angleWithin(body, `shoulder_${s}.plane`, 35, 60, 60)) : [];
      const axleOff = (frame: Frame, s: Side) => {
        const h = frame.pos[body.index[`hip_${s}`]];
        const axle = still.pivots![`arm_${s}`].origin;
        return Math.hypot(h.x - axle[0], h.z - axle[2]);
      };
      const padAlong = SIDES.map((s) => {
        const at = livePad(machine, `knee_pad_${s}`, ctx.live);
        const p = new Vector3();
        const t = new Vector3();
        return within(
          ({ frame, q }) => {
            const pad = at(frame, q);
            t.set(...pad.up).cross(new Vector3(...pad.normal));
            return anchorPoint(body, frame, on(s), p).sub(new Vector3(...pad.origin)).dot(t);
          },
          -0.05,
          0.05,
          150,
        );
      });
      const feet = SIDES.flatMap((s) => {
        const surface = machine.surfaces![`foot_${s}`];
        const heel = new Vector3(...surface.origin).addScaledVector(new Vector3(...surface.up), 0.04);
        return plantFootFlat(body, s, surface, heel, 0, 300, 0, carried(machine.carrier(`foot_${s}`)!, ctx.live));
      });
      const backGoals: Goal[] = leaned
        ? restOnPad(body, machine, "back", ctx.live, "beltBack", { weight: 60 })
        : SIDES.flatMap((s) => restOnPad(body, machine, "back", ctx.live, `blade_${s}`, { weight: 120 }));
      const contacts: Contact[] = [
        ...(leaned ? [] : [{ kind: "rest" as const, anchors: ["blade_L", "blade_R"], normal: back.normal as Vec3 }]),
        ...grasps.map((g): Contact => ({ kind: "hold", anchors: [`grip_${g.side}`] })),
      ];
      const required: RequiredContact[] = [
        { label: "Seat", anchor: "seat", part: `${mid}.seat_pad` },
        ...(leaned ? [] : SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} shoulder blade`, anchor: `blade_${s}`, part: `${mid}.back_pad` }))),
        ...SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} knee on its pad`, anchor: on(s), part: `${mid}.knee_pad_${s}` })),
        ...SIDES.flatMap((s) =>
          (["heel", "ballIn", "ballOut"] as const).map((a) => ({ label: `${s === "L" ? "Left" : "Right"} ${a}`, anchor: `${a}_${s}`, part: `${mid}.footrest_${s}` })),
        ),
      ];
      const closedFrame = (c: { top: number; bottom: number }) => (o.adduction ? c.bottom : c.top);
      const openFrame = (c: { top: number; bottom: number }) => (o.adduction ? c.top : c.bottom);
      const checks: FormCheck[] = [
        {
          id: "pads-on-knees",
          label: "Pads on the knees",
          cue: o.adduction ? CUES.padsIn : CUES.pads,
          evaluate: (context) => everyFrame(context, (frame) => Math.abs(padGap(machine, body, frame)) * 100, 2, " cm between a knee and its pad"),
        },
        {
          id: "closed",
          label: "Legs as close together as the machine permits",
          cue: o.adduction ? CUES.closedIn : CUES.closed,
          evaluate: (context) => {
            const frame = context.frames[closedFrame(context)];
            const spread = kneeSpread(body, frame);
            if (!o.adduction) return { pass: spread <= 0.25, measured: `knee centres ${(spread * 100).toFixed(0)} cm apart` };
            const past = armMean(frame) - PADS_MEET;
            return { pass: past >= 0 && past <= 1.5, measured: `arms ${past.toFixed(1)}° short of the pads meeting, knee centres ${(spread * 100).toFixed(0)} cm apart` };
          },
        },
        {
          id: "open",
          label: "Legs spread wide",
          cue: o.adduction ? CUES.openIn : CUES.open,
          evaluate: (context) => {
            const spread = kneeSpread(body, context.frames[openFrame(context)]);
            return { pass: spread >= 0.6, measured: `knee centres ${(spread * 100).toFixed(0)} cm apart` };
          },
        },
        {
          id: "symmetric",
          label: "Both legs move together",
          cue: o.adduction ? CUES.closedIn : CUES.open,
          evaluate: (context) => everyFrame(context, (frame) => Math.abs(open.L(frame) - open.R(frame)), 4, "° between the two arms"),
        },
        {
          id: "torso-still",
          label: leaned ? "Torso stays leaned forward" : "Back stays on the backrest",
          cue: o.cues.torso,
          evaluate: ({ frames }) => {
            const lean = frames.map((f) => trunkLean(body, f));
            const change = Math.max(...lean) - Math.min(...lean);
            const least = Math.min(...lean);
            return leaned
              ? { pass: change <= 4 && least >= 28, measured: `lean ${least.toFixed(0)}° or more, changes ${change.toFixed(1)}°` }
              : { pass: change <= 4, measured: `trunk angle changes ${change.toFixed(1)}°` };
          },
        },
        ...(leaned
          ? [
              {
                id: "hinged",
                label: "Lean from the hips, back flat",
                cue: "To train your glutes and other hip muscles in a way that differs from when you maintain a fully upright torso, the forward lean should occur from hip motion rather than simply rounding your back.",
                evaluate: (context) => everyFrame(context, (_, a) => deg(a["lumbar.flex"]), 10, "° of lumbar flexion"),
              } satisfies FormCheck,
            ]
          : []),
        {
          id: "feet-on-footrests",
          label: "Feet stay on the footplates",
          cue: o.adduction ? CUES.padsIn : CUES.pads,
          evaluate: ({ angles }) => {
            const v = angles.map((a) => deg(a["knee_L.flex"]));
            const change = Math.max(...v) - Math.min(...v);
            return { pass: change <= 5, measured: `knee bend changes ${change.toFixed(1)}°` };
          },
        },
        checkControlledLowering(o.cues.lower, "toEnd"),
        ...(o.checks ?? []),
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
        "knee.flex": 45,
        "ankle.dorsi": 0,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        ...(leaned
          ? { "shoulder.elev": 35, "shoulder.plane": 80, "elbow.flex": 30, "forearm.pron": 60 }
          : { "shoulder.elev": 20, "shoulder.plane": 70, "elbow.flex": 60, "forearm.pron": 0 }),
      };
      const spread = (deg: number) => ({ "hip.abd": deg * 0.6, "hip.rot": -deg * 0.4 });
      return {
        hints: {
          start: { ...base, ...spread((startAt[0] + startAt[1]) / 2) },
          end: { ...base, ...spread((endAt[0] + endAt[1]) / 2) },
        },
        goals: [
          ...restOnPad(body, machine, "seat", ctx.live, "seat", { weight: 200 }),
          ...backGoals,
          ...feet,
          ...SIDES.flatMap((s) => restOnPad(body, machine, `knee_pad_${s}`, ctx.live, on(s), { along: [-0.06, 0.06], weight: 200 })),
          ...padAlong,
          // Reclined, the handles sit low beside the hips: the hand lines up with them through the elbow, not a bent wrist.
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300, wrist: o.posture === "reclined" ? 4 : undefined })),
          ...hands.flatMap((h) => h.goals),
          ...elbowsOut,
          ...SIDES.map((s) => within(({ frame }) => axleOff(frame, s), 0, 0.02, 400)),
          within(({ frame }) => trunkLean(body, frame), posture.lean[0], posture.lean[1], 200),
          within(({ frame }) => open.L(frame) - open.R(frame), -1.5, 1.5, 100),
          angleWithin(body, "lumbar.flex", leaned ? -2 : -4, 6, 80),
          angleWithin(body, "thoracic.flex", -4, 6, 80),
          angleWithin(body, "neck.flex", -10, 8, 40),
          mirrored(body, 30),
        ],
        effort: true,
        steady: [
          (frame) => trunkLean(body, frame),
          (frame) => 5 * frame.pos[0].y,
          (frame) => 5 * frame.pos[0].z,
          ...SIDES.map((s) => (frame: Frame) => 100 * frame.pos[body.index[`shoulder_${s}`]].distanceTo(frame.pos[body.index[`wrist_${s}`]])),
        ],
        keyGoals: {
          start: [within(({ frame }) => opening(body, frame), startAt[0], startAt[1], 150)],
          end: [within(({ frame }) => (o.adduction ? armMean(frame) : opening(body, frame)), endAt[0], endAt[1], 150)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: o.adduction ? ["Squeeze in", "Together", "Open", "Stretch"] : ["Spread", "Open", "Return", "Together"],
        progress: (frame) => (o.adduction ? -opening(body, frame) : opening(body, frame)),
        ground: "seat",
        grasps,
        ...(leaned ? { grips: { L: "open" as const, R: "open" as const } } : {}),
        ...(load.plates ? { props: load.plates.props, propState: load.plates.states } : {}),
        loads: load.loads,
        support: { kind: "seated", passive: ["knee", "ankle"], contacts, ...(leaned ? { braces: hands.map((h) => h.brace) } : {}) },
        required,
        checks,
        cameraHint: { view: "Front", azimuthDeg: 20, elevationDeg: 30 },
      };
    },
  });
}

export const ABDUCTOR_CUES = {
  lower: CUES.lowerOut,
  lowerIn: "While you do not have to perform this phase of the movement with an extremely slow tempo, using a slow and controlled tempo as you approach your end range is recommended.",
  upright: "Sit down on the machine's seat with your torso upright against the backrest.",
  reclined: "Throughout your set, keep your back snugly in contact with the back rest if you are using a reclined back rest, or keep your hips bridged up if you are not.",
  leaned: "Maintain your leaned forward torso position throughout your set.",
};
