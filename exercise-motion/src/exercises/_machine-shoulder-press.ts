import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { ExerciseSpec, FormCheck } from "../exercise";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, rad, type Vec3 } from "../math";
import { hornPlates, machineSpec, type LeverPressState, type MachineInstance } from "../machines";
import { checkFeetPlanted, checkFlatBack, checkJointWithinAt, checkNeutralNeck, plantBothFeet, restBackOnPad, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

type Press = (options: Partial<LeverPressState> & { drive?: (frame: Frame) => Partial<LeverPressState> }) => MachineInstance<LeverPressState>;

/** How far a hand's handle sits above (+) the shoulder joint, in metres. */
function handleOverShoulder(body: Body, frame: Frame, grasp: Grasp) {
  return gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius).y - frame.pos[body.index[`shoulder_${grasp.side}`]].y;
}

/** How far in front (+) of the handle the elbow sits, seen from the side, in metres. */
function elbowAhead(body: Body, frame: Frame, grasp: Grasp) {
  return frame.pos[body.index[`elbow_${grasp.side}`]].z - gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius).z;
}

/** How far outside (+) the hand the elbow sits, seen from the front, in metres. */
function elbowOutside(body: Body, frame: Frame, grasp: Grasp) {
  const s = grasp.side === "L" ? 1 : -1;
  return s * (frame.pos[body.index[`elbow_${grasp.side}`]].x - gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius).x);
}

/**
 * A seated shoulder press on a lever machine whose arms turn about axles behind the head: the pin-loaded one with
 * neutral grips and the plate-loaded one with overhand grips share everything but the machine, the grip and how the
 * catalog words where the handles sit.
 */
