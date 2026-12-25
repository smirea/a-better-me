import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { Contact, FormCheck, RequiredContact } from "../exercise";
import { deg } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, mirrored, pin, restOnPlane, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Prone shoulder raises (g02 dossier, "Prone shoulder raises"): face down on the floor, the chest, belly, thighs and
 * the tops of the feet down, the head held just off the floor with the chin tucked, and the straight arms set in a
 * letter (I overhead, Y, T out to the sides) and lifted off the floor by the shoulder girdle, the chest staying down.
 * The Blackburn sweeps the lifted arms from the I through the T to the hands together behind the back.
 */

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();
const both = (name: string) => SIDES.map((side) => `${name}_${side}`);

/** The lowest point of a hand's skin, in metres above the floor: its capsules less how far each bounds past the skin. */
export function handLow(body: Body, frame: Frame, side: Side): number {
  let low = Infinity;
  const p = new Vector3();
  for (const c of body.colliders) {
    if (c.region !== `hand_${side}`) continue;
    for (const [end, r] of [[c.a, c.ra], [c.b, c.rb]] as const) {
      p.copy(end).applyQuaternion(frame.rot[c.joint]).add(frame.pos[c.joint]);
      low = Math.min(low, p.y - r + c.slack);
    }
  }
  return low;
}

/** How far the arm, shoulder to wrist, points above the floor's level, in degrees. */
export function armRise(body: Body, frame: Frame, side: Side): number {
  const a = frame.pos[body.index[`shoulder_${side}`]];
  const b = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)));
}

/** The angle between the arm and the trunk's long axis, toward the head, in degrees: 180 is straight overhead. */
export function armFromTrunk(body: Body, frame: Frame, side: Side): number {
  const a = frame.pos[body.index[`shoulder_${side}`]];
  const b = frame.pos[body.index[`wrist_${side}`]];
  const arm = b.clone().sub(a).setY(0).normalize();
  const trunk = frame.pos[body.index.neck].clone().sub(frame.pos[body.index.pelvis]).setY(0).normalize();
  return 180 - deg(Math.acos(Math.max(-1, Math.min(1, arm.dot(trunk)))));
}

/** How far the thumb side of the hand points up, 1 straight up: the hand's +Z (thumb side) in the world. */
export function thumbUp(body: Body, frame: Frame, side: Side): number {
  return new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).y;
}

