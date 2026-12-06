import { Quaternion, Vector3 } from "three";
import { anchorPoint, fk, makePose, otherSide, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { Contact, FormCheck, LoadAttachment, RequiredContact, Touch, WaypointSpec } from "../exercise";
import { holdGrasp } from "../grasp";
import { padOnLimb, restOnPad, type SkinPoint } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, standingCalfMachine, standingCalfPlateMachine } from "../machines";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, pin, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export interface StandingCalfConfig {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  plates: boolean;
  /** The one foot on the block in a single-leg rep; the other hangs behind it, knee bent. */
  working?: Side;
  /**
   * An accentuated-eccentric rep: both feet raise the heels, and this foot alone lowers them while the other lifts off
   * the block at the top and lands back on it at the stretch.
   */
  eccentric?: Side;
}

/** Balls of the feet this far either side of the midline: hip width. One foot alone stands under the body. */
const STANCE_X = 0.1;
const SINGLE_X = 0.05;
const TOE_OUT = 0.12;

/**
 * The trap and deltoid skin the yoke bears on, 2 cm above `shoulderTop` (which sits inside it). The pads are drawn
 * 0.09 m wide about x ±0.16.
 */
const shoulderSkin = (side: Side): SkinPoint => ({ joint: "thoracic", local: [sideSign(side) * 0.16, 0.33, 0.01] });

/** How far the trunk tilts off vertical, in degrees, either way. */
export function trunkTilt(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, up.y)));
}

/**
 * Stands a foot with its toe joint over the block's edge and the toes flat on the block, at `ball` under the joint,
 * so the heel rises and drops as the foot rolls about the metatarsal heads. `plantFootOnEdge` pins the sole under
 * them instead, which lifts as the heel rises.
 */
export function rollOverEdge(body: Body, side: Side, ball: Vector3, yaw: number, weight: number): Goal[] {
  const rest = fk(body, makePose(body, {}));
  const sole = anchorPoint(body, rest, `forefoot_${side}`);
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), sideSign(side) * yaw);
  const place = (at: Vector3) => at.clone().sub(sole).applyQuaternion(turn).add(ball);
  const joint = place(rest.pos[body.index[`toes_${side}`]]);
  const toe = place(anchorPoint(body, rest, `toe_${side}`));
  const tip = place(anchorPoint(body, rest, `toeTip_${side}`));
  return [pin(body, `toes_${side}`, () => joint, weight), pin(body, `toe_${side}`, () => toe, weight * 0.6), pin(body, `toeTip_${side}`, () => tip, weight * 0.6)];
}

const cues = {
  upright: "Straighten your knees to stand fully upright and receive the weight from the machine.",
  trunk: "Push through the balls of your feet to raise your heels fully upward while keeping your knees straight and your trunk upright.",
  stretch: "Strive to lower your heels as far as you can below the balls of your feet to stretch your calves and train them most effectively.",
  raise: "Once you have lifted your heels as high upward as your ankle mobility permits, you have finished the lifting phase.",
  still: "While you lift your body upward through ankle motion, the rest of your body should remain stationary throughout the exercise.",
  balls: "Throughout the set, keep the balls of your feet firmly planted on the step.",
  shoulders: "position the balls of your feet onto the foot plate with your heels hanging off the edge while your shoulders are snugly resting under the shoulder pads.",
  lower: "Reverse the movement in a controlled manner by allowing your heels to descend toward the ground through the full range of motion your calf flexibility permits.",
  freeFoot: "Keep this foot in this position off the step throughout the set while you keep the front half of your working leg’s foot on the step.",
  liftOff: "Mildly bend one knee, and lift that side’s foot off the foot plate while keeping your other foot firmly planted on the foot plate.",
  oneFoot: "Continue keeping your free leg’s foot not in contact with the foot plate while maintaining a straight knee position with your working leg.",
  lowerOne: "In a controlled manner, allow your working side’s heel to descend toward the ground through the full range of motion your calf flexibility permits.",
  return: "Once you have fully lowered your working leg’s heel, return your free leg’s foot to the foot plate to have both feet symmetrically on the foot plate.",
};

