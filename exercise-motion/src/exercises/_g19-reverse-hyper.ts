import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, LoadAttachment } from "../exercise";
import { holdGrasp } from "../grasp";
import { padOnLimb, restOnPad } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, reverseHyperLeverMachine, reverseHyperPinMachine, type MachineInstance, type ReverseHyperLeverState } from "../machines";
import { checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

type Factory = typeof reverseHyperPinMachine;

const hipMid = new Vector3();
const ankleMid = new Vector3();
/** How far the legs have swung back from hanging plumb about the hip joints, in degrees (hip to ankle, both legs). */
export function legSwing(body: Body, frame: Frame) {
  hipMid.addVectors(frame.pos[body.index.hip_L], frame.pos[body.index.hip_R]).multiplyScalar(0.5);
  ankleMid.addVectors(frame.pos[body.index.ankle_L], frame.pos[body.index.ankle_R]).multiplyScalar(0.5).sub(hipMid);
  return deg(Math.atan2(-ankleMid.z, -ankleMid.y));
}

const trunkAxis = new Vector3();
/** The chest's pitch below level, in degrees: 0 face down and flat, positive with the head end tipped down. */
function trunkPitch(body: Body, frame: Frame) {
  trunkAxis.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-trunkAxis.y, trunkAxis.z));
}

const CUES = {
  edge: "Position the top of your hip bones just on the edge of the pad.",
  torso: "Throughout your set, keep your torso fully in contact with the pad and your neck near a neutral position, like when you are normally standing upright and looking straight ahead.",
  roller: "Position the back of your lower legs snugly against the roller pad slightly above your heels.",
  handles: "If your machine has multiple pairs of handles, select the ones that allow you to hold them with mostly straight elbows.",
  drive: "Drive your legs backward and upward in an arcing motion as you squeeze your glutes.",
  arch: "It is normal for some lower back motion to occur simultaneously with hip motion during this exercise. However, your lower back should not excessively arch at the top when appropriately using your glutes to lift the weight through the proper range of motion.",
  lower: "Reverse the movement by allowing your legs to arc downward and forward in a controlled manner.",
  bottom: "At the bottom, you can allow the machine’s lever arm to tap the stopper lightly, which can confirm you have moved through the full range to the starting position in a controlled manner.",
};

export interface ReverseHyperOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  machine: "reverse-hyper-pin" | "reverse-hyper-lever";
}

/**
 * A reverse hyper on a roller lever whose axle runs through the prone hip joints: the trunk lies on the pad with the
 * hip bones on its rear edge, the hands hold the far handles, and the straight legs swing the roller from hanging to
 * level. The pin model's cam lifts the stack with the same moment at every angle; the side-plate model's horn hangs
 * under the axle, so its moment grows with the swing.
 */