/** Lying face down: what holds the trunk, legs and head, with the arms left to the exercise. */
export function prone(body: Body) {
  const rests = ["pec_L", "pec_R", "bellyLow", ...both("thighFrontMid"), ...both("toesTop")];
  const goals: Goal[] = [
    ...["pec_L", "pec_R", "bellyLow"].map((anchor) => restOnPlane(body, anchor, FLOOR, UP, 120, 0.005)),
    ...both("thighFrontMid").map((anchor) => restOnPlane(body, anchor, FLOOR, UP, 60, 0.004)),
    ...both("toesTop").map((anchor) => restOnPlane(body, anchor, FLOOR, UP, 40, 0.003)),
    ...[...both("kneecap"), ...both("forefootTop"), "bellyFront"].map((anchor) => keepAbove(body, anchor, 0, 35)),
    // "your head lifted slightly off the ground ... a tucked chin position with your face directed toward the ground".
    ...["brow", "nose"].map((anchor) => within(({ frame }) => anchorPoint(body, frame, anchor).y, 0.015, 0.045, 60)),
    angleWithin(body, "neck.flex", -5, 10, 40),
    angleWithin(body, "neck.bend", -2, 2, 60),
    angleWithin(body, "neck.twist", -2, 2, 60),
    ...SIDES.flatMap((side) => [
      angleWithin(body, `knee_${side}.flex`, 2, 10, 40),
      angleWithin(body, `hip_${side}.flex`, -5, 5, 40),
      angleWithin(body, `hip_${side}.abd`, 3, 8, 40),
      angleWithin(body, `hip_${side}.rot`, -3, 3, 40),
      angleWithin(body, `ankle_${side}.inv`, -3, 3, 40),
    ]),
    // "keeping your chest in contact with the ground": the trunk lies flat, the shoulder girdle alone lifts the arms.
    angleWithin(body, "lumbar.flex", -4, 4, 60),
    angleWithin(body, "thoracic.flex", -4, 4, 60),
    ...["lumbar", "thoracic"].flatMap((level) => ["twist", "bend"].map((dof) => angleWithin(body, `${level}.${dof}`, -2, 2, 60))),
  ];
  const contacts: Contact[] = [{ kind: "rest", anchors: rests }];
  const required: RequiredContact[] = [
    { label: "Chest on the floor", anchor: "pec_L", surfaceY: 0 },
    { label: "Chest on the floor (right)", anchor: "pec_R", surfaceY: 0 },
    { label: "Belly on the floor", anchor: "bellyLow", surfaceY: 0 },
    ...SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} thigh on the floor`, anchor: `thighFrontMid_${side}`, surfaceY: 0 })),
  ];
  const hints: PoseHints = {
    "root.x": 0,
    "root.y": 0.12,
    "root.z": 0,
    "root.pitch": 90,
    "neck.flex": 2,
    "hip.flex": 0,
    "hip.abd": 5,
    "knee.flex": 6,
    "ankle.dorsi": -45,
    "elbow.flex": 2,
  };
  return { goals, contacts, required, hints };
}

/** A letter the arms hold through the rep: elevation from the trunk, start and end plane, and the arm's turn. */
export interface Letter {
  name: "I" | "Y" | "T";
  /** `shoulder.elev` window held through the rep, degrees. */
  elev: [number, number];
  /** Angle from the trunk's long axis the arms hold, degrees (180 overhead, 90 out to the sides), for the check. */
  fromTrunk: [number, number];
  /** `shoulder.twist` and `forearm.pron` windows: together they turn the thumbs up. */
  twist: [number, number];
  pron: [number, number];
  hint: PoseHints;
}

export const LETTERS: Record<Letter["name"], Letter> = {
  I: { name: "I", elev: [160, 180], fromTrunk: [165, 180], twist: [-15, 15], pron: [-10, 10], hint: { "shoulder.elev": 168, "shoulder.plane": 90, "shoulder.twist": 0, "forearm.pron": 0 } },
  Y: { name: "Y", elev: [120, 140], fromTrunk: [120, 140], twist: [-80, -50], pron: [-85, -60], hint: { "shoulder.elev": 130, "shoulder.plane": 12, "shoulder.twist": -65, "forearm.pron": -75 } },
  T: { name: "T", elev: [82, 98], fromTrunk: [80, 100], twist: [-87, -83], pron: [-82, -70], hint: { "shoulder.elev": 90, "shoulder.plane": 12, "shoulder.twist": -85, "forearm.pron": -78 } },
};

const cues = {
  chest: "If you notice your chest lifting up off the ground during this movement, that indicates that you most likely are dynamically extending your lumbar spine, which can occur as a compensation pattern instead of lifting your arm only with your shoulder girdle muscles.",
  head: "Lie down with your abdomen contacting the ground (i.e., in the prone position) and your head lifted slightly off the ground as you maintain a tucked chin position with your face directed toward the ground.",
  lower: "Reverse the motion by lowering your arms in a controlled manner until your hands lightly contact the ground.",
};

function proneChecks(): FormCheck[] {
  return [
    {
      id: "chest-down",
      label: "Chest stays on the floor",
      cue: cues.chest,
      evaluate: (context) => everyFrame(context, (frame) => Math.max(...["pec_L", "pec_R"].map((a) => anchorPoint(context.body, frame, a).y)) * 100, 1.5, " cm chest off the floor"),
    },
    {
      id: "back-still",
      label: "Lower back doesn't arch",
      cue: cues.chest,
      evaluate: ({ angles }) => {
        const flex = angles.map((a) => deg(a["lumbar.flex"]));
        const range = Math.max(...flex) - Math.min(...flex);
        return { pass: range <= 5, measured: `lumbar flexion moves ${range.toFixed(1)}° over the rep` };
      },
    },
    {
      id: "head-up",
      label: "Head just off the floor, chin tucked",
      cue: cues.head,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame, a) => {
            const face = Math.min(...["brow", "nose"].map((anchor) => anchorPoint(context.body, frame, anchor).y)) * 100;
            return Math.max(1 - face, face - 5, Math.abs(deg(a["neck.flex"]) - 2.5) - 7.5);
          },
          0,
          " (face outside 1-5 cm or neck outside -5..10°)",
        ),
    },
  ];
}

export interface ProneRaiseOptions {
  id: string;
  catalogId: string;
  name: string;
  letter: Letter;
  checks: FormCheck[];
}

/** I, Y and T raises: the arms lift from resting on the floor to as high as the shoulder girdle takes them. */
export function proneRaise(o: ProneRaiseOptions) {
  const { letter } = o;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: "bilateral",
    setup(body) {
      const lying = prone(body);
      const down: PoseHints = { ...lying.hints, ...letter.hint, "elbow.flex": 2 };
      const up: PoseHints = { ...down, "clavicle.elev": 10, "clavicle.prot": -15 };
      return {
        hints: { start: down, end: up },
        goals: [
          ...lying.goals,
          ...SIDES.flatMap((side) => [
            angleWithin(body, `elbow_${side}.flex`, 0, 5, 60),
            angleWithin(body, `shoulder_${side}.elev`, letter.elev[0], letter.elev[1], 40),
            angleWithin(body, `shoulder_${side}.twist`, letter.twist[0], letter.twist[1], 20),
            angleWithin(body, `forearm_${side}.pron`, letter.pron[0], letter.pron[1], 30),
            // Left to the twist window alone, the hands lay palm down; the thumbs are what the catalog names.
            within(({ frame }) => thumbUp(body, frame, side), 0.9, 1, 150),
            angleWithin(body, `wrist_${side}.flex`, -10, 10, 40),
            angleWithin(body, `wrist_${side}.dev`, -8, 8, 40),
            // The letter: the arm's angle from the trunk stays in its band, seen from above.
            within(({ frame }) => armFromTrunk(body, frame, side), letter.fromTrunk[0] + 3, letter.fromTrunk[1] - 3, 40),
            within(({ frame }) => handLow(body, frame, side), -0.002, 1, 200),
            ...(letter.name === "I" ? [within(({ frame }) => sideSign(side) * frame.pos[body.index[`wrist_${side}`]].x, 0.17, 0.25, 100)] : []),
          ]),
          mirrored(body, 60),
        ],
        effort: true,
        keyGoals: {
          // "until your hands lightly contact the ground".
          // The T's hands lie on their little-finger edge, whose drawn skin sits lower than the capsules say.
          start: SIDES.map((side) => within(({ frame }) => handLow(body, frame, side), letter.name === "T" ? 0.005 : 0, letter.name === "T" ? 0.009 : 0.004, 300)),
          // "through your available shoulder range of motion ... Most people will not be able to lift their arms particularly high".
          end: SIDES.map((side) => within(({ frame }) => handLow(body, frame, side), 0.07, 0.12, 200)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => frame.pos[body.index.wrist_L].y,
        ground: "pec_L",
        grips: { L: "open", R: "open" },
        loads: [],
        support: { kind: "planted", contacts: lying.contacts, passive: ["lumbar", "thoracic"] },
        required: lying.required,
        phaseLabels: ["Lift", "Top", "Lower", "Bottom"],
        checks: [...proneChecks(), ...letterChecks(letter), ...o.checks, checkControlledLowering(cues.lower, "toEnd")],
        cameraHint: { view: "Angle", azimuthDeg: -50, elevationDeg: 25 },
      };
    },
  });
}

function letterChecks(letter: Letter): FormCheck[] {
  const shape = letter.name === "I" ? "Position your arms straight out in front of you with extended elbows such that your hands are approximately shoulder-width apart while resting on the ground." : `Lift your arms up off the ground through your available shoulder range of motion while maintaining the “${letter.name}-shape” and keeping your chest in contact with the ground.`;
  return [
    {
      id: "letter",
      label: `Arms hold the ${letter.name}`,
      cue: shape,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...SIDES.map((side) => Math.max(letter.fromTrunk[0] - armFromTrunk(context.body, frame, side), armFromTrunk(context.body, frame, side) - letter.fromTrunk[1]))),
          0,
          `° outside ${letter.fromTrunk[0]}-${letter.fromTrunk[1]}° from the trunk`,
        ),
    },
    {
      id: "elbows-straight",
      label: "Elbows straight",
      cue: shape,
      evaluate: (context) => everyFrame(context, (_f, a) => Math.max(...SIDES.map((side) => deg(a[`elbow_${side}.flex`]))), 10, "° of elbow bend"),
    },
    {
      id: "thumbs-up",
      label: "Thumbs point up",
      cue: "If you make a thumbs-up gesture in this position, your thumb should be pointing up toward the ceiling.",
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...SIDES.map((side) => deg(Math.acos(Math.max(-1, Math.min(1, thumbUp(context.body, frame, side))))))), 30, "° thumbs off vertical"),
    },
    {
      id: "lift",
      label: "Hands lift off the floor",
      cue: "Lift your arms straight up off the ground through your available shoulder range of motion while keeping your chest in contact with the ground.",
      evaluate: ({ body, frames, bottom }) => {
        const up = Math.min(...SIDES.map((side) => handLow(body, frames[bottom], side))) * 100;
        return { pass: up >= 5, measured: `hands ${up.toFixed(1)} cm off the floor at the top` };
      },
    },
    {
      id: "touch",
      label: "Hands lightly touch down",
      cue: cues.lower,
      evaluate: ({ body, frames, top }) => {
        const low = Math.max(...SIDES.map((side) => Math.abs(handLow(body, frames[top], side)))) * 100;
        return { pass: low <= 1, measured: `hands ${low.toFixed(1)} cm from the floor at the bottom` };
      },
    },
  ];
}

/** How far the palm faces up, 1 straight up: the palm's normal (the hand's -X on the left, +X on the right) in the world. */
export function palmUp(body: Body, frame: Frame, side: Side): number {
  return new Vector3(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).y;
}

const BLACKBURN = {
  lift: "Lift your arms straight up off the ground through your full available shoulder range of motion while keeping your chest in contact with the ground.",
  sweep: "Bring your arms toward your sides in an arcing motion akin to the lowering phase of a jumping jack as you continue keeping your arms as high off the ground as your shoulder mobility permits.",
  turn: "After you have moved beyond the “T-shape” position, rotate your arms to point your palms up as you simultaneously continue moving your arms toward your sides.",
  cuff: "Once your arms are near your sides, bend your elbows and continue to bring your hands together behind your back until one hand is on top of the other or as close to this position as your shoulder range of motion permits.",
};

/**
 * The Blackburn (prone handcuff): the lifted arms sweep from the I, palms down, through the T to the sides, the palms
 * turning up, and on to the hands together behind the back, then back the same way. The arms stay off the floor.
 */
export function proneBlackburn(o: { id: string; catalogId: string; name: string }) {
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: "bilateral",
    setup(body) {
      const lying = prone(body);
      const base: PoseHints = { ...lying.hints, "clavicle.prot": -12, "elbow.flex": 2, "wrist.flex": 0 };
      // With the elbow straight, shoulder twist and forearm pronation turn the hand about the same axis; each waypoint
      // holds both in a window so the solver can't trade one for the other and flip between frames.
      const I: PoseHints = { ...base, "clavicle.elev": 28, "shoulder.elev": 165, "shoulder.plane": 15, "shoulder.twist": -30, "forearm.pron": -35 };
      const T: PoseHints = { ...base, "clavicle.elev": 13, "shoulder.elev": 90, "shoulder.plane": 12, "shoulder.twist": -30, "forearm.pron": -40 };
      const S: PoseHints = { ...base, "clavicle.elev": 2, "shoulder.elev": 33, "shoulder.plane": -24, "shoulder.twist": 45, "forearm.pron": 45 };
      const B: PoseHints = { ...base, "clavicle.elev": 2, "clavicle.prot": -15, "shoulder.elev": 37, "shoulder.plane": -32, "shoulder.twist": 62, "elbow.flex": 45, "forearm.pron": 30 };
      const H: PoseHints = { ...base, "clavicle.elev": 2, "clavicle.prot": -18, "shoulder.elev": 40, "shoulder.plane": -38, "shoulder.twist": 74, "elbow.flex": 80, "forearm.pron": 18 };
      const turn = (h: PoseHints) =>
        SIDES.flatMap((side) => [
          angleWithin(body, `clavicle_${side}.elev`, h["clavicle.elev"] - 3, h["clavicle.elev"] + 3, 120),
          angleWithin(body, `shoulder_${side}.twist`, h["shoulder.twist"] - 15, h["shoulder.twist"] + 15, 40),
          angleWithin(body, `forearm_${side}.pron`, h["forearm.pron"] - 15, h["forearm.pron"] + 15, 60),
          angleWithin(body, `shoulder_${side}.plane`, h["shoulder.plane"] - 12, h["shoulder.plane"] + 12, 40),
        ]);
      const lifted = (min: number) => SIDES.map((side) => within(({ frame }) => handLow(body, frame, side), min, 1, 200));
      const palms = (lo: number, hi: number) => SIDES.map((side) => within(({ frame }) => palmUp(body, frame, side), lo, hi, 120));
      const straight = SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 2, 6, 80));
      const handsClose = within(({ frame }) => anchorPoint(body, frame, "fingertips_L").x, 0.025, 0.055, 150);
      const elevation = (lo: number, hi: number) => SIDES.map((side) => angleWithin(body, `shoulder_${side}.elev`, lo, hi, 60));
      const elbows = (lo: number, hi: number) => SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, lo, hi, 60));
      const lowClav = SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, 0, 4, 200));
      return {
        hints: { start: I, end: H },
        waypoints: [
          { hints: I, goals: [...elevation(160, 175), ...palms(-1, -0.85), ...lifted(0.045), ...straight, ...turn(I)], along: [...straight, ...lifted(0.035)], duration: 1.4, hold: 0.2, label: "I" },
          { hints: T, goals: [...elevation(85, 95), ...palms(-1, -0.85), ...lifted(0.045), ...straight, ...turn(T)], along: [...straight, ...lifted(0.035)], duration: 1.4, label: "T" },
          { hints: S, goals: [...elevation(31, 35), ...palms(0.85, 1), ...lifted(0.14), ...straight, ...turn(S)], along: [...straight, ...lifted(0.035)], duration: 1.4, label: "Palms up" },
          { hints: B, goals: [...elevation(35, 39), ...palms(0.85, 1), ...elbows(40, 50), ...turn(B), ...lifted(0.2)], along: [...lifted(0.12), ...elevation(31, 41), ...lowClav], duration: 0.9, label: "Lift behind" },
          { hints: H, goals: [...elevation(38, 44), handsClose, ...palms(0.8, 1), ...elbows(72, 86), ...turn(H), ...lifted(0.24)], along: [...lifted(0.18), ...elevation(35, 44), ...lowClav], duration: 0.9, hold: 0.2, label: "Handcuff" },
        ],
        loopMode: "pingpong",
        goals: [
          ...lying.goals,
          mirrored(body, 150),
          ...["brow", "nose"].map((anchor) => within(({ frame }) => anchorPoint(body, frame, anchor).y, 0.025, 0.045, 120)),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `wrist_${side}.flex`, -10, 10, 40),
            angleWithin(body, `wrist_${side}.dev`, -10, 10, 40),
            angleWithin(body, `ankle_${side}.dorsi`, -38, -28, 80),
          ]),
          pin(body, "pelvis", () => new Vector3(0, 0, 0), 300, "xz"),
          ...SIDES.map((side) => angleWithin(body, `toes_${side}.ext`, -5, 5, 40)),
          angleWithin(body, "thoracic.flex", -1, 1, 80),
          angleWithin(body, "neck.flex", 1, 5, 80),
        ],
        effort: false,
        keyGoals: { start: [], end: [] },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[body.index.wrist_L].z,
        ground: "pec_L",
        grips: { L: "open", R: "open" },
        loads: [],
        support: { kind: "planted", contacts: lying.contacts, passive: ["lumbar", "thoracic"] },
        required: lying.required,
        checks: [
          ...proneChecks(),
          {
            id: "arms-up",
            label: "Arms stay off the floor",
            cue: "You will keep your arms lifted off the ground throughout your set.",
            evaluate: (context) => everyFrame(context, (frame) => -Math.min(...SIDES.map((side) => handLow(context.body, frame, side))) * 100, -1, " cm (negative: the hands this far off the floor)"),
          },
          {
            id: "handcuff",
            label: "Hands come together behind the back",
            cue: BLACKBURN.cuff,
            evaluate: ({ body, frames }) => {
              const gap = Math.min(...frames.map((frame) => anchorPoint(body, frame, "fingertips_L").distanceTo(anchorPoint(body, frame, "fingertips_R")))) * 100;
              return { pass: gap <= 12, measured: `fingertips ${gap.toFixed(1)} cm apart at their closest` };
            },
          },
          {
            id: "palms-turn",
            label: "Palms down overhead, up by the sides",
            cue: BLACKBURN.turn,
            evaluate: ({ body, frames }) => {
              const ups = frames.map((frame) => Math.min(...SIDES.map((side) => palmUp(body, frame, side))));
              const downs = frames.map((frame) => Math.max(...SIDES.map((side) => palmUp(body, frame, side))));
              const up = Math.max(...ups);
              const down = Math.min(...downs);
              return { pass: up >= 0.8 && down <= -0.8, measured: `palms reach ${up.toFixed(2)} up and ${down.toFixed(2)} down (1 is straight)` };
            },
          },
        ],
        cameraHint: { view: "Angle", azimuthDeg: -50, elevationDeg: 35 },
      };
    },
  });
}
