import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import type { CheckContext, FormCheck, RuleWaiver } from "../exercise";
import { carryProp, graspHandleAt, graspProp, gripCenter, holdGrasp, keepGraspSpan, type Grasp } from "../grasp";
import { deg, rad, type Vec3 } from "../math";
import { cableAttachment, cableEye, cableEyeAt, cableTether, propHandles, seatedCableRowMachine, type CableAttachment } from "../machines";
import { handOnThigh, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, pin, plantFoot, plantFootFlat, within, type Goal } from "../solver";
import { controlledReturn, flareDeg, PULL_PHASES, PULL_TEMPO } from "./_rows";
import { squareTrunk } from "./_g16-pulldown-shared";

/**
 * Cable length, pulley to the attachment's eye, with the stack on its pin: just short of where the outstretched arms
 * hold it, so the stack lifts off its pin as the lifter sits up with the handle, as the instructions set it up.
 */
const REST_CABLE = 0.3;
/** How far up each footplate the heels sit, in metres. */
const HEEL_ALONG = 0.04;
/** The pelvis on the seat for knees bent 30–40° with the feet on the plates. */
const SEAT_Z = -0.6;
/**
 * The single-arm lifter's shift toward his free side, which brings the working shoulder in front of the cable. The
 * seat pad ends 0.18 m out, so a further shift would sit him off it.
 */
const SHIFT = 0.15;

const up = new Vector3();
/** How far the torso leans back of vertical, in degrees: negative leans forward. */
function torsoLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.z, up.y));
}

/** How far an elbow sits in front of the shoulders' plane, in metres; negative is behind the torso. */
const elbowAhead = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`elbow_${side}`]].z - frame.pos[body.index[`shoulder_${side}`]].z;

/** How far a joint angle spans over the rep, in degrees. */
function span(context: CheckContext, key: string) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const a of context.angles) {
    lo = Math.min(lo, deg(a[key]));
    hi = Math.max(hi, deg(a[key]));
  }
  return hi - lo;
}

export type RowHold =
  | { kind: "lat-bar"; grip: number; style: "overhand" | "underhand" }
  | { kind: "parallel-bar" }
  | { kind: "d-handle" };

export interface CableRowOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  hold: RowHold;
  /** How far the upper arms flare out from the sides at the finish, in degrees seen from behind. */
  flare: [number, number];
  hints: { reach: PoseHints; pulled: PoseHints };
  /**
   * Where the attachment finishes "directly in front of your torso": the belly for the tucked rows, the lower chest
   * for the wide row, whose elbows rise into a "T" and bring the bar up with them.
   */
  finish?: "belly" | "chest";
  /** The catalog's words for each check. */
  cues: {
    knees: string;
    upright: string;
    still: string;
    reach: string;
    finish: string;
    blades: string;
    flare: string;
    feet: string;
    lower?: string;
    /** "Row straight backward in line with the cable's resistance" (single-arm). */
    square?: string;
  };
  waivers?: RuleWaiver[];
}

/**
 * A seated row on the single-cable row station: feet on the plates with the knees mildly bent, the torso upright and
 * still, the attachment pulled from full reach to the torso along the cable with the elbows driven back and the
 * shoulder blades drawn together. The attachment, the grip and the elbows' flare are what the variations differ in.
 */
