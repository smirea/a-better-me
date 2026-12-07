import { Quaternion, Vector3 } from "three";
import { anchorPoint, fk, makePose, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { PropState } from "../equipment";
import { footContact, type FormCheck, type LoadAttachment } from "../exercise";
import { carried } from "../grasp";
import { padOnLimb } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import { adjustableBenchMachine, hornPlates, loadedTibBar, machineSpec, plyoBoxMachine, specParam, tibMachine } from "../machines";
import { sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, keepApart, lockAngle, mirrored, plantFootFlat, plantFootOnToeBreak, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export interface TibRaiseConfig {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** On the plate-loaded tibialis machine behind a flat bench, or with a tib bar seated on a plyo box. */
  kind: "machine" | "bar";
  /** The one foot under the roller in a single-leg rep; the other rests on the ball of its foot beside the machine. */
  working?: Side;
}

/**
 * Each working foot a little outside its hip joint (0.088 m out), one foot or two: the thighs splay just enough to
 * clear each other with hip, knee and ankle in one plane. g19's x = 0.06 for the single foot sets that plane on a tilt.
 */
const STANCE_X = 0.11;
/**
 * The free leg of a single-leg rep rests on the ball of its foot beside the machine, clear of its housing (outer face at
 * x = 0.445), the heel up as in the seated single-leg calf raise. Planted flat there, its shin would have to stand under
 * a knee spread further than the hip abducts; tucked back by the bench, the thigh slopes down across the bench's side
 * edge.
 */
const FREE_BALL = new Vector3(0.52, 0, -0.2);
/** The flat bench's seat centre sits 0.18 m behind the hips, so the lifter sits on the seat, not its front edge. */
const BENCH_AT: Vec3 = [0, 0, -0.75];
/** Hips this far behind the axle put the knees "a bit less than 90 degrees" with the ankles on it. */
const HIP_Z = -0.55;
/**
 * The plyo box on its tallest face: on the 0.61 m face g19 names, the plate on its sleeve reaches 7 cm into the floor
 * at the stretch.
 */
const BOX_HEIGHT = 0.76;
/** Hips just ahead of the box's centre, so the shins hang clear of its front face (docs/machines). */
const BOX_HIP_Z = 0.03;
const BAR_KG = specParam(machineSpec("prop-tib-bar"), "barKg");

function trunkLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

function kneeOffPlane(body: Body, frame: Frame, side: Side): number {
  const hip = frame.pos[body.index[`hip_${side}`]];
  const foot = anchorPoint(body, frame, `toe_${side}`).sub(anchorPoint(body, frame, `heel_${side}`));
  const normal = frame.pos[body.index[`ankle_${side}`]].clone().sub(hip).cross(foot).normalize();
  if (normal.x * sideSign(side) < 0) normal.negate();
  return frame.pos[body.index[`knee_${side}`]].clone().sub(hip).dot(normal);
}

const cues = {
  stretch: "Allow the machine's resistance to fully point your toes down.",
  top: "Raise the balls of your feet and toes at least slightly higher than the bottom of your heels.",
  feet: "Keep the soles of your feet against the foot platform while the tops of your feet are against the foot pad.",
  pivot: "Position your ankles aligned with the machine's pivot points.",
  still: "The rest of your body should remain stationary.",
  knees: "Sit with your knees bent a bit less than 90 degrees.",
  lower: "Avoid letting the weight abruptly yank your feet down.",
};

/** A seated tibialis raise: the feet loaded over their tops turn up about the ankles. */
export function tibRaise(config: TibRaiseConfig) {
  const machine = config.kind === "machine";
  const still = tibMachine();
  const pivot = still.pivots!.footplate;
  const axle = new Vector3(...pivot.origin);
  const bench = adjustableBenchMachine({ backAngleDeg: 0, pos: BENCH_AT });
  const box = plyoBoxMachine({ height: BOX_HEIGHT });
  const seatSurface = machine ? bench.surfaces!.seat : box.surfaces!.top;
  const seatY = seatSurface.origin[1];
  const free = config.working ? (config.working === "L" ? "R" : "L") : null;
  const feet: Side[] = config.working ? [config.working] : [...SIDES];
  const footX = (side: Side) => sideSign(side) * STANCE_X;
  const hornL = machineSpec("tib-machine").anchors.points!.horn_L.pos as Vec3;
  const rollerBind = still.surfaces!.roller.origin;
  const bar = loadedTibBar("tib-bar", config.loadKg);
  const barSpec = machineSpec("prop-tib-bar").anchors;
  const barRoller = (side: Side) => new Vector3(...barSpec.surfaces![`roller_${side}`].origin);
  const barHorn = new Vector3(...barSpec.points!.horn_C.pos).add(new Vector3(0, 0, 0.03));

  const drives = new WeakMap<Body, (frame: Frame) => number>();
  function driveFor(body: Body) {
    let drive = drives.get(body);
    if (!drive) {
      // The soles lie on the footplate, so the plate turns with them; the roller rides over the forefeet.
      const each = feet.map((side) => padOnLimb(body, still, "footplate", "dorsiDeg", [`heel_${side}`, `ballIn_${side}`]));
      drive = (frame) => each.reduce((sum, f) => sum + f(frame), 0) / each.length;
      drives.set(body, drive);
    }
    return drive;
  }

  /** The bar rides the working (or left) foot: that roller's underside on its `forefootTop`, turned with the foot. */
  const carrier: Side = config.working ?? "L";
  function barState(body: Body, frame: Frame): PropState {
    const q = frame.rot[body.index[`ankle_${carrier}`]];
    const pos = anchorPoint(body, frame, `forefootTop_${carrier}`).sub(barRoller(carrier).applyQuaternion(q));
    return { pos: [pos.x, pos.y, pos.z], quat: [q.x, q.y, q.z, q.w] };
  }

  const checks = (body: Body): FormCheck[] => [
    {
      id: "stretch",
      label: "Toes pointed down at the stretch",
      cue: cues.stretch,
      evaluate: ({ frames, angles, top }) => {
        const plantar = -Math.max(...feet.map((s) => deg(angles[top][`ankle_${s}.dorsi`])));
        const below = Math.min(...feet.map((s) => anchorPoint(body, frames[top], `heel_${s}`).y - anchorPoint(body, frames[top], `toe_${s}`).y)) * 100;
        return { pass: plantar >= 30 && below > 0, measured: `ankles plantarflex ${plantar.toFixed(0)}°, toes ${below.toFixed(1)} cm below the heels` };
      },
    },
    {
      id: "top",
      label: "Toes above the heels at the top",
      cue: cues.top,
      evaluate: ({ frames, angles, bottom }) => {
        const dorsi = Math.min(...feet.map((s) => deg(angles[bottom][`ankle_${s}.dorsi`])));
        const above = Math.min(...feet.map((s) => anchorPoint(body, frames[bottom], `toe_${s}`).y - anchorPoint(body, frames[bottom], `heel_${s}`).y)) * 100;
        return { pass: dorsi >= 5 && above >= 1, measured: `ankles ${dorsi.toFixed(0)}° dorsiflexed, toes ${above.toFixed(1)} cm above the heels` };
      },
    },
    {
      id: "still",
      label: "Only the ankles move",
      cue: cues.still,
      evaluate: ({ angles, frames }) => {
        let worst = 0;
        for (const key of feet.flatMap((s) => [`knee_${s}.flex`, `hip_${s}.flex`])) {
          const values = angles.map((a) => deg(a[key]));
          worst = Math.max(worst, Math.max(...values) - Math.min(...values));
        }
        const leans = frames.map((f) => trunkLean(body, f));
        const trunk = Math.max(...leans) - Math.min(...leans);
        return { pass: worst <= 3 && trunk <= 3, measured: `hips and knees change ${worst.toFixed(1)}°, trunk ${trunk.toFixed(1)}°` };
      },
    },
    {
      id: "knees",
      label: machine ? "Knees a bit less than 90°" : "Knees near 90°",
      cue: cues.knees,
      evaluate: (context) => {
        const [lo, hi] = machine ? [75, 88] : [80, 95];
        let min = Infinity;
        let max = -Infinity;
        for (const a of context.angles)
          for (const s of feet) {
            min = Math.min(min, deg(a[`knee_${s}.flex`]));
            max = Math.max(max, deg(a[`knee_${s}.flex`]));
          }
        return { pass: min >= lo && max <= hi, measured: `knees ${min.toFixed(0)}–${max.toFixed(0)}°` };
      },
    },
    ...(machine
      ? [
          {
            id: "ankles-on-pivot",
            label: "Ankles on the machine's pivot",
            cue: cues.pivot,
            evaluate: (context) =>
              everyFrame(
                context,
                (frame) =>
                  Math.max(...feet.map((s) => Math.hypot(frame.pos[body.index[`ankle_${s}`]].y - axle.y, frame.pos[body.index[`ankle_${s}`]].z - axle.z))) * 100,
                3,
                " cm off the axle",
              ),
          } satisfies FormCheck,
        ]
      : []),
    checkControlledLowering(cues.lower, "toEnd"),
  ];

  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.loadKg,
    loadUnit: config.working ? "perSide" : "total",
    laterality: config.working ? "unilateral" : "bilateral",
    machines: machine
      ? (body) => {
          const dorsi = driveFor(body);
          return [tibMachine({ drive: (frame) => ({ dorsiDeg: dorsi(frame) }) }), bench];
        }
      : box,
    setup(body, ctx) {
      const hipZ = machine ? HIP_Z : BOX_HIP_Z;
      const knee = machine ? 80 : 88;
      const sit: Record<string, number> = {
        "root.y": seatY + 0.1,
        "root.z": hipZ,
        "root.pitch": 0,
        "hip.flex": machine ? 70 : 88,
        "hip.abd": 3,
        "hip.rot": 0,
        "knee.flex": knee,
        "ankle.dorsi": -38,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        "shoulder.elev": 20,
        "shoulder.plane": -20,
        "elbow.flex": 10,
        "forearm.pron": 80,
      };
      if (free) Object.assign(sit, { [`hip_${free}.flex`]: 50, [`hip_${free}.abd`]: 35, [`knee_${free}.flex`]: 80, [`ankle_${free}.dorsi`]: -25 });
      const top: Record<string, number> = { ...sit, "ankle.dorsi": machine ? 8 : 15 };
      if (free) top[`ankle_${free}.dorsi`] = -25;

      let loads: LoadAttachment[];
      let ankleAt: (side: Side) => Vector3;
      let soles: Goal[] = [];
      let props = [] as ReturnType<typeof hornPlates>["props"];
      let propState: (frame: Frame) => PropState[] = () => [];
      if (machine) {
        const plates = hornPlates(ctx.machine! as ReturnType<typeof tibMachine>, config.loadKg / 2);
        props = plates.props;
        propState = (frame) => plates.states(frame, []);
        const lever = { pivot: pivot.origin, axis: pivot.axis, horn: { at: hornL, handle: rollerBind } };
        loads = feet.map((side) => ({ anchor: `forefootTop_${side}`, share: 1 / feet.length, grip: "rest", lever }));
        ankleAt = (side) => new Vector3(footX(side), axle.y, axle.z);
        const plate = still.footplates!.footplate.surface;
        const carry = carried(ctx.machines[0].carrier("footplate")!, ctx.live);
        soles = feet.flatMap((side) => plantFootFlat(body, side, plate, new Vector3(footX(side), plate.origin[1], plate.origin[2]), 0, 400, 0, carry));
      } else {
        // The plate hangs ahead of the toes and turns with the feet about the ankles: a horn on an arm pivoting there.
        const bind = fk(body, makePose(body, sit));
        const ankle = bind.pos[body.index[`ankle_${carrier}`]].clone();
        const state = barState(body, bind);
        const horn = barHorn.clone().applyQuaternion(new Quaternion(...state.quat)).add(new Vector3(...state.pos));
        loads = feet.map((side) => ({
          anchor: `forefootTop_${side}`,
          share: 1 / feet.length,
          grip: "rest" as const,
          kg: BAR_KG / feet.length,
          lever: { pivot: [0, ankle.y, ankle.z] as Vec3, axis: [1, 0, 0] as Vec3, horn: { at: [0, horn.y, horn.z] as Vec3, handle: anchorPoint(body, bind, `forefootTop_${side}`).toArray() as Vec3 } },
        }));
        ankleAt = (side) => new Vector3(footX(side), ankle.y, ankle.z);
        props = bar.props;
        propState = (frame) => bar.states(barState(body, frame));
      }

      const otherFootOnBar: Goal[] =
        !machine && !config.working
          ? [
              within(
                ({ frame }) => {
                  const s = barState(body, frame);
                  const at = barRoller("R").applyQuaternion(new Quaternion(...s.quat)).add(new Vector3(...s.pos));
                  return anchorPoint(body, frame, "forefootTop_R").distanceTo(at);
                },
                0,
                0.006,
                300,
              ),
            ]
          : [];
      const handZ = machine ? hipZ - 0.12 : -0.12;
      return {
        hints: { start: sit, end: top },
        goals: [
          ...sitOnSeat(body, seatY, hipZ, 0.01, 300),
          ...feet.flatMap((side) => [
            within(
              ({ frame }) => {
                const a = frame.pos[body.index[`ankle_${side}`]];
                const t = ankleAt(side);
                return Math.hypot(a.y - t.y, a.z - t.z);
              },
              0,
              machine ? 0.03 : 0.012,
              machine ? 60 : 300,
            ),
            within(({ frame }) => sideSign(side) * frame.pos[body.index[`ankle_${side}`]].x, sideSign(side) * footX(side) - 0.01, sideSign(side) * footX(side) + 0.02, 100),
            // Knee in the plane of hip, ankle and foot. The pointed foot lies almost along the hip-to-ankle line here, so
            // that plane turns with every degree the foot turns; the knee is held against it as the knee-line rule reads it.
            within(({ frame }) => kneeOffPlane(body, frame, side), -0.02, 0.02, 300),
            angleWithin(body, `ankle_${side}.inv`, -2, 2, 100),
            angleWithin(body, `knee_${side}.flex`, machine ? 78 : 85, machine ? 86 : 92, 100),
            // Knees over the feet: the knee-line rule, and the thighs kept off each other.
            within(({ frame }) => sideSign(side) * frame.pos[body.index[`knee_${side}`]].x, sideSign(side) * footX(side) - 0.01, sideSign(side) * footX(side) + 0.01, 150),
          ]),
          ...otherFootOnBar,
          ...soles,
          ...SIDES.flatMap((side) =>
            braceHandOnSurface(body, side, seatSurface, new Vector3(sideSign(side) * 0.3, seatY, handZ), new Vector3(0, 0, 1), 60),
          ),
          ...(free
            ? [
                // Lifted 5 mm: on its ball with the heel up, the drawn toes otherwise press 2 cm into the floor.
                ...plantFootOnToeBreak(body, free, 0, FREE_BALL, 0.15, { weight: 200, sink: -0.005 }),
                angleWithin(body, `ankle_${free}.dorsi`, -35, -15, 60),
                angleWithin(body, `ankle_${free}.inv`, -5, 5, 100),
                within(({ frame }) => kneeOffPlane(body, frame, free), -0.03, 0.03, 300),
                // Level, so the thigh doesn't slope down across the bench's side edge into the frame under its pad.
                within(({ frame }) => frame.pos[body.index[`knee_${free}`]].y, 0.46, 0.56, 200),
                keepApart(body, [[`thighShaft_${free}`, `thighShaft_${config.working!}`], [`shank_${free}`, `shank_${config.working!}`]]),
                ...["lumbar.bend", "thoracic.bend", "lumbar.twist", "thoracic.twist"].map((key) => angleWithin(body, key, -3, 3, 60)),
                // Without the other side to mirror, the shoulder girdles drift as the braced hands take the rep's sway.
                ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -6, 6, 60)),
              ]
            : [mirrored(body, 40), keepApart(body, [["thighShaft_L", "thighShaft_R"]])]),
          // One-legged, the working thigh rises to the belly unless the trunk sits a little back.
          within(({ frame }) => trunkLean(body, frame), -3, config.working ? 0 : 8, 200),
          lockAngle(body, "lumbar.flex", 0, 30),
          lockAngle(body, "thoracic.flex", 0, 30),
          angleWithin(body, "neck.flex", -5, 10, 60),
          angleWithin(body, "neck.twist", -5, 5, 60),
          angleWithin(body, "neck.bend", -5, 5, 60),
        ],
        effort: true,
        steady: [
          (frame: Frame) => trunkLean(body, frame),
          ...(free ? [0, 1, 2].map((axis) => (frame: Frame) => frame.pos[body.index[`knee_${free}`]].getComponent(axis)) : []),
          ...feet.flatMap((side) => [(frame: Frame) => frame.pos[body.index[`knee_${side}`]].y, (frame: Frame) => frame.pos[body.index[`knee_${side}`]].z]),
        ],
        keyGoals: {
          start: feet.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -40, -35, 80)),
          // The machine's footplate stops at 25° toes-up, which the soles reach at about 10° of ankle dorsiflexion with
          // the shins leaning back to the axle; the catalog asks only for the toes "at least slightly higher" than the heels.
          end: feet.map((side) => angleWithin(body, `ankle_${side}.dorsi`, machine ? 6 : 12, machine ? 9 : 18, 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => anchorPoint(body, frame, `toe_${feet[0]}`).y,
        ground: "pelvisBottom",
        props,
        propState,
        grips: "flat-floor",
        loads,
        ...(machine
          ? { contacts: { "tib-machine.roller": { foot_L: 0.2, foot_R: 0.2 }, "tib-machine.footplate": { foot_L: 0.2, foot_R: 0.2 } } }
          : {}),
        support: {
          kind: "seated",
          contacts: [
            ...SIDES.map((side) => ({ kind: "rest" as const, anchors: [`palm_${side}`] })),
            // The seat carries the backs of the thighs as well as the buttocks.
            ...SIDES.map((side) => ({ kind: "rest" as const, anchors: [`thighBackMid_${side}`] })),
            ...(machine ? feet.map((side) => ({ kind: "rest" as const, anchors: ["heel", "ballIn", "ballOut"].map((p) => `${p}_${side}`) })) : []),
            ...(free ? [footContact(free, { points: ["ballIn", "ballOut", "toe"] })] : []),
          ],
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: machine ? "adjustable-bench.seat_pad" : "plyo-box.box" },
          ...(machine
            ? feet.flatMap((side) =>
                (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: "tib-machine.footplate" })),
              )
            : []),
          ...(free ? (["forefoot", "toe"] as const).map((part) => ({ label: `Free ${part}`, anchor: `${part}_${free}`, surfaceY: 0 })) : []),
        ],
        checks: checks(body),
        phaseLabels: ["Raise", "Top", "Lower", "Stretch"],
        // The machine's plates stand either side of the feet, so its camera looks down past them from the front quarter.
        // One foot alone sits off the middle on the right, behind the right housing from that quarter, so the camera
        // looks down from higher.
        cameraHint: machine
          ? { view: "Angle", azimuthDeg: -55, elevationDeg: config.working ? 60 : 40, zoom: 1.2 }
          : { view: "Side", azimuthDeg: -90, elevationDeg: 5, zoom: 1.4 },
      };
    },
  });
}
