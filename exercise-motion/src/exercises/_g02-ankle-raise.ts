import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, HEEL_ONLY, palmContact, type CheckContext, type FormCheck } from "../exercise";
import { deg } from "../math";
import { adjustableBenchMachine } from "../machines";
import { wallPanelMachine } from "../machines/wall-panel";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, keepApart, lockAngle, mirrored, plantFootFlat, plantFootOnToeBreak, restOnPlane, within, type Goal } from "../solver";
import { sideName } from "./_dumbbells";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Ankle raises on flat ground (g02 dossier, "Ankle raises"). The two-legged calf raise stands free with the arms by the
 * sides, as its photos show; the single-leg one rests its working-side hand on the top of an upright bench backrest
 * beside it, as its photo shows (catalog: "a surface ... where you can place one hand"). The tib raise leans back
 * against a wall.
 */

const stand = POSTURE_HINTS.standing;
const BALL_Z = 0.1;
const TOE_OUT = 0.12;
/** The bench stands this far to the side of the midline; the hand rests on the inner half of its backrest's top. */
const BENCH_X = 0.48;
const HAND_IN = 0.04;

/** How far the trunk tilts off vertical, in degrees, either way. */
export function trunkTilt(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, up.y)));
}

const heelHeight = (body: Body, frame: Frame, side: Side) => anchorPoint(body, frame, `heel_${side}`).y;

/** Keeps each foot pointing the way it was planted: the toe break alone leaves the heel free to swing in or out. */
function footStraight(body: Body, side: Side, weight: number): Goal {
  const heel = new Vector3();
  const ball = new Vector3();
  return ({ frame, push }) => {
    anchorPoint(body, frame, `heel_${side}`, heel);
    anchorPoint(body, frame, `forefoot_${side}`, ball).sub(heel).setY(0).normalize();
    push(weight * (ball.x - sideSign(side) * Math.sin(TOE_OUT)));
  };
}

/** An arm hanging by the side, the hand beside the hip and clear of the thigh. */
function hangingArm(body: Body, side: Side): Goal[] {
  return [
    angleWithin(body, `elbow_${side}.flex`, 5, 10, 60),
    angleWithin(body, `shoulder_${side}.elev`, 8, 12, 60),
    angleWithin(body, `shoulder_${side}.plane`, -10, 10, 40),
    angleWithin(body, `shoulder_${side}.twist`, -10, 10, 40),
    angleWithin(body, `wrist_${side}.flex`, -10, 10, 40),
    angleWithin(body, `wrist_${side}.dev`, -10, 10, 40),
    within(({ frame }) => sideSign(side) * (anchorPoint(body, frame, `palm_${side}`).x - frame.pos[body.index[`hip_${side}`]].x), 0.11, 0.25, 40),
  ];
}

export interface CalfRaiseOptions {
  id: string;
  catalogId: string;
  name: string;
  /** The feet on the ground: both, or the left with the right lifted behind by bending the knee. */
  feet: Side[];
  /** The hand on the bench, which stands on that side; none for a free-standing raise. */
  hand?: Side;
  stanceX: number;
}

