import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, Tempo } from "../exercise";
import { deg, rad } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { armHold, ghdStation, mirroredLegs, padGap, thighsOnPad, type ArmHold } from "./_g16-ghd";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** Where the carriage puts the hip joints just off the pad's far edge with the knees slightly bent. */
const TRAVEL = 0.02;

const up = new Vector3();
/** How far the thorax lies back past horizontal, in degrees, for a lifter facing the feet `toward` along Z: 0 is level, −90 upright. */
export function thoraxBelowLevel(body: Body, frame: Frame, toward: number) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.y, -toward * up.z));
}
const shouldersPastHips = (body: Body, frame: Frame, toward: number) => {
  const i = body.index;
  return (toward * (frame.pos[i.shoulder_L].z + frame.pos[i.shoulder_R].z - frame.pos[i.hip_L].z - frame.pos[i.hip_R].z)) / 2;
};

type Station = ReturnType<typeof ghdStation>;

/** Seated just off the far edge of the pad, the thighs on it and the ankles hooked between the rollers. */
function seatGoals(body: Body, station: Station, feetWeight = 150): Goal[] {
  return [
    ...station.feet(body, feetWeight),
    ...thighsOnPad(body, 200, 0.004, station.pad),
    // The ankles between the rollers: started elsewhere, the shins went over the top roller or under the bottom one.
    ...SIDES.map((side) => within(({ frame }) => frame.pos[body.index[`ankle_${side}`]].y - station.ankle.y, -0.03, 0.03, 200)),
    // Sitting on the pad, not hanging under it: both are touching it.
    within(({ frame }) => frame.pos[body.index.pelvis].y - (station.pad.center.y + station.pad.radius), 0.06, 0.2, 300),
    ...SIDES.flatMap((side) => [angleWithin(body, `hip_${side}.abd`, 3, 9, 40), angleWithin(body, `hip_${side}.rot`, -8, 8, 40)]),
    lockAngle(body, "lumbar.bend", 0, 30),
    lockAngle(body, "thoracic.bend", 0, 30),
  ];
}

function seatCheck(body: Body, station: Station, padEdgeZ: number, cue: string): FormCheck {
  return {
    id: "seat",
    label: "Buttocks just off the pad's edge, thighs on the pad",
    cue,
    evaluate: (context) => {
      const gap = everyFrame(context, (frame) => Math.max(...SIDES.map((s) => padGap(body, frame, `thigh_${s}`, station.pad))) * 100, 1, " cm between thigh and pad");
      const off = station.toward * (padEdgeZ - context.frames[context.top].pos[body.index.pelvis].z) * 100;
      return { pass: gap.pass && off >= -3 && off <= 8, measured: `${gap.measured}; hip joints ${off.toFixed(0)} cm past the pad's edge` };
    },
  };
}

export const SITUP_CUES = {
  seat: "Sit upright with your buttocks just hanging off the front edge of the pad. The appropriate position should allow your thighs to rest comfortably on the pad.",
  feet: "Your feet should be securely anchored so that they will not slide during the exercise. The top rollers should be just above the lowest part of your shins by your ankles, while the bottom rollers should be just under your Achilles tendons.",
  knees: "Select a height that allows you to feel comfortable and secure with slightly bent knees once you are in the starting position.",
  bottom: "Lean your torso back in a controlled manner until your torso is approximately parallel to the ground or slightly beyond this point.",
  arch: "It is often appropriate to finish the lowering phase with your lower back arched to a similar degree as when you are normally standing upright.",
  top: "Reverse the movement by curling your back to lift your torso up until your shoulders are vertically above your hips.",
  curl: "To train your abs dynamically, your back should progressively round rather than remain in a flat position (which could occur if you predominantly lift your torso up through your hip flexor muscles).",
  neck: "Your neck should be near a neutral position, like when you are normally standing upright, looking straight ahead. Keep your neck in this position during the exercise.",
  arms: "Maintain this arm position throughout your set.",
};

export interface GhdSitUpOptions {
  id: string;
  catalogId: string;
  name: string;
  arms: ArmHold;
}

/**
 * The GHD sit-up: seated on the round pad facing the footplate, the shins hooked between the rollers, the trunk leaning
 * back to level and curling up until the shoulders are over the hips.
 */
