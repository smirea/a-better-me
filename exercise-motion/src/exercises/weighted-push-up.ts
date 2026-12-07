import type { Body, Frame } from "../body";
import { propPointAt, smallProp, weightedVestState } from "../machines";
import { within } from "../solver";
import { FLARE, flatHands, pushUp } from "./_g02-push-up";

const vest = smallProp("vest", "prop-weighted-vest");
/** The front panel's outer face at its middle, where a vest meets the floor first. */
const panelHeight = (body: Body, frame: Frame) => propPointAt(vest, weightedVestState(body, frame), "chest")[1];

/** The catalog's first choice, and the photos': a weighted vest, here 20 kg, the dossier's load for a trained lifter. */
export const spec = pushUp({
  id: "weighted-push-up",
  catalogId: "2305c6f170d8801b8161c48e399d6bce",
  name: "Weighted Push-Up",
  defaultLoadKg: 20,
  hands: flatHands(0.31, 0.25, 10),
  flare: FLARE.moderate,
  depth: {
    check: {
      id: "vest-touches",
      label: "Vest reaches the floor",
      cue: "If you are wearing a weighted vest, its thickness may slightly limit your range of motion and preclude you from touching the ground with your chest.",
      evaluate: ({ body, frames, bottom }) => {
        const gap = panelHeight(body, frames[bottom]);
        return { pass: gap >= 0 && gap <= 0.025, measured: `the vest's front panel is ${(gap * 100).toFixed(1)} cm above the floor at the bottom` };
      },
    },
    goals: (body) => [({ frame, push }) => push(300 * (panelHeight(body, frame) - 0.012))],
    keepOff: (body) => [within(({ frame }) => panelHeight(body, frame), 0.006, 10, 180)],
  },
  props: [vest],
  propState: (body, frame) => [weightedVestState(body, frame)],
  // The vest's plates sit half in front of the chest and half on the upper back.
  loads: [
    { anchor: "chestFront", share: 0.5, grip: "rest" },
    { anchor: "upperBack", share: 0.5, grip: "rest" },
  ],
});
