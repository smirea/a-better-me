import { anchorPoint, SIDES, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, palmContact, type Contact, type FormCheck, type RequiredContact } from "../exercise";
import { deg } from "../math";
import { plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, within, type Goal } from "../solver";
import { both, FLAT, floorRest, heldIn, heldOnFloor, neckSquare, offFloor, palmsOnFloor, pelvisUp, sideName } from "./_g01-curl-common";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export interface ReverseCrunchOptions {
  id: string;
  catalogId: string;
  name: string;
  /** Knees bent about 90° with the soles down between reps, or as straight as the hamstrings allow on the heels. */
  legs: "bent" | "straight";
  /** `reverse-crunch` lifts the thighs to vertical, then curls the pelvis off the floor; `leg-raise` keeps it down. */
  curl: boolean;
  cues: { flat: string; vertical: string; curl?: string; pelvisDown?: string; knees: string; lowering: string };
}

const STANCE_X = 0.1;
/** Where the heels sit with the knees bent and the pelvis at the origin. */
const HEEL_Z = 0.52;

const meanHip = (a: Record<string, number>) => deg((a["hip_L.flex"] + a["hip_R.flex"]) / 2);

/**
 * Lying on the back with the arms by the sides, palms pressing the floor: the legs lift until the thighs are vertical
 * with the lower back pressed flat, and in the reverse crunches the pelvis then curls up off the floor, the knees
 * driving toward the face, before it all lowers back down.
 */
