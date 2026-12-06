import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, WaypointSpec } from "../exercise";
import { deg } from "../math";
import { bodyBrace } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, palmFlatOn, within, type Goal } from "../solver";
import { backOnFloor, clearOfFloor, foot, lowest, mirroredAbout, unwound } from "./_g01-lying";
import { hypertrophyTempo } from "./_tempo";

const other = (side: Side): Side => (side === "L" ? "R" : "L");

/** Off plumb, in degrees, of the segment from joint `a` to joint `b`. */
const offPlumb = (body: Body, frame: Frame, a: string, b: string) => {
  const v = frame.pos[body.index[b]].clone().sub(frame.pos[body.index[a]]).normalize();
  return deg(Math.acos(Math.min(1, Math.max(-1, v.y))));
};
const thighOffPlumb = (body: Body, frame: Frame, side: Side) => offPlumb(body, frame, `hip_${side}`, `knee_${side}`);
const armOffPlumb = (body: Body, frame: Frame, side: Side) => offPlumb(body, frame, `shoulder_${side}`, `wrist_${side}`);
/**
 * How far the segment from joint `a` to joint `b` leans from plumb toward the head (-Z), in degrees: 90 is level
 * with the floor past the head, -90 level past the feet. Off plumb alone can't tell an arm reached overhead from one
 * lowered to the hip.
 */
const towardHead = (body: Body, frame: Frame, a: string, b: string) => {
  const v = frame.pos[body.index[b]].clone().sub(frame.pos[body.index[a]]);
  return deg(Math.atan2(-v.z, v.y));
};
/** The straight arm's reach overhead, shoulder to wrist: 90 is level with the floor past the head. */
const armOverhead = (body: Body, frame: Frame, side: Side) => towardHead(body, frame, `shoulder_${side}`, `wrist_${side}`);
/** The thigh's reach toward the feet, hip to knee: 90 is level with the floor. */
const thighOut = (body: Body, frame: Frame, side: Side) => -towardHead(body, frame, `hip_${side}`, `knee_${side}`);

/**
 * The trunk on the floor, head toward -Z. Flattening the lower back tilts the pelvis back about 5°, which takes the
 * lumbar spine into about 10° of flexion and turns the thighs with it: plumb thighs are at 85° of hip flexion and a
 * leg level with the floor is at -5°. Tilting it further rolls the pelvis's lowest skin, which already sits some
 * 2 cm under the buttock anchors, past what the floor lets it sink, and on this body the lower back's skin anchor
 * stays in the furrow over the spine whatever the tilt (6 cm up lying neutral, 3.5 cm pressed flat), so the spine's
 * flexion is what says the back is flat.
 */
const SPINE = {
  flat: { "root.y": 0.08, "root.pitch": -95, "lumbar.flex": 10, "thoracic.flex": -2, "neck.flex": -8, thighUp: 85, legDown: -2.5, armUp: 97 },
  neutral: { "root.y": 0.082, "root.pitch": -90, "lumbar.flex": 0, "thoracic.flex": 4, "neck.flex": -10, thighUp: 90, legDown: 2.5, armUp: 92 },
} as const;

/** Tabletop: arms straight up over the shoulders, palms in, thighs straight up and shins level, knees hip-width. */
const tableHints = (spine: "flat" | "neutral"): PoseHints => {
  const s = SPINE[spine];
  return {
    "root.y": s["root.y"],
    "root.z": 0,
    "root.pitch": s["root.pitch"],
    "hip.flex": s.thighUp,
    "hip.abd": 3,
    "hip.rot": 0,
    "knee.flex": 90,
    "ankle.dorsi": -5,
    "lumbar.flex": s["lumbar.flex"],
    "thoracic.flex": s["thoracic.flex"],
    "neck.flex": s["neck.flex"],
    "clavicle.prot": 4,
    "clavicle.elev": 0,
    "shoulder.elev": s.armUp,
    "shoulder.plane": 90,
    "shoulder.twist": 0,
    "elbow.flex": 3,
    "forearm.pron": 0,
    "wrist.flex": 0,
  };
};

