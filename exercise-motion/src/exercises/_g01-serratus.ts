import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { footContact, palmContact, type Contact, type FormCheck, type RequiredContact } from "../exercise";
import { plyoBoxMachine } from "../machines";
import { checkAnchorTravel, checkNeutralNeck, plantBothToes, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, keepAbove, mirrored, palmFlatOn, pin, restOnPlane, within, type Goal } from "../solver";
import { angleEveryFrame, bothWithinAt, hipOffLine, onFloorCheck, straightLineCheck } from "./_g01-p3";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** Where the hands (or forearms) rest: the floor, or the top of a plyo box for the incline version. */
export type SerratusSupport = "hands" | "forearms" | "box";

/** "mildly outside shoulder width": palm centres a few centimetres outside the shoulder joints (x ±0.19). */
const HAND_X = 0.23;
/** Elbows "stacked underneath your shoulders" on the forearms. */
const ELBOW_X = 0.19;
/** Feet "approximately hip-width apart". */
const FOOT_X = 0.1;
/**
 * The catalog's flat bench is 0.30 m wide, too narrow for hands "mildly outside shoulder width"; the plyo box, which
 * the catalog names too, is 0.76 m wide on its 0.51 m face, close to the bench's 0.46 m height.
 */
const BOX = plyoBoxMachine({ height: 0.51, pos: [0, 0, 0.6] });
const BOX_TOP = BOX.surfaces!.top;
const BOX_EDGE_Z = BOX.surfaces!.back.origin[2];

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();

const RETRACT = "allow your blades to move fully back together";
const PROTRACT = "Push the ground away from you by spreading your shoulder blades apart as far as you can";
const LINE = "This should allow you to draw a straight line from your legs through your hips to your torso.";
const NECK = "Keep your neck near a neutral position, as you would normally do when standing upright, which should direct your gaze to the ground slightly out in front of you.";
const CHEST = "this will lift your chest up a little higher above the ground, but it is a fairly small amplitude of motion.";
const LOWER = "You do not have to perform the lowering phase with an extremely slow tempo, but you should actively control the descent.";

interface Placement {
  hint: Record<string, number>;
  footZ: number;
  goals: (body: Body) => Goal[];
  contacts: Contact[];
  required: RequiredContact[];
  checks: FormCheck[];
}

/** How far the line from one joint to another leans off plumb, in degrees. */
function offPlumb(body: Body, frame: Frame, from: string, to: string) {
  const a = frame.pos[body.index[from]];
  const b = frame.pos[body.index[to]];
  return (Math.acos(Math.min(1, (a.y - b.y) / a.distanceTo(b))) * 180) / Math.PI;
}

/** "your elbows should be stacked underneath your shoulders with your arms pointing straight down toward the ground" */
const armsPlumb = (body: Body, to: string, weight = 6): Goal[] =>
  SIDES.map((side) => within(({ frame }) => offPlumb(body, frame, `shoulder_${side}`, `${to}_${side}`), 0, 6, weight));

/**
 * The palm's anchors sit this far above the floor: with the wrist bent back 70° or more the drawn heel of the hand
 * dips about a centimetre below them.
 */
const PALM_LIFT = -0.004;
const fingers = (side: Side) => new Vector3(sideSign(side) * 0.15, 0, 1).normalize();

