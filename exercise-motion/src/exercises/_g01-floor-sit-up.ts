import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, palmContact, type Contact, type FormCheck, type RequiredContact } from "../exercise";
import { footAnchorMachine } from "../machines";
import { plantBothFeet } from "../postures";
import { deg } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, mirrored, within } from "../solver";
import {
  ARM_HINTS,
  both,
  checkJointStill,
  checkSpineCurls,
  curlArmChecks,
  curlArmPlan,
  curlArmWaivers,
  curlArms,
  floorRest,
  headDown,
  heldOnFloor,
  heldPlate,
  neckSquare,
  offFloor,
  sideName,
  thoraxUp,
  type CurlArms,
} from "./_g01-curl-common";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export interface FloorSitUpOptions {
  id: string;
  catalogId: string;
  name: string;
  arms: CurlArms;
  kg?: number;
  /** The neck's window through the rep: neutral when the cue keeps it there, a mild tuck allowed otherwise. */
  neck: [number, number];
  /** The catalog's words for arms that move with the trunk on purpose, which waive the drift rule for them. */
  armsMove?: string;
  cues: { whole: string; rounds: string; chest: string; feet: string; lowering: string; arms?: string; neck?: string };
}

/** Feet about hip width apart: the heels' centres this far either side of the midline. */
const STANCE_X = 0.1;
const HEEL_Z = 0.5;
/** The rollers sit over the insteps, where the tops of the feet hook under them. */
const ANCHOR_Z = HEEL_Z + 0.15;
const anchor = footAnchorMachine({ pos: [0, 0, ANCHOR_Z] });
const ROLLER_BOTTOM = anchor.surfaces!.roller_L.origin[1];
/** The skin the pelvis rolls on, from the buttocks to the sitting bones. */
const PELVIS = ["glute_L", "glute_R", "gluteLow_L", "gluteLow_R", "seat"];

const lowestOf = (body: Body, frame: Frame, anchors: string[]) => Math.min(...anchors.map((a) => anchorPoint(body, frame, a).y));

/**
 * A floor sit-up: lying on the back, knees bent with the soles flat and the insteps hooked under a foot anchor, the
 * whole back curls off the floor and the pelvis rolls forward onto the sitting bones until the chest faces forward.
 */
