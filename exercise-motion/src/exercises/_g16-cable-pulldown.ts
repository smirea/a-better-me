import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck, RuleWaiver } from "../exercise";
import { carryProp, graspHandleAt, graspProp, gripCenter, holdGrasp, keepGraspSpan, propHandleWorld, type Grasp } from "../grasp";
import type { HandleSpec } from "../contracts";
import { handOnThigh } from "../postures";
import { clamp, deg, rad, type Vec3 } from "../math";
import { cableAttachment, cableEye, cableEyeAt, cableTether, latPulldownMachine, propHandles } from "../machines";
import type { CableAttachment } from "../machines";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, pin, plantFoot, restOnPlane, within, type Goal } from "../solver";
import { controlledReturn, elbowBehind, PULL_PHASES, PULL_TEMPO } from "./_rows";
import { elbowBelow, elbowOut, elbowOutsideWrist, forearmOffCable, LEANING, pelvisTilt, squareTrunk, torsoLean, upperChest } from "./_g16-pulldown-shared";

export { elbowOut, SHARED_CUES } from "./_g16-pulldown-shared";

/**
 * Cable length, pulley to the attachment's eye, with the stack on its pin. The resting attachment hangs above a
 * seated lifter's reach: he stands to take it and sits down with the stack lifted, so the cable is loaded at the top.
 */
const REST_CABLE = 0.15;
/** How far the lat bar's cranked eye rides above the grips. */
const LAT_BAR_EYE = 0.07;
/** The pelvis sits this far ahead of the seat pad's rear edge: the middle of the pad. */
const SEAT_Z = 0.18;
/**
 * Behind the neck the lifter sits forward on the pad, tipped a few degrees forward, so his head comes in front of the
 * cable's line and the bar passes behind it. Further forward the roller would sit over his hip crease.
 */
const NECK_SEAT_Z = 0.2;

/** How far forward of straight up an arm points, in degrees, seen from the side. */
function armForward(body: Body, frame: Frame, side: Side) {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const grip = anchorPoint(body, frame, `grip_${side}`);
  return deg(Math.atan2(grip.z - shoulder.z, grip.y - shoulder.y));
}
/** What the hands hold. */
export type PulldownHold =
  | { kind: "lat-bar"; grip: number; style: "overhand" | "underhand" }
  | { kind: "v-bar" }
  | { kind: "parallel-bar"; pair: "mid" | "wide" }
  | { kind: "d-handle" };

/** The cues the checks quote, each as the exercise's catalog entry words it. */
export interface PulldownCues {
  /** The torso's set: a slight lean back held, or upright for behind the neck. */
  torso: string;
  armsUp: string;
  finish: string;
  elbows: string;
  scapulae: string;
  feet: string;
  lower: string;
  /** "The bony prominence on the back of each elbow should be pointing predominantly forward". */
  elbowPoint?: string;
  /** "Keep your elbows aligned with your wrists". */
  elbowsOverWrists?: string;
  /** "Keep your forearm aligned in the same direction as the cable". */
  forearmOnCable?: string;
  /** "Nod your head to bring your chin closer toward your chest". */
  chin?: string;
}

export interface CablePulldownOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  hold: PulldownHold;
  /**
   * `chest`: the attachment to the upper chest with the elbows down by the sides. `side`: one hand to the side of
   * the upper chest. `neck`: a wide bar behind the head to the upper back, seated upright at the front of the seat.
   */
  finish: "chest" | "side" | "neck";
  cues: PulldownCues;
  hints: { up: PoseHints; down: PoseHints };
  /** Where the elbows finish against the torso's side, metres behind the shoulders (`elbowBehind`). */
  elbowsBehind?: [number, number];
  /** Keep the forearms stacked under the hands seen from the front, within this many metres. */
  forearmsStacked?: [number, number];
  /** The upper arms sweep past the ribs: keep them out of the chest. */
  armsPastRibs?: boolean;
  /**
   * How far out from its shoulder each elbow travels the whole way down, in metres: the arm stays in one plane rather
   * than drawing in across the chest and flaring back out.
   */
  elbowLane?: [number, number];
  /** The elbows finish down by the sides, not out from them: their reach out from the shoulders, in metres. */
  elbowsTucked?: [number, number];
  /** Hold the shoulder blades round the ribs with a soft spring rather than a window, for grips whose blades bounce off its edges. */
  softBlades?: boolean;
  /** Spread the rep over the elbow's bend as well as the hands' drop, for grips whose elbows bend fast at the top. */
  bendProgress?: number;
  thighPadOffset: number;
  goals?: (body: Body) => Goal[];
  checks?: FormCheck[];
  waivers?: RuleWaiver[];
}

