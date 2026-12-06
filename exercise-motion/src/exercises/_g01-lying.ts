import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import type { Contact, RequiredContact } from "../exercise";
import { keepAbove, restOnPlane, within, type Goal } from "../solver";

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();

/** A skin anchor resting on the floor, pressed `sink` in: the flesh there gives about that much. */
export const onFloor = (body: Body, anchor: string, weight = 40, sink = 0.004): Goal => restOnPlane(body, anchor, FLOOR, UP, weight, sink);

/**
 * Left and right `joint` mirrored about `about`'s frame: a pelvis or chest turned a degree or two puts level limbs on
 * different paths, and the gate compares the legs in the pelvis's frame and the arms in the chest's.
 */
export const mirroredAbout = (body: Body, about: "pelvis" | "thoracic", joints: string[]): Goal[] =>
  joints.flatMap((joint) =>
    [0, 1, 2].map((axis) =>
      within(
        ({ frame }) => {
          const unturn = frame.rot[body.index[about]].clone().invert();
          const [l, r] = SIDES.map((side) =>
            frame.pos[body.index[`${joint}_${side}`]].clone().sub(frame.pos[body.index[about]]).applyQuaternion(unturn).getComponent(axis),
          );
          return axis === 0 ? l + r : l - r;
        },
        -0.008,
        0.008,
        200,
      ),
    ),
  );

/**
 * The spine's and the neck's rotations kept within a turn's fraction. A ball joint's rotation vector has no end, and the
 * angle reads that windows hold repeat every whole turn: a solve step carried the neck's through some forty turns,
 * the same posture at the key, and the path between keys spun the head round.
 */
export const unwound = (body: Body, joints = ["lumbar", "thoracic", "neck"], weight = 100): Goal[] =>
  joints.map((name) => {
    const d = body.joints[body.index[name]].dofStart;
    return ({ q, push }) => push(weight * Math.max(0, Math.hypot(q[d], q[d + 1], q[d + 2]) - 1.2));
  });

/** The lowest of some anchors, in metres above the floor. */
export const lowest = (body: Body, frame: Frame, anchors: string[]) => Math.min(...anchors.map((a) => anchorPoint(body, frame, a).y));

export const HAND = ["fingertips", "knuckles", "palm", "palmHeel", "handBack", "fistKnuckles"];
export const FOOT = ["heel", "heelBack", "ballIn", "ballOut", "toe", "toeTip", "toesTop", "forefootTop"];
export const hand = (side: Side) => HAND.map((a) => `${a}_${side}`);
export const foot = (side: Side) => FOOT.map((a) => `${a}_${side}`);

/**
 * How high each anchor of a back on the floor sits, in metres: the skin probes round it stop on the floor first, the
 * buttocks' some 5 to 10 mm under their anchors and the upper back's and the neck base's about 1 cm over the blades' and the skull's. Pulled to one depth, the
 * anchors fought the probes and the spine bent sideways to share out the miss.
 */
const BACK_REST: Record<string, [number, number]> = {
  blade_L: [-0.008, 0.006],
  blade_R: [-0.008, 0.006],
  glute_L: [-0.004, 0.007],
  glute_R: [-0.004, 0.007],
  skullBack: [-0.004, 0.008],
};

/**
 * The trunk lying on the floor, head toward -Z: both shoulder blades, both buttocks and the back of the skull, each
 * its own surface so the floor can push on each but not twist the trunk through them.
 */
export function backOnFloor(body: Body, options: { head?: boolean; pelvis?: boolean } = {}) {
  const surfaces = [["blade_L", "blade_R"], ...(options.pelvis === false ? [] : [["glute_L", "glute_R"]]), ...(options.head === false ? [] : [["skullBack"]])];
  const contacts: Contact[] = surfaces.map((anchors) => ({ kind: "rest", anchors }));
  const required: RequiredContact[] = surfaces.flat().map((anchor) => ({ label: anchor, anchor, surfaceY: 0 }));
  // Weighed above the probes of the arms and the neck base, which press the upper back up off the floor.
  const goals = surfaces.flat().map((anchor) => within(({ frame }) => anchorPoint(body, frame, anchor).y, ...BACK_REST[anchor], anchor === "skullBack" ? 150 : 400));
  return { contacts, required, goals };
}

const ARM = ["upperArmFront", "upperArmBack", "upperArmOuter", "upperArmInner", "upperArmBackLow", "elbowTip", "elbowCrook", "forearmMid", "forearmProx", "forearmFront", "forearmBack"];
const arm = (side: Side) => ARM.map((a) => `${a}_${side}`);

/** Feet, hands and arms kept out of the floor wherever they travel. */
export const clearOfFloor = (body: Body, sides: Side[] = SIDES) =>
  sides.flatMap((side) => [...hand(side), ...foot(side), ...arm(side)].map((anchor) => keepAbove(body, anchor, 0.004, 60)));