const BALL = ["ballIn", "ballOut", "forefoot", "toe"] as const;
const ballContact = (side: Side): Contact => ({ kind: "rest", anchors: BALL.map((p) => `${p}_${side}`) });

/** Labels of the accentuated-eccentric rep's parts, which its checks find the parts by. */
const PART = { raise: "Raise", lower: "Lower on one foot", back: "Free foot back" } as const;

/** How long the part with `label` plays, in seconds. */
function partSeconds(sequence: { phases: { label?: string; from: number; to: number }[]; fps: number }, label: string) {
  const phase = sequence.phases.find((p) => p.label === label);
  if (!phase) throw new Error(`no part labelled "${label}"`);
  return (phase.to - phase.from + 1) / sequence.fps;
}

/**
 * `feet` raise the heels and are read at the stretch and the top; `planted` stay on the block every frame (the working
 * foot of an accentuated-eccentric rep, whose other foot lifts off for the lowering).
 */
function checks(feet: Side[], planted: Side[], blockTop: number, yokeY: (body: Body, frame: Frame) => number): FormCheck[] {
  const keys = (joint: string, sides = feet) => sides.map((s) => `${joint}_${s}.${joint === "knee" ? "flex" : joint === "hip" ? "flex" : "dorsi"}`);
  const out: FormCheck[] = [
    {
      id: "upright",
      label: "Knees straight under the yoke",
      cue: cues.upright,
      evaluate: (context) => everyFrame(context, (_, a) => Math.max(...keys("knee", planted).map((k) => deg(a[k]))), 6, "° of knee bend"),
    },
    {
      id: "trunk-upright",
      label: "Trunk stays upright",
      cue: cues.trunk,
      evaluate: (context) => everyFrame(context, (frame) => trunkTilt(context.body, frame), 8, "° of trunk tilt"),
    },
    {
      id: "stretch",
      label: "Heels drop below the block",
      cue: cues.stretch,
      evaluate: ({ body, frames, angles, top }) => {
        const drop = Math.min(...feet.map((s) => blockTop - anchorPoint(body, frames[top], `heel_${s}`).y)) * 100;
        const dorsi = Math.min(...keys("ankle").map((k) => deg(angles[top][k])));
        return { pass: drop >= 5.5 && dorsi >= 18, measured: `heels ${drop.toFixed(1)} cm below the block, ankles ${dorsi.toFixed(0)}° dorsiflexed` };
      },
    },
    {
      id: "full-raise",
      label: "Heels rise through the ankles' range",
      cue: cues.raise,
      evaluate: ({ angles, bottom }) => {
        const plantar = -Math.max(...keys("ankle").map((k) => deg(angles[bottom][k])));
        return { pass: plantar >= 34, measured: `ankles plantarflex ${plantar.toFixed(0)}° at the top` };
      },
    },
    {
      id: "body-rise",
      label: "The body rises with the yoke",
      cue: cues.raise,
      evaluate: ({ body, frames, top, bottom }) => {
        const rise = Math.min(...feet.map((s) => frames[bottom].pos[body.index[`ankle_${s}`]].y - frames[top].pos[body.index[`ankle_${s}`]].y)) * 100;
        return { pass: rise >= 11, measured: `ankles rise ${rise.toFixed(1)} cm` };
      },
    },
    {
      id: "still-body",
      label: "Only the ankles move",
      cue: cues.still,
      evaluate: ({ angles, top, bottom }) => {
        const change = Math.max(...[...keys("hip"), ...keys("knee")].map((k) => Math.abs(deg(angles[bottom][k]) - deg(angles[top][k]))));
        return { pass: change <= 5, measured: `hips and knees change ${change.toFixed(1)}° bottom to top` };
      },
    },
    {
      id: "balls-on-block",
      label: "Balls of the feet stay on the block",
      cue: cues.balls,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...planted.flatMap((s) => ["forefoot", "toe"].map((a) => Math.abs(anchorPoint(context.body, frame, `${a}_${s}`).y - blockTop)))) * 1000,
          15,
          " mm off the block",
        ),
    },
    {
      id: "shoulders-on-yoke",
      label: "Shoulders stay under the pads",
      cue: cues.shoulders,
      evaluate: (context) => everyFrame(context, (frame) => yokeY(context.body, frame) * 1000, 20, " mm between the shoulders and the pads"),
    },
  ];
  return out;
}

