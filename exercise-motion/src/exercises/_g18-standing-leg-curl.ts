import { Vector3 } from "three";
import { anchorPoint, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type Contact, type FormCheck, type LoadAttachment, type RequiredContact } from "../exercise";
import { holdGrasp } from "../grasp";
import { padOnLimb, restOnPad, type SkinPoint } from "../machine-contacts";
import { deg, rad, type Vec3 } from "../math";
import {
  hornPlates,
  kneelingLegCurlMachine,
  kneelingLegCurlPlateMachine,
  machineSpec,
  standingLegCurlMachine,
  standingLegCurlPlateMachine,
} from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, plantFootFlat, within, type Goal } from "../solver";
import { camShare, checkKneesOnAxle, kneeOffAxle, padStop } from "./_g18-leg-lever";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** The back of the right leg just above the heel, on the Achilles, where the roller sits. */
const ACHILLES: SkinPoint = { joint: "knee_R", local: [0, -0.385, -0.04] };
/** How far the shin's axis, where `ankleCuff` sits, lies in front of the roller's face. */
const LEG_DEPTH = 0.04;
const ANKLE_DORSI = 14;
const STRAIGHT_KNEE: [number, number] = [0, 4];
/** The front of the working thigh where its pad bears, a hand's width above the knee (stance by stance). */
const UNDER_THIGH_PAD: Record<Stance, SkinPoint> = {
  standing: { joint: "hip_R", local: [0, -0.3, 0.097] },
  kneeling: { joint: "hip_R", local: [0, -0.28, 0.1] },
};

type Stance = "standing" | "kneeling";

/**
 * The elbows' bend on the handles. Standing, the lifter is centred over the pelvis, off the machine's midline, so the
 * near (left) handle sits close and that elbow bends more.
 */
const ELBOWS: Record<Stance, Record<"L" | "R", [number, number]>> = {
  standing: { L: [113, 121], R: [78, 86] },
  kneeling: { L: [103, 111], R: [97, 105] },
};

export interface LegCurlOneLegOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  stance: Stance;
  model: "pin" | "plate";
  /** The knee's bend at the end of the curl, where the machine stops it. */
  curled: [number, number];
  cues: { pivot: string; straight: string; ankle: string; curl: string; thigh: string; still: string; lower: string; back: string; other: string };
}

/**
 * The single-leg leg curls whose machines stand the lifter up (a thigh pad in front of the working thigh, a chest pad,
 * the other foot on the deck) or kneel the lifter (the other knee on a knee pad, forearms on pads). The models are built for
 * the right leg; the roller on its Achilles drives the lever.
 */