/**
 * A seated pulldown on the single-cable lat pulldown station: thighs under the roller, feet flat, the torso held in
 * the set the instructions give, arms straight overhead at the top, and the attachment pulled down its cable to the
 * finish the variation names. The grip, the attachment and the finish are what the catalog's variations differ in.
 */
export function cablePulldown(options: CablePulldownOptions) {
  const { hold, finish } = options;
  const kind: CableAttachment =
    hold.kind === "lat-bar" ? "prop-lat-bar" : hold.kind === "v-bar" ? "prop-v-bar" : hold.kind === "parallel-bar" ? "prop-parallel-bar" : "prop-d-handle";
  const held = cableAttachment("bar", kind);
  const handles = propHandles(kind);
  const one = hold.kind === "d-handle";
  /** The working sides: the right arm alone on the single-arm pulldown. */
  const working: Side[] = one ? ["R"] : [...SIDES];
  const handleOf = (side: Side) =>
    hold.kind === "lat-bar" || hold.kind === "d-handle"
      ? handles.grip
      : hold.kind === "v-bar"
        ? handles[`grip_${side}`]
        : handles[`${hold.pair}_${side}`];
  const graspOf = (side: Side): Grasp => graspProp(side, "bar", handleOf(side));
  // The lat bar's eye rides on the bar; a handled attachment stands up under its cable with the eye well above.
  const eyeAbove = hold.kind === "lat-bar" ? LAT_BAR_EYE : Math.hypot(...cableEye(kind));
  const neck = finish === "neck";
  const leanRange: [number, number] = neck ? [-5, -1] : [7, 17];
  // The single-arm lifter sits toward his free side so the working shoulder comes under the pulley.
  const seatX = one ? 0.17 : 0;
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: options.loadKg,
    loadUnit: one ? "perSide" : "total",
    ...(one ? { laterality: "unilateral" as const } : {}),
    machines: () =>
      latPulldownMachine({
        thighPadOffset: options.thighPadOffset,
        restCable: REST_CABLE,
        bar: (_frame, _extras, propStates) => cableEyeAt(held, propStates[0]),
      }),
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat = machine.surfaces!.seat;
      const pulley = machine.pulleys!.pulley.pos as Vec3;
      const grasps = working.map(graspOf);
      const handOfD = handleOf("R");
      const tether = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", held, [held]);
      const pelvisZ = seat.origin[2] + (neck ? NECK_SEAT_Z : SEAT_Z);
      const seatAt = new Vector3(seatX, seat.origin[1] - 0.006, pelvisZ);
      const thighs: Side[] = one ? ["R"] : [...SIDES];
      const handOptions = (side: Side) =>
        hold.kind === "lat-bar"
          ? { style: hold.style, at: sideSign(side) * hold.grip }
          : { palm: hold.kind === "parallel-bar" && hold.pair === "wide" ? 3 : 12 };
      const sitting = { "root.x": seatX, "root.y": seat.origin[1] + 0.09, "root.z": pelvisZ };

      const chestGoal: Goal = ({ frame, push }) => {
        const hand = new Vector3();
        const chest = new Vector3();
        for (const side of working) {
          anchorPoint(body, frame, `grip_${side}`, hand);
          upperChest(body, frame, hand.y, chest);
          push(300 * Math.min(0, hand.z - (chest.z + clearance)));
        }
      };
      const clearance = hold.kind === "v-bar" ? 0.1 : hold.kind === "parallel-bar" ? 0.07 : hold.kind === "lat-bar" && hold.grip < 0.2 ? 0.04 : 0.02;
      const toChest: Goal = ({ frame, push }) => {
        const hand = new Vector3();
        const chest = new Vector3();
        for (const side of working) {
          anchorPoint(body, frame, `grip_${side}`, hand);
          upperChest(body, frame, hand.y, chest);
          push(300 * (hand.y - chest.y));
          push(300 * (hand.z - (chest.z + clearance)));
        }
      };
      // Behind the neck the bar's middle passes behind the head and finishes on the upper traps.
      const behindHead: Goal = ({ frame, push }) => {
        const hands = SIDES.map((s) => anchorPoint(body, frame, `grip_${s}`));
        const z = (hands[0].z + hands[1].z) / 2;
        const back = anchorPoint(body, frame, "skullBack").z;
        push(300 * Math.max(0, z - (back - 0.03)));
      };
      const toTraps: Goal = ({ frame, push }) => {
        const hands = SIDES.map((s) => anchorPoint(body, frame, `grip_${s}`));
        const neckBack = anchorPoint(body, frame, "neckBack");
        const y = (hands[0].y + hands[1].y) / 2;
        push(300 * Math.max(0, y - (neckBack.y + 0.05)));
      };
      const torso: Goal = ({ frame, push }) => {
        const lean = torsoLean(body, frame);
        push(300 * rad(Math.max(0, leanRange[0] - lean) + Math.max(0, lean - leanRange[1])));
      };
      const rhythm: Goal = ({ angles: a, push }) => {
        for (const side of SIDES) push(36 * (a[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(a[`shoulder_${side}.elev`])))));
      };
      const goals: Goal[] = [
        // On one cable both feet go to the free side of the thigh pad's post, the working leg's knee just clear of it.
        ...SIDES.flatMap((side) =>
          plantFoot(body, side, new Vector3(seatX + (one ? (side === "L" ? 0.2 : 0) : sideSign(side) * 0.16), 0, pelvisZ + 0.4), 0.1, 80),
        ),
        pin(body, "pelvisBottom", () => seatAt, 400),
        ...thighs.map((side) => {
          const pad = machine.surfaces![`thigh_pad_${side}`];
          return restOnPlane(body, `thighFrontMid_${side}`, new Vector3(...pad.origin), new Vector3(...pad.normal), 50, 0.01);
        }),
        torso,
        ...(one ? [] : [mirrored(body, 40)]),
        rhythm,
        // The blades glide a little round the ribs with the arms, never rolled forward at the bottom or pinned back at the top.
        ...SIDES.map((side) => (options.softBlades ? lockAngle(body, `clavicle_${side}.prot`, -4, 25) : angleWithin(body, `clavicle_${side}.prot`, -15, 8, 60))),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 200, align: 16, wrist: 1, ...handOptions(g.side) })),
        lockAngle(body, "lumbar.flex", -3, 30),
        lockAngle(body, "thoracic.flex", -3, 30),
        ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 75, 100, 80)),
        ...(neck ? [angleWithin(body, "neck.flex", 16, 18, 150)] : [lockAngle(body, "neck.flex", 0, 6)]),
        lockAngle(body, "neck.bend", 0, 20),
        lockAngle(body, "neck.twist", 0, 20),
        ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 70, 95, 40)),
        ...(finish === "chest" ? [chestGoal] : []),
        // The bar comes down in the plane of the shoulders: the arms stay out to the sides the whole way.
        ...(neck ? [behindHead, ...SIDES.flatMap((side) => [angleWithin(body, `shoulder_${side}.plane`, -25, 15, 80), angleWithin(body, `shoulder_${side}.twist`, -92, 30, 80), angleWithin(body, `forearm_${side}.pron`, 50, 90, 60)])] : []),
        ...(options.armsPastRibs ? [keepApart(body, working.map((side): [string, string] => [`upperarm_${side}`, "chest"]), 600)] : []),
        ...(options.elbowLane ? working.map((side) => within(({ frame }) => elbowOut(body, frame, side), options.elbowLane![0], options.elbowLane![1], 200)) : []),
        ...(options.forearmsStacked
          ? working.map((side) => within(({ frame }) => elbowOutsideWrist(body, frame, side), options.forearmsStacked![0], options.forearmsStacked![1], 300))
          : []),
        ...(hold.kind === "v-bar" || hold.kind === "parallel-bar" ? [keepGraspSpan(body, grasps[0], grasps[1], held, 400)] : []),
        // A wide bar spreads the hands as it comes down; they keep the width the variation sets.
        ...(hold.kind === "lat-bar" ? grasps.map((g) => gripAt(body, g, sideSign(g.side) * hold.grip, ctx.live!)) : []),
        ...(options.goals?.(body) ?? []),
      ];
      if (neck) goals.push(...squareTrunk(body));
      if (one)
        goals.push(
          ...squareTrunk(body),
          alongCable(body, "R", pulley),
          // The hand comes straight down its cable over the shoulder, never across the face.
          within(({ frame }) => anchorPoint(body, frame, "grip_R").x - frame.pos[body.index.shoulder_R].x, -0.06, 0.03, 200),
          angleWithin(body, "shoulder_R.plane", -60, 95, 80),
        );
      // "Optionally" the free hand holds the seat; resting it on the free thigh steadies the trunk the same way.
      const freeHand = one ? handOnThigh(body, "L") : null;
      if (freeHand) goals.push(...freeHand.goals);
      const endGoals: Goal[] =
        finish === "neck"
          ? [
              toTraps,
              ...SIDES.flatMap((side) => [
                angleWithin(body, `shoulder_${side}.elev`, 60, 95, 80),
                angleWithin(body, `elbow_${side}.flex`, 90, 125, 80),
                angleWithin(body, `shoulder_${side}.twist`, -90, -50, 80),
              ]),
            ]
          : [
              ...(finish === "chest" ? [toChest] : []),
              ...(options.elbowsTucked
                ? working.map((side) => within(({ frame }) => elbowOut(body, frame, side), options.elbowsTucked![0], options.elbowsTucked![1], 300))
                : []),
              ...(options.elbowsBehind
                ? working.map((side) => within(({ frame }) => elbowBehind(body, frame, side), options.elbowsBehind![0], options.elbowsBehind![1], 300))
                : []),
              ...(finish === "side"
                ? [
                    ({ frame, push }: Parameters<Goal>[0]) => {
                      const hand = anchorPoint(body, frame, "grip_R");
                      const chest = upperChest(body, frame, hand.y);
                      push(300 * (hand.y - chest.y));
                    },
                  ]
                : []),
            ];
      const checks = pulldownChecks(options, body, pulley, working, hold.kind === "v-bar" || hold.kind === "parallel-bar" ? working.map(handleOf) : []);
      return {
        hints: { start: { ...options.hints.up, ...sitting }, end: { ...options.hints.down, ...sitting, "root.y": seat.origin[1] + 0.08 } },
        goals,
        effort: true,
        steady: [(frame) => rad(torsoLean(body, frame)), (frame) => rad(pelvisTilt(body, frame))],
        keyGoals: {
          start: [
            ({ frame, push }) => {
              for (const side of working) {
                const forward = armForward(body, frame, side);
                push(120 * rad(neck ? Math.max(0, forward - 10) + Math.max(0, -forward) : Math.max(0, forward - 28) + Math.max(0, 6 - forward)));
              }
            },
            ...working.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 80)),
          ],
          end: [
            ...endGoals,
            ...(neck ? [] : working.map((side) => angleWithin(body, `shoulder_${side}.elev`, 18, 40, 80))),
            ...(one ? [angleWithin(body, "elbow_R.flex", 100, 135, 80)] : []),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => {
          const drop = -anchorPoint(body, frame, `grip_${working[0]}`).y;
          return options.bendProgress ? drop + options.bendProgress * elbowBend(body, frame, working[0]) : drop;
        },
        ground: "pelvisBottom",
        props: [held],
        propState: (frame) => [carryProp(body, frame, held, working.map(graspOf), { toward: pulley })],
        grasps,
        ...(one ? { grips: { L: "open" as const, R: handOfD.grip } } : {}),
        tethers: [tether.def],
        tetherState: (frame, extras, propStates) => [tether.state(frame, extras, propStates)],
        loads: [
          one
            ? { anchor: "grip_R", share: 1, grip: "hang" as const, pulley, eye: eyeAbove, rest: REST_CABLE }
            : { anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" as const, pulley, eye: eyeAbove, rest: REST_CABLE },
        ],
        support: {
          kind: "seated",
          passive: ["hip", "knee", "ankle"],
          ...(freeHand ? { braces: [freeHand.brace] } : {}),
          ...(hold.kind === "lat-bar" ? { bars: [["grip_L", "grip_R"]] as [string, string][] } : {}),
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: "lat-pulldown.seat_pad" },
          ...thighs.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} thigh`, anchor: `thighFrontMid_${side}`, prop: "lat-pulldown.thigh_pad" })),
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
              label: `${side === "L" ? "Left" : "Right"} ${part}`,
              anchor: `${part}_${side}`,
              surfaceY: 0,
            })),
          ),
        ],
        tempo: PULL_TEMPO,
        phaseLabels: PULL_PHASES,
        cameraHint: neck
          ? { view: "Back", azimuthDeg: -160, elevationDeg: 14 }
          : one
            ? { view: "Back", azimuthDeg: -150, elevationDeg: 12 }
            : { view: "Back", azimuthDeg: -145, elevationDeg: 12 },
        checks,
        ...(options.waivers ? { waivers: options.waivers } : {}),
      };
    },
  });
}

/** "Keep your forearm aligned in the same direction as the cable" once the elbow has bent. */
function alongCable(body: Body, side: Side, pulley: Vec3): Goal {
  return ({ frame, angles, push }) => {
    const bent = clamp((deg(angles[`elbow_${side}.flex`]) - 20) / 20, 0, 1);
    push(60 * bent * rad(Math.max(0, forearmOffCable(body, frame, side, pulley) - 12)));
  };
}

function gripAt(body: Body, grasp: Grasp, at: number, live: NonNullable<Parameters<typeof holdGrasp>[2]>): Goal {
  const centre = new Vector3();
  return ({ frame, q, push }) => {
    const { props, states } = live(frame, q);
    const h = graspHandleAt(grasp, props, states);
    push(300 * (gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius, centre).sub(h.pos).dot(h.axis) - at));
  };
}

const upperArm = new Vector3();
const lowerArm = new Vector3();
function elbowBend(body: Body, frame: Frame, side: Side) {
  upperArm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  lowerArm.subVectors(frame.pos[body.index[`wrist_${side}`]], frame.pos[body.index[`elbow_${side}`]]);
  return upperArm.angleTo(lowerArm);
}

function pulldownChecks(options: CablePulldownOptions, body: Body, pulley: Vec3, working: Side[], handled: HandleSpec[]): FormCheck[] {
  const { cues, finish } = options;
  const neck = finish === "neck";
  const [lo, hi] = neck ? [-6, 6] : [6, 18];
  const pick = (context: CheckContext, index: number, key: string, f: (...v: number[]) => number) =>
    f(...working.map((side) => deg(context.angles[index][`${key.replace("#", side)}`])));
  const checks: FormCheck[] = [
    {
      id: "torso",
      label: neck ? "Torso upright" : "Slight backward lean, held",
      cue: cues.torso,
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(0, lo - torsoLean(body, frame), torsoLean(body, frame) - hi), 0, neck ? "° off upright" : "° outside a slight backward lean"),
    },
    {
      id: "arms-up",
      label: "Arms overhead, elbows straight",
      cue: cues.armsUp,
      evaluate: (context) => {
        const elbow = pick(context, context.top, "elbow_#.flex", Math.max);
        return { pass: elbow <= 15, measured: `elbows ${elbow.toFixed(0)}° at the top` };
      },
    },
    neck
      ? {
          id: "bar-to-upper-back",
          label: "Bar comes down behind the head to the upper back",
          cue: cues.finish,
          evaluate: ({ frames, bottom }) => {
            const frame = frames[bottom];
            const hands = SIDES.map((s) => anchorPoint(body, frame, `grip_${s}`));
            const y = (hands[0].y + hands[1].y) / 2;
            const z = (hands[0].z + hands[1].z) / 2;
            const above = (y - anchorPoint(body, frame, "neckBack").y) * 100;
            const behind = (anchorPoint(body, frame, "skullBack").z - z) * 100;
            return {
              pass: above <= 6 && behind >= 0,
              measured: `bar finishes ${above.toFixed(1)} cm above the back of the neck, ${behind.toFixed(1)} cm behind the head`,
            };
          },
        }
      : finish === "side"
        ? {
            id: "handle-to-chest",
            label: "Handle to the side of the upper chest",
            cue: cues.finish,
            evaluate: ({ frames, bottom }) => {
              const frame = frames[bottom];
              const hand = anchorPoint(body, frame, "grip_R");
              const chest = upperChest(body, frame, hand.y);
              const off = Math.abs(hand.y - chest.y) * 100;
              const out = (chest.x - hand.x) * 100;
              return { pass: off <= 8 && out >= 5 && out <= 30, measured: `handle ${off.toFixed(1)} cm off the upper chest's height, ${out.toFixed(0)} cm to its side` };
            },
          }
        : {
            id: "to-chest",
            label: "Attachment reaches the upper chest",
            cue: cues.finish,
            evaluate: ({ frames, bottom, sequence }) => {
              const frame = frames[bottom];
              // The attachment's nearest part: the hands on a bar, the near ends of the handles on a handled attachment.
              const points = working.map((side) => anchorPoint(body, frame, `grip_${side}`));
              const prop = sequence.props[0];
              const state = sequence.propStates[bottom][0];
              for (const handle of handled) {
                const h = propHandleWorld(prop, state, handle);
                for (const end of [-0.5, 0.5]) points.push(h.pos.clone().addScaledVector(h.axis, end * handle.length));
              }
              let gap = Infinity;
              for (const point of points) {
                const chest = upperChest(body, frame, point.y);
                gap = Math.min(gap, Math.hypot(point.y - chest.y, point.z - chest.z));
              }
              return { pass: gap * 100 <= 8, measured: `the attachment finishes ${(gap * 100).toFixed(1)} cm from the upper chest` };
            },
          },
    {
      id: "elbows-down",
      label: "Elbows drive down",
      cue: cues.elbows,
      evaluate: (context) => {
        const frame = context.frames[context.bottom];
        const bend = pick(context, context.bottom, "elbow_#.flex", Math.min);
        const below = Math.min(...working.map((side) => elbowBelow(body, frame, side))) * 100;
        const behind = Math.min(...working.map((side) => elbowBehind(body, frame, side))) * 100;
        const wantBehind = options.elbowsBehind !== undefined;
        return {
          pass: bend >= 70 && below >= 2 && (!wantBehind || behind >= -2),
          measured: `elbows bend ${bend.toFixed(0)}° and finish ${below.toFixed(0)} cm below${wantBehind ? `, ${behind.toFixed(1)} cm behind` : ""} the shoulders`,
        };
      },
    },
    {
      id: "scapulae-down",
      label: "Shoulder blades pull down",
      cue: cues.scapulae,
      evaluate: (context) => {
        const start = pick(context, context.top, "clavicle_#.elev", Math.max);
        const end = pick(context, context.bottom, "clavicle_#.elev", Math.max);
        return { pass: end <= start - 8, measured: `shoulder blades finish ${(start - end).toFixed(0)}° lower than at the top` };
      },
    },
    {
      id: "feet-flat",
      label: "Feet stay flat",
      cue: cues.feet,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...SIDES.flatMap((s) => ["heel", "ballIn", "ballOut", "toe"].map((p) => Math.abs(anchorPoint(body, frame, `${p}_${s}`).y)))) * 1000,
          12,
          " mm off the floor",
        ),
    },
    controlledReturn(cues.lower),
  ];
  if (cues.elbowPoint) {
    checks.push({
      id: "elbow-point",
      label: "Elbows point forward with the upper arms level",
      cue: cues.elbowPoint,
      evaluate: (context) => {
        let worst = -Infinity;
        for (let i = context.top; i <= context.bottom; i++) {
          for (const side of working) {
            const elev = deg(context.angles[i][`shoulder_${side}.elev`]);
            if (elev < 80 || elev > 100) continue;
            worst = Math.max(worst, elbowOut(body, context.frames[i], side));
          }
        }
        if (worst === -Infinity) return { pass: false, measured: "the upper arms never pass level" };
        return { pass: worst <= 0.08, measured: `elbows ${(worst * 100).toFixed(1)} cm out from the shoulders with the upper arms level` };
      },
    });
  }
  if (cues.elbowsOverWrists) {
    checks.push({
      id: "elbows-over-wrists",
      label: "Elbows stay in line with the wrists",
      cue: cues.elbowsOverWrists,
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...working.map((side) => elbowOutsideWrist(body, frame, side))) * 100, 6, " cm of elbow outside the wrist"),
    });
  }
  if (cues.forearmOnCable) {
    checks.push({
      id: "forearm-on-cable",
      label: "Forearm in line with the cable",
      cue: cues.forearmOnCable,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame, angles) => Math.max(...working.map((s) => (deg(angles[`elbow_${s}.flex`]) < 25 ? 0 : forearmOffCable(body, frame, s, pulley)))),
          20,
          "° of forearm off the cable",
        ),
    });
  }
  if (cues.chin) {
    checks.push({
      id: "chin-tucked",
      label: "Chin tucked toward the chest",
      cue: cues.chin,
      evaluate: (context) => {
        let lo = Infinity;
        let hi = -Infinity;
        for (const a of context.angles) {
          lo = Math.min(lo, deg(a["neck.flex"]));
          hi = Math.max(hi, deg(a["neck.flex"]));
        }
        return { pass: lo >= 15 && hi <= 35, measured: `neck bowed ${lo.toFixed(0)}° to ${hi.toFixed(0)}°` };
      },
    });
  }
  return checks;
}

