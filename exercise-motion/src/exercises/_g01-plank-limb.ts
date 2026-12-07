import { anchorPoint, otherSide, SIDES, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, Touch, WaypointSpec } from "../exercise";
import { deg } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, within, type Goal } from "../solver";
import { checkFeetWidth, FOOT_X, plank, plankChecks } from "./_g01-front-plank";

const sideName = (side: Side) => (side === "L" ? "left" : "right");
const title = (text: string) => text[0].toUpperCase() + text.slice(1);

/** The pelvis's roll about the body's length, in degrees: positive with the left hip higher. */
const pelvisRoll = (body: Body, frame: Frame) => {
  const l = frame.pos[body.index.hip_L];
  const r = frame.pos[body.index.hip_R];
  return deg(Math.asin((l.y - r.y) / l.distanceTo(r)));
};

/** The leg's angle below level, hip to ankle, in degrees: 0 is parallel to the floor, negative above it. */
const legBelowLevel = (body: Body, frame: Frame, side: Side) => {
  const leg = frame.pos[body.index[`ankle_${side}`]].clone().sub(frame.pos[body.index[`hip_${side}`]]);
  return deg(Math.atan2(-leg.y, Math.hypot(leg.x, leg.z)));
};

const footUp = (body: Body, frame: Frame, side: Side) => Math.min(...["forefoot", "toe", "toeTip"].map((p) => anchorPoint(body, frame, `${p}_${side}`).y));

export interface PlankLiftOptions {
  id: string;
  catalogId: string;
  name: string;
  arms: "forearm" | "tall";
  /** Each foot this far off the midline. */
  footX?: number;
  /** How far the lifted foot's toes clear the floor at the top, in metres. */
  footLift: number;
  /** The lowest the lifted leg goes below level at the top, in degrees: the check's bar for "parallel to the ground". */
  legLevel?: number;
  cues: {
    line: string;
    sag: string;
    chest: string;
    neck: string;
    arms: string;
    feet: string;
    lift: string;
    hips: string;
    still: string;
  };
}

/**
 * A front plank that lifts one foot off the floor and sets it back down, then the other, each foot a touch. A touch
 * in the air follows one arc from where it leaves to where it lands, so a lifted foot can't pause at the top: the
 * catalog's brief hold there (about two seconds) is left out, and the leg lifts and lowers without stopping.
 */
