import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { palmContact, type Contact, type FormCheck, type RequiredContact } from "../exercise";
import { deg } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, lockAngle, palmFlatOn, pin, restOnPlane, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * The donkey kick (g02 dossier, "Floor hip isolation"): on all fours on the palms, knees and tucked toes, the left
 * knee driven back and up, bent about 90°, until the thigh is about level, the rest of the body still.
 */

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();
/** Hands under the shoulders and knees under the hips, either side of the midline. */
const HAND_X = 0.2;
const KNEE_X = 0.1;
/** Where the knees rest, fore and aft; the trunk reaches forward from over them. */
const KNEE_Z = 0;

/** The thigh's slope off level, in degrees: positive with the knee above the hip. */
export function thighSlope(body: Body, frame: Frame, side: Side): number {
  const hip = frame.pos[body.index[`hip_${side}`]];
  const knee = frame.pos[body.index[`knee_${side}`]];
  return deg(Math.atan2(knee.y - hip.y, Math.hypot(knee.x - hip.x, knee.z - hip.z)));
}

/** How far a segment, from joint `a` down to joint `b`, leans off straight down, in degrees. */
function offVertical(body: Body, frame: Frame, a: string, b: string): number {
  const top = frame.pos[body.index[a]];
  const bottom = frame.pos[body.index[b]];
  return deg(Math.atan2(Math.hypot(bottom.x - top.x, bottom.z - top.z), top.y - bottom.y));
}

/** How far the pelvis rolls, in degrees: the left hip joint above the right. */
export function pelvisRoll(body: Body, frame: Frame): number {
  const l = frame.pos[body.index.hip_L];
  const r = frame.pos[body.index.hip_R];
  return deg(Math.atan2(l.y - r.y, l.x - r.x));
}

const KICK = "L" as const;
const STAY = "R" as const;
const TOES = ["forefoot", "toe"];