export function ghdSitUp(o: GhdSitUpOptions) {
  const station = ghdStation(TRAVEL, "up");
  const { toward } = station;
  /** The pad's edge farthest from the feet, which the buttocks hang just off. */
  const padEdgeZ = station.pad.center.z - toward * station.pad.radius;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    machines: station.machine,
    setup(body) {
      const arms = armHold(body, o.arms);
      const curl = (q: Record<string, number>) => deg(q["lumbar.flex"] + q["thoracic.flex"]);
      const checks: FormCheck[] = [
        seatCheck(body, station, padEdgeZ, SITUP_CUES.seat),
        station.checkFeet(SITUP_CUES.feet),
        {
          id: "knees",
          label: "Knees slightly bent",
          cue: SITUP_CUES.knees,
          evaluate: (context) =>
            everyFrame(context, (_f, q) => Math.max(...SIDES.map((s) => Math.max(5 - deg(q[`knee_${s}.flex`]), deg(q[`knee_${s}.flex`]) - 25))), 0, "° outside a slight knee bend"),
        },
        {
          id: "bottom",
          label: "Torso level or a little past at the bottom, back not overarched",
          cue: SITUP_CUES.bottom,
          evaluate: ({ frames, angles, bottom }) => {
            const below = thoraxBelowLevel(body, frames[bottom], toward);
            const lumbar = deg(angles[bottom]["lumbar.flex"]);
            return { pass: below >= -3 && below <= 15 && lumbar >= -10, measured: `thorax ${below.toFixed(0)}° past level, lumbar ${lumbar.toFixed(0)}° at the bottom` };
          },
        },
        {
          id: "curl",
          label: "The back rounds on the way up",
          cue: SITUP_CUES.curl,
          evaluate: ({ angles, top }) => {
            const rounded = curl(angles[top]);
            return { pass: rounded >= 30, measured: `lumbar and thoracic rounded ${rounded.toFixed(0)}° at the top` };
          },
        },
        {
          id: "top",
          label: "Shoulders over the hips at the top",
          cue: SITUP_CUES.top,
          evaluate: ({ frames, top }) => {
            const past = shouldersPastHips(body, frames[top], toward) * 100;
            return { pass: Math.abs(past) <= 6, measured: `shoulders ${past.toFixed(1)} cm off over the hips at the top` };
          },
        },
        {
          id: "neck",
          label: "Neck near neutral",
          cue: SITUP_CUES.neck,
          evaluate: (context) => everyFrame(context, (_f, q) => Math.abs(deg(q["neck.flex"])), 12, "° of neck bend"),
        },
        arms.held(SITUP_CUES.arms),
        checkControlledLowering(SITUP_CUES.bottom, "toStart"),
      ];
      const sit = {
        "root.y": 1.25,
        "root.z": padEdgeZ - toward * 0.02,
        "root.yaw": 180,
        "hip.abd": 4,
        "knee.flex": 10,
        "ankle.dorsi": 0,
        "neck.flex": 0,
        ...arms.hints,
      };
      return {
        hints: {
          start: { ...sit, "root.pitch": -15, "hip.flex": 70, "lumbar.flex": 25, "thoracic.flex": 22 },
          end: { ...sit, "root.pitch": -95, "hip.flex": -10, "lumbar.flex": -3, "thoracic.flex": 1 },
        },
        goals: [
          ...seatGoals(body, station),
          o.arms === "crossed" ? mirroredLegs(body, 40) : mirrored(body, 40),
          ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 8, 22, 60)),
          angleWithin(body, "neck.flex", -4, 8, 40),
          // The upper back unrounds in step with the lower back: left to its two end windows, it flattened first and
          // rounded again on the way down.
          ({ angles: a, push }) => {
            const share = (24 - deg(a["lumbar.flex"])) / 27;
            push(40 * rad(Math.max(0, Math.abs(deg(a["thoracic.flex"]) - (22 - share * 21)) - 4)));
          },
          ...arms.goals,
        ],
        effort: true,
        keyGoals: {
          start: [
            within(({ frame }) => shouldersPastHips(body, frame, toward), -0.04, 0.04, 300),
            within(({ frame }) => frame.pos[body.index.neck].y - frame.pos[body.index.pelvis].y, 0.3, 1, 300),
            angleWithin(body, "lumbar.flex", 20, 28, 120),
            angleWithin(body, "thoracic.flex", 18, 26, 120),
          ],
          end: [
            within(({ frame }) => rad(thoraxBelowLevel(body, frame, toward)), rad(2), rad(12), 300),
            // Face up: the chest above the back.
            within(({ frame }) => anchorPoint(body, frame, "sternum").y - anchorPoint(body, frame, "upperBack").y, 0.1, 1, 300),
            angleWithin(body, "lumbar.flex", -6, 0, 120),
            angleWithin(body, "thoracic.flex", -2, 4, 120),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => rad(thoraxBelowLevel(body, frame, toward)),
        ground: "heel_L",
        loads: [],
        ...arms.plan,
        support: { kind: "seated", passive: ["knee", "ankle"], contacts: station.contacts, braces: arms.braces },
        required: station.required,
        grips: arms.grips,
        checks,
        tempo: hypertrophyTempo("toStart"),
        phaseLabels: ["Lean back", "Bottom", "Curl up", "Top"],
        cameraHint: { view: "Side", azimuthDeg: 90, elevationDeg: 8 },
      };
    },
  });
}

