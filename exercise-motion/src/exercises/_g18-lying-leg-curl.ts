import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, LoadAttachment, RequiredContact } from "../exercise";
import { holdGrasp } from "../grasp";
import { padOnLimb, restOnPad, type SkinPoint } from "../machine-contacts";
import { deg, rad, type Vec3 } from "../math";
import { hornPlates, lyingLegCurlMachine, lyingLegCurlPlateMachine, machineSpec, type LyingLegCurlState } from "../machines";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { camShare, checkKneesOnAxle, kneeOffAxle, padStop, sideName } from "./_g18-leg-lever";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** The back of the leg just above the heel, on the Achilles, where the roller sits. */
const achilles = (side: Side): SkinPoint => ({ joint: `knee_${side}`, local: [0, -0.385, -0.04] });
/** How far the shin's axis, where `ankleCuff` sits, lies below the roller's face. */
const LEG_DEPTH = 0.04;
const ANKLE_DORSI = 14;
const STRAIGHT_KNEE: [number, number] = [0, 4];
const CURLED_KNEE: [number, number] = [118, 128];

type Model = "pin" | "plate";
type CurlKey = "curlDeg" | "curlDegL" | "curlDegR";

export interface LyingLegCurlOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  model: Model;
  /** The legs that curl; a single-leg rep works the right leg and keeps the left straight on the pad. */
  working: Side[];
  cues: { pivot: string; straight: string; ankles: string; curl: string; hips: string; lower: string; free?: string };
}