export function floorCalfRaise(o: CalfRaiseOptions) {
  const free = SIDES.filter((side) => !o.feet.includes(side));
  const hand = o.hand;
  const loose = SIDES.filter((side) => side !== hand);
  const s = hand ? sideSign(hand) : 1;
  const bench = hand ? adjustableBenchMachine({ backAngleDeg: 90, pos: [s * BENCH_X, 0, -0.05] }) : undefined;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: free.length ? "unilateral" : "bilateral",
    machines: bench,
    setup(body, ctx) {
      const freeLeg = Object.fromEntries(
        free.flatMap((side) => [
          [`hip_${side}.flex`, 5],
          [`hip_${side}.abd`, 5],
          [`knee_${side}.flex`, 80],
          [`ankle_${side}.dorsi`, -20],
        ]),
      );
      const armHints = hand
        ? {
            [`shoulder_${hand}.elev`]: 35,
            [`shoulder_${hand}.plane`]: 10,
            [`shoulder_${hand}.twist`]: 0,
            [`elbow_${hand}.flex`]: 40,
            [`forearm_${hand}.pron`]: 80,
          }
        : {};
      const tall: PoseHints = {
        ...stand,
        "hip.abd": free.length ? 2 : 6,
        "knee.flex": 2,
        "ankle.dorsi": 2,
        "toes.ext": 0,
        "shoulder.elev": 10,
        "elbow.flex": 8,
        ...armHints,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        ...freeLeg,
      };
      const ball = (side: Side) => new Vector3(sideSign(side) * o.stanceX, 0, BALL_Z);
      const handGoals: Goal[] = [];
      if (hand) {
        const raw = ctx.machine!.surfaces!.back_head;
        // Rest the palm on the cushion's top skin rather than sinking into the steel backrest spine below it.
        const top = { ...raw, origin: [raw.origin[0], raw.origin[1] + 0.014, raw.origin[2]] as [number, number, number] };
        const at = new Vector3(...top.origin).add(new Vector3(-s * HAND_IN, 0, 0));
        handGoals.push(
          // Fingers out along the top edge: the palm spans the pad's thickness instead of hanging off its front.
          ...braceHandOnSurface(body, hand, top, at, new Vector3(s, 0, 0.25), 200),
          angleWithin(body, `shoulder_${hand}.elev`, 20, 60, 40),
          angleWithin(body, `shoulder_${hand}.plane`, -10, 35, 30),
          angleWithin(body, `shoulder_${hand}.twist`, -25, 25, 30),
          angleWithin(body, `elbow_${hand}.flex`, 15, 75, 30),
          angleWithin(body, `wrist_${hand}.flex`, -40, 15, 30),
        );
      }
      return {
        hints: {
          start: tall,
          end: {
            ...tall,
            "root.y": stand["root.y"] + 0.09,
            "root.z": 0.04,
            "ankle.dorsi": -38,
            "toes.ext": 45,
            ...freeLeg,
          },
        },
        goals: [
          ...o.feet.flatMap((side) => [
            ...plantFootOnToeBreak(body, side, 0, ball(side), TOE_OUT, {
              weight: 220,
            }),
            angleWithin(body, `knee_${side}.flex`, 0, 6, 60),
            ...(free.length ? [angleWithin(body, `hip_${side}.flex`, -8, 6, 150)] : []),
            angleWithin(body, `ankle_${side}.inv`, -3, 3, 40),
            angleWithin(body, `hip_${side}.abd`, free.length ? 1 : 3, free.length ? 5 : 8, 40),
            angleWithin(body, `hip_${side}.rot`, -4, 4, 40),
            footStraight(body, side, 100),
          ]),
          ...(free.length ? [within(({ frame }) => frame.pos[0].x, 0.02, 0.08, 250)] : []),
          ...handGoals,
          ...loose.flatMap((side) => hangingArm(body, side)),
          ...(hand ? [] : [mirrored(body, 200)]),
          ...free.flatMap((side) => [
            // "lift the foot up off the ground by bending that knee": the foot behind, the thigh hanging beside the other.
            angleWithin(body, `knee_${side}.flex`, 82, 95, 80),
            angleWithin(body, `hip_${side}.flex`, 0, 10, 60),
            angleWithin(body, `ankle_${side}.dorsi`, -25, 0, 40),
            angleWithin(body, `hip_${side}.abd`, 11, 16, 80),
            angleWithin(body, `hip_${side}.rot`, -5, 5, 40),
            angleWithin(body, `toes_${side}.ext`, -3, 3, 40),
            within(({ frame }) => frame.pos[body.index[`knee_${o.feet[0]}`]].distanceTo(frame.pos[body.index[`knee_${side}`]]), 0.2, 0.3, 120),
            keepApart(body, [
              [`foot_${side}`, `shank_${o.feet[0]}`],
              [`shank_${side}`, `shank_${o.feet[0]}`],
            ]),
          ]),
          ...["lumbar.bend", "thoracic.bend", "lumbar.twist", "thoracic.twist", "neck.bend", "neck.twist"].map((key) => angleWithin(body, key, -3, 3, 60)),
          ...SIDES.flatMap((side) => [angleWithin(body, `clavicle_${side}.prot`, -6, 6, 40), angleWithin(body, `clavicle_${side}.elev`, -4, 6, 40)]),
          within(({ frame }) => trunkTilt(body, frame), 0, 4, 80),
          lockAngle(body, "lumbar.flex", 0, 16),
          lockAngle(body, "thoracic.flex", 0, 14),
          lockAngle(body, "neck.flex", 0, 8),
        ],
        effort: true,
        keyGoals: {
          start: o.feet.flatMap((side) => [
            within(({ frame }) => heelHeight(body, frame, side), 0, 0.003, 200),
            angleWithin(body, `ankle_${side}.dorsi`, 0, 6, 80),
            angleWithin(body, `hip_${side}.flex`, -4, 4, 60),
            // Flat on the floor, toes and all: the forefoot anchor rides the toes, so raised toes lift it off.
            angleWithin(body, `toes_${side}.ext`, -3, 3, 80),
          ]),
          end: o.feet.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -42, -36, 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => anchorPoint(body, frame, `heel_${o.feet[0]}`).y,
        ground: `forefoot_${o.feet[0]}`,
        grips: Object.fromEntries(SIDES.map((side) => [side, side === hand ? "flat-floor" : "relaxed"])) as Record<Side, "flat-floor" | "relaxed">,
        contacts: hand ? { "adjustable-bench.back_pad": { [`hand_${hand}`]: 0.02, [`forearm_${hand}`]: 0.01 } } : undefined,
        loads: [],
        // The balls of the feet carry the body; a palm on the bench only steadies it.
        support: {
          kind: "planted",
          contacts: [
            ...o.feet.map((side) =>
              footContact(side, {
                points: ["ballIn", "ballOut", "forefoot", "toe"],
              }),
            ),
            ...(hand ? [palmContact(hand)] : []),
          ],
        },
        required: [
          ...o.feet.flatMap((side) =>
            (["forefoot", "toe"] as const).map((part) => ({
              label: `${sideName(side)} ${part}`,
              anchor: `${part}_${side}`,
              surfaceY: 0,
            })),
          ),
          ...(hand
            ? [
                {
                  label: `${sideName(hand)} palm on the bench`,
                  anchor: `palm_${hand}`,
                  part: "adjustable-bench.back_pad",
                },
              ]
            : []),
        ],
        phaseLabels: ["Raise", "Top", "Lower", "Bottom"],
        checks: calfChecks(o.feet, free, hand),
        cameraHint: { view: "Side", azimuthDeg: -s * 70, elevationDeg: 8 },
      };
    },
  });
}

