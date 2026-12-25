import { Vector3 } from "three";
import { SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, Tempo } from "../exercise";
import { deg, rad } from "../math";
import { checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { heldArms, type ChestHold } from "./_g16-chest-weight";
import { ghdStation, mirroredLegs, padGap } from "./_g16-ghd";
import { thoraxBelowLevel } from "./_g16-ghd-situp";

/**
 * The hip joints a few centimetres past the pad's apex, so the front of the pelvis rests on it, "the front of your hip
 * bones should be resting on the pad, while your torso is unsupported". At the rail's front stop (−0.15) the trunk
 * curls round the pad's front and the crossed forearms go into it.
 */
const TRAVEL = -0.08;
/** "Round your entire back in a slow and controlled curling manner": 2.5 s down, 2 s up. */
export const BACK_EXTENSION_TEMPO: Tempo = { lower: 2.5, bottom: 0.3, raise: 2, top: 0.3 };

const up = new Vector3();
/** The pelvis's pitch about the pad, in radians: what "without hinging at your hips" holds still on the pad. */
export function pelvisPitch(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return Math.atan2(up.z, up.y);
}

/** The catalog's weighted variants: "you can hold a weight close to your chest". */
export const HOLD_CUE = "For this variation, you can hold a weight close to your chest or hold it with straight arms that are directed down toward the ground.";

export const BACK_EXTENSION_CUES = {
  pad: "With the appropriate footplate setting, the front of your hip bones should be resting on the pad, while your torso is unsupported.",
  curl: "Rather than moving only one part of your back, strive to round your lower, middle, and upper back.",
  hips: "Reverse the movement by extending (straightening) your back in a controlled manner without hinging at your hips.",
  top: "At the end of the lifting phase, your back should be near a neutral position, which involves your lower back being mildly arched.",
  neck: "Your back and neck should be near a neutral position, like when you are normally standing upright, looking straight ahead.",
  knees: "Your knees should be straight, and your soles should be firmly contacting the footplate.",
  feet: "The back of your lower legs should be snugly pressed into the top pair of leg rollers slightly above your heels.",
  lowering: "Round your entire back in a slow and controlled curling manner through the full range of motion that is comfortable for you.",
};

/**
 * "Strive to round your lower, middle, and upper back simultaneously": the thoracic curl keeps pace with the lumbar,
 * which left alone held back early in the lowering and turned back on itself.
 */
export function curlTogether(weight = 60): Goal {
  return ({ angles, push }) => push(weight * (angles["thoracic.flex"] - 0.7 * angles["lumbar.flex"] - rad(2)));
}

/** Checks shared by the GHD and the Roman chair back extension: the curl, the still hips, the neutral top. */
export function backExtensionChecks(o: { curl: string; hips: string; top: string; lowering: string; lumbarMin: number; thoracicMin: number }): FormCheck[] {
  return [
    {
      id: "whole-back-curl",
      label: "Lower, middle and upper back all round",
      cue: o.curl,
      evaluate: ({ angles, bottom }) => {
        const lumbar = deg(angles[bottom]["lumbar.flex"]);
        const thoracic = deg(angles[bottom]["thoracic.flex"]);
        return { pass: lumbar >= o.lumbarMin && thoracic >= o.thoracicMin, measured: `lumbar ${lumbar.toFixed(0)}°, thoracic ${thoracic.toFixed(0)}° rounded at the bottom` };
      },
    },
    {
      id: "no-hip-hinge",
      label: "Hips still, the spine moves",
      cue: o.hips,
      evaluate: ({ angles }) => {
        const moved = Math.max(
          ...SIDES.map((s) => {
            const hip = angles.map((a) => deg(a[`hip_${s}.flex`]));
            return Math.max(...hip) - Math.min(...hip);
          }),
        );
        return { pass: moved <= 10, measured: `hips move ${moved.toFixed(1)}° over the rep` };
      },
    },
    {
      id: "neutral-top",
      label: "Back near neutral at the top",
      cue: o.top,
      evaluate: ({ angles, top }) => {
        const lumbar = deg(angles[top]["lumbar.flex"]);
        const thoracic = deg(angles[top]["thoracic.flex"]);
        return { pass: lumbar >= -10 && lumbar <= 3 && Math.abs(thoracic) <= 8, measured: `lumbar ${lumbar.toFixed(0)}°, thoracic ${thoracic.toFixed(0)}° at the top` };
      },
    },
    {
      id: "controlled-lowering",
      label: "Curled down slowly",
      cue: o.lowering,
      evaluate: ({ sequence }) => {
        const lower = sequence.phases.find((p) => p.name === "lower")!;
        const seconds = (lower.to - lower.from + 1) / sequence.fps;
        return { pass: seconds >= 2, measured: `curls down in ${seconds.toFixed(1)} s` };
      },
    },
  ];
}

export interface GhdBackExtensionOptions {
  id: string;
  catalogId: string;
  name: string;
  arms: ChestHold;
  /** The ball's weight when the hold is one. */
  kg?: number;
}

/**
 * The GHD back extension: prone with the front of the pelvis on the round pad, the soles on the plate and the calves
 * under the top rollers, the spine curling down round the pad and back to neutral while the hips stay where they are.
 */
export function ghdBackExtension(o: GhdBackExtensionOptions) {
  const station = ghdStation(TRAVEL, "down");
  const pad = station.pad;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg ?? 0,
    loadUnit: "total",
    machines: station.machine,
    setup(body) {
      const arms = heldArms(body, o.arms, true);
      const checks: FormCheck[] = [
        {
          id: "pad-on-hips",
          label: "Front of the pelvis on the pad",
          cue: BACK_EXTENSION_CUES.pad,
          evaluate: (context) => everyFrame(context, (frame) => Math.abs(padGap(body, frame, "pelvis", pad)) * 100, 1, " cm between pelvis and pad"),
        },
        ...backExtensionChecks({ ...BACK_EXTENSION_CUES, lumbarMin: 30, thoracicMin: 20 }),
        {
          id: "level-top",
          label: "Torso near level at the top",
          cue: BACK_EXTENSION_CUES.top,
          evaluate: ({ frames, top }) => {
            const level = thoraxBelowLevel(body, frames[top], -1);
            return { pass: Math.abs(level) <= 10, measured: `thorax ${level.toFixed(0)}° below level at the top` };
          },
        },
        checkNeutralNeck(BACK_EXTENSION_CUES.neck, 20),
        {
          id: "knees-straight",
          label: "Knees straight",
          cue: BACK_EXTENSION_CUES.knees,
          evaluate: (context) => everyFrame(context, (_f, q) => Math.max(deg(q["knee_L.flex"]), deg(q["knee_R.flex"])), 10, "° of knee bend"),
        },
        station.checkFeet(BACK_EXTENSION_CUES.feet),
        ...arms.checks(o.arms === "ball" ? HOLD_CUE : "Maintain this arm position throughout your set."),
      ];
      const prone = {
        "root.y": pad.center.y + pad.radius + 0.1,
        "root.z": pad.center.z,
        "root.pitch": 80,
        "hip.flex": 6,
        "hip.abd": 3,
        "knee.flex": 4,
        "ankle.dorsi": -8,
        "lumbar.flex": -3,
        "thoracic.flex": 2,
        "neck.flex": 0,
        ...arms.hints,
      };
      return {
        hints: { start: prone, end: { ...prone, "lumbar.flex": 38, "thoracic.flex": 28, "neck.flex": 14 } },
        goals: [
          ...station.feet(body),
          // The front of the pelvis lies on the apex, pressed into the padding.
          ({ frame, push }) => push(300 * (padGap(body, frame, "pelvis", pad) + 0.004)),
          o.arms === "crossed" ? mirroredLegs(body, 40) : mirrored(body, 40),
          ...SIDES.flatMap((side) => [
            lockAngle(body, `knee_${side}.flex`, 5, 60),
            angleWithin(body, `hip_${side}.flex`, 0, 14, 120),
            angleWithin(body, `hip_${side}.abd`, 3, 9, 40),
            angleWithin(body, `hip_${side}.rot`, -8, 8, 40),
          ]),
          // The neck rounds with the back and no further: the hands on the head would pull it down to its end.
          angleWithin(body, "neck.flex", -2, 18, 80),
          curlTogether(),
          // Elbows out to the sides: left to its window the arm's plane drifted 11° as the head went down.
          ...(o.arms === "behindHead" ? SIDES.map((side) => lockAngle(body, `shoulder_${side}.plane`, 12, 60)) : []),
          ...arms.goals,
        ],
        effort: true,
        // "Without hinging at your hips": the pelvis keeps its tilt and position on the pad.
        steady: [
          (frame: Frame) => pelvisPitch(body, frame),
          (frame: Frame) => frame.pos[body.index.pelvis].y,
          (frame: Frame) => frame.pos[body.index.pelvis].z,
        ],
        keyGoals: {
          start: [
            angleWithin(body, "lumbar.flex", -5, 0, 200),
            angleWithin(body, "thoracic.flex", 0, 4, 200),
            angleWithin(body, "neck.flex", -2, 4, 60),
            within(({ frame }) => rad(thoraxBelowLevel(body, frame, -1)), rad(-8), rad(8), 200),
          ],
          end: [
            angleWithin(body, "lumbar.flex", 33, 38, 200),
            angleWithin(body, "thoracic.flex", 22, 27, 200),
            angleWithin(body, "neck.flex", 8, 13, 60),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => rad(thoraxBelowLevel(body, frame, -1)),
        ground: "heel_L",
        loads: [],
        ...arms.plan,
        support: {
          kind: "planted",
          passive: ["knee", "ankle", "hip"],
          contacts: [{ kind: "rest", anchors: ["pelvisFront", "bellyLow", ...SIDES.map((s) => `thighFront_${s}`)], curve: station.padCurve }, ...station.contacts],
          braces: arms.braces,
          ...(arms.bars.length ? { bars: arms.bars } : {}),
        },
        required: station.required,
        checks,
        tempo: BACK_EXTENSION_TEMPO,
        phaseLabels: ["Curl down", "Bottom", "Extend", "Top"],
        cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 8 },
      };
    },
  });
}
