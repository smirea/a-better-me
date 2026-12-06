import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { palmContact, type FormCheck, type WaypointSpec } from "../exercise";
import { deg } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, palmFlatOn, within, type Goal } from "../solver";
import { backOnFloor, clearOfFloor, lowest, unwound } from "./_g01-lying";

/** The pelvis's skin round its back and sides: whichever part of it is lowest rests on the floor as it rolls. */
const PELVIS = ["glute_L", "glute_R", "gluteLow_L", "gluteLow_R", "hipOuter_L", "hipOuter_R", "beltBack", "lowBack", "beltSide_L", "beltSide_R", "iliac_L", "iliac_R"];

/** The legs' angle off vertical, hips to the midpoint of the ankles, in degrees; positive toward the lifter's left. */
function legsOffVertical(body: Body, frame: Frame) {
  const hips = frame.pos[body.index.hip_L].clone().add(frame.pos[body.index.hip_R]).multiplyScalar(0.5);
  const ankles = frame.pos[body.index.ankle_L].clone().add(frame.pos[body.index.ankle_R]).multiplyScalar(0.5);
  const leg = ankles.sub(hips);
  return deg(Math.atan2(leg.x, leg.y));
}
const anklesApart = (body: Body, frame: Frame) => frame.pos[body.index.ankle_L].distanceTo(frame.pos[body.index.ankle_R]);

const SIDE_DEG = 55;

const checks = (body: Body): FormCheck[] => [
  {
    id: "legs-together",
    label: "Legs together and nearly straight",
    cue: "While keeping your hips bent and knees as straight as your hamstring flexibility enables, rotate your legs toward one side.",
    evaluate: ({ frames, angles }) => {
      const apart = Math.max(...frames.map((frame) => anklesApart(body, frame))) * 100;
      const knee = Math.max(...angles.flatMap((a) => SIDES.map((s) => deg(a[`knee_${s}.flex`]))));
      return { pass: apart <= 12 && knee <= 20, measured: `ankles up to ${apart.toFixed(1)} cm apart, knees bent up to ${knee.toFixed(0)}°` };
    },
  },
  {
    id: "range",
    label: "Legs 45° past vertical to each side",
    cue: "you should be able to rotate your legs at least 45 degrees beyond vertical if you have normal mobility.",
    evaluate: ({ frames }) => {
      const tilts = frames.map((frame) => legsOffVertical(body, frame));
      const left = Math.max(...tilts);
      const right = -Math.min(...tilts);
      return { pass: left >= 45 && right >= 45, measured: `legs reach ${left.toFixed(0)}° to the left and ${right.toFixed(0)}° to the right` };
    },
  },
  {
    id: "upper-back-down",
    label: "Upper back stays on the floor",
    cue: "Rotate through the full range of motion your mobility comfortably permits while keeping your upper back on the ground.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...["blade_L", "blade_R"].map((a) => anchorPoint(body, frame, a).y)) * 100, 2, " cm under a shoulder blade"),
  },
  {
    id: "hands-pressed",
    label: "Palms stay on the floor",
    cue: "Continue keeping your hands pressed into the ground and your abs tensed throughout the set.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((s) => anchorPoint(body, frame, `palm_${s}`).y)) * 100, 1.5, " cm under a palm"),
  },
  {
    id: "hips-bent",
    label: "Thighs stay about square to the pelvis",
    cue: "While keeping your knees mostly straight, lift your legs up off the ground until your thighs are approximately vertical.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`hip_${s}.flex`]) - 83))), 12, "° off 83° of hip flexion"),
  },
  {
    id: "back-flat",
    label: "Lower back pressed down in the middle",
    cue: "tighten your abdominal muscles to press your lower back down into the ground.",
    evaluate: ({ frames, angles, top }) => {
      const gap = anchorPoint(body, frames[top], "lowBack").y * 100;
      const flex = deg(angles[top]["lumbar.flex"]);
      return { pass: flex >= 8, measured: `lumbar spine flexed ${flex.toFixed(0)}° out of its arch, ${gap.toFixed(1)} cm over the spine's furrow, with the legs up the middle` };
    },
  },
];

