import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, HEEL_ONLY, palmContact, type Brace, type Contact, type FormCheck, type RequiredContact, type RuleWaiver } from "../exercise";
import { deg } from "../math";
import { composeExercise } from "../scene";
import {
  angleWithin,
  braceHandOnSurface,
  keepAbove,
  lockAngle,
  mirrored,
  pin,
  plantFootFlat,
  plantHeel,
  restOnPlane,
  within,
  type Goal,
} from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Supine floor bridges (dossier g02, "Supine floor bridges"): lying on the back, head toward -Z, the shoulder blades,
 * the back of the head and the arms down by the sides, the feet (or heels) on the floor ahead of the hips. The hips lift
 * until thigh and trunk are in one line and lower until the buttocks lightly touch the floor.
 */

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();
const sideName = (side: Side) => (side === "L" ? "Left" : "Right");

/** An anchor resting on the floor wherever it lands, checked on it. */
const onFloor = (body: Body, anchor: string, weight = 40, sink = 0.004) => restOnPlane(body, anchor, FLOOR, UP, weight, sink);

/** The palms flat on the floor beside the hips, the backs of the upper arms down: arms resting by the sides. */
const HAND_X = 0.27;
const HAND_Z = 0.04;

/** How the feet meet the floor, from the variant. */
export interface BridgeFeet {
  goals: (body: Body) => Goal[];
  contacts: Contact[];
  required: RequiredContact[];
  /** Body-on-body braces the feet make (soles pressed together). */
  braces?: Brace[];
  /** Replaces the default windows that keep the working thighs near parallel and unturned. */
  legs?: (body: Body) => Goal[];
  /** Leg angles for the bottom and the top key. */
  bottom: PoseHints;
  top: PoseHints;
  waivers?: RuleWaiver[];
}

