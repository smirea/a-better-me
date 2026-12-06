import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import type { ExerciseSpec, FormCheck } from "../exercise";
import { holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, rad, type Vec3 } from "../math";
import { hornPlates, machineSpec, type LoadedBackExtensionState, type MachineInstance } from "../machines";
import { checkFlatBack, checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, plantFootFlat, within, type Goal } from "../solver";
import { padGap, sideName, type Pad } from "./_g16-ghd";
import { camShare } from "./_g18-leg-lever";
import { faceGap, hingeOffLegs, padFace, pelvisUnder120 } from "./_g16-roman-chair";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

type Machine = (
  options: Partial<LoadedBackExtensionState> & { drive?: (frame: Frame) => Partial<LoadedBackExtensionState> },
) => MachineInstance<LoadedBackExtensionState>;

/** How far the heels sit from the footplate's heel edge, in metres: measured with the hips on the machine's hip point. */
const HEEL_ALONG = 0.03;
/**
 * The thigh pad 1 cm up its rail: its top edge 8 cm under the hip joints, so the tops of the hip bones stand "somewhat
 * above the top of the pad" and the lower belly clears it at the bottom.
 */
const PAD_TRAVEL = 0.01;
const STANCE_X = 0.1;

export const LOADED_CUES = {
  pad: "Adjust the height of the machine’s thigh pad to a level that positions the tops of your hip bones somewhat above the top of the pad when you set up with your feet on the foot plate.",
  feet: "Step onto the foot plate and position your lower calves snugly against the lower leg pads with your heels on the back of the foot plate.",
  grip: "Hinge at your hips to lower your torso until you are low enough to grasp the bar firmly with your elbows straight, palms facing backward, and hands about shoulder-width apart.",
  knees: "Maintain a straight knee position throughout your set, but avoid intentionally locking your knees out by squeezing your quads.",
  top: "At the top, you should essentially be able to draw a straight line from your knees through your hips to your shoulders when viewed from the side, like you could do when standing upright.",
  depth: "Reverse the movement to lower your torso by hinging at your hips through your full range of motion in a controlled manner without rounding your lower back.",
  back: "While keeping your back in a rigid position, lift your torso up through your hips until you can fully squeeze your glutes with your torso aligned with your legs.",
  neck: "Throughout the exercise, keep your neck near a neutral position, like you have when you are normally standing upright and looking straight ahead.",
};

/**
 * A 45° back extension on a lever machine: feet on the plate, calves under the rollers, thighs on the hip pad, and a
 * bar hung on a lever an arm's length under the hip axis, held with straight arms as the torso hinges. The lever and
 * the torso turn about parallel axes with the same radius, so the arms hang plumb through the rep.
 */
