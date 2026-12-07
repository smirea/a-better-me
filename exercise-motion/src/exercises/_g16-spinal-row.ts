import { anchorPoint, SIDES, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck, Tempo } from "../exercise";
import { deg, rad } from "../math";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, pin, within, type Goal } from "../solver";
import { bladesTogether, elbowBehind } from "./_rows";
import { pelvisTilt, rowStation, shouldersAheadOfHips, torsoLean } from "./_g16-row-station";
import { Vector3 } from "three";

/**
 * "Reasonably slow" or "fairly slow" on the way back to the rounded stretch: 1.5 s up, a short squeeze, 2.5 s down
 * and a breath at the stretch (dossier g16, family G).
 */
const SPINE_TEMPO: Tempo = { lower: 1.5, bottom: 0.4, raise: 2.5, top: 0.4 };
const SEAT_Z = -0.64;

const span = (context: CheckContext, key: string) => {
  const v = context.angles.map((a) => deg(a[key]));
  return Math.max(...v) - Math.min(...v);
};

/** The frame, in seconds from the start of the lift, by which a joint covers 90% of its travel in the lifting phase. */
function ninetyPercent(context: CheckContext, read: (a: Record<string, number>) => number) {
  const { angles, top, bottom, sequence } = context;
  const from = read(angles[top]);
  const to = read(angles[bottom]);
  for (let i = top; i <= bottom; i++) if ((read(angles[i]) - from) / (to - from) >= 0.9) return (i - top) / sequence.fps;
  return (bottom - top) / sequence.fps;
}

/** The spine's and the elbows' travel at the two ends, degrees, which `inSync` holds in step. */
const LUMBAR_ENDS = [27, -2];
const ELBOW_ENDS = [4, 102];

/**
 * "Row the bar toward you in sync with the same rate at which you are straightening your back": every frame, the
 * share of the way the lower back has straightened matches the share the elbows have bent.
 */
function inSync(): Goal {
  return ({ angles: a, push }) => {
    const back = (LUMBAR_ENDS[0] - deg(a["lumbar.flex"])) / (LUMBAR_ENDS[0] - LUMBAR_ENDS[1]);
    for (const side of SIDES) {
      const arm = (deg(a[`elbow_${side}.flex`]) - ELBOW_ENDS[0]) / (ELBOW_ENDS[1] - ELBOW_ENDS[0]);
      push(8 * (back - arm));
    }
  };
}

/**
 * One joint moving in step with the lower back's straightening, from `from` at the stretch to `to` upright, within
 * `tolerance` degrees: left free inside its two end windows, it turned back mid-rep.
 */
function followsBack(key: string, from: number, to: number, tolerance: number, weight: number): Goal {
  return ({ angles: a, push }) => {
    const back = (LUMBAR_ENDS[0] - deg(a["lumbar.flex"])) / (LUMBAR_ENDS[0] - LUMBAR_ENDS[1]);
    const off = deg(a[key]) - (from + back * (to - from));
    push(weight * rad(Math.max(0, Math.abs(off) - tolerance)));
  };
}

export interface SpinalRowOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  /** The row pulls the bar to the torso as the back straightens; the back extension keeps the elbows straight. */
  row: boolean;
  cues: {
    curl: string;
    hipsStill: string;
    upright: string;
    arms: string;
    feet: string;
    knees: string;
    tempo: string;
    sync?: string;
    blades?: string;
  };
}

/**
 * Seated on the cable row, the lat bar overhand at shoulder width: the back rounds forward from the hips' fixed tilt
 * until the arms reach toward the pulley, then straightens to a proud, upright chest. The hips and knees hold still;
 * the spine is the motion.
 */
