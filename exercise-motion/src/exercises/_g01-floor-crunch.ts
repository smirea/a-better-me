import { anchorPoint, SIDES } from "../body";
import { footContact, palmContact, type Contact, type FormCheck, type RequiredContact } from "../exercise";
import { checkFeetPlanted, plantBothFeet } from "../postures";
import { deg } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, within } from "../solver";
import {
  ARM_HINTS,
  both,
  checkBladesUp,
  checkChestAngle,
  checkJointStill,
  checkLowBackDown,
  checkSpineCurls,
  curlArmChecks,
  headDown,
  heldOnFloor,
  neckSquare,
  pelvisHeld,
  curlArmPlan,
  curlArmWaivers,
  curlArms,
  floorRest,
  heldPlate,
  offFloor,
  sideName,
  thoraxUp,
  type CurlArms,
} from "./_g01-curl-common";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export interface FloorCrunchOptions {
  id: string;
  catalogId: string;
  name: string;
  arms: CurlArms;
  /** `straight` lies the legs long on the floor and curls the whole back (the corpse crunch). */
  legs?: "bent" | "straight";
  /** A plate held in the hands, for the weighted settings. */
  kg?: number;
  /** The catalog's words for arms that move with the trunk on purpose, which waive the drift rule for them. */
  armsMove?: string;
  /** The catalog's cues, quoted by the checks. */
  cues: { lowBack: string; top: string; chest?: string; lowering: string; arms?: string; feet?: string; curl?: string; hips?: string };
}

/** Feet about hip width apart: the heels' centres this far either side of the midline. */
const STANCE_X = 0.1;
/** Where the heels sit, with the pelvis lying at the origin. */
const HEEL_Z = 0.52;

/**
 * A floor crunch: lying on the back, knees bent with the soles flat, the upper back curls up off the floor while the
 * pelvis and the lower back stay down. The arms are the variant's. With `legs: "straight"` the legs lie long, the
 * whole back curls and the arms reach toward the feet (the corpse crunch).
 */
