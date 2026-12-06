import { defineMachine } from "./core";

export type WallPanelState = Record<never, never>;

/**
 * A wall: a 1.40 × 2.40 m slab whose face is the plane z = 0 facing +Z (`surfaces.face`, origin 1.2 m up). Place it
 * with `pos` so the face is behind the lifter; rest the back on it with `restOnPlane(body, anchor, face.origin,
 * face.normal)` and `rest` contacts.
 */
export const wallPanelMachine = defineMachine<WallPanelState>({
  id: "wall-panel",
  defaults: {},
  nodes: () => ({}),
  // Everything that leans, slides or stands on its hands against a wall touches the face.
  contacts: (p) => ({
    [`${p}.face`]: {
      pelvis: 0.03,
      abdomen: 0.03,
      chest: 0.03,
      girdle: 0.03,
      head: 0.02,
      neck: 0.02,
      upperarm_L: 0.02,
      upperarm_R: 0.02,
      forearm_L: 0.02,
      forearm_R: 0.02,
      hand_L: 0.02,
      hand_R: 0.02,
      foot_L: 0.02,
      foot_R: 0.02,
    },
  }),
  cameraHint: { view: "Angle" },
});