export function legCurlOneLeg(o: LegCurlOneLegOptions) {
  const standing = o.stance === "standing";
  const factory = standing ? (o.model === "pin" ? standingLegCurlMachine : standingLegCurlPlateMachine) : o.model === "pin" ? kneelingLegCurlMachine : kneelingLegCurlPlateMachine;
  const id = `${o.stance}-leg-curl${o.model === "plate" ? "-plate" : ""}`;
  const still = factory();
  const pivot = still.pivots!.lever_arm;
  let lever: (frame: Frame) => number = () => 0;
  const machine = factory({ drive: (frame) => ({ curlDeg: lever(frame) }) });
  const plates = o.model === "plate" ? hornPlates(machine, o.kg) : null;
  const stop = padStop((s: { curlDeg?: number }) => still.at(s), "roller", "curlDeg", 0, 1, LEG_DEPTH);
  const load: LoadAttachment =
    o.model === "pin"
      ? // The stack resists with a constant moment; the lever falls back by turning negatively about its axle.
        {
          anchor: "ankleCuff_R",
          share: camShare((s: { curlDeg?: number }) => still.at(s), "curlDeg", 0, 1, pivot, stop.origin, 1),
          grip: "rest",
          stop,
          lever: { pivot: pivot.origin, axis: pivot.axis.map((v) => -v) as Vec3 },
        }
      : (() => {
          const horn = machineSpec(id).anchors.points!.horn_R;
          return {
            anchor: "ankleCuff_R",
            share: 1,
            grip: "rest" as const,
            stop,
            lever: { pivot: pivot.origin, axis: pivot.axis, horn: { at: still.pointAt(horn.pos as Vec3, horn.node), handle: still.surfaces!.roller.origin } },
          };
        })();

  const checks = (body: Body): FormCheck[] => [
    checkKneesOnAxle(["R"], pivot, o.cues.pivot),
    {
      id: "straight-start",
      label: "Knee starts straight",
      cue: o.cues.straight,
      evaluate: ({ angles, top }) => {
        const flex = deg(angles[top]["knee_R.flex"]);
        return { pass: flex <= 5, measured: `${flex.toFixed(0)}° of knee bend at the start` };
      },
    },
    {
      id: "full-curl",
      label: "Heel curls toward the buttock",
      cue: o.cues.curl,
      evaluate: ({ angles, bottom }) => {
        const flex = deg(angles[bottom]["knee_R.flex"]);
        return { pass: flex >= 100, measured: `${flex.toFixed(0)}° of knee bend at the end of the curl` };
      },
    },
    {
      id: "ankle-held",
      label: "Ankle pulled up and held",
      cue: o.cues.ankle,
      evaluate: (context) => {
        const dorsi = context.angles.map((a) => deg(a["ankle_R.dorsi"]));
        const lo = Math.min(...dorsi);
        const hi = Math.max(...dorsi);
        return { pass: lo >= 8 && hi <= 22 && hi - lo <= 6, measured: `ankle dorsiflexed ${lo.toFixed(0)}° to ${hi.toFixed(0)}°` };
      },
    },
    {
      id: "thigh-still",
      label: "Working thigh stays against its pad",
      cue: o.cues.thigh,
      evaluate: ({ angles }) => {
        const flex = angles.map((a) => deg(a["hip_R.flex"]));
        const spread = Math.max(...flex) - Math.min(...flex);
        return { pass: spread <= 6, measured: `hip bend spans ${spread.toFixed(1)}° through the rep` };
      },
    },
    {
      id: "other-leg-still",
      label: standing ? "Standing leg straight and still" : "Kneeling leg stays put",
      cue: o.cues.other,
      evaluate: (context) => {
        const knee = context.angles.map((a) => deg(a["knee_L.flex"]));
        const spread = Math.max(...knee) - Math.min(...knee);
        const bent = Math.max(...knee);
        return standing
          ? { pass: bent <= 8 && spread <= 3, measured: `standing knee bent up to ${bent.toFixed(0)}°, moving ${spread.toFixed(1)}°` }
          : { pass: spread <= 3, measured: `kneeling knee moves ${spread.toFixed(1)}°` };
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
    {
      id: "no-arch",
      label: "Lower back near neutral",
      cue: o.cues.back,
      evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["lumbar.flex"])), 10, "° from neutral"),
    },
    checkControlledLowering(o.cues.lower, "toEnd"),
  ];

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    laterality: "unilateral",
    machines: (body) => {
      lever = padOnLimb(body, still, "roller", "curlDeg", ACHILLES);
      return machine;
    },
    setup(body, ctx) {
      const grasps = (["L", "R"] as const).map((side) => machine.grasp(side, `handle_${side}`));
      const s = machine.surfaces!;
      const common: Goal[] = [
        within(({ frame }) => kneeOffAxle(body, frame, "R", pivot), 0, 0.015, 400),
        within(({ frame }) => frame.pos[body.index.knee_R].x - pivot.origin[0], -0.015, 0.015, 200),
        ...restOnPad(body, machine, "roller", ctx.live, ACHILLES, { lateral: [-0.06, 0.06], weight: 300 }),
        lockAngle(body, "ankle_R.dorsi", ANKLE_DORSI, 40),
        angleWithin(body, "hip_R.abd", 0, 4, 60),
        // The thigh doesn't roll under its pad.
        angleWithin(body, "hip_R.rot", -2, 2, 80),
        // The hands hold the handles still, so the elbows keep their bend.
        ...(["L", "R"] as const).map((side) => angleWithin(body, `elbow_${side}.flex`, ...ELBOWS[o.stance][side], 60)),
        ...(["L", "R"] as const).map((side) => angleWithin(body, `wrist_${side}.flex`, -25, 15, 60)),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
        angleWithin(body, "lumbar.flex", -5, 8, 80),
        angleWithin(body, "thoracic.flex", -5, 12, 80),
        angleWithin(body, "neck.flex", -8, 4, 150),
        ...(["lumbar", "thoracic"] as const).flatMap((j) => [angleWithin(body, `${j}.bend`, -3, 3, 80), angleWithin(body, `${j}.twist`, -4, 4, 80)]),
        angleWithin(body, "neck.bend", -3, 3, 150),
        angleWithin(body, "neck.twist", -3, 3, 150),
      ];
      let hints: Record<string, number>;
      let goals: Goal[];
      let contacts: Contact[];
      let required: RequiredContact[];
      if (standing) {
        const deck = machine.footplates!.deck.surface;
        hints = {
          ...POSTURE_HINTS.standing,
          "root.x": 0.088,
          "root.y": deck.origin[1] + 0.93,
          "root.z": -0.03,
          "root.pitch": 18,
          "hip.flex": 4,
          "hip.abd": 0,
          "hip.rot": 0,
          "knee.flex": 2,
          "ankle_R.dorsi": ANKLE_DORSI,
          "shoulder.elev": 50,
          "shoulder.plane": 75,
          "elbow.flex": 60,
          "forearm.pron": 0,
        };
        goals = [
          ...plantFootFlat(body, "L", deck, new Vector3(0.176, deck.origin[1], -0.05), 0.05, 200),
          ...restOnPad(body, machine, "thigh_pad", ctx.live, UNDER_THIGH_PAD[o.stance], { lateral: [-0.05, 0.05], weight: 150 }),
          ...restOnPad(body, machine, "chest_pad", ctx.live, "chest", { weight: 100 }),
          // x = 0 is the working knee, so the trunk stands over the pelvis's middle, off the pad's centre.
          within(({ frame }) => anchorPoint(body, frame, "chest").x, 0.07, 0.11, 150),
          angleWithin(body, "knee_L.flex", 1, 4, 150),
          // The standing leg plants under its hip, clear of the working thigh.
          angleWithin(body, "hip_L.abd", 1, 6, 60),
        ];
        contacts = [
          footContact("L"),
          { kind: "rest", anchors: ["thighFrontMid_R"], normal: s.thigh_pad.normal },
          { kind: "rest", anchors: ["chest"], normal: s.chest_pad.normal },
        ];
        required = [
          ...(["heel", "ballIn", "ballOut"] as const).map((a) => ({ label: `Left ${a}`, anchor: `${a}_L`, part: `${id}.deck` })),
          { label: "Right thigh on its pad", anchor: "thighFrontMid_R", part: `${id}.thigh_pad` },
          { label: "Chest on its pad", anchor: "chest", part: `${id}.chest_pad` },
        ];
      } else {
        hints = {
          "root.x": 0,
          "root.y": 0.98,
          "root.z": 0.03,
          "root.pitch": 55,
          "hip_L.flex": 55,
          "hip_R.flex": 85,
          "hip.abd": 0,
          "hip.rot": 0,
          "knee_L.flex": 90,
          "knee_R.flex": 2,
          "ankle_L.dorsi": -30,
          "ankle_R.dorsi": ANKLE_DORSI,
          "lumbar.flex": 0,
          "thoracic.flex": 0,
          "neck.flex": -5,
          "shoulder.elev": 60,
          "shoulder.plane": 85,
          "elbow.flex": 90,
          "forearm.pron": 0,
        };
        goals = [
          ...restOnPad(body, machine, "knee_pad", ctx.live, "kneecap_L", { lateral: [-0.02, 0.02], weight: 200 }),
          ...restOnPad(body, machine, "knee_pad", ctx.live, "shin_L", { weight: 150 }),
          ...restOnPad(body, machine, "thigh_pad", ctx.live, UNDER_THIGH_PAD[o.stance], { lateral: [-0.05, 0.05], weight: 150 }),
          ...(["L", "R"] as const).flatMap((side) => restOnPad(body, machine, `forearm_pad_${side}`, ctx.live, `forearmProx_${side}`, { lateral: [-0.03, 0.03], weight: 250 })),
          // The kneeling foot lies pointed off the pad's end and stays so.
          lockAngle(body, "ankle_L.dorsi", -26, 60),
          lockAngle(body, "toes_L.ext", 0, 40),
          angleWithin(body, "ankle_L.inv", -4, 4, 60),
          // The working thigh lies 30° forward of vertical under its pad, low enough that both forearms rest on theirs.
          angleWithin(body, "hip_R.flex", 78, 84, 80),
        ];
        contacts = [
          { kind: "rest", anchors: ["kneecap_L", "shin_L"], normal: s.knee_pad.normal },
          { kind: "rest", anchors: ["thighFrontMid_R"], normal: s.thigh_pad.normal },
          { kind: "rest", anchors: ["forearmProx_L", "forearmProx_R"], normal: s.forearm_pad_L.normal },
        ];
        required = [
          { label: "Left knee on its pad", anchor: "kneecap_L", part: `${id}.knee_pad` },
          { label: "Right thigh on its pad", anchor: "thighFrontMid_R", part: `${id}.thigh_pad` },
          ...(["L", "R"] as const).map((side) => ({ label: `${side === "L" ? "Left" : "Right"} forearm on its pad`, anchor: `forearmProx_${side}`, part: `${id}.forearm_pad_${side}` })),
        ];
      }
      return {
        hints: { start: hints, end: { ...hints, "knee_R.flex": (o.curled[0] + o.curled[1]) / 2 } },
        goals: [...common, ...goals],
        effort: true,
        steady: [
          (frame) => frame.pos[body.index.thoracic].z,
          (frame) => frame.pos[body.index.thoracic].y,
          ...(["hip_L", "hip_R", "neck", "shoulder_L", "shoulder_R"] as const).flatMap((joint) => [(frame: Frame) => frame.pos[body.index[joint]].y, (frame: Frame) => frame.pos[body.index[joint]].z]),
          (frame) => frame.pos[body.index.neck].x,
          ...(["L", "R"] as const).flatMap((side) => [(frame: Frame) => frame.pos[body.index[`elbow_${side}`]].y, (frame: Frame) => frame.pos[body.index[`elbow_${side}`]].z]),
        ],
        keyGoals: {
          start: [angleWithin(body, "knee_R.flex", STRAIGHT_KNEE[0], STRAIGHT_KNEE[1], 80)],
          end: [angleWithin(body, "knee_R.flex", o.curled[0], o.curled[1], 80)],
        },
        // The head has nothing to do here; held toward its neutral pose it can't swing round in the least-effort solve.
        stiffness: { default: 0.3, root: 0.3, neck: 3 },
        // The heel's height turns back partway through the curl; the lever's angle doesn't.
        progress: (frame) => rad(lever(frame)),
        ground: standing ? "heel_L" : "kneecap_L",
        grasps,
        loads: [load],
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        support: { kind: "planted", contacts, ...(standing ? { feet: ["L" as const] } : {}) },
        required,
        checks: checks(body),
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Curl", "Squeeze", "Lower", "Stretch"],
        cameraHint: { view: "Side", azimuthDeg: standing ? 180 : 150, elevationDeg: 12 },
      };
    },
  });
}