function calfChecks(feet: Side[], free: Side[], hand: Side | undefined): FormCheck[] {
  const single = free.length > 0;
  const raise = single
    ? "With the leg that is standing on the ground, raise your heel into the air through your ankle’s available range of motion while keeping that side’s knee straight and your trunk upright."
    : "Raise your heels into the air through the available range of motion of your ankles while keeping your knees straight and your trunk upright.";
  const lower = single
    ? "In a controlled manner, allow your heel to descend toward the ground while continuing to keep the knee straight on your working side."
    : "In a controlled manner, allow your heels to descend toward the ground while continuing to keep your knees straight.";
  const checks: FormCheck[] = [
    {
      id: "heels-down",
      label: "Heels touch the ground at the bottom",
      cue: single
        ? "Gently tap the ground with your heel at the bottom."
        : "After your heels touch the ground, alternate between raising and lowering your heels until you have completed your set.",
      evaluate: ({ body, frames, top }) => {
        const worst = Math.max(...feet.map((side) => heelHeight(body, frames[top], side)));
        return {
          pass: worst <= 0.01,
          measured: `heels ${(worst * 1000).toFixed(0)} mm off the floor at the bottom`,
        };
      },
    },
    {
      id: "full-raise",
      label: "Heels rise through the ankles' range",
      cue: raise,
      evaluate: ({ body, frames, angles, top, bottom }) => {
        const plantar = -Math.max(...feet.map((side) => deg(angles[bottom][`ankle_${side}.dorsi`])));
        const rise = Math.min(...feet.map((side) => frames[bottom].pos[body.index[`ankle_${side}`]].y - frames[top].pos[body.index[`ankle_${side}`]].y)) * 100;
        return {
          pass: plantar >= 30 && rise >= 7,
          measured: `ankles plantarflex ${plantar.toFixed(0)}° at the top, rise ${rise.toFixed(1)} cm`,
        };
      },
    },
    {
      id: "knees-straight",
      label: "Knees stay straight",
      cue: raise,
      evaluate: (context) => everyFrame(context, (_, a) => Math.max(...feet.map((side) => deg(a[`knee_${side}.flex`]))), 10, "° of knee bend"),
    },
    {
      id: "trunk-upright",
      label: "Trunk stays upright",
      cue: raise,
      evaluate: (context) => everyFrame(context, (frame) => trunkTilt(context.body, frame), 5, "° of trunk lean"),
    },
    ...(hand
      ? [
          {
            id: "hand-on-support",
            label: "Hand stays on the support",
            cue: "Place your hand onto the nearby surface for balance assistance. Maintain this hand contact throughout the set.",
            evaluate: (context: CheckContext) => {
              const start = anchorPoint(context.body, context.frames[0], `palm_${hand}`);
              return everyFrame(
                context,
                (frame) => anchorPoint(context.body, frame, `palm_${hand}`).distanceTo(start) * 100,
                2,
                " cm the palm moves on the bench",
              );
            },
          },
        ]
      : []),
    checkControlledLowering(lower, "toEnd"),
  ];
  if (single)
    checks.push({
      id: "free-foot",
      label: "The free foot stays off the ground",
      cue: "On the side you are not about to train, lift the foot up off the ground by bending that knee. Keep this foot in this position off the ground throughout the set.",
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => -Math.min(...free.flatMap((side) => ["heel", "toe", "forefoot"].map((a) => anchorPoint(context.body, frame, `${a}_${side}`).y))) * 100,
          -10,
          " cm (negative: the free foot this high)",
        ),
    });
  return checks;
}

