import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { wallPanelMachine } from "../machines/wall-panel";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, plantFootFlat, restOnPlane, within, type Goal } from "../solver";
import { sideName, SOLE_POINTS } from "./_dumbbells";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Wall sits and squats (g02 dossier, "Wall squats and sits"): the back and pelvis on a wall, the feet "about two foot
 * lengths in front of the wall", the back sliding down it until the thighs are about level. A sit holds the bottom; a
 * squat moves between straight knees and the bottom. The single-leg versions stand on the left foot with the right
 * leg held straight off the floor. The arms hang by the sides, the hands beside the hips clear of the thighs (catalog:
 * "resting by your sides"): crossed on the chest, one forearm lies over the other, which a two-sided hold can't mirror.
 */

/** The wall's face, 1 cm behind where the heels stood before stepping out "two foot lengths" (about 52 cm). */
const WALL_Z = -0.48;
const HEEL_Z = WALL_Z + 0.52;
const BACK = ["sacrum", "upperBack"] as const;
const OUT = new Vector3(0, 0, 1);

/** How far a body point sits in front of the wall's face, in metres. */
const offWall = (body: Body, frame: Frame, anchor: string) => anchorPoint(body, frame, anchor).z - WALL_Z;

/** The thigh's slope off level, in degrees: positive with the knee above the hip. */
function thighSlope(body: Body, frame: Frame, side: Side): number {
  const hip = frame.pos[body.index[`hip_${side}`]];
  const knee = frame.pos[body.index[`knee_${side}`]];
  return deg(Math.atan2(knee.y - hip.y, Math.hypot(knee.x - hip.x, knee.z - hip.z)));
}

/** How far the pelvis tips toward the left, in degrees: the left hip joint below the right. */
function pelvisTip(body: Body, frame: Frame): number {
  const l = frame.pos[body.index.hip_L];
  const r = frame.pos[body.index.hip_R];
  return deg(Math.atan2(r.y - l.y, l.x - r.x));
}

export interface WallSitOptions {
  id: string;
  catalogId: string;
  name: string;
  /** Hold the bottom (a sit) or move between straight knees and the bottom (a squat). */
  kind: "sit" | "squat";
  /** Both feet down, or the left alone with the right leg held straight. */
  legs: Side[];
  /** Heels either side of the midline: "near shoulder width" (both) or "near hip width" (single). */
  stanceX: number;
  checks: FormCheck[];
}

