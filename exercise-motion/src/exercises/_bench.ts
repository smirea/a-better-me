import { Vector3 } from "three";
import { anchorPoint, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { compileParts, pointOnPad, type PadSurface, type Part } from "../equipment";
import type { FormCheck, RequiredContact } from "../exercise";
import { capsulesInWorld, newCapsules, obstaclePenetration, pin, restOnPlane, within, type Goal } from "../solver";
import { plantBothFeet } from "../postures";
import { solesOnFloor } from "./_dumbbells";

const BENCH = "adjustable-bench";

export interface BenchSeat {
  seat: PadSurface;
  back: PadSurface;
  /** How far up the seat from its hinge end the sit bones rest, in metres. */
  seatAlong: number;
  /** Heels this far either side of the midline, and this far in front of the seat's hinge end. */
  stanceX: number;
  heelZ: number;
  /** Whether the head rests on the pad too ("the back of your head in contact with the bench"). */
  head: boolean;
  /**
   * Lying flat, the sit bones point down the bench, so the sacrum placed `seatAlong` down the back pad locates the
   * lifter instead.
   */
  flat?: boolean;
}

/** Sit bones on the seat, sacrum, upper back and (optionally) the back of the head on the back pad, feet flat. */
export function lieOnBench(body: Body, b: BenchSeat): Goal[] {
  const backOrigin = new Vector3(...b.back.origin);
  const backNormal = new Vector3(...b.back.normal);
  const seatPoint = b.flat ? pointOnPad(b.back, b.seatAlong, 0.01) : pointOnPad(b.seat, b.seatAlong, 0.01);
  return [
    b.flat ? pin(body, "sacrum", () => seatPoint, 300) : pin(body, "pelvisBottom", () => seatPoint, 300),
    ...(b.flat ? [] : [restOnPlane(body, "sacrum", backOrigin, backNormal, 200, 0.01)]),
    restOnPlane(body, "upperBack", backOrigin, backNormal, 300, 0.01),
    ...(b.head ? [restOnPlane(body, "occiput", backOrigin, backNormal, 150, 0.006)] : []),
    ...plantBothFeet(body, b.stanceX, b.heelZ, 0.15, 0, 140),
    // The thighs rest on the seat rather than sinking into its front edge.
    ...(b.flat ? [] : (["L", "R"] as const)).map((side) =>
      within(({ frame }) => offPad(body, frame, b.seat, `thighBack_${side}`), -0.012, 0.06, 300),
    ),
  ];
}

export function benchContacts(b: Pick<BenchSeat, "head" | "flat">): RequiredContact[] {
  return [
    b.flat
      ? { label: "Sacrum", anchor: "sacrum", part: `${BENCH}.back_pad` }
      : { label: "Seat", anchor: "pelvisBottom", part: `${BENCH}.seat_pad` },
    { label: "Upper back", anchor: "upperBack", part: `${BENCH}.back_pad` },
    ...(b.head ? [{ label: "Back of the head", anchor: "occiput", part: `${BENCH}.back_pad` }] : []),
    ...solesOnFloor(),
  ];
}

/** How far an anchor sits off a pad's face, in metres; negative is into it. */
export function offPad(body: Body, frame: Frame, pad: PadSurface, anchor: string): number {
  const p = anchorPoint(body, frame, anchor);
  return (p.x - pad.origin[0]) * pad.normal[0] + (p.y - pad.origin[1]) * pad.normal[1] + (p.z - pad.origin[2]) * pad.normal[2];
}

/** The rest of the body stays on the bench: buttocks, upper back and head within a soft-tissue press of its pads. */
export function stayOnBenchCheck(cue: string, b: Pick<BenchSeat, "seat" | "back" | "head" | "flat">): FormCheck {
  return {
    id: "on-bench",
    label: "Buttocks, back and head stay on the bench",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => {
          const { body } = context;
          const gaps = [
            offPad(body, frame, b.back, "upperBack"),
            b.flat ? offPad(body, frame, b.back, "sacrum") : offPad(body, frame, b.seat, "pelvisBottom"),
          ];
          if (b.head) gaps.push(offPad(body, frame, b.back, "occiput"));
          return Math.max(...gaps.map(Math.abs)) * 100;
        },
        2,
        " cm off the pads",
      ),
  };
}

/**
 * Keeps the upper arms out of a pad, to the depth QA allows. The solve's equipment collision is soft, and with the
 * shoulder blades pulled back the backs of the shoulders sank a centimetre into the backrest's edges as the elbows
 * passed it; the pad is 29 cm wide, so the arms pass beside it rather than over it.
 */
export function upperArmsOffPad(body: Body, equipment: Part[], partId: string, weight: number): Goal {
  const shapes = compileParts(equipment.filter((p) => p.id === partId));
  if (!shapes.length) throw new Error(`upperArmsOffPad: no equipment part ${partId}`);
  const ids = ["upperarm_L", "upperarm_R"];
  if (ids.some((id) => body.colliderIndex[id] === undefined)) throw new Error("upperArmsOffPad: no upper arm colliders");
  // The shoulder's cap is kept off the body only: it presses into the pad as the upper back does.
  const arms = body.colliders.flatMap((c, i) => (!c.collides && (ids.includes(c.id) || (c.contactAs && ids.includes(c.contactAs))) ? [i] : []));
  const capsules = newCapsules(body);
  return ({ frame, push }) => {
    capsulesInWorld(body, frame, capsules);
    for (const i of arms)
      for (const shape of shapes) push(weight * Math.max(0, obstaclePenetration(body, capsules, i, shape) - body.colliders[i].slack));
  };
}
