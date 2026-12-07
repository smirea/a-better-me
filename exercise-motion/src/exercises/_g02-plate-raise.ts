import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, gripCenter, keepGraspSpan, type Grasp } from "../grasp";
import { deg } from "../math";
import { propHandles } from "../machines";
import { machineSpec } from "../machines/core";
import { canonicalProp, plateGlbId, plateRimContacts } from "../machines/existing-equipment-props";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, balance, lockAngle, mirrored, within, type Goal } from "../solver";
import { bothWithin, solesOnFloor, torsoLean } from "./_dumbbells";
import { pinchedPlates } from "./_g02-plate-sides";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Standing plate raises (g02 dossier, "Standing plate raises"): one plate held by its rim at 3 and 9 o'clock in
 * front of the thighs, raised on straight arms to level (front raise) or on up overhead (overhead raise), the legs
 * and trunk still. The plate held out in front shifts the body's balance forward, so the lifter is held with the
 * combined centre of mass over the middle of the feet.
 */

const STANCE_X = 0.12;
const HEEL_Z = -0.04;
/** The middle of the feet, fore and aft: where the lifter keeps the combined centre of mass. */
const MID_FOOT_Z = HEEL_Z + 0.1;

/** How far the arm, shoulder to wrist, is raised from hanging, in degrees: 90 is level, 180 straight up. */
export function armRaised(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  const ahead = wrist.z - shoulder.z;
  return deg(Math.atan2(Math.hypot(wrist.x - shoulder.x, ahead), shoulder.y - wrist.y));
}

/** How far forward of hanging the arm points, seen from the side, in degrees. */
function armForward(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(wrist.z - shoulder.z, shoulder.y - wrist.y));
}

/**
 * How upright the thumbs point together, 1 straight up. `carryProp` takes the plate's roll from the thumbs when the
 * palms face each other; left free, they swung forward partway up and laid the plate flat.
 */
function thumbsUp(body: Body, frame: Frame): number {
  const sum = new Vector3();
  for (const side of SIDES) sum.add(new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]));
  return sum.normalize().y;
}

export interface PlateRaiseOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  /** Raise to level in front (front raise) or on up overhead (overhead raise). */
  top: "front" | "overhead";
  catalogCues: { start: string; raise: string; elbows: string; lower: string; still: string };
}