/**
 * The tib raise's wall, and how far in front of it the heels stand. The buttocks and upper back both touch the wall,
 * so the trunk stands upright against it and the straight legs slope forward to the feet, the hips flexed (photo).
 */
const TIB_WALL_Z = -0.42;
const TIB_HEEL_Z = TIB_WALL_Z + 0.4;
const TIB_STANCE_X = 0.13;
const BACK = ["sacrum", "upperBack"] as const;

/** The tib raise: back and buttocks on a wall, feet walked out, the forefeet lifted on the heels. */
export function tibRaise(o: { id: string; catalogId: string; name: string }) {
  const wall = wallPanelMachine({ pos: [0, 0, TIB_WALL_Z] });
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: "bilateral",
    machines: wall,
    setup(body, ctx) {
      const face = ctx.machine!.surfaces!.face;
      const origin = new Vector3(...face.origin);
      const out = new Vector3(0, 0, 1);
      const flat: PoseHints = {
        ...stand,
        "root.y": 0.88,
        "root.z": TIB_WALL_Z + 0.13,
        "root.pitch": 0,
        "hip.flex": 18,
        "hip.abd": 4,
        "knee.flex": 2,
        "ankle.dorsi": -20,
        "shoulder.elev": 10,
        "shoulder.plane": 0,
        "elbow.flex": 10,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 8,
      };
      const lifted = { ...flat, "ankle.dorsi": 4 };
      return {
        hints: { start: flat, end: lifted },
        goals: [
          ...SIDES.map((side) => restOnPlane(body, `heel_${side}`, new Vector3(), new Vector3(0, 1, 0), 200, 0)),
          ...SIDES.map((side) => within(({ frame }) => anchorPoint(body, frame, `heel_${side}`).z, TIB_HEEL_Z - 0.003, TIB_HEEL_Z + 0.003, 200)),
          ...SIDES.map((side) =>
            within(({ frame }) => sideSign(side) * anchorPoint(body, frame, `heel_${side}`).x, TIB_STANCE_X - 0.01, TIB_STANCE_X + 0.01, 200),
          ),
          ...BACK.map((anchor) => restOnPlane(body, anchor, origin, out, 300, 0.006)),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `knee_${side}.flex`, 1, 4, 150),
            angleWithin(body, `hip_${side}.flex`, 8, 30, 60),
            angleWithin(body, `ankle_${side}.inv`, -3, 3, 40),
            angleWithin(body, `hip_${side}.rot`, -4, 4, 40),
            // The hands hang at the sides, off the thighs.
            angleWithin(body, `shoulder_${side}.elev`, 6, 18, 40),
            angleWithin(body, `elbow_${side}.flex`, 5, 20, 40),
          ]),
          // Square to the wall over the feet: nothing else stops the body sliding sideways along it.
          within(({ frame }) => frame.pos[0].x, -0.01, 0.01, 200),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.abd`, 3, 7, 60)),
          // The head stays off the wall, the neck tipping it forward.
          within(({ frame }) => anchorPoint(body, frame, "headBack").z - TIB_WALL_Z, 0.015, 1, 100),
          ...["lumbar", "thoracic", "neck"].flatMap((j) => [angleWithin(body, `${j}.bend`, -2, 2, 60), angleWithin(body, `${j}.twist`, -2, 2, 60)]),
          mirrored(body, 100),
          angleWithin(body, "lumbar.flex", -3, 3, 100),
          angleWithin(body, "thoracic.flex", -3, 3, 100),
          // Looking ahead, the head just off the wall.
          angleWithin(body, "neck.flex", 3, 15, 30),
        ],
        effort: true,
        keyGoals: {
          start: SIDES.map((side) => plantFootFlat(body, side, 0, new Vector3(sideSign(side) * TIB_STANCE_X, 0, TIB_HEEL_Z), 0, 120)).flat(),
          end: SIDES.map((side) => angleWithin(body, `ankle_${side}.dorsi`, 2, 8, 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => anchorPoint(body, frame, "toe_L").y,
        ground: "heel_L",
        loads: [],
        support: {
          kind: "planted",
          contacts: [...SIDES.map((side) => footContact(side, { points: HEEL_ONLY })), { kind: "rest", anchors: [...BACK], normal: [0, 0, 1] }],
        },
        required: [
          ...SIDES.map((side) => ({
            label: `${sideName(side)} heel`,
            anchor: `heel_${side}`,
            surfaceY: 0,
          })),
          ...BACK.map((anchor) => ({
            label: anchor === "sacrum" ? "Buttocks on the wall" : "Back on the wall",
            anchor,
            part: "wall-panel.face",
          })),
        ],
        phaseLabels: ["Lift", "Top", "Lower", "Bottom"],
        checks: tibChecks(),
        cameraHint: { view: "Side", azimuthDeg: -80, elevationDeg: 8 },
        waivers: [
          {
            rule: "heel-lift",
            reason:
              "The forefoot lifting off the floor about the planted heel is the exercise: \"While keeping your heels on the ground, lift up the rest of your feet off the ground through your available ankle range of motion.\"",
          },
        ],
      };
    },
  });
}

function tibChecks(): FormCheck[] {
  const offWall = (body: Body, frame: Frame, anchor: string) => anchorPoint(body, frame, anchor).z - TIB_WALL_Z;
  return [
    {
      id: "heels-down",
      label: "Heels stay on the ground",
      cue: "While keeping your heels on the ground, lift up the rest of your feet off the ground through your available ankle range of motion.",
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...SIDES.map((side) => heelHeight(context.body, frame, side))) * 100, 1, " cm heels off the floor"),
    },
    {
      id: "forefoot-up",
      label: "Forefeet lift through the ankles' range",
      cue: "While keeping your heels on the ground, lift up the rest of your feet off the ground through your available ankle range of motion.",
      evaluate: ({ body, frames, bottom }) => {
        const up = Math.min(...SIDES.map((side) => anchorPoint(body, frames[bottom], `forefoot_${side}`).y)) * 100;
        return {
          pass: up >= 6,
          measured: `balls of the feet ${up.toFixed(1)} cm up at the top`,
        };
      },
    },
    {
      id: "only-ankles",
      label: "Knees straight, hips still",
      cue: "As only your ankles move, continue keeping your knees straight while your buttocks and back remain in contact with the wall.",
      evaluate: (context) =>
        everyFrame(
          context,
          (_, a) =>
            Math.max(...SIDES.flatMap((side) => [deg(a[`knee_${side}.flex`]), Math.abs(deg(a[`hip_${side}.flex`] - context.angles[context.top][`hip_${side}.flex`]))])),
          5,
          "° of knee bend or hip movement",
        ),
    },
    {
      id: "back-on-wall",
      label: "Buttocks and back on the wall",
      cue: "As only your ankles move, continue keeping your knees straight while your buttocks and back remain in contact with the wall.",
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...BACK.map((anchor) => offWall(context.body, frame, anchor))) * 100, 1.5, " cm off the wall"),
    },
    {
      id: "soles-down",
      label: "Soles flat at the bottom",
      cue: "Reverse the motion by lowering your feet in a controlled manner until you have returned to the starting position with the soles of your feet fully contacting the ground.",
      evaluate: ({ body, frames, top }) => {
        const up =
          Math.max(...SIDES.flatMap((side) => ["heel", "ballIn", "ballOut", "toe"].map((p) => anchorPoint(body, frames[top], `${p}_${side}`).y))) * 100;
        return {
          pass: up <= 1,
          measured: `soles up to ${up.toFixed(1)} cm off the floor at the bottom`,
        };
      },
    },
    checkControlledLowering(
      "Reverse the motion by lowering your feet in a controlled manner until you have returned to the starting position with the soles of your feet fully contacting the ground.",
      "toEnd",
    ),
  ];
}