export function floorCrunch(o: FloorCrunchOptions) {
  const straight = o.legs === "straight";
  const kg = o.kg ?? 0;
  const held = o.arms === "chest-weight" || o.arms === "overhead-weight" ? heldPlate(kg) : undefined;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: kg,
    loadUnit: "total",
    setup(body) {
      const lie = {
        "root.y": 0.09,
        "root.pitch": -90,
        "hip.flex": straight ? 2 : 52,
        "hip.abd": straight ? 3 : 5,
        "knee.flex": straight ? 2 : 95,
        "ankle.dorsi": straight ? -25 : 8,
        "lumbar.flex": -3,
        "thoracic.flex": 0,
        "neck.flex": 2,
        ...ARM_HINTS[o.arms],
      };
      const seat = floorRest(body, both("glute"), 80);
      const blades = floorRest(body, both("blade"), 40);
      const head = headDown(body, o.arms);
      // Straight legs lie on the heels; the calf anchor sits about 2 cm above the shank's lowest skin.
      const legs = straight ? floorRest(body, both("heelBack"), 30) : null;
      const arm = curlArmPlan(body, o.arms, held);
      const contacts: Contact[] = [
        seat.contact,
        blades.contact,
        head.contact,
        ...(legs ? [legs.contact] : [footContact("L"), footContact("R")]),
        ...(o.arms === "floor" ? SIDES.map((side) => palmContact(side, { slip: "free" })) : []),
      ];
      const required: RequiredContact[] = [
        ...seat.required,
        ...(legs ? legs.required : SIDES.map((side): RequiredContact => ({ label: `${sideName(side)} heel`, anchor: `heel_${side}`, surfaceY: 0 }))),
        ...(o.arms === "floor" ? SIDES.map((side): RequiredContact => ({ label: `${sideName(side)} palm`, anchor: `palm_${side}`, surfaceY: 0, allowSlide: true })) : []),
      ];
      const checks: FormCheck[] = [
        // The corpse crunch curls the whole back up, keeping only "the backs of your hip bones and legs on the ground".
        checkLowBackDown(o.cues.lowBack, 1.5, straight ? both("glute") : undefined),
        checkBladesUp(o.cues.top, 4),
        ...(o.cues.chest ? [checkChestAngle(o.cues.chest)] : []),
        ...(straight
          ? [
              checkSpineCurls(o.cues.curl!, 50),
              checkJointStill("hips-still", "No hip motion", o.cues.hips!, "hip.flex", 10),
              {
                id: "shoulders-behind-hips",
                label: "Shoulders stay clearly behind the hips",
                cue: o.cues.hips!,
                evaluate: ({ frames, bottom }) => {
                  const f = frames[bottom];
                  const gap = (f.pos[body.index.pelvis].z - (f.pos[body.index.shoulder_L].z + f.pos[body.index.shoulder_R].z) / 2) * 100;
                  return { pass: gap >= 15, measured: `shoulders ${gap.toFixed(0)} cm behind the hips at the top` };
                },
              } satisfies FormCheck,
            ]
          : [
              checkFeetPlanted(o.cues.feet ?? "Lie down on your back with your knees bent, as the soles of your feet are flat on the ground, approximately hip width apart."),
              checkJointStill("hips-still", "Hips stay put", o.cues.lowBack, "hip.flex", 8),
            ]),
        checkControlledLowering(o.cues.lowering, "toEnd"),
        ...curlArmChecks(o.arms, o.cues.arms, held),
      ];
      return {
        hints: {
          start: lie,
          end: straight
            ? { ...lie, "root.y": 0.1, "lumbar.flex": 38, "thoracic.flex": 30, "neck.flex": 8, "shoulder.elev": 55 }
            : { ...lie, "root.y": 0.1, "lumbar.flex": 8, "thoracic.flex": 30, "neck.flex": 8 },
        },
        goals: [
          ...seat.goals,
          ...(legs
            ? [
                ...legs.goals,
                // As the V-up's legs: the calf and thigh skin sit lower than their anchors.
                ...offFloor(body, both("calf"), 0.018, 200),
                ...offFloor(body, both("thighBackMid"), -0.006, 200),
                ...SIDES.flatMap((side) => [angleWithin(body, `knee_${side}.flex`, 2, 8, 40), angleWithin(body, `hip_${side}.abd`, 1, 6, 40)]),
              ]
            : [
                ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.08, 0, 200),
                ...SIDES.flatMap((side) => [
                  angleWithin(body, `hip_${side}.abd`, 2, 10, 40),
                  angleWithin(body, `knee_${side}.flex`, 88, 100, 40),
                  angleWithin(body, `hip_${side}.flex`, 42, 62, 40),
                ]),
                ...offFloor(body, [...both("calf"), ...both("heelBack")], 0, 40),
              ]),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.rot`, -6, 6, 40)),
          ...curlArms(body, o.arms, held),
          ...neckSquare(body),
          angleWithin(body, "neck.flex", -2, 10, 40),
          angleWithin(body, "lumbar.flex", -3, straight ? 46 : 14, 40),
          angleWithin(body, "thoracic.flex", -4, 33, 40),
          ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.bend`, -2, 2, 40), angleWithin(body, `${level}.twist`, -2, 2, 40)]),
          mirrored(body, 40),
          within(({ angles }) => deg(angles["lumbar.bend"]) + deg(angles["thoracic.bend"]), -2, 2, 3),
          // The lower back curls a little with the middle back, all the way up and down, never ahead of it or back.
          ...(straight ? [] : [within(({ angles }) => deg(angles["lumbar.flex"]) - 0.32 * deg(angles["thoracic.flex"]), -2.5, 2.5, 3)]),
        ],
        effort: true,
        keyGoals: {
          start: [
            ...blades.goals,
            ...head.goals,
            angleWithin(body, "lumbar.flex", -3, 0, 40),
            angleWithin(body, "thoracic.flex", -4, 4, 40),
            angleWithin(body, "neck.flex", -2, 6, 30),
          ],
          end: straight
            ? [
                angleWithin(body, "thoracic.flex", 26, 33, 120),
                angleWithin(body, "lumbar.flex", 32, 45, 120),
                angleWithin(body, "neck.flex", 2, 9, 30),
                within(({ frame }) => thoraxUp(body, frame), 45, 70, 4),
              ]
            : [
                angleWithin(body, "thoracic.flex", 26, 33, 40),
                angleWithin(body, "lumbar.flex", 6, 12, 40),
                angleWithin(body, "neck.flex", 2, 9, 30),
                within(({ frame }) => thoraxUp(body, frame), 32, 42, 4),
              ],
        },
        // The pelvis and the legs stay where they lie: the trunk curls off them.
        steady: [...pelvisHeld(body), ...heldOnFloor(body, straight ? both("heelBack") : both("knee")), ...arm.steady],
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => anchorPoint(body, frame, "upperBack").y,
        ground: "sacrum",
        props: arm.props,
        propState: arm.propState,
        grasps: arm.grasps,
        contacts: arm.contacts,
        grips: arm.grips,
        loads: arm.loads,
        support: { kind: "planted", contacts, bars: arm.bars },
        required,
        phaseLabels: ["Curl up", "Top", "Lower", "Floor"],
        checks,
        cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 18 },
        waivers: [
          ...(o.armsMove ? [{ rule: "drift" as const, reason: `The arms move with the trunk on purpose: "${o.armsMove}"` }] : []),
          ...curlArmWaivers(o.arms),
        ],
      };
    },
  });
}

export const CRUNCH_CUES = {
  lowBack:
    "Given that this is a crunch rather than a sit-up, the lower half of your back should remain in contact with the ground while you only lift up the upper half of your back mildly off the floor.",
  top: "Tighten your abdominal muscles to press your lower back down into the ground while you lift your head and shoulder blades up off the ground by curling your middle back.",
  chest:
    "At the end of the lifting phase, your chest should be facing at an angle between forward and upward, rather than only facing upward as it did in the starting position.",
  lowering:
    "Reverse the movement by allowing your middle back to uncurl in a controlled manner as you lower your head and shoulder blades back to the starting position on the ground.",
};