export function cableRow(options: CableRowOptions) {
  const { hold } = options;
  const kind: CableAttachment = hold.kind === "lat-bar" ? "prop-lat-bar" : hold.kind === "parallel-bar" ? "prop-parallel-bar" : "prop-d-handle";
  const held = cableAttachment("bar", kind);
  const handles = propHandles(kind);
  const one = hold.kind === "d-handle";
  const working: Side[] = one ? ["R"] : [...SIDES];
  const handleOf = (side: Side) => (hold.kind === "parallel-bar" ? handles[`wide_${side}`] : handles.grip);
  const graspOf = (side: Side): Grasp => graspProp(side, "bar", handleOf(side));
  const eye = hold.kind === "lat-bar" ? 0.07 : Math.hypot(...cableEye(kind));
  const pelvisX = one ? SHIFT : 0;
  const chest = options.finish === "chest";
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: options.loadKg,
    loadUnit: one ? "perSide" : "total",
    ...(one ? { laterality: "unilateral" as const } : {}),
    machines: () =>
      seatedCableRowMachine({
        restCable: REST_CABLE,
        handle: (_frame, _extras, propStates) => cableEyeAt(held, propStates[0]),
      }),
    setup(body, ctx) {
      const m = ctx.machine!;
      const seat = m.surfaces!.seat;
      const pulley = m.pulleys!.pulley.pos as Vec3;
      const grasps = working.map(graspOf);
      const cable = cableTether("cable", m as unknown as Parameters<typeof cableTether>[1], "pulley", held, [held]);
      const seatAt = new Vector3(pelvisX, seat.origin[1] - 0.006, SEAT_Z);
      const sit = {
        ...POSTURE_HINTS.seated,
        "root.x": pelvisX,
        "root.y": seat.origin[1] + 0.09,
        "root.z": SEAT_Z,
        "root.pitch": 0,
        "hip.flex": 80,
        "hip.abd": 6,
        "hip.rot": 6,
        "knee.flex": 30,
        "ankle.dorsi": -5,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        ...(one ? { "hip_L.flex": 85, "hip_L.abd": 15, "knee_L.flex": 90, "ankle_L.dorsi": 0, "hip_R.abd": -8 } : {}),
      };
      const handOptions = (side: Side) =>
        hold.kind === "lat-bar" ? { style: hold.style, at: sideSign(side) * hold.grip } : { style: "neutral" as const };
      const plate = (side: Side) => m.surfaces![`foot_${side}`];
      // Single-arm: the working foot on its plate's inner edge toward the shifted seat, the free foot flat on the floor.
      const feet: Goal[] = one
        ? [
            ...plantFootFlat(body, "R", plate("R"), pointOnPad(plate("R"), HEEL_ALONG, 0, 0.05), 0, 80),
            ...plantFoot(body, "L", new Vector3(pelvisX + 0.2, 0, SEAT_Z + 0.4), 0.15, 80),
          ]
        : SIDES.flatMap((side) => plantFootFlat(body, side, plate(side), pointOnPad(plate(side), HEEL_ALONG, 0), 0, 80));
      const freeHand = one ? handOnThigh(body, "L") : null;
      const goals: Goal[] = [
        ...feet,
        pin(body, "pelvisBottom", () => seatAt, 400),
        within(({ frame }) => torsoLean(body, frame), one ? -3 : -6, one ? 3 : 6, 300),
        ...(one ? [] : [mirrored(body, 40)]),
        ...SIDES.map((side) => (one && side === "L" ? angleWithin(body, "knee_L.flex", 75, 100, 60) : angleWithin(body, `knee_${side}.flex`, 15, 40, 60))),
        lockAngle(body, "lumbar.flex", -3, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.bend", 0, 20),
        lockAngle(body, "neck.twist", 0, 20),
        ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, -8, 8, 60)),
        keepApart(
          body,
          working.flatMap((side): [string, string][] => [
            [`forearm_${side}`, "chest"],
            [`forearm_${side}`, "abdomen"],
          ]),
          one ? 600 : 300,
        ),
        keepApart(body, SIDES.map((side): [string, string] => [`upperarm_${side}`, "chest"]), one || (hold.kind === "lat-bar" && hold.style === "underhand") ? 300 : 130),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 90, align: 16, wrist: 1, ...handOptions(g.side) })),
        ...(hold.kind === "lat-bar" ? grasps.map((g) => gripAt(body, g, sideSign(g.side) * hold.grip, ctx.live!)) : []),
        ...(hold.kind === "parallel-bar" ? [keepGraspSpan(body, grasps[0], grasps[1], held, 400)] : []),
        // The flare the grip gives the elbows holds from the moment they bend, not only at the finish.
        // Faded in as the elbow bends: with the arm straight the flare reads the reach, not the elbow's path.
        ({ frame, angles, push }) => {
          for (const side of working) {
            const bent = Math.min(1, Math.max(0, (deg(angles[`elbow_${side}.flex`]) - 20) / 30));
            const flare = flareDeg(body, frame, side);
            push(80 * bent * rad(Math.max(0, options.flare[0] - flare) + Math.max(0, flare - options.flare[1])));
          }
        },
        // The wide bar travels straight back at chest height: left free, least effort swings it down to the lap on
        // straight arms and then bends the elbows all at once.
        ...(chest
          ? working.map((side) =>
              within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).y - anchorPoint(body, frame, "sternum").y, -0.17, 0.05, 300),
            )
          : []),
        ...(one
          ? [
              ...squareTrunk(body),
              // The working shoulder stays in front of the cable: the hand rows straight back along it, just outside
              // the shoulder so the forearm passes the ribs rather than the belly.
              within(({ frame }) => anchorPoint(body, frame, "grip_R").x - pulley[0], -0.07, 0.03, 200),
              within(({ frame }) => anchorPoint(body, frame, "grip_R").x - frame.pos[body.index.shoulder_R].x, -0.07, -0.02, 200),
              ...freeHand!.goals,
            ]
          : []),
      ];
      const checks = rowChecks(options, body, working, m.surfaces!.foot_L);
      return {
        hints: {
          start: { ...sit, ...options.hints.reach },
          end: { ...sit, ...options.hints.pulled },
        },
        goals,
        effort: true,
        // The knees and the hips hold still with the trunk: with shoes that grip the footplate, least effort would
        // rock on them a little to help the pull.
        steady: [
          (frame) => rad(torsoLean(body, frame)),
          (frame) => 2 * frame.pos[body.index.pelvis].z,
          (frame) => 2 * frame.pos[body.index.knee_L].y,
          (frame) => 2 * frame.pos[body.index.knee_R].y,
        ],
        keyGoals: {
          start: [
            ...working.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
            // The weight pulls the shoulder blades apart at full reach.
            ...working.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
          ],
          end: [
            // "Elbows being level with your torso or slightly behind your torso", the blades squeezed together.
            ...working.map((side) => within(({ frame }) => elbowAhead(body, frame, side), chest ? -0.06 : -0.1, chest ? 0.01 : -0.02, 300)),
            ...working.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
            ...working.map((side) => within(({ frame }) => flareDeg(body, frame, side), options.flare[0], options.flare[1], 300 / 57.3)),
            // The attachment comes in to the torso, close in front of it; the single arm's hand finishes by the ribs.
            ...(one
              ? []
              : working.map((side) =>
                  chest
                    ? within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - anchorPoint(body, frame, "sternum").z, 0.04, 0.12, 300)
                    : within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - anchorPoint(body, frame, "belly").z, -1, 0.12, 300),
                )),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -anchorPoint(body, frame, `grip_${working[0]}`).z,
        ground: "pelvisBottom",
        props: [held],
        propState: (frame) => [carryProp(body, frame, held, grasps, { toward: pulley })],
        grasps,
        ...(one ? { grips: { L: "open" as const, R: handleOf("R").grip } } : {}),
        tethers: [cable.def],
        tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates)],
        loads: [
          one
            ? { anchor: "grip_R", share: 1, grip: "hang" as const, pulley, eye, rest: REST_CABLE }
            : { anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" as const, pulley, eye, rest: REST_CABLE },
        ],
        support: {
          kind: "seated",
          passive: ["hip", "knee", "ankle"],
          ...(one ? { stance: "staggered" as const, braces: [freeHand!.brace] } : {}),
          ...(hold.kind === "lat-bar" ? { bars: [["grip_L", "grip_R"]] as [string, string][] } : {}),
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: "seated-cable-row.seat_pad" },
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn", "ballOut", "toe"] as const).map((part) =>
              one && side === "L"
                ? { label: `Left ${part}`, anchor: `${part}_L`, surfaceY: 0 }
                : { label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: `seated-cable-row.footplate_${side}` },
            ),
          ),
        ],
        tempo: PULL_TEMPO,
        phaseLabels: PULL_PHASES,
        checks,
        cameraHint: { view: "Back", azimuthDeg: -130, elevationDeg: 18, zoom: 1.08 },
        ...(options.waivers ? { waivers: options.waivers } : {}),
      };
    },
  });
}

