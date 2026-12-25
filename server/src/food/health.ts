import type { z } from "zod";
import { MEASURES, volume, type FoodSize, type Portion } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import { brokenRule, type Db, type RowOf } from "../agent/db";
import type * as M from "../agent/models";
import { nameKey } from "./find";
import { differences, listed } from "./label";
import { loggable, stuckFoods } from "./impact";
import type { FoodTable } from "./keeper";
import { added, foodReader, type FoodReader } from "./reader";
import { sizesIn } from "./sizes";
import { stems } from "./words";

type Issue = z.output<typeof M.FoodIssue>;
type Food = RowOf<"foods">;
const LISTED = 20;
const named = ({ id, name }: Pick<Food, "id" | "name">) => ({ id, name });
const plural = (count: number, one: string, more: string) => `${count} ${count === 1 ? one : more}`;

/** What an agent should look at in the food data, each with the foods and entries it is about. */
export function foodHealth(db: Db): Issue[] {
  const reader = foodReader(db);
  // Sorted here, since the space pays twice for each row it reads through an index.
  const rows = { ...reader.loadAll(), food_entries: db.all("food_entries"), food_favorites: db.all("food_favorites") };
  const entries = rows.food_entries.toSorted((a, b) => b.day.localeCompare(a.day) || b.minute - a.minute);
  const foods = rows.foods
    .filter((food) => food.kind !== "quick_add" && !food.mergedInto && !food.archived)
    .toSorted((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return [
    ...unresolved(entries, reader),
    ...loggable(reader, foods, rows.food_favorites).flatMap(({ name, food, error }): Issue[] =>
      error === undefined ? [] : [{ kind: "not_loggable", message: `${name} can't be logged: ${error}`, foods: food ? [named(food)] : [] }],
    ),
    ...rows.food_products.flatMap(({ id, name, foodId }): Issue[] =>
      reader.home(foodId) ? [] : [{ kind: "not_loggable", message: `The package ${name} (${id}) is of a food that isn't there, ${foodId}. PUT it with a \`foodId\``, foods: [], barcode: id }],
    ),
    ...stuckFoods(db, undefined, reader).map((food): Issue => ({
      kind: "stale_components",
      message: `${food.name} keeps an old version of something it is made of: it contains itself, or an amount in it is in a unit the new version lacks. PATCH its \`components\``,
      foods: [food],
    })),
    ...guessedSizes(entries, reader),
    ...duplicates(foods, reader),
    ...labels(rows.food_products, reader),
    ...brokenRows(rows, reader),
  ];
}

/** What a phone wrote that an agent would be refused. It is kept, since refusing it would delete it from the phone. */
function brokenRows(rows: { [T in FoodTable]: RowOf<T>[] }, reader: FoodReader): Issue[] {
  return (Object.keys(rows) as FoodTable[]).flatMap((table) =>
    rows[table].flatMap((row): Issue[] => {
      const broken = brokenRule(table, row);
      if (!broken) return [];
      const food = reader.foods.get(table === "foods" ? row.id : "foodId" in row ? row.foodId : "");
      return [{
        kind: "broken_rule",
        message: `${table} ${row.id}: ${broken}`,
        foods: food ? [named(food)] : [],
        ...(table === "food_entries" && { entryIds: [row.id] }),
      }];
    }),
  );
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

/** Sizes whose weight is a guess, each with the entries an amount of which is in it, itself or inside what was eaten. */
function guessedSizes(entries: RowOf<"food_entries">[], reader: FoodReader): Issue[] {
  type Guess = { food: Food; size: FoodSize; rows: string[] };
  const guesses = new Map<string, Guess>();
  /** The guesses an amount hangs on. A guessed cup says what a volume weighs, and what space a weight takes. */
  const guessesOf = ({ version, amount: { unit } }: Pick<Portion, "version" | "amount">) => {
    const [food, row] = [reader.foodOf(version), reader.versions.get(version)];
    if (!food || !row) return [];
    const spoon = volume(unit);
    const converts = Boolean(spoon) !== (row.per.unit === "mL") && (spoon || MEASURES.includes(unit));
    return sizesIn(row, food.sizes).flatMap((size) => {
      if (!size.estimated || !(size.id === unit || (converts && volume(size.id)?.state === (spoon?.state ?? "")))) return [];
      const key = `${food.id} ${size.id} ${size.grams ?? size.milliliters}`;
      const known = guesses.get(key) ?? { food, size, rows: [] };
      guesses.set(key, known);
      return [known];
    });
  };
  /** The same for everything a version is made of. */
  const inside = new Map<string, Guess[]>();
  const guessesIn = (version: string): Guess[] => {
    const known = inside.get(version);
    if (known) return known;
    inside.set(version, []);
    const all = (reader.versions.get(version)?.components ?? []).flatMap((line) => [...guessesOf(line), ...guessesIn(line.version)]);
    inside.set(version, all);
    return all;
  };
  for (const { id, portion } of entries) {
    if (!portion) continue;
    const lines = reader.versions.get(portion.version)?.components ?? [];
    const measured = (portion.changes ?? []).flatMap((change) => {
      const line = "amount" in change && !change.version ? lines.find((one) => one.id === change.id) : undefined;
      return line && "amount" in change ? [{ version: line.version, amount: change.amount }] : [];
    });
    for (const guess of new Set([portion, ...added(portion), ...measured].flatMap((one) => [...guessesOf(one), ...guessesIn(one.version)]))) guess.rows.push(id);
  }
  return [...guesses.values()]
    .filter(({ rows }) => rows.length)
    .toSorted((a, b) => b.rows.length - a.rows.length)
    .map(({ food, size: { id, grams, milliliters }, rows }) => ({
      kind: "estimated_size_used",
      message: `${food.name}: ${plural(rows.length, "entry uses", "entries use")} a guess that 1 ${id} is ${grams ? `${grams} g` : `${milliliters} mL`}. A PATCH of its \`sizes\` with \`dryRun\` says what another weight moves`,
      foods: [named(food)],
      size: id,
      entryIds: rows.slice(0, LISTED),
      entryCount: rows.length,
    }));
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

function labels(packages: RowOf<"food_products">[], reader: FoodReader): Issue[] {
  return packages.flatMap((row): Issue[] => {
    const food = reader.foods.get(row.foodId);
    const version = food && !food.archived ? reader.at(food) : undefined;
    if (!food || !version || !row.label) return [];
    const found = differences(reader, version, row.label);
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
