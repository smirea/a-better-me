import { platesFor, type Part, type PropDef, type PropState } from "../equipment";
import type { Vec3 } from "../math";
import { machineSpec } from "./core";

const TIB_BAR = "prop-tib-bar";

/** Turns a plate's disc axis (its local X) onto the tib bar's sleeve, which runs along the bar's local +Z. */
const ALONG_SLEEVE: [number, number, number, number] = [0, -Math.SQRT1_2, 0, Math.SQRT1_2];

/** The tib bar, its colliders the GLB's measured parts. Its frame: origin on the top rollers' axis, +Z toward the toes. */
export function tibBarProp(id: string): PropDef {
  const spec = machineSpec(TIB_BAR);
  return {
    id,
    kind: "glb",
    glbId: `machines/${TIB_BAR}`,
    colliders: spec.parts.map((p) => ({
      id: `${id}.${p.id}`,
      shape: p.shape,
      size: p.size as Vec3,
      pos: p.pos as Vec3,
      quat: p.quat as [number, number, number, number],
      material: p.material as Part["material"],
      collide: p.collide,
    })),
  };
}

/**
 * The tib bar loaded with `plateKg` on its sleeve: the bar first, then each plate as a visual prop sharing the bar's
 * state, slid down the sleeve from its collar. Return `states(barState)` from the exercise's `propState`.
 */
export function loadedTibBar(id: string, plateKg: number): { props: PropDef[]; states(bar: PropState): PropState[] } {
  const points = machineSpec(TIB_BAR).anchors.points!;
  const base = points.horn_C.pos;
  const tip = points.hornTip_C.pos;
  const room = tip[2] - base[2];
  const plates: PropDef[] = [];
  let along = 0.002;
  platesFor(plateKg).forEach(([kg, , thickness], n) => {
    if (along + thickness > room) throw new Error(`${TIB_BAR}: ${plateKg} kg does not fit on the ${room.toFixed(2)} m sleeve`);
    plates.push({
      id: `${id}.plate${n}`,
      kind: "glb",
      glbId: `machines/prop-plate-${String(kg).replace(".", "_")}`,
      offset: [base[0], base[1], base[2] + along + thickness / 2],
      quat: ALONG_SLEEVE,
      colliders: [],
    });
    along += thickness + 0.002;
  });
  return { props: [tibBarProp(id), ...plates], states: (bar) => [bar, ...plates.map(() => bar)] };
}
