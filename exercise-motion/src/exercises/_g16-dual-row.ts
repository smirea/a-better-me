import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg, rad, type Vec3 } from "../math";
import { cableAttachment, cableEyeAt, cableTether, dualCableSeatedRowMachine, propHandles } from "../machines";
import { POSTURE_HINTS, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, limbAlongForce, lockAngle, mirrored, plantFootFlat, within } from "../solver";
import { bladesTogether, controlledReturn, flareDeg, PULL_PHASES, PULL_TEMPO } from "./_rows";

/**
 * Cable length, pulley to the D-handle's eye, with the stack on its pin: just short of the outstretched arms, so the
 * stacks lift as the lifter sits upright, as the instructions set it up.
 */
const REST_CABLE = 0.3;
const HEEL_ALONG = 0.04;
const SEAT_Z = -0.6;

export const SETUP_KNEES =
  "Allow your knees to bend to an angle that allows you to feel stable and comfortable, which can be a mild to moderately mild knee bend for many people.";
export const STILL_TRUNK =
  "Movement should occur at your shoulders, shoulder blades, and elbows, but your knees, hips, and lower back should remain nearly stationary in a stable position throughout the set as you keep your torso upright.";
export const FOREARMS_ON_CABLES =
  "Keep your forearms aligned with the cables, which naturally promotes the appropriate degree of elbow bend. This will let you draw a straight line from your elbows through your wrists to the cables’ pulleys.";
export const FULL_RANGE = "Pull through your full range of motion, which will typically result in your elbows finishing slightly behind your torso.";
export const PINCH =
  "As a cue for training your upper back muscles, you can think about squeezing your shoulder blades together at the end of the pull as if you were trying to pinch a pencil with your shoulder blades.";
export const OUTSTRETCHED = "Finish with your arms fully outstretched in front of you.";
export const RETURN =
  "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.";

const up = new Vector3();
/** How far the torso leans back of vertical, in degrees: negative leans forward. */
export function torsoLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.z, up.y));
}
/** How far an elbow sits in front of the shoulders' plane, in metres; negative is behind the torso. */
const elbowAhead = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`elbow_${side}`]].z - frame.pos[body.index[`shoulder_${side}`]].z;

const forearm = new Vector3();
const cable = new Vector3();
function forearmOffCable(body: Body, frame: Frame, side: Side, pulley: Vec3) {
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  forearm.subVectors(wrist, frame.pos[body.index[`elbow_${side}`]]);
  cable.set(pulley[0], pulley[1], pulley[2]).sub(wrist);
  return deg(forearm.angleTo(cable));
}

export interface DualRowOptions {
  id: string;
  catalogId: string;
  name: string;
  kgPerSide: number;
  /** Forearm pronation at the handles: 0 palms in, toward 90 palms down. */
  pron: [number, number];
  /** Elbow flare from the sides at the finish, degrees (`flareDeg`). */
  flare: [number, number];
  /**
   * The arm's elevation every frame, for elbows that travel back and out together rather than passing the ribs on the
   * way from straight ahead to flared.
   */
  armElev?: [number, number];
  /** Hints at the finish of the pull. */
  pulled: Record<string, number>;
  /** The cue that sets the elbows' path, and the one that sets the palms. */
  cues: { flare: string; palms: string };
}

const handle = propHandles("prop-d-handle").grip;

