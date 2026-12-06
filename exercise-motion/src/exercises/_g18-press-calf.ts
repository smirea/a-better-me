import { Quaternion, Vector3, type Matrix4 } from "three";
import { anchorPoint, fk, makePose, sideSign, type Body, type Frame, type Side } from "../body";
import { pointOnPad, type PadSurface } from "../equipment";
import { footContact, TOES_ONLY, type FormCheck, type RequiredContact, type Tempo } from "../exercise";
import { carried, type LiveProps } from "../grasp";
import { legPress45Machine } from "../machines";
import { deg } from "../math";
import { checkFlatBack, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, pin, plantFootFlat, type Goal } from "../solver";
import { ARMS as ARMS_45, restingLegOn45, SEAT_45_REQUIRED, SEATED_45, seatOn45 } from "./_g18-leg-press-45";
import { otherSide, sideName, workingSides, type PressFeet } from "./_g18-press-common";
import { ARMS as ARMS_PIN, rig, seatedOn, seatOnPress, seatRequired } from "./_g18-seated-leg-press";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Stands the ball of a foot on a footplate just above its lower edge, toes flat up the plate and the heel hanging off
 * below it, so the foot rolls about the metatarsal heads as the ankle moves; it rides the sled through `carry`. The toe
 * joint and both toe points hold where the foot's rest layout puts them with the sole under the toe joint at `along`.
 */
export function ballOnPlateEdge(
  body: Body,
  side: Side,
  plate: PadSurface,
  lateral: number,
  along: number,
  yaw: number,
  carry: (frame: Frame, q: Float64Array) => Matrix4,
  weight = 200,
): Goal[] {
  const rest = fk(body, makePose(body, {}));
  const sole = anchorPoint(body, rest, `forefoot_${side}`);
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), sideSign(side) * yaw);
  const left = new Vector3(...(plate.left ?? [1, 0, 0]));
  const normal = new Vector3(...plate.normal);
  const up = new Vector3(...plate.up);
  const ball = pointOnPad(plate, along, 0, lateral);
  const place = (p: Vector3) => {
    const r = p.clone().sub(sole).applyQuaternion(turn);
    return ball.clone().addScaledVector(left, r.x).addScaledVector(normal, r.y).addScaledVector(up, r.z);
  };
  const targets: [string, Vector3][] = [
    [`toes_${side}`, place(rest.pos[body.index[`toes_${side}`]])],
    [`toe_${side}`, place(anchorPoint(body, rest, `toe_${side}`))],
    [`toeTip_${side}`, place(anchorPoint(body, rest, `toeTip_${side}`))],
  ];
  const moved = new Vector3();
  return targets.map(([name, world], i) => pin(body, name, (q, pose) => moved.copy(world).applyMatrix4(carry(pose, q)), i === 0 ? weight : weight * 0.6));
}

/** How far below the plate's lower edge a heel hangs at a frame, in metres, the plate moved by its sled's offset. */
function heelBelowEdge(body: Body, frame: Frame, side: Side, plate: PadSurface, offset: number[]) {
  const heel = anchorPoint(body, frame, `heel_${side}`);
  const rel = [heel.x - offset[0] - plate.origin[0], heel.y - offset[1] - plate.origin[1], heel.z - offset[2] - plate.origin[2]];
  return -(rel[0] * plate.up[0] + rel[1] * plate.up[1] + rel[2] * plate.up[2]);
}

export interface PressCalfOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  press: "45" | "pin";
  feet: PressFeet;
  stanceX: number;
  toeOut: number;
  /** How far up the plate from its lower edge the sole under the toe joint sits. */
  ballAlong: number;
  /** A raise holds the knees straight; a jump straightens mildly bent knees as the feet point. */
  kind: "raise" | "jump";
  /** Knee bend at the stretch (`start`) and at the top (`end`). */
  knee: { start: number; end: number };
  /** Ankle dorsiflexion at the stretch and at the top. */
  ankle: { start: number; end: number };
  sledSeed: number;
  seatOffset?: number;
  /** Pin press: how far behind the seat's middle the buttocks sit; forward of it keeps straight thighs off its front edge. */
  buttocksBack?: number;
  /** Pin press, single leg: where the resting foot stands on the floor. The 45° press hangs the resting leg instead. */
  freeFoot?: { x: number; z: number };
  cues: {
    stretch: string;
    point: string;
    knees: string;
    lowering: string;
    back: string;
    edge: string;
    /** Pin press: the stack stays off its pin through the whole ankle range. */
    tension?: string;
  };
}

/** A jump's lift is one quick push, its lowering controlled; a raise lifts in 1.5 s and lowers in 2. */
const JUMP_TEMPO: Tempo = { lower: 0.7, bottom: 0.1, raise: 1.8, top: 0.3 };

