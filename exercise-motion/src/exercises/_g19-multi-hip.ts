import { Vector3 } from "three";
import { anchorPoint, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type Contact, type FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { padOnLimb, restOnPad } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import { machineSpec, multiHipMachine, type MachineInstance, type MultiHipState } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, plantFootFlat, within, type Goal } from "../solver";
import { pelvisRoll, radiusAbout, squareSpine, swingAbout } from "./_g19-glute-kickback";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** Stack lift per radian the arm turns past its start pin (`CAM` in `src/machines/multi-hip.ts`). */
const CAM = 0.1;

type Station = "extension" | "abduction" | "adduction";

/**
 * Which way the lifter faces at each station, as the root's yaw in degrees, and the handles he holds. The side
 * stations' bars run along world Z, across the lifter: `holdGrasp`'s overhand style reads "across" as world X, and its
 * neutral style points both thumbs the same way, so those bars are held by their axis alone.
 */
const STATIONS: Record<Station, { yaw: number; handles: [string, string]; grip?: "overhand" }> = {
  extension: { yaw: 0, handles: ["front_L", "front_R"], grip: "overhand" },
  abduction: { yaw: 90, handles: ["abduction_L", "abduction_R"] },
  adduction: { yaw: -90, handles: ["adduction_L", "adduction_R"] },
};

const fwd = new Vector3();
/** How far the pelvis turns off the station's facing, in degrees. */
function pelvisTurn(body: Body, frame: Frame, yaw: number) {
  fwd.set(0, 0, 1).applyQuaternion(frame.rot[0]);
  let d = deg(Math.atan2(fwd.x, fwd.z)) - yaw;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

const up = new Vector3();
/** How far the chest leans forward from upright, in degrees, whichever way the lifter faces. */
function chestLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  fwd.set(0, 0, 1).applyQuaternion(frame.rot[0]);
  fwd.y = 0;
  fwd.normalize();
  return deg(Math.atan2(up.dot(fwd), up.y));
}

export interface MultiHipOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  station: Station;
  /** The roller face the thigh pushes and the skin point on the thigh that meets it. */
  face: "roller_front" | "roller_rear";
  on: string;
  rollerOffset: number;
  /** The start pin, past which the arm lifts the stack, and which way it lifts it. */
  startDeg: number;
  resist: 1 | -1;
  /** The working hip's motion: flexion (`hip_R.flex`) or abduction (`hip_R.abd`) ranges at each end, in degrees. */
  motion: { key: "hip_R.flex" | "hip_R.abd"; start: [number, number]; end: [number, number] };
  /** Working knee bend held through the rep, degrees. */
  knee: [number, number];
  /** Working hip flexion held through the rep, for the abduction and adduction stations. */
  hipFlex?: [number, number];
  /** Chest lean forward from upright, degrees. */
  lean: [number, number];
  /** The stance foot's heel, in the lifter's own frame: across (m, + to his left) and along (m, + ahead). */
  stance: [number, number];
  checks: (body: Body, frameOf: (frame: Frame) => number) => FormCheck[];
  cues: { lower: string; still: string };
  phaseLabels: [string, string, string, string];
}

/**
 * A multi-hip machine: one arm on a hub beside the right hip, whose roller the right thigh pushes forward, back, out
 * or in while the lifter stands on the left foot and holds the handlebar. The hub turns about world X, so the lifter
 * faces +Z for flexion and extension, and stands side-on to the hub (facing +X or −X) for abduction and adduction;
 * in every station the right hip joint sits on the hub's axis. The arm's angle is read from the thigh every frame;
 * the stack's cam resists with the same moment at every angle past the start pin.
 */