export function plateRaise(o: PlateRaiseOptions) {
  const glb = plateGlbId(o.kg);
  const plate = canonicalProp("plate", glb);
  const rims = propHandles(glb);
  const grasps: Grasp[] = [graspProp("L", "plate", rims.rim_L), graspProp("R", "plate", rims.rim_R)];
  const thickness = machineSpec(glb).params.thickness as number;
  const overhead = o.top === "overhead";

  /** How far the plate's back face stands in front of the thighs, in metres: it hangs between the hands. */
  const plateOffThighs = (body: Body, frame: Frame) => {
    const centre = gripCenter(body, frame, "L", grasps[0].grip, rims.rim_L.radius)
      .add(gripCenter(body, frame, "R", grasps[1].grip, rims.rim_R.radius))
      .multiplyScalar(0.5);
    const thighs = Math.max(...SIDES.map((side) => anchorPoint(body, frame, `thighFront_${side}`).z));
    return centre.z - thickness / 2 - thighs;
  };

  const checks: FormCheck[] = [
    {
      id: "straight-elbows",
      label: "Elbows stay straight",
      cue: o.catalogCues.elbows,
      evaluate: (context) => everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => deg(a[`elbow_${side}.flex`]))), 10, "° of elbow bend"),
    },
    overhead
      ? {
          id: "arms-overhead",
          label: "Arms reach close to vertical",
          cue: "People can typically lift their arms up until they are close to being fully vertical, but your specific end range will be influenced by your individual shoulder mobility.",
          evaluate: ({ body, frames, bottom }) => {
            const raised = Math.min(...SIDES.map((side) => armRaised(body, frames[bottom], side)));
            return { pass: raised >= 160, measured: `arms ${raised.toFixed(0)}° from hanging at the top` };
          },
        }
      : {
          id: "arms-level",
          label: "Arms reach level",
          cue: o.catalogCues.raise,
          evaluate: ({ body, frames, bottom }) => {
            const raised = SIDES.map((side) => armRaised(body, frames[bottom], side));
            const off = Math.max(...raised.map((r) => Math.abs(90 - r)));
            return { pass: off <= 8, measured: `arms ${raised.map((r) => r.toFixed(0)).join("° and ")}° from hanging at the top` };
          },
        },
    {
      id: "in-front-of-legs",
      label: "Starts in front of the legs",
      cue: o.catalogCues.start,
      evaluate: ({ body, frames, top }) => {
        const raised = Math.max(...SIDES.map((side) => armRaised(body, frames[top], side)));
        const off = plateOffThighs(body, frames[top]);
        return { pass: raised <= 30 && off <= 0.1, measured: `arms ${raised.toFixed(0)}° from hanging, plate ${(off * 100).toFixed(1)} cm off the thighs at the start` };
      },
    },
    {
      id: "upright",
      label: "Stands upright",
      cue: o.catalogCues.start,
      evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 6, "° of torso lean"),
    },
    {
      id: "torso-still",
      label: "Torso stays still",
      cue: o.catalogCues.still,
      evaluate: (context) => {
        const leans = context.frames.map((frame) => torsoLean(context.body, frame));
        const range = Math.max(...leans) - Math.min(...leans);
        return { pass: range <= 3, measured: `torso lean moves ${range.toFixed(1)}° over the rep` };
      },
    },
    {
      id: "legs-still",
      label: "Legs stay still",
      cue: o.catalogCues.still,
      evaluate: (context) => {
        const start = context.angles[context.top];
        return everyFrame(
          context,
          (_frame, a) => Math.max(...SIDES.flatMap((side) => [`knee_${side}.flex`, `hip_${side}.flex`].map((key) => Math.abs(deg(a[key] - start[key]))))),
          3,
          "° of knee or hip movement",
        );
      },
    },
  ];
  if (overhead)
    checks.push({
      id: "no-arch",
      label: "Lower back near neutral",
      cue: "Rather than excessively arching your lower back and leaning backward, keep your lower back near a neutral position, like when you are normally standing upright.",
      evaluate: (context) => everyFrame(context, (_frame, a) => -deg(a["lumbar.flex"]), 5, "° of lumbar extension"),
    });

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    setup(body) {
      const hang: PoseHints = {
        ...POSTURE_HINTS.standing,
        "hip.flex": 0,
        "hip.abd": 3,
        "knee.flex": 3,
        "clavicle.elev": 0,
        "clavicle.prot": 0,
        "shoulder.elev": 22,
        "shoulder.plane": 80,
        "shoulder.twist": 10,
        "elbow.flex": 4,
        "forearm.pron": 0,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
      };
      const raised: PoseHints = overhead
        ? { ...hang, "shoulder.elev": 168, "shoulder.plane": 85, "clavicle.elev": 12 }
        : { ...hang, "shoulder.elev": 90, "shoulder.plane": 82, "clavicle.elev": 4 };
      const grips = SIDES.map((side) => ({ anchor: `grip_${side}`, kg: o.kg / 2 }));
      const goals: Goal[] = [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.12, 0, 140),
        mirrored(body, 300),
        keepGraspSpan(body, grasps[0], grasps[1], plate, 300),
        within(({ frame }) => plateOffThighs(body, frame), 0.01, 2, 300),
        // A light pull only: the plate out front shifts the centre of mass 5-7 cm, which the feet hold without the
        // pelvis moving back to follow it.
        balance(body, grips, MID_FOOT_Z, 15),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 3, 7, 150),
          angleWithin(body, `knee_${side}.flex`, 2.5, 4.5, 100),
          angleWithin(body, `hip_${side}.flex`, -1, 1.5, 100),
          angleWithin(body, `ankle_${side}.inv`, -2, 2, 40),
          angleWithin(body, `forearm_${side}.pron`, -20, 20, 30),
          angleWithin(body, `wrist_${side}.flex`, -10, 10, 60),
          angleWithin(body, `wrist_${side}.dev`, -10, 10, 60),
          overhead ? angleWithin(body, `clavicle_${side}.prot`, -2, 4, 100) : angleWithin(body, `clavicle_${side}.prot`, -3, 3, 100),
          angleWithin(body, `shoulder_${side}.twist`, 4, 16, 40),
          // "Allow your shoulder blades to move naturally": track scapulohumeral rhythm overhead so they never dip mid-lift.
          overhead
            ? within(({ frame, q }) => deg(q[body.joints[body.index[`clavicle_${side}`]].dofStart + 1]) - 0.55 * clavicleRhythm(armRaised(body, frame, side)), -3, 3, 100)
            : angleWithin(body, `clavicle_${side}.elev`, -3, 6, 60),
        ]),
        within(({ frame }) => torsoLean(body, frame), -3, 3, 80),
        lockAngle(body, "lumbar.flex", 0, 40),
        lockAngle(body, "thoracic.flex", 0, 40),
        lockAngle(body, "neck.flex", 0, overhead ? 40 : 10),
        ...["lumbar", "thoracic", "neck"].flatMap((j) => [angleWithin(body, `${j}.bend`, -2, 2, 40), angleWithin(body, `${j}.twist`, -2, 2, 40)]),
      ];
      if (!overhead) goals.push(within(({ frame }) => thumbsUp(body, frame), 0.8, 1, 200));
      return {
        hints: { start: hang, end: raised },
        goals,
        effort: true,
        steady: [
          (frame) => torsoLean(body, frame) / 57,
          (frame) => frame.pos[0].z,
          (frame) => frame.pos[0].y,
          (frame) => frame.pos[body.index.neck].z,
          (frame) => frame.pos[body.index.knee_L].z,
        ],
        keyGoals: {
          // "directly in front of your legs": close in front of the thighs, plate upright so its disc doesn't tip into them.
          start: [
            bothWithin((frame, side) => armForward(body, frame, side), 20, 28, 30),
            within(({ frame }) => plateOffThighs(body, frame), 0.055, 0.088, 300),
            ...(overhead ? [within(({ frame }) => thumbsUp(body, frame), 0.82, 1, 200)] : []),
          ],
          end: [overhead ? bothWithin((frame, side) => armRaised(body, frame, side), 163, 172, 3) : bothWithin((frame, side) => armRaised(body, frame, side), 84, 94, 3)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[body.index.wrist_L].y,
        ground: "heel_L",
        props: [plate],
        propState: (frame) => [carryProp(body, frame, plate, grasps)],
        grasps,
        contacts: plateRimContacts(plate),
        loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
        support: { kind: "standing", bars: [["grip_L", "grip_R"]] },
        tempo: overhead ? { lower: 2.0, bottom: 0.4, raise: 2.2, top: 0.3 } : hypertrophyTempo("toEnd"),
        phaseLabels: ["Raise", "Top", "Lower", "Bottom"],
        required: solesOnFloor(),
        checks: [...checks, checkControlledLowering(o.catalogCues.lower, "toEnd")],
        cameraHint: { view: "Angle", azimuthDeg: -50, elevationDeg: 10 },
      };
    },
  });
}