export function pressCalf(o: PressCalfOptions) {
  const sides = workingSides(o.feet);
  const lead = sides[0];
  const free = o.feet === "both" ? null : otherSide(o.feet);
  const pinRig = o.press === "pin" ? rig("pin", o.seatOffset ?? 0, o.buttocksBack) : null;
  const press45 = pinRig ? null : legPress45Machine({ safetyEngaged: true, drive: (_frame, extras) => ({ sledTravel: extras[0] }) });
  const machine = pinRig ? pinRig.machine : press45!;
  const carrier = "sled";
  const partId = pinRig ? "seated-leg-press" : "leg-press-45";
  const plate = machine.footplates!.sled.surface;
  const push = pinRig ? [pinRig.push.x, pinRig.push.y, pinRig.push.z] : [0, -Math.SQRT1_2, -Math.SQRT1_2];
  const share = pinRig ? pinRig.share : Math.SQRT1_2;
  const sledOffset = (sequence: { glbStates?: { node: string; posOffset?: number[] }[][][] }, frame: number) =>
    sequence.glbStates?.[frame]?.[0]?.find((p) => p.node === carrier)?.posOffset ?? [0, 0, 0];

  const checks = (body: Body): FormCheck[] => [
    {
      id: "stretch",
      label: "Heels drop below the plate's edge to a full stretch",
      cue: o.cues.stretch,
      evaluate: ({ sequence, frames, angles, top }) => {
        const drop = Math.min(...sides.map((s) => heelBelowEdge(body, frames[top], s, plate, sledOffset(sequence, top)))) * 100;
        const dorsi = Math.min(...sides.map((s) => deg(angles[top][`ankle_${s}.dorsi`])));
        return { pass: drop >= 2 && dorsi >= 12, measured: `heels ${drop.toFixed(1)} cm below the plate's edge, ankles ${dorsi.toFixed(0)}° dorsiflexed` };
      },
    },
    {
      id: "full-point",
      label: "Feet point through the ankles' range",
      cue: o.cues.point,
      evaluate: ({ angles, bottom }) => {
        const plantar = Math.min(...sides.map((s) => -deg(angles[bottom][`ankle_${s}.dorsi`])));
        return { pass: plantar >= 30, measured: `ankles plantarflex ${plantar.toFixed(0)}° at the top` };
      },
    },
    o.kind === "raise"
      ? {
          id: "knees-still",
          label: "Knees stay straight or slightly bent, and still",
          cue: o.cues.knees,
          evaluate: ({ angles }) => {
            const knees = sides.flatMap((s) => angles.map((a) => deg(a[`knee_${s}.flex`])));
            const most = Math.max(...knees);
            const span = Math.max(...sides.map((s) => Math.max(...angles.map((a) => deg(a[`knee_${s}.flex`]))) - Math.min(...angles.map((a) => deg(a[`knee_${s}.flex`])))));
            return { pass: most <= 15 && span <= 5, measured: `knees bend at most ${most.toFixed(1)}° and move ${span.toFixed(1)}°` };
          },
        }
      : {
          id: "knees-extend",
          label: "Knees go from mildly bent to straight as the feet point",
          cue: o.cues.knees,
          evaluate: ({ angles, top, bottom }) => {
            const from = Math.min(...sides.map((s) => deg(angles[top][`knee_${s}.flex`])));
            const to = Math.max(...sides.map((s) => deg(angles[bottom][`knee_${s}.flex`])));
            return { pass: from >= 12 && from <= 45 && to <= 8, measured: `knees ${from.toFixed(0)}° at the stretch, ${to.toFixed(0)}° at the top` };
          },
        },
    o.kind === "raise"
      ? checkControlledLowering(o.cues.lowering, "toEnd")
      : {
          id: "quick-lift",
          label: "Quick lift, controlled lowering",
          cue: o.cues.lowering,
          evaluate: ({ sequence }) => {
            const seconds = (name: string) => {
              const phase = sequence.phases.find((p) => p.name === name)!;
              return (phase.to - phase.from + 1) / sequence.fps;
            };
            const up = seconds("lower");
            const down = seconds("raise");
            return { pass: up <= 1 && down >= 1.5 && down >= 2 * up, measured: `lifts in ${up.toFixed(1)} s, lowers in ${down.toFixed(1)} s` };
          },
        },
    ...(o.cues.tension
      ? [
          {
            id: "stack-up",
            label: "The stack stays off its pin",
            cue: o.cues.tension,
            evaluate: ({ sequence, frames }) => {
              const least = Math.min(...frames.map((_, i) => sledOffset(sequence, i)[2])) * 100;
              return { pass: least >= 1, measured: `sled at least ${least.toFixed(1)} cm off its stop` };
            },
          } satisfies FormCheck,
        ]
      : []),
    {
      id: "heels-off",
      label: "Heels hang off the plate's lower edge",
      cue: o.cues.edge,
      evaluate: ({ sequence, frames }) => {
        const least = Math.min(...frames.flatMap((f, i) => sides.map((s) => heelBelowEdge(body, f, s, plate, sledOffset(sequence, i))))) * 100;
        return { pass: least >= 2, measured: `heels at least ${least.toFixed(1)} cm below the edge` };
      },
    },
    checkFlatBack(o.cues.back),
  ];

  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    laterality: free ? "unilateral" : "bilateral",
    machines: machine,
    setup(body, ctx) {
      const live: LiveProps = ctx.live;
      const onSled = carried(machine.carrier(carrier)!, live);
      const seated = pinRig
        ? { hints: { ...POSTURE_HINTS.seated, ...seatedOn(pinRig), ...ARMS_PIN }, goals: seatOnPress(body, pinRig, live), required: seatRequired(pinRig) }
        : { hints: { ...POSTURE_HINTS.incline45, ...SEATED_45, ...ARMS_45 }, goals: seatOn45(body, press45!, live), required: SEAT_45_REQUIRED };
      const hanging = free && press45 ? restingLegOn45(body, free) : null;
      const standing = free && !press45 ? o.freeFoot : undefined;
      if (free && !hanging && !standing) throw new Error(`${o.id}: a single-leg pin press says where the resting foot stands`);
      const freeHints = hanging
        ? hanging.hints
        : free
          ? { [`hip_${free}.flex`]: 65, [`hip_${free}.abd`]: 22, [`knee_${free}.flex`]: 95, [`ankle_${free}.dorsi`]: 0 }
          : {};
      const freeGoals: Goal[] = hanging
        ? hanging.goals
        : standing
          ? [
              ...plantFootFlat(body, free!, 0, new Vector3(sideSign(free!) * standing.x, 0, standing.z), 0.3, 80),
              angleWithin(body, `hip_${free!}.rot`, 0, 20, 30),
              // The standing foot out to the side twists the trunk toward it and rolls the working thigh into the seat.
              mirrored(body, 6, { legs: false }),
            ]
          : [mirrored(body, 6)];
      const required: RequiredContact[] = [
        ...seated.required,
        ...sides.flatMap((side) => [
          { label: `${sideName(side)} ball of the foot`, anchor: `forefoot_${side}`, part: `${partId}.footplate` },
          { label: `${sideName(side)} toes`, anchor: `toe_${side}`, part: `${partId}.footplate` },
        ]),
        ...(standing ? [{ label: `${sideName(free!)} foot resting on the floor`, anchor: `heel_${free!}`, surfaceY: 0 }] : []),
      ];
      // With the toes flat on the plate and the shin on the line from hip to ball, the toes extend about as far past 24°
      // as the ankle plantarflexes; hints off that line pull the ankle short of its key.
      const legs = (knee: number, ankle: number) => ({ "hip.flex": 70, "hip.abd": 6, "hip.rot": 6, "knee.flex": knee, "ankle.dorsi": ankle, "toes.ext": 24 - ankle });
      return {
        hints: {
          start: { ...seated.hints, ...legs(o.knee.start, o.ankle.start), ...freeHints },
          end: { ...seated.hints, ...legs(o.knee.end, o.ankle.end), ...freeHints },
        },
        extras: 1,
        extraStart: [o.sledSeed],
        goals: [
          ...seated.goals,
          ...sides.flatMap((side) => ballOnPlateEdge(body, side, plate, sideSign(side) * o.stanceX, o.ballAlong, o.toeOut, onSled)),
          ...freeGoals,
          // The ankle rolls about one inversion all rep; left free it flips basin as the heel passes the edge.
          ...sides.map((side) => angleWithin(body, `ankle_${side}.inv`, 3, 9, 30)),
          ...(o.kind === "raise" ? sides.map((side) => angleWithin(body, `knee_${side}.flex`, o.knee.start - 1, o.knee.start + 1, 80)) : []),
        ],
        keyGoals: {
          start: [
            ...sides.map((side) => angleWithin(body, `ankle_${side}.dorsi`, o.ankle.start - 1, o.ankle.start + 1, 80)),
            ...(o.kind === "jump" ? sides.map((side) => angleWithin(body, `knee_${side}.flex`, o.knee.start - 1, o.knee.start + 1, 80)) : []),
          ],
          end: [
            ...sides.map((side) => angleWithin(body, `ankle_${side}.dorsi`, o.ankle.end - 1, o.ankle.end + 1, 80)),
            ...(o.kind === "jump" ? sides.map((side) => angleWithin(body, `knee_${side}.flex`, o.knee.end - 1, o.knee.end + 1, 80)) : []),
          ],
        },
        stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
        tempo: o.kind === "raise" ? hypertrophyTempo("toEnd") : JUMP_TEMPO,
        progress: (frame) => -anchorPoint(body, frame, `heel_${lead}`).z - anchorPoint(body, frame, `heel_${lead}`).y,
        ground: "sacrum",
        grasps: [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")],
        loads: [],
        support: {
          kind: "supported",
          rail: true,
          passive: ["lumbar", "thoracic", "neck"],
          // The sled presses the balls of the feet square to its plate with the part of the load its rails don't carry.
          contacts: [
            { kind: "rest", anchors: sides.flatMap((side) => TOES_ONLY.map((p) => `${p}_${side}`)), normal: push as [number, number, number], share },
            ...(standing ? [footContact(free!)] : []),
          ],
        },
        required,
        checks: checks(body),
        phaseLabels: ["Point", "Top", "Lower", "Stretch"],
        // On the pin press one pressing leg is too little to see past the seat's handle and frame from level.
        cameraHint: { view: "Side", elevationDeg: free && pinRig ? 30 : 10, zoom: 1.2 },
      };
    },
  });
}