export function spinalRow(o: SpinalRowOptions) {
  const station = rowStation({ grip: 0.24, seatZ: SEAT_Z, restCable: 0.3 });
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    machines: station.machine,
    setup(body, ctx) {
      const m = ctx.machine! as ReturnType<typeof station.machine>;
      const s = station.setup(body, m, ctx.live);
      const checks: FormCheck[] = [
        {
          id: "whole-back-curl",
          label: "Lower, middle and upper back round together",
          cue: o.cues.curl,
          evaluate: ({ angles, top }) => {
            const lumbar = deg(angles[top]["lumbar.flex"]);
            const thoracic = deg(angles[top]["thoracic.flex"]);
            return { pass: lumbar >= 20 && thoracic >= 15, measured: `lumbar ${lumbar.toFixed(0)}°, thoracic ${thoracic.toFixed(0)}° rounded at the stretch` };
          },
        },
        {
          id: "hips-still",
          label: "Hips still",
          cue: o.cues.hipsStill,
          evaluate: (context) => {
            const moved = Math.max(span(context, "hip_L.flex"), span(context, "hip_R.flex"));
            return { pass: moved <= 8, measured: `hips move ${moved.toFixed(1)}°` };
          },
        },
        {
          id: "upright-finish",
          label: "Upright, shoulders over the hips, back not overarched",
          cue: o.cues.upright,
          evaluate: ({ frames, angles, bottom }) => {
            const lean = torsoLean(body, frames[bottom]);
            const lumbar = deg(angles[bottom]["lumbar.flex"]);
            const ahead = shouldersAheadOfHips(body, frames[bottom]) * 100;
            return {
              pass: Math.abs(lean) <= 6 && lumbar >= -8 && lumbar <= 3 && Math.abs(ahead) <= 4,
              measured: `thorax ${lean.toFixed(0)}° off vertical, lumbar ${lumbar.toFixed(0)}°, shoulders ${ahead.toFixed(1)} cm ahead of the hips`,
            };
          },
        },
        o.row
          ? {
              id: "arms",
              label: "Arms straight at the stretch, elbows behind the torso at the finish",
              cue: o.cues.arms,
              evaluate: ({ angles, frames, top, bottom }) => {
                const bent = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
                const behind = Math.min(...SIDES.map((side) => elbowBehind(body, frames[bottom], side))) * 100;
                return { pass: bent <= 15 && behind >= 0 && behind <= 10, measured: `elbows bent ${bent.toFixed(0)}° at the stretch, ${behind.toFixed(1)} cm behind the torso at the finish` };
              },
            }
          : {
              id: "arms",
              label: "Elbows straight",
              cue: o.cues.arms,
              evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 10, "° of elbow bend"),
            },
        {
          id: "knees-mild",
          label: "Knees mildly bent and still",
          cue: o.cues.knees,
          evaluate: (context) =>
            everyFrame(context, (_, a) => Math.max(...SIDES.map((side) => Math.max(10 - deg(a[`knee_${side}.flex`]), deg(a[`knee_${side}.flex`]) - 45))), 0, "° outside a mild knee bend"),
        },
        s.feetOnPlates(o.cues.feet),
        {
          id: "slow-return",
          label: "Slow return to the stretch",
          cue: o.cues.tempo,
          evaluate: ({ sequence }) => {
            const seconds = (name: string) => {
              const phase = sequence.phases.find((p) => p.name === name)!;
              return (phase.to - phase.from + 1) / sequence.fps;
            };
            const lift = seconds("lower");
            const back = seconds("raise");
            return { pass: back >= 2 && back > lift, measured: `straightens in ${lift.toFixed(1)} s, rounds back in ${back.toFixed(1)} s` };
          },
        },
        ...(o.row
          ? [
              bladesTogether(o.cues.blades!),
              {
                id: "in-sync",
                label: "Row and back straighten together",
                cue: o.cues.sync!,
                evaluate: (context: CheckContext) => {
                  const elbow = ninetyPercent(context, (a) => a["elbow_L.flex"]);
                  const back = ninetyPercent(context, (a) => a["lumbar.flex"]);
                  return { pass: Math.abs(elbow - back) <= 0.15, measured: `elbows and lower back reach 90% of their travel ${Math.abs(elbow - back).toFixed(2)} s apart` };
                },
              },
            ]
          : []),
      ];
      const sit = {
        ...POSTURE_HINTS.seated,
        "root.y": s.seat.origin[1] + 0.09,
        "root.z": SEAT_Z,
        "root.pitch": 0,
        "hip.flex": 82,
        "hip.abd": 6,
        "knee.flex": 22,
        "ankle.dorsi": -5,
        "neck.flex": 0,
        "clavicle.elev": 2,
        "forearm.pron": 80,
      };
      const rounded = {
        ...sit,
        "lumbar.flex": 30,
        "thoracic.flex": 26,
        "neck.flex": 14,
        "clavicle.prot": 20,
        "shoulder.elev": 98,
        "shoulder.plane": 90,
        "elbow.flex": 4,
      };
      const upright = o.row
        ? { ...sit, "lumbar.flex": -3, "thoracic.flex": -2, "clavicle.prot": -18, "shoulder.elev": 55, "shoulder.plane": -35, "shoulder.twist": 10, "elbow.flex": 100 }
        : { ...sit, "lumbar.flex": -3, "thoracic.flex": -2, "clavicle.prot": 0, "shoulder.elev": 60, "shoulder.plane": 90, "elbow.flex": 4 };
      const seatAt = new Vector3(0, s.seat.origin[1] - 0.006, SEAT_Z);
      const goals: Goal[] = [
        ...s.feet,
        pin(body, "pelvisBottom", () => seatAt, 400),
        mirrored(body, 150),
        ...s.hands,
        ...SIDES.flatMap((side: Side) => [
          angleWithin(body, `knee_${side}.flex`, 12, 30, 60),
          lockAngle(body, `clavicle_${side}.elev`, 1, 60),
          followsBack(`clavicle_${side}.prot`, 12, o.row ? -20 : -4, 4, 40),
          ...(o.row ? [] : [angleWithin(body, `elbow_${side}.flex`, 0, 6, 60)]),
        ]),
        angleWithin(body, "neck.flex", -2, 20, 30),
        // "While minimizing any hip motion": the pelvis sits upright on the seat at both ends, so the curl is all spine.
        within(({ frame }) => rad(pelvisTilt(body, frame)), rad(0), rad(8), 200),
        // "Avoid excessively arching your lower back beyond this point": the back never arches past its standing curve.
        angleWithin(body, "lumbar.flex", -6, 40, 80),
        angleWithin(body, "thoracic.flex", -6, 35, 80),
        followsBack("thoracic.flex", 22, -2.5, 4, 40),
        ...(o.row ? [inSync()] : []),
        s.barAboveKnees(200, 0.1),
        keepApart(body, SIDES.flatMap((side): [string, string][] => [[`forearm_${side}`, "abdomen"], [`forearm_${side}`, "chest"]])),
      ];
      return {
        hints: { start: rounded, end: upright },
        goals,
        effort: true,
        // "While minimizing any hip motion": the seat holds the pelvis, and its tilt stays where it is.
        steady: [(frame: Frame) => 2 * frame.pos[body.index.pelvis].z, ...SIDES.map((side) => (frame: Frame) => 2 * frame.pos[body.index[`knee_${side}`]].y)],
        keyGoals: {
          start: [
            // The chest comes down onto the thighs past about this much curl on the row's seat (dossier: "reduce
            // thoracic.flex if not"); the whole-back check still asks lumbar ≥ 20 and thoracic ≥ 15.
            angleWithin(body, "lumbar.flex", 24, 30, 200),
            // "As if you were seated and leaning forward to try to reach an object just barely within your reach":
            // the arms reach out toward the pulley, not down to the shins.
            ...SIDES.map((side) => angleWithin(body, `shoulder_${side}.elev`, 92, 108, 60)),
            angleWithin(body, "thoracic.flex", 18, 24, 200),
            angleWithin(body, "neck.flex", 8, 20, 40),
            ...SIDES.flatMap((side) => [angleWithin(body, `elbow_${side}.flex`, 0, 6, 60), angleWithin(body, `clavicle_${side}.prot`, 8, 16, 60)]),
          ],
          end: [
            within(({ frame }) => rad(torsoLean(body, frame)), rad(-4), rad(4), 300),
            within(({ frame }) => shouldersAheadOfHips(body, frame), -0.03, 0.03, 300),
            angleWithin(body, "lumbar.flex", -5, 0, 80),
            angleWithin(body, "thoracic.flex", -5, 0, 80),
            angleWithin(body, "neck.flex", -2, 4, 40),
            ...(o.row
              ? SIDES.flatMap((side) => [
                  within(({ frame }) => elbowBehind(body, frame, side), 0.02, 0.08, 300),
                  angleWithin(body, `clavicle_${side}.prot`, -25, -15, 60),
                ])
              : SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -8, 0, 60))),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => (o.row ? -anchorPoint(body, frame, "grip_L").z : -shouldersAheadOfHips(body, frame)),
        ground: "pelvisBottom",
        props: s.props,
        propState: s.propState,
        grasps: s.grasps,
        tethers: s.tethers,
        tetherState: s.tetherState,
        loads: s.loads,
        support: { kind: "seated", passive: ["hip", "knee", "ankle"], bars: s.bars },
        required: s.required,
        tempo: SPINE_TEMPO,
        phaseLabels: o.row ? ["Row up", "Squeeze", "Round forward", "Stretch"] : ["Straighten", "Squeeze", "Round forward", "Stretch"],
        checks,
        cameraHint: { view: "Side", azimuthDeg: -100, elevationDeg: 12, zoom: 1.05 },
      };
    },
  });
}