/** How far the palm faces forward, 1 straight ahead: the palm's normal in the world. */
function palmForward(body: Body, frame: Frame, side: Side): number {
  return new Vector3(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).z;
}

/** How far the palm faces down, 1 straight down. */
function palmDown(body: Body, frame: Frame, side: Side): number {
  return -new Vector3(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).y;
}

/** How far forward of the body's side plane the arm points, in degrees: 0 straight out to the side. */
function armPlane(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(wrist.z - shoulder.z, sideSign(side) * (wrist.x - shoulder.x)));
}

const LU = {
  elbows: "Throughout the exercise, keep your legs straight and torso upright as you avoid bending your elbows any further than the slight bend you exhibited in the starting position.",
  angel: "You should resemble making a snow angel with your arms as they move outward rather than forward.",
  overhead: "If you have the mobility to do so comfortably, you can finish the lifting phase once your arms are fully overhead with your biceps by your ears.",
  palms: "As your arms approach being parallel to the ground, angle your palms forward and continue sweeping your arms up overhead through the full range of motion your shoulder mobility comfortably permits.",
};

/**
 * The Lu raise: a light plate in each hand, swept out to the sides like a snow angel to level with the palms down,
 * then turned palms forward on up overhead, and back the same way. The canonical plates have no grip holes, so each
 * hand pinches its plate's rim, the plate hanging from it, as "your thumbs and index fingers ... flat against the
 * outer sides of the plates" would hold it.
 */