function gripAt(body: Body, grasp: Grasp, at: number, live: NonNullable<Parameters<typeof holdGrasp>[2]>): Goal {
  const centre = new Vector3();
  return ({ frame, q, push }) => {
    const { props, states } = live(frame, q);
    const h = graspHandleAt(grasp, props, states);
    push(300 * (gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius, centre).sub(h.pos).dot(h.axis) - at));
  };
}

const across = new Vector3();

function rowChecks(options: CableRowOptions, body: Body, working: Side[], plate: { origin: Vec3; normal: Vec3 }): FormCheck[] {
  const { cues } = options;
  const one = working.length === 1;
  const plateOrigin = new Vector3(...plate.origin);
  const plateNormal = new Vector3(...plate.normal);
  const checks: FormCheck[] = [
    {
      id: "knees-mild",
      label: "Knees mildly bent",
      cue: cues.knees,
      evaluate: (context) =>
        everyFrame(
          context,
          (_, a) => Math.max(...working.map((side) => Math.max(10 - deg(a[`knee_${side}.flex`]), deg(a[`knee_${side}.flex`]) - 45))),
          0,
          "° outside a mild knee bend",
        ),
    },
    {
      id: "upright",
      label: "Torso upright",
      cue: cues.upright,
      evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(body, frame)), 10, "° from upright"),
    },
    {
      id: "still-trunk",
      label: "Knees, hips and lower back stay still",
      cue: cues.still,
      evaluate: (context) => {
        const moved = Math.max(...SIDES.flatMap((s) => [span(context, `knee_${s}.flex`), span(context, `hip_${s}.flex`)]), span(context, "lumbar.flex"));
        return { pass: moved <= 6, measured: `knees, hips and lower back move at most ${moved.toFixed(1)}°` };
      },
    },
    {
      id: "arms-out",
      label: one ? "Arm fully outstretched" : "Arms fully outstretched",
      cue: cues.reach,
      evaluate: ({ angles, top }) => {
        const elbow = Math.max(...working.map((s) => deg(angles[top][`elbow_${s}.flex`])));
        return { pass: elbow <= 15, measured: `elbows bent ${elbow.toFixed(0)}° at full reach` };
      },
    },
    {
      id: "elbows-back",
      label: "Elbows finish level with or behind the torso",
      cue: cues.finish,
      evaluate: ({ frames, bottom }) => {
        const ahead = Math.max(...working.map((side) => elbowAhead(body, frames[bottom], side))) * 100;
        const hands = (anchorPoint(body, frames[bottom], `grip_${working[0]}`).z - anchorPoint(body, frames[bottom], "belly").z) * 100;
        return {
          pass: ahead <= 2 && hands <= 15,
          measured: `elbows finish ${ahead.toFixed(1)} cm ahead of the shoulders, hands ${hands.toFixed(1)} cm in front of the belly`,
        };
      },
    },
    {
      id: "elbow-flare",
      label: one ? "Elbow tucked by the side" : `Elbows flare ${options.flare[0]}–${options.flare[1]}° at the finish`,
      cue: cues.flare,
      evaluate: ({ frames, bottom }) => {
        const flares = working.map((side) => flareDeg(body, frames[bottom], side));
        const lo = Math.min(...flares);
        const hi = Math.max(...flares);
        return {
          pass: lo >= options.flare[0] - 5 && hi <= options.flare[1] + 5,
          measured: `upper arms ${lo.toFixed(0)}°${working.length > 1 ? `–${hi.toFixed(0)}°` : ""} out from the sides at the finish`,
        };
      },
    },
    {
      id: "blades-together",
      label: one ? "Shoulder blade draws back" : "Shoulder blades pull together",
      cue: cues.blades,
      evaluate: ({ angles, top, bottom }) => {
        const reach = Math.min(...working.map((s) => deg(angles[top][`clavicle_${s}.prot`])));
        const pulled = Math.max(...working.map((s) => deg(angles[bottom][`clavicle_${s}.prot`])));
        return { pass: pulled <= reach - 12, measured: `shoulder blades draw back ${(reach - pulled).toFixed(0)}° from full reach` };
      },
    },
    {
      id: "feet-on-plates",
      label: one ? "Working foot on its plate, the other flat on the floor" : "Feet stay on the footplates",
      cue: cues.feet,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => {
            let worst = 0;
            for (const side of SIDES) {
              for (const part of ["heel", "ballIn", "ballOut", "toe"]) {
                const p = anchorPoint(body, frame, `${part}_${side}`);
                worst = Math.max(worst, one && side === "L" ? Math.abs(p.y) : Math.abs(p.clone().sub(plateOrigin).dot(plateNormal)));
              }
            }
            return worst * 1000;
          },
          12,
          one ? " mm off the plate or floor" : " mm off the footplate",
        ),
    },
    controlledReturn(
      cues.lower ??
        "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
    ),
  ];
  if (cues.square)
    checks.push({
      id: "torso-square",
      label: "Torso stays square to the cable",
      cue: cues.square,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame, angles) =>
            // The ribcage's own tilt, not the shoulder joints': the working blade reaches forward and up with the arm.
            Math.max(
              Math.abs(deg(angles["thoracic.twist"] + angles["lumbar.twist"])) / 8,
              Math.abs(deg(Math.asin(across.set(1, 0, 0).applyQuaternion(frame.rot[body.index.thoracic]).y))) / 5,
            ),
          1,
          " of the allowed twist (8°) or side tilt (5°)",
        ),
    });
  return checks;
}

