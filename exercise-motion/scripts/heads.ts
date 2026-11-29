#!/usr/bin/env bun
/**
 * Which torque generators carry a rep, where `batch-qa` only names the group: each one's peak level through the rep
 * and the frame it peaks at, down to a tenth. `heads.ts <slug>`. With `--short`, the frame where the moving rep
 * leaves a shoulder furthest short: the arm's angles there and what the shoulder is asked for on the ribcage's axes.
 */
import { analyze, statics } from "../src/biomech";
import { kinematics } from "../src/exercise";
import { deg } from "../src/math";
import { createActuators } from "../src/muscles";
import { loadSpec } from "./catalog-io";
import { generated } from "./motion-cache";

const slug = process.argv[2];
if (!slug) throw new Error("Usage: heads.ts <slug> [--short]");
const [{ body, sequence }] = await generated([await loadSpec(slug)]);
const kin = kinematics(body, sequence);
const solve = statics(body, sequence, sequence.loadKg);
const actuators = createActuators();
const solved = kin.frames.map((frame, f) => {
  const { levels, demands } = solve(frame, kin.angles[f]);
  return { levels: Float64Array.from(levels), demands };
});

if (process.argv.includes("--short")) {
  let worst = { frame: 0, fraction: 0 };
  analyze(body, sequence, kin).unmet.forEach((unmet, frame) => {
    for (const miss of unmet)
      if (miss.dof.startsWith("shoulder_L") && miss.fraction > worst.fraction) worst = { frame, fraction: miss.fraction };
  });
  const a = kin.angles[worst.frame];
  const { demands } = solved[worst.frame];
  console.log(`frame ${worst.frame} of ${kin.frames.length}, short by ${(worst.fraction * 100).toFixed(0)}% of capacity`);
  console.log(`arm: raised ${deg(a["shoulder_L.elev"]).toFixed(0)}°, plane ${deg(a["shoulder_L.plane"]).toFixed(0)}°, turned in ${deg(a["shoulder_L.twist"]).toFixed(0)}°, elbow ${deg(a["elbow_L.flex"]).toFixed(0)}°`);
  console.log(`asked, held still: x ${demands["shoulder_L.x"].toFixed(0)}, y ${demands["shoulder_L.y"].toFixed(0)}, z ${demands["shoulder_L.z"].toFixed(0)} N·m`);
}
const at = process.argv.includes("--short") ? null : solved;
const peak = actuators.map(() => ({ level: 0, frame: 0 }));
(at ?? solved).forEach(({ levels }, f) =>
  levels.forEach((level, i) => {
    if (level > peak[i].level) peak[i] = { level, frame: f };
  }),
);
const rows = actuators
  .map((actuator, i) => ({ actuator, ...peak[i] }))
  .filter((row) => row.actuator.side === "L" && row.level >= 0.1)
  .sort((a, b) => b.level - a.level);
for (const { actuator, level, frame } of rows) {
  const what = actuator.entries.map((entry) => `${entry.dof.replace(/_L/, "")} ${entry.capacity}`).join(", ");
  console.log(`${(level * 100).toFixed(0).padStart(3)}%  frame ${String(frame).padStart(3)}  ${(actuator.muscle ?? "none").padEnd(12)} ${what}`);
}
