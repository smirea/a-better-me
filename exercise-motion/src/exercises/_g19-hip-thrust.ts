import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type Contact, type FormCheck, type LoadAttachment, type RequiredContact } from "../exercise";
import { holdGrasp } from "../grasp";
import type { PadSurface } from "../equipment";
import { livePad, padOnLimb, skinPoint, type SkinPoint } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import { gluteDriveMachine, hipThrustMachine, hipThrustMachinePlate, hornPlates, machineSpec, type HipThrustMachineState, type MachineInstance } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, plantFootFlat, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export type ThrustMachine = "pin" | "plate" | "drive";

// The plate model's pad, steep over the thighs at the bottom, meets the thigh's top twice there: across the crease at
// about -7°, sunk 8 cm into the thighs further down, and on the thighs at about +5°. The floor keeps it on the second.
const MACHINES = {
  pin: { id: "hip-thrust-machine", factory: hipThrustMachine, padFloorDeg: undefined },
  plate: { id: "hip-thrust-machine-plate", factory: hipThrustMachinePlate, padFloorDeg: 2 },
  drive: { id: "glute-drive", factory: gluteDriveMachine, padFloorDeg: undefined },
} as const;

/** Stack lift per radian of lever lift on the pin model (`hip-thrust-machine.ts`). */
const STACK_PER_RAD = 0.5;
/** How far the skin presses into a pad it rests on. */
const SINK = 0.008;
/** The thigh's collision capsule near the hip (`body.ts`): radius, and how far down the femur it reaches. */
const THIGH_CAPSULE = { radius: 0.1, reach: 0.436 * 0.433 };
const capEnd = new Vector3();

/**
 * The top of the thigh from just below the hip crease to its middle: the hip pad lies across the crease at the top,
 * and on the tops of the thighs a hand's breadth further down when the hips are bent.
 */
const thighTop = (s: Side): [SkinPoint, SkinPoint] => [
  { joint: `hip_${s}`, local: [0, -0.02, 0.105] },
  { joint: `hip_${s}`, local: [0, -0.3, 0.115] },
];

const pa = new Vector3();
const pb = new Vector3();
const pc = new Vector3();
const pn = new Vector3();
const axisDir = new Vector3();
/**
 * How far a point, or the nearest point of a segment, sits off the hip pad's face: a flat pad's plane, or a roller's
 * cylinder (`radius`), whose axis runs across the face. Negative when it sinks in.
 */
function padGap(s: PadSurface, a: Vector3, b?: Vector3) {
  pn.set(...s.normal);
  pc.set(...s.origin);
  if (!s.radius) return Math.min(pa.subVectors(a, pc).dot(pn), b ? pb.subVectors(b, pc).dot(pn) : Infinity);
  pc.addScaledVector(pn, -s.radius);
  axisDir.set(...s.up).cross(pn).normalize();
  pa.subVectors(a, pc);
  pa.addScaledVector(axisDir, -pa.dot(axisDir));
  if (!b) return pa.length() - s.radius;
  pb.subVectors(b, pc);
  pb.addScaledVector(axisDir, -pb.dot(axisDir));
  const d = pb.sub(pa);
  const t = Math.max(0, Math.min(1, -pa.dot(d) / Math.max(d.lengthSq(), 1e-12)));
  return pa.addScaledVector(d, t).length() - s.radius;
}

const pelvisSide = new Vector3();
const thighA = new Vector3();
const thighB = new Vector3();
/** The thigh's direction, hip to knee (two scratch vectors, so both sides can be read in one expression). */
const thighDir = (body: Body, frame: Frame, s: Side) =>
  (s === "L" ? thighA : thighB).subVectors(frame.pos[body.index[`knee_${s}`]], frame.pos[body.index[`hip_${s}`]]);
const neckUp = new Vector3();
const trunkUp = new Vector3();
/** The head's bow against the trunk, in radians. */
function neckFlex(body: Body, frame: Frame) {
  neckUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.neck]);
  trunkUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return neckUp.angleTo(trunkUp);
}