export function plateLuRaise(o: { id: string; catalogId: string; name: string; kg: number }) {
  const hands = SIDES.map((side) => pinchedPlates(side, { kg: o.kg, count: 1 }));
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "perSide",
    setup(body) {
      const base: PoseHints = {
        ...POSTURE_HINTS.standing,
        "hip.flex": 0,
        "hip.abd": 3,
        "knee.flex": 3,
        "clavicle.prot": 0,
        "elbow.flex": 15,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
      };
      const bottom: PoseHints = { ...base, "clavicle.elev": 0, "shoulder.elev": 14, "shoulder.plane": 30, "shoulder.twist": 0, "forearm.pron": 0 };
      const level: PoseHints = { ...base, "clavicle.elev": 4, "shoulder.elev": 90, "shoulder.plane": 10, "shoulder.twist": 0, "forearm.pron": 0 };
      const rising: PoseHints = { ...base, "clavicle.elev": 9, "shoulder.elev": 130, "shoulder.plane": 15, "shoulder.twist": -40, "forearm.pron": 0 };
      const top: PoseHints = { ...base, "clavicle.elev": 14, "shoulder.elev": 168, "shoulder.plane": 20, "shoulder.twist": -70, "forearm.pron": 0 };
      const elbows = SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 12, 17, 80));
      const twist = (lo: number, hi: number) => SIDES.map((side) => angleWithin(body, `shoulder_${side}.twist`, lo, hi, 40));
      // Near vertical, shoulder plane and twist turn the arm about nearly the same axis; holding the plane keeps the
      // solver from trading one for the other between frames.
      const plane = (lo: number, hi: number) => SIDES.map((side) => angleWithin(body, `shoulder_${side}.plane`, lo, hi, 40));
      const clav = (lo: number, hi: number) => SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, lo, hi, 100));
      const palms = (read: (frame: Frame, side: Side) => number, lo: number) => bothWithin(read, lo, 1, 150);
      return {
        hints: { start: bottom, end: top },
        waypoints: [
          {
            hints: bottom,
            goals: [
              bothWithin((frame, side) => armRaised(body, frame, side), 8, 20, 3),
              ...SIDES.map((side, i) => within(({ frame }) => offThighFront(body, frame, side, hands[i].grasp), 0.03, 0.08, 200)),
              ...twist(-15, 15),
              ...plane(20, 40),
              ...clav(-3, 2),
            ],
            along: clav(-3, 6),
            duration: 1.0,
            hold: 0.3,
            label: "Bottom",
          },
          {
            hints: level,
            goals: [bothWithin((frame, side) => armRaised(body, frame, side), 86, 94, 3), bothWithin((frame, side) => armPlane(body, frame, side), 0, 18, 3), palms((frame, side) => palmDown(body, frame, side), 0.85), ...twist(-15, 15), ...plane(0, 20), ...clav(0, 8)],
            along: clav(0, 12),
            duration: 1.0,
            label: "Out to the sides",
          },
          {
            // The palms turn forward on the way up, not all at once at the top.
            hints: rising,
            goals: [bothWithin((frame, side) => armRaised(body, frame, side), 124, 136, 3), ...twist(-50, -30), ...plane(5, 25), ...clav(5, 14)],
            duration: 0.6,
            label: "Turning",
          },
          {
            hints: top,
            goals: [bothWithin((frame, side) => armRaised(body, frame, side), 163, 172, 3), palms((frame, side) => palmForward(body, frame, side), 0.65), ...twist(-80, -60), ...plane(10, 30), ...clav(8, 16)],
            duration: 0.6,
            hold: 0.4,
            label: "Overhead",
          },
        ],
        loopMode: "pingpong",
        goals: [
          ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.12, 0, 140),
          mirrored(body, 300),
          ...elbows,
          ...SIDES.flatMap((side) => [
            angleWithin(body, `knee_${side}.flex`, 2.5, 4.5, 100),
            angleWithin(body, `hip_${side}.flex`, -1, 1.5, 100),
            angleWithin(body, `ankle_${side}.inv`, -2, 2, 40),
            angleWithin(body, `wrist_${side}.flex`, -10, 10, 60),
            angleWithin(body, `wrist_${side}.dev`, -10, 10, 60),
            angleWithin(body, `clavicle_${side}.prot`, -3, 3, 100),
            within(({ frame, q }) => deg(q[body.joints[body.index[`clavicle_${side}`]].dofStart + 1]) - clavicleRhythm(armRaised(body, frame, side)), -25, 8, 80),
            // The palms turn at the shoulder; the forearm stays unturned so the two can't trade between frames.
            angleWithin(body, `forearm_${side}.pron`, -10, 10, 60),
          ]),
          within(({ frame }) => torsoLean(body, frame), -3, 3, 80),
          lockAngle(body, "lumbar.flex", 0, 40),
          lockAngle(body, "thoracic.flex", 0, 40),
          lockAngle(body, "neck.flex", 0, 10),
          ...["lumbar", "thoracic", "neck"].flatMap((j) => [angleWithin(body, `${j}.bend`, -2, 2, 40), angleWithin(body, `${j}.twist`, -2, 2, 40)]),
        ],
        effort: true,
        steady: [(frame) => torsoLean(body, frame) / 57, (frame) => frame.pos[0].z, (frame) => frame.pos[0].y, (frame) => frame.pos[body.index.neck].z],
        keyGoals: { start: [], end: [] },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[body.index.wrist_L].y,
        ground: "heel_L",
        props: hands.flatMap((h) => h.props),
        propState: (frame) => hands.flatMap((h) => h.states(body, frame)),
        grasps: hands.map((h) => h.grasp),
        contacts: Object.assign({}, ...hands.map((h) => h.contacts)),
        loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
        support: { kind: "standing" },
        required: solesOnFloor(),
        checks: [
          {
            id: "elbows-slight",
            label: "Elbows slightly bent, no further",
            cue: LU.elbows,
            evaluate: (context) =>
              everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => Math.max(5 - deg(a[`elbow_${side}.flex`]), deg(a[`elbow_${side}.flex`]) - 25))), 0, "° outside 5-25° of elbow bend"),
          },
          {
            id: "snow-angel",
            label: "Arms sweep out to the sides",
            cue: LU.angel,
            evaluate: (context) =>
              everyFrame(
                context,
                (frame) => Math.max(...SIDES.map((side) => (Math.abs(armRaised(context.body, frame, side) - 90) <= 15 ? armPlane(context.body, frame, side) : 0))),
                25,
                "° forward of the side plane with the arms near level",
              ),
          },
          {
            id: "overhead",
            label: "Arms reach overhead",
            cue: LU.overhead,
            evaluate: ({ body, frames }) => {
              const most = Math.max(...frames.map((frame) => Math.min(...SIDES.map((side) => armRaised(body, frame, side)))));
              return { pass: most >= 160, measured: `arms reach ${most.toFixed(0)}° from hanging` };
            },
          },
          {
            id: "palms-forward",
            label: "Palms forward overhead",
            cue: LU.palms,
            evaluate: ({ body, frames }) => {
              const most = Math.max(...frames.map((frame) => Math.min(...SIDES.map((side) => palmForward(body, frame, side)))));
              return { pass: most >= 0.6, measured: `palms face ${most.toFixed(2)} forward at their most (1 is straight ahead)` };
            },
          },
          {
            id: "upright",
            label: "Stands upright and still",
            cue: LU.elbows,
            evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 5, "° of torso lean"),
          },
        ],
        cameraHint: { view: "Front", azimuthDeg: 25, elevationDeg: 8 },
      };
    },
  });
}

/** How far the hand's grip sits in front of the thigh's front, in metres. */
function offThighFront(body: Body, frame: Frame, side: Side, grasp: Grasp): number {
  return gripCenter(body, frame, side, grasp.grip, grasp.handle.radius).z - anchorPoint(body, frame, `thighFront_${side}`).z;
}
