import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { Brace, FormCheck } from "../exercise";
import { deg, rad } from "../math";
import { checkFlatBack, checkNeutralNeck } from "../postures";
import { carryProp, graspProp } from "../grasp";
import { dumbbellProp, propHandles } from "../machines";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { heldArms, type ChestHold } from "./_g16-chest-weight";
import { checkArmsHeld, mirroredLegs, padGap } from "./_g16-ghd";
import { faceGap, hingeOffLegs, pelvisUnder120, romanChair } from "./_g16-roman-chair";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * The pad 3 cm down its rail: its top edge 7 cm under the hip joints and the tops of the hip bones about 11 cm above
 * it, "somewhat above the top of the pads", so the lower belly clears it at the bottom.
 */
const TRAVEL = -0.03;
const STANCE_X = 0.1;

export const RC_HINGE_CUES = {
  pad: "Adjust the height of the Roman chair’s pad to a level that positions the top of your hip bones somewhat above the top of the pads when you set up with your feet on the foot plate.",
  feet: "Step onto the foot plate one leg at a time with the back of your heels in contact with the back of the foot plate, so that the entirety of your soles are in contact with the foot plate.",
  top: "Squeeze your glutes to keep your torso up such that you can draw approximately a straight line from your legs through your hip and to your torso as opposed to having your torso bent over.",
  back: "Nearly all of the motion should occur from you moving at your hips as you keep your trunk in a static position that maintains the natural curvature of your lower back (as opposed to bending over by rounding your lower back).",
  neck: "Throughout your set, keep your lower back and neck near a neutral position, like you have when you are normally standing upright and looking straight ahead.",
  depth: "Most people will be able to descend until their shoulders are lower than their hips, but how deeply you are able to hinge without meaningfully rounding your lower back will be dependent on your hamstring flexibility.",
  knees: "Maintain a straight knee position, but you should avoid intentionally locking your knees out by squeezing your quads.",
  arms: "Maintain this arm position throughout your set.",
  lowering: "While keeping your core braced, hinge at your hips through your available range of motion in a controlled manner.",
};

export type HingeHold = ChestHold | "overhead" | "dumbbells";

const OVERHEAD_CUE = "With your elbows straightened, lift your arms up fully overhead to form a “Y-shape” with your torso.";
const GOBLET_CUE = "For this variation, you will be holding the weight to your chest.";
const HANG_CUE = "While holding the weight with your arms hanging down, lift your torso up through your hips until you can draw approximately a straight line from your legs through your hips and to your torso.";

const dumbbells = [dumbbellProp("dbL"), dumbbellProp("dbR")];
const dumbbellGrasps = SIDES.map((side, k) => graspProp(side, dumbbells[k].id, propHandles("prop-dumbbell").grip));

/** How far an elbow hangs off the plumb line from its shoulder, in metres. */
const elbowOffPlumb = (body: Body, frame: Frame, side: Side) => {
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  return Math.hypot(elbow.x - shoulder.x, elbow.z - shoulder.z);
};

const DUMBBELL_HEAD_RADIUS = 0.081;