export function lyingLegCurl(o: LyingLegCurlOptions) {
  const free = SIDES.filter((s) => !o.working.includes(s));
  const lead = o.working[0];
  const share = 1 / o.working.length;
  const factory = o.model === "pin" ? lyingLegCurlMachine : lyingLegCurlPlateMachine;
  const id = o.model === "pin" ? "lying-leg-curl" : "lying-leg-curl-plate";
  const roller = (side: Side) => (o.model === "pin" ? "roller" : `roller_${side}`);
  const key = (side: Side): CurlKey => (o.model === "pin" ? "curlDeg" : side === "L" ? "curlDegL" : "curlDegR");
  const still = factory();
  const pivot = still.pivots![o.model === "pin" ? "lever_arm" : "lever_L"];
  const levers: Partial<Record<Side, (frame: Frame) => number>> = {};
  const machine = factory({
    drive: (frame): Partial<LyingLegCurlState> =>
      o.model === "pin"
        ? { curlDeg: levers[lead]!(frame) }
        : { curlDeg: 0, curlDegL: levers.L ? levers.L(frame) : 0, curlDegR: levers.R ? levers.R(frame) : 0 },
  });
  const plates = o.model === "plate" ? hornPlates(machine, o.kg / o.working.length) : null;
  const curlOf = (frame: Frame) => levers[lead]!(frame);

  const loads = (): LoadAttachment[] =>
    o.working.map((side) => {
      const stop = padStop<LyingLegCurlState>((s) => still.at(s), roller(side), key(side), 0, 1, LEG_DEPTH);
      if (o.model === "pin") {
        // The stack resists with a constant moment; the lever falls back by turning negatively about its axle.
        const cam = camShare<LyingLegCurlState>((s) => still.at(s), "curlDeg", 0, 1, pivot, stop.origin, o.working.length);
        return { anchor: `ankleCuff_${side}`, share: cam, grip: "rest", stop, lever: { pivot: pivot.origin, axis: pivot.axis.map((v) => -v) as Vec3 } };
      }
      const horn = machineSpec(id).anchors.points![`horn_${side}`];
      return {
        anchor: `ankleCuff_${side}`,
        share,
        grip: "rest",
        stop,
        lever: { pivot: pivot.origin, axis: pivot.axis, horn: { at: still.pointAt(horn.pos as Vec3, horn.node), handle: still.surfaces![roller(side)].origin } },
      };
    });

  const checks = (): FormCheck[] => [
    checkKneesOnAxle([...SIDES], pivot, o.cues.pivot),
    ...o.working.flatMap((side): FormCheck[] => [
      {
        id: `straight-start-${side}`,
        label: `${sideName(side)} knee starts straight`,
        cue: o.cues.straight,
        evaluate: ({ angles, top }) => {
          const flex = deg(angles[top][`knee_${side}.flex`]);
          return { pass: flex <= 5, measured: `${flex.toFixed(0)}° of knee bend at the start` };
        },
      },
      {
        id: `full-curl-${side}`,
        label: `${sideName(side)} heel curls toward the buttock`,
        cue: o.cues.curl,
        evaluate: ({ angles, bottom }) => {
          const flex = deg(angles[bottom][`knee_${side}.flex`]);
          return { pass: flex >= 110, measured: `${flex.toFixed(0)}° of knee bend at the end of the curl` };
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
      id: "hips-down",
      label: "Hips stay on the pad",
      cue: o.cues.hips,
      evaluate: ({ angles }) => {
        const flex = angles.flatMap((a) => SIDES.map((s) => deg(a[`hip_${s}.flex`])));
        const spread = Math.max(...flex) - Math.min(...flex);
        return { pass: spread <= 6, measured: `hip bend spans ${spread.toFixed(1)}° through the rep` };
      },
    },
    {
      id: "no-arch",
      label: "Lower back doesn't arch",
      cue: o.cues.hips,
      evaluate: (context) => everyFrame(context, (_, a) => -deg(a["lumbar.flex"]), 5, "° of lower-back extension"),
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
      for (const side of o.model === "pin" ? [lead] : o.working) levers[side] = padOnLimb(body, still, roller(side), key(side) as "curlDeg", achilles(side));
      return machine;
    },
    setup(body, ctx) {
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const crest = machine.surfaces!.hip_crest;
      const freeRoller = machine.surfaces![roller(free[0] ?? "L")];
      const prone = {
        "root.y": 0.79,
        "root.z": 0.05,
        "root.pitch": 114,
        "hip.flex": 32,
        "hip.abd": 2,
        "hip.rot": 0,
        "knee.flex": 2,
        "ankle.dorsi": ANKLE_DORSI,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": -6,
        "shoulder.elev": 70,
        "shoulder.plane": 85,
        "shoulder.twist": 0,
        "elbow.flex": 25,
        "forearm.pron": 0,
      };
      return {
        hints: { start: prone, end: { ...prone, ...Object.fromEntries(o.working.map((s) => [`knee_${s}.flex`, 122])) } },
        goals: [
          ...restOnPad(body, machine, "chest_pad", ctx.live, "chest", { lateral: [-0.01, 0.01], weight: 150 }),
          ...SIDES.flatMap((side) => [
            ...restOnPad(body, machine, "thigh_pad", ctx.live, `thighFrontMid_${side}`, { weight: 150 }),
            within(({ frame }) => kneeOffAxle(body, frame, side, pivot), 0, 0.015, 400),
            within(({ frame }) => sideSign(side) * frame.pos[body.index[`knee_${side}`]].x, 0.09, 0.12, 150),
            within(({ frame }) => sideSign(side) * frame.pos[body.index[`ankle_${side}`]].x, 0.09, 0.13, 150),
            angleWithin(body, `hip_${side}.abd`, 1, 6, 60),
            angleWithin(body, `hip_${side}.rot`, -8, 8, 60),
          ]),
          ...o.working.flatMap((side) => [
            ...restOnPad(body, machine, roller(side), ctx.live, achilles(side), { lateral: side === "L" ? [0.05, 0.15] : [-0.15, -0.05], weight: 300 }),
            lockAngle(body, `ankle_${side}.dorsi`, ANKLE_DORSI, 40),
          ]),
          ...free.flatMap((side) => [
            angleWithin(body, `knee_${side}.flex`, 0, 3, 120),
            angleWithin(body, `ankle_${side}.dorsi`, -5, 10, 40),
            angleWithin(body, `ankle_${side}.inv`, -5, 5, 40),
            // Lies just under its roller's straight-leg place, never lifted by it.
            within(
              ({ frame }) => anchorPoint(body, frame, `ankleCuff_${side}`).sub(new Vector3(...freeRoller.origin)).dot(new Vector3(...freeRoller.normal)),
              LEG_DEPTH + 0.01,
              LEG_DEPTH + 0.03,
              200,
            ),
          ]),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
          mirrored(body, 40, { legs: free.length === 0 }),
          within(({ frame }) => anchorPoint(body, frame, "beltFront").sub(new Vector3(...crest.origin)).dot(new Vector3(...crest.normal)), -0.01, 0.03, 100),
          angleWithin(body, "lumbar.flex", -3, 8, 80),
          angleWithin(body, "thoracic.flex", -5, 10, 80),
          angleWithin(body, "neck.flex", -10, 10, 60),
        ],
        effort: true,
        steady: [
          (frame) => frame.pos[body.index.thoracic].z,
          (frame) => frame.pos[body.index.thoracic].y,
          ...SIDES.flatMap((s) => [(frame: Frame) => frame.pos[body.index[`elbow_${s}`]].y, (frame: Frame) => frame.pos[body.index[`elbow_${s}`]].z]),
        ],
        keyGoals: {
          start: o.working.map((side) => angleWithin(body, `knee_${side}.flex`, STRAIGHT_KNEE[0], STRAIGHT_KNEE[1], 80)),
          end: o.working.map((side) => angleWithin(body, `knee_${side}.flex`, CURLED_KNEE[0], CURLED_KNEE[1], 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        // The rollers' height and reach both turn back as the shins pass level; the lever's angle doesn't.
        progress: (frame) => rad(curlOf(frame)),
        ground: "chest",
        grasps,
        loads: loads(),
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        support: {
          kind: "lying",
          passive: ["lumbar", "thoracic"],
          contacts: [
            { kind: "rest", anchors: ["chest", "sternum", "belly"], normal: machine.surfaces!.chest_pad.normal },
            { kind: "rest", anchors: ["thighFrontMid_L", "thighFrontMid_R", "beltFront"], normal: machine.surfaces!.thigh_pad.normal },
          ],
        },
        required: [
          { label: "Chest", anchor: "chest", part: `${id}.chest_pad` },
          ...SIDES.map((side): RequiredContact => ({ label: `${sideName(side)} thigh`, anchor: `thighFrontMid_${side}`, part: `${id}.thigh_pad` })),
        ],
        checks: checks(),
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Curl", "Squeeze", "Lower", "Stretch"],
        cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 15 },
      };
    },
  });
}
