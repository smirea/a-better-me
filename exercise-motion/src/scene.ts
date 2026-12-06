import type { Body, Frame, PoseHints } from "./body";
import type { CanonicalMachineInstance, HandGripConfig } from "./contracts";
import { Vector3 } from "three";
import {
  compileParts,
  signedDistance,
  type GlbNodePose,
  type GlbRef,
  type Part,
  type PropDef,
  type PropState,
  type TetherDef,
  type TetherState,
} from "./equipment";
import type {
  Built,
  CameraHint,
  ExerciseSpec,
  FormCheck,
  Laterality,
  LoadAttachment,
  RequiredContact,
  RuleWaiver,
  Support,
  Tempo,
  Touch,
  WaypointSpec,
} from "./exercise";
import type { Grasp, LiveProps } from "./grasp";
import type { Vec3 } from "./math";
import type { Goal, Obstacle } from "./solver";

export interface SceneContext {
  /** Instantiated canonical machines in declaration order. */
  machines: CanonicalMachineInstance[];
  /** First canonical machine (convenience for single-machine exercises). */
  machine: CanonicalMachineInstance | null;
  /** Merged static collider parts from all canonical machines. */
  equipment: Part[];
  /** Merged contact penetration allowances from all canonical machines. */
  contacts: Record<string, Record<string, number>>;
  /**
   * Every prop's state for a candidate pose, for goals that follow moving equipment (`holdGrasp` on a lever handle, feet on a
   * sled). Only callable from inside a goal, once the scene is assembled.
   */
  live: LiveProps;
}

export interface SceneBodyPlan {
  hints: { start: PoseHints; end: PoseHints };
  waypoints?: WaypointSpec[];
  loopMode?: "cycle" | "pingpong";
  /** Contacts that come and go between waypoints (see `Built.touches`). */
  touches?: Touch[];
  /** How far the lifter moves over one loop (see `Built.travel`). */
  travel?: Vec3;
  isometric?: boolean;
  phaseLabels?: [string, string, string, string];
  extras?: number;
  extraStart?: number[];
  goals: Goal[];
  keyGoals: { start: Goal[]; end: Goal[] };
  /** Pose the rep by least muscle effort (see `Built.effort`). */
  effort?: boolean;
  /** What the lifter holds still through an effort-posed rep (see `Built.steady`). */
  steady?: ((frame: Frame) => number)[];
  stiffness: Record<string, number>;
  path?: (s: number, start: number[], end: number[]) => number[];
  progress: (frame: Frame) => number;
  ground: string;
  /** Extra exercise-owned props appended after any machine-owned props (e.g. barbell, dumbbells, D-handles). */
  props?: PropDef[];
  propState?: (frame: Frame, extras: number[]) => PropState[];
  tethers?: TetherDef[];
  tetherState?: (frame: Frame, extras: number[], propStates: PropState[]) => TetherState[];
  /** Extra static equipment parts appended after the canonical machines' parts. */
  extraEquipment?: Part[];
  /** Extra GLB node animations appended per GLB index on top of canonical machine glbState. */
  glbState?: (frame: Frame, extras: number[], propStates: PropState[]) => GlbNodePose[][];
  /** Additional or overriding contact allowances merged over the canonical machine defaults. */
  contacts?: Record<string, Record<string, number>>;
  loads: LoadAttachment[];
  support: Support;
  tempo?: Tempo;
  required: RequiredContact[];
  checks: FormCheck[];
  /** What each hand holds (`machine.grasp(side, key)`, `graspProp`); sets the fingers and is checked every frame. */
  grasps?: Grasp[];
  /** Finger pose for free hands: `open`, `flat-floor` (palm on a surface), `relaxed` (default), `fist`. */
  grips?: HandGripConfig;
  cameraHint?: CameraHint;
  /** Default posture and motion rules this exercise breaks on purpose (see `Built.waivers`). */
  waivers?: RuleWaiver[];
}

