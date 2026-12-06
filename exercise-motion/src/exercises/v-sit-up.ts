import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { Contact, FormCheck } from "../exercise";
import { deg } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, within } from "../solver";
import { both, checkSpineCurls, floorRest, heldIn, neckSquare, offFloor } from "./_g01-curl-common";
import { overFloorBase } from "./_g01-floor-balance";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** The skin a reclined body balances on, from the buttocks to the sitting bones. */
const PELVIS = ["glute_L", "glute_R", "gluteLow_L", "gluteLow_R", "seat"];
const BACK = ["blade_L", "blade_R", "skullBack"];
/** The legs lie on the heels; the calf anchor sits about 2 cm above the shank's lowest skin, so it only clears the floor. */
const LEGS = ["heelBack_L", "heelBack_R"];
const HANDS = ["handBack_L", "handBack_R"];

const lowest = (body: Body, frame: Frame, anchors: string[]) => Math.min(...anchors.map((a) => anchorPoint(body, frame, a).y));
/** How far a line from the hip joints to `to` rises off the floor, in degrees. */
function riseOf(body: Body, frame: Frame, from: string, to: string) {
  const a = anchorPoint(body, frame, from);
  const b = frame.pos[body.index[to]];
  return deg(Math.atan2(b.y - a.y, Math.abs(b.z - a.z)));
}

const checks = (body: Body): FormCheck[] => [
  {
    id: "hands-to-feet",
    label: "Hands reach the feet",
    cue: "While only allowing your knees to bend mildly, lift both legs up simultaneously with your torso as you crunch up to touch your feet with your hands.",
    evaluate: ({ frames, bottom }) => {
      const gap = Math.max(...SIDES.map((side) => anchorPoint(body, frames[bottom], `fingertips_${side}`).distanceTo(anchorPoint(body, frames[bottom], `ankleCuff_${side}`)))) * 100;
      return { pass: gap <= 10, measured: `fingertips ${gap.toFixed(0)} cm from the ankles at the top` };
    },
  },
  {
    id: "only-buttocks-down",
    label: "Only the buttocks on the floor at the top",
    cue: "Lift the entirety of your back off the ground, resulting in only your buttocks contacting the ground at the top of the movement.",
    evaluate: ({ frames, bottom }) => {
      const back = anchorPoint(body, frames[bottom], "upperBack").y * 100;
      const heels = lowest(body, frames[bottom], both("heel")) * 100;
      return { pass: back >= 25 && heels >= 30, measured: `upper back ${back.toFixed(0)} cm and heels ${heels.toFixed(0)} cm off the floor at the top` };
    },
  },
  {
    id: "knees-mostly-straight",
    label: "Knees bend only mildly",
    cue: "Keep your elbows straight and your knees as close to straight as your hamstring flexibility permits.",
    evaluate: (context) => everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => deg(a[`knee_${side}.flex`]))), 20, "° of knee bend"),
  },
  {
    id: "elbows-straight",
    label: "Elbows straight",
    cue: "Keep your elbows straight and your knees as close to straight as your hamstring flexibility permits.",
    evaluate: (context) => everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => deg(a[`elbow_${side}.flex`]))), 12, "° of elbow bend"),
  },
  checkSpineCurls("Rather than trying to keep your back flat, you should intentionally curl your spine to train your abs dynamically.", 45),
  {
    id: "neck-neutral",
    label: "Neck near neutral",
    cue: "Keep your neck near a neutral position throughout the exercise, like when you are normally standing upright and looking straight ahead.",
    evaluate: (context) => everyFrame(context, (_frame, a) => Math.abs(deg(a["neck.flex"])), 12, "° of neck bend"),
  },
  {
    id: "land-together",
    label: "Upper back and heels land together",
    cue: "Fluidly lower your legs and torso at the same rate, resulting in your upper back contacting the ground at the same time as your heels.",
    evaluate: ({ frames, bottom }) => {
      const land = (anchors: string[]) => {
        for (let f = bottom; f < frames.length; f++) if (lowest(body, frames[f], anchors) < 0.015) return f;
        return frames.length;
      };
      const gap = Math.abs(land(both("blade")) - land(both("heelBack")));
      return { pass: gap <= 4, measured: `upper back and heels land ${gap} frames apart` };
    },
  },
  checkControlledLowering("Reverse the movement in a controlled manner by lowering your legs and torso at the same time.", "toEnd"),
];

