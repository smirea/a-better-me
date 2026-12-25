import { anchorPoint, SIDES, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { deg, rad } from "../math";
import { checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored } from "../solver";
import { heldArms, type ChestHold } from "./_g16-chest-weight";
import { mirroredLegs } from "./_g16-ghd";
import { BACK_EXTENSION_TEMPO, backExtensionChecks, curlTogether, pelvisPitch } from "./_g16-ghd-backext";
import { faceGap, romanChair } from "./_g16-roman-chair";
import { thoraxBelowLevel } from "./_g16-ghd-situp";

/**
 * The pad 6 cm up its rail: its top edge 2 cm above the hip joints and a few centimetres under the crest of the hip
 * bones, "slightly below the top of your hip bones", so it holds the pelvis and the belly folds over its edge.
 */
const TRAVEL = 0.06;
const STANCE_X = 0.1;

const HOLD_CUE = "For this variation, you will be holding the weight to your chest.";

export const RC_BACK_EXTENSION_CUES = {
  pad: "Adjust the height of the Roman chair’s pad to a level that positions its top slightly below the top of your hip bones when you set up with your feet on the foot plate.",
  feet: "Place the back of your heels against the back of the foot plate, as your soles fully contact the foot plate.",
  hinge: "While keeping your back mostly flat, hinge at your hips through the range of motion that is permitted by the pad and your flexibility.",
  curl: "Rather than moving only one part of your back, strive to round your lower, middle, and upper back simultaneously.",
  hips: "Reverse the movement by extending (straightening) your back in a controlled manner without hinging at your hips.",
  top: "At the end of the lifting phase, your back should be near a neutral position, which involves your lower back being mildly arched.",
  neck: "Your back and neck should be near a neutral position, like when you are normally standing upright and looking straight ahead.",
  knees: "Your knees should be straight after you have finished setting your feet on the foot plate.",
  lowering: "Round your entire back in a slow and controlled curling manner through the full range of motion that is comfortable for you.",
};

export interface RcBackExtensionOptions {
  id: string;
  catalogId: string;
  name: string;
  arms: ChestHold;
  /** The ball's weight when the hold is one. */
  kg?: number;
}

/**
 * The 45° Roman chair back extension: the pad high on the front of the pelvis, the hips hinged to the pad's end and
 * held there, and the spine curling down and back to neutral.
 */
export function rcBackExtension(o: RcBackExtensionOptions) {
  const chair = romanChair(TRAVEL);
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg ?? 0,
    loadUnit: "total",
    machines: chair.machine,
    setup(body) {
      const arms = heldArms(body, o.arms, true);
      const checks: FormCheck[] = [
        {
          id: "pad-on-pelvis",
          label: "Pad's top just under the hip bones, the pelvis on it",
          cue: RC_BACK_EXTENSION_CUES.pad,
          evaluate: (context) => {
            const below = anchorPoint(body, context.frames[context.top], "iliac_L").sub(chair.padTop).dot(chair.face.up) * 100;
            const touch = everyFrame(context, (frame: Frame) => Math.abs(faceGap(body, frame, "pelvis", chair.face)) * 100, 1.5, " cm between pelvis and pad");
            return { pass: below >= 0 && below <= 4 && touch.pass, measured: `hip bones ${below.toFixed(1)} cm above the pad's top; ${touch.measured}` };
          },
        },
        {
          id: "hips-hinged",
          label: "Hips hinged to the pad's end",
          cue: RC_BACK_EXTENSION_CUES.hinge,
          evaluate: ({ angles, top, bottom }) => {
            const at = (i: number) => Math.min(deg(angles[i]["hip_L.flex"]), deg(angles[i]["hip_R.flex"]));
            return { pass: [top, bottom].every((i) => at(i) >= 15 && at(i) <= 70), measured: `hips ${at(top).toFixed(0)}° at the top, ${at(bottom).toFixed(0)}° at the bottom` };
          },
        },
        ...backExtensionChecks({ ...RC_BACK_EXTENSION_CUES, lumbarMin: 25, thoracicMin: 15 }),
        checkNeutralNeck(RC_BACK_EXTENSION_CUES.neck, 20),
        {
          id: "knees-straight",
          label: "Knees straight",
          cue: RC_BACK_EXTENSION_CUES.knees,
          evaluate: (context) => everyFrame(context, (_f, q) => Math.max(deg(q["knee_L.flex"]), deg(q["knee_R.flex"])), 10, "° of knee bend"),
        },
        chair.checkFeet(RC_BACK_EXTENSION_CUES.feet),
        ...arms.checks(o.arms === "ball" ? HOLD_CUE : "Maintain this arm position throughout your set."),
      ];
      const hip = chair.padTop.clone().addScaledVector(chair.face.up, -0.02).addScaledVector(chair.face.normal, 0.11);
      const hinged = {
        "root.x": 0,
        "root.y": hip.y,
        "root.z": hip.z,
        "root.pitch": 45 + 24,
        "hip.flex": 24,
        "hip.abd": 3,
        "knee.flex": 4,
        "ankle.dorsi": 0,
        "lumbar.flex": -3,
        "thoracic.flex": 2,
        "neck.flex": 0,
        ...arms.hints,
      };
      const endSpine =
        o.arms === "ball"
          ? { "lumbar.flex": 29, "thoracic.flex": 19, "neck.flex": 11 }
          : { "lumbar.flex": 36, "thoracic.flex": 26, "neck.flex": 14 };
      return {
        hints: { start: hinged, end: { ...hinged, ...endSpine } },
        goals: [
          ...SIDES.flatMap((side: Side) => [
            ...chair.foot(body, side, STANCE_X),
            chair.calf(body, side),
            chair.thigh(body, side),
            lockAngle(body, `knee_${side}.flex`, 4, 60),
            // "Through the range of motion that is permitted by the pad": the belly meets the pad's top edge. Hinged 30°,
            // it sank 3 cm into the pad's top.
            angleWithin(body, `hip_${side}.flex`, 18, o.arms === "ball" ? 26 : 30, 120),
            angleWithin(body, `hip_${side}.abd`, 2, 8, 40),
            angleWithin(body, `hip_${side}.rot`, -6, 6, 40),
          ]),
          // The front of the pelvis rests on the pad's face.
          ({ frame, push }) => push(300 * Math.min(0.03, faceGap(body, frame, "pelvis", chair.face))),
          o.arms === "crossed" ? mirroredLegs(body, 40) : mirrored(body, 40),
          ...(o.arms === "ball" ? [angleWithin(body, "lumbar.flex", -6, 31, 80), angleWithin(body, "thoracic.flex", -2, 22, 80)] : []),
          angleWithin(body, "neck.flex", -2, 18, 80),
          curlTogether(),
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
          start: [angleWithin(body, "lumbar.flex", -5, 0, 200), angleWithin(body, "thoracic.flex", 0, 4, 200), angleWithin(body, "neck.flex", -2, 4, 60)],
          end:
            o.arms === "ball"
              ? [angleWithin(body, "lumbar.flex", 26, 30, 200), angleWithin(body, "thoracic.flex", 17, 21, 200), angleWithin(body, "neck.flex", 8, 14, 60)]
              : [angleWithin(body, "lumbar.flex", 34, 40, 200), angleWithin(body, "thoracic.flex", 22, 28, 200), angleWithin(body, "neck.flex", 10, 18, 60)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => rad(thoraxBelowLevel(body, frame, -1)),
        ground: "heel_L",
        loads: [],
        ...arms.plan,
        support: {
          kind: "planted",
          passive: ["knee", "ankle", "hip"],
          contacts: [chair.padContact(["pelvisFront", "bellyLow", ...SIDES.map((s) => `thighFrontMid_${s}`)]), chair.calfContact(SIDES), chair.soleContact(SIDES)],
          braces: arms.braces,
          ...(arms.bars.length ? { bars: arms.bars } : {}),
        },
        required: chair.required(SIDES),
        checks,
        tempo: BACK_EXTENSION_TEMPO,
        phaseLabels: ["Curl down", "Bottom", "Extend", "Top"],
        cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 8 },
      };
    },
  });
}
