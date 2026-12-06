import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg, rad, type Vec3 } from "../math";
import { cableAttachment, cableEyeAt, cableTether, dualCableLatPulldownMachine, propHandles } from "../machines";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, limbAlongForce, lockAngle, mirrored, pin, plantFoot, restOnPlane, within, type Goal } from "../solver";
import { elbowBelow, elbowOut, forearmOffCable, LEANING, pelvisTilt, SHARED_CUES, torsoLean, upperChest } from "./_g16-pulldown-shared";
import { controlledReturn, PULL_PHASES, PULL_TEMPO } from "./_rows";

/**
 * Cable from each pulley to its handle's eye with the stack on its pin. Shorter than the reach of a straight arm, so the
 * stacks are lifted at the top and the cables never go slack.
 */
const REST_CABLE = 0.05;
const SEAT_Z = 0.18;
/** The grip's lowest clearance under its pulley at the top: the D-handle's eye rides 0.169 above it, and 15 cm of cable. */
const CLEAR = 0.34;
const THIGH_PAD = 0.005;

const handle = propHandles("prop-d-handle").grip;
const handles = { L: cableAttachment("handleL", "prop-d-handle"), R: cableAttachment("handleR", "prop-d-handle") };
const props = [handles.L, handles.R];
const grasps = SIDES.map((side) => graspProp(side, `handle${side}`, handle));

export interface DualPulldownOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /**
   * `in`: the forearms follow the cables and the elbows finish by the sides, the palms turning from overhand toward
   * neutral. `out`: palms forward throughout, the elbows travel down and out in the plane of the shoulders to a "W".
   */
  elbows: "in" | "out";
  hints: { up: PoseHints; down: PoseHints };
  /** The catalog's words for the checks; the elbows-out variation has none and quotes nothing. */
  cues: { torso: string; armsUp: string; finish: string; scapulae: string; lower: string; forearms?: string };
}

/**
 * A seated pulldown on the two-cable station: a D-handle on each swivelling pulley, thighs under the roller, feet flat,
 * the slight backward lean held, and each hand pulled down its own cable.
 */
