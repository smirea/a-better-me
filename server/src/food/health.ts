import type { z } from "zod";
import { carry } from "../../../shared/food/carry";
import { FoodError, foodMath, volume, type Portion } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import type { Db, RowOf } from "../agent/db";
import type * as M from "../agent/models";
import { nameKey } from "./find";
import { differences, listed } from "./label";
import { foodReader, kitchen, type FoodReader } from "./reader";
import { stems } from "./words";

type Issue = z.output<typeof M.FoodIssue>;
type Food = RowOf<"foods">;
const LISTED = 20;
const named = ({ id, name }: Pick<Food, "id" | "name">) => ({ id, name });
const plural = (count: number, one: string, more: string) => `${count} ${count === 1 ? one : more}`;

/** What an agent should look at in the food data, each with the foods and entries it is about. */
export function foodHealth(db: Db): Issue[] {
  const foods = db.all("foods", "kind != 'quick_add' AND merged_into IS NULL AND archived = 0 ORDER BY name, id");
  const entries = db.all("food_entries", "1 ORDER BY day DESC, minute DESC");
  const reader = foodReader(db);
  reader.loadPortions(entries.map((row) => row.portion));
  reader.load(foods.flatMap((food) => food.versionId ?? []));
  return [
    ...unresolved(entries, reader),
    ...foods.flatMap((food): Issue[] =>
      food.versionId && reader.versions.has(food.versionId)
        ? []
        : [{ kind: "no_current_version", message: `${food.name} has no numbers to log. PATCH it with a \`version\``, foods: [named(food)] }],
    ),
    ...stale(db),
    ...guessedSizes(entries, reader),
    ...duplicates(foods, reader),
    ...labels(db, reader),
  ];
}

function unresolved(entries: RowOf<"food_entries">[], reader: FoodReader): Issue[] {
  const failed = entries.flatMap((row) => {
    const { error } = reader.read(row.portion);
    return error === undefined ? [] : [{ row, error, food: row.portion && reader.foodOf(row.portion.version) }];
  });
  return [...Map.groupBy(failed, ({ error }) => error)].map(([error, all]) => ({
    kind: "unresolved_portion",
    message: `${plural(all.length, "entry", "entries")} left out of the totals, last on ${all[0]!.row.day}: ${error}`,
    foods: [...new Map(all.flatMap(({ food }) => (food ? [[food.id, named(food)]] : []))).values()],
    entryIds: all.slice(0, LISTED).map(({ row }) => row.id),
    entryCount: all.length,
  }));
}

function stale(db: Db): Issue[] {
  const { foods, source } = kitchen(db);
  return carry(foods.values(), source).stuck.map((id) => {
    const name = foods.get(id)?.name ?? id;
    return {
      kind: "stale_components",
      message: `${name} keeps an old version of something it is made of: it contains itself, or an amount in it is in a unit the new version lacks. PATCH its \`components\``,
      foods: [{ id, name }],
    };
  });
}

