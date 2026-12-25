import { Vector3 } from "three";
import { anchorPoint, otherSide, sideSign, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, LoadAttachment, RequiredContact, Touch, WaypointSpec } from "../exercise";
import { holdGrasp } from "../grasp";
import { livePad, padLoad, padOnLimb, restOnPad, restStop, type SkinPoint } from "../machine-contacts";
import { deg } from "../math";
import { legExtensionMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, within } from "../solver";
import { camShare, checkKneesOnAxle, kneeOffAxle, padHornLoad, sideName, stopAtAnchor } from "./_g18-leg-lever";
import { RISE } from "../timeline";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const still = legExtensionMachine();
const pivot = still.pivots!.lever_arm;
const pad = still.surfaces!.ankle_pad;
const PART = "leg-extension";

/** The front of the lower shin, just above the ankle, where the shin pad sits (the catalog's "slightly above the front of your ankles"). */
const shinUnderPad = (side: Side): SkinPoint => ({ joint: `knee_${side}`, local: [0, -0.35, 0.04] });
/** How far the shin's axis, where `ankleCuff` sits, lies behind the pad's face. */
const SHIN_DEPTH = 0.04;
/** The knee's bend with the lever on its stop and the shin on the pad: the machine's furthest-back setting. */
const START_KNEE: [number, number] = [86, 94];
const TOP_KNEE: [number, number] = [0, 4];
/** The resting leg tucks this far behind the pad's face so it never touches it. */
const REST_CLEAR = 0.06;
/** The front of the thigh where the hold-down roller bears, 27 cm down from the hip, under the roller. */
const underThighPad = (side: Side): SkinPoint => ({ joint: `hip_${side}`, local: [0, -0.27, 0.1] });
const cuffAtBind = new Vector3(...pad.origin).addScaledVector(new Vector3(...pad.normal), SHIN_DEPTH);

export interface LegExtensionOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  loading: "stack" | "plates";
  /** The legs that push the pad; a single-leg rep works the right leg and keeps the left bent behind the pad. */
  working: Side[];
  /**
   * An accentuated-eccentric rep: both legs kick the pad up, the other leg bends fully away from it at the top, and
   * this one lowers it alone. Each shin carries its share of the stack while it is on the pad (`LoadAttachment.touch`).
   */
  eccentric?: Side;
  cues: { pivot: string; seat: string; kick: string; lower: string; handles: string; rest?: string; free?: string };
}

/** Labels of the accentuated-eccentric rep's parts, which its checks find them by. */
const PART_LABEL = { stretch: "Free leg back", kick: "Kick", off: "Free leg off", lower: "Lower on one leg" } as const;

/** How long the part labelled `label` plays, in seconds. */
export function partSeconds(sequence: { phases: { label?: string; from: number; to: number }[]; fps: number }, label: string) {
  const phase = sequence.phases.find((p) => p.label === label);
  if (!phase) throw new Error(`no part labelled "${label}"`);
  return (phase.to - phase.from + 1) / sequence.fps;
}