export function seatedLeverShoulderPress(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  machine: Press;
  /** What loads the arms: a pin-loaded stack's share of the logged weight on each handle, or plates on each arm's horn. */
  load: { stackShare: number } | { plates: true };
  style: "neutral" | "overhand";
  seatOffset: number;
  /** Where the handles sit against the shoulders at the bottom, in metres above them, and the cue that says so. */
  handleHeight: { lo: number; hi: number; cue: string };
  pressCue: string;
}): ExerciseSpec {
  const still = config.machine({ seatOffset: config.seatOffset });
  const pivots: Record<Side, ReturnType<typeof pivotOf>> = { L: pivotOf("L"), R: pivotOf("R") };
  function pivotOf(side: Side) {
    return still.pivots![`arm_${side}`];
  }
  const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
  // The arms lift the handles by turning negatively about +X, so a pressed handle reads a negative turn.
  const press = (body: Body, grasp: Grasp) => {
    const turn = handOnLever(body, grasp, pivots[grasp.side], bindHandles[grasp.side]);
    return (frame: Frame) => -deg(turn(frame));
  };
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: "total",
    machines: (body) => {
      const left = press(body, still.grasp("L", "handle_L"));
      const right = press(body, still.grasp("R", "handle_R"));
      return config.machine({ seatOffset: config.seatOffset, drive: (frame) => ({ pressDegL: left(frame), pressDegR: right(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const id = machine.id;
      const seat = machine.surfaces!.seat;
      const back = machine.surfaces!.back;
      const backOrigin = new Vector3(...back.origin);
      const backNormal = new Vector3(...back.normal);
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const pressed = press(body, grasps[0]);
      const plates = "plates" in config.load ? hornPlates(machine as MachineInstance<LeverPressState>, config.defaultLoadKg / 2) : null;
      const points = machineSpec(id).anchors.points ?? {};
      const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);
      const offPad = (frame: Frame, anchor: string) => anchorPoint(body, frame, anchor).sub(backOrigin).dot(backNormal);
      const checks: FormCheck[] = [
        {
          id: "handle-height",
          label: "Handles start at the shoulders",
          cue: config.handleHeight.cue,
          evaluate: ({ frames, top }) => {
            const over = Math.min(...grasps.map((g) => handleOverShoulder(body, frames[top], g))) * 100;
            return {
              pass: over >= config.handleHeight.lo * 100 && over <= config.handleHeight.hi * 100,
              measured: `handles ${over.toFixed(1)} cm above the shoulders at the bottom`,
            };
          },
        },
        {
          id: "elbows-under",
          label: "Elbows stay under the handles",
          cue: "Continue keeping your elbows stacked underneath the handles, resulting in your forearms remaining in a vertical position when viewed from the side.",
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.max(...grasps.map((g) => Math.abs(elbowAhead(body, frame, g)))) * 100, 7, " cm between elbow and handle, seen from the side"),
        },
        ...SIDES.map((side) =>
          checkJointWithinAt(`lockout-${side}`, `${side === "L" ? "Left" : "Right"} elbow straightens`, config.pressCue, `elbow_${side}.flex`, "peak", 0, 12),
        ),
        {
          id: "back-on-pad",
          label: "Back and hips stay on the backrest",
          cue: "Throughout your set, continue keeping your back snuggly against the backrest and your feet planted on the ground.",
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.max(offPad(frame, "upperBack"), offPad(frame, "sacrum")) * 100, 1.5, " cm off the backrest"),
        },
        {
          id: "wrists-straight",
          label: "Wrists mostly straight",
          cue: "Hold the handles on top of the bases of your palms (AKA heels of your hands) with mostly straight wrists that allow for a comfortable and stable grip that you will maintain throughout your set.",
          evaluate: (context) =>
            everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`wrist_${s}.flex`])))), 25, "° of wrist bend"),
        },
        checkFeetPlanted("Your feet should be flat on the ground."),
        checkFlatBack("Rather than excessively arching your lower back, maintain the natural curvature of your lower back like when you are normally standing upright."),
        checkNeutralNeck(
          "You can optionally rest your head against the backrest if it is tall enough, or you can simply keep your neck near a neutral position, like when you are normally looking straight ahead.",
        ),
      ];
      const sitting = {
        "root.y": seat.origin[1] + 0.085,
        "root.z": back.origin[2] + 0.12,
        "root.pitch": -8,
        "hip.flex": 82,
        "hip.abd": 10,
        "knee.flex": 82,
        "clavicle.prot": -6,
        "forearm.pron": config.style === "neutral" ? 0 : 75,
      };
      return {
        hints: {
          start: { ...sitting, "shoulder.elev": 60, "shoulder.plane": 40, "shoulder.twist": -30, "elbow.flex": 110 },
          end: { ...sitting, "clavicle.elev": 18, "shoulder.elev": 160, "shoulder.plane": 50, "shoulder.twist": -10, "elbow.flex": 6 },
        },
        goals: [
          ...plantBothFeet(body, 0.17, seat.origin[2] + 0.33, 0.12, 0, 80),
          ...sitOnSeat(body, seat.origin[1], back.origin[2] + 0.09, 0.008, 300),
          // The pad is tall enough to rest the head on, which the catalog allows.
          ...restBackOnPad(body, back, { sacrumAlong: null, weight: 200 }),
          // Overhead with the palms in and the fingers up, the thumbs point back at the face: a neutral grip is held
          // along its handle either way rather than thumb-forward.
          ...grasps.flatMap((g) =>
            holdGrasp(body, g, ctx.live, { style: config.style === "overhand" ? "overhand" : undefined, weight: 250, align: 16 }),
          ),
          mirrored(body, 40),
          ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -22, 22, 30)),
          ...grasps.map((g) => within(({ frame }) => elbowAhead(body, frame, g), -0.05, 0.05, 200)),
          // Elbows drive up in front of the body, not flared out past the hands. Palms in, a hand straight on its wrist
          // sits a little inside the elbow.
          ...grasps.map((g) => within(({ frame }) => elbowOutside(body, frame, g), -0.04, config.style === "neutral" ? 0.1 : 0.06, 200)),
          // Scapulohumeral rhythm: the shoulder blades rotate up and the collarbones rise as the arms go overhead.
          ({ angles: a, push }) => {
            for (const side of SIDES) push(36 * (a[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(a[`shoulder_${side}.elev`])))));
          },
          lockAngle(body, "lumbar.flex", -4, 20),
          lockAngle(body, "thoracic.flex", -4, 20),
          lockAngle(body, "neck.flex", 0, 6),
        ],
        effort: true,
        steady: [(frame) => anchorPoint(body, frame, "pelvisBottom").z, (frame) => anchorPoint(body, frame, "upperBack").y],
        keyGoals: {
          // The bottom is where the arms come to rest on their stops.
          start: [({ frame, push }) => push((200 * (pressed(frame) - 1)) / 57.3)],
          end: SIDES.map((s) => lockAngle(body, `elbow_${s}.flex`, 4, 40)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => pressed(frame) / 57.3,
        ground: "pelvisBottom",
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        // Each arm of a plate-loaded press carries half the plates on its own horn.
        loads: grasps.map((g) =>
          "plates" in config.load
            ? hornLoad(g, 0.5, pivots[g.side], hornAt(g.side), bindHandles[g.side], "press")
            : leverLoad(g, config.load.stackShare, pivots[g.side], 1, "press"),
        ),
        support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: back.normal }] },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: `${id}.seat_pad` },
          { label: "Backrest", anchor: "upperBack", part: `${id}.back_pad` },
          { label: "Hips on the backrest", anchor: "sacrum", part: `${id}.back_pad` },
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
          ),
        ],
        checks: [
          ...checks,
          checkControlledLowering("Reverse the movement by lowering the handles in a controlled manner toward the starting position.", "toEnd"),
        ],
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Press", "Lockout", "Lower", "Bottom"],
        cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 10 },
      };
    },
  });
}
