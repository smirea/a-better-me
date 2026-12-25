import { Vector3 } from "three";
import { anchorPoint, SIDES, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck } from "../exercise";
import { deg, rad } from "../math";
import { checkFlatBack, checkNeutralNeck, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, pin, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { rowStation, sideName } from "./_g16-row-station";
import { torsoLean } from "./_g16-pulldown-shared";

export const span = (context: CheckContext, key: string) => {
  const v = context.angles.map((a) => deg(a[key]));
  return Math.max(...v) - Math.min(...v);
};

/** Neither has catalog instructions: the cues are what the catalog's photos show (dossier g16, family H). */
export const PHOTO_CUES = {
  hinge: "Photos: the trunk hinges at the hips from leaning forward, the bar near the footplates, to upright or slightly past it, the bar in front of the lower belly.",
  knees: "Photos: the knees hold one angle through the rep.",
  back: "Photos: the back stays flat as the trunk hinges.",
  neck: "Photos: the head stays in line with the trunk.",
  arms: "Photos: the arms stay straight on the bar throughout.",
  feet: "Photos: the soles stay on the footplates.",
  lowering: "Lower the trunk under control (Schoenfeld 2015; library rule: lowering at least 2 s).",
};

export interface SeatedHingeOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  /** Where the pelvis sits along the seat: closer to the plates bends the knees more. */
  seatZ: number;
  /** The working knees' window, held through the rep. */
  knee: [number, number];
  /** The thorax's lean off vertical, degrees, positive back: at the upright top and at the forward end. */
  top: [number, number];
  forward: [number, number];
  /** The leg that stays off the plates, its foot flat on the floor beside the seat at (x, z). */
  floorFoot?: { side: Side; x: number; z: number };
  /** Hints for the free leg. */
  freeLeg?: Record<string, number>;
}

/**
 * A hip hinge on the seated cable row: the lat bar overhand in straight arms, the pelvis on the seat and the feet on the
 * plates, the trunk tipping forward and back about the hips with a flat back while the knees hold one bend.
 */
