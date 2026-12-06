import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, LoadAttachment, WaypointSpec } from "../exercise";
import { carryProp, graspProp, gripCenter, keepGraspSpan, type Grasp } from "../grasp";
import { deg } from "../math";
import { propHandles } from "../machines";
import { machineSpec } from "../machines/core";
import { canonicalProp, plateGlbId, plateRimContacts } from "../machines/existing-equipment-props";
import { clasp } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, within, type Goal } from "../solver";
import { lowest, onFloor, unwound } from "./_g01-lying";

/** The lower curve of the buttocks it sits on, rolled back, and the skin round it that must stay out of the floor. */
const SITTING = ["gluteLow_L", "gluteLow_R"];
const PELVIS_CLEAR = ["seat", "glute_L", "glute_R", "beltBack", "lowBack", "hipOuter_L", "hipOuter_R"];
const FEET = ["heel", "heelBack", "ballIn", "ballOut", "toe", "toeTip"].flatMap((a) => SIDES.map((s) => `${a}_${s}`));

/** How far the trunk, pelvis to the base of the neck, leans back from vertical, in degrees. */
function recline(body: Body, frame: Frame) {
  const pelvis = frame.pos[body.index.pelvis];
  const neck = frame.pos[body.index.neck];
  return deg(Math.atan2(pelvis.z - neck.z, neck.y - pelvis.y));
}

/** Which way the chest faces, in degrees round from straight ahead, positive toward the lifter's left. */
function chestTurn(body: Body, frame: Frame) {
  const fwd = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(fwd.x, fwd.z));
}

/** Which way the pelvis faces, in degrees round from straight ahead, positive toward the lifter's left. */
function pelvisTurn(body: Body, frame: Frame) {
  const fwd = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.atan2(fwd.x, fwd.z));
}

const TWIST_KEYS = ["lumbar.twist", "thoracic.twist"];
const twistOf = (a: Record<string, number>) => deg(a["lumbar.twist"] + a["thoracic.twist"]);

export interface RussianTwistOptions {
  id: string;
  catalogId: string;
  name: string;
  /** A plate of this many kilograms held to the chest by its rim; empty hands clasp in front of the chest. */
  plateKg?: number;
  cues: { feet: string; recline: string; twist: string; legs: string; neck: string; arms: string };
}