const side = (s: Side) => (s === "L" ? "Left" : "Right");

function mid(body: Body, frame: Frame, a: string, b: string) {
  return new Vector3().addVectors(frame.pos[body.index[a]], frame.pos[body.index[b]]).multiplyScalar(0.5);
}

/** How far the hip joints sit off the line from the knees to the shoulders, seen from the side, in metres. */
function offLockoutLine(body: Body, frame: Frame, feet: Side[]) {
  const knee = feet.length === 2 ? mid(body, frame, "knee_L", "knee_R") : frame.pos[body.index[`knee_${feet[0]}`]].clone();
  const hip = feet.length === 2 ? mid(body, frame, "hip_L", "hip_R") : frame.pos[body.index[`hip_${feet[0]}`]].clone();
  const shoulder = mid(body, frame, "shoulder_L", "shoulder_R");
  for (const p of [knee, hip, shoulder]) p.x = 0;
  const d = new Vector3().subVectors(shoulder, knee).normalize();
  const h = hip.sub(knee);
  return h.addScaledVector(d, -h.dot(d)).length();
}

export interface HipThrustOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  machine: ThrustMachine;
  /** The working foot alone on the plate (the right), the left leg held up bent. */
  singleLeg: boolean;
  /** The seat's setting: at its lowest, the thighs and trunk come near 90° at the bottom, as the catalog's set-up asks. */
  seatOffset?: number;
  /** Heel distance up the footplate from its near edge. */
  heelAlong: number;
}

const CUES = {
  pad: "Depending on what your machine has, snugly fasten the hip belt around the crease of your hips, or set the hip pad snugly on top of the crease of your hips.",
  line: "At the end of the lifting phase, you should be able to draw a straight line from your knee through your hip to your shoulder when viewed from the side. Your thighs and torso should naturally become aligned when you fully contract your glutes.",
  lineOne: "At the end of the lifting phase, you should be able to draw a straight line from your knee through your hip to your shoulder when viewed from the side. Your thigh and torso should naturally become aligned when you fully contract your glute.",
  arch: "Focus on moving your hips and avoid arching your lower back excessively. Rather than flaring up (which occurs from lower back arching), the bottom of your ribs should remain pointing down toward your hip bones.",
  archOne: "Focus on moving your hip and avoid arching your lower back excessively. Rather than flaring up (which occurs from lower back arching), the bottom of your ribs should remain pointing down toward your hip bones.",
  flat: "Reverse the movement in a controlled manner by lowering your hips through the full range of motion in which you can keep your lower back flat.",
  flatDrive: "Bend your hips in a controlled manner to lower your hips through the full range of motion in which you can keep your lower back flat.",
  depth: "Adjust the seat to a height that can result in your thighs and torso forming reasonably close to a 90-degree angle (when viewed from the side) when you are in the starting position.",
  depthOne: "Adjust the seat to a height that can result in your thigh and torso forming reasonably close to a 90-degree angle (when viewed from the side) when you are in the starting position.",
  depthDrive: "Most lifters should be able to reach the point at which their thighs and torso form at least a 90-degree angle (when viewed from the side), but your individual end range can be affected by your hip mobility.",
  knees: "The degree to which your knees are bent will decrease as you thrust your hips up during a rep, so initially setting up with a little over 90 degrees of knee bend can help you achieve about 90 degrees of knee bend at the top of the rep.",
  kneesOne: "The degree to which your knee is bent will decrease as you thrust your hips up during a rep, so initially setting up with a little over 90 degrees of knee bend can help you achieve about 90 degrees of knee bend at the top of the rep.",
  kneesDrive: "Lie down with your hips aligned with the hip belt/pad, back on the back pad, and the soles of your feet fully on the foot plate with your knees bent by close to 90 degrees.",
  chin: "Tuck your chin mildly toward your chest, and maintain this neck position throughout the exercise.",
  back: "Throughout the exercise, keep your upper back snugly in contact with the back pad and the soles of your feet fully planted on the foot plate while concentrating pressure through your heels.",
  backOne: "Throughout the exercise, keep your upper back snugly in contact with the back pad and your foot fully planted on the foot plate while concentrating pressure through your heel.",
  backDrive: "Throughout the exercise, keep your back snugly in contact with the back pad and the soles of your feet fully planted on the foot plate while concentrating pressure through your heels.",
  stance: "Situate your feet near shoulder width apart with your toes pointing straight ahead or mildly out to the sides, depending on what is most comfortable.",
  stanceOne: "Place the soles of your feet fully on the foot plate, hip-width apart, with your knees bent mildly greater than 90 degrees, and your toes pointing straight ahead.",
  free: "Lift your one foot (on the side you will not train during this set) off the foot plate, and situate it in a comfortable position throughout your set.",
  lower: "You do not have to perform an extremely slow lowering phase, but you should avoid simply letting gravity pull you down abruptly, as opposed to using your glutes to control the descent actively.",
  lowerOne: "You do not have to perform an extremely slow lowering phase, but you should avoid simply letting gravity pull you down abruptly, as opposed to using your glute to control the descent actively.",
};