export const spec = composeExercise({
  id: "windshield-wiper",
  catalogId: "1a45c6f170d880db8801de86d853258e",
  name: "Windshield Wiper",
  defaultLoadKg: 0,
  loadUnit: "total",
  laterality: "asymmetrical",
  setup(body) {
    const back = backOnFloor(body, { pelvis: false });
    const middle: PoseHints = {
      "root.y": 0.074,
      "root.pitch": -95,
      "hip.flex": 83,
      "hip.abd": -2,
      "hip.rot": 0,
      "knee.flex": 6,
      "ankle.dorsi": -10,
      "lumbar.flex": 10,
      "thoracic.flex": -2,
      "neck.flex": -8,
      "shoulder.elev": 90,
      "shoulder.plane": 0,
      "shoulder.twist": 0,
      "elbow.flex": 3,
      "forearm.pron": 85,
    };
    // The pelvis rolls with the legs about the body's length and the chest turns back against it to stay down: a
    // turn about the long axis of a body lying head toward -Z, which the hint's Euler angles write as below.
    const over = (side: Side): PoseHints => ({
      ...middle,
      "root.y": 0.12,
      "root.pitch": -45,
      "root.yaw": side === "L" ? 90 : -90,
      "root.roll": side === "L" ? -90 : 90,
      "thoracic.twist": side === "L" ? 33 : -33,
      "lumbar.twist": side === "L" ? 9 : -9,
    });
    const legsX = (frame: Frame) => frame.pos[body.index.ankle_L].x + frame.pos[body.index.ankle_R].x;
    const reached = (side: Side): Goal[] => [
      within(({ frame }) => (side === "L" ? 1 : -1) * legsOffVertical(body, frame), SIDE_DEG - 3, SIDE_DEG + 5, 200),
    ];
    const centred: Goal[] = [within(({ frame }) => legsOffVertical(body, frame), -2, 2, 200), angleWithin(body, "lumbar.flex", 9, 14, 150)];
    const part = (hints: PoseHints, goals: Goal[], label: string, duration: number, ease: WaypointSpec["ease"], hold: number): WaypointSpec => ({
      hints,
      goals,
      duration,
      hold,
      ease,
      progress: legsX,
      label,
    });
    const palms = SIDES.flatMap((side) => [
      ...palmFlatOn(body, side, 0, new Vector3(side === "L" ? 1 : -1, 0, 0), 60),
      angleWithin(body, `shoulder_${side}.elev`, 80, 95, 40),
      angleWithin(body, `shoulder_${side}.plane`, -10, 10, 40),
      angleWithin(body, `elbow_${side}.flex`, 0, 10, 40),
    ]);
    return {
      hints: { start: middle, end: over("L") },
      // Key 1 is the peak: the legs over to the left. Each side is lowered under control and swept back up through
      // the middle without a pause there.
      waypoints: [
        part(middle, centred, "Right raise", 1.0, "in", 0),
        part(over("L"), reached("L"), "Left lower", 1.4, "out", 0.15),
        part(middle, centred, "Left raise", 1.0, "in", 0),
        part(over("R"), reached("R"), "Right lower", 1.4, "out", 0.15),
      ],
      loopMode: "cycle",
      goals: [
        ...unwound(body),
        ...back.goals,
        ...clearOfFloor(body),
        ...palms,
        keepAbove(body, "skullBack", 0.004, 250),
        keepAbove(body, "headTop", 0.004, 200),
        within(({ frame }) => lowest(body, frame, PELVIS), -0.004, 0.006, 150),
        ...PELVIS.map((a) => keepAbove(body, a, -0.006, 80)),
        within(({ frame }) => anklesApart(body, frame), 0.09, 0.115, 200),
        // Thighs together the length of the leg would pass through each other on this body: the knees just apart.
        within(({ frame }) => frame.pos[body.index.knee_L].distanceTo(frame.pos[body.index.knee_R]), 0.175, 0.195, 200),
        // The head stays face up on the floor while the trunk turns under it.
        within(({ frame }) => anchorPoint(body, frame, "nose").x - anchorPoint(body, frame, "skullBack").x, -0.015, 0.015, 150),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `hip_${side}.flex`, 76, 90, 60),
          angleWithin(body, `knee_${side}.flex`, 0, 10, 60),
          angleWithin(body, `clavicle_${side}.prot`, -4, 10, 30),
          angleWithin(body, `clavicle_${side}.elev`, -2, 10, 30),
          angleWithin(body, `ankle_${side}.dorsi`, -15, 0, 30),
          angleWithin(body, `toes_${side}.ext`, 0, 10, 30),
          angleWithin(body, `ankle_${side}.inv`, -5, 5, 40),
        ]),
        angleWithin(body, "lumbar.bend", -2.5, 2.5, 150),
        angleWithin(body, "thoracic.bend", -2.5, 2.5, 150),
        angleWithin(body, "lumbar.flex", 2, 16, 40),
        angleWithin(body, "thoracic.flex", -5, 4, 40),
        angleWithin(body, "neck.flex", -10, 4, 60),
        angleWithin(body, "neck.twist", -4, 4, 30),
        angleWithin(body, "neck.bend", -4, 4, 30),
      ],
      effort: true,
      // The shoulders, the head and the hands stay where they are on the floor while the pelvis rolls under them.
      steady: ["blade_L", "blade_R", "skullBack", "palm_L", "palm_R"].flatMap((a) => [
        (frame: Frame) => anchorPoint(body, frame, a).x,
        (frame: Frame) => anchorPoint(body, frame, a).z,
      ]),
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: legsX,
      ground: "blade_L",
      loads: [],
      grips: { L: "flat-floor", R: "flat-floor" },
      support: {
        kind: "planted",
        contacts: [
          ...back.contacts,
          ...SIDES.map((side) => palmContact(side)),
          ...PELVIS.map((anchor) => ({ kind: "rest" as const, anchors: [anchor] })),
        ],
        working: ["lumbar.twist", "thoracic.twist"],
      },
      required: [
        ...back.required,
        ...SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} palm`, anchor: `palm_${side}`, surfaceY: 0 })),
      ],
      checks: checks(body),
      cameraHint: { view: "Front", azimuthDeg: 20, elevationDeg: 35, zoom: 1.1 },
    };
  },
});