export function dualPulldown(options: DualPulldownOptions) {
  const out = options.elbows === "out";
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: options.loadKg,
    loadUnit: "perSide",
    machines: () =>
      dualCableLatPulldownMachine({
        thighPadOffset: THIGH_PAD,
        restCable: REST_CABLE,
        handles: (_frame, _extras, propStates) => ({ L: cableEyeAt(handles.L, propStates[0]), R: cableEyeAt(handles.R, propStates[1]) }),
      }),
    setup(body, ctx) {
      const machine = ctx.machine!;
      const seat = machine.surfaces!.seat;
      const pulleys = { L: machine.pulleys!.pulley_L.pos as Vec3, R: machine.pulleys!.pulley_R.pos as Vec3 };
      const cables = SIDES.map((side) =>
        cableTether(`cable_${side}`, machine as unknown as Parameters<typeof cableTether>[1], `pulley_${side}`, handles[side], props),
      );
      const pullOf = (side: Side) => (at: Vector3) => new Vector3(...pulleys[side]).sub(at).normalize();
      const pelvisZ = seat.origin[2] + SEAT_Z;
      const seatAt = new Vector3(0, seat.origin[1] - 0.006, pelvisZ);
      const sitting = { "root.y": seat.origin[1] + 0.09, "root.z": pelvisZ };

      const torso: Goal = ({ frame, push }) => {
        const lean = torsoLean(body, frame);
        push(300 * rad(Math.max(0, 7 - lean) + Math.max(0, lean - 17)));
      };
      const rhythm: Goal = ({ angles: a, push }) => {
        for (const side of SIDES) push(36 * (a[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(a[`shoulder_${side}.elev`])))));
      };
      const goals: Goal[] = [
        ...SIDES.flatMap((side) => plantFoot(body, side, new Vector3(sideSign(side) * 0.16, 0, pelvisZ + 0.4), 0.1, 80)),
        pin(body, "pelvisBottom", () => seatAt, 400),
        ...SIDES.map((side) => {
          const pad = machine.surfaces![`thigh_pad_${side}`];
          return restOnPlane(body, `thighFrontMid_${side}`, new Vector3(...pad.origin), new Vector3(...pad.normal), 50, 0.01);
        }),
        torso,
        mirrored(body, 40),
        rhythm,
        ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -15, 8, 60)),
        lockAngle(body, "lumbar.flex", -3, 30),
        lockAngle(body, "thoracic.flex", -3, 30),
        lockAngle(body, "neck.flex", 0, 6),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `hip_${side}.flex`, 75, 100, 80),
          angleWithin(body, `knee_${side}.flex`, 70, 95, 40),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
          angleWithin(body, `wrist_${side}.dev`, -15, 15, 60),
        ]),
        keepApart(body, SIDES.map((side): [string, string] => [`upperarm_${side}`, "chest"]), 600),
        ...(out
          ? SIDES.flatMap((side) => [
              // Palms forward the whole way, the upper arms out to the sides in the plane of the shoulders.
              lockAngle(body, `forearm_${side}.pron`, 70, 30),
              angleWithin(body, `shoulder_${side}.plane`, -5, 25, 80),
            ])
          : SIDES.flatMap((side) => [
              limbAlongForce(body, `elbow_${side}`, `grip_${side}`, pullOf(side), 30),
              angleWithin(body, `forearm_${side}.pron`, 0, 60, 40),
              // The elbows sweep down and back past the sides, never in across the chest.
              angleWithin(body, `shoulder_${side}.plane`, -70, 65, 80),
            ])),
      ];
      const handlesHigh: Goal = ({ frame, push }) => {
        for (const side of SIDES) {
          const hand = anchorPoint(body, frame, `grip_${side}`);
          push(300 * (hand.y - upperChest(body, frame, hand.y).y));
        }
      };
      const shoulderHeight: Goal = ({ frame, push }) => {
        for (const side of SIDES) {
          const hand = anchorPoint(body, frame, `grip_${side}`);
          const shoulder = frame.pos[body.index[`shoulder_${side}`]];
          push(300 * Math.min(0, hand.y - shoulder.y) + 300 * Math.max(0, hand.y - shoulder.y - 0.08));
        }
      };
      const end: Goal[] = out
        ? [
            shoulderHeight,
            ...SIDES.flatMap((side) => [
              angleWithin(body, `shoulder_${side}.elev`, 35, 50, 80),
              angleWithin(body, `elbow_${side}.flex`, 95, 110, 80),
            ]),
          ]
        : [
            handlesHigh,
            ...SIDES.flatMap((side) => [
              within(({ frame }) => elbowBelow(body, frame, side), 0.1, 0.2, 300),
              within(({ frame }) => elbowOut(body, frame, side), -0.02, 0.06, 200),
            ]),
          ];
      return {
        hints: { start: { ...options.hints.up, ...sitting }, end: { ...options.hints.down, ...sitting, "root.y": seat.origin[1] + 0.08 } },
        goals,
        effort: true,
        steady: [(frame) => rad(torsoLean(body, frame)), (frame) => rad(pelvisTilt(body, frame))],
        keyGoals: {
          start: [
            ...SIDES.flatMap((side) => [angleWithin(body, `elbow_${side}.flex`, 0, 8, 80), angleWithin(body, `shoulder_${side}.elev`, 140, 165, 60)]),
            // The handles hang far enough below their pulleys that each cable still runs (15 cm of it, eye to outlet).
            ({ frame, push }) => {
              for (const side of SIDES) push(300 * Math.max(0, anchorPoint(body, frame, `grip_${side}`).y - (pulleys[side][1] - CLEAR)));
            },
          ],
          end,
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -anchorPoint(body, frame, "grip_L").y,
        ground: "pelvisBottom",
        props,
        propState: (frame) => SIDES.map((side, i) => carryProp(body, frame, props[i], [grasps[i]], { toward: pulleys[side] })),
        grasps,
        tethers: cables.map((c) => c.def),
        tetherState: (frame, extras, propStates) => cables.map((c) => c.state(frame, extras, propStates)),
        loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const, pulley: pulleys[side], rest: REST_CABLE })),
        support: { kind: "seated", passive: ["hip", "knee", "ankle"] },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: "dual-cable-lat-pulldown.seat_pad" },
          ...SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} thigh`, anchor: `thighFrontMid_${side}`, prop: "dual-cable-lat-pulldown.thigh_pad" })),
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
              label: `${side === "L" ? "Left" : "Right"} ${part}`,
              anchor: `${part}_${side}`,
              surfaceY: 0,
            })),
          ),
        ],
        checks: dualChecks(options, body, pulleys),
        tempo: PULL_TEMPO,
        phaseLabels: PULL_PHASES,
        cameraHint: out ? { view: "Back", azimuthDeg: -165, elevationDeg: 10 } : { view: "Back", azimuthDeg: -145, elevationDeg: 12 },
      };
    },
  });
}

/** How far an upper arm stands out from the torso's side seen from the front, in degrees. */
function armOut(body: Body, frame: Frame, side: Side) {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  return deg(Math.atan2(sideSign(side) * (elbow.x - shoulder.x), shoulder.y - elbow.y));
}

function dualChecks(options: DualPulldownOptions, body: Body, pulleys: Record<Side, Vec3>): FormCheck[] {
  const { cues } = options;
  const checks: FormCheck[] = [
    {
      id: "torso",
      label: "Slight backward lean, held",
      cue: cues.torso,
      evaluate: (context) => everyFrame(context, (frame) => Math.max(0, 6 - torsoLean(body, frame), torsoLean(body, frame) - 18), 0, "° outside a slight backward lean"),
    },
    {
      id: "arms-up",
      label: "Arms overhead, elbows straight",
      cue: cues.armsUp,
      evaluate: ({ angles, top }) => {
        const elbow = Math.max(...SIDES.map((s) => deg(angles[top][`elbow_${s}.flex`])));
        return { pass: elbow <= 15, measured: `elbows ${elbow.toFixed(0)}° at the top` };
      },
    },
    options.elbows === "in"
      ? {
          id: "elbows-to-sides",
          label: "Elbows finish close to the sides",
          cue: cues.finish,
          evaluate: ({ frames, bottom }) => {
            const below = Math.min(...SIDES.map((s) => elbowBelow(body, frames[bottom], s))) * 100;
            const outward = Math.max(...SIDES.map((s) => elbowOut(body, frames[bottom], s))) * 100;
            return { pass: below >= 8 && outward <= 8, measured: `elbows ${below.toFixed(0)} cm below and ${outward.toFixed(0)} cm outside the shoulders` };
          },
        }
      : {
          id: "elbows-out",
          label: "Elbows down and out to a W",
          cue: cues.finish,
          evaluate: ({ frames, bottom }) => {
            const frame = frames[bottom];
            const spread = SIDES.map((s) => armOut(body, frame, s));
            const below = Math.min(...SIDES.map((s) => elbowBelow(body, frame, s))) * 100;
            const lo = Math.min(...spread);
            const hi = Math.max(...spread);
            return { pass: lo >= 25 && hi <= 50 && below > 0, measured: `upper arms ${lo.toFixed(0)}°–${hi.toFixed(0)}° out from the torso, elbows ${below.toFixed(0)} cm below the shoulders` };
          },
        },
    {
      id: "scapulae-down",
      label: "Shoulder blades pull down",
      cue: cues.scapulae,
      evaluate: ({ angles, top, bottom }) => {
        const start = Math.max(...SIDES.map((s) => deg(angles[top][`clavicle_${s}.elev`])));
        const end = Math.max(...SIDES.map((s) => deg(angles[bottom][`clavicle_${s}.elev`])));
        return { pass: end <= start - 8, measured: `shoulder blades finish ${(start - end).toFixed(0)}° lower than at the top` };
      },
    },
    {
      id: "feet-flat",
      label: "Feet stay flat",
      cue: SHARED_CUES.feet,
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
  if (cues.forearms) {
    checks.push({
      id: "forearms-along-cables",
      label: "Forearms in line with the cables",
      cue: cues.forearms,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame, angles) => Math.max(...SIDES.map((s) => (deg(angles[`elbow_${s}.flex`]) < 25 ? 0 : forearmOffCable(body, frame, s, pulleys[s])))),
          20,
          "° of forearm off its cable",
        ),
    });
  }
  return checks;
}

/** Palms overhand at the top turning toward neutral as the elbows come down by the sides. */
export const ELBOWS_IN_HINTS = {
  up: { ...LEANING, "clavicle.elev": 20, "shoulder.elev": 155, "shoulder.plane": 50, "shoulder.twist": 0, "elbow.flex": 5, "forearm.pron": 45 },
  down: { ...LEANING, "clavicle.elev": 2, "shoulder.elev": 25, "shoulder.plane": -40, "shoulder.twist": 0, "elbow.flex": 125, "forearm.pron": 10 },
};

/** Palms forward, the arms in the plane of the shoulders from a "Y" overhead to a "W". */
export const ELBOWS_OUT_HINTS = {
  up: { ...LEANING, "clavicle.elev": 20, "shoulder.elev": 155, "shoulder.plane": 15, "shoulder.twist": -20, "elbow.flex": 5, "forearm.pron": 70 },
  down: { ...LEANING, "clavicle.elev": 4, "shoulder.elev": 42, "shoulder.plane": 5, "shoulder.twist": -60, "elbow.flex": 100, "forearm.pron": 70 },
};