/** Palms facing in: arms forward and narrow overhead, elbows down in front and then back past the ribs. */
export const NEUTRAL_HINTS = {
  up: { ...LEANING, "clavicle.elev": 20, "shoulder.elev": 150, "shoulder.plane": 70, "shoulder.twist": 0, "elbow.flex": 5, "forearm.pron": 0 },
  down: { ...LEANING, "clavicle.elev": 2, "shoulder.elev": 25, "shoulder.plane": -50, "shoulder.twist": 0, "elbow.flex": 120, "forearm.pron": 0 },
};

/** Palms back: the forearms turn over and the elbows come down in front, then back past the ribs. */
export const UNDERHAND_HINTS = {
  up: { ...LEANING, "clavicle.elev": 20, "shoulder.elev": 145, "shoulder.plane": 70, "shoulder.twist": -10, "elbow.flex": 5, "forearm.pron": -55 },
  down: { ...LEANING, "clavicle.elev": 2, "shoulder.elev": 25, "shoulder.plane": -50, "shoulder.twist": -10, "elbow.flex": 120, "forearm.pron": -80 },
};

/** A wide grip: the arms open into a "Y" overhead and the elbows come down out to the sides. */
export const WIDE_HINTS = {
  up: { ...LEANING, "clavicle.elev": 20, "shoulder.elev": 145, "shoulder.plane": 40, "shoulder.twist": 5, "elbow.flex": 5, "forearm.pron": 0 },
  down: { ...LEANING, "clavicle.elev": 2, "shoulder.elev": 40, "shoulder.plane": 25, "shoulder.twist": 5, "elbow.flex": 105, "forearm.pron": 0 },
};

