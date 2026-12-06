import { Vector3 } from "three";
import type { Body } from "./body";
import type { Contact, RequiredContact, ScheduledTouch, Sequence } from "./exercise";

type Scheduled = Pick<Sequence, "required" | "support"> & Partial<Pick<Sequence, "touches" | "flight" | "travel" | "poses">>;

const within = (ranges: [number, number][] | undefined, f: number) => ranges?.some(([from, to]) => f >= from && f <= to) ?? false;

/** The joints of the arm or leg an anchor is on, from its own joint up to the one that meets the trunk. */
export function limbOf(body: Body, anchor: string): string[] {
  const joints: string[] = [];
  for (let j = body.anchors[anchor].joint; j > 0 && body.joints[j].side; j = body.joints[j].parent) joints.push(body.joints[j].name);
  return joints;
}

/** Whether a scheduled touch is down at frame `f`. */
export const isDown = (touch: ScheduledTouch, f: number) => within(touch.down, f);

/** Whether the lifter is in the air at frame `f`. */
export const airborne = (sequence: Pick<Sequence, "flight">, f: number) => within(sequence.flight, f);

/**
 * The required contacts in force at frame `f`: the spec's own all the time, and each touch's while it is down. `key`
 * names one stay on the surface, so a foot that lands somewhere new is measured for sliding from where it landed.
 */
export function requiredAt(sequence: Scheduled, f: number): { contact: RequiredContact; key: string }[] {
  const out = sequence.required.map((contact) => ({ contact, key: contact.label }));
  for (const touch of sequence.touches ?? []) {
    const stay = touch.down.findIndex(([from, to]) => f >= from && f <= to);
    if (stay < 0) continue;
    for (const contact of touch.required) out.push({ contact, key: `${contact.label} (${touch.name}, stay ${stay + 1})` });
  }
  return out;
}

/** Every contact the load analysis may push with, the spec's own first, then each touch's in order. */
export function scheduledContacts(contacts: Contact[], sequence: Partial<Pick<Sequence, "touches">>): Contact[] {
  return [...contacts, ...(sequence.touches ?? []).flatMap((touch) => touch.contacts)];
}

/** Which of `scheduledContacts` are down at frame `f`; the spec's own always are, and nothing is in a flight. */
export function contactsDown(base: number, sequence: Partial<Pick<Sequence, "touches" | "flight">>, f: number): boolean[] {
  if (airborne(sequence, f)) return scheduledContacts(Array.from({ length: base }), sequence).map(() => false);
  const out: boolean[] = Array.from({ length: base }, () => true);
  for (const touch of sequence.touches ?? []) {
    const down = isDown(touch, f);
    for (let i = 0; i < touch.contacts.length; i++) out.push(down);
  }
  return out;
}

/**
 * Where the floor has moved to at frame `f` in a rep that travels (`Sequence.travel`): the poses are in a frame that
 * moves with the lifter, so a planted foot is still on the floor when it moves by this much less than the floor did.
 */
export function floorShift(sequence: Partial<Pick<Sequence, "travel" | "poses">>, f: number, out = new Vector3()) {
  if (!sequence.travel || !sequence.poses) return out.set(0, 0, 0);
  const share = f / sequence.poses.length;
  return out.set(sequence.travel[0] * share, sequence.travel[1] * share, sequence.travel[2] * share);
}

/**
 * Whether a rep's weight moves while what carries it changes, or a load swings: a foot or hand that comes and goes
 * carrying the lifter (a touch with contacts), a flight, travel, a load with momentum or one let go of. Its balance is
 * dynamic (`planBalance`), and its accelerations are read at the pace it moves. Every other rep is balanced pose by
 * pose, as if held still.
 */
export const movesItsWeight = (rep: Partial<Pick<Sequence, "touches" | "flight" | "travel" | "released">> & { loads: { momentum?: boolean }[] }) =>
  Boolean(
    rep.touches?.some((touch) => touch.contacts.length) ||
      rep.flight?.length ||
      rep.travel ||
      rep.released?.length ||
      rep.loads.some((load) => load.momentum),
  );

/** Seconds over which a load that acts through a touch (`LoadAttachment.touch`) comes on after it lands and goes off before it lifts. */
export const TRANSFER = 0.2;

type Scaled = Pick<Sequence, "loads"> & Partial<Pick<Sequence, "touches" | "released">>;

/**
 * How much of its own share each load acts with at every frame of a loop of `frames`, by index into `loads`, or
 * undefined when every load acts in full throughout. A load out of the hands (`released`) acts with none, and one that
 * acts through a touch with all while the touch is down, ramping over `TRANSFER` seconds at either end of each stay
 * and none in between. A pool's members then share what they had between them in proportion to what each acts with.
 */
export function loadScales(rep: Scaled, frames: number, fps: number): number[][] | undefined {
  const { loads } = rep;
  if (!loads.some((load) => load.touch) && !rep.released?.length) return undefined;
  const ramp = Math.max(1, TRANSFER * fps);
  const weightOf = new Map<string, number[]>();
  for (const touch of rep.touches ?? []) {
    const down = Array.from({ length: frames }, (_, f) => isDown(touch, f));
    const run = (step: 1 | -1) => {
      const out: number[] = Array.from({ length: frames }, () => Infinity);
      if (down.every(Boolean)) return out;
      const first = down.findIndex((flag) => !flag);
      let count = 0;
      for (let k = 1; k <= frames; k++) {
        const f = (((first + step * k) % frames) + frames) % frames;
        count = down[f] ? count + 1 : 0;
        out[f] = count;
      }
      return out;
    };
    const after = run(1);
    const before = run(-1);
    weightOf.set(
      touch.name,
      down.map((flag, f) => (flag ? smoothstep(Math.min(1, (Math.min(after[f], before[f]) - 0.5) / ramp)) : 0)),
    );
  }
  const own = Array.from({ length: frames }, (_, f) =>
    loads.map((load, l) => {
      if (rep.released?.some((release) => release.load === l && within(release.frames, f))) return 0;
      if (!load.touch) return 1;
      const weight = weightOf.get(load.touch);
      if (!weight) throw new Error(`a load on ${load.anchor} acts through touch "${load.touch}", which the rep doesn't schedule`);
      return weight[f];
    }),
  );
  const pools = new Map<string, number[]>();
  loads.forEach((load, l) => load.pool && pools.set(load.pool, [...(pools.get(load.pool) ?? []), l]));
  for (const row of own)
    for (const members of pools.values()) {
      const total = members.reduce((sum, l) => sum + loads[l].share, 0);
      const acting = members.reduce((sum, l) => sum + loads[l].share * row[l], 0);
      for (const l of members) row[l] = acting > 0 ? (row[l] * total) / acting : 0;
    }
  return own;
}

const smoothstep = (u: number) => u * u * (3 - 2 * u);