export function wallSit(o: WallSitOptions) {
  const free = SIDES.filter((side) => !o.legs.includes(side));
  const single = free.length > 0;
  const wall = wallPanelMachine({ pos: [0, 0, WALL_Z] });
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: single ? "unilateral" : "bilateral",
    machines: wall,
    setup(body, ctx) {
      const face = ctx.machine!.surfaces!.face;
      const origin = new Vector3(...face.origin);
      const freeLeg = (hip: number) => Object.fromEntries(free.flatMap((side) => [[`hip_${side}.flex`, hip], [`knee_${side}.flex`, 2], [`ankle_${side}.dorsi`, -5]]));
      const tall: PoseHints = {
        ...POSTURE_HINTS.standing,
        "root.z": WALL_Z + 0.12,
        "root.pitch": -8,
        "hip.flex": -6,
        "hip.abd": single ? 2 : 6,
        "knee.flex": 2,
        "ankle.dorsi": -6,
        "shoulder.elev": 20,
        "shoulder.plane": 40,
        "elbow.flex": 14,
        "forearm.pron": 0,
        ...freeLeg(50),
      };
      const sat: PoseHints = {
        ...tall,
        "root.y": 0.5,
        "root.pitch": -2,
        "hip.flex": 90,
        "knee.flex": 92,
        "ankle.dorsi": 4,
        ...freeLeg(88),
      };
      const feet = single
        ? plantFootFlat(body, "L", 0, new Vector3(o.stanceX, 0, HEEL_Z), 0, 350)
        : plantBothFeet(body, o.stanceX, HEEL_Z, 0.18, 0, 140);
      const goals: Goal[] = [
        ...feet,
        ...BACK.map((anchor) => restOnPlane(body, anchor, origin, OUT, 500, 0.006)),
        ...SIDES.flatMap((side) => [
          lockAngle(body, `clavicle_${side}.elev`, 0, 150),
          lockAngle(body, `clavicle_${side}.prot`, 4, 150),
          lockAngle(body, `shoulder_${side}.elev`, 20, 150),
          lockAngle(body, `shoulder_${side}.plane`, 40, 150),
          lockAngle(body, `shoulder_${side}.twist`, 0, 150),
          lockAngle(body, `elbow_${side}.flex`, 14, 150),
          lockAngle(body, `wrist_${side}.flex`, 0, 100),
          lockAngle(body, `wrist_${side}.dev`, 0, 100),
          lockAngle(body, `forearm_${side}.pron`, 0, 100),
        ]),
        ...(single ? [] : [mirrored(body, 60)]),
        ...(single ? [within(({ frame }) => frame.pos[0].x, 0.04, 0.11, 150)] : []),
        ...o.legs.flatMap((side) => [
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.02, 0.02, 300),
          angleWithin(body, `ankle_${side}.inv`, -4, 4, 120),
          angleWithin(body, `hip_${side}.rot`, -6, 6, 100),
        ]),
        ...free.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 4, 8, 80),
          // Straight and level beside the standing thigh, the free thigh abducts enough to clear it cleanly.
          angleWithin(body, `hip_${side}.abd`, 15, 22, 120),
          angleWithin(body, `hip_${side}.rot`, -4, 4, 30),
          // "lift the other foot up off the ground": the heel well clear of it.
          within(({ frame }) => anchorPoint(body, frame, `heel_${side}`).y, 0.08, 2, 100),
        ]),
        // "Keep the top of your hip bones level", and keep the back of the head clear of the wall.
        within(({ frame }) => pelvisTip(body, frame), -2, 2, 60),
        within(({ frame }) => anchorPoint(body, frame, "headBack").z - WALL_Z, 0.02, 1, 150),
        lockAngle(body, "lumbar.flex", 0, 60),
        lockAngle(body, "thoracic.flex", 0, 60),
        lockAngle(body, "neck.flex", 4, 80),
        ...["lumbar", "thoracic", "neck"].flatMap((j) => [lockAngle(body, `${j}.bend`, 0, 80), lockAngle(body, `${j}.twist`, 0, 80)]),
      ];
      const bottom: Goal[] = [
        ...o.legs.map((side) => within(({ frame }) => thighSlope(body, frame, side), -4, 4, 300)),
        // A sit's free leg is straight and just under level so the hamstring stays comfortably inside its passive range.
        ...(o.kind === "sit" ? free.map((side) => within(({ frame }) => thighSlope(body, frame, side), -9, -3, 120)) : []),
      ];
      const sit = o.kind === "sit";
      return {
        hints: { start: sit ? sat : tall, end: sat },
        isometric: sit,
        goals: [...goals, ...(sit ? bottom : []), ...(single && !sit ? free.map((side) => angleWithin(body, `hip_${side}.flex`, 45, 90, 60)) : [])],
        effort: !single && !sit,
        keyGoals: {
          start: sit ? [] : o.legs.map((side) => angleWithin(body, `knee_${side}.flex`, 2, 6, 100)),
          end: sit ? [] : bottom,
        },
        stiffness: single && !sit ? { default: 0.6, root: 0.5 } : { default: 0.3, root: 0.3 },
        progress: (frame) => -frame.pos[body.index[`hip_${o.legs[0]}`]].y,
        ground: `heel_${o.legs[0]}`,
        loads: [],
        support: {
          kind: "planted",
          contacts: [...o.legs.map((side) => footContact(side)), { kind: "rest", anchors: [...BACK], normal: [0, 0, 1] }],
        },
        tempo: sit ? undefined : hypertrophyTempo("toStart"),
        phaseLabels: sit ? ["Hold", "Hold", "Hold", "Hold"] : ["Lower", "Bottom", "Stand", "Top"],
        required: [
          ...o.legs.flatMap((side) => SOLE_POINTS.map((part) => ({ label: `${sideName(side)} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 }))),
          ...BACK.map((anchor) => ({ label: anchor === "sacrum" ? "Pelvis on the wall" : "Upper back on the wall", anchor, part: "wall-panel.face", allowSlide: !sit })),
        ],
        checks: [
          ...wallChecks(o, free),
          ...o.checks,
          ...(sit ? [] : [checkControlledLowering("Bend at your knee and hip to squat down as you slide your back down the wall in a controlled manner.", "toStart")]),
        ],
        cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 8 },
      };
    },
  });
}

function wallChecks(o: WallSitOptions, free: Side[]): FormCheck[] {
  const sit = o.kind === "sit";
  const checks: FormCheck[] = [
    {
      id: "thighs-parallel",
      label: "Thighs about parallel to the floor",
      cue: "Bend at your knees and hips to squat down as you slide your back down the wall in a controlled manner until your thighs are approximately parallel to the ground.",
      evaluate: sit
        ? (context) => everyFrame(context, (frame) => Math.max(...o.legs.map((side) => Math.abs(thighSlope(context.body, frame, side)))), 10, "° off level")
        : ({ body, frames, bottom }) => {
            const off = Math.max(...o.legs.map((side) => Math.abs(thighSlope(body, frames[bottom], side))));
            return { pass: off <= 10, measured: `thigh ${off.toFixed(0)}° off level at the bottom` };
          },
    },
    {
      id: "back-on-wall",
      label: "Pelvis and upper back on the wall",
      cue: "Keep the soles of your feet fully in contact with the ground as you continue keeping your back and pelvis in contact with the wall.",
      evaluate: (context) => everyFrame(context, (frame) => Math.max(...BACK.map((anchor) => offWall(context.body, frame, anchor))) * 100, 1.5, " cm off the wall"),
    },
    {
      id: "knees-over-feet",
      label: "Knees in line with the feet",
      cue: "Keep your knees aligned with your feet rather than letting either knee cave inward relative to that side's foot.",
      evaluate: (context) => everyFrame(context, (frame) => Math.max(...o.legs.map((s) => Math.abs(kneeOffFootLine(context.body, frame, s)))) * 100, 4, " cm off the foot line"),
    },
    {
      id: "hands-off-legs",
      label: "Hands off the legs",
      cue: "So long as you do not place them on your legs, you can position your hands wherever you prefer, such as resting by your sides or crossed on your shoulders.",
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) =>
            -Math.min(...SIDES.flatMap((h) => SIDES.map((t) => anchorPoint(context.body, frame, `palm_${h}`).distanceTo(anchorPoint(context.body, frame, `thighFront_${t}`))))) * 100,
          -8,
          " cm (negative: the hands this far from the thighs)",
        ),
    },
  ];
  if (free.length) {
    checks.push(
      {
        id: "hips-level",
        label: "Hip bones level",
        cue: "Keep the top of your hip bones level with each other to the best of your ability, rather than letting the hip bone on the side of your free leg (not in contact with the ground) drop down.",
        evaluate: (context) => everyFrame(context, (frame) => Math.abs(pelvisTip(context.body, frame)), 5, "° of pelvis tilt"),
      },
      {
        id: "free-foot-up",
        label: "Free foot off the ground, knee straight",
        cue: sit
          ? "Shift your bodyweight onto one foot and lift the other foot up off the ground by straightening that side's knee."
          : "Shift your bodyweight onto one foot and lift the other foot up off the ground by marching that side's leg up while keeping its knee straightened.",
        evaluate: (context) =>
          everyFrame(
            context,
            (frame, a) => Math.max(...free.map((side) => Math.max(deg(a[`knee_${side}.flex`]) - 10, (0.05 - anchorPoint(context.body, frame, `heel_${side}`).y) * 100))),
            0,
            " (knee past 10° or heel under 5 cm)",
          ),
      },
    );
  }
  if (!sit)
    checks.push({
      id: "knee-straight-top",
      label: "Knee straight at the top",
      cue: "Reverse the movement by pressing through the ground to squat up as you extend (straighten) your knee and hip until you have returned to the starting position with your torso fully lifted up and your knee straightened.",
      evaluate: ({ angles, top }) => {
        const knee = Math.max(...o.legs.map((side) => deg(angles[top][`knee_${side}.flex`])));
        return { pass: knee <= 8, measured: `knee ${knee.toFixed(0)}° bent at the top` };
      },
    });
  return checks;
}
