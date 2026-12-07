import { Vector3 } from "three";
import { SIDES, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { Contact, FormCheck, LoadAttachment, RequiredContact } from "../exercise";
import { holdGrasp } from "../grasp";
import { padOnLimb, restOnPad, skinPoint, type SkinPoint } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import { assistedNordicMachine, hornPlates, machineSpec, type AssistedNordicState, type MachineInstance } from "../machines";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, within } from "../solver";

// The catalog has no instructions for this exercise; the cues below are the dossier's, after the Hammer Strength
// Assisted Nordic Ham and the Nordic literature (`docs/research/g19-lower-machines-new.md`, "Assisted Nordic").
const CUES = {
  hips: "Keep the knees, hips and shoulders in one line as the body lowers about the knees.",
  range: "Lower from upright as far as you can control, to about 30° of knee bend.",
  slow: "Lower slowly, letting the counterweight take part of your weight.",
  pivot: "Kneel with the knees at the machine's pivot point.",
  heels: "Hook the ankles under the rollers.",
  spine: "Keep the spine neutral.",
};

const MACHINE = "assisted-nordic";
// The roller at its lowest, on the backs of the lower legs lying on their pads.
const SETTINGS = { rollerOffset: -0.02 };
/**
 * The back of the lower leg over the Achilles tendon, where the roller bears 0.38 m behind the knees: no named anchor
 * sits there (`heelBack` is the heel bone, 5 cm further back), so the roller is no required contact and the
 * "heels-anchored" check measures this point instead.
 */
const achilles = (s: Side): SkinPoint => ({ joint: `knee_${s}`, local: [0, -0.375, -0.05] });
const still = assistedNordicMachine(SETTINGS);
const knee = new Vector3(...still.pivots!.lever.origin);
let lean: (frame: Frame) => number = () => 0;

/**
 * Assisted Nordic hamstring curl: kneeling with the knees on the lever's axle, the backs of the lower legs under the
 * ankle roller and the chest on a pad at the lever's far end, the body lowers about the knees as one plank and the
 * hamstrings brake it. Counterweight plates on the lever's short end, below and behind the axle, push the chest pad
 * back up: the logged weight is help, and more of it makes the rep easier. The lever follows the chest every frame.
 */