export function legExtension(o: LegExtensionOptions) {
  if (o.eccentric && o.working.length !== 2) throw new Error(`${o.id}: an accentuated-eccentric rep kicks with both legs`);
  const resting = SIDES.filter((s) => !o.working.includes(s));
  const free = o.eccentric ? otherSide(o.eccentric) : null;
  // The pad follows the shin that stays on it.
  const lead = o.eccentric ?? o.working[0];
  const onPad = o.working.filter((side) => side !== free);
  const ext = (body: Body, frame: Frame) => anchorPoint(body, frame, `ankleCuff_${lead}`);
  const share = 1 / o.working.length;
  const stackShare = camShare((s) => still.at(s), "extensionDeg", 0, 1, pivot, [cuffAtBind.x, cuffAtBind.y, cuffAtBind.z], o.working.length);
  const stop = stopAtAnchor(restStop(still, "ankle_pad", "extensionDeg"), pad.normal, SHIN_DEPTH);

  let lever: (frame: Frame) => number = () => 0;
  const machine = legExtensionMachine({ drive: (frame) => ({ extensionDeg: lever(frame) }) });

  const checks = (body: Body, padFace: (frame: Frame) => { o: Vector3; n: Vector3 }): FormCheck[] => [
    checkKneesOnAxle([...SIDES], pivot, o.cues.pivot),
    ...o.working.flatMap((side): FormCheck[] => [
      {
        id: `full-bend-${side}`,
        label: `${sideName(side)} knee starts fully bent`,
        cue: o.cues.lower,
        evaluate: ({ angles, top }) => {
          const flex = deg(angles[top][`knee_${side}.flex`]);
          return { pass: flex >= 85, measured: `${flex.toFixed(0)}° of knee bend at the start` };
        },
      },
      {
        id: `full-extension-${side}`,
        label: `${sideName(side)} knee fully straightens`,
        cue: o.cues.kick,
        evaluate: ({ angles, bottom }) => {
          const flex = deg(angles[bottom][`knee_${side}.flex`]);
          return { pass: flex <= 5, measured: `${flex.toFixed(0)}° of knee bend at the top` };
        },
      },
    ]),
    {
      id: "thighs-still",
      label: "Thighs stay on the seat",
      cue: o.cues.seat,
      evaluate: ({ angles }) => {
        const flex = angles.flatMap((a) => SIDES.map((s) => deg(a[`hip_${s}.flex`])));
        const spread = Math.max(...flex) - Math.min(...flex);
        return { pass: spread <= 6, measured: `hip bend spans ${spread.toFixed(1)}° through the rep` };
      },
    },
    {
      id: "body-still",
      label: "Trunk stays still",
      cue: o.cues.seat,
      evaluate: ({ frames }) => {
        const neck = frames.map((frame) => anchorPoint(body, frame, "traps"));
        const worst = Math.max(...neck.map((p) => p.distanceTo(neck[0]))) * 100;
        return { pass: worst <= 2, measured: `top of the trunk moves ${worst.toFixed(1)} cm through the rep` };
      },
    },
    ...resting.map(
      (side): FormCheck => ({
        id: `rest-off-pad-${side}`,
        label: `${sideName(side)} leg stays off the pad`,
        cue: o.cues.rest!,
        evaluate: (context) =>
          everyFrame(
            context,
            (frame) => {
              const { o: at, n } = padFace(frame);
              const gap = anchorPoint(body, frame, `shin_${side}`).sub(at).dot(n);
              return -gap * 100;
            },
            -5,
            " cm (negative: behind the pad's face)",
          ),
      }),
    ),
    ...(free ? eccentricChecks(body, padFace, free) : [checkControlledLowering(o.cues.lower, "toEnd")]),
  ];

  /** The free leg stays off the pad from just after it leaves to the end of the lowering, and the parts' timing. */
  const eccentricChecks = (body: Body, padFace: (frame: Frame) => { o: Vector3; n: Vector3 }, side: Side): FormCheck[] => [
    {
      id: "free-leg-off",
      label: `${sideName(side)} leg stays off the pad while the other lowers it`,
      cue: o.cues.free!,
      evaluate: ({ frames, sequence }) => {
        const off = sequence.phases.find((p) => p.label === PART_LABEL.off)!;
        const lower = sequence.phases.find((p) => p.label === PART_LABEL.lower)!;
        const gaps = frames.slice(off.from + Math.round(RISE * sequence.fps), lower.to + 1).map((frame) => {
          const { o: at, n } = padFace(frame);
          return anchorPoint(body, frame, `shinFront_${side}`).sub(at).dot(n) * 100;
        });
        const least = Math.min(...gaps);
        return { pass: least >= 2, measured: `the shin ${least.toFixed(1)} cm behind the pad's face or more` };
      },
    },
    {
      id: "controlled-lowering",
      label: "Kicked up on two legs, lowered on one under control",
      cue: o.cues.lower,
      evaluate: ({ sequence }) => {
        const up = partSeconds(sequence, PART_LABEL.kick);
        const down = partSeconds(sequence, PART_LABEL.lower);
        return { pass: up >= 0.8 && up <= 2 && down >= 1.5 * up, measured: `kicks up in ${up.toFixed(1)} s, lowers in ${down.toFixed(1)} s` };
      },
    },
  ];

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    ...(resting.length || free ? { laterality: "unilateral" as const } : {}),
    machines: (body) => {
      lever = padOnLimb(body, still, "ankle_pad", "extensionDeg", shinUnderPad(lead));
      return machine;
    },
    setup(body, ctx) {
      const seat = machine.surfaces!.seat;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const live = (frame: Frame) => {
        const at = machine.atFrame(frame, [], []).surfaces!.ankle_pad;
        return { o: new Vector3(...at.origin), n: new Vector3(...at.normal) };
      };
      const freeTouch: Touch | null = free
        ? {
            name: `${sideName(free).toLowerCase()} shin on the pad`,
            goals: restOnPad(body, machine, "ankle_pad", ctx.live, shinUnderPad(free), { lateral: free === "L" ? [0.05, 0.15] : [-0.15, -0.05], weight: 300 }),
            contacts: [],
            required: [{ label: `${sideName(free)} shin on the pad`, anchor: `shinFront_${free}`, part: `${PART}.ankle_pad` }],
            riding: true,
          }
        : null;
      // Both shins share the stack while both are on the pad; the one left on it takes it all.
      const loads: LoadAttachment[] = o.working.map((side) => ({
        ...(o.loading === "stack"
          ? { ...padLoad(still, "ankle_pad", "extensionDeg", `ankleCuff_${side}`, stackShare), stop }
          : padHornLoad(pivot, pad.origin, `ankleCuff_${side}`, share, { reach: 0.4, levelAt: 70, lifts: -1, stop })),
        ...(free ? { pool: "pad" } : {}),
        ...(side === free ? { touch: freeTouch!.name } : {}),
      }));
      const sitting = {
        ...POSTURE_HINTS.seated,
        "root.y": seat.origin[1] + 0.09,
        "root.z": seat.origin[2] + 0.15,
        "root.pitch": -10,
        "hip.flex": 80,
        "hip.abd": 4,
        "hip.rot": 0,
        "ankle.dorsi": 0,
        "shoulder.elev": 20,
        "shoulder.plane": 20,
        "elbow.flex": 15,
        "forearm.pron": 0,
      };
      const padAt = livePad(machine, "ankle_pad", ctx.live);
      const restingKnee = { [`knee_${resting[0] ?? "L"}.flex`]: 100 };
      const knees = (sides: Side[], [lo, hi]: [number, number]) => sides.map((side) => angleWithin(body, `knee_${side}.flex`, lo, hi, 80));
      /** The free leg bent fully back, its shin clear behind the pad: "Fully bend one knee to pull that side's leg away". */
      const tucked = (side: Side) => [
        within(
          ({ frame, q }) => {
            const at = padAt(frame, q);
            return anchorPoint(body, frame, `shin_${side}`).sub(new Vector3(...at.origin)).dot(new Vector3(...at.normal));
          },
          REST_CLEAR,
          Infinity,
          300,
        ),
        angleWithin(body, `knee_${side}.flex`, 105, 115, 80),
      ];
      const waypoints: WaypointSpec[] | null =
        free && freeTouch
          ? [
              { hints: { ...sitting, "knee.flex": 90 }, touching: [freeTouch.name], goals: knees(SIDES, START_KNEE), duration: 0.8, hold: 0.3, label: PART_LABEL.stretch },
              {
                hints: { ...sitting, "knee.flex": 2 },
                touching: [freeTouch.name],
                goals: knees(SIDES, TOP_KNEE),
                along: [mirrored(body, 40, { legs: true })],
                duration: 1.2,
                hold: 0.2,
                label: PART_LABEL.kick,
              },
              {
                hints: { ...sitting, "knee.flex": 2, [`knee_${free}.flex`]: 110 },
                touching: [],
                goals: [...knees([lead], TOP_KNEE), ...tucked(free)],
                duration: 1,
                hold: 0.1,
                side: lead,
                label: PART_LABEL.off,
              },
              {
                hints: { ...sitting, "knee.flex": 90, [`knee_${free}.flex`]: 110 },
                touching: [],
                goals: [...knees([lead], START_KNEE), ...tucked(free)],
                duration: 3,
                hold: 0.2,
                side: lead,
                label: PART_LABEL.lower,
              },
            ]
          : null;
      return {
        hints: {
          start: { ...sitting, "knee.flex": 90, ...(resting.length ? restingKnee : {}) },
          end: { ...sitting, "knee.flex": 2, ...(resting.length ? restingKnee : {}) },
        },
        goals: [
          ...restOnPad(body, machine, "seat", ctx.live, "seat", { along: [0.02, 0.14], lateral: [-0.01, 0.01], weight: 200 }),
          ...SIDES.flatMap((side) => restOnPad(body, machine, "back", ctx.live, `blade_${side}`, { weight: 80 })),
          ...onPad.flatMap((side) =>
            restOnPad(body, machine, "ankle_pad", ctx.live, shinUnderPad(side), { lateral: side === "L" ? [0.05, 0.15] : [-0.15, -0.05], weight: 300 }),
          ),
          ...SIDES.flatMap((side) => [
            within(({ frame }) => kneeOffAxle(body, frame, side, pivot), 0, 0.015, 400),
            ...restOnPad(body, machine, "thigh_pad", ctx.live, underThighPad(side), { sink: 0.005, weight: 60 }),
            // The pelvis reclines with the back pad: the dossier's ~80° hip, which leaves the straight-kneed hamstrings in range.
            angleWithin(body, `hip_${side}.flex`, 76, 86, 80),
            angleWithin(body, `hip_${side}.abd`, 0, 8, 60),
            // The arms hold the handles still, so the elbows keep their bend.
            angleWithin(body, `elbow_${side}.flex`, 27, 33, 60),
            angleWithin(body, `hip_${side}.rot`, -10, 10, 60),
            within(({ frame }) => sideSign(side) * frame.pos[body.index[`knee_${side}`]].x, 0.08, 0.12, 150),
            within(({ frame }) => sideSign(side) * frame.pos[body.index[`ankle_${side}`]].x, 0.08, 0.13, 150),
            angleWithin(body, `ankle_${side}.dorsi`, -5, 10, 40),
          ]),
          ...resting.flatMap((side) => [
            // The resting shin stays behind the pad's face, bent about as far as it was at the start.
            within(
              ({ frame, q }) => {
                const at = padAt(frame, q);
                return anchorPoint(body, frame, `shin_${side}`).sub(new Vector3(...at.origin)).dot(new Vector3(...at.normal));
              },
              REST_CLEAR,
              Infinity,
              300,
            ),
            angleWithin(body, `knee_${side}.flex`, 95, 110, 60),
          ]),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
          mirrored(body, 40, { legs: resting.length === 0 && !free }),
          angleWithin(body, "lumbar.flex", -5, 8, 80),
          angleWithin(body, "thoracic.flex", -5, 8, 80),
        ],
        effort: true,
        ...(waypoints && freeTouch ? { waypoints, touches: [freeTouch] } : {}),
        // "Keep the rest of your body stationary": the trunk and the arms that hold the handles stay put.
        steady: [
          (frame) => frame.pos[body.index.thoracic].z,
          (frame) => frame.pos[body.index.thoracic].y,
          ...SIDES.flatMap((s) => (["x", "y", "z"] as const).map((axis) => (frame: Frame) => frame.pos[body.index[`elbow_${s}`]][axis])),
        ],
        keyGoals: {
          start: o.working.map((side) => angleWithin(body, `knee_${side}.flex`, START_KNEE[0], START_KNEE[1], 80)),
          end: o.working.map((side) => angleWithin(body, `knee_${side}.flex`, TOP_KNEE[0], TOP_KNEE[1], 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => ext(body, frame).y,
        ground: "seat",
        grasps,
        loads,
        support: {
          kind: "seated",
          contacts: [
            { kind: "rest", anchors: ["blade_L", "blade_R"], normal: machine.surfaces!.back.normal },
            { kind: "rest", anchors: ["thighBackMid_L", "thighBackMid_R"], normal: seat.normal },
            { kind: "rest", anchors: ["thighFrontMid_L", "thighFrontMid_R"], normal: machine.surfaces!.thigh_pad.normal },
          ],
        },
        required: [
          { label: "Seat", anchor: "seat", part: `${PART}.seat_pad` },
          { label: "Back pad", anchor: "blade_L", part: `${PART}.back_pad` },
          ...onPad.map((side): RequiredContact => ({ label: `${sideName(side)} shin on the pad`, anchor: `shinFront_${side}`, part: `${PART}.ankle_pad` })),
        ],
        checks: checks(body, live),
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Kick", "Squeeze", "Lower", "Stretch"],
        cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 12 },
      };
    },
  });
}
