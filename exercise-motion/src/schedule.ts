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
 * Whether a rep's weight moves while what carries it changes, or a load swings: a foot or hand that comes and goes, a
 * flight, travel, a load with momentum or one let go of. Its balance is dynamic (`planBalance`), and its accelerations are read at the
 * pace it moves. Every other rep is balanced pose by pose, as if held still.
 */
export const movesItsWeight = (rep: Partial<Pick<Sequence, "touches" | "flight" | "travel" | "released">> & { loads: { momentum?: boolean }[] }) =>
  Boolean(rep.touches?.length || rep.flight?.length || rep.travel || rep.released?.length || rep.loads.some((load) => load.momentum));
