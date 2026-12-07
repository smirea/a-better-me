import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { deg } from "../math";
import { multiForearmMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** The wrist bar's rest on its stop (deg below straight ahead), where the still machine binds its handles. */
const BAR_REST = 70;
/** The forearm's half-thickness under `forearmMid`: the joint centre sits this far above the pad. */
const FOREARM_HALF = 0.036;

const still = multiForearmMachine({ attachment: "wristBar" });
const pivot = still.pivots!.head;
const bindHandles = { L: still.handles!.wrist_bar_L.pos, R: still.handles!.wrist_bar_R.pos };

function wristOffAxle(body: Body, frame: Frame, side: Side) {
  const w = frame.pos[body.index[`wrist_${side}`]];
  return Math.hypot(w.y - pivot.origin[1], w.z - pivot.origin[2]);
}

export interface WristOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** A curl turns the palms up and flexes the wrists against the stack; an extension turns them down and extends. */
  mode: "curl" | "extension";
}

/**
 * Seated wrist curl and extension on the multi-forearm's wrist bar ([Atlantis A201]). The catalog has no instructions
 * for either, so the cues are the dossier's standard ones ([Speediance forearms]: "pin your elbows in place … without
 * rotating your wrists").
 */
export function multiForearmWrist(o: WristOptions) {
  const curl = o.mode === "curl";
  // Wrist flexion at the start and the top of each rep (deg): the stack resists the bar rising in both.
  const [startFlex, topFlex] = curl ? [-55, 60] : [55, -55];
  const pron = curl ? -82 : 82;
  const palms = curl ? "up" : "down";
  const cues = {
    pad: `Rest your forearms flat on the pad, palms ${palms}, with your wrists just past its front edge and in line with the machine's pivot.`,
    stretch: curl
      ? "Let the bar roll your wrists back as far as is comfortable, keeping your forearms on the pad."
      : "Let the bar bend your wrists down as far as is comfortable, keeping your forearms on the pad.",
    lift: curl
      ? "Curl the bar up by bending only at your wrists, as far as they go, without lifting your forearms off the pad."
      : "Raise the bar by bending your wrists back, as far as they go, without lifting your forearms off the pad.",
    still: "Keep your trunk and upper arms still: only your hands move.",
    lower: "Lower the bar slowly and under control.",
    feet: "Sit with your feet flat on the floor.",
  };
  const ext = (flex: number) => (curl ? -flex : flex);
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "total",
    machines: (body) => {
      const follow = SIDES.map((side) => handOnLever(body, still.grasp(side, `wrist_bar_${side}`), pivot, bindHandles[side]));
      // The head turns positively about +X to drop the bar; one bar under both hands follows their mean.
      return multiForearmMachine({ attachment: "wristBar", drive: (frame) => ({ barDeg: BAR_REST + deg((follow[0](frame) + follow[1](frame)) / 2) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat = machine.surfaces!.seat;
      const pad = machine.surfaces!.forearm_pad;
      const padPoint = new Vector3(...pad.origin);
      const padNormal = new Vector3(...pad.normal);
      // The bar's palm normal faces up; held overhand, the thumbs alone set its roll in the hand.
      const grasps = SIDES.map((side) => ({ ...machine.grasp(side, `wrist_bar_${side}`), ...(curl ? {} : { orient: false }) }));
      const offPad = (frame: Frame, side: Side) => anchorPoint(body, frame, `forearmMid_${side}`).sub(padPoint).dot(padNormal);
      const checks: FormCheck[] = [
        {
          id: "forearms-on-pad",
          label: "Forearms stay on the pad",
          cue: cues.lift,
          evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((s) => offPad(frame, s))) * 100, 1.5, " cm off the pad"),
        },
        {
          id: "wrists-on-axle",
          label: "Wrists in line with the pivot",
          cue: cues.pad,
          evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((s) => wristOffAxle(body, frame, s))) * 100, 3, " cm from the pivot"),
        },
        {
          id: `palms-${palms}`,
          label: `Palms face ${palms}`,
          cue: cues.pad,
          evaluate: (context) =>
            everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => 60 - (curl ? -1 : 1) * deg(a[`forearm_${s}.pron`]))), 0, `° short of palms ${palms} (60 - forearm rotation)`),
        },
        {
          id: "wrists-stretch",
          label: curl ? "Wrists roll back at the bottom" : "Wrists bend down at the bottom",
          cue: cues.stretch,
          evaluate: ({ angles }) => {
            const worst = Math.min(...SIDES.map((s) => ext(deg(angles[0][`wrist_${s}.flex`]))));
            return { pass: worst >= 40, measured: `wrists ${curl ? "extended" : "flexed"} ${worst.toFixed(0)}° at the bottom` };
          },
        },
        {
          id: "wrists-lift",
          label: curl ? "Wrists curl through their range" : "Wrists extend through their range",
          cue: cues.lift,
          evaluate: ({ angles, sequence }) => {
            const peak = sequence.phases[0].to;
            const worst = Math.min(...SIDES.map((s) => -ext(deg(angles[peak][`wrist_${s}.flex`]))));
            return { pass: worst >= 45, measured: `wrists ${curl ? "flexed" : "extended"} ${worst.toFixed(0)}° at the top` };
          },
        },
        {
          id: "body-still",
          label: "Trunk and upper arms stay still",
          cue: cues.still,
          evaluate: ({ frames }) => {
            const elbows = frames.map((frame) => frame.pos[body.index.elbow_L].clone());
            const worst = Math.max(...elbows.map((p) => p.distanceTo(elbows[0]))) * 100;
            return { pass: worst <= 1.5, measured: `elbows move ${worst.toFixed(1)} cm through the rep` };
          },
        },
        checkFeetPlanted(cues.feet),
        checkControlledLowering(cues.lower, "toEnd"),
      ];
      const sitting = {
        "root.y": seat.origin[1] + 0.085,
        "root.z": seat.origin[2],
        "root.pitch": 20,
        "hip.flex": 95,
        "hip.abd": 8,
        "knee.flex": 85,
        "lumbar.flex": 4,
        "thoracic.flex": 6,
        "shoulder.elev": 45,
        "shoulder.plane": 85,
        "shoulder.twist": 0,
        "elbow.flex": 75,
        "forearm.pron": pron,
      };
      return {
        hints: {
          start: { ...sitting, "wrist.flex": startFlex },
          end: { ...sitting, "wrist.flex": topFlex },
        },
        goals: [
          ...plantBothFeet(body, 0.16, seat.origin[2] + 0.4, 0.12, 0, 80),
          restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
          // The seat's plane alone lets the hips slide forward toward the forearm pad.
          within(({ frame }) => anchorPoint(body, frame, "pelvisBottom").z - seat.origin[2], -0.06, 0.06, 300),
          ...SIDES.flatMap((s) => [
            restOnPlane(body, `forearmMid_${s}`, padPoint, padNormal, 300, 0.006),
            within(({ frame }) => frame.pos[body.index[`elbow_${s}`]].clone().sub(padPoint).dot(padNormal), FOREARM_HALF - 0.008, FOREARM_HALF + 0.005, 300),
            within(({ frame }) => wristOffAxle(body, frame, s), 0, 0.004, 1000),
            curl ? angleWithin(body, `forearm_${s}.pron`, -85, -72, 80) : angleWithin(body, `forearm_${s}.pron`, 72, 85, 80),
            // With the wrist on the axle and the elbow at forearm height, the elbow's width is all that is left to fix
            // it in place; shoulder width keeps the upper arms off the chest.
            within(({ frame }) => (s === "L" ? 1 : -1) * frame.pos[body.index[`elbow_${s}`]].x, 0.18, 0.2, 400),
          ]),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: curl ? "underhand" : "overhand", weight: 400, align: 16 })),
          mirrored(body, 40),
          ...SIDES.map((s) => angleWithin(body, `hip_${s}.flex`, 92, 97, 200)),
          lockAngle(body, "lumbar.flex", 2, 40),
          lockAngle(body, "thoracic.flex", 4, 40),
          lockAngle(body, "neck.flex", 0, 6),
        ],
        effort: true,
        steady: [
          (frame) => frame.pos[body.index.thoracic].z,
          (frame) => frame.pos[body.index.thoracic].y,
          (frame) => frame.pos[body.index.elbow_L].z,
          (frame) => frame.pos[body.index.elbow_L].y,
          (frame) => anchorPoint(body, frame, "pelvisBottom").z,
        ],
        keyGoals: {
          start: SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, startFlex - 5, startFlex + 5, 60)),
          end: SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, topFlex - 5, topFlex + 5, 60)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: [curl ? "Curl" : "Extend", "Top", "Lower", "Bottom"],
        progress: (frame) => anchorPoint(body, frame, "grip_L").y,
        ground: "pelvisBottom",
        grasps,
        // The bar falls back by turning positively about the head's axis in both: the stack resists it rising.
        loads: grasps.map((g) => leverLoad(g, 0.5, pivot, 1, "hang")),
        support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: SIDES.map((s) => ({ kind: "rest" as const, anchors: [`forearmMid_${s}`], normal: pad.normal })) },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: "forearm-machine-multi.seat_pad" },
          ...SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} forearm on the pad`, anchor: `forearmMid_${s}`, part: "forearm-machine-multi.forearm_pad" })),
        ],
        checks,
        cameraHint: { view: "Side", azimuthDeg: -125, elevationDeg: 38, zoom: 1.3 },
      };
    },
  });
}
