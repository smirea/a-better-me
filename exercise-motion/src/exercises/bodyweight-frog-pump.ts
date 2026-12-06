import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Side } from "../body";
import type { FormCheck, RequiredContact } from "../exercise";
import { bodyBrace } from "../postures";
import { angleWithin, pin, restOnPlane } from "../solver";
import { bridge, type BridgeFeet } from "./_g02-bridge";

const UP = new Vector3(0, 1, 0);
/** The heels' outer edges this far ahead of the pelvis: a little closer than a glute bridge's, the knees fallen out. */
const HEEL_Z = 0.33;
const sideName = (side: Side) => (side === "L" ? "Left" : "Right");

const soles = (body: Parameters<BridgeFeet["goals"]>[0]) => bodyBrace(body, "soleMid_L", "soleMid_R", { weight: 60 });

const feet: BridgeFeet = {
  goals: (body) => [
    ...soles(body).goals,
    ...SIDES.flatMap((side) => {
      const heel = new Vector3(sideSign(side) * 0.05, 0, HEEL_Z);
      return [
        pin(body, `heelOuter_${side}`, () => heel, 60, "yz"),
        restOnPlane(body, `footOuter_${side}`, new Vector3(), UP, 60, 0.004),
      ];
    }),
  ],
  contacts: SIDES.map((side) => ({ kind: "rest" as const, anchors: [`footOuter_${side}`, `heelOuter_${side}`] })),
  required: SIDES.flatMap((side): RequiredContact[] => [
    { label: `${sideName(side)} outer edge of the foot`, anchor: `footOuter_${side}`, surfaceY: 0 },
    { label: `${sideName(side)} outer heel`, anchor: `heelOuter_${side}`, surfaceY: 0 },
  ]),
  braces: [{ anchor: "soleMid_L", on: "soleMid_R", kind: "rest" }],
  legs: (body) =>
    SIDES.flatMap((side) => [
      angleWithin(body, `hip_${side}.abd`, 30, 44, 40),
      angleWithin(body, `hip_${side}.rot`, 18, 34, 40),
      angleWithin(body, `knee_${side}.flex`, 90, 120, 40),
      angleWithin(body, `ankle_${side}.inv`, 8, 28, 30),
    ]),
  bottom: { "hip.flex": 55, "hip.abd": 40, "hip.rot": 28, "knee.flex": 105, "ankle.dorsi": 0, "ankle.inv": 20 },
  top: { "hip.flex": 4, "hip.abd": 38, "hip.rot": 26, "knee.flex": 100, "ankle.dorsi": -5, "ankle.inv": 20 },
};

const solesTogether: FormCheck = {
  id: "soles-together",
  label: "Soles stay pressed together",
  cue: "Keep the soles of your feet pressed together and your knees spread apart.",
  evaluate: ({ body, frames }) => {
    let worst = 0;
    for (const frame of frames) worst = Math.max(worst, anchorPoint(body, frame, "soleMid_L").distanceTo(anchorPoint(body, frame, "soleMid_R")));
    return { pass: worst <= 0.02, measured: `soles at most ${(worst * 100).toFixed(1)} cm apart` };
  },
};

/** Soles together and knees out; the head rests on the floor, which the catalog allows ("you have the option of resting your head on the ground"). */
export const spec = bridge({
  id: "bodyweight-frog-pump",
  catalogId: "1a35c6f170d8801c9ecaee22ba66fdbc",
  name: "Bodyweight Frog Pump",
  feet,
  topHip: [-5, 10],
  line: "hip",
  lineCue:
    "At the end of the lifting phase, you ideally should be able to draw a straight line from your knees through your hips to your shoulders when viewed from the side if you have the mobility to perform the full range of motion.",
  bottomCue: "Reverse the movement by lowering your hips in a controlled manner until you are able to lightly contact the ground with your buttocks.",
  loweringCue: "Reverse the movement by lowering your hips in a controlled manner until you are able to lightly contact the ground with your buttocks.",
  checks: [solesTogether],
});
