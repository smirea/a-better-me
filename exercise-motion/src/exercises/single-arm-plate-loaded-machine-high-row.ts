import { highRow } from "./_g21-high-row";

export const spec = highRow({
  id: "single-arm-plate-loaded-machine-high-row",
  catalogId: "3895c6f170d88059bc07cb2265b3866c",
  name: "Single Arm Plate-Loaded Machine High Row",
  defaultLoadKg: 30,
  loading: "plates",
  single: true,
  cue: {
    chest: "While holding the handle, sit down on the seat with the lower portion of your thighs snugly pressed against the thigh pad and your torso contacting the torso pad.",
    feet: "Adjust the thigh pad or seat to a height that lets you position your thighs snugly against the thigh pad while sitting with your feet flat on the floor.",
    reach: "Finish with your elbow fully straightened and the handle fully returned to the starting position.",
    overhead: "When sitting down, allow your elbow to straighten in a controlled manner and your arm to raise overhead in line with the machine’s resistance.",
    upright: "Keep your torso in the same position throughout your set rather than progressively leaning backward.",
    apart: "Let your shoulder blade move naturally forward as it elevates with your arm.",
    together: "Simultaneosuly pull your shoulder blade down away and back.",
    finish: "Pull through your full range of motion, which will typically result in your elbow finishing slightly behind your torso.",
    back: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arm up in an uncontrolled fashion.",
  },
});
