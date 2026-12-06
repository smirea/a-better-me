import { Matrix4, Vector3 } from "three";
import { defineMachine, FEET, machineSpec } from "./core";

export interface PlyoBoxState {
  /** Which face it rests on: a 3-in-1 box is 0.51, 0.61, or 0.76 m tall. */
  height: 0.51 | 0.61 | 0.76;
}

export const plyoBoxMachine = defineMachine<PlyoBoxState>({
  id: "plyo-box",
  defaults: { height: 0.51 },
  normalize: (s) => {
    if (![0.51, 0.61, 0.76].includes(s.height)) throw new Error(`plyo-box: height ${s.height} is not 0.51, 0.61, or 0.76`);
    return s;
  },
  nodes: () => ({}),
  base: (s, spec) => plyoBoxBase(s, spec.params.size as number[]),
  /**
   * Names the faces for the face it rests on: `top`, `front` (+Z), `back` (-Z), `left` (+X), `right` (-X), each read
   * in the box's own placement before its yaw, so `front` faces the lifter who stands at +Z of an unturned box.
   */
  finish(instance, s) {
    const top = instance.surfaces?.[`face_${s.height}`];
    if (!top) throw new Error(`plyo-box: no landing face for height ${s.height}`);
    const spec = machineSpec("plyo-box");
    const turn = plyoBoxBase(s, spec.params.size as number[]);
    const facing = Object.entries(spec.anchors.surfaces!).map(([key, f]) => ({ key, n: new Vector3(...(f.normal as [number, number, number])).transformDirection(turn) }));
    const pick = (dir: [number, number, number]) => {
      const want = new Vector3(...dir);
      return facing.reduce((best, f) => (f.n.dot(want) > best.n.dot(want) ? f : best)).key;
    };
    const named = { top: [0, 1, 0], front: [0, 0, 1], back: [0, 0, -1], left: [1, 0, 0], right: [-1, 0, 0] } as const;
    for (const [name, dir] of Object.entries(named)) instance.surfaces![name] = instance.surfaces![pick([...dir])];
    if (instance.surfaces!.top !== top) throw new Error(`plyo-box: face_${s.height} is not on top`);
  },
  contacts: (p) => ({ [`${p}.box`]: { ...FEET, pelvis: 0.03, hand_L: 0.02, hand_R: 0.02, shank_L: 0.02, shank_R: 0.02 } }),
});

function plyoBoxBase(s: PlyoBoxState, [w, h, d]: number[]): Matrix4 {
  if (s.height === 0.61) {
    // Tip onto the 0.51 × 0.76 face: depth becomes height.
    return new Matrix4().makeTranslation(0, d / 2, -h / 2).multiply(new Matrix4().makeRotationX(Math.PI / 2));
  }
  if (s.height === 0.76) {
    return new Matrix4().makeTranslation(h / 2, w / 2, 0).multiply(new Matrix4().makeRotationZ(Math.PI / 2));
  }
  return new Matrix4();
}