function onHands(): Placement {
  const handZ = 0.25;
  return {
    hint: {
      ...POSTURE_HINTS.pronePlank,
      "root.y": 0.46,
      "root.z": -0.25,
      "root.pitch": 70,
      "hip.flex": 0,
      "hip.abd": 2,
      "knee.flex": 3,
      "ankle.dorsi": 12,
      "toes.ext": 52,
      "neck.flex": 2,
      "clavicle.elev": 6,
      "shoulder.elev": 72,
      "shoulder.plane": 85,
      "elbow.flex": 3,
      "forearm.pron": 50,
      "wrist.flex": -74,
      "wrist.dev": -10,
    },
    footZ: handZ - 1.33,
    goals: (body) => [
      ...SIDES.flatMap((side) => braceHandOnSurface(body, side, 0, new Vector3(sideSign(side) * HAND_X, 0, handZ), fingers(side), 100, PALM_LIFT)),
      ...SIDES.map((side) => angleWithin(body, `wrist_${side}.dev`, -15, 5, 30)),
      ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 5, 60)),
      ...armsPlumb(body, "wrist"),
    ],
    contacts: SIDES.map((side) => palmContact(side)),
    required: SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} palm`, anchor: `palm_${side}`, surfaceY: 0 })),
    checks: [angleEveryFrame("elbows-straight", "Elbows stay straight", "while keeping your elbows straight", "elbow.flex", 8)],
  };
}

function onBox(): Placement {
  const handZ = BOX_EDGE_Z + 0.05;
  const surface = { ...BOX_TOP };
  return {
    hint: {
      ...POSTURE_HINTS.pronePlank,
      "root.y": 0.72,
      "root.z": -0.5,
      "root.pitch": 52,
      "hip.flex": 0,
      "hip.abd": 2,
      "knee.flex": 3,
      "ankle.dorsi": 12,
      "toes.ext": 45,
      "neck.flex": 2,
      "shoulder.elev": 88,
      "shoulder.plane": 85,
      "elbow.flex": 3,
      "forearm.pron": 70,
      "wrist.flex": -70,
    },
    footZ: -1.12,
    goals: (body) => [
      ...SIDES.flatMap((side) => braceHandOnSurface(body, side, surface, new Vector3(sideSign(side) * HAND_X, BOX_TOP.origin[1], handZ), fingers(side), 100)),
      ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 5, 60)),
      ...SIDES.map((side) => angleWithin(body, `shoulder_${side}.elev`, 84, 96, 20)),
    ],
    contacts: SIDES.map((side) => palmContact(side)),
    required: SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} palm`, anchor: `palm_${side}`, part: "plyo-box.box" })),
    checks: [
      angleEveryFrame("elbows-straight", "Elbows stay straight", "while keeping your elbows straight", "elbow.flex", 8),
      {
        id: "arms-square",
        label: "Arms about square to the torso",
        cue: "walk your feet back until your hips and knees are straightened as your arms form approximately 90-degree angles with your torso.",
        evaluate: ({ angles, top }) => {
          const values = SIDES.map((side) => (angles[top][`shoulder_${side}.elev`] * 180) / Math.PI);
          return { pass: values.every((v) => v >= 75 && v <= 105), measured: `shoulders ${values.map((v) => v.toFixed(0)).join("° and ")}° at the start` };
        },
      },
    ],
  };
}

function onForearms(): Placement {
  const elbowZ = 0.12;
  return {
    hint: {
      ...POSTURE_HINTS.pronePlank,
      "root.y": 0.3,
      "root.z": -0.4,
      "root.pitch": 79,
      "hip.flex": 0,
      "hip.abd": 2,
      "knee.flex": 3,
      "ankle.dorsi": 12,
      "toes.ext": 55,
      "neck.flex": 2,
      "shoulder.elev": 80,
      "shoulder.plane": 88,
      "elbow.flex": 90,
      "forearm.pron": 85,
      "wrist.flex": 0,
    },
    footZ: elbowZ - 1.38,
    goals: (body) =>
      SIDES.flatMap((side) => [
        restOnPlane(body, `forearmProx_${side}`, FLOOR, UP, 60, 0.004),
        pin(body, `forearmProx_${side}`, () => new Vector3(sideSign(side) * ELBOW_X, 0, elbowZ + 0.05), 40, "xz"),
        ...palmFlatOn(body, side, 0, new Vector3(0, 0, 1), 40),
        pin(body, `palm_${side}`, () => new Vector3(sideSign(side) * (ELBOW_X - 0.02), 0, elbowZ + 0.27), 40, "xz"),
        within(({ frame }) => offPlumb(body, frame, `shoulder_${side}`, `elbow_${side}`), 0, 6, 6),
        keepAbove(body, `forearmFront_${side}`, -0.006, 60),
        keepAbove(body, `forearmBack_${side}`, -0.006, 60),
        angleWithin(body, `elbow_${side}.flex`, 75, 100, 30),
        angleWithin(body, `wrist_${side}.flex`, -6, 6, 40),
      ]),
    contacts: SIDES.flatMap((side) => [{ kind: "rest" as const, anchors: [`forearmProx_${side}`] }, palmContact(side)]),
    required: SIDES.flatMap((side) => [
      { label: `${side === "L" ? "Left" : "Right"} forearm`, anchor: `forearmProx_${side}`, surfaceY: 0 },
      { label: `${side === "L" ? "Left" : "Right"} palm`, anchor: `palm_${side}`, surfaceY: 0 },
    ]),
    checks: [
      onFloorCheck(
        "forearms-down",
        "Elbows and forearms stay on the floor",
        "while keeping your elbows and forearms on the ground.",
        SIDES.flatMap((side) => [`forearmProx_${side}`, `palm_${side}`]),
      ),
    ],
  };
}

