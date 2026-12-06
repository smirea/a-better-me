import type { Part, PropDef } from "../equipment";
import type { Vec3 } from "../math";
import { machineSpec } from "./core";

/** A hex dumbbell with a 57 mm fat-grip sleeve on its handle (`grip`, radius 0.0285 m). */
export function fatGripDumbbellProp(id: string): PropDef {
  const colliders: Part[] = machineSpec("prop-dumbbell-fat").parts.map((p) => ({
    id: `${id}.${p.id}`,
    shape: p.shape,
    size: p.size as Vec3,
    pos: p.pos as Vec3,
    quat: p.quat as [number, number, number, number],
    material: p.material as Part["material"],
    collide: p.collide,
  }));
  return { id, kind: "glb", glbId: "machines/prop-dumbbell-fat", colliders };
}
