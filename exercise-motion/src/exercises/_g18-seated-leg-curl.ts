import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, LoadAttachment, RequiredContact } from "../exercise";
import { holdGrasp } from "../grasp";
import { padLoad, padOnLimb, restOnPad, type SkinPoint } from "../machine-contacts";
import { deg } from "../math";
import { seatedLegCurlMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { camShare, checkKneesOnAxle, kneeOffAxle, padHornLoad, shankTurn, sideName } from "./_g18-leg-lever";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const still = seatedLegCurlMachine();
const pivot = still.pivots!.lever_arm;
const pad = still.surfaces!.calf_pad;
const PART = "seated-leg-curl";

/** The back of the leg just above the heel, on the Achilles, where the lower leg pad sits. */
const achilles = (side: Side): SkinPoint => ({ joint: `knee_${side}`, local: [0, -0.36, -0.042] });
const ANKLE_DORSI = 15;
const STRAIGHT_KNEE: [number, number] = [3, 5];
const CURLED_KNEE: [number, number] = [105, 115];
/** How far the shin's axis, where `ankleCuff` sits, lies above the pad's face. */
const LEG_DEPTH = 0.04;
const REST_DEG = -30;
/** The front of the thigh where the thigh pad bears down, 29 cm down from the hip, over the pad. */
const underThighPad = (side: Side): SkinPoint => ({ joint: `hip_${side}`, local: [0, -0.29, 0.1] });
const cuffAtBind = new Vector3(...pad.origin).addScaledVector(new Vector3(...pad.normal), LEG_DEPTH);

export interface SeatedLegCurlOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  loading: "stack" | "plates";
  /** The legs that pull the pad; a single-leg rep works the right leg and holds the left out straight above the pad. */
  working: Side[];
  cues: { pivot: string; ankles: string; curl: string; still: string; lower: string; free?: string };
}