/** The accentuated-eccentric rep's own checks: the free foot leaves for the lowering only, and the parts' timing. */
function eccentricChecks(working: Side, blockTop: number): FormCheck[] {
  const free = otherSide(working);
  return [
    {
      id: "free-foot-off",
      label: "The free foot stays off the plate through the lowering",
      cue: cues.oneFoot,
      evaluate: ({ body, frames, sequence }) => {
        const phase = sequence.phases.find((p) => p.label === PART.lower)!;
        const clearance = frames
          .slice(phase.from, phase.to + 1)
          .map((frame) => Math.min(...["heel", "toe", "forefoot", "toeTip"].map((a) => anchorPoint(body, frame, `${a}_${free}`).y)) - blockTop);
        // It leaves the plate as the lowering starts: up within a second, and not back down until the lowering ends.
        const up = clearance.findIndex((clear) => clear >= 0.01);
        if (up < 0 || up > sequence.fps) return { pass: false, measured: `the free foot is not 1 cm clear of the plate within a second of the lowering's start` };
        const clear = Math.min(...clearance.slice(up));
        return {
          pass: clear >= 0.01,
          measured: `the free foot is up ${(up / sequence.fps).toFixed(1)} s into the lowering and then clears the plate by ${(clear * 100).toFixed(1)} cm or more`,
        };
      },
    },
    {
      id: "symmetric-return",
      label: "Both feet back on the plate at the stretch",
      cue: cues.return,
      evaluate: ({ body, frames, top }) => {
        const gap = Math.max(...["forefoot", "toe"].map((a) => Math.abs(anchorPoint(body, frames[top], `${a}_${free}`).y - blockTop))) * 1000;
        return { pass: gap <= 15, measured: `the free foot's ball ${gap.toFixed(0)} mm off the plate at the stretch` };
      },
    },
    {
      id: "controlled-lowering",
      label: "Raised on two feet, lowered on one under control",
      cue: cues.lowerOne,
      evaluate: ({ sequence }) => {
        const up = partSeconds(sequence, PART.raise);
        const down = partSeconds(sequence, PART.lower);
        return { pass: up >= 1 && up <= 2 && down >= up && down >= 1.5, measured: `raises in ${up.toFixed(1)} s, lowers in ${down.toFixed(1)} s` };
      },
    },
  ];
}

/**
 * A standing calf raise under the shoulder yoke: both feet, one with the other lifted behind it, or both up and one
 * down (`eccentric`).
 */