export function donkeyKick(o: { id: string; catalogId: string; name: string }) {
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: "unilateral",
    setup(body) {
      const fours: PoseHints = {
        "root.y": 0.5,
        "root.z": KNEE_Z,
        "root.pitch": 90,
        "hip.flex": 90,
        "hip.abd": 3,
        "knee.flex": 108,
        "ankle.dorsi": 10,
        "toes.ext": 70,
        [`knee_${KICK}.flex`]: 97,
        [`ankle_${KICK}.dorsi`]: -40,
        [`toes_${KICK}.ext`]: -15,
        "shoulder.elev": 88,
        "shoulder.plane": 90,
        "elbow.flex": 2,
        "wrist.flex": -85,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
      };
      const kicked: PoseHints = { ...fours, [`hip_${KICK}.flex`]: 0, [`knee_${KICK}.flex`]: 90, [`knee_${STAY}.flex`]: 108, [`ankle_${KICK}.dorsi`]: -25, [`toes_${KICK}.ext`]: -5 };
      const goals: Goal[] = [
        ...SIDES.flatMap((side) => [
          ...palmFlatOn(body, side, 0, new Vector3(sideSign(side) * 0.18, 0, 0.984), 250, -0.008),
          pin(body, `palm_${side}`, () => new Vector3(sideSign(side) * HAND_X, 0, 0.675), 200, "xz"),
          keepAbove(body, `fingertips_${side}`, 0.008, 120),
          // "your upper arms and thighs should be directed straight down".
          within(({ frame }) => offVertical(body, frame, `shoulder_${side}`, `elbow_${side}`), 0, 8, 100),
          lockAngle(body, `shoulder_${side}.elev`, 82, 100),
          lockAngle(body, `shoulder_${side}.plane`, 90, 150),
          lockAngle(body, `shoulder_${side}.twist`, 0, 150),
          lockAngle(body, `elbow_${side}.flex`, 10, 100),
          lockAngle(body, `forearm_${side}.pron`, 48, 120),
          lockAngle(body, `wrist_${side}.flex`, -77, 150),
          lockAngle(body, `wrist_${side}.dev`, 4, 150),
          lockAngle(body, `clavicle_${side}.prot`, 0, 150),
          lockAngle(body, `clavicle_${side}.elev`, 0, 150),
          ...(side === KICK
            ? [angleWithin(body, `hip_${side}.abd`, 2, 6, 200), angleWithin(body, `hip_${side}.rot`, -4, 4, 200)]
            : [lockAngle(body, `hip_${side}.flex`, 87, 200), lockAngle(body, `hip_${side}.abd`, 4, 200), lockAngle(body, `hip_${side}.rot`, 0, 200)]),
          angleWithin(body, `ankle_${side}.inv`, -3, 3, 40),
        ]),
        // The kneeling leg: knee and tucked toes on the floor, the thigh straight down.
        restOnPlane(body, `kneecap_${STAY}`, FLOOR, UP, 250, 0.004),
        pin(body, `kneecap_${STAY}`, () => new Vector3(-KNEE_X, 0, KNEE_Z), 200, "xz"),
        restOnPlane(body, `forefoot_${STAY}`, FLOOR, UP, 200, -0.002),
        restOnPlane(body, `toe_${STAY}`, FLOOR, UP, 200, -0.005),
        within(({ frame }) => offVertical(body, frame, `hip_${STAY}`, `knee_${STAY}`), 0, 4, 200),
        // The rig's toes extend to 75° at most, so with the thigh straight down the tucked toes only reach the floor
        // with the knee closed to about 105° and the ankle lifted on them.
        lockAngle(body, `toes_${STAY}.ext`, 71, 150),
        lockAngle(body, `knee_${STAY}.flex`, 110, 200),
        lockAngle(body, `ankle_${STAY}.dorsi`, 22, 120),
        // "keeping it bent by about 90 degrees" through the kick, always extending backward (never flexing into the chest).
        angleWithin(body, `hip_${KICK}.flex`, -10, 96, 150),
        angleWithin(body, `knee_${KICK}.flex`, 85, 98, 100),
        angleWithin(body, `ankle_${KICK}.dorsi`, -40, -15, 60),
        angleWithin(body, `toes_${KICK}.ext`, -20, 5, 40),
        ...["forefootTop", "toesTop"].map((p) => keepAbove(body, `${p}_${KICK}`, 0.015, 120)),
        // "Strive to maintain the natural curvature of your lower back as you avoid excessively arching or twisting it."
        lockAngle(body, "lumbar.flex", -4, 150),
        lockAngle(body, "thoracic.flex", -3, 150),
        lockAngle(body, "neck.flex", 0, 120),
        ...["lumbar", "thoracic", "neck"].flatMap((j) => [lockAngle(body, `${j}.bend`, 0, 120), lockAngle(body, `${j}.twist`, 0, 120)]),
        pin(body, "pelvis", () => new Vector3(0, 0.476, 0.005), 150, "xyz"),
        within(({ frame }) => pelvisRoll(body, frame), -2, 2, 150),
      ];
      const contacts: Contact[] = [
        ...SIDES.map((side) => palmContact(side)),
        { kind: "rest", anchors: [`kneecap_${STAY}`, ...TOES.map((p) => `${p}_${STAY}`)] },
        // The kicking leg's knee carries at the start and lifts off with it.
        { kind: "rest", anchors: [`kneecap_${KICK}`] },
      ];
      const required: RequiredContact[] = [
        ...SIDES.flatMap((side) => ["palmHeel", "knuckles"].map((p) => ({ label: `${side === "L" ? "Left" : "Right"} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 }))),
        { label: "Right knee on the floor", anchor: `kneecap_${STAY}`, surfaceY: 0 },
        ...TOES.map((p) => ({ label: `Right ${p} on the floor`, anchor: `${p}_${STAY}`, surfaceY: 0 })),
      ];
      return {
        hints: { start: fours, end: kicked },
        goals,
        effort: false,
        steady: [
          (frame) => frame.pos[0].y,
          (frame) => frame.pos[0].z,
          (frame) => frame.pos[body.index.thoracic].y,
          ...SIDES.flatMap((side) => [(frame: Frame) => anchorPoint(body, frame, `palm_${side}`).x, (frame: Frame) => anchorPoint(body, frame, `palm_${side}`).z]),
          (frame: Frame) => anchorPoint(body, frame, `toe_${STAY}`).z,
        ],
        keyGoals: {
          start: [
            // Only the knee carries at the start: the foot points back, the laces just off the floor, so the knee can
            // stay near 90° through the kick.
            restOnPlane(body, `kneecap_${KICK}`, FLOOR, UP, 150, 0.006),
            within(({ frame }) => offVertical(body, frame, `hip_${KICK}`, `knee_${KICK}`), 0, 4, 200),
            angleWithin(body, `knee_${KICK}.flex`, 94, 98, 100),
            angleWithin(body, `ankle_${KICK}.dorsi`, -45, -30, 60),
            angleWithin(body, `toes_${KICK}.ext`, -30, 0, 40),
            ...["forefootTop", "toesTop"].map((p) => keepAbove(body, `${p}_${KICK}`, 0.01, 80)),
            pin(body, `kneecap_${KICK}`, () => new Vector3(KNEE_X, 0, KNEE_Z), 200, "xz"),
          ],
          // Level behind the hip, not in front of it: the slope alone reads the same either way.
          end: [within(({ frame }) => thighSlope(body, frame, KICK), -4, 4, 200), angleWithin(body, `hip_${KICK}.flex`, -10, 10, 150), angleWithin(body, `knee_${KICK}.flex`, 85, 95, 100)],
        },
        stiffness: { default: 0.6, root: 0.6 },
        progress: (frame) => -frame.pos[body.index[`knee_${KICK}`]].z,
        ground: `kneecap_${STAY}`,
        loads: [],
        support: { kind: "planted", contacts },
        grips: { L: "flat-floor", R: "flat-floor" },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Kick", "Top", "Lower", "Bottom"],
        required,
        checks: donkeyChecks(),
        cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 12 },
      };
    },
  });
}

function donkeyChecks(): FormCheck[] {
  const drive = "While keeping one knee on the ground, drive your other knee backward and upward in an arcing manner while keeping it bent by about 90 degrees.";
  const arch = "Strive to maintain the natural curvature of your lower back as you avoid excessively arching or twisting it.";
  return [
    {
      id: "knee-90",
      label: "Kicking knee stays bent about 90°",
      cue: drive,
      evaluate: (context) => everyFrame(context, (_frame, a) => Math.abs(deg(a[`knee_${KICK}.flex`]) - 90), 10, "° off 90° of knee bend"),
    },
    {
      id: "thigh-level",
      label: "Thigh reaches about level",
      cue: "How high up you can lift your leg through hip motion will be affected by your individual hip mobility, but people can commonly reach the point at which the thigh is approximately parallel to the ground.",
      evaluate: ({ body, frames, bottom }) => {
        const slope = thighSlope(body, frames[bottom], KICK);
        return { pass: Math.abs(slope) <= 10, measured: `thigh ${slope.toFixed(0)}° off level at the top` };
      },
    },
    {
      id: "no-arch",
      label: "Lower back not arched or twisted",
      cue: arch,
      evaluate: (context) =>
        everyFrame(context, (frame, a) => Math.max(-deg(a["lumbar.flex"]) - 8, Math.abs(deg(a["lumbar.twist"])) - 5, Math.abs(pelvisRoll(context.body, frame)) - 5), 0, " (past 8° of arch or 5° of twist or roll)"),
    },
    {
      id: "all-fours",
      label: "Upper arms and thighs straight down at the start",
      cue: "In this “on all fours” position, your upper arms and thighs should be directed straight down such that they are approximately perpendicular to the ground.",
      evaluate: ({ body, frames, top }) => {
        const worst = Math.max(...SIDES.flatMap((side) => [offVertical(body, frames[top], `shoulder_${side}`, `elbow_${side}`), offVertical(body, frames[top], `hip_${side}`, `knee_${side}`)]));
        return { pass: worst <= 10, measured: `upper arms and thighs up to ${worst.toFixed(0)}° off vertical at the start` };
      },
    },
    {
      id: "body-still",
      label: "The rest of the body stays still",
      cue: "While motion occurs at your hip, the rest of your body should remain stationary throughout the exercise.",
      evaluate: (context) => {
        const start = context.frames[context.top].pos[0].clone();
        return everyFrame(context, (frame) => frame.pos[0].distanceTo(start) * 100, 2, " cm the pelvis moves");
      },
    },
    checkControlledLowering("There is no need to lower your leg with an extremely slow tempo, but you should actively control the descent, rather than letting your leg abruptly swing down.", "toEnd"),
  ];
}