/** Sizes whose weight is a guess and that decided what an entry holds. A dish per serving has a guess that decides nothing. */
function guessedSizes(entries: RowOf<"food_entries">[], reader: FoodReader): Issue[] {
  const guessed = new Map<string, { food: Food; size: string; rows: string[] }>();
  // The same food with every guess 10% heavier: what moves hangs on one.
  const heavier = foodMath({
    ...reader.source,
    food(id) {
      const food = reader.foods.get(id);
      return food && { ...food, sizes: food.sizes.map((size) => (size.estimated ? more(size) : size)) };
    },
  });
  for (const { id, portion } of entries) {
    if (!portion) continue;
    const foods = [portion, ...(portion.changes ?? [])].flatMap((ref) => {
      const food = "amount" in ref && ref.version ? reader.foodOf(ref.version) : undefined;
      const size = food?.sizes.find((one) => one.estimated && (one.id === unitOf(ref) || (volume(one.id) && volume(unitOf(ref)))));
      return size ? [{ food: food!, size: size.id }] : [];
    });
    if (!foods.length) continue;
    const now = reader.read(portion);
    if (now.error !== undefined || !movesWith(heavier, portion, now.nutrients)) continue;
    for (const { food, size } of foods) {
      const key = `${food.id} ${size}`;
      const found = guessed.get(key) ?? { food, size, rows: [] };
      found.rows.push(id);
      guessed.set(key, found);
    }
  }
  return [...guessed.values()]
    .toSorted((a, b) => b.rows.length - a.rows.length)
    .map(({ food, size, rows }) => {
      const { grams, milliliters } = food.sizes.find((one) => one.id === size)!;
      return {
        kind: "estimated_size_used",
        message: `${food.name}: ${plural(rows.length, "entry hangs", "entries hang")} on a guess that 1 ${size} is ${grams ? `${grams} g` : `${milliliters} mL`}`,
        foods: [named(food)],
        size,
        entryIds: rows.slice(0, LISTED),
        entryCount: rows.length,
      };
    });
}
const unitOf = (ref: { amount?: Portion["amount"] } | object) => ("amount" in ref && ref.amount ? ref.amount.unit : "");
const more = <S extends { grams?: number; milliliters?: number }>(size: S): S => ({
  ...size,
  ...(size.grams && { grams: size.grams * 1.1 }),
  ...(size.milliliters && { milliliters: size.milliliters * 1.1 }),
});
function movesWith(math: ReturnType<typeof foodMath>, portion: Portion, now: Nutrients) {
  try {
    const then = math.resolve(portion).nutrients;
    return Object.keys(now).some((id) => Math.abs(now[id]! - (then[id] ?? 0)) > 1e-6 * Math.max(1, now[id]!));
  } catch (error) {
    // The guess even decides whether it can be added up.
    if (error instanceof FoodError) return true;
    throw error;
  }
}

/** Foods with one name and brand, and plain foods with nearly one name and nearly the same numbers. */
function duplicates(foods: Food[], reader: FoodReader): Issue[] {
  const issues: Issue[] = [];
  const told = new Set<string>();
  const tell = (all: Food[], message: string) => {
    const key = all.map((food) => food.id).toSorted().join(" ");
    if (told.has(key)) return;
    told.add(key);
    issues.push({ kind: "duplicate", message: `${message}. Merge them with POST /foods/${all[0]!.id}/merge if they are one food`, foods: all.map(named) });
  };
  for (const all of Map.groupBy(foods, (food) => `${nameKey(food.name, food.brand)}|${food.kind === "dish"}|${food.kind === "recipe"}|${food.placeId ?? ""}`).values())
    if (all.length > 1) tell(all, `${all.length} foods are called ${all[0]!.name}`);
  const plain = foods.filter((food) => food.kind === "plain").map((food) => ({ food, name: new Set(stems(food.name)), numbers: food.versionId ? reader.numbers(food.versionId) : undefined }));
  plain.forEach((a, index) => {
    for (const b of plain.slice(index + 1)) {
      const shared = [...a.name].filter((word) => b.name.has(word)).length;
      // Half of all their words: "Whole Milk" and "Milk, whole, 3.25%", not "Olive Oil" and "Avocado Oil".
      if (shared * 2 < new Set([...a.name, ...b.name]).size) continue;
      if (!a.numbers || !b.numbers || "error" in a.numbers || "error" in b.numbers) continue;
      if (a.numbers.per.unit === b.numbers.per.unit && alike(a.numbers.nutrients, b.numbers.nutrients))
        tell([a.food, b.food], `${a.food.name} and ${b.food.name} have nearly the same numbers`);
    }
  });
  return issues;
}
/** Within 5% or half a gram (5 kcal) on energy, protein, fat, and carbs. */
const alike = (a: Nutrients, b: Nutrients) =>
  ["k", "p", "f", "c"].every((id) => {
    const [x, y] = [a[id] ?? 0, b[id] ?? 0];
    return Math.abs(x - y) <= Math.max(id === "k" ? 5 : 0.5, 0.05 * Math.max(x, y));
  });

function labels(db: Db, reader: FoodReader): Issue[] {
  return db.all("food_products", "label IS NOT NULL").flatMap((row): Issue[] => {
    const food = reader.foods.get(row.foodId);
    if (!food?.versionId || food.archived || !row.label) return [];
    const found = differences(reader, food.versionId, row.label);
    if (typeof found !== "string" && !found.length) return [];
    return [
      {
        kind: "label_disagrees",
        message: `The label of ${row.name} (${row.id}) doesn't agree with ${food.name}: ${listed(found)}. Split it off with POST /foods/${food.id}/split`,
        foods: [named(food)],
        barcode: row.id,
        ...(typeof found !== "string" && { differences: found }),
      },
    ];
  });
}
