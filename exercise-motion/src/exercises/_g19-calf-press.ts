import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { carried, holdGrasp } from "../grasp";
import { deg, rad } from "../math";
import { seatedLegPressMachine } from "../machines";
import { POSTURE_HINTS, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, mirrored, pin, plantFootFlat, plantFootOnToeBreak, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export interface CalfPressConfig {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** The one foot on the plate in a single-leg rep; the other stands flat on the floor. */
  working?: Side;
}

/** Ball centres hip to shoulder width apart (g19: x ±0.13); one foot alone sits just off the midline. */
const STANCE_X = 0.13;
const SINGLE_X = 0.06;
const TOE_OUT = 0.1;
/**
 * The forefoot this far up the plate from its lower edge: the balls on the plate, the heels hanging off it. The plate's
 * lower edge sits low enough that the thighs slope down onto the seat's front edge; 8 cm up keeps them off it.
 */
const BALL_ALONG = 0.08;
/**
 * The seated leg press's seat sits at the back of its rail: with straight knees and the balls on the plate's lower
 * edge, the default notch would need the sled past the end of its travel by the top of the rep.
 */
const SEAT_BACK = -0.2;
/** The free foot of a single-leg rep stands inside the rails, away from the stack on the lifter's left (g19). */
const FREE_HEEL = new Vector3(0.17, 0, 0.12);

const cues = {
  knees: "Throughout the exercise, keep the balls of your feet firmly planted on the platform as movement occurs exclusively at your ankles without any knee or hip motion.",
  straight: "After doing so, your knees should either be straight or very slightly bent.",
  stretch: "While letting your heels move slightly forward to stretch your calves, straighten your knees to press your feet into the platform.",
  push: "Push through the balls of your feet to press the platform fully away from you and point your feet forward, in a manner similar to stepping on a car's gas pedal.",
  lower: "Reverse the movement by letting the balls of your feet arc back toward your shins in a controlled manner through the full range of motion permitted by your calf flexibility and machine.",
  back: "Sit down with your back in full contact with the backrest.",
  free: "Keep your other foot on the floor.",
};

/**
 * A calf press on the seated leg press's sled: knees straight, the balls of the feet on the plate's lower edge. The 45°
 * leg press can't carry it: its plate stands well off square to straight legs, so pressing it up the rail swings the
 * feet across the legs, and with the knees straight and the hips held the ankles stop at 23° of plantarflexion, the
 * sled still 7 cm short of its stop.
 */
export function calfPress(config: CalfPressConfig) {
  const machine = seatedLegPressMachine({ seatOffset: SEAT_BACK, drive: (_frame, extras) => ({ sledTravel: extras[0] }) });
  const id = machine.id;
  const plate = machine.footplates!.sled.surface;
  const plateNormal = new Vector3(...plate.normal);
  const up = new Vector3(...plate.up);
  const rail = new Vector3(...machine.rails!.sled.dir);
  // The stack's cable pushes along the rail; the plate takes it square to its face.
  const alongRail = 1 / -plateNormal.z;
  const free = config.working ? (config.working === "L" ? "R" : "L") : null;
  const feet: Side[] = config.working ? [config.working] : [...SIDES];
  const ball = (side: Side) =>
    new Vector3(...plate.origin).addScaledVector(up, BALL_ALONG).add(new Vector3(config.working ? sideSign(side) * SINGLE_X : sideSign(side) * STANCE_X, 0, 0));

  const checks: FormCheck[] = [
    {
      id: "knees-straight",
      label: "Knees straight or very slightly bent",
      cue: cues.straight,
      evaluate: (context) => everyFrame(context, (_, a) => Math.max(...feet.map((s) => deg(a[`knee_${s}.flex`]))), 8, "° of knee bend"),
    },
    {
      id: "only-ankles",
      label: "Only the ankles move",
      cue: cues.knees,
      evaluate: ({ angles }) => {
        let worst = 0;
        for (const key of feet.flatMap((s) => [`knee_${s}.flex`, `hip_${s}.flex`])) {
          const values = angles.map((a) => deg(a[key]));
          worst = Math.max(worst, Math.max(...values) - Math.min(...values));
        }
        return { pass: worst <= 4, measured: `knees and hips change ${worst.toFixed(1)}° at most` };
      },
    },
    {
      id: "stretch",
      label: "Ankles dorsiflexed at the stretch",
      cue: cues.stretch,
      evaluate: ({ angles, top }) => {
        const dorsi = Math.min(...feet.map((s) => deg(angles[top][`ankle_${s}.dorsi`])));
        return { pass: dorsi >= 16, measured: `ankles ${dorsi.toFixed(0)}° dorsiflexed` };
      },
    },
    {
      id: "push",
      label: "Platform pressed fully away",
      cue: cues.push,
      evaluate: ({ angles, bottom }) => {
        const plantar = -Math.max(...feet.map((s) => deg(angles[bottom][`ankle_${s}.dorsi`])));
        return { pass: plantar >= 32, measured: `ankles plantarflex ${plantar.toFixed(0)}°` };
      },
    },
    checkControlledLowering(cues.lower, "toEnd"),
  ];

  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.loadKg,
    loadUnit: config.working ? "perSide" : "total",
    laterality: config.working ? "unilateral" : "bilateral",
    machines: machine,
    setup(body, ctx) {
      const seat = machine.surfaces!.seat;
      const back = machine.surfaces!.back;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const carry = carried(machine.carrier("sled")!, ctx.live);
      const arms = { "shoulder.elev": 25, "shoulder.plane": 60, "elbow.flex": 20, "forearm.pron": 0, "clavicle.prot": 0, "clavicle.elev": 0 };
      const at = { ...POSTURE_HINTS.seated, "root.y": seat.origin[1] + 0.09, "root.z": seat.origin[2] + 0.01, "root.pitch": -25 };
      const legs = { "hip.flex": 54, "hip.abd": 6, "hip.rot": 6, "knee.flex": 7 };
      const start: Record<string, number> = { ...at, ...arms, ...legs, "ankle.dorsi": 20 };
      if (free) Object.assign(start, { [`hip_${free}.flex`]: 85, [`hip_${free}.abd`]: 8, [`knee_${free}.flex`]: 88, [`ankle_${free}.dorsi`]: 0 });
      const end = { ...start, "ankle.dorsi": -36, "toes.ext": 40, "knee.flex": 4 };
      if (free) Object.assign(end, { [`ankle_${free}.dorsi`]: 0 });
      // Sat 5 cm forward of the usual spot, so less thigh lies over the seat's front edge: the plate's low edge slopes the
      // legs down onto it.
      const buttocks = new Vector3(0, seat.origin[1] - 0.01, seat.origin[2] - 0.03);
      return {
        hints: { start, end },
        extras: 1,
        extraStart: [0.2],
        goals: [
          ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null }),
          pin(body, "pelvisBottom", () => buttocks, 200),
          restOnPlane(body, "occiput", new Vector3(...back.origin), new Vector3(...back.normal), 30, 0.004),
          ...feet.flatMap((side) => [
            // The toe break's last three goals keep the heel and the balls on the plate's side of its plane; past the
            // lower edge the heel drops through that plane at the stretch, so only the forefoot and toe pins are kept.
            ...plantFootOnToeBreak(body, side, plate, ball(side), sideSign(side) * TOE_OUT, { weight: 200, carry }).slice(0, 3),
            angleWithin(body, `knee_${side}.flex`, 1.5, 7.5, 200),
            // The ankle swings about 7 cm across the leg as the foot rolls over the ball, more than the hip alone takes in
            // 4° (catalog: no knee or hip motion), so the knee eases from 7.5° of bend at the stretch to 3.7° at the top
            // with the ankle; the press holds it at the most bend it is allowed.
            within(({ angles }) => angles[`knee_${side}.flex`] - rad(3.7 + ((Math.max(-36, deg(angles[`ankle_${side}.dorsi`])) + 36) * 3.8) / 56), -rad(2), 0, 200),
            // Past −38° the hips would tip on to keep the balls on the plate.
            angleWithin(body, `ankle_${side}.dorsi`, -38, 30, 200),
            angleWithin(body, `ankle_${side}.inv`, -1.5, 1.5, 100),
          ]),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral" })),
          ...(free
            ? [
                ...plantFootFlat(body, free, 0, FREE_HEEL, 0.1, 200),
                keepApart(body, [[`thighShaft_${free}`, `thighShaft_${config.working!}`], [`shank_${free}`, `shank_${config.working!}`]]),
              ]
            : [mirrored(body, 30)]),
        ],
        keyGoals: {
          start: feet.map((side) => angleWithin(body, `ankle_${side}.dorsi`, 19, 24, 200)),
          end: feet.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -38, -34, 200)),
        },
        stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => anchorPoint(body, frame, `heel_${feet[0]}`).dot(rail),
        ground: "sacrum",
        grasps,
        loads: [],
        support: {
          kind: "supported",
          rail: true,
          passive: ["lumbar", "thoracic", "neck"],
          contacts: [
            {
              kind: "rest",
              anchors: feet.flatMap((side) => ["ballIn", "ballOut", "forefoot", "toe"].map((p) => `${p}_${side}`)),
              normal: [plateNormal.x, plateNormal.y, plateNormal.z],
              share: alongRail,
            },
            ...(free ? [footContact(free)] : []),
          ],
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: `${id}.seat_pad` },
          { label: "Backrest", anchor: "upperBack", part: `${id}.back_pad` },
          ...feet.flatMap((side) =>
            (["forefoot", "toe"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: `${id}.footplate` })),
          ),
          ...(free ? (["heel", "ballIn", "ballOut"] as const).map((part) => ({ label: `Free ${part}`, anchor: `${part}_${free}`, surfaceY: 0 })) : []),
        ],
        checks: [
          ...checks,
          {
            id: "back-on-pad",
            label: "Back on the backrest",
            cue: cues.back,
            evaluate: (context) => everyFrame(context, (_, a) => deg(a["lumbar.flex"]), 10, "° of lumbar flexion"),
          },
        ],
        phaseLabels: ["Push", "Top", "Lower", "Stretch"],
        cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 10 },
      };
    },
  });
}