export function loadedBackExtension(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  machine: Machine;
  load: "stack" | "plates";
}): ExerciseSpec {
  const still = config.machine({ hipPadTravel: PAD_TRAVEL });
  const pivot = still.pivots!.lever;
  const bindBar = { L: still.handles!.grip_L.pos, R: still.handles!.grip_R.pos };
  const id = still.id;
  const lifted = (body: Body, grasp: Grasp) => {
    const turn = handOnLever(body, grasp, pivot, bindBar[grasp.side]);
    return (frame: Frame) => deg(turn(frame));
  };
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: config.loadUnit,
    machines: (body) => {
      const left = lifted(body, still.grasp("L", "grip_L"));
      const right = lifted(body, still.grasp("R", "grip_R"));
      return config.machine({ hipPadTravel: PAD_TRAVEL, drive: (frame) => ({ liftDeg: (left(frame) + right(frame)) / 2 }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<LoadedBackExtensionState>;
      const feet = machine.surfaces!.feet;
      // The bar turns in the hands as the lever swings under arms that stay plumb, so the palms keep no fixed roll on it.
      const grasps = SIDES.map((side) => ({ ...machine.grasp(side, `grip_${side}`), orient: false }));
      const lift = lifted(body, grasps[0]);
      const plates = config.load === "plates" ? hornPlates(machine, config.defaultLoadKg) : null;
      const points = machineSpec(id).anchors.points ?? {};
      const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);
      const stackShare =
        config.load === "stack" ? camShare((s: Partial<LoadedBackExtensionState>) => config.machine(s), "liftDeg", 0, 1, pivot, bindBar.L, 2) : 0;
      const face = padFace(still, "hip_pad_L", `${id}.hip_pad`);
      const padTop = face.origin.clone().addScaledVector(face.up, face.half);
      const rollerPart = still.equipment.find((p) => p.id === `${id}.ankle_roller`)!;
      const roller: Pad = { center: new Vector3(...(rollerPart.pos as Vec3)), radius: rollerPart.size[0] };
      const plateOrigin = new Vector3(...feet.origin);
      const plateNormal = new Vector3(...feet.normal);
      const shouldersBelowHips = (frame: Frame) => {
        const i = body.index;
        return (frame.pos[i.hip_L].y + frame.pos[i.hip_R].y - frame.pos[i.shoulder_L].y - frame.pos[i.shoulder_R].y) / 2;
      };
      const checks: FormCheck[] = [
        {
          id: "pad-below-hips",
          label: "Hip bones above the pad's top, the hips free",
          cue: LOADED_CUES.pad,
          evaluate: (context) => {
            const above = anchorPoint(body, context.frames[context.bottom], "iliac_L").sub(padTop).dot(face.up) * 100;
            const sunk = everyFrame(context, (frame) => -faceGap(body, frame, "pelvis", face) * 100, 1, " cm of pelvis into the pad");
            return { pass: above >= 2 && above <= 14 && sunk.pass, measured: `hip bones ${above.toFixed(0)} cm above the pad's top; ${sunk.measured}` };
          },
        },
        {
          id: "arms-straight",
          label: "Elbows straight on the bar",
          cue: LOADED_CUES.grip,
          evaluate: (context) => everyFrame(context, (_f, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 10, "° of elbow bend"),
        },
        {
          id: "knees-straight",
          label: "Knees straight",
          cue: LOADED_CUES.knees,
          evaluate: (context) => everyFrame(context, (_f, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 10, "° of knee bend"),
        },
        {
          id: "aligned-at-top",
          label: "Torso in line with the legs at the top",
          cue: LOADED_CUES.top,
          evaluate: ({ frames, bottom }) => {
            const off = hingeOffLegs(body, frames[bottom]);
            return { pass: Math.abs(off) <= 8, measured: `torso ${off.toFixed(0)}° off the line of the legs at the top` };
          },
        },
        {
          id: "full-hinge",
          label: "Hinges through the hips' range",
          cue: LOADED_CUES.depth,
          evaluate: ({ frames, angles, top }) => {
            const hip = Math.min(deg(angles[top]["hip_L.flex"]), deg(angles[top]["hip_R.flex"]));
            const below = shouldersBelowHips(frames[top]) * 100;
            return { pass: hip >= 70 && hip <= 95 && below > 0, measured: `hips flexed ${hip.toFixed(0)}°, shoulders ${below.toFixed(0)} cm below the hips at the bottom` };
          },
        },
        {
          id: "feet-on-plate",
          label: "Soles on the footplate",
          cue: LOADED_CUES.feet,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => Math.max(...SIDES.flatMap((s) => ["heel", "ballIn", "ballOut"].map((q) => Math.abs(anchorPoint(body, frame, `${q}_${s}`).sub(plateOrigin).dot(plateNormal))))) * 100,
              2,
              " cm off the plate",
            ),
        },
        checkFlatBack(LOADED_CUES.back, 8),
        checkNeutralNeck(LOADED_CUES.neck, 12),
        checkControlledLowering(LOADED_CUES.depth, "toEnd"),
      ];
      const hip = padTop.clone().addScaledVector(face.up, 0.08).addScaledVector(face.normal, 0.11);
      const prone = {
        "root.x": 0,
        "root.y": hip.y,
        "root.z": hip.z,
        "hip.abd": 3,
        "knee.flex": 4,
        "ankle.dorsi": 0,
        "lumbar.flex": 0,
        "thoracic.flex": 2,
        "neck.flex": 0,
        "elbow.flex": 3,
        "forearm.pron": 80,
      };
      return {
        hints: {
          start: { ...prone, "root.pitch": 116, "hip.flex": 72, "shoulder.elev": 110, "shoulder.plane": 90 },
          end: { ...prone, "root.pitch": 45, "hip.flex": 0, "shoulder.elev": 40, "shoulder.plane": 90 },
        },
        goals: [
          ...SIDES.flatMap((side): Goal[] => [
            ...plantFootFlat(body, side, feet, pointOnPad(feet, HEEL_ALONG, 0, sideSign(side) * STANCE_X), 0, 150),
            // Touching, sunk up to 2 cm into the padding: pushed clear of it, the legs tipped and the heels lifted.
            within(({ frame }) => padGap(body, frame, `shank_${side}`, roller), -0.015, 0, 150),
            within(({ frame }) => faceGap(body, frame, `thigh_${side}`, face), -0.014, 0.002, 250),
            within(({ frame }) => anchorPoint(body, frame, `thighFrontMid_${side}`).sub(face.origin).dot(face.normal), -0.02, 0.005, 200),
            lockAngle(body, `knee_${side}.flex`, 4, 60),
            angleWithin(body, `hip_${side}.abd`, 2, 8, 40),
            angleWithin(body, `hip_${side}.rot`, -6, 6, 40),
            angleWithin(body, `elbow_${side}.flex`, 2, 6, 60),
            // The shoulder blades stay set as the arms hang: reaching for the bar, they slid 30° round the ribs.
            angleWithin(body, `clavicle_${side}.prot`, -4, 8, 60),
            ({ angles, push }) => push(80 * (angles[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(angles[`shoulder_${side}.elev`]))))),
            // A plain overhand hold: the hand in line with the forearm, as the arms hang plumb.
            lockAngle(body, `wrist_${side}.flex`, 0, 40),
            lockAngle(body, `wrist_${side}.dev`, 0, 40),
          ]),
          mirrored(body, 40),
          pelvisUnder120(body),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "overhand", weight: 250 })),
          lockAngle(body, "lumbar.flex", 0, 80),
          lockAngle(body, "thoracic.flex", 2, 60),
          lockAngle(body, "neck.flex", 0, 30),
        ],
        effort: true,
        keyGoals: {
          // The shoulders well below the hips, short of the hamstrings' end: see `pelvisUnder120` for why no deeper.
          start: SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 71, 75, 200)),
          end: [within(({ frame }) => rad(hingeOffLegs(body, frame)), rad(-3), rad(3), 300)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => rad(lift(frame)),
        ground: "heel_L",
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: grasps.map((g) =>
          config.load === "plates" ? hornLoad(g, 1, pivot, hornAt(g.side), bindBar[g.side], "hang") : leverLoad(g, stackShare, pivot, -1, "hang"),
        ),
        support: {
          kind: "planted",
          passive: ["knee", "ankle"],
          contacts: [
            { kind: "rest", anchors: SIDES.map((s) => `thighFrontMid_${s}`), normal: face.normal.toArray() as Vec3 },
            { kind: "rest", anchors: SIDES.map((s) => `heelBack_${s}`), normal: machine.surfaces!.ankle_roller_L.normal as Vec3 },
            { kind: "rest", anchors: SIDES.flatMap((s) => [`heel_${s}`, `ballIn_${s}`, `ballOut_${s}`]), normal: feet.normal as Vec3 },
          ],
          bars: [["grip_L", "grip_R"]],
        },
        required: [
          ...SIDES.map((side) => ({ label: `${sideName(side)} thigh on the pad`, anchor: `thighFrontMid_${side}`, prop: `${id}.hip_pad` })),
          ...SIDES.map((side) => ({ label: `${sideName(side)} calf under the roller`, anchor: `shinBack_${side}`, part: `${id}.ankle_roller` })),
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn"] as const).map((part) => ({ label: `${sideName(side)} ${part} on the plate`, anchor: `${part}_${side}`, part: `${id}.footplate` })),
          ),
        ],
        checks,
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Lift", "Squeeze", "Lower", "Stretch"],
        cameraHint: { view: "Side", azimuthDeg: -80, elevationDeg: 8 },
      };
    },
  });
}