/** What the arms do: the catalog's empty-handed positions or the weight at the chest, held through the set. */
function hingeArms(body: Body, hold: HingeHold) {
  if (hold === "overhead") {
    return {
      goals: SIDES.flatMap((side) => [
        // Short of straight overhead, where the arm's twist and plane turn over and the solve flipped between them.
        lockAngle(body, `shoulder_${side}.elev`, 153, 80),
        lockAngle(body, `shoulder_${side}.plane`, 38, 60),
        lockAngle(body, `elbow_${side}.flex`, 4, 60),
        lockAngle(body, `forearm_${side}.pron`, 10, 30),
        lockAngle(body, `clavicle_${side}.prot`, 0, 80),
        lockAngle(body, `clavicle_${side}.elev`, clavicleRhythm(153), 80),
        // Free hands hang to the end of the wrist's range unless held.
        lockAngle(body, `wrist_${side}.flex`, 0, 40),
        lockAngle(body, `wrist_${side}.dev`, 0, 40),
        lockAngle(body, `shoulder_${side}.twist`, 0, 60),
      ]),
      braces: [] as Brace[],
      bars: [] as [string, string][],
      plan: { grips: "relaxed" as const },
      hints: { "shoulder.elev": 153, "shoulder.plane": 38, "shoulder.twist": 0, "elbow.flex": 4, "forearm.pron": 10 },
      keyGoals: { start: [] as ReturnType<typeof angleWithin>[], end: [] as ReturnType<typeof angleWithin>[] },
      checks: (): FormCheck[] => [checkArmsHeld(OVERHEAD_CUE, 10)],
    };
  }
  if (hold === "dumbbells") {
    return {
      // "Grasp the weight you selected with straight elbows as your arms are directed down toward the ground"; at the
      // bottom of the 45° hinge straight arms reach the floor, so per the catalog's clearance rule the elbows bend
      // just enough to keep the dumbbells clear of the floor and front base frame.
      goals: SIDES.flatMap((side): Goal[] => [
        angleWithin(body, `elbow_${side}.flex`, 2, 90, 40),
        angleWithin(body, `forearm_${side}.pron`, 65, 90, 40),
        lockAngle(body, `shoulder_${side}.twist`, 0, 60),
        lockAngle(body, `wrist_${side}.flex`, 0, 40),
        lockAngle(body, `wrist_${side}.dev`, 0, 40),
        angleWithin(body, `clavicle_${side}.prot`, -4, 8, 60),
        ({ angles, push }) => push(80 * (angles[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(angles[`shoulder_${side}.elev`]))))),
        within(({ frame }) => elbowOffPlumb(body, frame, side), 0, 0.04, 200),
        within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).y - DUMBBELL_HEAD_RADIUS, 0.1, 1.5, 250),
      ]),
      braces: [] as Brace[],
      bars: [] as [string, string][],
      plan: {
        props: dumbbells,
        propState: (frame: Frame) => dumbbells.map((prop) => carryProp(body, frame, prop, dumbbellGrasps)),
        grasps: dumbbellGrasps,
        loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 0.5, grip: "hang" as const })),
      },
      hints: { "shoulder.elev": 45, "shoulder.plane": 80, "shoulder.twist": 0, "elbow.flex": 4, "forearm.pron": 80 },
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 2, 8, 80)),
        end: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 72, 84, 80)),
      },
      checks: (): FormCheck[] => [
        {
          id: "arms-hang",
          label: "Upper arms hang down, elbows straight at the top",
          cue: HANG_CUE,
          evaluate: (context) => {
            const topElbow = Math.max(...SIDES.map((s) => deg(context.angles[context.top][`elbow_${s}.flex`])));
            const plumb = everyFrame(context, (frame) => Math.max(...SIDES.map((s) => elbowOffPlumb(body, frame, s))) * 100, 6, " cm off plumb");
            return { pass: topElbow <= 10 && plumb.pass, measured: `top elbow ${topElbow.toFixed(0)}°; ${plumb.measured}` };
          },
        },
        {
          id: "weight-clear",
          label: "Dumbbells clear of the floor",
          cue: "If the weight contacts the ground before you have reached the end of your hip hinge range of motion, bend your elbows just enough to permit your full range of motion without the weight contacting the ground.",
          evaluate: ({ frames, bottom }) => {
            const clear = Math.min(...SIDES.map((s) => anchorPoint(body, frames[bottom], `grip_${s}`).y - DUMBBELL_HEAD_RADIUS)) * 100;
            return { pass: clear >= 2, measured: `dumbbells ${clear.toFixed(0)} cm above the floor at the bottom` };
          },
        },
      ],
    };
  }
  const arms = heldArms(body, hold);
  return {
    ...arms,
    keyGoals: { start: [] as ReturnType<typeof angleWithin>[], end: [] as ReturnType<typeof angleWithin>[] },
    checks: () => arms.checks(hold === "ball" ? GOBLET_CUE : RC_HINGE_CUES.arms),
  };
}

const across = new Vector3();
/** The pelvis's left-right axis in the world. */
const hipsAxis = (body: Body, frame: Frame) => across.set(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);

export interface RcHingeOptions {
  id: string;
  catalogId: string;
  name: string;
  hold: HingeHold;
  /** The ball's weight when the hold is one. */
  kg?: number;
  /**
   * One leg: the right works, its foot on the plate and its calf under the roller; the left rests its thigh on the pad
   * with the knee bent so "that side foot and shin [stay] just above the foot plate/lower leg roller".
   */
  singleLeg?: boolean;
}

const SINGLE_LEG_CUES = {
  free: "You can maintain a slight bend in your non-working side’s knee to keep that side foot and shin just above the foot plate/lower leg roller.",
  level: "Keep your shoulders level rather than letting one side drop lower than the other through trunk rotation.",
};

/**
 * The 45° Roman chair hip hinge: feet on the plate, Achilles under the roller, the fronts of the thighs on the pad, the
 * rigid trunk turning about the hips from in line with the legs down past level.
 */