/** A seated row with a D-handle on each of two cables, the arms in line with them. */
export function dualCableRow(o: DualRowOptions) {
  const handles = { L: cableAttachment("handleL", "prop-d-handle"), R: cableAttachment("handleR", "prop-d-handle") };
  const props = [handles.L, handles.R];
  const grasps = SIDES.map((side) => graspProp(side, `handle${side}`, handle));
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kgPerSide,
    loadUnit: "perSide",
    machines: () =>
      dualCableSeatedRowMachine({
        restCable: REST_CABLE,
        handles: (_frame, _extras, propStates) => ({ L: cableEyeAt(handles.L, propStates[0]), R: cableEyeAt(handles.R, propStates[1]) }),
      }),
    setup(body, ctx) {
      const m = ctx.machine!;
      const seat = m.surfaces!.seat;
      const pulleys = { L: m.pulleys!.pulley_L.pos as Vec3, R: m.pulleys!.pulley_R.pos as Vec3 };
      const cables = SIDES.map((side) => cableTether(`cable_${side}`, m as unknown as Parameters<typeof cableTether>[1], `pulley_${side}`, handles[side], props));
      const pullOf = (side: Side) => (at: Vector3) => new Vector3(...pulleys[side]).sub(at).normalize();
      const plate = m.surfaces!.foot_L;
      const plateOrigin = new Vector3(...plate.origin);
      const plateNormal = new Vector3(...plate.normal);
      const checks: FormCheck[] = [
        {
          id: "knees-mild",
          label: "Knees mildly bent",
          cue: SETUP_KNEES,
          evaluate: (context) =>
            everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.max(10 - deg(a[`knee_${s}.flex`]), deg(a[`knee_${s}.flex`]) - 45))), 0, "° outside a mild knee bend"),
        },
        {
          id: "upright",
          label: "Torso upright and still",
          cue: STILL_TRUNK,
          evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(body, frame)), 8, "° of torso lean"),
        },
        {
          id: "arms-out",
          label: "Arms fully outstretched",
          cue: OUTSTRETCHED,
          evaluate: ({ angles, top }) => {
            const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
            return { pass: elbow <= 15, measured: `elbows bent ${elbow.toFixed(0)}° at full reach` };
          },
        },
        {
          id: "flare",
          label: `Elbows flare ${o.flare[0]}–${o.flare[1]}° from the sides`,
          cue: o.cues.flare,
          evaluate: ({ frames, bottom }) => {
            const flare = SIDES.map((s) => flareDeg(body, frames[bottom], s));
            const lo = Math.min(...flare);
            const hi = Math.max(...flare);
            return { pass: lo >= o.flare[0] && hi <= o.flare[1], measured: `elbows flare ${lo.toFixed(0)}–${hi.toFixed(0)}° at the finish` };
          },
        },
        {
          id: "palms",
          label: "Palms angled as the cue sets them",
          cue: o.cues.palms,
          evaluate: (context) =>
            everyFrame(
              context,
              (_, a) => Math.max(...SIDES.map((s) => Math.max(o.pron[0] - 10 - deg(a[`forearm_${s}.pron`]), deg(a[`forearm_${s}.pron`]) - o.pron[1] - 10))),
              0,
              "° of forearm turn outside the palms' angle",
            ),
        },
        {
          id: "forearms-along-cables",
          label: "Forearms in line with the cables",
          cue: FOREARMS_ON_CABLES,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame, angles) => Math.max(...SIDES.map((s) => (deg(angles[`elbow_${s}.flex`]) < 25 ? 0 : forearmOffCable(body, frame, s, pulleys[s])))),
              20,
              "° of forearm off its cable",
            ),
        },
        {
          id: "elbows-behind",
          label: "Elbows finish slightly behind the torso",
          cue: FULL_RANGE,
          evaluate: ({ frames, bottom }) => {
            const ahead = Math.max(...SIDES.map((s) => elbowAhead(body, frames[bottom], s))) * 100;
            return { pass: ahead <= 0 && ahead >= -10, measured: `elbows ${(-ahead).toFixed(1)} cm behind the shoulders` };
          },
        },
        bladesTogether(PINCH),
        {
          id: "feet-on-plates",
          label: "Feet stay on the footplates",
          cue: "Position your feet in contact with the machine’s foot plates.",
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) =>
                Math.max(
                  ...SIDES.flatMap((s) => ["heel", "ballIn", "ballOut", "toe"].map((p) => Math.abs(anchorPoint(body, frame, `${p}_${s}`).sub(plateOrigin).dot(plateNormal)))),
                ) * 1000,
              12,
              " mm off the footplate",
            ),
        },
        controlledReturn(RETURN),
      ];
      const sit = {
        ...POSTURE_HINTS.seated,
        "root.y": seat.origin[1] + 0.09,
        "root.z": SEAT_Z,
        "root.pitch": 0,
        "hip.flex": 80,
        "hip.abd": 6,
        "knee.flex": 30,
        "ankle.dorsi": -5,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        "clavicle.elev": 2,
      };
      const pron = (o.pron[0] + o.pron[1]) / 2;
      const reach = { ...sit, "clavicle.prot": 15, "shoulder.elev": 70, "shoulder.plane": 90, "elbow.flex": 5, "forearm.pron": pron };
      const pulled = { ...sit, "clavicle.prot": -18, "forearm.pron": pron, ...o.pulled };
      return {
        hints: { start: reach, end: pulled },
        goals: [
          ...SIDES.flatMap((side) => plantFootFlat(body, side, m.surfaces![`foot_${side}`], pointOnPad(m.surfaces![`foot_${side}`], HEEL_ALONG, 0), 0, 80)),
          ...sitOnSeat(body, seat.origin[1], SEAT_Z, 0.006, 400),
          within(({ frame }) => rad(torsoLean(body, frame)), rad(-5), rad(5), 300),
          mirrored(body, 40),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `knee_${side}.flex`, 15, 40, 60),
            limbAlongForce(body, `elbow_${side}`, `grip_${side}`, pullOf(side), 30),
            angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
            angleWithin(body, `forearm_${side}.pron`, o.pron[0], o.pron[1], 60),
            // "A 'proud chest' posture": the blades draw back and stay down; the pull never shrugs them.
            angleWithin(body, `clavicle_${side}.elev`, -2, 3, 60),
            ...(o.armElev ? [angleWithin(body, `shoulder_${side}.elev`, o.armElev[0], o.armElev[1], 60)] : []),
          ]),
          lockAngle(body, "lumbar.flex", -3, 30),
          lockAngle(body, "thoracic.flex", 0, 30),
          lockAngle(body, "neck.flex", 0, 8),
          keepApart(body, SIDES.flatMap((side): [string, string][] => [[`forearm_${side}`, "abdomen"], [`forearm_${side}`, "chest"]])),
          keepApart(body, SIDES.map((side): [string, string] => [`upperarm_${side}`, "chest"]), 220),
        ],
        effort: true,
        steady: [
          (frame) => rad(torsoLean(body, frame)),
          (frame) => 2 * frame.pos[body.index.pelvis].z,
          (frame) => 2 * frame.pos[body.index.knee_L].y,
          (frame) => 2 * frame.pos[body.index.knee_R].y,
        ],
        keyGoals: {
          start: [
            ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
          ],
          end: [
            ...SIDES.map((side) => within(({ frame }) => elbowAhead(body, frame, side), -0.09, -0.02, 300)),
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
            ...SIDES.map((side) => within(({ frame }) => rad(flareDeg(body, frame, side)), rad(o.flare[0] + 5), rad(o.flare[1] - 3), 60)),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -anchorPoint(body, frame, "grip_L").z,
        ground: "pelvisBottom",
        props,
        propState: (frame) => SIDES.map((side, i) => carryProp(body, frame, props[i], [grasps[i]], { toward: pulleys[side] })),
        grasps,
        tethers: cables.map((c) => c.def),
        tetherState: (frame, extras, propStates) => cables.map((c) => c.state(frame, extras, propStates)),
        loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const, pulley: pulleys[side], rest: REST_CABLE })),
        support: { kind: "seated", passive: ["hip", "knee", "ankle"] },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: "dual-cable-seated-row.seat_pad" },
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
              label: `${side === "L" ? "Left" : "Right"} ${part}`,
              anchor: `${part}_${side}`,
              part: `dual-cable-seated-row.footplate_${side}`,
            })),
          ),
        ],
        tempo: PULL_TEMPO,
        phaseLabels: PULL_PHASES,
        checks,
        cameraHint: { view: "Back", azimuthDeg: -130, elevationDeg: 18, zoom: 1.08 },
      };
    },
  });
}