/** Shared seeds: arms out in front at full reach, the blades spread. */
const REACH = {
  "clavicle.prot": 15,
  "clavicle.elev": 4,
  "shoulder.elev": 80,
  "shoulder.plane": 90,
  "shoulder.twist": 0,
  "elbow.flex": 5,
  "wrist.flex": 0,
  "wrist.dev": 0,
};

export const ROW_HINTS = {
  overhand: {
    reach: { ...REACH, "forearm.pron": 80 },
    pulled: { "clavicle.prot": -18, "clavicle.elev": 0, "shoulder.elev": 58, "shoulder.plane": -38, "shoulder.twist": 0, "elbow.flex": 102, "forearm.pron": 80 },
  },
  underhand: {
    reach: { ...REACH, "forearm.pron": -80 },
    pulled: { "clavicle.prot": -18, "clavicle.elev": 0, "shoulder.elev": 35, "shoulder.plane": -68, "shoulder.twist": 0, "elbow.flex": 112, "forearm.pron": -80 },
  },
  wide: {
    reach: { ...REACH, "shoulder.plane": 80, "forearm.pron": 80 },
    pulled: { "clavicle.prot": -18, "clavicle.elev": 0, "shoulder.elev": 82, "shoulder.plane": -18, "shoulder.twist": 10, "elbow.flex": 92, "forearm.pron": 80 },
  },
  neutralWide: {
    reach: { ...REACH, "shoulder.plane": 85, "forearm.pron": 0 },
    pulled: { "clavicle.prot": -18, "clavicle.elev": 0, "shoulder.elev": 50, "shoulder.plane": -45, "shoulder.twist": 0, "elbow.flex": 105, "forearm.pron": 0 },
  },
  single: {
    reach: { ...REACH, "clavicle_R.prot": 20, "forearm_R.pron": 0, "shoulder_L.elev": 25, "shoulder_L.plane": 60, "elbow_L.flex": 20, "forearm_L.pron": 70 },
    pulled: {
      "clavicle_R.prot": -18,
      "clavicle_R.elev": 0,
      "shoulder_R.elev": 30,
      "shoulder_R.plane": -70,
      "shoulder_R.twist": 0,
      "elbow_R.flex": 108,
      "forearm_R.pron": 0,
      "shoulder_L.elev": 25,
      "shoulder_L.plane": 60,
      "elbow_L.flex": 20,
      "forearm_L.pron": 70,
    },
  },
};

/** Words every two-handed row on this station shares with the others in the catalog. */
export const ROW_CUES = {
  knees: "Allow your knees to bend to an angle that allows you to feel stable and comfortable, which can be a mild to moderately mild knee bend for many people.",
  upright: "While holding the bar with straight elbows, lean your torso backward at your hips until you are sitting with an upright torso.",
  still: "Movement should occur at your shoulders, shoulder blades, and elbows, but your knees, hips, and lower back should remain nearly stationary in a stable position throughout the set.",
  reach: "Finish with your arms fully outstretched in front of you.",
  finish:
    "Pull through your available range of motion or until the bar is directly in front of your torso, which will typically result in your elbows being level with your torso or slightly behind your torso at the end of the lifting phase.",
  blades: "Pull the bar back toward your torso by driving your elbows backward while simultaneously bending them and pulling your shoulder blades together.",
  feet: "Position your feet in contact with the machine’s foot plates or the base of the adjustable cable station.",
};