export function standingCalfRaise(config: StandingCalfConfig) {
  if (config.working && config.eccentric) throw new Error(`${config.id}: a single-leg rep has no second foot to raise with`);
  const factory = config.plates ? standingCalfPlateMachine : standingCalfMachine;
  const still = factory();
  const id = still.id;
  const block = still.footplates!.block.surface;
  const blockTop = block.origin[1];
  const pivot = still.pivots!.lever;
  const feet: Side[] = config.working ? [config.working] : SIDES;
  const free = config.working ? (config.working === "L" ? "R" : "L") : null;
  // The feet on the block all rep, and the one an accentuated-eccentric rep lifts off for its lowering.
  const planted: Side[] = config.eccentric ? [config.eccentric] : feet;
  const lifted = config.eccentric ? otherSide(config.eccentric) : null;
  // The yoke rests on whichever shoulder pushes it higher; on a level lifter both do.
  const follow = (body: Body) => SIDES.map((side) => padOnLimb(body, still, `yoke_${side}`, "raiseDeg", shoulderSkin(side)));
  // How far the shoulder skin sits below its pad, worse side: 0 in contact.
  const gapToYoke = (machineAt: (frame: Frame) => ReturnType<typeof still.at>) => (body: Body, frame: Frame) => {
    const m = machineAt(frame);
    return Math.max(
      ...SIDES.map((side) => {
        const skin = new Vector3(...shoulderSkin(side).local).applyQuaternion(frame.rot[body.index.thoracic]).add(frame.pos[body.index.thoracic]);
        return Math.max(0, m.surfaces![`yoke_${side}`].origin[1] - skin.y - 0.008);
      }),
    );
  };
  const raiseAt = (body: Body) => {
    const f = follow(body);
    return (frame: Frame) => Math.max(...f.map((read) => read(frame)));
  };
  const horn = config.plates ? machineSpec(id).anchors.points!.horn_L : null;
  // Where the load's anchor sits on the yoke at bind, for the plates' moment: the pads' underside over the shoulders.
  const yokeBind: Vec3 = [0, still.surfaces!.yoke_L.origin[1] - 0.02, still.surfaces!.yoke_L.origin[2]];

  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.loadKg,
    loadUnit: config.working ? "perSide" : "total",
    laterality: config.working || config.eccentric ? "unilateral" : "bilateral",
    machines: (body) => {
      const raise = raiseAt(body);
      return factory({ drive: (frame) => ({ raiseDeg: raise(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as ReturnType<typeof standingCalfMachine>;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const raise = raiseAt(body);
      const yokeGap = gapToYoke((frame) => still.at({ raiseDeg: raise(frame) }));
      const plates = config.plates ? hornPlates(machine, config.loadKg / 2) : null;
      const arms = { "shoulder.elev": 30, "shoulder.plane": 60, "shoulder.twist": 0, "elbow.flex": 130, "forearm.pron": 0 };
      const bottom: Record<string, number> = {
        "root.y": blockTop + 0.88,
        "root.z": 0.02,
        "root.pitch": 4,
        "hip.flex": 0,
        "hip.abd": 3,
        "hip.rot": 6,
        "knee.flex": 2,
        "ankle.dorsi": 22,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        ...arms,
      };
      if (free) Object.assign(bottom, { [`hip_${free}.flex`]: 5, [`knee_${free}.flex`]: 60, [`ankle_${free}.dorsi`]: -15 });
      const top = { ...bottom, "root.y": blockTop + 1.01, "root.z": 0.04, "root.pitch": 0, "ankle.dorsi": -38, "toes.ext": 40 };
      if (free) Object.assign(top, { [`ankle_${free}.dorsi`]: -15 });
      // Pin: the stack resists with a constant moment, the arm falling back by turning against its raise. Plates: their
      // moment about the axle, which the horn's reach (0.98 m against the pads' 0.61 m) makes 1.6 times their weight.
      // One push through the shoulder girdle, centred, so the rails' fore-and-aft push (which the load analysis puts on
      // the first load's anchor) acts on the midline rather than twisting the trunk through one shoulder.
      const loads: LoadAttachment[] = [
        {
          anchor: "traps",
          share: 1,
          grip: "rest",
          lever: horn
            ? { pivot: pivot.origin, axis: pivot.axis, horn: { at: horn.pos as Vec3, handle: yokeBind } }
            : { pivot: pivot.origin, axis: pivot.axis.map((v) => -v) as Vec3 },
        },
      ];
      const ball = (side: Side) =>
        new Vector3(config.working ? sideSign(side) * SINGLE_X : sideSign(side) * STANCE_X, blockTop, block.origin[2] - 0.11);
      const onBlock = (side: Side): RequiredContact[] =>
        (["forefoot", "toe"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: `${id}.block` }));
      const stretched = (sides: Side[]) =>
        sides.flatMap((side) => [
          angleWithin(body, `ankle_${side}.dorsi`, 20, 24, 80),
          within(({ frame }) => blockTop - anchorPoint(body, frame, `heel_${side}`).y, 0.06, 0.08, 400),
        ]);
      const raised = (sides: Side[]) => sides.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -40, -36, 80));
      const eccentric = lifted ? accentuated(config.eccentric!, lifted) : null;
      function accentuated(working: Side, up: Side) {
        const touch: Touch = {
          name: `${up === "L" ? "left" : "right"} foot on the plate`,
          goals: rollOverEdge(body, up, ball(up), TOE_OUT, 200),
          contacts: [ballContact(up)],
          required: onBlock(up),
          lift: 0.05,
        };
        // With the working heel all the way down, a knee bent 25° left the free foot 3 cm inside the plate: it lifts
        // clear behind the working ankle as the single-leg rep holds it, and the timeline keeps it there all the
        // lowering (`Touch`, a limb a key poses in the air).
        const oneFoot = { ...bottom, [`knee_${up}.flex`]: 50, [`hip_${up}.flex`]: 5, [`ankle_${up}.dorsi`]: -10 };
        const clear = [
          angleWithin(body, `knee_${up}.flex`, 40, 60, 60),
          within(({ frame }) => Math.min(...["heel", "toe", "forefoot", "toeTip"].map((a) => anchorPoint(body, frame, `${a}_${up}`).y)) - blockTop, 0.03, Infinity, 300),
        ];
        // A cycle from the stretch: up on two feet, down on one, then the free foot back. Key 1 is the top, the peak.
        const waypoints: WaypointSpec[] = [
          { hints: bottom, touching: [touch.name], goals: stretched(SIDES), duration: 0.6, hold: 0.4, label: PART.back },
          {
            hints: top,
            touching: [touch.name],
            goals: raised(SIDES),
            // Both feet push the heels up alike, the free leg's knee as straight as the working one's.
            along: [mirrored(body, 40), ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 0, 3, 80))],
            duration: 1.5,
            hold: 0.2,
            label: PART.raise,
          },
          { hints: oneFoot, touching: [], goals: [...stretched([working]), ...clear], duration: 3, hold: 0.3, side: working, label: PART.lower },
        ];
        return { touch, waypoints };
      }
      return {
        hints: { start: bottom, end: top },
        ...(eccentric ? { waypoints: eccentric.waypoints, touches: [eccentric.touch] } : {}),
        goals: [
          ...planted.flatMap((side) => [
            ...rollOverEdge(body, side, ball(side), TOE_OUT, 200),
            angleWithin(body, `knee_${side}.flex`, 0, 3, 80),
            angleWithin(body, `ankle_${side}.inv`, -3, 3, 40),
            angleWithin(body, `hip_${side}.flex`, -2, 4, 60),
          ]),
          ...SIDES.flatMap((side) => restOnPad(body, machine, `yoke_${side}`, ctx.live, shoulderSkin(side), { along: [-0.06, 0.06], lateral: [-0.03, 0.03], weight: 120 })),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 300 })),
          ...(lifted
            ? [
                // "Mildly bend one knee, and lift that side's foot off the foot plate": the free leg hangs under its hip.
                angleWithin(body, `ankle_${lifted}.inv`, -3, 3, 40),
                angleWithin(body, `hip_${lifted}.flex`, -2, 10, 60),
                angleWithin(body, `hip_${lifted}.abd`, 0, 8, 60),
                angleWithin(body, `hip_${lifted}.rot`, -5, 8, 40),
                keepApart(body, [
                  [`foot_${lifted}`, `foot_${config.eccentric}`],
                  [`shank_${lifted}`, `shank_${config.eccentric}`],
                ]),
                ...["lumbar.bend", "thoracic.bend", "lumbar.twist", "thoracic.twist"].map((key) => angleWithin(body, key, -3, 3, 60)),
                ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -6, 6, 60)),
              ]
            : free
            ? [
                // "lift your other foot off the step by bending that knee": the foot hangs behind the working ankle.
                angleWithin(body, `knee_${free}.flex`, 50, 70, 60),
                angleWithin(body, `hip_${free}.flex`, 0, 10, 60),
                angleWithin(body, `ankle_${free}.dorsi`, -25, 0, 40),
                angleWithin(body, `hip_${free}.abd`, 2, 8, 60),
                angleWithin(body, `hip_${free}.rot`, -5, 5, 40),
                keepApart(body, [
                  [`foot_${free}`, `shank_${config.working}`],
                  [`shank_${free}`, `shank_${config.working}`],
                  [`thighShaft_${free}`, `thighShaft_${config.working}`],
                  [`shank_${free}`, `thighShaft_${config.working}`],
                ]),
                // Standing on one leg the trunk stays square and upright over it, held by the hands on the yoke.
                ...["lumbar.bend", "thoracic.bend", "lumbar.twist", "thoracic.twist"].map((key) => angleWithin(body, key, -3, 3, 60)),
                // Without the other side to mirror, the shoulder girdles would take up the yoke's tilt under the hands.
                ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -6, 6, 60)),
              ]
            : [mirrored(body, 40)]),
          within(({ frame }) => trunkTilt(body, frame), 0, 7, 60),
          keepApart(body, [["upperarm_L", "chest"], ["upperarm_R", "chest"]]),
          lockAngle(body, "lumbar.flex", 0, 30),
          lockAngle(body, "thoracic.flex", 0, 30),
          // The head looks ahead between the pads; least effort would let it hang.
          angleWithin(body, "neck.flex", -5, 5, 60),
          angleWithin(body, "neck.twist", -5, 5, 60),
          angleWithin(body, "neck.bend", -5, 5, 60),
        ],
        effort: true,
        // "The ankle joints, hips and shoulders rise 0.12–0.13 m straight up, carrying the yoke" (g19): the yoke's arc
        // is near vertical over the shoulders. "The rest of your body should remain stationary": the trunk keeps its lean.
        steady: [
          (frame: Frame) => (anchorPoint(body, frame, "shoulderTop_L").z + anchorPoint(body, frame, "shoulderTop_R").z) / 2,
          (frame: Frame) => trunkTilt(body, frame),
        ],
        keyGoals: { start: stretched(feet), end: raised(feet) },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => anchorPoint(body, frame, `heel_${planted[0]}`).y,
        ground: `forefoot_${planted[0]}`,
        props: plates?.props ?? [],
        propState: plates?.states ?? (() => []),
        grasps,
        loads,
        // The solver sees the yoke where it rests at the stretch; the drive carries it up with the shoulders, so it must
        // not stop them rising. The drawn-mesh check still measures the yoke where the drive puts it.
        contacts: <Record<string, Record<string, number>>>{
          [`${id}.yoke_pad_`]: { girdle: 0.2, chest: 0.2, upperarm_L: 0.2, upperarm_R: 0.2 },
          [`${id}.grip_`]: { hand_L: 0.2, hand_R: 0.2, forearm_L: 0.2, forearm_R: 0.2 },
        },
        support: {
          kind: "standing",
          feet: planted,
          contacts: planted.map(ballContact),
          // The yoke presses the shoulder girdle down; the pads carry it there rather than the traps holding it up.
          passive: ["clavicle"],
          // The lever's axle takes the push along the arm, which the pads pass to the shoulders by friction: the lifter
          // stands plumb under the yoke with his weight behind the balls of his feet, as on the real machine, where
          // balancing over them with the heels 6 cm down would need 28° of dorsiflexion.
          rail: true,
          leanOnRails: true,
        },
        required: planted.flatMap(onBlock),
        checks: [
          ...checks(feet, planted, blockTop, yokeGap),
          ...(config.eccentric ? eccentricChecks(config.eccentric, blockTop) : [checkControlledLowering(cues.lower, "toEnd")]),
          ...(free
            ? [
                {
                  id: "free-foot",
                  label: "The free foot stays off the step",
                  cue: cues.freeFoot,
                  evaluate: ({ body, frames }) => {
                    const clear = Math.min(...frames.flatMap((frame) => ["heel", "toe", "forefoot"].map((a) => anchorPoint(body, frame, `${a}_${free}`).y))) - blockTop;
                    return { pass: clear >= 0.03, measured: `the free foot stays ${(clear * 100).toFixed(1)} cm or more above the step` };
                  },
                } satisfies FormCheck,
              ]
            : []),
        ],
        phaseLabels: ["Raise", "Top", "Lower", "Stretch"],
        cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 5 },
      };
    },
  });
}