/** Soles flat, heels `heelZ` ahead of the pelvis and `x` either side, on the `sides` given; `lyingCue` is the catalog's setup. */
export function flatFeet(x: number, heelZ: number, lyingCue: string, sides: Side[] = SIDES, toeOutDeg = 5): BridgeFeet {
  return {
    goals: (body) => sides.flatMap((side) => plantFootFlat(body, side, 0, new Vector3(sideSign(side) * x, 0, heelZ), (toeOutDeg * Math.PI) / 180, 200)),
    contacts: sides.map((side) => footContact(side)),
    required: sides.flatMap((side) =>
      (["heel", "ballIn", "ballOut"] as const).map((part) => ({ label: `${sideName(side)} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
    ),
    bottom: Object.fromEntries(sides.flatMap((side) => [[`hip_${side}.flex`, 60], [`knee_${side}.flex`, 105], [`ankle_${side}.dorsi`, 8]])),
    top: Object.fromEntries(sides.flatMap((side) => [[`hip_${side}.flex`, 0], [`knee_${side}.flex`, 92], [`ankle_${side}.dorsi`, -10]])),
    // Lying on the back, the pelvis pitches past −90° at the top so its horizontal heading flips 180°, making `toe-out`
    // read straight feet as turned backward, and `knee-line` reads knees bent up over flat soles as bowed out.
    waivers: (["knee-line", "toe-out"] as const).map((rule) => ({
      rule,
      reason: `Lying on the back, the knees point up over flat feet and the pelvis tilts past −90° at the top: "${lyingCue}"`,
    })),
  };
}

/** Heels only on the floor, toes up, `heelZ` ahead of the pelvis: a hamstring bridge's moderately bent knees. */
export function heelsDown(x: number, heelZ: number, sides: Side[] = SIDES): BridgeFeet {
  return {
    goals: (body) => [
      ...sides.flatMap((side) => plantHeel(body, side, 0, new Vector3(sideSign(side) * x, 0, heelZ), 0, 60)),
      ...sides.flatMap((side) => ["ballIn", "ballOut", "toe"].map((part) => keepAbove(body, `${part}_${side}`, 0.03, 40))),
    ],
    contacts: sides.map((side) => footContact(side, { points: HEEL_ONLY })),
    required: sides.map((side) => ({ label: `${sideName(side)} heel`, anchor: `heel_${side}`, surfaceY: 0 })),
    bottom: Object.fromEntries(sides.flatMap((side) => [[`hip_${side}.flex`, 35], [`knee_${side}.flex`, 45], [`ankle_${side}.dorsi`, 5]])),
    top: Object.fromEntries(sides.flatMap((side) => [[`hip_${side}.flex`, 0], [`knee_${side}.flex`, 30], [`ankle_${side}.dorsi`, -5]])),
    // The rules read a foot's turn and tilt off a flat sole; a foot on its heel with the toes up has neither.
    waivers: (["heel-lift", "toe-out"] as const).map((rule) => ({
      rule,
      reason:
        "The feet rest on their heels, toes up: \"your knees will not be as bent with this hamstring bridge, so only the back of your heels will be in contact with the ground.\"",
    })),
  };
}

/** The free leg held marched up, thigh about vertical and the knee bent 90°, off the floor and clear of the belly. */
export function marchedLeg(body: Body, side: Side): Goal[] {
  return [
    angleWithin(body, `hip_${side}.flex`, 85, 100, 60),
    angleWithin(body, `knee_${side}.flex`, 80, 100, 60),
    angleWithin(body, `hip_${side}.abd`, 0, 10, 40),
    angleWithin(body, `hip_${side}.rot`, -8, 8, 30),
    angleWithin(body, `ankle_${side}.dorsi`, -15, 10, 30),
  ];
}

export const marchedHints = (side: Side): PoseHints => ({
  [`hip_${side}.flex`]: 92,
  [`knee_${side}.flex`]: 90,
  [`ankle_${side}.dorsi`]: 0,
});

/** How far the hip sits off the line from the knee to the shoulder in the side view, on `side`. */
function hipOffLine(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const hip = frame.pos[body.index[`hip_${side}`]];
  const knee = frame.pos[body.index[`knee_${side}`]];
  const ay = knee.y - shoulder.y;
  const az = knee.z - shoulder.z;
  const len = Math.hypot(ay, az);
  return (az * (hip.y - shoulder.y) - ay * (hip.z - shoulder.z)) / len;
}

/** The lower of the two buttocks' skin, off the floor. */
const buttocks = (body: Body, frame: Frame) => Math.min(anchorPoint(body, frame, "glute_L").y, anchorPoint(body, frame, "glute_R").y);

/** The pelvis's side-to-side tilt: the height difference between the hip joints over their spread, in degrees. */
function pelvisRoll(body: Body, frame: Frame): number {
  const l = frame.pos[body.index.hip_L];
  const r = frame.pos[body.index.hip_R];
  return deg(Math.atan2(l.y - r.y, Math.hypot(l.x - r.x, l.z - r.z)));
}

export interface BridgeVariant {
  id: string;
  catalogId: string;
  name: string;
  feet: BridgeFeet;
  /** The side whose leg bridges, for one-legged variants; the other leg is held marched. */
  single?: Side;
  /** The line at the top, the catalog's words. */
  lineCue: string;
  /** "lower your hips ... until ... buttocks", the catalog's words. */
  bottomCue: string;
  loweringCue: string;
  /** Extra goals the variant holds through the rep. */
  goals?: (body: Body) => Goal[];
  /** How close to a straight line the top gets: the catalog asks for one, the frog pump only ideally. */
  topHip?: [number, number];
  /**
   * The top's line as the side view shows it (`knee`: the hip on the knee-to-shoulder line), or by the hip's angle
   * alone (`hip`), for knees fallen out to the sides, whose side view puts the knee low whatever the hip does.
   */
  line?: "knee" | "hip";
  checks?: FormCheck[];
  hints?: { bottom?: PoseHints; top?: PoseHints };
}

export function bridge(v: BridgeVariant) {
  const working: Side[] = v.single ? [v.single] : SIDES;
  const free = v.single ? (v.single === "L" ? "R" : "L") : null;
  const topHip = v.topHip ?? [-5, 5];
  return composeExercise({
    id: v.id,
    catalogId: v.catalogId,
    name: v.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: v.single ? "unilateral" : undefined,
    setup(body) {
      const lying: PoseHints = {
        "root.y": 0.09,
        "root.z": 0,
        "root.pitch": -90,
        "hip.abd": 6,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 2,
        "shoulder.elev": 14,
        "shoulder.plane": 0,
        "elbow.flex": 8,
        "forearm.pron": 85,
        "wrist.flex": 0,
      };
      const freeHints = free ? marchedHints(free) : {};
      const bottom: PoseHints = { ...lying, ...v.feet.bottom, ...freeHints, ...v.hints?.bottom };
      const top: PoseHints = {
        ...lying,
        "root.y": 0.3,
        "root.z": 0.02,
        "root.pitch": -116,
        "thoracic.flex": 8,
        "neck.flex": 14,
        ...v.feet.top,
        ...freeHints,
        ...v.hints?.top,
      };
      const arms = SIDES.flatMap((side) => [
        ...braceHandOnSurface(body, side, 0, new Vector3(sideSign(side) * HAND_X, 0, HAND_Z), new Vector3(0, 0, 1), 60),
        onFloor(body, `upperArmBack_${side}`, 25),
        keepAbove(body, `upperArmBackHigh_${side}`, 0.002, 60),
        keepAbove(body, `forearmProx_${side}`, 0.002, 60),
        angleWithin(body, `shoulder_${side}.elev`, 5, 25, 25),
      ]);
      const sideToSide = ({ frame }: { frame: Frame }) => frame.pos[0].x;
      return {
        hints: { start: bottom, end: top },
        goals: [
          onFloor(body, "blade_L", 120),
          onFloor(body, "blade_R", 120),
          onFloor(body, "occiput", 150),
          keepAbove(body, "occiput", -0.002, 200),
          // The upper back and the head stay where they lie while the hips rise over them.
          ...SIDES.map((side) => pin(body, `blade_${side}`, () => new Vector3(sideSign(side) * 0.06, 0, -0.535), 60, "xz")),
          pin(body, "occiput", () => new Vector3(0, 0, -0.78), 60, "xz"),
          ...(v.single ? [] : [mirrored(body, 40)]),
          ...arms,
          ...v.feet.goals(body),
          keepAbove(body, "glute_L", 0.004, 120),
          keepAbove(body, "glute_R", 0.004, 120),
          keepAbove(body, "sacrum", 0.004, 60),
          // "the bottom of your ribs should remain pointing down toward your hip bones": no arch.
          angleWithin(body, "lumbar.flex", -3, 6, 60),
          angleWithin(body, "thoracic.flex", -5, 22, 25),
          angleWithin(body, "neck.flex", -5, 18, 25),
          ...["neck", "thoracic", "lumbar"].flatMap((j) => [angleWithin(body, `${j}.bend`, -3, 3, 40), angleWithin(body, `${j}.twist`, -3, 3, 40)]),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `wrist_${side}.flex`, -10, 10, 30),
            angleWithin(body, `wrist_${side}.dev`, -10, 10, 30),
            angleWithin(body, `toes_${side}.ext`, 0, 8, 40),
            lockAngle(body, `elbow_${side}.flex`, 8, 30),
          ]),
          ...(v.feet.legs?.(body) ??
            working.flatMap((side) => [
              angleWithin(body, `hip_${side}.abd`, 5, 12, 25),
              angleWithin(body, `hip_${side}.rot`, -10, 10, 25),
              angleWithin(body, `ankle_${side}.inv`, -6, 6, 20),
            ])),
          ...(free ? marchedLeg(body, free) : []),
          ...(v.single ? [within(sideToSide, -0.02, 0.02, 200), within(({ frame }) => pelvisRoll(body, frame) / 57.3, -0.05, 0.05, 200)] : []),
          ...(v.goals?.(body) ?? []),
        ],
        effort: true,
        keyGoals: {
          start: [
            within(({ frame }) => buttocks(body, frame), 0.004, 0.012, 300),
          ],
          end: working.flatMap((side) => [
            angleWithin(body, `hip_${side}.flex`, topHip[0], topHip[1], 60),
            ...(v.line === "hip" ? [] : [within(({ frame }) => hipOffLine(body, frame, side), -0.02, 0.02, 200)]),
          ]),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[0].y,
        ground: "blade_L",
        grips: "flat-floor",
        loads: [{ anchor: "pelvisFront", share: 1, grip: "rest" }],
        support: {
          kind: "planted",
          contacts: [
            // One contact, so the buttocks carry only while they are as low as the blades: a contact pushes through
            // whichever of its anchors are lowest.
            { kind: "rest", anchors: ["blade_L", "blade_R", "occiput", "glute_L", "glute_R"] },
            ...SIDES.map((side) => palmContact(side)),
            { kind: "rest", anchors: ["upperArmBack_L", "upperArmBack_R"] },
            ...v.feet.contacts,
          ],
          braces: v.feet.braces,
        },
        tempo: hypertrophyTempo("toEnd"),
        required: [
          { label: "Left shoulder blade", anchor: "blade_L", surfaceY: 0 },
          { label: "Right shoulder blade", anchor: "blade_R", surfaceY: 0 },
          { label: "Back of the head", anchor: "occiput", surfaceY: 0 },
          ...SIDES.map((side) => ({ label: `${sideName(side)} palm`, anchor: `palm_${side}`, surfaceY: 0 })),
          ...v.feet.required,
        ],
        checks: [
          checkControlledLowering(v.loweringCue, "toEnd"),
          {
            id: "straight-line",
            label: "Knee, hip and shoulder in line at the top",
            cue: v.lineCue,
            evaluate: ({ body: b, frames, angles, bottom: peak }) => {
              const off = Math.max(...working.map((side) => Math.abs(hipOffLine(b, frames[peak], side))));
              const hip = working.map((side) => deg(angles[peak][`hip_${side}.flex`]));
              const ok = (v.line === "hip" || off <= 0.03) && hip.every((h) => h >= topHip[0] - 0.5 && h <= topHip[1] + 0.5);
              return { pass: ok, measured: `hip ${(off * 100).toFixed(1)} cm off the knee-shoulder line, hip flexion ${hip.map((h) => h.toFixed(0)).join("° and ")}° at the top` };
            },
          },
          {
            id: "no-arch",
            label: "Lower back doesn't arch",
            cue: "Focus on moving your hips and avoid excessively arching your lower back.",
            evaluate: (context) => everyFrame(context, (_, a) => -deg(a["lumbar.flex"]), 8, "° of lumbar extension"),
          },
          {
            id: "buttocks-touch",
            label: "Buttocks lightly touch the floor at the bottom",
            cue: v.bottomCue,
            evaluate: ({ body: b, frames, top: start }) => {
              const gap = buttocks(b, frames[start]);
              return { pass: gap >= -0.005 && gap <= 0.02, measured: `buttocks ${(gap * 100).toFixed(1)} cm off the floor at the bottom` };
            },
          },
          ...(v.single
            ? [
                {
                  id: "hips-level",
                  label: "Hips stay level",
                  cue: "Keep one foot off the ground in the static position of your choice throughout the set you perform with your other side.",
                  evaluate: (context) => everyFrame(context, (frame) => Math.abs(pelvisRoll(context.body, frame)), 5, "° of pelvic tilt to the side"),
                } satisfies FormCheck,
              ]
            : []),
          ...(v.checks ?? []),
        ],
        // From the side and a little above and in front of the feet: the hips' rise and the line from knee to shoulder.
        cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 18, zoom: 1.15 },
        ...(v.feet.waivers ? { waivers: v.feet.waivers } : {}),
      };
    },
  });
}