export function rcHinge(o: RcHingeOptions) {
  const chair = romanChair(o.singleLeg ? -0.038 : TRAVEL);
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg ?? 0,
    loadUnit: "total",
    machines: chair.machine,
    setup(body) {
      const arms = hingeArms(body, o.hold);
      const working: readonly Side[] = o.singleLeg ? ["R"] : SIDES;
      const straight = (_f: Frame, a: Record<string, number>) => Math.max(...working.map((s) => deg(a[`knee_${s}.flex`])));
      const shouldersBelowHips = (frame: Frame) => {
        const i = body.index;
        return (frame.pos[i.hip_L].y + frame.pos[i.hip_R].y - frame.pos[i.shoulder_L].y - frame.pos[i.shoulder_R].y) / 2;
      };
      const checks: FormCheck[] = [
        {
          id: "pad-below-hips",
          label: "Hip bones above the pad's top, the hips free",
          cue: RC_HINGE_CUES.pad,
          evaluate: (context) => {
            const above = anchorPoint(body, context.frames[context.top], "iliac_L").sub(chair.padTop).dot(chair.face.up) * 100;
            const sunk = everyFrame(context, (frame) => -faceGap(body, frame, "pelvis", chair.face) * 100, 1, " cm of pelvis into the pad");
            return { pass: above >= 2 && above <= 14 && sunk.pass, measured: `hip bones ${above.toFixed(0)} cm above the pad's top; ${sunk.measured}` };
          },
        },
        {
          id: "in-line-at-top",
          label: "Torso in line with the legs at the top",
          cue: RC_HINGE_CUES.top,
          evaluate: ({ frames, top }) => {
            const off = hingeOffLegs(body, frames[top]);
            return { pass: Math.abs(off) <= 8, measured: `torso ${off.toFixed(0)}° off the line of the legs at the top` };
          },
        },
        {
          id: "depth",
          label: "Hinges until the shoulders are below the hips",
          cue: RC_HINGE_CUES.depth,
          evaluate: ({ frames, angles, bottom }) => {
            const hip = Math.min(...working.map((s) => deg(angles[bottom][`hip_${s}.flex`])));
            const below = shouldersBelowHips(frames[bottom]) * 100;
            return { pass: hip >= 70 && hip <= 95 && below > 0, measured: `hips flexed ${hip.toFixed(0)}°, shoulders ${below.toFixed(0)} cm below the hips at the bottom` };
          },
        },
        checkFlatBack(RC_HINGE_CUES.back, 8),
        checkNeutralNeck(RC_HINGE_CUES.neck, 12),
        {
          id: "knees-straight",
          label: "Knees straight, not locked",
          cue: RC_HINGE_CUES.knees,
          evaluate: (context) => everyFrame(context, straight, 10, "° of knee bend"),
        },
        chair.checkFeet(RC_HINGE_CUES.feet, working),
        ...(o.singleLeg
          ? [
              {
                id: "free-leg-clear",
                label: "Free shin just above the roller",
                cue: SINGLE_LEG_CUES.free,
                evaluate: (context) => {
                  const gap = Math.min(...context.frames.map((frame) => padGap(body, frame, "shank_L", chair.roller))) * 100;
                  return { pass: gap >= 0 && gap <= 14, measured: `left shin ${gap.toFixed(1)} cm off the roller at its closest` };
                },
              } satisfies FormCheck,
              {
                id: "shoulders-level",
                label: "Shoulders level",
                cue: SINGLE_LEG_CUES.level,
                evaluate: (context) =>
                  everyFrame(
                    context,
                    (frame) => {
                      const across = frame.pos[body.index.shoulder_L].clone().sub(frame.pos[body.index.shoulder_R]);
                      return Math.abs(deg(Math.asin(across.y / across.length())));
                    },
                    5,
                    "° of shoulder tilt",
                  ),
              } satisfies FormCheck,
            ]
          : []),
        ...arms.checks(),
        checkControlledLowering(RC_HINGE_CUES.lowering, "toStart"),
      ];
      const hip = chair.padTop.clone().addScaledVector(chair.face.up, 0.07).addScaledVector(chair.face.normal, 0.11);
      const hangs: Record<string, number> = o.hold === "dumbbells" ? { "shoulder.elev": 116, "shoulder.plane": 85, "elbow.flex": 78 } : {};
      const line = {
        "root.x": 0,
        "root.y": hip.y,
        "root.z": hip.z,
        "root.pitch": 45,
        "hip.flex": 0,
        "hip.abd": 3,
        "knee.flex": 4,
        ...(o.singleLeg ? { "knee_L.flex": 45, "ankle_L.dorsi": 15 } : {}),
        "ankle.dorsi": 0,
        "lumbar.flex": -2,
        "thoracic.flex": 2,
        "neck.flex": 0,
        ...arms.hints,
      };
      return {
        hints: { start: line, end: { ...line, "root.pitch": 116, "hip.flex": 72, ...hangs } },
        goals: [
          ...working.flatMap((side: Side) => [
            ...chair.foot(body, side, STANCE_X, o.singleLeg ? 320 : 150, o.singleLeg ? 0.203 : undefined),
            chair.calf(body, side),
            lockAngle(body, `knee_${side}.flex`, 4, 60),
          ]),
          ...SIDES.flatMap((side: Side) => [
            o.singleLeg && side === "R"
              ? within(({ frame }) => faceGap(body, frame, "thigh_R", chair.face), -0.016, 0.002, 250)
              : chair.thigh(body, side, o.singleLeg && side === "L" ? 120 : 200),
            angleWithin(body, `hip_${side}.abd`, 2, 8, 40),
            angleWithin(body, `hip_${side}.rot`, -6, 6, 40),
          ]),
          ...(o.singleLeg
            ? [
                // Bent knee and dorsiflexed ankle keep the free shin and foot clear above the ankle roller.
                angleWithin(body, "knee_L.flex", 42, 48, 60),
                (({ angles, push }) => push(140 * (angles["hip_L.flex"] - angles["hip_R.flex"]))) as Goal,
                // Square on the pad and centred on the midline: one leg alone lets the pelvis drift and roll.
                within(({ frame }) => frame.pos[body.index.pelvis].x, -0.005, 0.005, 300),
                within(({ frame }) => hipsAxis(body, frame).y, -0.015, 0.015, 400),
                within(({ frame }) => hipsAxis(body, frame).z, -0.015, 0.015, 400),
                within(({ frame }) => padGap(body, frame, "shank_L", chair.roller), 0.01, 0.09, 150),
                within(({ frame }) => padGap(body, frame, "foot_L", chair.roller), 0.012, 0.35, 180),
                lockAngle(body, "hip_R.abd", 3, 120),
                lockAngle(body, "hip_R.rot", 0, 80),
                lockAngle(body, "ankle_L.dorsi", 15, 30),
                ...["lumbar", "thoracic", "neck"].flatMap((j) => [lockAngle(body, `${j}.bend`, 0, 80), lockAngle(body, `${j}.twist`, 0, 80)]),
              ]
            : [o.hold === "crossed" ? mirroredLegs(body, 40) : mirrored(body, 40)]),
          pelvisUnder120(body),
          lockAngle(body, "lumbar.flex", -2, 80),
          lockAngle(body, "thoracic.flex", 2, 80),
          lockAngle(body, "neck.flex", 0, 30),
          ...arms.goals,
        ],
        effort: true,
        ...(o.singleLeg
          ? {
              steady: [
                (frame: Frame) => frame.pos[body.index.pelvis].x,
                (frame: Frame) => hipsAxis(body, frame).y,
                (frame: Frame) => hipsAxis(body, frame).z,
              ],
            }
          : {}),
        keyGoals: {
          start: [within(({ frame }) => rad(hingeOffLegs(body, frame)), rad(-3), rad(3), 300), ...arms.keyGoals.start],
          // The shoulders well below the hips, short of the hamstrings' end: see `pelvisUnder120` for why no deeper.
          end: [...working.map((side) => angleWithin(body, `hip_${side}.flex`, 71, 75, 200)), ...arms.keyGoals.end],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => rad(hingeOffLegs(body, frame)),
        ground: o.singleLeg ? "heel_R" : "heel_L",
        loads: [],
        ...arms.plan,
        support: {
          kind: "planted",
          passive: ["knee", "ankle"],
          ...(o.singleLeg ? { stance: "staggered" as const } : {}),
          contacts: [chair.padContact(SIDES.map((s) => `thighFrontMid_${s}`)), chair.calfContact(working), chair.soleContact(working)],
          braces: arms.braces,
          ...(arms.bars.length ? { bars: arms.bars } : {}),
        },
        required: chair.required(working, working),
        checks,
        tempo: hypertrophyTempo("toStart"),
        phaseLabels: ["Hinge down", "Stretch", "Lift", "Top"],
        cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 8 },
      };
    },
  });
}

