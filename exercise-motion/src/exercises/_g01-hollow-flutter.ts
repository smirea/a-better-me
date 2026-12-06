import { Vector3 } from "three";
import { anchorPoint, SIDES, otherSide, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { palmContact, type Contact, type FormCheck, type RequiredContact, type WaypointSpec } from "../exercise";
import { deg } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, mirrored, within, type Goal } from "../solver";
import { both, FLAT, floorRest, handsBehindHead, heldIn, heldOnFloor, neckSquare, offFloor, OPEN, palmsOnFloor, pelvisHeld, sideName } from "./_g01-curl-common";

export type HollowKind = "six-inch" | "hollow" | "flutter" | "bicycle";

export interface HollowOptions {
  id: string;
  catalogId: string;
  name: string;
  kind: HollowKind;
  /** Head and shoulder blades on the floor, or curled just off it. */
  head: "up" | "down";
  cues: { flat: string; heels: string; head?: string; knees: string; hold?: string; flutter?: string; twist?: string; arms?: string; hollowArms?: string };
}

/** The lower heel's height off the floor, "about 6 inches (15 centimeters)", in metres. */
const LOW: [number, number] = [0.12, 0.18];
/** The higher heel in a flutter, "about 6 to 10 inches (15 to 25 centimeters) higher". */
const HIGH: [number, number] = [0.31, 0.36];

const heelUp = (body: Body, frame: Frame, side: Side) => anchorPoint(body, frame, `heel_${side}`).y;
const bladesUp = (body: Body, frame: Frame) => Math.min(...SIDES.map((side) => anchorPoint(body, frame, `blade_${side}`).y));

/**
 * How far the chest has turned toward `side`, in degrees: its outward normal seen from above the body. A side bend
 * leaves the normal where it is, so only a twist turns it.
 */
function chestTurn(body: Body, frame: Frame, side: Side) {
  const n = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(sideSign(side) * n.x, n.y));
}

/**
 * Lying on the back with the lower back pressed flat, legs straight and the heels held just off the floor: the
 * six-inch hold, the hollow body hold (arms overhead, feet together), the flutter kick (the legs scissor) and the
 * bicycle crunch (one knee marches in while the chest turns toward it). Head down rests the head and shoulder blades
 * on the floor; head up tucks the chin and curls the shoulder blades just off it.
 */