export function multiHip(o: MultiHipOptions) {
  const settings: Partial<MultiHipState> = { rollerOffset: o.rollerOffset, startDeg: o.startDeg, resist: o.resist };
  const still = multiHipMachine(settings);
  const pivot = still.pivots!.arm;
  const hub = new Vector3(...pivot.origin);
  const face = still.surfaces![o.face];
  const reach = Math.hypot(face.origin[1] - hub.y, face.origin[2] - hub.z);
  const station = STATIONS[o.station];
  const yawRad = (station.yaw * Math.PI) / 180;
  /** A point in the lifter's own frame (across to his left, along ahead) about the station's pelvis. */
  const place = (across: number, along: number, y: number, pelvis: Vector3) =>
    new Vector3(pelvis.x + across * Math.cos(yawRad) + along * Math.sin(yawRad), y, pelvis.z - across * Math.sin(yawRad) + along * Math.cos(yawRad));
  const stationKey = { extension: "stationExtension", abduction: "stationAbduction", adduction: "stationAdduction" }[o.station];
  const pelvis = new Vector3(...(machineSpec("multi-hip").params![stationKey] as unknown as { pelvis: Vec3 }).pelvis);
  let armOf: (frame: Frame) => number = () => 0;

  const hipOffAxle = (body: Body, frame: Frame) => {
    const h = frame.pos[body.index.hip_R];
    return Math.hypot(h.y - hub.y, h.z - hub.z);
  };

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "perSide",
    laterality: "unilateral",
    machines: (body) => {
      armOf = padOnLimb(body, still, o.face, "armDeg", o.on);
      return multiHipMachine({ ...settings, drive: (frame) => ({ armDeg: armOf(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<MultiHipState>;
      const platform = machine.surfaces!.platform;
      const top = platform.origin[1];
      const grasps = station.handles.map((h, i) => machine.grasp(i === 0 ? "L" : "R", h));
      const heel = place(o.stance[0], o.stance[1], top, pelvis);
      const sweep: Goal[] =
        o.station === "extension"
          ? [
              // The leg swings in the hip's own plane, straight ahead of the hip.
              within(({ frame }) => frame.pos[body.index.knee_R].x - frame.pos[body.index.hip_R].x, -0.02, 0.02, 300),
              within(({ frame }) => frame.pos[body.index.ankle_R].x - frame.pos[body.index.hip_R].x, -0.03, 0.03, 300),
            ]
          : [angleWithin(body, "hip_R.flex", ...(o.hipFlex ?? [-10, 10]), 120)];
      const checks: FormCheck[] = [
        {
          id: "hip-on-pivot",
          label: "Hip in line with the pivot",
          cue: "Strive to align the pivot point specifically with the bony bump (greater trochanter) that you could feel on the side of your hip.",
          evaluate: (context) => everyFrame(context, (frame) => hipOffAxle(body, frame) * 100, 4, " cm from the axle"),
        },
        {
          id: "stance-planted",
          label: "Stance foot stays planted",
          cue: o.cues.still,
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.max(...["heel_L", "ballIn_L", "ballOut_L"].map((a) => Math.abs(anchorPoint(body, frame, a).y - top))) * 1000, 12, " mm off the foot plate"),
        },
        {
          id: "stance-knee",
          label: "Stance knee holds its bend",
          cue: o.cues.still,
          evaluate: ({ angles }) => {
            const v = angles.map((a) => deg(a["knee_L.flex"]));
            const change = Math.max(...v) - Math.min(...v);
            return { pass: change <= 8, measured: `stance knee changes ${change.toFixed(1)}°` };
          },
        },
        {
          id: "square",
          label: "Belt buckle points straight ahead",
          cue: "Continue keeping your kneecap, chest, and imaginary belt buckle pointing straight forward throughout your set.",
          evaluate: (context) =>
            everyFrame(context, (frame, a) => Math.max(Math.abs(pelvisTurn(body, frame, station.yaw)), Math.abs(deg(a["hip_R.rot"])) / 2), 5, "° of pelvis turn (or half the hip's rotation)"),
        },
        ...o.checks(body, (frame) => armOf(frame)),
        checkControlledLowering(o.cues.lower, "toEnd"),
      ];
      const base = {
        ...POSTURE_HINTS.standing,
        "root.x": pelvis.x,
        "root.y": hub.y,
        "root.z": pelvis.z,
        "root.yaw": station.yaw,
        "root.pitch": (o.lean[0] + o.lean[1]) / 2,
        "hip_L.flex": (o.lean[0] + o.lean[1]) / 2 + 2,
        "knee_L.flex": 8,
        "ankle_L.dorsi": 4,
        "knee_R.flex": (o.knee[0] + o.knee[1]) / 2,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        "shoulder.elev": 35,
        "shoulder.plane": 70,
        "elbow.flex": 50,
        "forearm.pron": 80,
      };
      const at = (key: string, v: number) => ({ [key]: v });
      const contacts: Contact[] = [footContact("L"), ...grasps.map((g): Contact => ({ kind: "hold", anchors: [`grip_${g.side}`] }))];
      // The stack resists the arm's turn away from its start pin with the same moment at every angle.
      const falls: Vec3 = [-o.resist * pivot.axis[0], -o.resist * pivot.axis[1], -o.resist * pivot.axis[2]];
      return {
        hints: {
          start: { ...base, ...at(o.motion.key, (o.motion.start[0] + o.motion.start[1]) / 2) },
          end: { ...base, ...at(o.motion.key, (o.motion.end[0] + o.motion.end[1]) / 2) },
        },
        goals: [
          ...plantFootFlat(body, "L", top, heel, (station.yaw * Math.PI) / 180 + 0.08, 200),
          ...restOnPad(body, machine, o.face, ctx.live, o.on, { along: o.station === "extension" ? [-0.03, 0.03] : [-0.012, 0.012], lateral: [-0.012, 0.012], weight: 300 }),
          within(({ frame }) => radiusAbout(anchorPoint(body, frame, o.on), pivot.origin), reach - 0.03, reach + 0.03, 400),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: station.grip, weight: 300, align: 20 })),
          within(({ frame }) => hipOffAxle(body, frame), 0, 0.025, 400),
          within(({ frame }) => pelvisTurn(body, frame, station.yaw), -3, 3, 300),
          within(({ frame }) => pelvisRoll(body, frame), -3, 3, 300),
          within(({ frame }) => chestLean(body, frame), o.lean[0], o.lean[1], 200),
          angleWithin(body, "knee_R.flex", o.knee[0], o.knee[1], 150),
          angleWithin(body, "hip_R.rot", -6, 6, 100),
          angleWithin(body, "knee_L.flex", 6, 12, 100),
          angleWithin(body, "lumbar.flex", -2, 3, 100),
          angleWithin(body, "neck.flex", -12, 8, 200),
          ...(["L", "R"] as const).flatMap((s) => [angleWithin(body, `shoulder_${s}.elev`, 25, 70, 60), angleWithin(body, `shoulder_${s}.plane`, 20, 70, 40)]),
          // The working foot hangs over the platform, which the stance foot stands on.
          within(({ frame }) => Math.min(...["heel_R", "toe_R", "ballIn_R", "ballOut_R"].map((a) => anchorPoint(body, frame, a).y)) - top, 0.02, 2, 300),
          ...sweep,
          ...squareSpine(body),
        ],
        effort: true,
        steady: [(frame) => chestLean(body, frame), (frame) => 5 * frame.pos[0].x, (frame) => 5 * frame.pos[0].y, (frame) => 5 * frame.pos[0].z],
        keyGoals: {
          start: [angleWithin(body, o.motion.key, o.motion.start[0], o.motion.start[1], 150)],
          end: [angleWithin(body, o.motion.key, o.motion.end[0], o.motion.end[1], 150)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: o.phaseLabels,
        progress: (frame) => o.resist * swingAbout(anchorPoint(body, frame, o.on), pivot.origin),
        ground: "heel_L",
        grasps,
        loads: [{ anchor: o.on, share: CAM / reach, grip: "rest", lever: { pivot: pivot.origin, axis: falls } }],
        support: { kind: "standing", feet: ["L"], contacts },
        required: [
          ...(["heel", "ballIn", "ballOut", "toe"] as const).map((a) => ({ label: `Left ${a}`, anchor: `${a}_L`, part: "multi-hip.platform" })),
          { label: "Thigh on the roller", anchor: o.on, part: "multi-hip.roller" },
        ],
        checks,
        cameraHint:
          o.station === "extension"
            ? { view: "Side", azimuthDeg: 60, elevationDeg: 10 }
            : // At the adduction station the stack stands ahead of the lifter, so the camera looks from ahead and to his left.
              { view: "Front", azimuthDeg: station.yaw > 0 ? 90 : 60, elevationDeg: station.yaw > 0 ? 5 : 15 },
      };
    },
  });
}

export const MULTI_HIP_CUES = {
  still: "Strive to have all the motion come from your hip while keeping the rest of your body stationary. The foot of your other leg should remain firmly planted on the foot plate throughout your set.",
  arch: "In particular, avoid excessively arching your lower back, which is a common technique error that can occur when trying to move the roller pad further back than what your hip mobility permits.",
  level: "Keep the tops of your hip bone level with each other rather than hiking up the top of your working leg's hip bone.",
};

/** The lower back's change in arch from the start to the far end of the rep stays small. */
export function checkNoArch(cue: string): FormCheck {
  return {
    id: "no-arch",
    label: "No arching of the lower back",
    cue,
    evaluate: ({ angles, top, bottom }) => {
      const change = Math.abs(deg(angles[top]["lumbar.flex"] - angles[bottom]["lumbar.flex"]));
      return { pass: change <= 8, measured: `lumbar bend changes ${change.toFixed(1)}° start to end` };
    },
  };
}

/** The hips stay level: the pelvis tips no more than 5° from where it starts. */
export function checkLevelHips(body: Body, cue: string): FormCheck {
  return {
    id: "level-hips",
    label: "Hips stay level",
    cue,
    evaluate: (context) => {
      const r0 = pelvisRoll(body, context.frames[0]);
      return everyFrame(context, (frame) => Math.abs(pelvisRoll(body, frame) - r0), 5, "° of pelvis tilt");
    },
  };
}

/** A working-side angle at one end of the rep, in a range. */
export function checkAt(id: string, label: string, cue: string, key: string, at: "start" | "peak", lo: number, hi: number): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: ({ angles, top, bottom }) => {
      const v = deg(angles[at === "start" ? top : bottom][key]);
      return { pass: v >= lo && v <= hi, measured: `${key} ${v.toFixed(0)}° at the ${at === "start" ? "start" : "end"} (${lo}° to ${hi}°)` };
    },
  };
}

/** The working knee's bend stays in a range every frame. */
export function checkKneeHeld(cue: string, lo: number, hi: number): FormCheck {
  return {
    id: "knee-held",
    label: "Working knee holds its bend",
    cue,
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(0, lo - deg(a["knee_R.flex"]), deg(a["knee_R.flex"]) - hi), 0, `° outside ${lo}°–${hi}° of knee bend`),
  };
}