export const spec = composeExercise({
  id: "machine-assisted-nordic-hamstring-curl",
  catalogId: "2fe5c6f170d880b9ae43dcd4a5b3df15",
  name: "Machine-Assisted Nordic Hamstring Curl",
  defaultLoadKg: 20,
  loadUnit: "total",
  machines: (body) => {
    lean = padOnLimb(body, still, "chest_pad", "leanDeg", "chest");
    return assistedNordicMachine({ ...SETTINGS, drive: (frame) => ({ leanDeg: lean(frame) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine! as MachineInstance<AssistedNordicState>;
    const grasps = SIDES.map((s) => machine.grasp(s, `handle_${s}`));
    // The counterweight drawn on the horns: the default 20 kg, half on each.
    const plates = hornPlates(machine, 10);
    const roller = still.surfaces!.ankle_roller;
    const raw = machineSpec(MACHINE).anchors.points!.horn_L;
    const pivot = still.pivots!.lever;
    const chestAt = still.surfaces!.chest_pad.origin;
    // The counterweight's moment about the knees turns with the lever: plates hung behind and below the axle lift as
    // the body leans forward, and push the chest pad back.
    const loads: LoadAttachment[] = [
      { anchor: "chest", share: 1, grip: "rest", assist: true, lever: { pivot: pivot.origin, axis: pivot.axis, horn: { at: still.pointAt(raw.pos as Vec3, raw.node), handle: chestAt } } },
    ];
    const kneeOff = (frame: Frame) =>
      Math.max(...SIDES.map((s) => Math.hypot(frame.pos[body.index[`knee_${s}`]].y - knee.y, frame.pos[body.index[`knee_${s}`]].z - knee.z)));
    const achillesPoints = SIDES.map((s) => skinPoint(body, achilles(s)));
    const at = new Vector3();
    const rollerGap = (frame: Frame) => {
      const o = new Vector3(...roller.origin);
      const n = new Vector3(...roller.normal);
      return Math.max(...achillesPoints.map((read) => Math.abs(read(frame, at).sub(o).dot(n))));
    };
    const checks: FormCheck[] = [
      {
        id: "hips-extended",
        label: "Hips stay extended",
        cue: CUES.hips,
        evaluate: (c) => everyFrame(c, (_, a) => Math.max(...SIDES.map((s) => deg(a[`hip_${s}.flex`]))), 15, "° of hip bend"),
      },
      {
        id: "range",
        label: "From upright to deep",
        cue: CUES.range,
        evaluate: (c) => {
          const top = deg(c.angles[c.top]["knee_L.flex"]);
          const bottom = deg(c.angles[c.bottom]["knee_L.flex"]);
          return { pass: top >= 85 && bottom <= 40, measured: `knees ${top.toFixed(0)}° → ${bottom.toFixed(0)}°` };
        },
      },
      {
        id: "slow-lowering",
        label: "Slow lowering",
        cue: CUES.slow,
        evaluate: ({ sequence }) => {
          const phase = sequence.phases.find((p) => p.name === "lower")!;
          const s = (phase.to - phase.from + 1) / sequence.fps;
          return { pass: s >= 2.5, measured: `lowers in ${s.toFixed(1)} s` };
        },
      },
      { id: "knees-on-pivot", label: "Knees on the pivot", cue: CUES.pivot, evaluate: (c) => everyFrame(c, (frame) => kneeOff(frame) * 100, 4, " cm from the axle") },
      { id: "heels-anchored", label: "Lower legs under the roller", cue: CUES.heels, evaluate: (c) => everyFrame(c, (frame) => rollerGap(frame) * 100, 2, " cm off the roller") },
      {
        id: "spine",
        label: "Neutral spine",
        cue: CUES.spine,
        evaluate: (c) => everyFrame(c, (_, a) => Math.abs(deg(a["lumbar.flex"])), 8, "° of lumbar bend"),
      },
    ];
    const contacts: Contact[] = [
      { kind: "rest", anchors: ["kneecap_L", "kneecap_R", "shin_L", "shin_R"] },
    ];
    const required: RequiredContact[] = [
      ...SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} knee on its pad`, anchor: `kneecap_${s}`, part: `${MACHINE}.knee_pad_${s}` })),
      ...SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} shin on its pad`, anchor: `shin_${s}`, part: `${MACHINE}.knee_pad_${s}` })),
      { label: "Chest on the pad", anchor: "chest", part: `${MACHINE}.chest_pad` },
    ];
    const kneel = {
      "root.y": 1.0,
      "root.z": 0.1,
      "root.pitch": 10,
      "hip.flex": 0,
      "hip.abd": 2,
      "hip.rot": 0,
      "knee.flex": 82,
      "ankle.dorsi": -40,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
      "shoulder.elev": 35,
      "shoulder.plane": 80,
      "elbow.flex": 90,
      "forearm.pron": 0,
    };
    return {
      hints: { start: kneel, end: { ...kneel, "root.y": 0.78, "root.z": 0.5, "root.pitch": 62, "knee.flex": 28 } },
      goals: [
        ...SIDES.map((s) => within(({ frame }) => Math.hypot(frame.pos[body.index[`knee_${s}`]].y - knee.y, frame.pos[body.index[`knee_${s}`]].z - knee.z), 0, 0.008, 300)),
        ...SIDES.flatMap((s) => restOnPad(body, machine, `knee_pad_${s}`, ctx.live, `kneecap_${s}`, { weight: 120 })),
        ...SIDES.flatMap((s) => restOnPad(body, machine, `knee_pad_${s}`, ctx.live, `shin_${s}`, { weight: 120 })),
        // The roller's surface is the plane under it, so the legs are also held below its line.
        ...SIDES.flatMap((s) => restOnPad(body, machine, "ankle_roller", ctx.live, achilles(s), { along: [-0.01, 0.01], weight: 120 })),
        // The lower legs lie level and straight back on their pads, the shins turning neither in nor out.
        ...SIDES.flatMap((s) => [
          within(({ frame }) => (s === "L" ? 1 : -1) * frame.pos[body.index[`knee_${s}`]].x, 0.085, 0.095, 200),
          within(({ frame }) => frame.pos[body.index[`ankle_${s}`]].x - frame.pos[body.index[`knee_${s}`]].x, -0.008, 0.008, 200),
          within(({ frame }) => frame.pos[body.index[`ankle_${s}`]].y - frame.pos[body.index[`knee_${s}`]].y, -0.04, 0.02, 200),
        ]),
        ...SIDES.map((s) => angleWithin(body, `hip_${s}.rot`, -5, 5, 60)),
        ...SIDES.map((s) => angleWithin(body, `hip_${s}.abd`, 0, 5, 60)),
        ...restOnPad(body, machine, "chest_pad", ctx.live, "chest", { along: [-0.08, 0.08], weight: 150 }),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
        ...SIDES.map((s) => angleWithin(body, `hip_${s}.flex`, -2, 8, 100)),
        // The feet hang relaxed and pointed behind the roller, the insteps toward the floor.
        ...SIDES.map((s) => angleWithin(body, `ankle_${s}.dorsi`, -45, -30, 40)),
        angleWithin(body, "lumbar.flex", -4, 4, 60),
        angleWithin(body, "thoracic.flex", -2, 6, 60),
        angleWithin(body, "neck.flex", -8, 8, 40),
        mirrored(body, 40),
      ],
      effort: true,
      // The lower legs lie still on their pads while the body turns about the knees above them.
      steady: [
        ...SIDES.flatMap((s) => [(frame: Frame) => 5 * frame.pos[body.index[`ankle_${s}`]].y, (frame: Frame) => 5 * frame.pos[body.index[`ankle_${s}`]].z]),
        (frame) => deg(frame.rot[body.index.lumbar].angleTo(frame.rot[body.index.pelvis])),
      ],
      keyGoals: {
        start: SIDES.map((s) => angleWithin(body, `knee_${s}.flex`, 86, 92, 80)),
        end: SIDES.map((s) => angleWithin(body, `knee_${s}.flex`, 32, 37, 80)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: { lower: 3, bottom: 0.3, raise: 2, top: 0.4 },
      phaseLabels: ["Lower", "Bottom", "Rise", "Top"],
      progress: (frame) => lean(frame),
      ground: "kneecap_L",
      grasps,
      props: plates.props,
      propState: plates.states,
      loads,
      support: { kind: "planted", contacts },
      required,
      checks,
      cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 5 },
    };
  },
});
