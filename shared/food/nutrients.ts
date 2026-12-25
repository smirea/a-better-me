/** Sparse nutrient amounts by registry id. The Swift twin is `NutrientAmounts`. */
export type Nutrients = Record<string, number>;

export const scaled = (amounts: Nutrients, factor: number): Nutrients =>
  Object.fromEntries(Object.entries(amounts).map(([id, value]) => [id, value * factor]));

/** An amount as an answer shows it, never as it is calculated or compared: 26.34, not 26.342200000000002, and 0.00213. */
export const shown = (value: number) => (Math.abs(value) < 1 ? Number(value.toPrecision(3)) : Math.round(value * 100) / 100);
export const allShown = (amounts: Nutrients): Nutrients => Object.fromEntries(Object.entries(amounts).map(([id, value]) => [id, shown(value)]));

const SUGAR_ALCOHOLS = ["er", "xy", "ma", "so"];

/** The total when it is known, else the single sugar alcohols that are, summed. */
export function sugarAlcohols(amounts: Nutrients): number | undefined {
  if (amounts.sa !== undefined) return amounts.sa;
  const listed = SUGAR_ALCOHOLS.flatMap((id) => amounts[id] ?? []);
  return listed.length ? listed.reduce((sum, value) => sum + value, 0) : undefined;
}

/** Carbs less fiber, sugar alcohols, and allulose, unless the food reports its own. */
export function netCarbs(amounts: Nutrients): number | undefined {
  if (amounts.nc !== undefined) return amounts.nc;
  if (amounts.c === undefined) return undefined;
  return Math.max(0, amounts.c - (amounts["291"] ?? 0) - (sugarAlcohols(amounts) ?? 0) - (amounts.au ?? 0));
}

/** Once either side reports net carbs, the sum carries them, with the other side's derived; sugar alcohols likewise. */
export function add(left: Nutrients, right: Nutrients): Nutrients {
  const sum = { ...left };
  for (const [id, value] of Object.entries(right)) sum[id] = (sum[id] ?? 0) + value;
  if (left.nc !== undefined || right.nc !== undefined) sum.nc = (netCarbs(left) ?? 0) + (netCarbs(right) ?? 0);
  if (sugarAlcohols(left) !== undefined || sugarAlcohols(right) !== undefined)
    sum.sa = (sugarAlcohols(left) ?? 0) + (sugarAlcohols(right) ?? 0);
  return sum;
}

export function total(all: Nutrients[]): Nutrients {
  const sum = all.reduce(add, {});
  // From each by itself, or the sum would hang on their order: one's net carbs never go below zero.
  if (sum.nc !== undefined) sum.nc = all.reduce((nc, one) => nc + (netCarbs(one) ?? 0), 0);
  return sum;
}

/**
 * `own` with what it leaves out taken from `rest`. Net carbs and total sugar alcohols follow from other nutrients, so
 * they come from `rest` only when `own` could not derive them, or they would contradict it.
 */
export function filled(own: Nutrients, rest: Nutrients): Nutrients {
  const result = { ...rest, ...own };
  if (own.nc === undefined && own.c !== undefined) delete result.nc;
  if (own.sa === undefined && sugarAlcohols(own) !== undefined) delete result.sa;
  return result;
}