export function reverseHyper(o: ReverseHyperOptions) {
  const factory: Factory = o.machine === "reverse-hyper-pin" ? reverseHyperPinMachine : reverseHyperLeverMachine;
  const still = factory();
  const spec = machineSpec(o.machine);
  const pivot = still.pivots!.lever;
  const rollerFace = still.surfaces!.roller.origin;
  const reach = Math.hypot(rollerFace[1] - pivot.origin[1], rollerFace[2] - pivot.origin[2]);
  const part = (name: string) => `${o.machine}.${name}`;
  const pad = still.surfaces!.pad;
  const padTop = pad.origin[1];

  const rollerGap = (machine: MachineInstance<ReverseHyperLeverState>, body: Body, frame: Frame) => {
    const r = machine.atFrame(frame, [], []).surfaces!.roller;
    const n = new Vector3(...r.normal);
    const origin = new Vector3(...r.origin);
    return Math.max(...SIDES.map((s) => Math.abs(anchorPoint(body, frame, `shinBack_${s}`).sub(origin).dot(n))));
  };

  const loads = (machine: MachineInstance<ReverseHyperLeverState>): { loads: LoadAttachment[]; plates?: ReturnType<typeof hornPlates> } => {
    if (o.machine === "reverse-hyper-pin") {
      // The cam lifts the stack `stackPerRad` per radian of swing: at the roller that is the stack's weight times
      // that over the roller's reach, shared by the two legs; it pushes them back down toward hanging.
      const share = (spec.params!.stackPerRad as number) / reach / 2;
      const falls: Vec3 = [-pivot.axis[0], -pivot.axis[1], -pivot.axis[2]];
      return { loads: SIDES.map((s) => ({ anchor: `shinBack_${s}`, share, grip: "rest", lever: { pivot: pivot.origin, axis: falls } })) };
    }
    const horn = spec.anchors.points!.horn_L;
    const at = still.pointAt(horn.pos as Vec3, horn.node);
    return {
      loads: SIDES.map((s) => ({ anchor: `shinBack_${s}`, share: 0.5, grip: "rest", lever: { pivot: pivot.origin, axis: pivot.axis, horn: { at, handle: rollerFace } } })),
      plates: hornPlates(machine, o.loadKg),
    };
  };

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.loadKg,
    loadUnit: "total",
    machines: (body) => {
      const swing = padOnLimb(body, still, "roller", "swingDeg", "shinBack_L");
      return factory({ drive: (frame) => ({ swingDeg: swing(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<ReverseHyperLeverState>;
      const grasps = SIDES.map((s) => machine.grasp(s, `handle_${s}`));
      const load = loads(machine);
      const prone = {
        "root.y": spec.params!.hipY as number,
        "root.z": spec.params!.hipZ as number,
        "root.pitch": 90,
        "hip.abd": 3,
        "hip.rot": 0,
        "knee.flex": 6,
        "ankle.dorsi": -15,
        "lumbar.flex": 0,
        "thoracic.flex": 4,
        "neck.flex": 0,
        "shoulder.elev": 145,
        "shoulder.plane": 90,
        "shoulder.twist": 0,
        "elbow.flex": 12,
        "forearm.pron": 0,
      };
      const checks: FormCheck[] = [
        {
          id: "hips-on-edge",
          label: "Hip bones on the pad's rear edge",
          cue: CUES.edge,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => {
                const z = anchorPoint(body, frame, "pelvisFront").z;
                return Math.max(0, z, -0.04 - z) * 100;
              },
              0,
              " cm off the band 0–4 cm behind the edge",
            ),
        },
        {
          id: "torso-on-pad",
          label: "Torso stays on the pad",
          cue: CUES.torso,
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.max(...["chestFront", "belly"].map((a) => anchorPoint(body, frame, a).y - padTop)) * 100, 2, " cm off the pad"),
        },
        {
          id: "torso-still",
          label: "Trunk holds its angle",
          cue: CUES.torso,
          evaluate: ({ frames }) => {
            const p = frames.map((f) => trunkPitch(body, f));
            const change = Math.max(...p) - Math.min(...p);
            return { pass: change <= 4, measured: `trunk pitch changes ${change.toFixed(1)}°` };
          },
        },
        checkNeutralNeck(CUES.torso, 12),
        {
          id: "roller-snug",
          label: "Roller snug on the lower legs",
          cue: CUES.roller,
          evaluate: (context) => everyFrame(context, (frame) => rollerGap(machine, body, frame) * 100, 2, " cm between a lower leg and the roller"),
        },
        {
          id: "elbows-straight",
          label: "Mostly straight elbows",
          cue: CUES.handles,
          evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`elbow_${s}.flex`]))), 25, "° of elbow bend"),
        },
        {
          id: "legs-hang",
          label: "Legs start pointing down",
          cue: CUES.bottom,
          evaluate: ({ angles, top }) => {
            const flex = SIDES.map((s) => deg(angles[top][`hip_${s}.flex`]));
            return { pass: flex.every((f) => f >= 80 && f <= 105), measured: `hips ${flex.map((f) => f.toFixed(0)).join("° and ")}° flexed at the bottom` };
          },
        },
        {
          id: "legs-level",
          label: "Legs rise to level",
          cue: CUES.drive,
          evaluate: ({ angles, bottom }) => {
            const flex = SIDES.map((s) => deg(angles[bottom][`hip_${s}.flex`]));
            return { pass: flex.every((f) => f <= 5), measured: `hips ${flex.map((f) => f.toFixed(0)).join("° and ")}° flexed at the top` };
          },
        },
        {
          id: "no-arch",
          label: "Lower back not fully arched at the top",
          cue: CUES.arch,
          evaluate: ({ angles, bottom }) => {
            const ext = -deg(angles[bottom]["lumbar.flex"]);
            return { pass: ext <= 15, measured: `${ext.toFixed(0)}° of lumbar extension at the top` };
          },
        },
        checkControlledLowering(CUES.lower, "toEnd"),
      ];
      return {
        hints: {
          start: { ...prone, "hip.flex": 80 },
          end: { ...prone, "hip.flex": -2, "lumbar.flex": -6 },
        },
        goals: [
          ...restOnPad(body, machine, "pad", ctx.live, "chestFront", { weight: 120 }),
          ...restOnPad(body, machine, "pad", ctx.live, "belly", { weight: 120 }),
          within(({ frame }) => anchorPoint(body, frame, "pelvisFront").z, -0.036, -0.018, 300),
          // The trunk lies flat; the back arches only a little at the top, so the legs reach level through the hips.
          angleWithin(body, "thoracic.flex", 0, 8, 120),
          angleWithin(body, "lumbar.flex", -6, 4, 100),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
          ...SIDES.flatMap((s) => [
            ...restOnPad(body, machine, "roller", ctx.live, `shinBack_${s}`, { along: [-0.008, 0.008], lateral: s === "L" ? [0.04, 0.16] : [-0.16, -0.04], weight: 200 }),
            angleWithin(body, `hip_${s}.abd`, 2, 7, 60),
            angleWithin(body, `knee_${s}.flex`, 2, 10, 80),
            angleWithin(body, `elbow_${s}.flex`, 3, 20, 40),
            angleWithin(body, `ankle_${s}.dorsi`, -25, -8, 30),
          ]),
          // The legs held together inside the roller's width.
          within(({ frame }) => frame.pos[body.index.ankle_L].x - frame.pos[body.index.ankle_R].x, 0.12, 0.22, 200),
          mirrored(body, 30),
        ],
        effort: true,
        steady: [(frame) => trunkPitch(body, frame), (frame) => 5 * frame.pos[body.index.thoracic].y, (frame) => 5 * frame.pos[body.index.thoracic].z],
        keyGoals: {
          start: [within(({ frame }) => legSwing(body, frame), 4, 14, 200)],
          end: [within(({ frame }) => legSwing(body, frame), 94, 100, 200)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Lift", "Squeeze", "Lower", "Bottom"],
        progress: (frame) => legSwing(body, frame),
        ground: "chestFront",
        grasps,
        ...(load.plates ? { props: load.plates.props, propState: load.plates.states } : {}),
        loads: load.loads,
        support: {
          kind: "supported",
          passive: ["thoracic"],
          contacts: [{ kind: "rest", anchors: ["chestFront", "belly", "pelvisFront"], normal: [0, 1, 0] }],
        },
        required: [
          { label: "Chest on the pad", anchor: "chestFront", part: part("pad") },
          { label: "Belly on the pad", anchor: "belly", part: part("pad") },
          ...SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} lower leg on the roller`, anchor: `shinBack_${s}`, part: part("roller") })),
        ],
        checks,
        // The pin model's cam on the lifter's right hides his hips from that side.
        cameraHint: { view: "Side", azimuthDeg: o.machine === "reverse-hyper-pin" ? 90 : -90, elevationDeg: 5 },
      };
    },
  });
}