const UPRIGHT = { ...LEANING, "root.pitch": 3, "hip.flex": 90, "lumbar.flex": 0, "thoracic.flex": 0, "neck.flex": 17 };

/** Behind the neck: seated upright, arms in a "Y" in the plane of the shoulders, the bar down behind the head. */
export const NECK_HINTS = {
  up: { ...UPRIGHT, "clavicle.elev": 22, "shoulder.elev": 160, "shoulder.plane": 15, "shoulder.twist": -20, "elbow.flex": 5, "forearm.pron": 75 },
  down: { ...UPRIGHT, "clavicle.elev": 4, "shoulder.elev": 85, "shoulder.plane": 0, "shoulder.twist": -70, "elbow.flex": 95, "forearm.pron": 75 },
};

/** One arm overhead on the cable, the free hand down on the seat pad beside the thigh. */
export const SINGLE_ARM_HINTS = {
  up: {
    ...LEANING,
    "clavicle_R.elev": 20,
    "shoulder_R.elev": 150,
    "shoulder_R.plane": 80,
    "shoulder_R.twist": 0,
    "elbow_R.flex": 5,
    "forearm_R.pron": 0,
    "shoulder_L.elev": 25,
    "shoulder_L.plane": 40,
    "elbow_L.flex": 15,
    "forearm_L.pron": 60,
  },
  down: {
    ...LEANING,
    "clavicle_R.elev": 2,
    "shoulder_R.elev": 25,
    "shoulder_R.plane": -50,
    "shoulder_R.twist": 0,
    "elbow_R.flex": 120,
    "forearm_R.pron": -10,
    "shoulder_L.elev": 25,
    "shoulder_L.plane": 40,
    "elbow_L.flex": 15,
    "forearm_L.pron": 60,
  },
};