export const CROSSFIT_CUES = {
  seat: "Horizontally adjust the machine’s footplate to a setting that will allow you to position part of your buttocks just off the front edge of the pad when you set up with your feet on the footplate.",
  feet: "Your feet should be securely anchored so that they will not slide during the exercise. The top rollers should be just above the lowest part of your shins by your ankles, while the bottom rollers should be just under your Achilles tendons (which attach to the top of your heels).",
  lower: "While keeping your knees slightly bent, lean your torso back until you can touch the ground with your fingertips. Mildly tuck your chin toward your chest as you do so.",
  arch: "Most of the motion should come from you leaning back at your hips, but your back will naturally arch as well.",
  top: "Straighten your knees and rapidly reverse the movement by lifting your torso up through your hips until you can touch the top roller with both hands.",
  round: "This will shift you from an arched back position into a flat back position and then a mildly rounded back position at the top while you reach forward.",
  quick: "Aim to be quick but simultaneously controlled.",
};

/**
 * "Quick but simultaneously controlled": back, a touch, up and a tap on the roller in 1.95 s. The dossier's 1.7 s cycle
 * swung the arms overhead 11° in a frame as the trunk passed upright.
 */
const CROSSFIT_TEMPO: Tempo = { lower: 0.95, bottom: 0.1, raise: 0.8, top: 0.1 };

/**
 * The CrossFit-style GHD sit-up: from reaching forward to the top roller with straight knees, an arched lean back
 * about the hips with the arms swept overhead, and a fast sit up through the hip flexors. The floor the catalog's
 * fingertips touch lies out of reach: on this GHD they stop well above it at the arched end range.
 */