export function hollowFlutter(o: HollowOptions) {
  const up = o.head === "up";
  const hollow = o.kind === "hollow";
  const bicycle = o.kind === "bicycle";
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: o.kind === "flutter" || bicycle ? "alternating" : "bilateral",
    setup(body) {
      const base = {
        "root.y": 0.08,
        "root.pitch": -88,
        "hip.flex": 9,
        "hip.abd": hollow ? 0 : 3,
        "knee.flex": 2,
        "ankle.dorsi": -20,
        "lumbar.flex": 6,
        "thoracic.flex": up ? 20 : 0,
        "neck.flex": up ? 16 : 2,
        ...(hollow
          ? { "shoulder.elev": 165, "shoulder.plane": 90, "elbow.flex": 4, "forearm.pron": 0 }
          : bicycle
            ? { "shoulder.elev": 115, "shoulder.plane": 10, "shoulder.twist": -60, "elbow.flex": 135, "forearm.pron": 0 }
            : { "shoulder.elev": 14, "shoulder.plane": 0, "elbow.flex": 8, "forearm.pron": 80 }),
      };
      const seat = floorRest(body, both("glute"), 40);
      const blades = floorRest(body, both("blade"), 40);
      const skull = floorRest(body, ["skullBack"], 30);
      const armsOnFloor = !hollow && !bicycle;
      const contacts: Contact[] = [seat.contact, ...(up ? [] : [blades.contact, skull.contact]), ...(armsOnFloor ? SIDES.map((side) => palmContact(side)) : [])];
      const required: RequiredContact[] = [
        ...seat.required,
        ...(up ? [] : blades.required),
        ...(armsOnFloor ? SIDES.map((side): RequiredContact => ({ label: `${sideName(side)} palm`, anchor: `palm_${side}`, surfaceY: 0 })) : []),
      ];
      const heels = (side: Side, [lo, hi]: [number, number]) => within(({ frame }) => heelUp(body, frame, side), lo, hi, 300);
      const arms: Goal[] = hollow
        ? [
            ...SIDES.flatMap((side) => [
              angleWithin(body, `shoulder_${side}.elev`, 158, 175, 40),
              angleWithin(body, `shoulder_${side}.plane`, 80, 100, 40),
              angleWithin(body, `elbow_${side}.flex`, 0, 6, 40),
            ]),
            ...offFloor(body, [...both("fingertips"), ...both("knuckles"), ...both("palmHeel"), ...both("elbowTip")], 0.03, 60),
          ]
        : bicycle
          ? [...handsBehindHead(body), ...offFloor(body, both("elbowTip"), 0.02, 40)]
          : palmsOnFloor(body, 0.18, 0.3, up ? 0.005 : 0);
      const head: Goal[] = up
        ? [
            angleWithin(body, "neck.flex", 15, 18, 40),
            angleWithin(body, "thoracic.flex", 14, 26, 40),
            within(({ frame }) => bladesUp(body, frame), 0.025, 0.06, 300),
            keepAbove(body, "skullBack", 0.03, 60),
          ]
        : [...blades.goals, ...skull.goals, angleWithin(body, "neck.flex", -2, 6, 40), angleWithin(body, "thoracic.flex", -4, 4, 40)];
      const always: Goal[] = [
        ...seat.goals,
        ...head,
        ...arms,
        ...neckSquare(body),
        angleWithin(body, "lumbar.flex", 4, 12, 60),
        ...offFloor(body, ["lowBack"], -0.006, 40),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `hip_${side}.abd`, hollow ? -1 : 1, hollow ? 1 : 6, 40),
          angleWithin(body, `hip_${side}.rot`, -6, 6, 40),
          angleWithin(body, `ankle_${side}.dorsi`, -24, -12, 40),
          angleWithin(body, `ankle_${side}.inv`, -5, 5, 30),
        ]),
        ...["lumbar", "thoracic"].flatMap((level) => [
          angleWithin(body, `${level}.bend`, -2, 2, 40),
          ...(bicycle ? [] : [angleWithin(body, `${level}.twist`, -2, 2, 40)]),
        ]),
      ];
      const straight = (side: Side) => angleWithin(body, `knee_${side}.flex`, 0, 5, 60);
      const checks: FormCheck[] = [
        {
          id: "back-flat",
          label: "Lower back pressed flat",
          cue: o.cues.flat,
          evaluate: (context) => {
            const r = everyFrame(context, (_frame, a) => -deg(a["lumbar.flex"]), -3, "° of lumbar arch (flat is below −3)");
            return r;
          },
        },
        {
          id: "heel-height",
          label: "Lower heel about 15 cm off the floor",
          cue: o.cues.heels,
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.abs(Math.min(...SIDES.map((side) => heelUp(body, frame, side))) - 0.15) * 100, 5, " cm from 15 cm up"),
        },
        ...(up && o.cues.head
          ? [
              {
                id: "blades-up",
                label: "Head and shoulder blades just off the floor",
                cue: o.cues.head,
                evaluate: (context: Parameters<FormCheck["evaluate"]>[0]) =>
                  everyFrame(context, (frame, a) => Math.max(0.02 - bladesUp(body, frame), (15 - deg(a["neck.flex"])) / 100) * 100, 0, " cm short of the blades lifting or the chin tucking"),
              } satisfies FormCheck,
            ]
          : []),
      ];
      const shared = {
        // What lies on the floor stays where it lies while the legs move.
        steady: [
          ...pelvisHeld(body),
          ...heldOnFloor(body, [...(armsOnFloor ? both("palm") : []), ...(up ? [] : both("blade"))]),
          ...(armsOnFloor || bicycle ? SIDES.flatMap((side) => heldIn(body, "thoracic", [`shoulder_${side}`, `elbow_${side}`, `wrist_${side}`])) : []),
        ],
        stiffness: { default: 0.3, root: 0.3 },
        ground: "sacrum",
        loads: [],
        support: { kind: "planted" as const, contacts },
        required,
        grips: armsOnFloor ? FLAT : OPEN,
        cameraHint: { view: "Side" as const, azimuthDeg: -70, elevationDeg: 18 },
      };
      if (o.kind === "six-inch" || hollow) {
        const legs = [...SIDES.flatMap((side) => [heels(side, LOW), straight(side)]), mirrored(body, 40)];
        return {
          ...shared,
          hints: { start: base, end: base },
          isometric: true,
          goals: [...always, ...legs],
          keyGoals: { start: [], end: [] },
          progress: (frame: Frame) => heelUp(body, frame, "L"),
          phaseLabels: ["Hold", "Hold", "Hold", "Hold"] as [string, string, string, string],
          checks: [
            ...checks,
            {
              id: "knees-straight",
              label: "Knees straight",
              cue: o.cues.knees,
              evaluate: (context) => everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => deg(a[`knee_${side}.flex`]))), 8, "° of knee bend"),
            },
            ...(hollow && o.cues.hollowArms
              ? [
                  {
                    id: "arms-off",
                    label: "Arms overhead, just off the floor",
                    cue: o.cues.hollowArms,
                    evaluate: (context) =>
                      everyFrame(context, (frame) => Math.max(...SIDES.map((side) => 0.02 - anchorPoint(body, frame, `fingertips_${side}`).y)) * 100, 0, " cm below 2 cm up"),
                  } satisfies FormCheck,
                ]
              : []),
          ],
        };
      }
      if (o.kind === "flutter") {
        // One leg stays about 15 cm up while the other lifts higher and comes back; then the other one lifts.
        const low = { ...base, "hip_L.flex": 9, "hip_R.flex": 9 };
        const lift = (high: Side): WaypointSpec => ({
          hints: { ...base, [`hip_${high}.flex`]: 24, [`hip_${otherSide(high)}.flex`]: 9 },
          goals: [heels(high, HIGH)],
          along: [...SIDES.map(straight), heels(otherSide(high), LOW)],
          duration: 0.55,
          hold: 0,
          progress: (frame) => heelUp(body, frame, high),
          label: `${sideName(high)} up`,
        });
        const back = (from: Side): WaypointSpec => ({
          hints: low,
          goals: SIDES.map((side) => heels(side, LOW)),
          along: [...SIDES.map(straight), heels(otherSide(from), LOW)],
          duration: 0.55,
          hold: 0,
          progress: (frame) => -heelUp(body, frame, from),
          label: `${sideName(from)} down`,
        });
        return {
          ...shared,
          hints: { start: low, end: lift("L").hints },
          // Key 1 is the peak: the left leg up.
          waypoints: [back("R"), lift("L"), back("L"), lift("R")],
          loopMode: "cycle" as const,
          goals: [...always, ...SIDES.map((side) => within(({ frame }) => heelUp(body, frame, side), LOW[0], HIGH[1], 200))],
          effort: true,
          keyGoals: { start: [], end: [] },
          tempo: { lower: 0.55, bottom: 0, raise: 0.55, top: 0 },
          progress: (frame: Frame) => heelUp(body, frame, "L") - heelUp(body, frame, "R"),
          phaseLabels: ["Left up", "Top", "Left down", "Right up"] as [string, string, string, string],
          checks: [
            ...checks,
            {
              id: "flutter-amplitude",
              label: "The high heel rises 15 to 25 cm over the low one",
              cue: o.cues.flutter!,
              evaluate: ({ frames }) => {
                const gaps = frames.map((frame) => Math.abs(heelUp(body, frame, "L") - heelUp(body, frame, "R")) * 100);
                const peak = Math.max(...gaps);
                return { pass: peak >= 15 && peak <= 25, measured: `heels ${peak.toFixed(0)} cm apart at the widest` };
              },
            },
            {
              id: "knees-straight",
              label: "Knees straight",
              cue: o.cues.knees,
              evaluate: (context) => everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => deg(a[`knee_${side}.flex`]))), 8, "° of knee bend"),
            },
          ],
        };
      }
      const march = (side: Side): WaypointSpec => {
        const other = otherSide(side);
        return {
          hints: {
            ...base,
            [`hip_${side}.flex`]: 100,
            [`knee_${side}.flex`]: 110,
            [`hip_${other}.flex`]: 8,
            [`knee_${other}.flex`]: 2,
            "thoracic.twist": sideSign(side) * 28,
          },
          goals: [
            angleWithin(body, `hip_${side}.flex`, 95, 112, 40),
            angleWithin(body, `knee_${side}.flex`, 95, 120, 40),
            heels(other, [0.08, 0.16]),
            straight(other),
            within(({ frame }) => chestTurn(body, frame, side), 22, 34, 4),
          ],
          duration: 1.1,
          hold: 0.1,
          // The legs set the pace, the chest turning with them: left to the chest's turn alone, the straightening leg
          // snapped down late in its travel.
          progress: (frame) => anchorPoint(body, frame, `kneeFront_${side}`).y - anchorPoint(body, frame, `kneeFront_${other}`).y,
          label: `Turn ${sideName(side).toLowerCase()}`,
        };
      };
      return {
        ...shared,
        hints: { start: march("R").hints, end: march("L").hints },
        waypoints: [march("R"), march("L")],
        loopMode: "cycle" as const,
        goals: [
          ...always,
          ...SIDES.flatMap((side) => [
            keepAbove(body, `heel_${side}`, 0.06, 60),
            angleWithin(body, `hip_${side}.abd`, 2, 8, 40),
            // The knee bends with the hip as the leg marches in, so neither snaps between the two.
            within(({ angles }) => deg(angles[`knee_${side}.flex`]) - 1.15 * (deg(angles[`hip_${side}.flex`]) - 8), -12, 12, 3),
          ]),
        ],
        effort: true,
        keyGoals: { start: [], end: [] },
        tempo: { lower: 1.1, bottom: 0.1, raise: 1.1, top: 0.1 },
        progress: (frame: Frame) => chestTurn(body, frame, "L"),
        phaseLabels: ["Turn left", "Left", "Turn right", "Right"] as [string, string, string, string],
        checks: [
          ...checks.filter((c) => c.id !== "heel-height"),
          {
            id: "chest-turns",
            label: "The chest turns toward the marched knee",
            cue: o.cues.twist!,
            evaluate: ({ frames, top, bottom }) => {
              const r = chestTurn(body, frames[top], "R");
              const l = chestTurn(body, frames[bottom], "L");
              return { pass: Math.min(r, l) >= 20, measured: `chest turns ${r.toFixed(0)}° right and ${l.toFixed(0)}° left` };
            },
          },
          {
            id: "elbow-to-knee",
            label: "The elbow comes toward the opposite knee",
            cue: o.cues.twist!,
            evaluate: ({ frames, top, bottom }) => {
              // Toward it: each elbow is closer to the other side's knee when the chest turns that way than when it turns away.
              const d = (frame: Frame, side: Side) => anchorPoint(body, frame, `elbowTip_${otherSide(side)}`).distanceTo(anchorPoint(body, frame, `kneeFront_${side}`)) * 100;
              const r = d(frames[bottom], "R") - d(frames[top], "R");
              const l = d(frames[top], "L") - d(frames[bottom], "L");
              return { pass: Math.min(r, l) >= 10, measured: `each elbow comes ${r.toFixed(0)} and ${l.toFixed(0)} cm closer to the opposite knee` };
            },
          },
        ],
      };
    },
  });
}
