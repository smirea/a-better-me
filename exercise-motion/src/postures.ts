import { Vector3, type Matrix4 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "./body";
import { everyFrame, within } from "./checks";
import type { PadSurface } from "./equipment";
import { pointOnPad } from "./equipment";
import type { Brace, FormCheck } from "./exercise";
import { deg } from "./math";
import {
  braceHandOnSurface,
  pin,
  plantFoot,
  plantFootFlat,
  plantToe,
  palmFacing,
  restOnPlane,
  touch,
  type Goal,
} from "./solver";
import type { PoseHints } from "./body";

/**
 * FK-verified starting hint poses for the 1.78 m body (`shank=0.438, ankleH=0.0735 => knee-to-sole=0.512 m`,
 * `pelvisBottom` sits ~0.085 m below hip joint so horizontal-thigh seated height with flat feet is `seatY ≈ 0.42–0.44 m`).
 */
export const POSTURE_HINTS: Record<string, PoseHints> = {
  standing: {
    "root.y": 0.947,
    "root.z": 0,
    "root.pitch": 0,
    "hip.flex": 2,
    "hip.abd": 4,
    "hip.rot": 6,
    "knee.flex": 3,
    "ankle.dorsi": 1,
  },
  seated: {
    "root.y": 0.505,
    "root.z": 0,
    "root.pitch": 0,
    "hip.flex": 88,
    "hip.abd": 10,
    "hip.rot": 6,
    "knee.flex": 88,
    "ankle.dorsi": 0,
  },
  seatedLeanBack: {
    "root.y": 0.5,
    "root.z": -0.02,
    "root.pitch": -12,
    "hip.flex": 76,
    "hip.abd": 10,
    "hip.rot": 6,
    "knee.flex": 88,
    "ankle.dorsi": 0,
  },
  incline45: {
    "root.y": 0.51,
    "root.z": -0.02,
    "root.pitch": -45,
    "hip.flex": 52,
    "hip.abd": 14,
    "hip.rot": 6,
    "knee.flex": 92,
    "ankle.dorsi": 2,
  },
  incline30: {
    "root.y": 0.51,
    "root.z": -0.02,
    "root.pitch": -60,
    "hip.flex": 36,
    "hip.abd": 14,
    "hip.rot": 6,
    "knee.flex": 92,
    "ankle.dorsi": 2,
  },
  supineFlat: {
    "root.y": 0.545,
    "root.z": 0,
    "root.pitch": -80,
    "lumbar.flex": -10,
    "thoracic.flex": -6,
    "neck.flex": 8,
    "hip.flex": -4,
    "hip.abd": 16,
    "hip.rot": 6,
    "knee.flex": 88,
    "ankle.dorsi": 2,
  },
  supineFloor: {
    "root.y": 0.115,
    "root.z": 0,
    "root.pitch": -88,
    "hip.flex": 55,
    "hip.abd": 10,
    "knee.flex": 95,
    "ankle.dorsi": 10,
  },
  pronePlank: {
    "root.y": 0.36,
    "root.z": 0,
    "root.pitch": 82,
    "hip.flex": 4,
    "hip.abd": 5,
    "knee.flex": 4,
    "ankle.dorsi": 15,
    "toes.ext": 60,
  },
  kneeling: {
    "root.y": 0.5,
    "root.z": 0,
    "root.pitch": 0,
    "hip.flex": 2,
    "hip.abd": 6,
    "knee.flex": 92,
    "ankle.dorsi": -35,
  },
  hanging: {
    "root.y": 1.22,
    "root.z": 0,
    "root.pitch": 0,
    "hip.flex": 6,
    "hip.abd": 4,
    "knee.flex": 25,
    "shoulder.elev": 172,
    "shoulder.plane": 20,
    "elbow.flex": 4,
  },
};

/** Common resting collider penetration allowances for benches, seats, and pads. */
export const PAD_RESTING: Record<string, number> = {
  pelvis: 0.042,
  abdomen: 0.03,
  chest: 0.04,
  girdle: 0.04,
  neck: 0.02,
  head: 0.025,
  thigh_L: 0.045,
  thigh_R: 0.045,
  thighShaft_L: 0.045,
  thighShaft_R: 0.045,
  upperarm_L: 0.025,
  upperarm_R: 0.025,
  forearm_L: 0.025,
  forearm_R: 0.025,
  shank_L: 0.032,
  shank_R: 0.032,
};

/** Bilateral planted feet at `±stanceX` and `heelZ` on a horizontal surface `y` with `toeOutRad` outward angle. */
export function plantBothFeet(
  body: Body,
  stanceX: number,
  heelZ: number,
  toeOutRad = 0.2,
  surfaceY = 0,
  weight = 40,
): Goal[] {
  const out: Goal[] = [];
  for (const side of SIDES) {
    const s = sideSign(side);
    out.push(...plantFoot(body, side, new Vector3(s * stanceX, surfaceY, heelZ), toeOutRad, weight));
  }
  return out;
}

/** Pins sacrum, upperBack, and optionally occiput onto a tilted `PadSurface` (incline/decline/seated backrest). */
export function restBackOnPad(
  body: Body,
  back: PadSurface,
  options: {
    sacrumAlong?: number | null;
    upperBackAlong?: number;
    occiputAlong?: number | null;
    sink?: number;
    weight?: number;
  } = {},
): Goal[] {
  const {
    sacrumAlong = 0.08,
    upperBackAlong = 0.44,
    occiputAlong = 0.72,
    sink = 0.008,
    weight = 38,
  } = options;
  const origin = new Vector3(...back.origin);
  const normal = new Vector3(...back.normal);
  const goals: Goal[] = [
    restOnPlane(body, "upperBack", origin, normal, weight, sink),
    pin(body, "upperBack", () => pointOnPad(back, upperBackAlong, sink), weight * 0.4, "x"),
  ];
  if (sacrumAlong === null) {
    goals.push(restOnPlane(body, "sacrum", origin, normal, weight * 0.75, sink));
  } else {
    const sacrumPt = pointOnPad(back, sacrumAlong, sink);
    goals.push(pin(body, "sacrum", () => sacrumPt, weight));
  }
  if (occiputAlong !== null) {
    goals.push(
      restOnPlane(body, "occiput", origin, normal, weight * 0.6, sink),
      pin(body, "occiput", () => pointOnPad(back, occiputAlong, sink), weight * 0.3, "x"),
    );
  }
  return goals;
}

/** Plants the lifter's pelvis cleanly on a horizontal seat pad at `seatY`, centered at `(0, seatY, seatZ)`. */
export function sitOnSeat(
  body: Body,
  seatY: number,
  seatZ = 0,
  sink = 0.01,
  weight = 40,
): Goal[] {
  const target = new Vector3(0, seatY - sink, seatZ);
  return [pin(body, "pelvisBottom", () => target, weight)];
}


/**
 * Plants both feet flat on a tilted footplate (leg press, hack squat), heels `along` metres up the plate from its
 * origin and `stanceX` either side of the midline, toes turned out by `toeOutRad`.
 */
export function plantBothFeetOnPlate(
  body: Body,
  plate: PadSurface,
  stanceX: number,
  along: number,
  toeOutRad = 0.2,
  weight = 40,
  carry?: (frame: Frame, q: Float64Array) => Matrix4,
): Goal[] {
  return SIDES.flatMap((side) =>
    plantFootFlat(body, side, plate, pointOnPad(plate, along, 0, sideSign(side) * stanceX), toeOutRad, weight, 0, carry),
  );
}

/** Both hands braced flat `halfWidth` either side of `center` on a floor or pad, fingers along `fingers`. */
export function braceBothHands(
  body: Body,
  surface: PadSurface | number,
  center: Vector3,
  halfWidth: number,
  fingers: Vector3,
  weight = 40,
): Goal[] {
  return SIDES.flatMap((side) =>
    braceHandOnSurface(body, side, surface, center.clone().add(new Vector3(sideSign(side) * halfWidth, 0, 0)), fingers, weight),
  );
}

/** Plants both forefeet (toes/balls) with heels raised (for push-ups, planks, mountain climbers). */
export function plantBothToes(
  body: Body,
  stanceX: number,
  ballZ: number,
  surfaceY = 0,
  weight = 40,
): Goal[] {
  const out: Goal[] = [];
  for (const side of SIDES) {
    out.push(...plantToe(body, side, new Vector3(sideSign(side) * stanceX, surfaceY, ballZ), 0, weight));
  }
  return out;
}

/** A body-on-body contact: the goals that keep it touching and the brace that lets it carry load. */
export interface BodyBrace {
  goals: Goal[];
  brace: Brace;
  /** The finger pose for a hand laid flat on the body: put it in the plan's `grips` for that hand. */
  grip?: "open";
}

/**
 * One part of the body on another: `anchor` pressed on the skin anchor `on`. Spread `goals` into the plan's goals and
 * put `brace` in `support.braces`. `hold` is for a hand gripping (a wrist, the other hand), which can pull too.
 */
export function bodyBrace(
  body: Body,
  anchor: string,
  on: string,
  options: {
    kind?: "rest" | "hold";
    press?: number;
    weight?: number;
    slide?: boolean;
    at?: Vector3;
    /** For a palm: which way the fingers point, in the frame of the joint `on` rides. */
    fingers?: Vector3;
  } = {},
): BodyBrace {
  const { kind = "rest", fingers, ...touching } = options;
  const palm = /^palm_([LR])$/.exec(anchor)?.[1] as Side | undefined;
  // The palm anchor sits on the flat-hand contact plane, a little proud of the relaxed palm's skin.
  const goals = [touch(body, anchor, on, { press: palm ? 0 : undefined, ...touching })];
  if (!palm) return { goals, brace: { anchor, on, kind } };
  goals.push(palmFacing(body, palm, on, (touching.weight ?? 40) / 4, fingers));
  return { goals, brace: { anchor, on, kind }, grip: kind === "rest" ? "open" : undefined };
}

const other = (side: Side): Side => (side === "L" ? "R" : "L");

/** The back of the upper arm just above the elbow against the inside of the thigh: a concentration curl. */
export const elbowOnThigh = (body: Body, side: Side, thigh: Side = side, weight = 40) =>
  bodyBrace(body, `upperArmBackLow_${side}`, `thighInnerLow_${thigh}`, { weight });

/** A palm on the iliac crest: the hand on the hip. */
export const handOnHip = (body: Body, side: Side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, `iliac_${side}`, { weight, fingers: new Vector3(0, -0.4, 1) });

/** A palm on the front of the thigh above the knee, fingers down the thigh: a hand steadying itself on a knee. */
export const handOnThigh = (body: Body, side: Side, thigh: Side = side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, `thighFrontLow_${thigh}`, { weight, fingers: new Vector3(0, -1, 0) });

/** A palm on the top of the opposite shoulder. */
export const handOnShoulder = (body: Body, side: Side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, `shoulderTop_${other(side)}`, { weight, fingers: new Vector3(0, 0, -1) });

/** A palm on the back of the head, a little to its own side so both hands fit there. */
export const handBehindHead = (body: Body, side: Side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, "headBack", {
    weight,
    at: new Vector3(sideSign(side) * 0.035, 0, 0),
    fingers: new Vector3(-sideSign(side), 0.3, 0),
  });

/** Arms crossed on the chest: each palm on the opposite pectoral. */
export const armsCrossed = (body: Body, weight = 30): BodyBrace[] =>
  SIDES.map((side) =>
    bodyBrace(body, `palm_${side}`, `pec_${other(side)}`, { weight, fingers: new Vector3(-sideSign(side), 0.6, 0) }),
  );

/** A hand gripping the working arm to steady it, at one of that arm's skin anchors (`upperArmFront_R`, `forearmBack_R`). */
export const supportArm = (body: Body, side: Side, on: string, weight = 30) =>
  bodyBrace(body, `palm_${side}`, on, { kind: "hold", weight });

/** Hands clasped: `side`'s palm over the back of the other hand. */
export const clasp = (body: Body, side: Side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, `handBack_${other(side)}`, { kind: "hold", weight, fingers: new Vector3(0, -1, 0) });

/** Reusable form checks quoting catalog cues. */

export function checkFlatBack(cue: string, maxChangeDeg = 10): FormCheck {
  return {
    id: "flat-back",
    label: "Spine stays neutral",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) =>
          deg(
            Math.abs(a["lumbar.flex"] - context.angles[context.top]["lumbar.flex"]) +
              Math.abs(a["thoracic.flex"] - context.angles[context.top]["thoracic.flex"]),
          ),
        maxChangeDeg,
        "° of spinal flexion change",
      ),
  };
}