export const spec = composeExercise({
  id: "v-sit-up",
  catalogId: "1a45c6f170d880d7ba9aef42c91bf024",
  name: "V Sit-Up",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const flat = {
      "root.y": 0.08,
      "root.pitch": -90,
      "hip.flex": 0,
      "hip.abd": 0,
      "knee.flex": 3,
      "ankle.dorsi": -20,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 2,
      "shoulder.elev": 168,
      "shoulder.plane": 90,
      "shoulder.twist": 0,
      "elbow.flex": 3,
      "forearm.pron": -80,
    };
    const v = {
      ...flat,
      "root.y": 0.12,
      "root.pitch": -35,
      "hip.flex": 75,
      "knee.flex": 12,
      "lumbar.flex": 30,
      "thoracic.flex": 25,
      "shoulder.elev": 95,
    };
    const pelvis = floorRest(body, PELVIS, 0);
    const back = floorRest(body, BACK, 40);
    const legs = floorRest(body, LEGS, 30);
    const contacts: Contact[] = [pelvis.contact, back.contact, legs.contact];
    return {
      hints: { start: flat, end: v },
      goals: [
        // The pelvis rolls on its skin, buttocks to sitting bones, without lifting off or sinking in.
        ...offFloor(body, [...PELVIS, ...BACK, ...LEGS, ...HANDS, "lowBack", ...both("thighBackMid")], -0.006, 200),
        // The upper arms. skin sits lower than their anchors.
        ...offFloor(body, ["elbowTip", "upperArmBackHigh", "upperArmBack", "upperArmOuter", "upperArmInner", "upperArmFront"].flatMap(both), 0.015, 200),
        // "Lower your legs and torso at the same rate": the heels and the upper back rise and fall together.
        within(({ frame }) => 0.6 * lowest(body, frame, both("heelBack")) - anchorPoint(body, frame, "upperBack").y, -0.03, 0.03, 100),
        within(({ frame }) => Math.min(lowest(body, frame, both("heelBack")), 0.06) - Math.min(lowest(body, frame, both("blade")), 0.06), -0.012, 0.012, 200),
        within(({ frame }) => lowest(body, frame, PELVIS), -0.006, 0.002, 200),
        ...offFloor(body, both("calf"), 0.018, 200),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 2, 12, 40),
          angleWithin(body, `elbow_${side}.flex`, 0, 8, 40),
          angleWithin(body, `wrist_${side}.flex`, -20, 20, 40),
          angleWithin(body, `hip_${side}.abd`, -1, 2, 40),
          angleWithin(body, `hip_${side}.rot`, -6, 6, 40),
          angleWithin(body, `shoulder_${side}.plane`, 75, 100, 40),
        ]),
        angleWithin(body, "neck.flex", 0, 6, 40),
        ...neckSquare(body),
        // Square to the floor: the pelvis rolls forward onto the sitting bones, never to a side.
        within(({ frame }) => new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]).y, -0.02, 0.02, 200),
        ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.bend`, -2, 2, 40), angleWithin(body, `${level}.twist`, -2, 2, 40)]),
        mirrored(body, 40),
      ],
      effort: true,
      steady: SIDES.flatMap((side) => heldIn(body, "thoracic", [`shoulder_${side}`])),
      keyGoals: {
        start: [
          ...back.goals,
          ...legs.goals,
          // The arms reach overhead just off the floor: lying on it, the shoulders' skin sinks past what it gives.
          ...offFloor(body, HANDS, 0.01, 60),
          ...floorRest(body, both("glute"), 40).goals,
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -4, 4, 40)),
          ...SIDES.map((side) => angleWithin(body, `shoulder_${side}.elev`, 155, 165, 40)),
          angleWithin(body, "lumbar.flex", -4, 4, 40),
          angleWithin(body, "thoracic.flex", -4, 4, 40),
        ],
        end: [
          angleWithin(body, "lumbar.flex", 24, 36, 40),
          angleWithin(body, "thoracic.flex", 20, 30, 40),
          within(({ frame }) => riseOf(body, frame, "seat", "neck"), 45, 62, 3),
          // Balanced on the buttocks alone; held only at the top, where what touches the floor no longer changes.
          overFloorBase(body, PELVIS),
          // The fingertips reach to the ankles from above, clear of the shins.
          ...SIDES.map((side) => within(({ frame }) => anchorPoint(body, frame, `fingertips_${side}`).y - anchorPoint(body, frame, `ankleCuff_${side}`).y, 0.03, 0.12, 200)),
          ...SIDES.map((side) => within(({ frame }) => anchorPoint(body, frame, `fingertips_${side}`).distanceTo(anchorPoint(body, frame, `ankleCuff_${side}`)), 0.05, 0.09, 300)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      progress: (frame) => anchorPoint(body, frame, "upperBack").y + lowest(body, frame, both("heel")),
      ground: "seat",
      loads: [],
      support: { kind: "planted", contacts },
      required: [],
      grips: { L: "open", R: "open" },
      phaseLabels: ["V up", "Top", "Lower", "Floor"],
      checks: checks(body),
      cameraHint: { view: "Side", azimuthDeg: -75, elevationDeg: 12 },
    };
  },
});