/**
 * A machine hip thrust: the upper back turns on the rounded front edge of the back pad, the soles push the inclined
 * footplate, and a hip pad on arms from axles under the back pad's edge lies across the hip creases, its lever read
 * from the body every frame. The pin model's cam lifts a stack (a constant moment); the plate model and the Glute
 * Drive carry plates on horns whose moment turns with the arms. Hands hold the grips on the pad's arms. The seated
 * machines start at the bottom, the pelvis just over the seat; the Glute Drive starts from the top, where the
 * lifter unhooks its safety arms, and lowers first.
 */
export function hipThrust(o: HipThrustOptions) {
  const { id: mid_, factory, padFloorDeg } = MACHINES[o.machine];
  const spec = machineSpec(mid_);
  const settings: Partial<HipThrustMachineState> = { seatOffset: o.seatOffset ?? 0 };
  const still = factory(settings);
  const fromTop = o.machine === "drive";
  const feet: Side[] = o.singleLeg ? ["R"] : ["L", "R"];
  const one = o.singleLeg;
  let thrust: (frame: Frame) => number = () => 0;

  const loads = (): LoadAttachment[] => {
    const pivot = still.pivots!.lever;
    const pad = new Vector3(...still.surfaces!.hip_pad.origin);
    if (o.machine === "pin") {
      const reach = Math.hypot(pad.y - pivot.origin[1], pad.z - pivot.origin[2]);
      const lifted = new Vector3(...still.at({ thrustDeg: 2 }).surfaces!.hip_pad.origin).sub(pad).normalize();
      // Negative turns about the axle lift the pad, so the stack pulls it back with positive ones.
      return [
        {
          anchor: "beltFront",
          share: STACK_PER_RAD / reach,
          grip: "rest",
          lever: { pivot: pivot.origin, axis: pivot.axis },
          stop: { origin: [pad.x, pad.y, pad.z], normal: [lifted.x, lifted.y, lifted.z] },
        },
      ];
    }
    const raw = spec.anchors.points!.horn_L;
    const horn = still.pointAt(raw.pos as Vec3, raw.node);
    return [{ anchor: "beltFront", share: 1, grip: "rest", lever: { pivot: pivot.origin, axis: pivot.axis, horn: { at: horn, handle: [pad.x, pad.y, pad.z] } } }];
  };

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: one ? "perSide" : "total",
    ...(one ? { laterality: "unilateral" as const } : {}),
    machines: (body) => {
      const range: [number, number] | undefined = padFloorDeg === undefined ? undefined : [padFloorDeg, still.at({ thrustDeg: 1e9 }).state.thrustDeg];
      const drives = feet.map((s) => padOnLimb(body, still, "hip_pad", "thrustDeg", thighTop(s), { range }));
      thrust = (frame) => drives.reduce((sum, fn) => sum + fn(frame), 0) / drives.length;
      return factory({ ...settings, drive: (frame) => ({ thrustDeg: thrust(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<HipThrustMachineState>;
      // The grips on the pad's arms beside the hips ride up and down with it, the hands holding the pad in place.
      const grasps = SIDES.map((s) => machine.grasp(s, `pad_${s}`));
      const plateSurface = machine.footplates!.footplate.surface;
      const plateUp = new Vector3(...plateSurface.up);
      const heel = (x: number) => new Vector3(...plateSurface.origin).addScaledVector(plateUp, o.heelAlong).setX(x);
      const stanceX = one ? 0.1 : 0.16;
      const footGoals = feet.flatMap((s) => plantFootFlat(body, s, plateSurface, heel(s === "L" ? stanceX : -stanceX), one ? 0 : 0.12, 500));

      const edgeRaw = spec.anchors.points!.back_edge_axis;
      const edge = new Vector3(...still.pointAt(edgeRaw.pos as Vec3, edgeRaw.node));
      const edgeRadius = spec.params!.backEdgeRadius as number;
      const backPad = still.surfaces!.back_pad;
      const blades = SIDES.map((s) => `blade_${s}`);
      // The shoulder blades lie on the pad's rounded front edge: one edge radius from its axis, less the skin's give.
      const onEdge = (anchor: string) => {
        const p = new Vector3();
        return ({ frame }: { frame: Frame }) => {
          anchorPoint(body, frame, anchor, p);
          return Math.hypot(p.y - edge.y, p.z - edge.z) - edgeRadius + SINK;
        };
      };
      const edgeGoals: Goal[] = blades.flatMap((a) => {
        const gap = onEdge(a);
        return [
          ({ frame, push }) => push(120 * gap({ frame })),
          // On the pad's top, behind the edge, not down its front.
          within(({ frame }) => anchorPoint(body, frame, a).z - edge.z, -0.12, 0.01, 200),
        ];
      });
      const overPad = ["traps", "occiput", "skullBack", "neckBack"].map((a) => {
        const origin = new Vector3(...backPad.origin);
        const n = new Vector3(...backPad.normal);
        return within(({ frame }) => anchorPoint(body, frame, a).sub(origin).dot(n), 0.005, 5, 200);
      });

      const pad = livePad(machine, "hip_pad", ctx.live);
      const tops = SIDES.map((s) => thighTop(s).map((p) => skinPoint(body, p)));
      const belt = skinPoint(body, "beltFront");
      const ta = new Vector3();
      const tb = new Vector3();
      const sideGap = (s: PadSurface, frame: Frame, i: number) => padGap(s, tops[i][0](frame, ta), tops[i][1](frame, tb));
      const padGoals: Goal[] = [
        // Each thigh's top rests on the pad, and neither it nor the pelvis's front sinks through it.
        ...SIDES.map((_, i) => within(({ frame, q }) => sideGap(pad(frame, q), frame, i), -SINK - 0.004, 0.004, 300)),
        ...SIDES.flatMap((_, i) =>
          [0, 1].map((k) => within(({ frame, q }) => padGap(pad(frame, q), tops[i][k](frame, ta)), -SINK - 0.004, 5, 300)),
        ),
        within(({ frame, q }) => padGap(pad(frame, q), belt(frame, ta)), -SINK - 0.004, 5, 300),
        // The thigh's collision capsule (radius 0.10 m round the femur from the hip joint) stays out of the pad but
        // for the soft tissue's give.
        ...SIDES.map((s) =>
          within(({ frame, q }) => {
            const hip = frame.pos[body.index[`hip_${s}`]];
            capEnd.subVectors(frame.pos[body.index[`knee_${s}`]], hip).setLength(THIGH_CAPSULE.reach).add(hip);
            return padGap(pad(frame, q), hip, capEnd) - THIGH_CAPSULE.radius;
          }, -0.012, 5, 300),
        ),
      ];
      const padGapNow = (frame: Frame) => {
        const s = machine.atFrame(frame, [], []).surfaces!.hip_pad as PadSurface;
        return Math.max(...SIDES.map((_, i) => Math.abs(sideGap(s, frame, i))));
      };

      const seatY = still.surfaces!.seat?.origin[1];
      const hipsUp = (c: { top: number; bottom: number }) => (fromTop ? c.top : c.bottom);
      const hipsDown = (c: { top: number; bottom: number }) => (fromTop ? c.bottom : c.top);
      const hipKey = (s: Side) => `hip_${s}.flex`;
      const kneeKey = (s: Side) => `knee_${s}.flex`;
      const checks: FormCheck[] = [
        {
          id: "lockout-line",
          label: "Knee, hip and shoulder in line at the top",
          cue: one ? CUES.lineOne : CUES.line,
          evaluate: (c) => {
            const f = c.frames[hipsUp(c)];
            const off = offLockoutLine(body, f, feet);
            const hip = Math.max(...feet.map((s) => Math.abs(deg(c.angles[hipsUp(c)][hipKey(s)]))));
            return { pass: off <= 0.04 && hip <= 5, measured: `hip ${(off * 100).toFixed(1)} cm off the line, hip bend ${hip.toFixed(1)}°` };
          },
        },
        {
          id: "no-arch",
          label: "Lower back doesn't arch",
          cue: one ? CUES.archOne : CUES.arch,
          evaluate: (c) => {
            const change = deg(c.angles[hipsDown(c)]["lumbar.flex"]) - deg(c.angles[hipsUp(c)]["lumbar.flex"]);
            return { pass: change <= 6, measured: `lumbar extends ${change.toFixed(1)}° from the bottom to the top` };
          },
        },
        {
          id: "flat-bottom",
          label: "Lower back flat at the bottom",
          cue: fromTop ? CUES.flatDrive : CUES.flat,
          evaluate: (c) => {
            const flex = deg(c.angles[hipsDown(c)]["lumbar.flex"]);
            return { pass: flex <= 10, measured: `lumbar flexion ${flex.toFixed(1)}° at the bottom` };
          },
        },
        {
          id: "depth",
          label: "Thighs and torso near 90° at the bottom",
          cue: fromTop ? CUES.depthDrive : one ? CUES.depthOne : CUES.depth,
          evaluate: (c) => {
            const hip = Math.min(...feet.map((s) => deg(c.angles[hipsDown(c)][hipKey(s)])));
            return { pass: hip >= 80, measured: `hips bent ${hip.toFixed(0)}° at the bottom` };
          },
        },
        {
          id: "knees",
          label: "Knees a little over 90° at the bottom, about 90° at the top",
          cue: fromTop ? CUES.kneesDrive : one ? CUES.kneesOne : CUES.knees,
          evaluate: (c) => {
            const upK = Math.max(...feet.map((s) => deg(c.angles[hipsUp(c)][kneeKey(s)])));
            const downK = Math.max(...feet.map((s) => deg(c.angles[hipsDown(c)][kneeKey(s)])));
            return { pass: upK >= 80 && upK <= 100 && downK >= 95 && downK <= 120, measured: `knees ${downK.toFixed(0)}° at the bottom, ${upK.toFixed(0)}° at the top` };
          },
        },
        {
          id: "chin",
          label: "Chin tucked and held",
          cue: CUES.chin,
          evaluate: ({ angles }) => {
            const v = angles.map((a) => deg(a["neck.flex"]));
            const lo = Math.min(...v);
            const hi = Math.max(...v);
            return { pass: lo >= 10 && hi <= 35 && hi - lo <= 8, measured: `neck flexion ${lo.toFixed(0)}..${hi.toFixed(0)}°` };
          },
        },
        {
          id: "back-on-pad",
          label: "Upper back stays on the pad",
          cue: fromTop ? CUES.backDrive : one ? CUES.backOne : CUES.back,
          evaluate: (c) => {
            const gaps = blades.map(onEdge);
            const contact = everyFrame(c, (frame) => Math.max(...gaps.map((g) => Math.abs(g({ frame })))) * 100, 2, " cm off the pad's edge");
            const first = anchorPoint(body, c.frames[0], "blade_L");
            const slide = Math.max(...c.frames.map((f) => anchorPoint(body, f, "blade_L").distanceTo(first)));
            // The shoulder blades roll over the edge as the trunk turns, so they travel a little round it.
            return { pass: contact.pass && slide <= 0.05, measured: `${contact.measured}; blades travel ${(slide * 100).toFixed(1)} cm` };
          },
        },
        {
          id: "hip-pad",
          label: "Hip pad snug on the hip creases",
          cue: CUES.pad,
          evaluate: (c) => everyFrame(c, (frame) => padGapNow(frame) * 100, 2, " cm between the thighs and the pad"),
        },
        {
          id: "stance",
          label: one ? "Working foot under the hip, toes straight" : "Feet near shoulder width",
          cue: one ? CUES.stanceOne : CUES.stance,
          evaluate: ({ frames }) => {
            const f = frames[0];
            if (one) {
              const x = anchorPoint(body, f, "heel_R").x;
              return { pass: x <= -0.06 && x >= -0.14, measured: `right heel ${(x * 100).toFixed(0)} cm right of centre` };
            }
            const w = anchorPoint(body, f, "heel_L").x - anchorPoint(body, f, "heel_R").x;
            return { pass: w >= 0.28 && w <= 0.4, measured: `heels ${(w * 100).toFixed(0)} cm apart` };
          },
        },
        ...(one
          ? [
              {
                id: "free-leg",
                label: "Free leg held up straight",
                cue: CUES.free,
                evaluate: (c) => {
                  const low = Math.min(...c.frames.map((f) => anchorPoint(body, f, "heel_L").y - plateSurface.origin[1]));
                  return { pass: low >= 0.1, measured: `left heel ${(low * 100).toFixed(0)} cm or more above the plate` };
                },
              } satisfies FormCheck,
            ]
          : []),
        checkControlledLowering(one ? CUES.lowerOne : CUES.lower, fromTop ? "toStart" : "toEnd"),
      ];

      const sup = POSTURE_HINTS.supineFlat;
      const arms = { "shoulder.elev": 35, "shoulder.plane": 40, "elbow.flex": 70, "forearm.pron": 0, "neck.flex": 22 };
      const bottom = {
        ...sup,
        ...arms,
        "root.y": (seatY ?? 0.32) + 0.08,
        "root.z": 0,
        "root.pitch": -50,
        "lumbar.flex": 2,
        "thoracic.flex": 0,
        "hip.flex": 85,
        "hip.abd": 4,
        "knee.flex": 112,
        "ankle.dorsi": 10,
      };
      const top = { ...bottom, "root.y": (seatY ?? 0.32) + 0.3, "root.pitch": -88, "hip.flex": 0, "knee.flex": 90, "ankle.dorsi": 0 };
      const freeLeg = { "knee_L.flex": 5, "hip_L.abd": 7, "ankle_L.dorsi": 0 };
      const down = one ? { ...bottom, ...freeLeg } : bottom;
      const upPose = one ? { ...top, ...freeLeg } : top;

      const downGoals: Goal[] = [
        ...feet.map((s) => angleWithin(body, hipKey(s), 83, 95, 120)),
        ...(seatY === undefined ? [] : [within(({ frame }) => anchorPoint(body, frame, "seat").y - seatY, 0, 0.02, 200)]),
      ];
      const upGoals: Goal[] = [
        ...feet.map((s) => angleWithin(body, hipKey(s), -3, 3, 80)),
        ...feet.map((s) => angleWithin(body, kneeKey(s), 85, 95, 60)),
        within(({ frame }) => offLockoutLine(body, frame, feet), 0, 0.025, 150),
      ];
      // The free leg held out straight beside the working thigh, under the hip pad with it: the pad spans both hip
      // creases, so a free thigh bent up toward the chest (the dossier's pick) would rise through it. The catalog
      // allows either ("you can lift your leg up with a straight knee or a bent knee"). The pelvis stays square.
      const freeGoals: Goal[] = one
        ? [
            within(({ frame }) => deg(thighDir(body, frame, "L").setX(0).angleTo(thighDir(body, frame, "R").setX(0))), 0, 5, 120),
            angleWithin(body, "knee_L.flex", 0, 8, 80),
            within(({ frame }) => pelvisSide.set(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]).y, -0.03, 0.03, 400),
            within(({ frame }) => pelvisSide.set(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]).z, -0.03, 0.03, 400),
            within(({ frame }) => pelvisSide.set(1, 0, 0).applyQuaternion(frame.rot[body.index.thoracic]).y, -0.04, 0.04, 300),
            within(({ frame }) => pelvisSide.set(1, 0, 0).applyQuaternion(frame.rot[body.index.thoracic]).z, -0.04, 0.04, 300),
            angleWithin(body, "neck.twist", -5, 5, 80),
            ...(["lumbar.bend", "thoracic.bend", "neck.bend"] as const).map((k) => angleWithin(body, k, -3, 3, 150)),
            // The free thigh a little out from the working one, so the two don't press together.
            angleWithin(body, "hip_L.abd", 5, 10, 150),
            angleWithin(body, "hip_R.abd", -2, 5, 150),
            ...SIDES.map((s) => angleWithin(body, `hip_${s}.rot`, -8, 8, 150)),
          ]
        : [];

      const contacts: Contact[] = [
        ...feet.map((s) => footContact(s, { normal: plateSurface.normal as Vec3 })),
        { kind: "rest", anchors: blades, normal: [0, Math.SQRT1_2, Math.SQRT1_2] },
      ];
      const required: RequiredContact[] = [
        ...feet.flatMap((s) => (["heel", "ballIn", "ballOut"] as const).map((a) => ({ label: `${side(s)} ${a}`, anchor: `${a}_${s}`, part: `${mid_}.footplate` }))),
        ...blades.map((a, i) => ({ label: `${side(SIDES[i])} shoulder blade on the pad`, anchor: a, part: `${mid_}.back_pad` })),
      ];
      const plates = o.machine === "pin" ? null : hornPlates(machine, one ? o.loadKg / 2 : o.loadKg / 2);
      return {
        hints: fromTop ? { start: upPose, end: down } : { start: down, end: upPose },
        goals: [
          ...footGoals,
          ...edgeGoals,
          ...overPad,
          ...padGoals,
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 200 })),
          ...freeGoals,
          angleWithin(body, "neck.flex", 12, 18, 80),
          angleWithin(body, "lumbar.flex", 0, 4, 200),
          angleWithin(body, "thoracic.flex", -3, 2, 150),
          mirrored(body, 30, { legs: !one }),
        ],
        effort: true,
        // The shoulder blades stay put on the pad's edge while the trunk turns about them, rather than rolling along it.
        steady: [
          (frame) => deg(neckFlex(body, frame)),
          (frame) => deg(frame.rot[body.index.thoracic].angleTo(frame.rot[body.index.lumbar])),
          ...blades.flatMap((a) => [(frame: Frame) => 5 * anchorPoint(body, frame, a).y, (frame: Frame) => 5 * anchorPoint(body, frame, a).z]),
        ],
        keyGoals: fromTop ? { start: upGoals, end: downGoals } : { start: downGoals, end: upGoals },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo(fromTop ? "toStart" : "toEnd"),
        phaseLabels: fromTop ? ["Lower", "Bottom", "Thrust", "Squeeze"] : ["Thrust", "Squeeze", "Lower", "Bottom"],
        progress: (frame) => (fromTop ? -thrust(frame) : thrust(frame)),
        ground: "blade_L",
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: loads(),
        support: { kind: "planted", contacts },
        required,
        checks,
        // The plate models' plates hang at hip height beside the hips, so their camera looks down over the near ones.
        cameraHint: o.machine === "pin" ? { view: "Side", azimuthDeg: -90, elevationDeg: 5 } : { view: "Angle", azimuthDeg: -60, elevationDeg: 35 },
      };
    },
  });
}
