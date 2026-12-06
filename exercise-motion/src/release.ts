import { Quaternion, Vector3 } from "three";
import type { PropState } from "./equipment";
import type { Sequence } from "./exercise";
import { G } from "./dynamics";

const within = (ranges: [number, number][], f: number) => ranges.some(([from, to]) => f >= from && f <= to);

/** Whether prop `prop` is out of the hands at frame `f` (`Sequence.released`). */
export const isReleased = (sequence: Pick<Sequence, "released">, prop: string, f: number) =>
  sequence.released?.some((release) => release.prop === prop && within(release.frames, f)) ?? false;

/** Which loads are out of the hands at frame `f`, by index into `Sequence.loads`; undefined when none ever is. */
export function loadsGone(sequence: Pick<Sequence, "released" | "loads">, f: number): boolean[] | undefined {
  if (!sequence.released?.length) return undefined;
  return sequence.loads.map((_, i) => sequence.released!.some((release) => release.load === i && within(release.frames, f)));
}

/**
 * The path of a prop out of the hands, written over `states` in place for each range of `frames`: it leaves where the
 * hands let it go at the speed they moved it, falls under gravity until it reaches the height it rests at, and lies
 * there, where `rest` puts it, until the hands hold it again. Across the floor it goes straight from where it left to
 * where it rests in the time it falls, and it turns to how it lies there on the way.
 */
export function freePath(states: PropState[], frames: [number, number][], rest: PropState, fps: number) {
  const count = states.length;
  const lies = new Quaternion(...rest.quat);
  for (const [from, to] of frames) {
    const left = states[(from - 1 + count) % count];
    const before = states[(from - 2 + count) % count];
    const start = new Vector3(...left.pos);
    const speed = new Vector3(...left.pos).sub(new Vector3(...before.pos)).multiplyScalar(fps);
    const drop = start.y - rest.pos[1];
    if (drop < 0) throw new Error(`a prop let go ${(-drop * 100).toFixed(0)} cm below where it comes to rest`);
    // The time it takes to fall that far, leaving at the hands' downward speed.
    const fall = (speed.y + Math.sqrt(speed.y * speed.y + 2 * G * drop)) / G;
    const turned = new Quaternion(...left.quat);
    for (let f = from; f <= to; f++) {
      const t = (f - from + 1) / fps;
      const state = states[f % count];
      if (t >= fall) {
        state.pos = [...rest.pos];
        state.quat = [...rest.quat];
        continue;
      }
      const u = t / fall;
      state.pos = [start.x + (rest.pos[0] - start.x) * u, start.y + speed.y * t - (G * t * t) / 2, start.z + (rest.pos[2] - start.z) * u];
      const q = turned.clone().slerp(lies, u);
      state.quat = [q.x, q.y, q.z, q.w];
    }
  }
}
