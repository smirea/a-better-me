import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, palmContact, type Contact, type FormCheck, type RequiredContact, type WaypointSpec } from "../exercise";
import { deg } from "../math";
import { checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, keepAbove, mirrored, plantFootFlat, restOnPlane, within, type Goal } from "../solver";
import { angleEveryFrame, bothWithinAt, offLine } from "./_g01-p3";

/** Hands "approximately shoulder-width apart, slightly behind your hips", arms straight down from the shoulders. */
const HAND_X = 0.25;
const HAND_Z = -0.5;
/** Straight legs: heels "close together". Tabletop: soles "about hip-width apart", shins straight down. */
const HEEL_X = 0.2;
const SOLE_X = 0.17;

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();
const name = (side: Side) => (side === "L" ? "Left" : "Right");

export type ReversePlankKind = "straight" | "tabletop" | "singleLeg" | "alternating";

/** Sagittal-plane ("viewed from the side") distance of a point off the line through two others, in metres. */
const sideView = (v: Vector3) => new Vector3(0, v.y, v.z);
const sideOffLine = (p: Vector3, a: Vector3, b: Vector3) => offLine(sideView(p), sideView(a), sideView(b));

/** How far the pelvis rolls off level, in degrees. */
function pelvisRoll(body: Body, frame: Frame) {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.max(-1, Math.min(1, across.y))));
}

/** How far a segment points off plumb, in degrees. */
export function offPlumb(body: Body, frame: Frame, from: string, to: string) {
  const a = frame.pos[body.index[from]];
  const b = frame.pos[body.index[to]];
  return deg(Math.acos(Math.min(1, (a.y - b.y) / a.distanceTo(b))));
}

const PROUD = "Continue keeping your shoulder blades pulled back with a “proud chest” as you avoid letting your shoulders round forward.";
const NECK = "Keep your neck near a neutral position, like when you are normally standing upright and looking straight ahead.";
const ELBOWS = "Keep your elbows straight as the weight you bear through your arms predominantly goes through the bases of your palms (AKA heels of your hands) rather than closer to your knuckles.";
const ARMS = "The proper hand placement should allow your arms to point straight down toward the ground during the exercise.";
const LEVEL = "Focus on keeping your right and left hip bones level with each other as you avoid letting the hip bone on the side of your free leg tilt down";

