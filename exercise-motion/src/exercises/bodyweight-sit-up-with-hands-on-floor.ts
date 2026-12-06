import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { footAnchorMachine } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, capsulesInWorld, lockAngle, mirrored, newCapsules, restOnPlane, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const STANCE_X = 0.1;
const HEEL_Z = 0.5;
/** The rollers sit over the insteps, where the tops of the feet hook under them. */
const ANCHOR_Z = HEEL_Z + 0.15;
const machine = footAnchorMachine({ pos: [0, 0, ANCHOR_Z] });
const roller = machine.surfaces!.roller_L;
const rollerBottom = new Vector3(0, roller.origin[1], 0);
const floor = new Vector3(0, 0, 0);
const up = new Vector3(0, 1, 0);

/** Keeps every body capsule above the floor, by a few millimetres. */
function offFloor(body: Body, weight: number): Goal {
  const capsules = newCapsules(body);
  return ({ frame, push }) => {
    capsulesInWorld(body, frame, capsules);
    body.colliders.forEach((c, i) => push(weight * Math.min(0, Math.min(capsules.a[i].y - c.ra, capsules.b[i].y - c.rb) + 0.004)));
  };
}

/** How far the thorax leans back off vertical, in degrees. */
function thoraxBack(body: Body, frame: Frame): number {
  const spine = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-spine.z, spine.y));
}

const spineFlex = (a: Record<string, number>) => deg(a["lumbar.flex"] + a["thoracic.flex"]);

const checks: FormCheck[] = [
  {
    id: "whole-back-up",
    label: "The whole back leaves the floor",
    cue: "Given that this is a sit-up rather than a crunch, you will lift the entirety of your back off the ground.",
    evaluate: ({ body, frames, bottom }) => {
      const lifted = anchorPoint(body, frames[bottom], "upperBack").y;
      return { pass: lifted >= 0.1, measured: `upper back ${(lifted * 100).toFixed(0)} cm off the floor at the top` };
    },
  },
  {
    id: "back-rounds",
    label: "The back rounds as it lifts",
    cue: "To train your abdominal muscles dynamically, your back should progressively round rather than remain in a flat position (which could occur if you predominantly lift your torso up through your hip flexor muscles).",
    evaluate: ({ angles, top, bottom }) => {
      const curl = spineFlex(angles[bottom]) - spineFlex(angles[top]);
      return { pass: curl >= 45, measured: `back rounds ${curl.toFixed(0)}° from the floor to the top` };
    },
  },
  {
    id: "chest-forward",
    label: "Chest faces forward at the top",
    cue: "At the end of the lifting phase, your chest should be facing forward.",
    evaluate: ({ body, frames, bottom }) => {
      const lean = thoraxBack(body, frames[bottom]);
      return { pass: lean <= 20, measured: `thorax ${lean.toFixed(0)}° back off vertical at the top` };
    },
  },
  {
    id: "feet-hooked",
    label: "Soles flat, insteps under the anchor",
    cue: "You optionally can hook the tops of your feet under a sturdy object like a couch (while your soles are still flat on the ground), which is recommended to help stabilize your body during this exercise.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.flatMap((s) => [
              Math.abs(anchorPoint(context.body, frame, `heel_${s}`).y),
              Math.abs(rollerBottom.y - anchorPoint(context.body, frame, `instep_${s}`).y),
            ]),
          ) * 100,
        2,
        " cm off the floor or the roller",
      ),
  },
  {
    id: "hands-on-floor",
    label: "Palms stay on the floor",
    cue: "Allow your hands to slide forward on the ground progressively as your torso lifts up.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(anchorPoint(context.body, frame, `palm_${s}`).y))) * 100, 2, " cm off the floor"),
  },
];

export const spec = composeExercise({
  id: "bodyweight-sit-up-with-hands-on-floor",
  catalogId: "1a35c6f170d880f3b162c9b459eca0c6",
  name: "Bodyweight Sit-Up With Hands On Floor",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: machine,
  setup(body) {
    const lie = {
      ...POSTURE_HINTS.supineFloor,
      "root.z": 0,
      "hip.abd": 4,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 5,
      "shoulder.elev": 12,
      "shoulder.plane": 0,
      "elbow.flex": 5,
      "forearm.pron": 80,
    };
    return {
      hints: {
        start: lie,
        end: {
          ...lie,
          "root.y": 0.14,
          "root.pitch": -60,
          "hip.flex": 80,
          "lumbar.flex": 40,
          "thoracic.flex": 30,
          "neck.flex": 15,
          "shoulder.elev": 30,
        },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.1, 0, 200),
        ...SIDES.flatMap((side) => [
          // The insteps press up under the rollers and the soles stay flat: the anchor holds the feet down as the
          // trunk rises.
          within(({ frame }) => rollerBottom.y - anchorPoint(body, frame, `instep_${side}`).y, 0, 0.02, 300),
          angleWithin(body, `elbow_${side}.flex`, 4, 25, 40),
          restOnPlane(body, `palm_${side}`, floor, up, 200, 0.004),
          within(({ frame }) => (side === "L" ? 1 : -1) * anchorPoint(body, frame, `palm_${side}`).x, 0.22, 0.32, 100),
          angleWithin(body, `knee_${side}.flex`, 88, 100, 60),
          // Feet "approximately hip width apart" with the knees over them rather than falling open.
          angleWithin(body, `hip_${side}.abd`, 0, 8, 40),
          angleWithin(body, `hip_${side}.rot`, -8, 8, 40),
          angleWithin(body, `wrist_${side}.flex`, -50, 5, 20),
        ]),
        offFloor(body, 200),
        // The pelvis stays down: it rolls forward onto the sitting bones, it doesn't bridge.
        within(({ frame }) => Math.min(anchorPoint(body, frame, "sacrum").y, anchorPoint(body, frame, "pelvisBottom").y), 0, 0.015, 300),
        lockAngle(body, "lumbar.bend", 0, 30),
        lockAngle(body, "thoracic.bend", 0, 30),
        mirrored(body, 60),
      ],
      effort: true,
      keyGoals: {
        start: [
          restOnPlane(body, "upperBack", floor, up, 200, 0.004),
          restOnPlane(body, "occiput", floor, up, 100, 0.004),
          restOnPlane(body, "sacrum", floor, up, 200, 0.004),
          ...SIDES.map((side) => angleWithin(body, `wrist_${side}.flex`, -8, 8, 40)),
          angleWithin(body, "lumbar.flex", -6, 2, 60),
          angleWithin(body, "thoracic.flex", -4, 4, 60),
        ],
        end: [
          within(({ frame }) => thoraxBack(body, frame), 5, 18, 6),
          angleWithin(body, "lumbar.flex", 34, 45, 60),
          angleWithin(body, "thoracic.flex", 24, 33, 60),
          angleWithin(body, "neck.flex", 10, 20, 40),
        ],
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "chestFront").y,
      ground: "heel_L",
      loads: [],
      support: {
        kind: "seated",
        contacts: [
          ...SIDES.map((side) => footContact(side)),
          { kind: "hold", anchors: ["instep_L", "instep_R"], normal: [0, -1, 0] },
          { kind: "rest", anchors: ["palm_L", "palm_R"] },
        ],
      },
      required: SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} heel`, anchor: `heel_${side}`, surfaceY: 0 })),
      grips: "flat-floor",
      phaseLabels: ["Curl up", "Top", "Lower", "Floor"],
      checks: [...checks, checkControlledLowering("Reverse the movement by allowing your back to uncurl in a controlled manner as you lower your head and back to the starting position on the ground.", "toEnd")],
      cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 15 },
    };
  },
});
