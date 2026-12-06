import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type Contact, type FormCheck, type RequiredContact } from "../exercise";
import { holdGrasp } from "../grasp";
import { livePad, padOnLimb, skinPoint, type SkinPoint } from "../machine-contacts";
import { deg } from "../math";
import { standingHipThrustMachine, type MachineInstance, type StandingHipThrustState } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, plantFootFlat, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

// The catalog has no instructions for this exercise; the cues below are the dossier's, after the Booty Builder and
// Titan pages (`docs/research/g19-lower-machines-new.md`, "Standing machine hip thrust").
const CUES = {
  hinge: "Hinge at the hips with a flat back, the pad following the hips back.",
  knees: "Keep a soft bend in the knees at the bottom and nearly straighten them at the top.",
  lockout: "Squeeze the glutes at the top without hyperextending.",
  pad: "The pelvis pad stays across the front of the hips.",
  lower: "Lower the hips back under control.",
};

const still = standingHipThrustMachine();
const SINK = 0.008;
/** The top of the thigh just below the hip crease, where the pad lies across it in the hinge. */
const creaseThigh = (s: Side): SkinPoint => ({ joint: `hip_${s}`, local: [0, -0.1, 0.112] });
let thrust: (frame: Frame) => number = () => 0;

const ka = new Vector3();
const kb = new Vector3();
/** The knee's bend from straight, in degrees. */
function kneeBend(body: Body, frame: Frame, s: Side) {
  const knee = frame.pos[body.index[`knee_${s}`]];
  ka.subVectors(frame.pos[body.index[`hip_${s}`]], knee);
  kb.subVectors(frame.pos[body.index[`ankle_${s}`]], knee);
  return 180 - deg(ka.angleTo(kb));
}

const up = new Vector3();
/** How far the trunk leans forward of vertical, in degrees. */
const trunkLean = (frame: Frame, thoracic: number) => {
  up.set(0, 1, 0).applyQuaternion(frame.rot[thoracic]);
  return deg(Math.atan2(up.z, up.y));
};

/**
 * Standing hip thrust: the lifter stands facing a roller pad across the front of his hips, carried on arms from low
 * axles in front; he hinges back with the pad following his hips and drives them forward into it to stand tall,
 * hands on the tall grips ahead. The arm's angle is read from the hips every frame. The model has no horns, so the
 * plates are taken to push the hips with their full weight along the pad's arc whatever its angle.
 */
