import { Vector3 } from "three";
import { sideSign, type Body, type Frame, type Side } from "../body";
import type { Vec3 } from "../math";
import { medicineBallProp } from "../machines";
import { palmContact } from "../exercise";
import { within, type Surface } from "../solver";
import { FLARE, handsOnFaces, pushUp } from "./_g02-push-up";

/** A firm ball "under your shoulders", standing still on the floor, hands cupping its upper sides as in the reference photo. */
const RADIUS = 0.14;
const CENTER: Vec3 = [0, RADIUS, 0.2];
const ball = medicineBallProp("ball");
const state = { pos: CENTER, quat: [0, 0, 0, 1] as [number, number, number, number] };
const TILT = (52 * Math.PI) / 180;
const ballFace = (side: Side): Surface & { origin: Vec3 } => {
  const s = sideSign(side);
  const nx = s * Math.sin(TILT);
  const ny = Math.cos(TILT);
  return {
    origin: [CENTER[0] + nx * RADIUS, CENTER[1] + ny * RADIUS, CENTER[2]],
    normal: [nx, ny, 0],
    up: [0, 0, 1],
  };
};
const faces: Record<Side, Surface & { origin: Vec3 }> = { L: ballFace("L"), R: ballFace("R") };
const center = new Vector3(...CENTER);

/** How far the chest's surface sits off the ball's. */
const chestOffBall = (body: Body, frame: Frame) =>
  Math.min(...(["chestFront", "sternum"] as const).map((a) => {
    const { joint, local } = body.anchors[a];
    return local.clone().applyQuaternion(frame.rot[joint]).add(frame.pos[joint]).distanceTo(center) - RADIUS;
  }));

export const spec = pushUp({
  id: "close-grip-medicine-ball-push-up",
  catalogId: "2a15c6f170d8803dbc49fa71c1995ec8",
  name: "Close Grip Medicine Ball Push-Up",
  hands: handsOnFaces(faces, () => new Vector3(0, 0, 1), (side) => palmContact(side, { curve: { center: CENTER, radius: RADIUS } }), "ball"),
  flare: FLARE.tucked,
  depth: {
    check: {
      id: "chest-touches-ball",
      label: "Chest touches the ball",
      cue: "bend your elbows to lower your chest in a controlled manner until it lightly touches the ball.",
      evaluate: ({ body, frames, bottom }) => {
        const gap = chestOffBall(body, frames[bottom]);
        return { pass: gap >= -0.008 && gap <= 0.025, measured: `chest surface ${(gap * 100).toFixed(1)} cm off the ball at the bottom` };
      },
    },
    goals: (body) => [({ frame, push }) => push(300 * (chestOffBall(body, frame) - 0.012))],
    keepOff: (body) => [within(({ frame }) => chestOffBall(body, frame), 0.004, 10, 180)],
  },
  cues: {
    blades:
      "allow your shoulder blades to pull back together as you lower yourself, which will result in you having a “proud chest posture” by the time you contact the ball",
  },
  props: [ball],
  propState: () => [state],
});
