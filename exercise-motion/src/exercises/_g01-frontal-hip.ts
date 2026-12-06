import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, palmContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { aerobicStepMachine, ankleWeightState, smallProp, wallPanelMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, keepAbove, plantFootFlat, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** The thorax's lean off plumb, in degrees, any direction. */
function trunkOffPlumb(body: Body, frame: Frame) {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, up.y)));
}

/** How far the left hip joint sits above the right, in metres. */
const hipRise = (body: Body, frame: Frame) => frame.pos[body.index.hip_L].y - frame.pos[body.index.hip_R].y;

/** Arms hang naturally by the sides ("resting on your hips or by your sides"), staying still as the pelvis tilts. */
const idleArms = (body: Body): Goal[] =>
  SIDES.flatMap((side) => [
    angleWithin(body, `elbow_${side}.flex`, 8, 14, 40),
    angleWithin(body, `shoulder_${side}.elev`, 8, 12, 40),
    angleWithin(body, `shoulder_${side}.plane`, -5, 10, 40),
    angleWithin(body, `shoulder_${side}.twist`, -5, 5, 40),
    angleWithin(body, `wrist_${side}.flex`, -8, 8, 30),
    angleWithin(body, `wrist_${side}.dev`, -8, 8, 30),
    angleWithin(body, `clavicle_${side}.prot`, -3, 3, 40),
    angleWithin(body, `clavicle_${side}.elev`, 0, 6, 40),
  ]);

/** Pelvis turned off facing forward, in degrees. */
function pelvisTurn(body: Body, frame: Frame) {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.atan2(across.z, across.x));
}

/**
 * Hip hike on the step, the right leg the stance leg: the catalog's 8–10 cm step is the club step's 0.10 m platform,
 * turned to run front to back with its end face just inside the right foot, so the left foot hangs beside it.
 */
const STEP_Y = 0.1;
const STANCE_X = -0.11;
const STEP = aerobicStepMachine({ height: STEP_Y, pos: [STANCE_X - 0.19 + 0.06, 0, 0.05], yawDeg: 90 });