export function floorSitUp(o: FloorSitUpOptions) {
  const kg = o.kg ?? 0;
  const held = o.arms === "chest-weight" ? heldPlate(kg) : undefined;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: kg,
    loadUnit: "total",
    machines: anchor,
    setup(body) {
      const lie = {
        "root.y": 0.08,
        "root.pitch": -90,
        "hip.flex": 52,
        "hip.abd": 5,
        "knee.flex": 95,
        "ankle.dorsi": 8,
        "lumbar.flex": -3,
        "thoracic.flex": 0,
        "neck.flex": 2,
        ...ARM_HINTS[o.arms],
      };
      const blades = floorRest(body, both("blade"), 40);
      const head = headDown(body, o.arms);
      const seat = floorRest(body, both("glute"), 40);
      const arm = curlArmPlan(body, o.arms, held);
      // Arms or a plate held out in front of the chest need the thighs lower at the top, or the two meet.
      const inFront = o.arms === "shoulders" || o.arms === "chest-weight";
      const hipPath = inFront
        ? { rate: 0.3, window: [52, 60] as [number, number], top: [60, 72] as [number, number] }
        : { rate: 0.5, window: [58, 68] as [number, number], top: [66, 95] as [number, number] };
      const contacts: Contact[] = [
        { kind: "rest", anchors: PELVIS },
        blades.contact,
        head.contact,
        footContact("L"),
        footContact("R"),
        { kind: "hold", anchors: both("instep"), normal: [0, -1, 0] },
        ...(o.arms === "floor" ? SIDES.map((side) => palmContact(side, { slip: "free" })) : []),
      ];
      const required: RequiredContact[] = [
        ...SIDES.map((side): RequiredContact => ({ label: `${sideName(side)} heel`, anchor: `heel_${side}`, surfaceY: 0 })),
        ...(o.arms === "floor" ? SIDES.map((side): RequiredContact => ({ label: `${sideName(side)} palm`, anchor: `palm_${side}`, surfaceY: 0, allowSlide: true })) : []),
      ];
      const checks: FormCheck[] = [
        {
          id: "whole-back-up",
          label: "The whole back leaves the floor",
          cue: o.cues.whole,
          evaluate: ({ frames, bottom }) => {
            const up = anchorPoint(body, frames[bottom], "upperBack").y * 100;
            const low = anchorPoint(body, frames[bottom], "lowBack").y * 100;
            return { pass: up >= 30 && low >= 5, measured: `upper back ${up.toFixed(0)} cm and lower back ${low.toFixed(0)} cm off the floor at the top` };
          },
        },
        checkSpineCurls(o.cues.rounds, 55),
        {
          id: "chest-forward",
          label: "Chest faces forward at the top",
          cue: o.cues.chest,
          evaluate: ({ frames, bottom }) => {
            const off = Math.abs(90 - thoraxUp(body, frames[bottom]));
            return { pass: off <= 20, measured: `thorax ${off.toFixed(0)}° off vertical at the top` };
          },
        },
        {
          id: "feet-hooked",
          label: "Soles flat, insteps under the anchor",
          cue: o.cues.feet,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) =>
                Math.max(
                  ...SIDES.flatMap((side) => [
                    Math.abs(anchorPoint(body, frame, `heel_${side}`).y),
                    Math.abs(anchorPoint(body, frame, `ballIn_${side}`).y),
                    Math.abs(ROLLER_BOTTOM - anchorPoint(body, frame, `instep_${side}`).y),
                  ]),
                ) * 100,
              2,
              " cm off the floor or the roller",
            ),
        },
        {
          id: "pelvis-rolls",
          label: "The pelvis rolls on the floor rather than lifting",
          cue: o.cues.whole,
          evaluate: (context) => everyFrame(context, (frame) => lowestOf(body, frame, PELVIS) * 100, 1, " cm of the pelvis off the floor"),
        },
        ...(o.cues.neck ? [checkJointStill("neck-still", "Neck stays near neutral", o.cues.neck, "neck.flex", 10)] : []),
        checkControlledLowering(o.cues.lowering, "toEnd"),
        ...curlArmChecks(o.arms, o.cues.arms, held),
      ];
      return {
        hints: {
          start: lie,
          end: { ...lie, "root.y": 0.12, "root.pitch": -62, "hip.flex": 80, "lumbar.flex": 40, "thoracic.flex": 30, "neck.flex": (o.neck[0] + o.neck[1]) / 2 },
        },
        goals: [
          ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.08, 0, 200),
          ...SIDES.flatMap((side) => [
            // The insteps press up under the rollers and the soles stay flat: the anchor holds the feet down.
            within(({ frame }) => ROLLER_BOTTOM - anchorPoint(body, frame, `instep_${side}`).y, 0, 0.015, 300),
            angleWithin(body, `knee_${side}.flex`, 88, 102, 40),
            angleWithin(body, `hip_${side}.abd`, 2, 10, 40),
            angleWithin(body, `hip_${side}.rot`, -6, 6, 40),
          ]),
          // The pelvis rolls on its skin, buttocks to sitting bones, without lifting or sinking.
          ...PELVIS.map((a) => keepAbove(body, a, -0.006, 200)),
          within(({ frame }) => lowestOf(body, frame, PELVIS), -0.006, 0.002, 200),
          ...offFloor(body, [...both("calf"), ...both("heelBack"), "lowBack", "beltBack"], -0.006, 40),
          ...curlArms(body, o.arms, held),
          ...neckSquare(body),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 45, 100, 40)),
          angleWithin(body, "neck.flex", o.neck[0], o.neck[1], 40),
          angleWithin(body, "lumbar.flex", -6, 45, 40),
          angleWithin(body, "thoracic.flex", -4, 33, 40),
          ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.bend`, -2, 2, 40), angleWithin(body, `${level}.twist`, -2, 2, 40)]),
          mirrored(body, 40),
          // The middle back curls with the lower back, all the way up and down.
          within(({ angles }) => deg(angles["thoracic.flex"]) - 0.72 * deg(angles["lumbar.flex"]), -3, 3, 3),
          // The hips flex as the lower back curls, at a fixed share of its rate: left alone, the pelvis tipped back
          // early in the curl and forward late, a rock the rep never asks for.
          within(({ angles }) => (deg(angles["hip_L.flex"]) + deg(angles["hip_R.flex"])) / 2 - hipPath.rate * deg(angles["lumbar.flex"]), ...hipPath.window, 3),
        ],
        effort: true,
        keyGoals: {
          // Lying flat: the buttocks and the small of the back down, the pelvis not yet rolled.
          start: [...blades.goals, ...head.goals, ...seat.goals, angleWithin(body, "lumbar.flex", -6, 0, 40), angleWithin(body, "thoracic.flex", -4, 4, 40)],
          end: [
            angleWithin(body, "lumbar.flex", 38, 45, 100),
            angleWithin(body, "thoracic.flex", 26, 33, 100),
            within(({ frame }) => thoraxUp(body, frame), 76, 100, 4),
            ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, ...hipPath.top, 40)),
          ],
        },
        // The feet stay hooked where they are; the arms that ride on the trunk hold their place on it.
        steady: [...heldOnFloor(body, both("heel")), ...arm.steady],
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => anchorPoint(body, frame, "chestFront").y,
        ground: "heel_L",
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
        cameraHint: { view: "Side", azimuthDeg: -75, elevationDeg: 15 },
        waivers: [
          ...(o.armsMove ? (["drift", "reversal"] as const).map((rule) => ({ rule, reason: `The arms move with the trunk on purpose: "${o.armsMove}"` })) : []),
          ...curlArmWaivers(o.arms),
        ],
      };
    },
  });
}