export function seatedLegCurl(o: SeatedLegCurlOptions) {
  const free = SIDES.filter((s) => !o.working.includes(s));
  const lead = o.working[0];
  const share = 1 / o.working.length;
  const stackShare = camShare((s) => still.at(s), "curlDeg", REST_DEG, 1, pivot, [cuffAtBind.x, cuffAtBind.y, cuffAtBind.z], o.working.length);
  let lever: (frame: Frame) => number = () => 0;
  const machine = seatedLegCurlMachine({ drive: (frame) => ({ curlDeg: lever(frame) }) });
  const startPad = machine.at({ curlDeg: -12 }).surfaces!.calf_pad;

  const checks = (body: Body): FormCheck[] => [
    checkKneesOnAxle([...SIDES], pivot, o.cues.pivot),
    ...o.working.flatMap((side): FormCheck[] => [
      {
        id: `straight-start-${side}`,
        label: `${sideName(side)} knee starts straight`,
        cue: o.cues.lower,
        evaluate: ({ angles, top }) => {
          const flex = deg(angles[top][`knee_${side}.flex`]);
          return { pass: flex <= 5, measured: `${flex.toFixed(0)}° of knee bend at the start` };
        },
      },
      {
        id: `full-curl-${side}`,
        label: `${sideName(side)} knee bends at least 90°`,
        cue: o.cues.curl,
        evaluate: ({ angles, bottom }) => {
          const flex = deg(angles[bottom][`knee_${side}.flex`]);
          return { pass: flex >= 90, measured: `${flex.toFixed(0)}° of knee bend at the end of the curl` };
        },
      },
      {
        id: `ankle-held-${side}`,
        label: `${sideName(side)} ankle pulled up and held`,
        cue: o.cues.ankles,
        evaluate: (context) => {
          const dorsi = context.angles.map((a) => deg(a[`ankle_${side}.dorsi`]));
          const lo = Math.min(...dorsi);
          const hi = Math.max(...dorsi);
          return { pass: lo >= 8 && hi <= 22 && hi - lo <= 6, measured: `ankle dorsiflexed ${lo.toFixed(0)}° to ${hi.toFixed(0)}°` };
        },
      },
    ]),
    ...free.map(
      (side): FormCheck => ({
        id: `free-straight-${side}`,
        label: `${sideName(side)} knee stays straight`,
        cue: o.cues.free!,
        evaluate: (context) => everyFrame(context, (_, a) => deg(a[`knee_${side}.flex`]), 5, "° of knee bend"),
      }),
    ),
    {
      id: "thighs-still",
      label: "Thighs stay pinned under the pad",
      cue: o.cues.still,
      evaluate: ({ angles }) => {
        const flex = angles.flatMap((a) => SIDES.map((s) => deg(a[`hip_${s}.flex`])));
        const spread = Math.max(...flex) - Math.min(...flex);
        return { pass: spread <= 6, measured: `hip bend spans ${spread.toFixed(1)}° through the rep` };
      },
    },
    {
      id: "body-still",
      label: "Trunk stays still",
      cue: o.cues.still,
      evaluate: ({ frames }) => {
        const neck = frames.map((frame) => anchorPoint(body, frame, "traps"));
        const worst = Math.max(...neck.map((p) => p.distanceTo(neck[0]))) * 100;
        return { pass: worst <= 2, measured: `top of the trunk moves ${worst.toFixed(1)} cm through the rep` };
      },
    },
    checkControlledLowering(o.cues.lower, "toEnd"),
  ];

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    ...(free.length ? { laterality: "unilateral" as const } : {}),
    machines: (body) => {
      lever = padOnLimb(body, still, "calf_pad", "curlDeg", achilles(lead));
      return machine;
    },
    setup(body, ctx) {
      const seat = machine.surfaces!.seat;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const loads: LoadAttachment[] = o.working.map((side) =>
        o.loading === "stack"
          ? padLoad(still, "calf_pad", "curlDeg", `ankleCuff_${side}`, stackShare)
          : padHornLoad(pivot, pad.origin, `ankleCuff_${side}`, share, { reach: 0.4, levelAt: 35, lifts: 1, stop: undefined }),
      );
      const sitting = {
        ...POSTURE_HINTS.seated,
        "root.y": seat.origin[1] + 0.09,
        "root.z": seat.origin[2] + 0.15,
        "root.pitch": -10,
        "hip.flex": 80,
        "hip.abd": 4,
        "hip.rot": 0,
        "ankle.dorsi": ANKLE_DORSI,
        "shoulder.elev": 20,
        "shoulder.plane": 20,
        "elbow.flex": 15,
        "forearm.pron": 0,
      };
      const freeKnee = free.length ? { [`knee_${free[0]}.flex`]: 2 } : {};
      const startPadO = new Vector3(...startPad.origin);
      const startPadN = new Vector3(...startPad.normal);
      return {
        hints: {
          start: { ...sitting, "knee.flex": 3 },
          end: { ...sitting, "knee.flex": 110, ...freeKnee },
        },
        goals: [
          ...restOnPad(body, machine, "seat", ctx.live, "seat", { along: [0.02, 0.14], lateral: [-0.01, 0.01], weight: 200 }),
          ...SIDES.flatMap((side) => restOnPad(body, machine, "back", ctx.live, `blade_${side}`, { weight: 80 })),
          ...o.working.flatMap((side) =>
            restOnPad(body, machine, "calf_pad", ctx.live, achilles(side), { lateral: side === "L" ? [0.05, 0.15] : [-0.15, -0.05], weight: 300 }),
          ),
          ...SIDES.flatMap((side) => [
            within(({ frame }) => kneeOffAxle(body, frame, side, pivot), 0, 0.015, 400),
            ...restOnPad(body, machine, "thigh_pad", ctx.live, underThighPad(side), { sink: 0.005, weight: 60 }),
            // The pelvis reclines with the back pad: the dossier's ~80° hip, which leaves the straight-kneed hamstrings in range.
            angleWithin(body, `hip_${side}.flex`, 76, 86, 80),
            angleWithin(body, `hip_${side}.abd`, 0, 8, 60),
            // The arms hold the handles still, so the elbows keep their bend.
            angleWithin(body, `elbow_${side}.flex`, 35, 41, 60),
            angleWithin(body, `hip_${side}.rot`, -10, 10, 60),
            within(({ frame }) => sideSign(side) * frame.pos[body.index[`knee_${side}`]].x, 0.08, 0.12, 150),
            within(({ frame }) => sideSign(side) * frame.pos[body.index[`ankle_${side}`]].x, 0.08, 0.13, 150),
            lockAngle(body, `ankle_${side}.dorsi`, ANKLE_DORSI, 40),
          ]),
          ...free.flatMap((side) => [
            angleWithin(body, `knee_${side}.flex`, 0, 3, 120),
            // Held just above where the pad starts, so the pad never carries it.
            within(({ frame }) => anchorPoint(body, frame, `ankleCuff_${side}`).sub(startPadO).dot(startPadN), 0.055, 0.075, 200),
          ]),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
          mirrored(body, 40, { legs: free.length === 0 }),
          angleWithin(body, "lumbar.flex", -5, 8, 80),
          angleWithin(body, "thoracic.flex", -5, 8, 80),
        ],
        effort: true,
        // "Keep the rest of your body stationary": the trunk and the arms that hold the handles stay put.
        steady: [
          (frame) => frame.pos[body.index.thoracic].z,
          (frame) => frame.pos[body.index.thoracic].y,
          ...SIDES.flatMap((s) => (["x", "y", "z"] as const).map((axis) => (frame: Frame) => frame.pos[body.index[`elbow_${s}`]][axis])),
        ],
        keyGoals: {
          start: o.working.map((side) => angleWithin(body, `knee_${side}.flex`, STRAIGHT_KNEE[0], STRAIGHT_KNEE[1], 80)),
          end: o.working.map((side) => angleWithin(body, `knee_${side}.flex`, CURLED_KNEE[0], CURLED_KNEE[1], 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => shankTurn(body, frame, lead, [-0.05, 1]),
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
          ...o.working.map((side): RequiredContact => ({ label: `${sideName(side)} calf on the pad`, anchor: `shinBack_${side}`, part: `${PART}.calf_pad` })),
        ],
        checks: checks(body),
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Curl", "Squeeze", "Return", "Stretch"],
        cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 12 },
      };
    },
  });
}