export function plankLift(options: PlankLiftOptions) {
  const { arms, footX = FOOT_X, footLift, cues } = options;
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: "asymmetrical",
    setup(body) {
      const p = plank(body, arms, { feet: false, footX, legsFree: true });
      const footName = (side: Side) => `${sideName(side)} foot`;
      const touches: Touch[] = SIDES.map((side, i): Touch => {
        const part = p.feetParts[i];
        return { name: footName(side), goals: part.goals, contacts: [part.contact], required: part.required, lift: footLift };
      });
      const all = touches.map((touch) => touch.name);
      const liftedBy = (leg: Side) => [footName(leg)];

      const lifted = (leg: Side): PoseHints => ({
        ...p.hints,
        [`hip_${leg}.flex`]: arms === "forearm" ? -10 : -6,
        [`knee_${leg}.flex`]: 2,
        [`ankle_${leg}.dorsi`]: 0,
      });
      const legStill = (side: Side) => angleWithin(body, `hip_${side}.flex`, -4, 4, 60);
      const liftGoals = (leg: Side): Goal[] => [
        legStill(otherSide(leg)),
        angleWithin(body, `knee_${leg}.flex`, 0, 6, 60),
        angleWithin(body, `ankle_${leg}.dorsi`, -15, 15, 30),
      ];
      const footY = (side: Side) => (frame: Frame) => footUp(body, frame, side);
      const part = (hints: PoseHints, touching: string[], goals: Goal[], label: string, hold: number, progress: (frame: Frame) => number): WaypointSpec => ({
        hints,
        touching,
        goals,
        duration: 1.0,
        hold,
        progress,
        label,
      });
      const liftLabel = (leg: Side) => `${title(sideName(leg))} leg`;

      const lift: FormCheck = {
        id: "limb-lifted",
        label: "Foot lifted with the knee straight",
        cue: cues.lift,
        evaluate: ({ frames, angles, bottom }) => {
          const up = footUp(body, frames[bottom], "L") * 100;
          const knee = deg(angles[bottom]["knee_L.flex"]);
          const level = legBelowLevel(body, frames[bottom], "L");
          const legOk = options.legLevel === undefined ? up >= 3 : level <= options.legLevel;
          return {
            pass: legOk && knee <= 10,
            measured: `toes ${up.toFixed(1)} cm up, leg ${level.toFixed(0)}° below level, knee bent ${knee.toFixed(0)}°`,
          };
        },
      };
      const hipsLevel: FormCheck = {
        id: "hips-level",
        label: "Hips stay level",
        cue: cues.hips,
        evaluate: (context) => everyFrame(context, (frame) => Math.abs(pelvisRoll(body, frame)), 5, "° of pelvis roll"),
      };
      const still: FormCheck = {
        id: "trunk-still",
        label: "Trunk stays still",
        cue: cues.still,
        evaluate: ({ frames, angles }) => {
          const ys = frames.map((frame) => frame.pos[0].y * 100);
          const lumbar = angles.map((a) => deg(a["lumbar.flex"]));
          const rise = Math.max(...ys) - Math.min(...ys);
          const bend = Math.max(...lumbar) - Math.min(...lumbar);
          return { pass: rise <= 2 && bend <= 4, measured: `pelvis moves ${rise.toFixed(1)} cm up and down, lumbar flexion ${bend.toFixed(1)}°` };
        },
      };

      return {
        hints: { start: p.hints, end: lifted("L") },
        // Key 1 is the peak: the left side lifted. Each limb rises and comes back down in one arc, the body stays still.
        waypoints: [
          part(p.hints, all, SIDES.map(legStill), `${liftLabel("R")} lower`, 0.5, footY("R")),
          part(lifted("L"), all.filter((name) => !liftedBy("L").includes(name)), liftGoals("L"), `${liftLabel("L")} lift`, 0, footY("L")),
          part(p.hints, all, SIDES.map(legStill), `${liftLabel("L")} lower`, 0.5, footY("L")),
          part(lifted("R"), all.filter((name) => !liftedBy("R").includes(name)), liftGoals("R"), `${liftLabel("R")} lift`, 0, footY("R")),
        ],
        loopMode: "cycle",
        touches,
        goals: [
          ...p.goals,
          ...SIDES.flatMap((side) => [angleWithin(body, `ankle_${side}.inv`, -6, 6, 20), angleWithin(body, `hip_${side}.flex`, -16, 4, 30)]),
          within(({ frame }) => pelvisRoll(body, frame), -2, 2, 200),
          angleWithin(body, "lumbar.flex", 1, 4, 80),
          within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.01, 0.01, 200),
          ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.twist`, -3, 3, 40), angleWithin(body, `${level}.bend`, -3, 3, 40)]),
          angleWithin(body, "neck.twist", -3, 3, 30),
          angleWithin(body, "neck.bend", -3, 3, 30),
        ],
        effort: true,
        steady: [
          (frame: Frame) => frame.pos[0].x,
          (frame: Frame) => frame.pos[0].y,
          (frame: Frame) => frame.pos[0].z,
          ...SIDES.flatMap((side) => [`palm_${side}`, ...(arms === "forearm" ? [`forearmProx_${side}`] : [])]).flatMap((a) => [
            (frame: Frame) => anchorPoint(body, frame, a).x,
            (frame: Frame) => anchorPoint(body, frame, a).z,
          ]),
        ],
        keyGoals: { start: [], end: [] },
        stiffness: { default: 0.3, root: 0.3 },
        progress: footY("L"),
        ground: arms === "tall" ? "palm_R" : "forearmProx_R",
        loads: [],
        grips: "flat-floor",
        support: { kind: "planted", contacts: p.contacts },
        required: p.required,
        checks: [...plankChecks(body, arms, cues), checkFeetWidth(body, cues.feet), lift, hipsLevel, still],
        cameraHint: { view: "Angle", azimuthDeg: -62, elevationDeg: 18, zoom: 1.1 },
      };
    },
  });
}