export function reverseCrunch(o: ReverseCrunchOptions) {
  const bent = o.legs === "bent";
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    setup(body) {
      const base = {
        "root.y": 0.08,
        "root.pitch": -90,
        "hip.abd": 4,
        "lumbar.flex": 2,
        "thoracic.flex": 0,
        "neck.flex": 2,
        "shoulder.elev": 14,
        "shoulder.plane": 0,
        "elbow.flex": 8,
        "forearm.pron": 80,
      };
      const legsDown = bent
        ? { ...base, "hip.flex": 52, "knee.flex": 95, "ankle.dorsi": 8 }
        : { ...base, "hip.flex": 2, "knee.flex": 4, "ankle.dorsi": -20 };
      const thighsUp = { ...base, "hip.flex": bent ? 90 : 82, "knee.flex": bent ? 90 : 8, "ankle.dorsi": bent ? 0 : -15, "lumbar.flex": 6 };
      const curled = { ...thighsUp, "root.y": 0.14, "root.pitch": -60, "hip.flex": bent ? 118 : 93, "lumbar.flex": 32, "thoracic.flex": 4 };
      const seat = floorRest(body, both("glute"), 40);
      const blades = floorRest(body, both("blade"), 40);
      const skull = floorRest(body, ["skullBack"], 30);
      const heelsDown = floorRest(body, both("heelBack"), 30);
      const feet: Goal[] = bent ? plantBothFeet(body, STANCE_X, HEEL_Z, 0.08, 0, 200) : heelsDown.goals;
      const kneeWindow = (lo: number, hi: number) => SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, lo, hi, 40));
      const hips = (lo: number, hi: number) => SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, lo, hi, 40));
      const lumbar = (lo: number, hi: number) => angleWithin(body, "lumbar.flex", lo, hi, 40);
      const contacts: Contact[] = [
        seat.contact,
        blades.contact,
        skull.contact,
        ...SIDES.map((side) => palmContact(side)),
        ...(bent ? [footContact("L"), footContact("R")] : [heelsDown.contact]),
      ];
      const required: RequiredContact[] = [
        ...blades.required,
        ...SIDES.map((side): RequiredContact => ({ label: `${sideName(side)} palm`, anchor: `palm_${side}`, surfaceY: 0 })),
        ...(o.curl ? [] : seat.required),
      ];
      const always: Goal[] = [
        ...blades.goals,
        ...skull.goals,
        ...palmsOnFloor(body, 0.18, 0.3),
        ...SIDES.flatMap((side) => [angleWithin(body, `hip_${side}.abd`, 1, 8, 40), angleWithin(body, `hip_${side}.rot`, -6, 6, 40)]),
        ...kneeWindow(bent ? 80 : 0, bent ? 100 : 18),
        ...offFloor(body, [...both("heel"), ...both("toe"), ...(o.curl ? [] : both("heelBack"))], -0.004, 40),
        // Straight legs lie on the heels: the calf anchor sits about 2 cm above the shank's lowest skin.
        ...offFloor(body, both("calf"), bent ? -0.004 : 0.018, bent ? 40 : 200),
        ...neckSquare(body),
        // The lower back never arches off the floor: flat or curled.
        angleWithin(body, "lumbar.flex", 1, 40, 60),
        angleWithin(body, "neck.flex", -2, 8, 40),
        angleWithin(body, "thoracic.flex", -4, 8, 40),
        ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.bend`, -2, 2, 40), angleWithin(body, `${level}.twist`, -2, 2, 40)]),
        mirrored(body, 40),
      ];
      const checks: FormCheck[] = [
        {
          id: "back-flat",
          label: "Lower back pressed flat while the legs move",
          cue: o.cues.flat,
          evaluate: (context) =>
            everyFrame(context, (frame, a) => (pelvisUp(body, frame) < 0.02 ? -deg(a["lumbar.flex"]) : -Infinity), 0, "° of lumbar arch with the pelvis down"),
        },
        {
          id: "thighs-vertical",
          label: "Thighs reach about vertical",
          cue: o.cues.vertical,
          evaluate: ({ angles }) => {
            const top = Math.max(...angles.map(meanHip));
            return { pass: top >= (bent ? 85 : 70), measured: `hips flex to ${top.toFixed(0)}°` };
          },
        },
        {
          id: "knees",
          label: bent ? "Knees stay bent about 90°" : "Knees stay nearly straight",
          cue: o.cues.knees,
          evaluate: (context) =>
            everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => (bent ? Math.abs(deg(a[`knee_${side}.flex`]) - 90) : deg(a[`knee_${side}.flex`])))), bent ? 15 : 20, bent ? "° off 90" : "° of knee bend"),
        },
        ...(o.curl
          ? [
              {
                id: "pelvis-curls",
                label: "Buttocks and hip bones curl off the floor",
                cue: o.cues.curl!,
                evaluate: ({ angles, frames, bottom }) => {
                  const up = pelvisUp(body, frames[bottom]) * 100;
                  const lumbarFlex = deg(angles[bottom]["lumbar.flex"]);
                  return { pass: up >= 5 && lumbarFlex >= 25, measured: `buttocks ${up.toFixed(0)} cm up, lumbar curled ${lumbarFlex.toFixed(0)}° at the top` };
                },
              } satisfies FormCheck,
            ]
          : [
              {
                id: "pelvis-down",
                label: "The backs of the hip bones stay on the floor",
                cue: o.cues.pelvisDown!,
                evaluate: (context) => everyFrame(context, (frame) => pelvisUp(body, frame) * 100, 1.5, " cm of the buttocks off the floor"),
              } satisfies FormCheck,
              checkControlledLowering(o.cues.lowering, "toEnd"),
            ]),
      ];
      // Straight legs stop short of vertical, where the hamstrings run out of length.
      const thighsVertical = [...hips(bent ? 84 : 78, bent ? 95 : 86), ...seat.goals, lumbar(1, 10)];
      const curl = bent
        ? [...hips(96, 105), lumbar(26, 32), within(({ frame }) => pelvisUp(body, frame), 0.055, 0.08, 300)]
        : [...hips(88, 98), lumbar(28, 40), within(({ frame }) => pelvisUp(body, frame), 0.06, 0.12, 300)];
      const legsAtFloor = [...feet, ...seat.goals, lumbar(1, 6)];
      const shared = {
        // The trunk and the arms stay where they lie while the legs and the pelvis move.
        steady: [...heldOnFloor(body, [...both("palm"), ...both("blade")]), ...SIDES.flatMap((side) => heldIn(body, "thoracic", [`elbow_${side}`, `wrist_${side}`]))],
        stiffness: { default: 0.3, root: 0.3 },
        ground: "upperBack",
        loads: [],
        support: { kind: "planted" as const, contacts },
        required,
        grips: FLAT,
        checks,
        cameraHint: { view: "Side" as const, azimuthDeg: -75, elevationDeg: 15 },
      };
      if (!o.curl) {
        return {
          ...shared,
          hints: { start: legsDown, end: { ...legsDown, "hip.flex": 80, "knee.flex": 6, "ankle.dorsi": -10, "lumbar.flex": 4 } },
          goals: [...always, ...seat.goals, lumbar(1, 10)],
          effort: true,
          keyGoals: { start: [...feet], end: [...hips(76, 86)] },
          tempo: hypertrophyTempo("toEnd"),
          progress: (frame: Frame) => anchorPoint(body, frame, "heel_L").y,
          phaseLabels: ["Raise", "Top", "Lower", "Floor"] as [string, string, string, string],
        };
      }
      // The thigh's rise off the floor, past 90 once the knee passes over the hip: the knee's height stalls near vertical,
      // and paced by it the legs snapped through their last 30°.
      const legs = (frame: Frame) => {
        const hip = frame.pos[body.index.hip_L];
        const knee = frame.pos[body.index.knee_L];
        return deg(Math.atan2(knee.y - hip.y, knee.z - hip.z));
      };
      const pelvis = (frame: Frame) => pelvisUp(body, frame);
      return {
        ...shared,
        hints: { start: thighsUp, end: curled },
        // Key 1 is the peak: the loop starts with the thighs vertical, curls, uncurls, lowers the feet and lifts them,
        // pausing a beat at each key, so the loop's seam is at rest like every other turn.
        waypoints: [
          { hints: thighsUp, goals: thighsVertical, duration: 1.0, hold: 0, ease: "smooth" as const, progress: legs, label: "Legs up" },
          { hints: curled, goals: curl, duration: 0.9, hold: 0.3, ease: "smooth" as const, progress: pelvis, label: "Curl" },
          { hints: thighsUp, goals: thighsVertical, duration: 1.1, hold: 0, ease: "smooth" as const, progress: pelvis, label: "Uncurl" },
          { hints: legsDown, goals: legsAtFloor, duration: 1.3, hold: 0.2, ease: "smooth" as const, progress: (frame: Frame) => -legs(frame), label: "Lower" },
        ],
        loopMode: "cycle" as const,
        goals: always,
        effort: true,
        keyGoals: { start: [], end: [] },
        tempo: { lower: 1.0, bottom: 0.3, raise: 1.1, top: 0.2 },
        progress: pelvis,
      };
    },
  });
}