export function checkNeutralNeck(cue: string, maxDeg = 18): FormCheck {
  return {
    id: "neutral-neck",
    label: "Neck stays near neutral",
    cue,
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.abs(deg(a["neck.flex"])), maxDeg, "° from neutral"),
  };
}

export function checkJointRange(
  id: string,
  label: string,
  cue: string,
  angleKey: string,
  minDeltaDeg: number,
): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: ({ angles }) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const a of angles) {
        const d = deg(a[angleKey]);
        if (d < lo) lo = d;
        if (d > hi) hi = d;
      }
      const span = hi - lo;
      return {
        pass: span >= minDeltaDeg,
        measured: `${angleKey} moves ${span.toFixed(0)}° (${lo.toFixed(0)}° to ${hi.toFixed(0)}°)`,
      };
    },
  };
}

export function checkJointWithinAt(
  id: string,
  label: string,
  cue: string,
  angleKey: string,
  /** `start` is frame 0; `peak` is the end of the first movement phase, whichever of lockout or stretch that is. */
  phase: "start" | "peak",
  loDeg: number,
  hiDeg: number,
): FormCheck {
  const isStart = phase === "start";
  return {
    id,
    label,
    cue,
    evaluate: ({ angles, top, bottom }) => {
      const val = deg(angles[isStart ? top : bottom][angleKey]);
      return {
        pass: within(val, loDeg, hiDeg),
        measured: `${angleKey} is ${val.toFixed(0)}° at ${phase} (target ${loDeg}°–${hiDeg}°)`,
      };
    },
  };
}

export function checkAnchorTravel(
  id: string,
  label: string,
  cue: string,
  anchor: string,
  axis: "x" | "y" | "z",
  minTravelM: number,
): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: ({ body, frames }) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const f of frames) {
        const v = anchorPoint(body, f, anchor)[axis];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      const span = hi - lo;
      return {
        pass: span >= minTravelM,
        measured: `${anchor} moves ${(span * 100).toFixed(1)} cm along ${axis.toUpperCase()}`,
      };
    },
  };
}

export function checkFeetPlanted(cue: string, sides: Side[] = SIDES, surfaceY = 0): FormCheck {
  return {
    id: "feet-planted",
    label: "Feet stay planted",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame: Frame) =>
          Math.max(
            ...sides.flatMap((side) => [
              Math.abs(anchorPoint(context.body, frame, `heel_${side}`).y - surfaceY),
              Math.abs(anchorPoint(context.body, frame, `ballIn_${side}`).y - surfaceY),
            ]),
          ) * 1000,
        12,
        " mm off surface",
      ),
  };
}
