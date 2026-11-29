import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { ExerciseSpec, FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg, rad } from "../math";
import { cableAttachment, cableEyeAt, cableRope, cableTether, propHandles, singleCableTowerMachine } from "../machines";
import { checkFlatBack, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { controlledReturn, PULL_PHASES, PULL_TEMPO } from "./_rows";
import { handSpan, soleContacts, spanOf, torsoLean } from "./_standing-cable";

/**
 * The pulley's outlet in front of the heels: as far back as the lifter walks before the stack lifts. The rope puts
 * its clamp a strand's length past the hands, so with it he stands further back.
 */
const PULLEY_Z = { bar: 0.8, rope: 1.0 };
const HEEL_Z = -0.08;
const REST_CABLE = 0.2;
/** "Moderately incline your torso", in degrees forward of upright. */
const INCLINE: [number, number] = [25, 55];
/** Half the distance between the hands on the bar: about shoulder width. */
const BAR_GRIP = 0.2;

const SET_UP = {
  torso:
    "Sit your buttocks back to hinge at your hips and moderately incline your torso while keeping your arms in line with the cable and your back flat.",
  line: "The appropriate degree of torso incline should allow you to draw a mostly straight line from your arms through your shoulders to your hips when viewed from the side.",
  sweep: "While keeping your elbows straightened and your torso inclined, sweep your arms down and back toward your sides in an arcing motion until your hands are right by your thighs.",
  still: "As your arms move through motion at your shoulders, the rest of your body should be stationary.",
};

/** The angle at the shoulders between the line to the hips and the line to the hands: 180 is straight. */
function armToTrunk(body: Body, frame: Frame): number {
  const shoulder = frame.pos[body.index.shoulder_L].clone().add(frame.pos[body.index.shoulder_R]).multiplyScalar(0.5);
  const hip = frame.pos[body.index.hip_L].clone().add(frame.pos[body.index.hip_R]).multiplyScalar(0.5);
  const hands = anchorPoint(body, frame, "grip_L").add(anchorPoint(body, frame, "grip_R")).multiplyScalar(0.5);
  return deg(hip.sub(shoulder).angleTo(hands.sub(shoulder)));
}

/** How far the arms point off the cable's line, in degrees. */
function armsOffCable(body: Body, frame: Frame, pulley: Vector3): number {
  const shoulder = frame.pos[body.index.shoulder_L].clone().add(frame.pos[body.index.shoulder_R]).multiplyScalar(0.5);
  const hands = anchorPoint(body, frame, "grip_L").add(anchorPoint(body, frame, "grip_R")).multiplyScalar(0.5);
  return deg(hands.clone().sub(shoulder).angleTo(pulley.clone().sub(hands)));
}

/** Scapulohumeral rhythm: the collarbones rise with the arms and drop as they sweep down. */
function claviclesWithArms(weight: number): Goal {
  return ({ angles: a, push }) => {
    for (const side of SIDES) {
      const want = rad(clavicleRhythm(deg(a[`shoulder_${side}.elev`])));
      push(weight * (a[`clavicle_${side}.elev`] - want));
    }
  };
}

const hip = new Vector3();

function hipPoint(body: Body, frame: Frame) {
  return hip.copy(frame.pos[body.index.hip_L]).add(frame.pos[body.index.hip_R]).multiplyScalar(0.5);
}

/** How far each hand sits from its thigh's front, in metres, and whether it is between hip and knee. */
function handsByThighs(body: Body, frame: Frame) {
  return SIDES.map((side) => {
    const hand = anchorPoint(body, frame, `grip_${side}`);
    const thigh = anchorPoint(body, frame, `thighFront_${side}`);
    const between =
      hand.y <= frame.pos[body.index[`hip_${side}`]].y + 0.05 && hand.y >= frame.pos[body.index[`knee_${side}`]].y;
    return { gap: hand.z - thigh.z, between };
  });
}

export function straightArmPulldown(options: {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  attachment: "bar" | "rope";
  gripCue: string;
}): ExerciseSpec {
  const { attachment } = options;
  const bar = cableAttachment("bar", "prop-straight-bar");
  const barHandle = propHandles("prop-straight-bar").grip;
  const checks: FormCheck[] = [
    {
      id: "elbows-straight",
      label: "Elbows stay straight",
      cue: SET_UP.sweep,
      evaluate: (context) =>
        everyFrame(
          context,
          (_frame, angles) => Math.max(deg(angles["elbow_L.flex"]), deg(angles["elbow_R.flex"])),
          15,
          "° of elbow bend",
        ),
    },
    {
      id: "torso-inclined",
      label: "Torso moderately inclined, held",
      cue: SET_UP.torso,
      evaluate: (context) => {
        const { lo, hi, range } = spanOf(context, (frame) => torsoLean(context.body, frame));
        return {
          pass: lo >= INCLINE[0] && hi <= INCLINE[1] && range <= 5,
          measured: `torso inclines ${lo.toFixed(0)}° to ${hi.toFixed(0)}° forward`,
        };
      },
    },
    {
      id: "straight-line",
      label: "Arms, shoulders and hips in a line at the top",
      cue: SET_UP.line,
      evaluate: ({ body, frames, top }) => {
        const angle = armToTrunk(body, frames[top]);
        return { pass: angle >= 150, measured: `arms meet the trunk at ${angle.toFixed(0)}° at the top (180 is straight)` };
      },
    },
    {
      id: "hands-by-thighs",
      label: "Hands finish right by the thighs",
      cue: SET_UP.sweep,
      evaluate: ({ body, frames, bottom }) => {
        const hands = handsByThighs(body, frames[bottom]);
        const worst = Math.max(...hands.map((h) => h.gap));
        return {
          pass: worst <= 0.1 && hands.every((h) => h.between && h.gap >= -0.02),
          measured: `hands finish ${(worst * 100).toFixed(0)} cm in front of the thighs, between hip and knee: ${hands.every((h) => h.between)}`,
        };
      },
    },
    {
      id: "body-still",
      label: "Only the arms move",
      cue: SET_UP.still,
      evaluate: (context) => {
        const { range } = spanOf(context, (frame) => torsoLean(context.body, frame));
        const z = spanOf(context, (frame) => hipPoint(context.body, frame).z).range;
        const y = spanOf(context, (frame) => hipPoint(context.body, frame).y).range;
        return {
          pass: range <= 5 && Math.max(z, y) <= 0.03,
          measured: `torso turns ${range.toFixed(1)}°, hips move ${(Math.max(z, y) * 100).toFixed(1)} cm`,
        };
      },
    },
    attachment === "bar"
      ? {
          id: "overhand",
          label: "Overhand grip",
          cue: options.gripCue,
          evaluate: (context) => {
            const { lo } = spanOf(context, (_frame, i) =>
              Math.min(...SIDES.map((side) => deg(context.angles[i][`forearm_${side}.pron`]))),
            );
            return { pass: lo >= 50, measured: `forearms turned at least ${lo.toFixed(0)}° toward overhand` };
          },
        }
      : {
          id: "palms-in",
          label: "Palms face each other",
          cue: options.gripCue,
          evaluate: ({ angles, top }) => {
            const worst = Math.max(...SIDES.map((side) => Math.abs(deg(angles[top][`forearm_${side}.pron`]))));
            return { pass: worst <= 30, measured: `forearms turned ${worst.toFixed(0)}° from palms-in at the top` };
          },
        },
    checkFlatBack(SET_UP.torso, 8),
    controlledReturn(
      "While you do not have to reverse the movement with an extremely slow tempo, you should avoid letting the cable abruptly swing your arms upward in an uncontrolled fashion.",
    ),
  ];

  const up = {
    ...POSTURE_HINTS.standing,
    "root.z": -0.1,
    "root.y": 0.88,
    "root.pitch": 38,
    "hip.flex": 50,
    "knee.flex": 16,
    "ankle.dorsi": 6,
    "neck.flex": -10,
    "clavicle.elev": 28,
    "clavicle.prot": -12,
    "shoulder.elev": 157,
    "shoulder.plane": 90,
    "shoulder.twist": 5,
    "elbow.flex": 5,
    "forearm.pron": attachment === "bar" ? 70 : 0,
    "wrist.flex": 0,
    "wrist.dev": 0,
  };

  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: options.loadKg,
    loadUnit: "total",
    machines: (body) => {
      const rope = cableRope(body, "rope");
      const eyeProp = attachment === "bar" ? bar : rope.knot;
      return singleCableTowerMachine({
        pulleyY: 5,
        pos: [0, 0, PULLEY_Z[attachment] + 0.31],
        restCable: REST_CABLE,
        handle: (_frame, _extras, propStates) => cableEyeAt(eyeProp, propStates[0]),
      });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const pulley = machine.pulleys!.pulley.pos;
      const pulleyPoint = new Vector3(...pulley);
      const rope = cableRope(body, "rope");
      const gL = graspProp("L", "bar", barHandle);
      const gR = graspProp("R", "bar", barHandle);
      const props = attachment === "bar" ? [bar] : rope.props;
      const cable = cableTether(
        "cable",
        machine as unknown as Parameters<typeof cableTether>[1],
        "pulley",
        attachment === "bar" ? bar : rope.knot,
        props,
      );
      const gripGoals: Goal[] =
        attachment === "bar"
          ? [
              ...holdGrasp(body, gL, ctx.live, { style: "overhand", weight: 90, align: 16, at: BAR_GRIP }),
              ...holdGrasp(body, gR, ctx.live, { style: "overhand", weight: 90, align: 16, at: -BAR_GRIP }),
              ...SIDES.map((side) => angleWithin(body, `forearm_${side}.pron`, 55, 85, 80)),
            ]
          : [
              rope.spanWithin(),
              rope.alongStrands(pulley),
              within(({ frame }) => handSpan(body, frame), 0.15, 1, 300),
              ...SIDES.map((side) => angleWithin(body, `forearm_${side}.pron`, -20, 25, 60)),
            ];
      return {
        hints: {
          start: up,
          end: { ...up, "clavicle.elev": 0, "clavicle.prot": -15, "shoulder.elev": 8 },
        },
        goals: [
          ...plantBothFeet(body, 0.13, HEEL_Z, 0.1, 0, 1000),
          mirrored(body, 80),
          // Square to the pulley: shoulders over the midline, shoulders and hips not turned.
          within(({ frame }) => frame.pos[body.index.shoulder_L].x + frame.pos[body.index.shoulder_R].x, -0.01, 0.01, 300),
          within(({ frame }) => frame.pos[body.index.shoulder_L].z - frame.pos[body.index.shoulder_R].z, -0.01, 0.01, 300),
          within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.01, 0.01, 300),
          ...gripGoals,
          within(({ frame }) => torsoLean(body, frame), INCLINE[0] + 3, INCLINE[1] - 3, 4),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `elbow_${side}.flex`, 0, 8, 80),
            angleWithin(body, `knee_${side}.flex`, 8, 30, 40),
            angleWithin(body, `hip_${side}.flex`, 30, 80, 40),
            angleWithin(body, `shoulder_${side}.elev`, 0, 165, 80),
            // The arms sweep straight down and back in front of the shoulders, not across the body.
            // The rope's ends spread to the thighs at the bottom, so its arms open a little to the sides.
            angleWithin(body, `shoulder_${side}.plane`, attachment === "rope" ? 65 : 85, 95, 150),
            angleWithin(body, `shoulder_${side}.twist`, -10, 20, 80),
            // The shoulder blades stay set and draw back as the arms sweep down; they don't reach forward after the bar.
            angleWithin(body, `clavicle_${side}.prot`, -20, -10, 80),
            // "Keep your elbows and wrists straight."
            angleWithin(body, `wrist_${side}.flex`, -15, 15, 80),
          ]),
          claviclesWithArms(36),
          // "Your back flat": the arms come in line with the trunk at the shoulders, not by arching the spine.
          lockAngle(body, "lumbar.flex", 0, 200),
          lockAngle(body, "thoracic.flex", 0, 200),
          lockAngle(body, "lumbar.bend", 0, 60),
          lockAngle(body, "thoracic.bend", 0, 60),
          lockAngle(body, "lumbar.twist", 0, 60),
          lockAngle(body, "thoracic.twist", 0, 60),
          lockAngle(body, "neck.flex", -10, 8),
        ],
        // Posed from the cues, not by least effort: they already fix everything but the shoulders (a held hinge,
        // straight elbows, the arms in the cable's line overhead and by the thighs below), and least effort only
        // found loopholes in the rest, turning the trunk toward the cable or reaching after it with the shoulder blades.
        keyGoals: {
          start: [
            // Arms overhead in the cable's line, and in line with the trunk.
            within(({ frame }) => armsOffCable(body, frame, pulleyPoint), 0, 10, 1),
            // "Mostly straight": short of straight overhead, where the shoulder's swing has no plane to keep.
            within(({ frame }) => armToTrunk(body, frame), 153, 162, 3),
          ],
          end: [
            ...SIDES.map((side) =>
              within(({ frame }) => {
                const hand = anchorPoint(body, frame, `grip_${side}`);
                return hand.z - anchorPoint(body, frame, `thighFront_${side}`).z;
              }, 0.02, 0.08, 300),
            ),
            // The rope's ends spread to the outsides of the thighs, which brings its clamp down clear of the hips; the bar's
            // grip already sets where the hands sit.
            ...(attachment === "rope"
              ? SIDES.map((side) =>
                  within(({ frame }) => {
                    const s = side === "L" ? 1 : -1;
                    return s * (anchorPoint(body, frame, `grip_${side}`).x - anchorPoint(body, frame, `thighFront_${side}`).x);
                  }, 0.09, 0.14, 300),
                )
              : []),
          ],
        },
        stiffness: { default: 1, root: 0.3 },
        progress: (frame) => -armToTrunk(body, frame),
        ground: "heel_L",
        props,
        propState: (frame) =>
          attachment === "bar" ? [carryProp(body, frame, bar, [gL, gR], { toward: pulley })] : rope.states(frame, pulley),
        grasps: attachment === "bar" ? [gL, gR] : rope.grasps,
        tethers: attachment === "bar" ? [cable.def] : [cable.def, ...rope.strands],
        tetherState: (frame, extras, propStates) =>
          attachment === "bar"
            ? [cable.state(frame, extras, propStates)]
            : [cable.state(frame, extras, propStates), ...rope.strandStates(frame, propStates[0])],
        loads: [
          {
            anchor: "grip_L",
            with: "grip_R",
            share: 1,
            grip: "hang",
            pulley: [pulley[0], pulley[1], pulley[2]],
            eye: attachment === "bar" ? 0.082 : rope.eyeFromHands(0.2),
            rest: REST_CABLE,
          },
        ],
        support: { kind: "standing" },
        required: soleContacts(),
        tempo: PULL_TEMPO,
        phaseLabels: PULL_PHASES,
        checks,
        cameraHint: { view: "Side", azimuthDeg: -115, elevationDeg: 8 },
      };
    },
  });
}