export const spec = composeExercise({
  id: "standing-machine-hip-thrust",
  catalogId: "34a5c6f170d880e582d1f18f581e5054",
  name: "Standing Machine Hip Thrust",
  defaultLoadKg: 60,
  loadUnit: "total",
  machines: (body) => {
    // The front of the pelvis alone moves the pad: following whichever of it and the thighs stands proudest, the pad
    // turns back as the hips open out of the hinge and the thighs drop behind the pelvis.
    thrust = padOnLimb(body, still, "pad", "thrustDeg", "beltFront");
    return standingHipThrustMachine({ drive: (frame) => ({ thrustDeg: thrust(frame) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine! as MachineInstance<StandingHipThrustState>;
    const platform = machine.footplates!.platform.surface;
    const grasps = SIDES.map((s) => machine.grasp(s, `handle_${s}`));
    const pad = livePad(machine, "pad", ctx.live);
    const padPoints = ["beltFront", ...SIDES.map(creaseThigh), "bellyLow"].map((p) => skinPoint(body, p));
    const at = new Vector3();
    const padGoals: Goal[] = [
      // The pad on the front of the pelvis; the belly above it and the tops of the thighs below it press into its foam.
      ...padPoints.map((read, i) =>
        within(
          ({ frame, q }) => {
            const s = pad(frame, q);
            return read(frame, at).sub(new Vector3(...s.origin)).dot(new Vector3(...s.normal));
          },
          i === 0 ? -SINK - 0.004 : i === 3 ? -0.035 : -0.03,
          i === 0 ? 0.004 : 5,
          i === 3 ? 100 : 300,
        ),
      ),
      within(
        ({ frame, q }) => {
          const s = pad(frame, q);
          return anchorPoint(body, frame, "beltFront").sub(new Vector3(...s.origin)).dot(new Vector3(...s.up));
        },
        -0.015,
        0.015,
        200,
      ),
    ];
    const padGap = (frame: Frame) => {
      const s = machine.atFrame(frame, [], []).surfaces!.pad;
      return padPoints[0](frame, at).sub(new Vector3(...s.origin)).dot(new Vector3(...s.normal));
    };
    const heel = (s: Side) => new Vector3(s === "L" ? 0.13 : -0.13, platform.origin[1], -0.07);
    const thoracic = body.index.thoracic;
    const pivot = still.pivots!.lever;
    const checks: FormCheck[] = [
      {
        id: "hinge",
        label: "Hinged with a flat back",
        cue: CUES.hinge,
        evaluate: (c) => {
          const lean = trunkLean(c.frames[c.top], thoracic);
          const lumbar = Math.max(...c.angles.map((a) => deg(a["lumbar.flex"])));
          return { pass: lean >= 45 && lumbar <= 10, measured: `trunk ${lean.toFixed(0)}° forward at the bottom, lumbar flexion up to ${lumbar.toFixed(1)}°` };
        },
      },
      {
        id: "knees",
        label: "Soft knees",
        cue: CUES.knees,
        evaluate: (c) => {
          const low = Math.min(...SIDES.map((s) => deg(c.angles[c.top][`knee_${s}.flex`])));
          const high = Math.max(...SIDES.map((s) => deg(c.angles[c.top][`knee_${s}.flex`])));
          const top = Math.max(...SIDES.map((s) => deg(c.angles[c.bottom][`knee_${s}.flex`])));
          return { pass: low >= 10 && high <= 30 && top <= 10, measured: `knees ${low.toFixed(0)}° at the bottom, ${top.toFixed(0)}° at the top` };
        },
      },
      {
        id: "lockout",
        label: "Full lockout without leaning back",
        cue: CUES.lockout,
        evaluate: (c) => {
          const hip = Math.max(...SIDES.map((s) => deg(c.angles[c.bottom][`hip_${s}.flex`])));
          const lowHip = Math.min(...SIDES.map((s) => deg(c.angles[c.bottom][`hip_${s}.flex`])));
          const lean = trunkLean(c.frames[c.bottom], thoracic);
          return { pass: lowHip >= -5 && hip <= 3 && lean >= -5, measured: `hips ${lowHip.toFixed(0)}..${hip.toFixed(0)}°, trunk ${lean.toFixed(0)}° from vertical` };
        },
      },
      { id: "pad", label: "Pad on the hips", cue: CUES.pad, evaluate: (c) => everyFrame(c, (frame) => Math.abs(padGap(frame)) * 100, 2, " cm between the hips and the pad") },
      checkControlledLowering(CUES.lower, "toEnd"),
    ];
    const contacts: Contact[] = [...SIDES.map((s) => footContact(s)), ...grasps.map((g): Contact => ({ kind: "hold", anchors: [`grip_${g.side}`] }))];
    const required: RequiredContact[] = [
      ...SIDES.flatMap((s) => (["heel", "ballIn", "ballOut"] as const).map((a) => ({ label: `${s === "L" ? "Left" : "Right"} ${a}`, anchor: `${a}_${s}`, part: "standing-hip-thrust.platform" }))),
      { label: "Pad on the hips", anchor: "beltFront", part: "standing-hip-thrust.pad" },
    ];
    const s = POSTURE_HINTS.standing;
    const base = { ...s, "shoulder.elev": 70, "shoulder.plane": 80, "elbow.flex": 30, "forearm.pron": 0, "hip.abd": 3, "neck.flex": 0 };
    return {
      hints: {
        start: { ...base, "root.y": 0.97, "root.z": -0.04, "root.pitch": 52, "hip.flex": 61, "knee.flex": 14, "ankle.dorsi": 6, "elbow.flex": 100 },
        end: { ...base, "root.y": 0.975, "root.z": 0, "root.pitch": 0, "hip.flex": -2, "knee.flex": 5, "ankle.dorsi": 2, "shoulder.elev": 80 },
      },
      goals: [
        ...SIDES.flatMap((sd) => plantFootFlat(body, sd, platform, heel(sd), 0.1, 200)),
        ...padGoals,
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 200 })),
        // Elbows out beside the grips, the upper arms clear of the chest as it rises between them.
        ...SIDES.map((sd) => within(({ frame }) => (sd === "L" ? 1 : -1) * frame.pos[body.index[`elbow_${sd}`]].x, 0.25, 0.4, 100)),
        angleWithin(body, "lumbar.flex", -4, 6, 60),
        // Soft knees all through, straightening with the hips: knees that lock out first push the hips back into the pad.
        ...SIDES.map((sd) => angleWithin(body, `knee_${sd}.flex`, 3, 24, 80)),
        ...SIDES.map((sd) => within(({ frame }) => kneeBend(body, frame, sd) - (7 + 0.15 * trunkLean(frame, thoracic)), -2, 2, 100)),
        angleWithin(body, "thoracic.flex", 0, 5, 80),
        // No overextension past the lockout, which would lift the hips into the pad before they hinge back.
        ...SIDES.map((sd) => angleWithin(body, `hip_${sd}.flex`, -3, 80, 120)),
        angleWithin(body, "neck.flex", -8, 8, 40),
        mirrored(body, 30),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...SIDES.map((sd) => angleWithin(body, `hip_${sd}.flex`, 60, 64, 80)),
          ...SIDES.map((sd) => angleWithin(body, `knee_${sd}.flex`, 12, 18, 60)),
          within(({ frame }) => trunkLean(frame, thoracic), 50, 56, 100),
        ],
        end: [
          ...SIDES.map((sd) => angleWithin(body, `hip_${sd}.flex`, -3, 1, 80)),
          ...SIDES.map((sd) => angleWithin(body, `knee_${sd}.flex`, 3, 8, 60)),
          within(({ frame }) => trunkLean(frame, thoracic), -2, 6, 100),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Drive", "Squeeze", "Hinge", "Stretch"],
      progress: (frame) => thrust(frame),
      ground: "heel_L",
      grasps,
      // A positive turn carries the pad forward, so the weight pushes the hips back along its arc with a negative one.
      loads: [{ anchor: "beltFront", share: 1, grip: "rest", lever: { pivot: pivot.origin, axis: [-pivot.axis[0], -pivot.axis[1], -pivot.axis[2]] } }],
      // The pad drives the hips back and down with the load, which the feet alone could not balance standing tall:
      // the hands pull on the grips, so the whole body is left to the feet and hands together.
      support: { kind: "planted", contacts },
      required,
      checks,
      cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 5 },
    };
  },
});