export interface ComposeExerciseConfig {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  laterality?: Laterality;
  /**
   * Pick zero, one, or several canonical pre-rigged machines from `src/machines/`.
   * Exercises reference shared canonical GLBs instead of duplicating machine models.
   */
  machines?:
    | ((body: Body) => CanonicalMachineInstance | CanonicalMachineInstance[] | null | undefined)
    | CanonicalMachineInstance
    | CanonicalMachineInstance[]
    | null;
  setup: (body: Body, ctx: SceneContext) => SceneBodyPlan;
}

function mergeContacts(
  sources: Record<string, Record<string, number>>[],
): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const src of sources) {
    for (const [prefix, map] of Object.entries(src)) {
      out[prefix] = { ...out[prefix], ...map };
    }
  }
  return out;
}

/** How deep two machines' colliders may run into each other where they stand: a bench's feet on a rack's base. */
const OVERLAP = 0.02;

/**
 * Two machines in one scene each keep their own ids and stand clear of each other: a bench inside a cable crossover
 * or a power rack, placed with `pos` and `yawDeg`. Throws on a repeated id (give one an `idPrefix`) or on colliders
 * that run more than `OVERLAP` into each other, sampled through the smaller of each pair.
 */
function checkPlacement(id: string, machines: CanonicalMachineInstance[]) {
  const owners = machines.map((m) => m.equipment[0]?.owner ?? m.id);
  const repeated = owners.find((owner, i) => owners.indexOf(owner) !== i);
  if (repeated) throw new Error(`${id}: two machines share the id "${repeated}"; give one an idPrefix`);
  const shapes = machines.map((m) => compileParts(m.equipment.filter((p) => p.collide)));
  const at = new Vector3();
  for (let a = 0; a < shapes.length; a++)
    for (let b = a + 1; b < shapes.length; b++)
      for (const one of shapes[a])
        for (const other of shapes[b]) {
          if (one.pos.distanceTo(other.pos) > one.bound + other.bound) continue;
          const [small, large] = one.bound < other.bound ? [one, other] : [other, one];
          const steps = 7;
          for (let i = 0; i < steps ** 3; i++) {
            const u = [i % steps, Math.floor(i / steps) % steps, Math.floor(i / steps ** 2)].map((k) => (2 * k) / (steps - 1) - 1);
            at.set(u[0], u[1], u[2]).multiplyScalar(small.bound).add(small.pos);
            const depth = Math.min(-signedDistance(small, at), -signedDistance(large, at));
            if (depth > OVERLAP)
              throw new Error(
                `${id}: ${one.part.id} and ${other.part.id} run ${(depth * 100).toFixed(1)} cm into each other; move one machine`,
              );
          }
        }
}

const DEFAULT_TEMPO: Tempo = { lower: 1.8, bottom: 0.3, raise: 1.5, top: 0.35 };

/**
 * First-principles scene builder: select canonical machine(s) from `src/machines/` and set up
 * the lifter's body, grips, feet, motion goals, and form checks. Automatically wires GLBs,
 * articulated node poses, machine-owned props, colliders, and contact allowances without
 * duplicating machine assets or boilerplate across exercises.
 */