export function serratusPlank(config: { id: string; catalogId: string; name: string; support: SerratusSupport }) {
  const place = config.support === "hands" ? onHands() : config.support === "box" ? onBox() : onForearms();
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    machines: config.support === "box" ? BOX : null,
    setup(body) {
      const retracted = { ...place.hint, "clavicle.prot": -18, "thoracic.flex": 0 };
      const protracted = { ...place.hint, "root.y": place.hint["root.y"] + 0.02, "clavicle.prot": 22, "thoracic.flex": 6 };
      return {
        hints: { start: retracted, end: protracted },
        goals: [
          ...plantBothToes(body, FOOT_X, place.footZ, 0, 70),
          ...place.goals(body),
          ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 2, 6, 30)),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -3, 3, 30)),
          angleWithin(body, "lumbar.flex", -2, 3, 30),
          angleWithin(body, "thoracic.flex", -2, 10, 30),
          within(({ frame }) => hipOffLine(body, frame), 0, 0.015, 300),
          angleWithin(body, "neck.flex", -5, 12, 25),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, -5, 12, 40)),
          keepAbove(body, "chestFront", 0.02, 100),
          mirrored(body, 40),
        ],
        effort: true,
        keyGoals: {
          start: [...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -24, -15, 60)), angleWithin(body, "thoracic.flex", -3, 3, 30)],
          end: [...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 18, 25, 60)), angleWithin(body, "thoracic.flex", 4, 9, 30)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => anchorPoint(body, frame, "chestFront").y,
        ground: "forefoot_L",
        grips: "flat-floor",
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Protract", "Hold", "Return", "Retracted"],
        loads: [],
        support: { kind: "planted", contacts: [...place.contacts, ...SIDES.map((side) => footContact(side, { points: ["ballIn", "ballOut", "forefoot", "toe"] }))] },
        required: [
          ...place.required,
          ...SIDES.flatMap((side) => [
            { label: `${side === "L" ? "Left" : "Right"} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
            { label: `${side === "L" ? "Left" : "Right"} toes`, anchor: `toe_${side}`, surfaceY: 0 },
          ]),
        ],
        checks: [
          bothWithinAt("full-protraction", "Shoulder blades spread as far as they go", PROTRACT, "clavicle.prot", "peak", 15, 30),
          bothWithinAt("full-retraction", "Shoulder blades come back together", RETRACT, "clavicle.prot", "start", -30, -10),
          checkAnchorTravel("chest-rises", "Chest rises a little", CHEST, "chestFront", "y", 0.02),
          straightLineCheck(LINE),
          checkNeutralNeck(NECK),
          checkControlledLowering(LOWER, "toEnd"),
          ...place.checks,
        ],
        cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 22, zoom: 1.1 },
      };
    },
  });
}