export function seatedHinge(o: SeatedHingeOptions) {
  // One foot alone keeps the leg from sliding along its plate as the pelvis tips over the seat.
  const station = rowStation({ grip: 0.22, seatZ: o.seatZ, restCable: 0.3, floorFoot: o.floorFoot, plateWeight: o.floorFoot ? 700 : 300 });
  const working = station.plated;
  const free = o.floorFoot?.side;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    laterality: free ? "unilateral" : "bilateral",
    machines: station.machine,
    setup(body, ctx) {
      const m = ctx.machine! as ReturnType<typeof station.machine>;
      const s = station.setup(body, m, ctx.live);
      const lead = working[0];
      const checks: FormCheck[] = [
        {
          id: "hinge",
          label: "The hips move, the knees hold",
          cue: PHOTO_CUES.hinge,
          evaluate: (context) => {
            const hip = span(context, `hip_${lead}.flex`);
            const knee = Math.max(...working.map((side) => span(context, `knee_${side}.flex`)));
            return { pass: hip >= 20 && hip >= 3 * knee, measured: `hips move ${hip.toFixed(0)}°, knees ${knee.toFixed(1)}°` };
          },
        },
        {
          id: "knees-held",
          label: `${free ? `${sideName(lead)} knee` : "Knees"} held at ${o.knee[0]}–${o.knee[1]}°`,
          cue: PHOTO_CUES.knees,
          evaluate: (context) => {
            const moved = Math.max(...working.map((side) => span(context, `knee_${side}.flex`)));
            const inside = everyFrame(context, (_, a) => Math.max(...working.map((side) => Math.max(o.knee[0] - deg(a[`knee_${side}.flex`]), deg(a[`knee_${side}.flex`]) - o.knee[1]))), 0, "° outside the knee window");
            return { pass: inside.pass && moved <= 10, measured: `${inside.measured}; knees move ${moved.toFixed(1)}°` };
          },
        },
        checkFlatBack(PHOTO_CUES.back),
        checkNeutralNeck(PHOTO_CUES.neck),
        {
          id: "arms-straight",
          label: "Elbows straight",
          cue: PHOTO_CUES.arms,
          evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 10, "° of elbow bend"),
        },
        {
          id: "top",
          label: `Thorax ${o.top[0]}–${o.top[1]}° back of vertical at the top`,
          cue: PHOTO_CUES.hinge,
          evaluate: ({ frames, top }) => {
            const lean = torsoLean(body, frames[top]);
            return { pass: lean >= o.top[0] - 2 && lean <= Math.max(15, o.top[1]), measured: `thorax ${lean.toFixed(0)}° back of vertical at the top` };
          },
        },
        s.feetOnPlates(PHOTO_CUES.feet),
        checkControlledLowering(PHOTO_CUES.lowering, "toStart"),
      ];
      const knee = (o.knee[0] + o.knee[1]) / 2;
      const sit = {
        ...POSTURE_HINTS.seated,
        "root.y": s.seat.origin[1] + 0.09,
        "root.z": o.seatZ,
        "hip.abd": 6,
        "knee.flex": knee,
        "ankle.dorsi": 0,
        "lumbar.flex": 2,
        "thoracic.flex": 2,
        "neck.flex": 0,
        "clavicle.prot": 6,
        "clavicle.elev": 2,
        "shoulder.plane": 90,
        "elbow.flex": 4,
        "forearm.pron": 80,
        ...o.freeLeg,
      };
      const topLean = (o.top[0] + o.top[1]) / 2;
      const fwdLean = (o.forward[0] + o.forward[1]) / 2;
      const seatAt = new Vector3(0, s.seat.origin[1] - 0.006, o.seatZ);
      const goals: Goal[] = [
        ...s.feet,
        pin(body, "pelvisBottom", () => seatAt, 400),
        ...s.hands,
        s.barAboveKnees(200),
        // One leg works, but both arms hold the bar alike: left to themselves on one leg, they rolled the bar in the hands.
        mirrored(body, 150, { legs: !free }),
        ...working.map((side) => angleWithin(body, `knee_${side}.flex`, o.knee[0] + 2, o.knee[1] - 2, 80)),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 0, 6, 80),
          lockAngle(body, `clavicle_${side}.elev`, 1, 60),
          lockAngle(body, `clavicle_${side}.prot`, 7, 80),
        ]),
        lockAngle(body, "lumbar.flex", 2, 80),
        lockAngle(body, "thoracic.flex", 2, 80),
        lockAngle(body, "neck.flex", 0, 10),
        lockAngle(body, "neck.twist", 0, 30),
        lockAngle(body, "neck.bend", 0, 30),
        ...(free
          ? [
              lockAngle(body, "lumbar.twist", 0, 60),
              lockAngle(body, "thoracic.twist", 0, 60),
              lockAngle(body, "lumbar.bend", 0, 60),
              lockAngle(body, "thoracic.bend", 0, 60),
              ...SIDES.map((side) => angleWithin(body, `wrist_${side}.dev`, -8, 8, 40)),
            ]
          : []),
      ];
      return {
        hints: {
          start: { ...sit, "root.pitch": -topLean, "hip.flex": 90 - topLean, "shoulder.elev": 50 },
          end: { ...sit, "root.pitch": fwdLean, "hip.flex": 90 + fwdLean, "shoulder.elev": 70 },
        },
        goals,
        effort: true,
        steady: working.map((side) => (frame: Frame) => 2 * frame.pos[body.index[`knee_${side}`]].y),
        keyGoals: {
          start: [within(({ frame }) => rad(torsoLean(body, frame)), rad(o.top[0]), rad(o.top[1]), 300)],
          end: [within(({ frame }) => rad(-torsoLean(body, frame)), rad(o.forward[0]), rad(o.forward[1]), 300)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => anchorPoint(body, frame, "grip_L").z,
        ground: "pelvisBottom",
        props: s.props,
        propState: s.propState,
        grasps: s.grasps,
        tethers: s.tethers,
        tetherState: s.tetherState,
        loads: s.loads,
        support: {
          kind: "seated",
          passive: ["knee", "ankle"],
          bars: s.bars,
          ...(free ? { contacts: s.contacts, stance: "staggered" as const } : {}),
        },
        required: s.required,
        tempo: hypertrophyTempo("toStart"),
        phaseLabels: ["Hinge forward", "Stretch", "Sit up", "Top"],
        checks,
        cameraHint: { view: "Side", azimuthDeg: -100, elevationDeg: 12, zoom: 1.05 },
      };
    },
  });
}