/** The arm swept back over the head beside it, and the leg straightened out level with the floor. */
// Kept below ~171° so the shoulder ball joint stays clear of the π-radian antipodal cut-locus and clear of the head.
const armBack = (side: Side): PoseHints => ({ [`shoulder_${side}.elev`]: 169, [`shoulder_${side}.plane`]: 84, [`elbow_${side}.flex`]: 2, [`clavicle_${side}.elev`]: 14 });
const legDown = (side: Side, spine: "flat" | "neutral"): PoseHints => ({ [`hip_${side}.flex`]: SPINE[spine].legDown, [`knee_${side}.flex`]: 3, [`ankle_${side}.dorsi`]: -10 });

/**
 * The arm kept in the plane along the body through its shoulder. The reach overhead reads the same for an arm laid out
 * to the side on the floor, which is the easier way down, so without this the arm sweeps out sideways.
 */
const armInLine = (body: Body, side: Side): Goal =>
  within(({ frame }) => sideSign(side) * (frame.pos[body.index[`wrist_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x), -0.05, 0.06, 200);
/** An arm held straight up over its shoulder. */
const armUp = (body: Body, side: Side, weight = 150): Goal[] => [
  within(({ frame }) => armOffPlumb(body, frame, side), 0, 3.5, 300),
  angleWithin(body, `elbow_${side}.flex`, 0, 4, weight),
];
/** A leg in tabletop: thigh plumb over the hip, shin level. */
const legUp = (body: Body, side: Side, weight = 150): Goal[] => [
  within(({ frame }) => thighOffPlumb(body, frame, side), 0, 3.5, 300),
  angleWithin(body, `knee_${side}.flex`, 88, 92, weight),
];
/** At the bottom: the arm straight back level with the floor, as far as the shoulder goes. */
const armReached = (body: Body, side: Side): Goal[] => [
  within(({ frame }) => armOverhead(body, frame, side), 76, 84, 300),
  angleWithin(body, `elbow_${side}.flex`, 0, 5, 150),
];
/**
 * At the bottom: the leg straight and level with the floor, the heel just off it. The hip sits some 9 cm up, so with
 * the heel lower than about 3 cm the calf, which bulges 5 cm behind the shin, goes into the floor.
 */
const legReached = (body: Body, side: Side): Goal[] => [
  within(({ frame }) => thighOut(body, frame, side), 86, 92, 300),
  angleWithin(body, `knee_${side}.flex`, 0, 5, 150),
  within(({ frame }) => lowest(body, frame, foot(side)), 0.03, 0.05, 400),
];
const armStill = (body: Body, side: Side) => [
  (frame: Frame) => frame.pos[body.index[`wrist_${side}`]].x,
  (frame: Frame) => frame.pos[body.index[`wrist_${side}`]].z,
];
const legStill = (body: Body, side: Side) => [
  (frame: Frame) => frame.pos[body.index[`knee_${side}`]].x,
  (frame: Frame) => frame.pos[body.index[`knee_${side}`]].z,
  (frame: Frame) => frame.pos[body.index[`ankle_${side}`]].x,
  (frame: Frame) => frame.pos[body.index[`ankle_${side}`]].z,
  (frame: Frame) => frame.pos[body.index[`ankle_${side}`]].y,
];

export type DeadBugLimbs = "contralateral" | "legs" | "all";

export interface DeadBugOptions {
  id: string;
  catalogId: string;
  name: string;
  /** `flat` presses the lower back into the floor; `neutral` keeps its natural arch. */
  spine: "flat" | "neutral";
  limbs: DeadBugLimbs;
  cues: {
    spine: string;
    still: string;
    range: string;
    tabletop: string;
    others?: string;
    hands?: string;
  };
}

export function deadBug(options: DeadBugOptions) {
  const { spine, limbs, cues } = options;
  const flat = spine === "flat";
  const marching = limbs === "legs";
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: limbs === "all" ? "bilateral" : "asymmetrical",
    setup(body) {
      const back = backOnFloor(body);
      const TABLE = tableHints(spine);
      // Marching: one hand on the belly, the other flat on the floor touching the side of the lower back, where it
      // feels the back lift if it arches: the elbow out to the side so the forearm angles back in to the waist. The catalog's neutral version slides it under the back, which the drawn
      // hand can't do without sinking through the floor or the back, so it rests beside it.
      const BELLY: Side = "L";
      const FLOOR_HAND: Side = "R";
      const belly = bodyBrace(body, `palm_${BELLY}`, "bellyFront", { weight: 30, fingers: new Vector3(-sideSign(BELLY), 0, -0.3) });
      const handBeside: Goal[] = [
        ...palmFlatOn(body, FLOOR_HAND, 0, new Vector3(sideSign(BELLY) * 0.7, 0, 0.7), 40),
        within(
          ({ frame }) => {
            const palm = anchorPoint(body, frame, `palm_${FLOOR_HAND}`);
            const low = anchorPoint(body, frame, "lowBack");
            return Math.hypot(palm.z - low.z, Math.abs(palm.x - low.x) - 0.25);
          },
          0,
          0.03,
          200,
        ),
      ];
      const armsHeld: Goal[] = marching
        ? [
            ...belly.goals,
            ...handBeside,
            // Both arms rest where they are put for the whole set.
            angleWithin(body, `shoulder_${FLOOR_HAND}.elev`, 56, 66, 60),
            angleWithin(body, `shoulder_${BELLY}.elev`, 14, 24, 60),
            ...SIDES.flatMap((side) => [angleWithin(body, `elbow_${side}.flex`, 97, 106, 60), angleWithin(body, `clavicle_${side}.elev`, 0, 7, 60)]),
          ]
        : [];
      const table: PoseHints = marching
        ? {
            ...TABLE,
            [`shoulder_${BELLY}.elev`]: 19,
            [`shoulder_${BELLY}.plane`]: 22,
            [`shoulder_${BELLY}.twist`]: 63,
            [`elbow_${BELLY}.flex`]: 102,
            [`forearm_${BELLY}.pron`]: -19,
            [`wrist_${BELLY}.flex`]: 26,
            [`shoulder_${FLOOR_HAND}.elev`]: 61,
            [`shoulder_${FLOOR_HAND}.plane`]: -7,
            [`shoulder_${FLOOR_HAND}.twist`]: 90,
            [`elbow_${FLOOR_HAND}.flex`]: 101,
            [`forearm_${FLOOR_HAND}.pron`]: 16,
            [`wrist_${FLOOR_HAND}.flex`]: -6,
            [`wrist_${FLOOR_HAND}.dev`]: -6,
            [`clavicle_${FLOOR_HAND}.elev`]: 6,
          }
        : TABLE;
      const reach = (leg: Side): PoseHints => ({ ...table, ...legDown(leg, spine), ...(limbs === "contralateral" ? armBack(other(leg)) : {}) });
      const legProgress = (side: Side) =>
        marching
          ? (frame: Frame) => frame.pos[body.index[`ankle_${side}`]].y
          : (frame: Frame) => frame.pos[body.index[`knee_${side}`]].z;
      // The knee unfolds as the thigh lowers, together: led by the ankle's height alone, the raise lifted the leg
      // straight to 45° and the key at the top stayed in that basin, folded at the hips.
      const kneeWithThigh = (leg: Side): Goal => within(({ angles }) => deg(angles[`knee_${leg}.flex`] - angles[`hip_${leg}.flex`]), -6, 14, 80);
      // The moving arm sweeps overhead in step with the moving leg, never stalling upright or diving toward the hip.
      const armWithLeg = (arm: Side, leg: Side): Goal =>
        within(({ frame }) => armOverhead(body, frame, arm) - thighOut(body, frame, leg), -14, 14, 150);

      /** The part of the rep that lowers `leg` (and the opposite arm) to the floor and the part that lifts it back. */
      const parts = (leg: Side): WaypointSpec[] => {
        const arm = other(leg);
        const resting: Goal[] = [...legUp(body, other(leg)), ...(limbs === "contralateral" ? armUp(body, other(arm)) : [])];
        const stillOnes = [...legStill(body, other(leg)), ...(limbs === "contralateral" ? armStill(body, other(arm)) : [])];
        const moving: Goal[] = [
          kneeWithThigh(leg),
          ...(limbs === "contralateral" ? [armWithLeg(arm, leg), angleWithin(body, `elbow_${arm}.flex`, 0, 6, 60)] : []),
        ];
        const label = limbs === "contralateral" ? `${arm === "R" ? "Right" : "Left"} arm and ${leg === "L" ? "left" : "right"} leg` : `${leg === "L" ? "Left" : "Right"} leg`;
        return [
          {
            hints: reach(leg),
            goals: [...legReached(body, leg), ...(limbs === "contralateral" ? armReached(body, arm) : [])],
            along: [...resting, ...moving],
            still: stillOnes,
            duration: 2,
            hold: 0.2,
            progress: legProgress(leg),
            label: `${label} lower`,
          },
          {
            hints: table,
            goals: [...legUp(body, leg), ...(limbs === "contralateral" ? armUp(body, arm) : [])],
            along: [...resting, ...moving],
            still: stillOnes,
            duration: 1.5,
            hold: 0.1,
            progress: legProgress(leg),
            label: `${label} raise`,
          },
        ];
      };
      // Key 1 is the peak, so the loop starts on the tabletop the right leg's lift ends on.
      const [rightDown, rightUp] = parts("R");
      const [leftDown, leftUp] = parts("L");

      const spineHeld: Goal[] = [
        flat ? angleWithin(body, "lumbar.flex", 9, 11.5, 300) : angleWithin(body, "lumbar.flex", -1.2, 1.2, 400),
        flat ? angleWithin(body, "thoracic.flex", -3.5, -1, 300) : angleWithin(body, "thoracic.flex", 2.5, 5, 300),
        ...["lumbar", "thoracic"].flatMap((level) => [
          angleWithin(body, `${level}.twist`, -3, 3, marching ? 80 : 300),
          angleWithin(body, `${level}.bend`, -2, 2, 200),
        ]),
        within(({ frame }) => frame.pos[body.index.hip_L].y - frame.pos[body.index.hip_R].y, -0.005, 0.005, 200),
        within(({ frame }) => frame.pos[body.index.shoulder_L].y - frame.pos[body.index.shoulder_R].y, -0.005, 0.005, 200),
        // And square along the body: nothing else stops the whole lifter slowly turning on the floor over the rep.
        within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.006, 0.006, 200),
        within(({ frame }) => frame.pos[body.index.shoulder_L].z - frame.pos[body.index.shoulder_R].z, -0.006, 0.006, 200),
        // The trunk straight along the floor: the head and the shoulders over the middle of the pelvis.
        within(({ frame }) => anchorPoint(body, frame, "skullBack").x - frame.pos[body.index.pelvis].x, -0.01, 0.01, 300),
        within(({ frame }) => frame.pos[body.index.shoulder_L].x + frame.pos[body.index.shoulder_R].x - 2 * frame.pos[body.index.pelvis].x, -0.01, 0.01, 300),
        // Pin the pelvis in X and Z on kinematic solves (which do not read `steady`).
        ...(marching
          ? []
          : [
              within(({ frame }) => frame.pos[0].x, -0.002, 0.002, 1200),
              within(({ frame }) => frame.pos[0].z, -0.002, 0.002, 1200),
            ]),
        ...(limbs === "contralateral" ? [within(({ frame }) => anchorPoint(body, frame, "skullBack").y, -0.004, 0.006, 400)] : []),
        flat && limbs === "contralateral"
          ? angleWithin(body, "neck.flex", -9.2, -6.0, 160)
          : angleWithin(body, "neck.flex", -9.5, -5.5, limbs === "contralateral" ? 120 : 200),
        angleWithin(body, "neck.twist", -3, 3, 60),
        angleWithin(body, "neck.bend", -3, 3, 60),
        ...SIDES.flatMap((side) => [
          within(({ frame }) => sideSign(side) * (frame.pos[body.index[`knee_${side}`]].x - frame.pos[body.index.pelvis].x), 0.085, 0.14, 200),
          within(({ frame }) => sideSign(side) * (frame.pos[body.index[`ankle_${side}`]].x - frame.pos[body.index.pelvis].x), 0.085, 0.14, 200),
          angleWithin(body, `hip_${side}.abd`, -2, 10, 80),
          angleWithin(body, `hip_${side}.rot`, -8, 8, 80),
          angleWithin(body, `ankle_${side}.dorsi`, -25, 5, 20),
          angleWithin(body, `clavicle_${side}.prot`, marching ? -2 : 0, marching ? 12 : 8, marching ? 30 : 120),
          angleWithin(body, `clavicle_${side}.elev`, -2, marching ? 30 : 16, marching ? 30 : 80),
          ...(marching
            ? []
            : [
                // Keep hip and shoulder ball-joint rotation vectors unwound so LM steps never wrap past π radians.
                ...(["hip", "shoulder"] as const).map((j) => {
                  const d = body.joints[body.index[`${j}_${side}`]].dofStart;
                  const cap = j === "hip" ? 1.85 : 3.05;
                  return ({ q, push }: { q: ArrayLike<number>; push: (r: number) => void }) =>
                    push(150 * Math.max(0, Math.hypot(q[d], q[d + 1], q[d + 2]) - cap));
                }),
                angleWithin(body, `shoulder_${side}.plane`, 55, 110, 150),
                angleWithin(body, `shoulder_${side}.elev`, 84, 171, 150),
                angleWithin(body, `shoulder_${side}.twist`, -10, 10, 120),
                angleWithin(body, `elbow_${side}.flex`, 0, 5, 150),
                angleWithin(body, `forearm_${side}.pron`, -8, 8, 100),
                angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
                angleWithin(body, `wrist_${side}.dev`, -8, 8, 60),
              ]),
        ]),
      ];
      const spineSteady = [
        (frame: Frame) => frame.pos[0].x,
        (frame: Frame) => frame.pos[0].y,
        (frame: Frame) => frame.pos[0].z,
        (frame: Frame) => anchorPoint(body, frame, "headTop").z,
        (frame: Frame) => anchorPoint(body, frame, "blade_L").z,
        (frame: Frame) => anchorPoint(body, frame, "blade_R").z,
        // The back stays where it lies: held only along the body, a part of the rep can turn and roll the whole lifter
        // on the floor, which the next key then inherits.
        ...["skullBack", "blade_L", "blade_R"].map((a) => (frame: Frame) => anchorPoint(body, frame, a).x),
        ...["blade_L", "blade_R", "glute_L", "glute_R"].map((a) => (frame: Frame) => anchorPoint(body, frame, a).y),
        ...(marching
          ? [
              (frame: Frame) => frame.pos[body.index[`elbow_${BELLY}`]].x,
              (frame: Frame) => frame.pos[body.index[`elbow_${BELLY}`]].y,
              (frame: Frame) => frame.pos[body.index[`elbow_${BELLY}`]].z,
              (frame: Frame) => frame.pos[body.index[`wrist_${BELLY}`]].x,
              (frame: Frame) => frame.pos[body.index[`wrist_${BELLY}`]].y,
              (frame: Frame) => frame.pos[body.index[`wrist_${BELLY}`]].z,
            ]
          : []),
      ];

      const tabletopStart: FormCheck = {
        id: "tabletop",
        label: "Starts in tabletop",
        cue: cues.tabletop,
        evaluate: ({ angles, frames, top }) => {
          const a = angles[top];
          const thighs = SIDES.map((s) => thighOffPlumb(body, frames[top], s));
          const knees = SIDES.map((s) => deg(a[`knee_${s}.flex`]));
          const arms = marching ? [0] : SIDES.map((s) => armOffPlumb(body, frames[top], s));
          const pass = thighs.every((v) => v <= 8) && knees.every((v) => v >= 85 && v <= 95) && arms.every((v) => v <= 10);
          return {
            pass,
            measured: `thighs ${thighs.map((v) => v.toFixed(0)).join("/")}° off plumb, knees ${knees.map((v) => v.toFixed(0)).join("/")}°${marching ? "" : `, arms ${arms.map((v) => v.toFixed(0)).join("/")}° off plumb`}`,
          };
        },
      };
      const fullRange: FormCheck = {
        id: "full-range",
        label: "Arm and leg straight out parallel to the floor",
        cue: cues.range,
        evaluate: ({ angles, frames, bottom }) => {
          const legs: Side[] = limbs === "all" ? SIDES : ["L"];
          const arms: Side[] = limbs === "all" ? SIDES : limbs === "contralateral" ? ["R"] : [];
          const a = angles[bottom];
          const leg = Math.min(...legs.map((s) => thighOut(body, frames[bottom], s)));
          const knee = Math.max(...legs.map((s) => deg(a[`knee_${s}.flex`])));
          const armAt = arms.length ? Math.min(...arms.map((s) => armOverhead(body, frames[bottom], s))) : 90;
          const heel = Math.max(...legs.map((s) => lowest(body, frames[bottom], foot(s)))) * 100;
          return {
            pass: leg >= 80 && knee <= 10 && armAt >= 72 && heel <= 6,
            measured: `leg ${leg.toFixed(0)}° out from plumb toward the feet with the knee ${knee.toFixed(0)}° bent, heel ${heel.toFixed(1)} cm up${arms.length ? `, arm ${armAt.toFixed(0)}° back overhead` : ""}`,
          };
        },
      };
      const spineStill: FormCheck = {
        id: "spine-still",
        label: "Spine stays still",
        cue: cues.still,
        evaluate: ({ angles }) => {
          const span = (key: string) => {
            const values = angles.map((a) => deg(a[key]));
            return Math.max(...values) - Math.min(...values);
          };
          const lumbar = span("lumbar.flex");
          const thoracic = span("thoracic.flex");
          return { pass: lumbar <= 3 && thoracic <= 3, measured: `lumbar flexion moves ${lumbar.toFixed(1)}°, thoracic ${thoracic.toFixed(1)}°` };
        },
      };
      const lowBack: FormCheck = flat
        ? {
            id: "back-flat",
            label: "Lower back pressed flat",
            cue: cues.spine,
            evaluate: ({ frames, angles }) => {
              const gap = Math.max(...frames.map((frame) => anchorPoint(body, frame, "lowBack").y * 100));
              const flex = Math.min(...angles.map((a) => deg(a["lumbar.flex"])));
              return { pass: flex >= 8, measured: `lumbar spine flexed at least ${flex.toFixed(0)}° out of its arch, at most ${gap.toFixed(1)} cm over the spine's furrow` };
            },
          }
        : {
            id: "back-arched",
            label: "Lower back keeps its natural arch",
            cue: cues.spine,
            evaluate: ({ frames, angles }) => {
              const gaps = frames.map((frame) => anchorPoint(body, frame, "lowBack").y * 100);
              const flex = angles.map((a) => deg(a["lumbar.flex"]));
              const lo = Math.min(...gaps);
              const hi = Math.max(...gaps);
              return {
                pass: lo >= 3.5 && hi - lo <= 1 && Math.max(...flex.map(Math.abs)) <= 5,
                measured: `${lo.toFixed(1)} to ${hi.toFixed(1)} cm of space under the lower back, lumbar flexion ${Math.min(...flex).toFixed(0)}° to ${Math.max(...flex).toFixed(0)}°`,
              };
            },
          };
      const elbowsStraight: FormCheck = {
        id: "elbows-straight",
        label: "Elbows stay straight",
        cue: cues.range,
        evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`elbow_${s}.flex`]))), 10, "° of elbow bend"),
      };
      const othersStill: FormCheck = {
        id: "others-still",
        label: limbs === "contralateral" ? "The other arm and leg stay put" : "The other leg stays put",
        cue: cues.others ?? cues.still,
        evaluate: (context) =>
          everyFrame(
            context,
            (frame, a) =>
              Math.min(
                ...SIDES.map((leg) => {
                  const hip = thighOffPlumb(body, frame, leg);
                  const knee = Math.abs(deg(a[`knee_${leg}.flex`]) - 90);
                  const arm = limbs === "contralateral" ? armOffPlumb(body, frame, other(leg)) : 0;
                  return Math.max(hip, knee, arm);
                }),
              ),
            5,
            "° off the start position for the pair that should be resting",
          ),
      };
      const handsPlaced: FormCheck = {
        id: "hands-placed",
        label: "One hand beside the lower back on the floor",
        cue: cues.hands ?? cues.spine,
        evaluate: ({ frames }) => {
          let up = 0;
          let along = 0;
          for (const frame of frames) {
            const palm = anchorPoint(body, frame, `palm_${FLOOR_HAND}`);
            up = Math.max(up, palm.y * 100);
            along = Math.max(along, Math.abs(palm.z - anchorPoint(body, frame, "lowBack").z) * 100);
          }
          return { pass: up <= 1.5 && along <= 6, measured: `palm up to ${up.toFixed(1)} cm off the floor, ${along.toFixed(1)} cm along the body from the lower back` };
        },
      };

      const checks: FormCheck[] = [
        tabletopStart,
        fullRange,
        spineStill,
        lowBack,
        ...(limbs === "legs" ? [handsPlaced] : [elbowsStraight]),
        ...(limbs === "all" ? [] : [othersStill]),
      ];

      const common = {
        goals: [...back.goals, ...clearOfFloor(body), ...spineHeld, ...armsHeld, ...unwound(body), ...(marching ? [] : SIDES.map((side) => armInLine(body, side)))],
        // Arm-moving dead bugs suspend two to four long levers over a supine back contact with no hands on the floor;
        // least effort twists the trunk and drops limbs to dodge hip-flexor torque, so pose them kinematically.
        effort: marching,
        steady: spineSteady,
        keyGoals: { start: [], end: [] },
        stiffness: (marching
          ? { default: 0.3, root: 0.3 }
          : limbs === "contralateral"
            ? { default: 6, root: 15, lumbar: 18, thoracic: 18, neck: 10 }
            : { default: 3, root: 12, lumbar: 15, thoracic: 15, neck: 12 }) as Record<string, number>,
        ground: "glute_L",
        loads: [],
        grips: marching ? { [BELLY]: "open" as const, [FLOOR_HAND]: "flat-floor" as const } : ("relaxed" as const),
        support: { kind: "planted" as const, contacts: back.contacts, braces: marching ? [belly.brace] : [] },
        required: back.required,
        checks,
        cameraHint: { view: "Angle" as const, azimuthDeg: -62, elevationDeg: 22, zoom: 1.1 },
      };

      if (limbs === "all") {
        const end: PoseHints = { ...TABLE, ...SIDES.reduce((h, s) => ({ ...h, ...armBack(s), ...legDown(s, spine) }), {}) };
        return {
          ...common,
          hints: { start: TABLE, end },
          keyGoals: {
            start: SIDES.flatMap((s) => [...armUp(body, s), ...legUp(body, s)]),
            end: SIDES.flatMap((s) => [...armReached(body, s), ...legReached(body, s)]),
          },
          // Both sides move together: nothing else ties one leg's path to the other's between the keys.
          goals: [...common.goals, ...SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 0, 6, 60)), ...SIDES.map(kneeWithThigh), ...SIDES.map((s) => armWithLeg(s, s)), ...mirroredAbout(body, "pelvis", ["knee", "ankle"]), ...mirroredAbout(body, "thoracic", ["elbow", "wrist"])],
          tempo: hypertrophyTempo("toStart"),
          progress: legProgress("L"),
        };
      }
      return {
        ...common,
        hints: { start: table, end: reach("L") },
        waypoints: [rightUp, leftDown, leftUp, rightDown],
        loopMode: "cycle" as const,
        progress: marching ? (frame: Frame) => -legProgress("L")(frame) : legProgress("L"),
      };
    },
  });
}