export function composeExercise(config: ComposeExerciseConfig): ExerciseSpec {
  return {
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: config.loadUnit,
    laterality: config.laterality,
    build(body: Body): Built {
      const rawMachines =
        typeof config.machines === "function" ? config.machines(body) : config.machines;
      const machines: CanonicalMachineInstance[] = !rawMachines
        ? []
        : Array.isArray(rawMachines)
          ? rawMachines
          : [rawMachines];

      if (machines.length > 1) checkPlacement(config.id, machines);
      const baseEquipment = machines.flatMap((m) => m.equipment);
      const baseContacts = mergeContacts(machines.map((m) => m.contacts));
      let assembled: LiveProps | null = null;
      const plan = config.setup(body, {
        machines,
        machine: machines[0] ?? null,
        equipment: baseEquipment,
        contacts: baseContacts,
        live: (frame, q) => {
          if (!assembled) throw new Error(`${config.id}: ctx.live is only callable from inside a goal`);
          return assembled(frame, q);
        },
      });

      const allEquipment: Part[] = [...baseEquipment, ...(plan.extraEquipment ?? [])];
      const contacts = plan.contacts ? mergeContacts([baseContacts, plan.contacts]) : baseContacts;

      const allowFor = (partId: string): Record<string, number> => {
        const merged: Record<string, number> = {};
        for (const [prefix, map] of Object.entries(contacts)) {
          if (partId === prefix || partId.startsWith(prefix)) Object.assign(merged, map);
        }
        return merged;
      };

      const obstacles: Obstacle[] = compileParts(allEquipment.filter((p) => p.collide)).map(
        (shape) => ({
          shape,
          allow: allowFor(shape.part.id),
        }),
      );

      const glb: GlbRef[] = machines.flatMap((m) => m.glb);
      const userProps: PropDef[] = plan.props ?? [];
      const machineProps: PropDef[] = machines.flatMap((m) => m.props ?? []);
      const props: PropDef[] = [...userProps, ...machineProps];

      const propState = (frame: Frame, extras: number[]): PropState[] => {
        const userStates = plan.propState ? plan.propState(frame, extras) : [];
        const machineStates = machines.flatMap((m) =>
          m.propState ? m.propState(frame, extras, userStates) : [],
        );
        return [...userStates, ...machineStates];
      };

      assembled = (frame, q) => ({ props, states: propState(frame, [...q.subarray(body.dofCount)]) });

      const hasMachineGlbState = machines.some((m) => Boolean(m.glbState));
      const glbState =
        glb.length > 0 && (hasMachineGlbState || plan.glbState)
          ? (frame: Frame, extras: number[], propStates: PropState[]): GlbNodePose[][] => {
              const base: GlbNodePose[][] = [];
              for (const m of machines) {
                if (m.glbState) {
                  const rows = m.glbState(frame, extras, propStates);
                  for (let i = 0; i < m.glb.length; i++) base.push(rows[i] ?? []);
                } else {
                  for (let i = 0; i < m.glb.length; i++) base.push([]);
                }
              }
              if (plan.glbState) {
                const extra = plan.glbState(frame, extras, propStates);
                for (let i = 0; i < base.length; i++) {
                  if (extra[i]?.length) base[i] = [...base[i], ...extra[i]];
                }
              }
              return base;
            }
          : undefined;

      const machineIds = machines.map((m) => m.id);

      // A driven sled or lever stops at its limits; past them, pull the solve back instead of leaving it stranded.
      const stops: Goal[] = machines
        .filter((m) => m.driveExcess)
        .map((m) => ({ frame, q, push }) => {
          for (const excess of m.driveExcess!(frame, [...q.subarray(body.dofCount)], propState(frame, [...q.subarray(body.dofCount)]))) {
            push(40 * excess);
          }
        });

      return {
        hints: plan.hints,
        waypoints: plan.waypoints,
        loopMode: plan.loopMode,
        touches: plan.touches,
        travel: plan.travel,
        isometric: plan.isometric,
        phaseLabels: plan.phaseLabels,
        extras: plan.extras ?? 0,
        extraStart: plan.extraStart ?? [],
        goals: [...plan.goals, ...stops],
        keyGoals: plan.keyGoals,
        effort: plan.effort,
        steady: plan.steady,
        stiffness: plan.stiffness,
        obstacles,
        path: plan.path,
        progress: plan.progress,
        ground: plan.ground,
        props,
        propState,
        tethers: plan.tethers,
        tetherState: plan.tetherState,
        equipment: () => allEquipment,
        ...(glb.length ? { glb } : {}),
        ...(glbState ? { glbState } : {}),
        ...(machineIds.length ? { machineIds } : {}),
        loads: plan.loads,
        support: plan.support,
        tempo: plan.tempo ?? DEFAULT_TEMPO,
        contacts,
        required: plan.required,
        checks: plan.checks,
        laterality: config.laterality ?? "bilateral",
        grasps: plan.grasps,
        grips: plan.grips,
        cameraHint: plan.cameraHint ?? machines[0]?.cameraHint,
        ...(plan.waivers?.length ? { waivers: plan.waivers } : {}),
      };
    },
  };
}
