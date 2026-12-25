import type { Amount } from "../../../shared/food/food";
import type { RowOf } from "../agent/db";

type Version = RowOf<"food_versions">;

export const newVersion = (row: Pick<Version, "id" | "foodId" | "contents"> & Partial<Version>, now: string): Version => ({
  ingredients: null, source: "owner", sourceUrl: null, sourceNote: null, createdAt: now, updatedAt: now,
  ...row,
});

export type Ref = { version?: string; product?: string; amount?: Amount };
/** The same portion with each food in it, itself and the ones in its changes, as `to` says, or the very same one. */
export function repointed<P extends Ref & { changes?: object[] }>(portion: P, to: (ref: Ref) => Ref | undefined): P {
  const own = to(portion);
  const changes = portion.changes?.map((change) => {
    const next = to(change);
    return next ? { ...change, ...next } : change;
  });
  if (!own && !changes?.some((change, index) => change !== portion.changes![index])) return portion;
  return { ...portion, ...own, ...(changes && { changes }) };
}