export function ghdCrossfitSitUp(o: { id: string; catalogId: string; name: string }) {
  const station = ghdStation(TRAVEL, "up");
  const { toward } = station;
  const padEdgeZ = station.pad.center.z - toward * station.pad.radius;
  const roller = station.machine.equipment.find((p) => p.id === "ghd.ankle_roller_1")!;
  const rollerRadius = roller.size[0];
  /** How far a fingertip is off the top roller's surface, in metres. */
  const offRoller = (body: Body, frame: Frame, side: "L" | "R") => {
    const tip = anchorPoint(body, frame, `fingertips_${side}`);
    return Math.hypot(tip.y - roller.pos[1], tip.z - roller.pos[2]) - rollerRadius;
  };
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    machines: station.machine,
    setup(body) {
      const checks: FormCheck[] = [
        seatCheck(body, station, padEdgeZ, CROSSFIT_CUES.seat),
        station.checkFeet(CROSSFIT_CUES.feet),
        {
          id: "knees",
          label: "Knees straight at the top, slightly bent at the bottom",
          cue: CROSSFIT_CUES.top,
          evaluate: ({ angles, top, bottom }) => {
            const at = (i: number) => Math.max(...SIDES.map((s) => deg(angles[i][`knee_${s}.flex`])));
            const up = at(top);
            const down = at(bottom);
            return { pass: up <= 5 && down >= 10 && down <= 25, measured: `knees ${up.toFixed(0)}° at the top, ${down.toFixed(0)}° at the bottom` };
          },
        },
        {
          id: "bottom",
          label: "Leaned back past level with the back arched",
          cue: CROSSFIT_CUES.arch,
          evaluate: ({ frames, angles, bottom }) => {
            const below = thoraxBelowLevel(body, frames[bottom], toward);
            const lumbar = deg(angles[bottom]["lumbar.flex"]);
            return { pass: below >= 0 && below <= 15 && lumbar >= -25 && lumbar <= -5, measured: `thorax ${below.toFixed(0)}° past level, lumbar ${lumbar.toFixed(0)}° at the bottom` };
          },
        },
        {
          id: "rounded-at-top",
          label: "Back mildly rounded at the top",
          cue: CROSSFIT_CUES.round,
          evaluate: ({ angles, top }) => {
            const rounded = deg(angles[top]["lumbar.flex"] + angles[top]["thoracic.flex"]);
            return { pass: rounded >= 20, measured: `lumbar and thoracic rounded ${rounded.toFixed(0)}° at the top` };
          },
        },
        {
          id: "touch-roller",
          label: "Both hands reach the top roller",
          cue: CROSSFIT_CUES.top,
          evaluate: ({ frames, top }) => {
            const off = Math.max(...SIDES.map((s) => offRoller(body, frames[top], s))) * 100;
            return { pass: off <= 10, measured: `fingertips ${off.toFixed(1)} cm off the top roller at the top` };
          },
        },
        {
          id: "chin",
          label: "Chin mildly tucked",
          cue: CROSSFIT_CUES.lower,
          evaluate: (context) => everyFrame(context, (_f, q) => Math.max(-deg(q["neck.flex"]), deg(q["neck.flex"]) - 25), 0, "° outside a mild chin tuck"),
        },
        {
          id: "quick",
          label: "Quick reps",
          cue: CROSSFIT_CUES.quick,
          evaluate: ({ sequence }) => {
            const seconds = sequence.poses.length / sequence.fps;
            return { pass: seconds <= 2, measured: `a rep takes ${seconds.toFixed(1)} s` };
          },
        },
      ];
      const sit = { "root.y": 1.25, "root.z": padEdgeZ - toward * 0.02, "root.yaw": 180, "hip.abd": 4, "ankle.dorsi": 0, "elbow.flex": 4, "forearm.pron": 0 };
      return {
        hints: {
          start: { ...sit, "root.pitch": 25, "knee.flex": 3, "hip.flex": 110, "lumbar.flex": 16, "thoracic.flex": 16, "neck.flex": 5, "shoulder.elev": 90, "shoulder.plane": 90, "clavicle.prot": 12, "clavicle.elev": 3 },
          end: { ...sit, "root.pitch": -100, "knee.flex": 15, "hip.flex": -18, "lumbar.flex": -18, "thoracic.flex": -12, "neck.flex": 15, "shoulder.elev": 162, "shoulder.plane": 90, "clavicle.prot": 0, "clavicle.elev": 15 },
        },
        goals: [
          // The straight knees at the tap pull on the hooked feet: held harder, the heels stay on the plate.
          ...seatGoals(body, station, 300),
          mirrored(body, 40),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `knee_${side}.flex`, 0, 22, 60),
            angleWithin(body, `elbow_${side}.flex`, 0, 10, 60),
            // "Rather than reaching your arms straight back over your head": the catalog's first way, which keeps each arm
            // in one plane from the roller to overhead.
            angleWithin(body, `shoulder_${side}.plane`, 80, 100, 60),
            angleWithin(body, `shoulder_${side}.twist`, -15, 15, 40),
            angleWithin(body, `wrist_${side}.flex`, -15, 15, 40),
            angleWithin(body, `wrist_${side}.dev`, -10, 10, 40),
          ]),
          angleWithin(body, "neck.flex", 2, 18, 40),
        ],
        effort: true,
        keyGoals: {
          start: [
            ...SIDES.flatMap((side) => [
              angleWithin(body, `knee_${side}.flex`, 1, 4, 120),
              angleWithin(body, `shoulder_${side}.elev`, 85, 100, 80),
              within(({ frame }) => offRoller(body, frame, side), 0, 0.05, 300),
              // Each hand on its own side of the roller.
              within(({ frame }) => toward * sideSign(side) * anchorPoint(body, frame, `fingertips_${side}`).x, 0.1, 0.18, 300),
            ]),
            angleWithin(body, "lumbar.flex", 12, 20, 120),
            angleWithin(body, "thoracic.flex", 12, 20, 120),
          ],
          end: [
            within(({ frame }) => rad(thoraxBelowLevel(body, frame, toward)), rad(2), rad(13), 300),
            within(({ frame }) => anchorPoint(body, frame, "sternum").y - anchorPoint(body, frame, "upperBack").y, 0.1, 1, 300),
            ...SIDES.flatMap((side) => [angleWithin(body, `knee_${side}.flex`, 12, 20, 120), angleWithin(body, `shoulder_${side}.elev`, 155, 168, 80)]),
            angleWithin(body, "lumbar.flex", -22, -12, 120),
            angleWithin(body, "thoracic.flex", -16, -8, 120),
            angleWithin(body, "neck.flex", 8, 15, 60),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => rad(thoraxBelowLevel(body, frame, toward)),
        ground: "heel_L",
        loads: [],
        support: { kind: "seated", passive: ["knee", "ankle"], contacts: station.contacts },
        required: station.required,
        grips: "relaxed" as const,
        checks,
        tempo: CROSSFIT_TEMPO,
        phaseLabels: ["Lean back", "Bottom", "Sit up", "Tap"],
        cameraHint: { view: "Side", azimuthDeg: 90, elevationDeg: 8 },
      };
    },
  });
}
