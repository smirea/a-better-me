import type { Analysis } from "../src/biomech";
import type { Body } from "../src/body";
import type { Built as Scene, ExerciseSpec, Kinematics, Sequence } from "../src/exercise";
import { validateGlbMotion } from "../src/glb-collision";
import { validateQuality } from "../src/motion-quality";
import { validateSkinMotion } from "../src/skin-collision";
import { gate, validateLoad, validateMotion, type Issue } from "../src/validate";
import { listedMuscles, qualityContext } from "./catalog-io";

export interface RepFindings {
  /** What the motion checks found, as the gate counts it. */
  motion: Issue[];
  load: Issue[];
  /** How many the equipment, drawn-mesh and quality validators each raised. */
  raised: { glb: number; mesh: number; quality: number };
}

/**
 * Every validator over one posed rep. The drawn-mesh check alone takes seconds, so the build runs this once per rep and
 * caches what it found, and `batch-qa.ts` reads that instead of checking again.
 */
export async function checkRep(
  spec: ExerciseSpec,
  scene: Scene,
  body: Body,
  sequence: Sequence,
  kin: Kinematics,
  analysis: Analysis,
): Promise<RepFindings> {
  const glb = await validateGlbMotion(body, sequence, kin);
  const mesh = await validateSkinMotion(body, sequence, kin);
  const quality = await validateQuality(body, sequence, kin, qualityContext(spec, scene));
  return {
    motion: gate([...validateMotion(body, sequence, kin), ...glb, ...mesh, ...quality]),
    load: gate(validateLoad(sequence, analysis, listedMuscles(spec))),
    raised: { glb: glb.length, mesh: mesh.length, quality: quality.length },
  };
}