export function russianTwist(options: RussianTwistOptions) {
  const { plateKg, cues } = options;
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: plateKg ?? 0,
    loadUnit: "total",
    laterality: "asymmetrical",
    setup(body) {
      const glb = plateKg ? plateGlbId(plateKg) : null;
      const plate = glb ? canonicalProp("plate", glb) : null;
      const rims = glb ? propHandles(glb) : null;
      const grasps: Grasp[] = plate && rims ? [graspProp("L", "plate", rims.rim_L), graspProp("R", "plate", rims.rim_R)] : [];
      const thickness = glb ? (machineSpec(glb).params.thickness as number) : 0;
      const hands = clasp(body, "L", 200);

      const middle: PoseHints = {
        "root.y": 0.11,
        "root.z": 0,
        "root.pitch": plate ? -36 : -42,
        "hip.flex": 86,
        "hip.abd": 2,
        "hip.rot": 0,
        "knee.flex": 92,
        "ankle.dorsi": -20,
        "lumbar.flex": 12,
        "thoracic.flex": 8,
        "neck.flex": 4,
        "shoulder.elev": plate ? 34 : 55,
        "shoulder.plane": plate ? 60 : 65,
        "shoulder.twist": plate ? 40 : 50,
        "elbow.flex": plate ? 112 : 95,
        "forearm.pron": plate ? 0 : 30,
      };
      const turned = (side: Side): PoseHints => ({
        ...middle,
        "thoracic.twist": (side === "L" ? 1 : -1) * (reach - 5),
        "lumbar.twist": side === "L" ? 6 : -6,
      });
      // "How far you can rotate will be influenced by your spinal mobility": holding the plate, 30 to 34°, where the
      // obliques can still hold the plate's pull into the turn on a reclined trunk; further, they fall short.
      const reach = plate ? 30 : 36;
      const turnedTo = (side: Side): Goal[] => [
        within(({ angles }) => (side === "L" ? 1 : -1) * twistOf(angles), reach, reach + 4, 200),
        // The lower spine turns the same way, a little, under the chest's turn.
        within(({ angles }) => (side === "L" ? 1 : -1) * deg(angles["lumbar.twist"]), 2, 7, 150),
      ];
      // Each level of the spine untwisted, not two twisted against each other to the same sum.
      const centred: Goal[] = [within(({ angles }) => twistOf(angles), -2, 2, 200), angleWithin(body, "lumbar.twist", -2, 2, plate ? 150 : 200)];
      const progress = (frame: Frame) => chestTurn(body, frame);
      const part = (hints: PoseHints, goals: Goal[], label: string, ease: WaypointSpec["ease"], hold: number): WaypointSpec => ({
        hints,
        goals,
        duration: plate ? 0.95 : 1.1,
        hold,
        ease,
        progress,
        label,
      });

      // What the hands hold sits at one place in front of the chest and turns with it, so the arms ride with the trunk.
      const inChest = (frame: Frame, point: Vector3) =>
        point.clone().sub(anchorPoint(body, frame, "chest")).applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
      const heldAt = (at: (frame: Frame) => Vector3, up: [number, number], out: [number, number]): Goal[] => [
        within(({ frame }) => inChest(frame, at(frame)).x, -0.02, 0.02, 200),
        within(({ frame }) => inChest(frame, at(frame)).y, up[0], up[1], 200),
        within(({ frame }) => inChest(frame, at(frame)).z, out[0], out[1], 200),
      ];
      const plateCentre = (frame: Frame) =>
        plate && rims
          ? gripCenter(body, frame, "L", grasps[0].grip, rims.rim_L.radius)
              .add(gripCenter(body, frame, "R", grasps[1].grip, rims.rim_R.radius))
              .multiplyScalar(0.5)
          : new Vector3();
      const palmsMid = (frame: Frame) => anchorPoint(body, frame, "palm_L").add(anchorPoint(body, frame, "palm_R")).multiplyScalar(0.5);
      // The plate stands upright in front of the chest, its face to it, close to it and clear of the thighs.
      const plateGoals: Goal[] =
        plate && rims
          ? [
              keepGraspSpan(body, grasps[0], grasps[1], plate, 300),
              within(
                ({ frame }) => {
                  const sum = new Vector3();
                  for (const side of SIDES) sum.add(new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]));
                  return sum.normalize().dot(new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]));
                },
                0.85,
                1,
                200,
              ),
              ...heldAt(plateCentre, [-0.02, 0.04], [0.06 + thickness / 2, 0.1 + thickness / 2]),
              // Its rims to either side, level and square across the chest: held only by its centre and its tilt, it
              // could spin in its own plane until the hands sat one over the other, or turn its edge to the chest.
              ...(() => {
                const rim = (frame: Frame, side: Side) => inChest(frame, gripCenter(body, frame, side, grasps[side === "L" ? 0 : 1].grip, rims[`rim_${side}`].radius));
                return [
                  within(({ frame }) => rim(frame, "L").y - rim(frame, "R").y, -0.015, 0.015, 200),
                  within(({ frame }) => rim(frame, "L").z - rim(frame, "R").z, -0.015, 0.015, 200),
                  within(({ frame }) => rim(frame, "L").x - rim(frame, "R").x, 0.12, 1, 200),
                ];
              })(),
            ]
          : [];
      const armsHeld: Goal[] = [
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 85, plate ? 120 : 105, 60),
          angleWithin(body, `shoulder_${side}.elev`, plate ? 28 : 40, 65, 40),
          angleWithin(body, `clavicle_${side}.prot`, -2, 10, 40),
          angleWithin(body, `clavicle_${side}.elev`, -2, 10, 40),
          angleWithin(body, `wrist_${side}.flex`, -15, plate ? 18 : 15, plate ? 80 : 30),
          angleWithin(body, `wrist_${side}.dev`, -12, 12, 30),
        ]),
        ...(plate ? plateGoals : [...hands.goals, ...heldAt(palmsMid, [-0.04, 0.04], [0.22, 0.3])]),
        // The elbows stay out to the sides, so an arm can't fold across the chest round the line from shoulder to hand.
        // Holding the plate they hang by the ribs, level with the chest's front, the forearms rising to its rim.
        ...SIDES.flatMap((side) => [
          within(({ frame }) => (side === "L" ? 1 : -1) * inChest(frame, frame.pos[body.index[`elbow_${side}`]]).x, 0.18, plate ? 0.33 : 0.34, 150),
          ...(plate ? [within(({ frame }) => inChest(frame, frame.pos[body.index[`elbow_${side}`]]).z, -0.04, 0.08, 150)] : []),
        ]),
      ];

      const checks: FormCheck[] = [
        {
          id: "feet-up",
          label: "Feet just off the floor",
          cue: cues.feet,
          evaluate: ({ frames }) => {
            const heights = frames.map((frame) => lowest(body, frame, FEET) * 100);
            const lo = Math.min(...heights);
            const hi = Math.max(...heights);
            return { pass: lo >= 2 && hi <= 12, measured: `feet ${lo.toFixed(1)} to ${hi.toFixed(1)} cm off the floor` };
          },
        },
        {
          id: "reclined",
          label: "Torso leans back moderately",
          cue: cues.recline,
          evaluate: ({ frames }) => {
            const leans = frames.map((frame) => recline(body, frame));
            const lo = Math.min(...leans);
            const hi = Math.max(...leans);
            return { pass: lo >= 25 && hi <= 55, measured: `torso ${lo.toFixed(0)}° to ${hi.toFixed(0)}° back from vertical` };
          },
        },
        {
          id: "trunk-turns",
          label: "Chest turns to each side through the trunk",
          cue: cues.twist,
          evaluate: ({ angles }) => {
            const twists = angles.map(twistOf);
            const left = Math.max(...twists);
            const right = -Math.min(...twists);
            return { pass: left >= reach - 1 && right >= reach - 1, measured: `spine turns ${left.toFixed(0)}° left and ${right.toFixed(0)}° right` };
          },
        },
        {
          id: "legs-still",
          label: "Legs stay still",
          cue: cues.legs,
          evaluate: ({ frames }) => {
            const xs = frames.map((frame) => frame.pos[body.index.knee_L].x + frame.pos[body.index.knee_R].x);
            const range = ((Math.max(...xs) - Math.min(...xs)) / 2) * 100;
            return { pass: range <= 5, measured: `knees sway ${range.toFixed(1)} cm sideways` };
          },
        },
        {
          id: "neck-neutral",
          label: "Neck near neutral",
          cue: cues.neck,
          evaluate: (context) => everyFrame(context, (_, a) => Math.max(-deg(a["neck.flex"]) - 5, deg(a["neck.flex"]) - 15, 0), 0, "° outside -5° to 15° of neck flexion"),
        },
        {
          id: "arms-ride",
          label: "Arms ride with the chest",
          cue: cues.arms,
          evaluate: ({ angles }) => {
            let worst = 0;
            for (const key of SIDES.flatMap((s) => [`elbow_${s}.flex`, `shoulder_${s}.elev`])) {
              const values = angles.map((a) => deg(a[key]));
              worst = Math.max(worst, Math.max(...values) - Math.min(...values));
            }
            return { pass: worst <= 10, measured: `elbows and shoulders move up to ${worst.toFixed(0)}°` };
          },
        },
      ];

      const loads: LoadAttachment[] = plate ? [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }] : [];
      return {
        hints: { start: middle, end: turned("L") },
        // Key 1 is the peak, turned to the left. The chest sweeps through the middle without stopping: "Strive to
        // rotate fluidly from one side to the other rather than pausing once you have returned to the center position."
        waypoints: [
          part(middle, centred, "Back from the right", "in", 0),
          part(turned("L"), turnedTo("L"), "Turn left", "out", 0.1),
          part(middle, centred, "Back from the left", "in", 0),
          part(turned("R"), turnedTo("R"), "Turn right", "out", 0.1),
        ],
        loopMode: "cycle",
        goals: [
          ...unwound(body),
          ...SITTING.map((anchor) => onFloor(body, anchor, 200, 0.006)),
          ...PELVIS_CLEAR.map((anchor) => keepAbove(body, anchor, -0.004, 80)),
          ...FEET.map((anchor) => keepAbove(body, anchor, 0.03, 80)),
          within(({ frame }) => lowest(body, frame, FEET), 0.03, 0.09, 100),
          // Holding the plate, the trunk leans back less: further back, its twist under the plate outgrows the obliques.
          plate ? within(({ frame }) => recline(body, frame), 28, 36, 80) : within(({ frame }) => recline(body, frame), 32, 50, 40),
          within(({ frame }) => frame.pos[body.index.ankle_L].distanceTo(frame.pos[body.index.ankle_R]), 0.09, 0.14, 200),
          within(({ frame }) => frame.pos[body.index.hip_L].y - frame.pos[body.index.hip_R].y, -0.004, 0.004, 200),
          // The pelvis faces straight ahead and the legs hold their place while the chest turns above them.
          within(({ frame }) => pelvisTurn(body, frame), -3, 3, 200),
          ...SIDES.flatMap((side) => {
            const sign = side === "L" ? 1 : -1;
            return [
              within(({ frame }) => sign * frame.pos[body.index[`knee_${side}`]].x, 0.09, 0.13, 200),
              within(({ frame }) => sign * frame.pos[body.index[`ankle_${side}`]].x, 0.045, 0.07, 200),
              angleWithin(body, `toes_${side}.ext`, 0, 10, 40),
              angleWithin(body, `hip_${side}.flex`, 80, 92, 60),
              angleWithin(body, `knee_${side}.flex`, 85, 100, 60),
              angleWithin(body, `hip_${side}.abd`, -2, 6, 40),
              angleWithin(body, `hip_${side}.rot`, -6, 6, 40),
              angleWithin(body, `ankle_${side}.dorsi`, -24, -17, 60),
              angleWithin(body, `ankle_${side}.inv`, -6, 6, 30),
            ];
          }),
          angleWithin(body, "lumbar.twist", -7, 7, 80),
          angleWithin(body, "thoracic.twist", -33, 33, 60),
          angleWithin(body, "lumbar.flex", 8, 16, 60),
          angleWithin(body, "thoracic.flex", 4, 14, 60),
          angleWithin(body, "neck.flex", 3, 6, 80),
          angleWithin(body, "neck.twist", -4, 4, 30),
          angleWithin(body, "neck.bend", -4, 4, 30),
          angleWithin(body, "lumbar.bend", plate ? -3 : -2, plate ? 3 : 2, plate ? 80 : 150),
          angleWithin(body, "thoracic.bend", plate ? -3 : -2, plate ? 3 : 2, plate ? 80 : 150),
          ...armsHeld,
        ],
        effort: true,
        steady: [
          (frame: Frame) => frame.pos[0].x,
          (frame: Frame) => frame.pos[0].y,
          (frame: Frame) => frame.pos[0].z,
          ...SIDES.flatMap((s) => [(frame: Frame) => frame.pos[body.index[`knee_${s}`]].x, (frame: Frame) => frame.pos[body.index[`ankle_${s}`]].y]),
          ...SITTING.flatMap((a) => [(frame: Frame) => anchorPoint(body, frame, a).x, (frame: Frame) => anchorPoint(body, frame, a).z]),
        ],
        keyGoals: { start: [], end: [] },
        stiffness: { default: 0.3, root: 0.3 },
        progress,
        ground: "gluteLow_L",
        props: plate ? [plate] : [],
        propState: (frame: Frame) => {
          if (!plate) return [];
          // A scattered seed can put both hands at one point, where a two-handed carry has no direction; the plate
          // then hangs off the left hand alone until the solve pulls the hands back onto its rims.
          try {
            return [carryProp(body, frame, plate, grasps)];
          } catch {
            return [carryProp(body, frame, plate, [grasps[0]])];
          }
        },
        ...(plate ? { grasps, contacts: plateRimContacts(plate) } : { grips: { L: "open" as const, R: "fist" as const } }),
        loads,
        support: {
          kind: "planted",
          contacts: SITTING.map((anchor) => ({ kind: "rest" as const, anchors: [anchor] })),
          working: TWIST_KEYS,
          ...(plate ? { bars: [["grip_L", "grip_R"]] as [string, string][] } : { braces: [hands.brace] }),
        },
        required: SITTING.map((anchor) => ({ label: anchor, anchor, surfaceY: 0 })),
        checks,
        cameraHint: { view: "Angle", azimuthDeg: -50, elevationDeg: 15, zoom: 1.15 },
      };
    },
  });
}
