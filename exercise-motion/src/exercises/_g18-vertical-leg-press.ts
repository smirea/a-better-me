import { Vector3 } from "three";
import { anchorPoint, sideSign, type Body, type Side } from "../body";
import { footContact, type FormCheck, type RequiredContact } from "../exercise";
import { carried, holdGrasp } from "../grasp";
import { pointOnPad } from "../equipment";
import { verticalLegPressMachine } from "../machines";
import { checkFlatBack, checkJointRange, checkNeutralNeck, POSTURE_HINTS, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, plantFootFlat, within, type Goal } from "../solver";
import { checkKnees, checkKneesOverToes, checkRestingLegStill, otherSide, sideName } from "./_g18-press-common";

const ARMS = { "shoulder.elev": 18, "shoulder.plane": 20, "elbow.flex": 30, "forearm.pron": 0, "clavicle.prot": 0, "clavicle.elev": 0 };

export interface VerticalLegPressOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  /**
   * The foot on the plate. The hips lie at the pad's foot end, so the resting thigh reaches straight on past it and
   * the foot stands on the floor beyond the frame's front crossbeam.
   */
  foot: Side;
  heelAlong: number;
  stanceX: number;
  toeOut: number;
  sledTop: number;
  bottomKnee: number;
  freeFoot: { x: number; z: number };
  cues: { depth: string; lockout: string; knees: string; range: string; back: string; neck: string; rest: string };
}

/** One leg presses a vertical sled overhead, lying on the back with the hips under the plate. */
export function verticalLegPress(o: VerticalLegPressOptions) {
  const machine = verticalLegPressMachine({ drive: (_frame, extras) => ({ sledTravel: extras[0] }) });
  const side = o.foot;
  const free = otherSide(side);
  const checks = (body: Body): FormCheck[] => [
    ...checkKnees([side], "depth", "knee bends as deep as the hips allow", o.cues.depth, "peak", 60, 110),
    ...checkKnees([side], "soft-lockout", "knee straight or just bent at the top", o.cues.lockout, "start", 0, 20),
    checkKneesOverToes(body, [side], o.cues.knees),
    checkJointRange("knee-range", `${sideName(side)} knee travels through the rep`, o.cues.range, `knee_${side}.flex`, 45),
    checkFlatBack(o.cues.back),
    checkNeutralNeck(o.cues.neck),
    checkRestingLegStill(free, o.cues.rest),
  ];
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    laterality: "unilateral",
    machines: machine,
    setup(body, ctx) {
      const back = machine.surfaces!.back;
      const plate = machine.footplates!.sled.surface;
      const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
      const lying = { ...POSTURE_HINTS.supineFloor, "root.y": 0.44, "root.z": 0.02, "root.pitch": -90 };
      const freeLeg = { [`hip_${free}.flex`]: 10, [`hip_${free}.abd`]: 6, [`knee_${free}.flex`]: 70, [`ankle_${free}.dorsi`]: -20 };
      const required: RequiredContact[] = [
        { label: "Back pad", anchor: "upperBack", part: "vertical-leg-press.back_pad" },
        { label: `${sideName(side)} heel`, anchor: `heel_${side}`, part: "vertical-leg-press.footplate" },
        { label: `${sideName(side)} forefoot`, anchor: `ballIn_${side}`, part: "vertical-leg-press.footplate" },
        { label: `${sideName(free)} foot resting on the floor`, anchor: `heel_${free}`, surfaceY: 0 },
      ];
      const feet: Goal[] = [
        ...plantFootFlat(body, side, plate, pointOnPad(plate, o.heelAlong, 0, sideSign(side) * o.stanceX), o.toeOut, 40, 0, carried(machine.carrier("sled")!, ctx.live)),
        ...plantFootFlat(body, free, 0, new Vector3(sideSign(free) * o.freeFoot.x, 0, o.freeFoot.z), 0.1, 60),
      ];
      return {
        hints: {
          start: { ...lying, ...ARMS, "hip.flex": 80, "hip.abd": 10, "hip.rot": 10, "knee.flex": 12, "ankle.dorsi": 0, ...freeLeg },
          end: { ...lying, ...ARMS, "hip.flex": 115, "hip.abd": 14, "hip.rot": 10, "knee.flex": o.bottomKnee, "ankle.dorsi": 22, ...freeLeg },
        },
        extras: 1,
        extraStart: [o.sledTop],
        goals: [
          ...restBackOnPad(body, back, { sacrumAlong: 0.06, occiputAlong: null }),
          ...feet,
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral" })),
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.03, 0.03, 300),
        ],
        keyGoals: {
          start: [lockAngle(body, `knee_${side}.flex`, 10, 60), ({ q, push }) => push(q[body.dofCount] - o.sledTop)],
          end: [lockAngle(body, `knee_${side}.flex`, o.bottomKnee, 10)],
        },
        stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
        progress: (frame) => anchorPoint(body, frame, `heel_${side}`).y,
        ground: "sacrum",
        grasps,
        loads: [],
        support: {
          kind: "lying",
          rail: true,
          passive: ["lumbar", "thoracic", "neck"],
          // The sled presses the working sole straight down with its whole weight; the resting foot carries its leg.
          contacts: [{ kind: "rest", anchors: footContact(side).anchors, normal: [0, -1, 0], share: 1 }, footContact(free)],
        },
        required,
        checks: checks(body),
        // The posts and the handle beside the hips hide the pressing leg from the side.
        cameraHint: { view: "Angle", zoom: 0.9 },
      };
    },
  });
}