export function reversePlank(config: { id: string; catalogId: string; name: string; kind: ReversePlankKind; line: string }) {
  const { kind } = config;
  const table = kind === "tabletop";
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: kind === "alternating" ? "alternating" : kind === "singleLeg" ? "unilateral" : "bilateral",
    setup(body) {
      const plank: Record<string, number> = table
        ? {
            "root.y": 0.5,
            "root.z": -0.1,
            "root.pitch": -77,
            "hip.flex": 2,
            "hip.abd": 4,
            "knee.flex": 88,
            "ankle.dorsi": 0,
          }
        : {
            "root.y": 0.42,
            "root.z": -0.1,
            "root.pitch": -66,
            "hip.flex": -2,
            "hip.abd": 2,
            "knee.flex": 2,
            "ankle.dorsi": -30,
          };
      Object.assign(plank, {
        "lumbar.flex": -4,
        "thoracic.flex": 0,
        "neck.flex": 5,
        "clavicle.prot": -16,
        "shoulder.elev": table ? 68 : 60,
        "shoulder.plane": -90,
        "shoulder.twist": -30,
        "elbow.flex": 3,
        "forearm.pron": 0,
        "wrist.flex": -75,
        "wrist.dev": 0,
      });
      // Fingers angled outward and slightly forward ("whichever direction you find most comfortable") with hands a few
      // centimetres outside and ahead of the shoulders: arms stay under 9° off plumb while keeping wrist extension (~80°)
      // and shoulder extension clear of their limits so the whole palm sits flat on the floor.
      const hands: Goal[] = SIDES.flatMap((side) => [
        ...braceHandOnSurface(body, side, 0, new Vector3(sideSign(side) * HAND_X, 0, HAND_Z), new Vector3(sideSign(side) * 0.8, 0, 0.6).normalize(), 200, -0.004),
        restOnPlane(body, `palmHeel_${side}`, FLOOR, UP, 200, 0),
        keepAbove(body, `fingertips_${side}`, 0.004, 200),
        keepAbove(body, `knuckles_${side}`, 0.004, 200),
        angleWithin(body, `wrist_${side}.dev`, -10, 10, 30),
        within(({ frame }) => frame.pos[body.index[`wrist_${side}`]].z - frame.pos[body.index[`shoulder_${side}`]].z, table ? 0.06 : 0.04, table ? 0.09 : 0.07, 200),
      ]);
      const heelZ = table ? 0.36 : 0.72;
      const legGoals = (side: Side): Goal[] =>
        table
          ? plantFootFlat(body, side, 0, new Vector3(sideSign(side) * SOLE_X, 0, heelZ), 0, 400)
          : [
              // The back of the heel rests a few millimetres proud of its anchor: the drawn heel pad rolls under it.
              restOnPlane(body, `heelBack_${side}`, FLOOR, UP, 120, -0.004),
              within(({ frame }) => anchorPoint(body, frame, `heelBack_${side}`).x - sideSign(side) * HEEL_X, -0.015, 0.015, 300),
            ];
      const legContact = (side: Side): Contact => (table ? footContact(side) : { kind: "rest", anchors: [`heelBack_${side}`] });
      const legRequired = (side: Side): RequiredContact[] =>
        (table ? ["heel", "ballIn", "ballOut"].map((p) => `${p}_${side}`) : [`heelBack_${side}`]).map((anchor) => ({ label: anchor, anchor, surfaceY: 0 }));
      /** The free leg held straight, in line with the body or a little above, its heel off the floor. */
      const legUp = (side: Side): Goal[] => [
        angleWithin(body, `knee_${side}.flex`, 2, 6, 60),
        angleWithin(body, `hip_${side}.flex`, 14, 22, 60),
        angleWithin(body, `hip_${side}.abd`, 2, 8, 30),
        angleWithin(body, `hip_${side}.rot`, -6, 6, 30),
        keepAbove(body, `heel_${side}`, 0.14, 300),
      ];
      const lifts = kind === "singleLeg" || kind === "alternating";
      const lineEnd = table ? "knee" : "ankle";
      const goals: Goal[] = [
        ...hands,
        ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 4, 7, 80)),
        ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, table ? -16 : -22, -12, 250)),
        ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, 0, 8, 150)),
        ...SIDES.map((side) => angleWithin(body, `hip_${side}.abd`, 6, table ? 12 : 10, 200)),
        ...SIDES.map((side) => angleWithin(body, `hip_${side}.rot`, -6, 6, 200)),
        ...(table ? SIDES.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -10, 15, 30)) : SIDES.flatMap((side) => [angleWithin(body, `ankle_${side}.dorsi`, -30, -10, 30), angleWithin(body, `ankle_${side}.inv`, -8, 8, 40), keepAbove(body, `heelBack_${side}`, 0.004, 150), keepAbove(body, `heel_${side}`, 0.004, 150)])),
        ...(lifts ? [] : [mirrored(body, 40)]),
        angleWithin(body, "lumbar.flex", -8, 0, 120),
        angleWithin(body, "lumbar.bend", -3, 3, 120),
        angleWithin(body, "lumbar.twist", -3, 3, 80),
        angleWithin(body, "thoracic.twist", -3, 3, 80),
        angleWithin(body, "thoracic.flex", table ? -10 : -5, table ? -2 : 2, 80),
        angleWithin(body, "thoracic.bend", -3, 3, 120),
        angleWithin(body, "neck.flex", 0, 8, 25),
        angleWithin(body, "neck.bend", -4, 4, 30),
        angleWithin(body, "neck.twist", -4, 4, 30),
        within(({ frame }) => pelvisRoll(body, frame), -2, 2, 6),
        ...SIDES.map((side) => within(({ frame }) => offPlumb(body, frame, `shoulder_${side}`, `wrist_${side}`), 0, 8, 6)),
        ...(table ? [within(({ frame }) => frame.pos[body.index.neck].y - frame.pos[body.index.pelvis].y, 0.03, 0.1, 200)] : []),
        ...(table ? SIDES.map((side) => within(({ frame }) => offPlumb(body, frame, `knee_${side}`, `ankle_${side}`), 0, 8, 4)) : []),
      ];
      const stance = (side: Side): Goal[] => [
        ...(table ? [angleWithin(body, `knee_${side}.flex`, 80, 100, 40)] : [angleWithin(body, `knee_${side}.flex`, 2, 6, 120)]),
        angleWithin(body, `hip_${side}.flex`, -4, 2, 150),
        within(({ frame }) => sideOffLine(frame.pos[body.index[`hip_${side}`]], frame.pos[body.index[`shoulder_${side}`]], frame.pos[body.index[`${lineEnd}_${side}`]]), 0, 0.015, 700),
      ];
      const checks: FormCheck[] = [
        {
          id: "straight-line",
          label: `Straight line from the ${table ? "knees" : "legs"} through the hips to the shoulders`,
          cue: config.line,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => {
                const sides: Side[] =
                  kind === "singleLeg"
                    ? ["R"]
                    : kind === "alternating"
                      ? [frame.pos[context.body.index.ankle_L].y < frame.pos[context.body.index.ankle_R].y ? "L" : "R"]
                      : SIDES;
                return Math.max(
                  ...sides.map((s) =>
                    sideOffLine(frame.pos[context.body.index[`hip_${s}`]], frame.pos[context.body.index[`shoulder_${s}`]], frame.pos[context.body.index[`${lineEnd}_${s}`]]),
                  ),
                ) * 100;
              },
              4,
              ` cm of the hip off the ${lineEnd}–shoulder line`,
            ),
        },
        angleEveryFrame("elbows-straight", "Elbows stay straight", ELBOWS, "elbow.flex", 8),
        bothWithinAt("proud-chest", "Shoulder blades pulled back", PROUD, "clavicle.prot", "start", -30, -10),
        {
          id: "arms-vertical",
          label: "Arms point straight down",
          cue: ARMS,
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.max(...SIDES.map((s) => offPlumb(context.body, frame, `shoulder_${s}`, `wrist_${s}`))), 10, "° of the arms off plumb"),
        },
        checkNeutralNeck(NECK),
      ];
      if (table)
        checks.push({
          id: "tabletop",
          label: "Torso and thighs level, shins straight down",
          cue: "Lift your hips up off the ground by driving your heels into the ground and squeezing your glutes until your torso and thighs are parallel to the ground.",
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => {
                const b = context.body;
                const thigh = 90 - offPlumb(b, frame, "hip_L", "knee_L");
                const trunk = Math.abs(deg(Math.atan2(frame.pos[b.index.neck].y - frame.pos[b.index.pelvis].y, Math.abs(frame.pos[b.index.neck].z - frame.pos[b.index.pelvis].z))));
                return Math.max(Math.abs(thigh), trunk);
              },
              15,
              "° of torso or thigh off level",
            ),
        });
      if (lifts)
        checks.push({
          id: "hips-level",
          label: "Hip bones stay level",
          cue: LEVEL,
          evaluate: (context) => everyFrame(context, (frame) => Math.abs(pelvisRoll(context.body, frame)), 5, "° of pelvic roll"),
        });
      const base = {
        stiffness: { default: 0.3, root: 0.3 },
        effort: true,
        grips: "flat-floor" as const,
        loads: [],
        cameraHint: { view: "Angle" as const, azimuthDeg: -70, elevationDeg: 20, zoom: 1.1 },
        ground: "palmHeel_L",
        progress: (frame: Frame) => frame.pos[body.index.ankle_L].y - frame.pos[body.index.ankle_R].y,
      };
      const handContacts = SIDES.map((side) => palmContact(side));
      const handRequired: RequiredContact[] = SIDES.map((side) => ({ label: `${name(side)} palm heel`, anchor: `palmHeel_${side}`, surfaceY: 0 }));
      if (kind === "alternating") {
        const up = (side: Side): Record<string, number> => ({ ...plank, [`hip_${side}.flex`]: 18, [`knee_${side}.flex`]: 3 });
        const part = (side: Side): WaypointSpec => {
          const other: Side = side === "L" ? "R" : "L";
          return {
            hints: up(side),
            goals: legUp(side),
            along: [...legGoals(other), ...stance(other)],
            duration: 1.2,
            hold: 1,
            side,
            progress: (frame) => frame.pos[body.index[`ankle_${side}`]].y,
            label: `${name(side)} leg up`,
          };
        };
        const down = (from: Side): WaypointSpec => ({
          hints: plank,
          goals: [...SIDES.flatMap(legGoals), ...SIDES.flatMap(stance)],
          duration: 1.6,
          hold: 0.4,
          progress: (frame) => -frame.pos[body.index[`ankle_${from}`]].y,
          label: `${name(from)} leg down`,
        });
        return {
          ...base,
          hints: { start: plank, end: up("L") },
          waypoints: [down("R"), part("L"), down("L"), part("R")],
          loopMode: "cycle",
          goals,
          keyGoals: { start: [], end: [] },
          support: { kind: "planted", contacts: [...handContacts, { kind: "rest", anchors: ["heelBack_L", "heelBack_R"] }] },
          required: handRequired,
          checks: [
            ...checks,
            {
              id: "leg-lift",
              label: "Free leg lifted with a straight knee",
              cue: "Shift your weight into one foot on the ground, and lift the other foot off the ground with a straight knee.",
              evaluate: ({ body: b, frames, angles, bottom }) => {
                const knee = deg(angles[bottom]["knee_L.flex"]);
                const heel = anchorPoint(b, frames[bottom], "heel_L").y * 100;
                return { pass: knee <= 10 && heel >= 10, measured: `left heel ${heel.toFixed(0)} cm up, knee ${knee.toFixed(0)}° at the top` };
              },
            },
          ],
        };
      }
      const held = kind === "singleLeg" ? (["R"] as Side[]) : SIDES;
      const hint = kind === "singleLeg" ? { ...plank, "hip_L.flex": 18, "knee_L.flex": 2 } : plank;
      return {
        ...base,
        hints: { start: hint, end: hint },
        isometric: true,
        phaseLabels: ["Hold", "Hold", "Hold", "Hold"],
        goals: [...goals, ...held.flatMap((s) => [...legGoals(s), ...stance(s)]), ...(kind === "singleLeg" ? legUp("L") : [])],
        keyGoals: { start: [], end: [] },
        support: { kind: "planted", contacts: [...handContacts, ...held.map(legContact)] },
        required: [...handRequired, ...held.flatMap(legRequired)],
        checks: [
          ...checks,
          ...(kind === "singleLeg"
            ? [
                {
                  id: "foot-off",
                  label: "Free foot held off the floor",
                  cue: "So long as you lift the free leg high enough to keep its foot off the ground throughout the set, you can decide how high you lift it up.",
                  evaluate: (context: Parameters<FormCheck["evaluate"]>[0]) =>
                    everyFrame(context, (frame) => -anchorPoint(context.body, frame, "heel_L").y * 100, -5, " cm (negative: the free heel this high)"),
                },
              ]
            : []),
        ],
      };
    },
  });
}