export function hipHike(config: { id: string; catalogId: string; name: string }) {
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: "unilateral",
    machines: STEP,
    setup(body) {
      const stand = {
        ...POSTURE_HINTS.standing,
        "root.x": -0.02,
        "root.y": 0.947 + STEP_Y,
        "hip.abd": 0,
        "knee.flex": 3,
        "ankle_L.dorsi": 15,
        "shoulder.elev": 10,
        "elbow.flex": 10,
      };
      const dropped = { ...stand, "root.roll": 9, "hip_R.abd": -9, "hip_L.abd": 9, "lumbar.bend": -7, "thoracic.bend": -2 };
      const hiked = { ...stand, "root.y": 0.947 + STEP_Y + 0.005, "root.roll": -9, "hip_R.abd": 9, "hip_L.abd": -9, "lumbar.bend": 7, "thoracic.bend": 2 };
      const checks: FormCheck[] = [
        {
          id: "hike-past-level",
          label: "Free hip finishes above the stance hip",
          cue: "Strive to finish with your free leg’s hip bone higher up than your stance leg’s hip bone.",
          evaluate: ({ body: b, frames, bottom }) => {
            const rise = hipRise(b, frames[bottom]) * 100;
            return { pass: rise >= 2, measured: `free hip ${rise.toFixed(1)} cm above the stance hip at the top` };
          },
        },
        {
          id: "drop",
          label: "Free hip drops below the stance hip",
          cue: "lower your free foot toward the ground by letting your hip bone (on the side of your free foot) tilt down in a controlled manner.",
          evaluate: ({ body: b, frames, top }) => {
            const drop = -hipRise(b, frames[top]) * 100;
            return { pass: drop >= 2, measured: `free hip ${drop.toFixed(1)} cm below the stance hip at the bottom` };
          },
        },
        {
          id: "legs-straight",
          label: "Both knees straight",
          cue: "Continue keeping your torso upright and your legs straight as you exclusively move at your hip.",
          evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 8, "° of knee bend"),
        },
        {
          id: "torso-upright",
          label: "Torso stays upright",
          cue: "While keeping your torso upright and your stance leg straight, lower your free foot toward the ground",
          evaluate: (context) => everyFrame(context, (frame) => trunkOffPlumb(context.body, frame), 10, "° of the chest off plumb"),
        },
        {
          id: "toes-clear",
          label: "Free foot clears the floor",
          cue: "The purpose of keeping your foot in this position is to make sure that your toes do not contact the ground during the exercise and restrict your range of motion.",
          evaluate: (context) =>
            everyFrame(context, (frame) => -Math.min(...["toe_L", "ballIn_L", "heel_L"].map((a) => anchorPoint(context.body, frame, a).y)) * 100, -1, " cm (negative: the free foot this high)"),
        },
        checkControlledLowering(
          "There is no need to perform this step with an extremely slow tempo, but you should be using your hip muscles to control the descent actively, rather than just letting your hip bone abruptly drop.",
          "toEnd",
        ),
      ];
      return {
        hints: { start: dropped, end: hiked },
        goals: [
          ...plantFootFlat(body, "R", STEP_Y, new Vector3(STANCE_X, STEP_Y, -0.05), 0, 300),
          ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 2, 6, 60)),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -3, 5, 40)),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.rot`, -5, 5, 40)),
          angleWithin(body, "ankle_L.dorsi", 10, 20, 40),
          within(({ frame }) => trunkOffPlumb(body, frame), 0, 4, 4),
          within(({ frame }) => pelvisTurn(body, frame), -3, 3, 4),
          angleWithin(body, "lumbar.flex", -3, 3, 30),
          angleWithin(body, "thoracic.flex", -3, 3, 30),
          angleWithin(body, "lumbar.twist", -3, 3, 40),
          angleWithin(body, "thoracic.twist", -3, 3, 40),
          angleWithin(body, "neck.bend", -3, 3, 30),
          angleWithin(body, "neck.twist", -3, 3, 30),
          angleWithin(body, "neck.flex", -3, 5, 30),
          angleWithin(body, "lumbar.bend", -8, 8, 30),
          angleWithin(body, "thoracic.bend", -4, 4, 30),
          ...idleArms(body),
          // The free leg hangs a little out from the stance leg, as the thighs do standing.
          within(({ frame }) => frame.pos[body.index.knee_L].x - frame.pos[body.index.knee_R].x, 0.2, 0.26, 200),
          keepAbove(body, "toe_L", 0.02, 60),
          keepAbove(body, "heel_L", 0.02, 60),
        ],
        effort: true,
        keyGoals: {
          start: [within(({ frame }) => hipRise(body, frame), -0.034, -0.022, 300)],
          end: [within(({ frame }) => hipRise(body, frame), 0.022, 0.034, 300)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => hipRise(body, frame),
        ground: "heel_R",
        grips: "relaxed",
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Hike", "Top", "Drop", "Bottom"],
        loads: [],
        support: { kind: "standing", feet: ["R"], contacts: [footContact("R")] },
        required: (["heel", "ballIn", "ballOut", "toe"] as const).map((p) => ({ label: `Stance ${p}`, anchor: `${p}_R`, surfaceY: STEP_Y })),
        checks,
        cameraHint: { view: "Front", azimuthDeg: -20, elevationDeg: 8, zoom: 1.1 },
      };
    },
  });
}

/**
 * Standing abduction, the right side to the wall: the wall's face (+X) placed so the straight right arm reaches it
 * parallel to the ground with the feet stepped out.
 */
const WALL_X = -0.82;
const WALL = wallPanelMachine({ pos: [WALL_X, 0, 0], yawDeg: 90 });
const LOAD_KG = 3;

export function standingAbduction(config: { id: string; catalogId: string; name: string }) {
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: LOAD_KG,
    loadUnit: "perSide",
    laterality: "unilateral",
    machines: WALL,
    setup(body, ctx) {
      const wall = ctx.machine!.surfaces!.face;
      const hand = new Vector3(wall.origin[0], 1.44, -0.05);
      const props = SIDES.map((side) => smallProp(`weight_${side}`, "prop-ankle-weight"));
      const lean = {
        ...POSTURE_HINTS.standing,
        "root.x": 0.02,
        "root.roll": 6,
        "hip.abd": 0,
        "knee.flex": 3,
        "shoulder_R.elev": 92,
        "shoulder_R.plane": 0,
        "elbow_R.flex": 3,
        "forearm_R.pron": 0,
        "wrist_R.flex": -75,
        "shoulder_L.elev": 10,
        "elbow_L.flex": 10,
      };
      const out = { ...lean, "hip_L.abd": 30 };
      const checks: FormCheck[] = [
        {
          id: "abduction-range",
          label: "Working leg sweeps out to the side",
          cue: "Sweep your working leg straight out to the side through your hip’s full range of motion while keeping the rest of your body stationary.",
          evaluate: ({ angles, bottom }) => {
            const abd = deg(angles[bottom]["hip_L.abd"]) - deg(angles[0]["hip_L.abd"]);
            return { pass: abd >= 20, measured: `working hip abducts ${abd.toFixed(0)}° from the start` };
          },
        },
        {
          id: "no-rotation",
          label: "Kneecap and toes point straight ahead",
          cue: "Keep your kneecap and toes pointing straight ahead rather than rotating your leg to turn them out to the side",
          evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["hip_L.rot"])), 10, "° of working hip rotation"),
        },
        {
          id: "pelvis-still",
          label: "Hips neither push out nor sag",
          cue: "Avoiding pushing your hip bones out to the side away from the wall or letting them sag toward the wall through motion of your non-working hip.",
          evaluate: (context) => {
            const xs = context.frames.map((frame) => frame.pos[context.body.index.hip_R].x);
            return { pass: Math.max(...xs) - Math.min(...xs) <= 0.03, measured: `stance hip moves ${((Math.max(...xs) - Math.min(...xs)) * 100).toFixed(1)} cm sideways` };
          },
        },
        {
          id: "arm-out",
          label: "Bracing arm straight out to the side",
          cue: "Raise your free arm out to the side until it is close to parallel to the ground with a straight elbow, and place its palm against the wall.",
          evaluate: ({ angles, top }) => {
            const elev = deg(angles[top]["shoulder_R.elev"]);
            const elbow = deg(angles[top]["elbow_R.flex"]);
            return { pass: elev >= 70 && elev <= 100 && elbow <= 15, measured: `bracing arm raised ${elev.toFixed(0)}°, elbow ${elbow.toFixed(0)}°` };
          },
        },
        checkControlledLowering("There is no need to perform this step with an extremely slow tempo, but you should avoid letting your leg abruptly swing back down.", "toEnd"),
      ];
      return {
        hints: { start: lean, end: out },
        goals: [
          ...plantFootFlat(body, "R", 0, new Vector3(-0.05, 0, -0.05), 0, 300),
          ...braceHandOnSurface(body, "R", wall, hand, new Vector3(0, 1, 0), 250, 0.001),
          angleWithin(body, "thoracic.flex", -3, 5, 60),
          angleWithin(body, "lumbar.twist", -3, 3, 60),
          angleWithin(body, "thoracic.twist", -3, 3, 60),
          angleWithin(body, "wrist_L.flex", -10, 10, 40),
          angleWithin(body, "elbow_R.flex", 0, 8, 40),
          angleWithin(body, "shoulder_R.elev", 82, 98, 40),
          angleWithin(body, "shoulder_R.plane", -6, 6, 40),
          angleWithin(body, "shoulder_R.twist", -10, 10, 40),
          ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 2, 6, 60)),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -3, 5, 40)),
          angleWithin(body, "hip_R.rot", -5, 5, 40),
          angleWithin(body, "hip_L.rot", -3, 3, 60),
          angleWithin(body, "ankle_L.dorsi", 0, 8, 30),
          angleWithin(body, "lumbar.flex", -3, 3, 30),
          angleWithin(body, "lumbar.bend", -4, 4, 30),
          angleWithin(body, "thoracic.bend", -4, 4, 30),
          angleWithin(body, "neck.bend", -6, 6, 30),
          angleWithin(body, "neck.flex", -3, 6, 30),
          angleWithin(body, "neck.twist", -3, 3, 30),
          within(({ frame }) => pelvisTurn(body, frame), -3, 3, 4),
          angleWithin(body, "shoulder_L.elev", 8, 14, 40),
          angleWithin(body, "shoulder_L.twist", -5, 5, 30),
          angleWithin(body, "elbow_L.flex", 8, 14, 40),
          ...SIDES.flatMap((side) => [angleWithin(body, `clavicle_${side}.prot`, -3, 3, 40), angleWithin(body, `clavicle_${side}.elev`, 0, 6, 40)]),
          keepAbove(body, "toe_L", 0.005, 40),
        ],
        effort: true,
        steady: [(frame) => frame.pos[body.index.hip_R].x],
        keyGoals: {
          // Feet together at the start: the working foot beside the stance foot, just off the floor.
          start: [within(({ frame }) => anchorPoint(body, frame, "ballIn_L").x - anchorPoint(body, frame, "ballIn_R").x, 0.1, 0.13, 200), angleWithin(body, "hip_L.abd", 2, 5, 40)],
          end: [angleWithin(body, "hip_L.abd", 26, 34, 60)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[body.index.ankle_L].x,
        ground: "heel_R",
        grips: { L: "relaxed", R: "flat-floor" },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Raise", "Top", "Lower", "Bottom"],
        props,
        propState: (frame) => SIDES.map((side) => ankleWeightState(body, frame, side)),
        loads: SIDES.map((side) => ({ anchor: `ankleCuff_${side}`, share: 1, grip: "hang" as const })),
        support: { kind: "planted", contacts: [footContact("R"), palmContact("R", { normal: wall.normal as [number, number, number] })] },
        required: [
          ...(["heel", "ballIn", "ballOut", "toe"] as const).map((p) => ({ label: `Stance ${p}`, anchor: `${p}_R`, surfaceY: 0 })),
          { label: "Palm on the wall", anchor: "palm_R", part: "wall-panel.face" },
        ],
        checks,
        waivers: [
          {
            rule: "wrist-bent",
            reason: "Catalog: \"Raise your free arm out to the side until it is close to parallel to the ground with a straight elbow, and place its palm against the wall.\" A flat palm on an upright at the end of a level arm bends the wrist back about 80°.",
          },
        ],
        cameraHint: { view: "Front", azimuthDeg: 10, elevationDeg: 8, zoom: 1.0 },
      };
    },
  });
}
