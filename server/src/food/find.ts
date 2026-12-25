import type { z } from "zod";
import type { FoodChange, FoodSize, Portion } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import plainFoods from "../../../shared/food/plain-foods.json";
import type { Db, RowOf } from "../agent/db";
import type * as M from "../agent/models";
import { ApiError } from "../http";
import { EATS, foodReader, type FoodReader } from "./reader";
import { freeSlug, slug, stems, words } from "./words";

type Food = RowOf<"foods">;
/** Which food a request means, one of them given. */
type Named = { foodId?: string; version?: string; barcode?: string };
type ChangeInput = z.output<typeof M.FoodChange> | (Named & { id?: string; amount: { quantity: number; unit: string } });

/** A package's id: any barcode as 14 digits, or `<store>-<item code>`. */
export function packageId(text: string): string {
  const digits = text.replaceAll(/[\s-]/g, "");
  if (/^\d{6,14}$/.test(digits)) return digits.padStart(14, "0");
  const code = text.trim().toLowerCase().replaceAll(/\s+/g, "-");
  if (/[a-z]/.test(code) && /^[a-z0-9]+(-[a-z0-9]+)*-\d+$/.test(code)) return code;
  throw new ApiError(
    422,
    `"${text}" is not a barcode: 6 to 14 digits, or a store's own code as \`<store>-<item code>\`, such as \`trader-joes-51234\``,
  );
}

/** Barcodes starting with 2, and short codes, are a store's own, which another store gives another item. */
export const inStore = (id: string) => !/^\d+$/.test(id) || /^(02|002|0{6,}2|0{8})/.test(id);

/**
 * The package a label names, whose barcode may be a store's own: that holds the item's code and this package's price or
 * weight (`2 IIIII PPPPP C`), as `ScannedBarcode` reads it, and says nothing without the store.
 */
export function printedPackage(text: string, store: string | undefined): string | undefined {
  const id = packageId(text);
  if (!inStore(id) || !/^\d+$/.test(id)) return id;
  const item = id.startsWith("002") ? id.slice(2, 8) : id.startsWith("02") ? id.slice(1, 8) : id.replace(/^0+/, "");
  return store && `${slug(store)}-${item}`;
}

type PlainFood = { id: string; name: string; shortName?: string; aliases: string[]; sizes: FoodSize[]; nutrients: Nutrients };
/** The generic foods the app knows before anyone has eaten one, by `usda-<fdcId>`. */
export const PLAIN = new Map((plainFoods as unknown as PlainFood[]).map((food) => [food.id, food]));

/** A food's row before anything but its name is known. */
export const newFood = (values: Pick<Food, "id" | "kind" | "name"> & Partial<Food>, now: string): Food => ({
  shortName: null, brand: null, icon: null, image: null, placeId: null, versionId: null, mergedInto: null, sizes: [],
  archived: false, notes: "", ingredientSections: null, steps: null, prepMinutes: null, cookMinutes: null, link: null,
  createdAt: now, updatedAt: now, ...values,
});

/** The rows that save a food of the plain list, or undefined when it has none with this id. */
export function plainRows(id: string, now: string): { food: Food; version: RowOf<"food_versions"> } | undefined {
  const plain = PLAIN.get(id);
  if (!plain) return undefined;
  const { name, shortName = null, sizes, nutrients } = plain;
  const versionId = `${id}-v1`;
  return {
    food: newFood({ id, kind: "plain", name, shortName, sizes, versionId }, now),
    version: {
      id: versionId, foodId: id, contents: { per: { quantity: 100, unit: "g" }, nutrients }, ingredients: null,
      source: "usda", sourceUrl: `https://fdc.nal.usda.gov/food-details/${id.slice(5)}/nutrients`, sourceNote: null,
      createdAt: now, updatedAt: now,
    },
  };
}

/** The food with this id, or the one it was merged into. */
export function live(db: Db, id: string, seen: string[] = []): Food {
  const food = db.find("foods", id, "food");
  return food.mergedInto && !seen.includes(id) ? live(db, food.mergedInto, [...seen, id]) : food;
}

/** A food to change, which a merged one no longer is. */
export function editable(db: Db, id: string): Food {
  const food = db.find("foods", id, "food");
  if (food.mergedInto)
    throw new ApiError(409, `${food.name} was merged into ${live(db, id).name}. Use ${food.mergedInto}`, { mergedInto: food.mergedInto });
  if (food.kind === "quick_add")
    throw new ApiError(409, `${food.name} is a quick add. Change it with \`quickAdd\` in PATCH /food-entries/{id}`);
  return food;
}

/** The food a request names, with the version and package a portion of it holds. */
export function named(db: Db, { foodId, version, barcode }: Named): { food: Food; version: string; product?: string } {
  if (version) {
    const row = db.find("food_versions", version, "food version");
    return { food: live(db, row.foodId), version };
  }
  const product = barcode === undefined ? undefined : packageId(barcode);
  const known = product && db.get("food_products", product);
  if (product && !known)
    throw new ApiError(404, `No package ${product} yet. POST /foods with only \`package: { "barcode": "${barcode}" }\` looks it up and saves the food it is`);
  const food = live(db, known ? known.foodId : foodId!);
  if (!food.versionId)
    throw new ApiError(422, `${food.name} has no current version. Give it one with PATCH /foods/${food.id} and \`version\``);
  return { food, version: food.versionId, ...(product && { product }) };
}

/** Changes as a portion holds them, each of a component the version has or of a food that is added. */
function changesOf(db: Db, reader: FoodReader, version: string, inputs: ChangeInput[]): FoodChange[] {
  reader.load([version]);
  const parts = reader.versions.get(version)?.components ?? [];
  const taken = new Set(parts.map((part) => part.id));
  return inputs.flatMap((input): FoodChange[] => {
    const { id } = input;
    const names: Named = "part" in input ? {} : input;
    const one = names.foodId || names.version || names.barcode ? named(db, names) : undefined;
    const part = parts.find((line) => line.id === id);
    if (id && !part && !one) {
      const known = parts.map((line) => `${line.id} (${reader.foodOf(line.version)?.name ?? "unknown"}${line.optional ? `, ${line.optional}` : ""})`);
      const name = reader.foodOf(version)?.name;
      throw new ApiError(422, known.length ? `${name} has no component "${id}". It has ${known.join(", ")}` : `${name} has no components to change`);
    }
    // As made is no change.
    if ("part" in input) return input.part === (part!.optional === "extra" ? 0 : 1) ? [] : [input];
    const key = id ?? freeSlug(one!.food.name, taken);
    taken.add(key);
    return [{ id: key, amount: input.amount, ...(one && { version: one.version, ...(one.product && { product: one.product }) }) }];
  });
}

type PortionInput = Named & { amount?: Portion["amount"]; changes?: ChangeInput[] };

/** A request's food, amount, and changes as a portion that can be added up, or the error that says what would be right. */
export function portionOf(db: Db, input: PortionInput): Portion {
  const reader = foodReader(db);
  const { food, version, product } = named(db, input);
  if (!input.amount) {
    reader.load([version], product ? [product] : []);
    throw new ApiError(422, `Say how much ${food.name}: \`amount\` with a quantity and one of ${reader.shown(version, product)}`);
  }
  const changes = changesOf(db, reader, version, input.changes ?? []);
  const portion: Portion = { version, ...(product && { product }), amount: input.amount, ...(changes.length && { changes }) };
  return checked(reader, portion);
}

/** The portion with other changes. */
export function withChanges(db: Db, portion: Portion, inputs: ChangeInput[]): Portion {
  const reader = foodReader(db);
  const changes = changesOf(db, reader, portion.version, inputs);
  return checked(reader, { ...portion, changes: changes.length ? changes : undefined });
}

/** Refuses a portion that can't be added up. */
export function checked(reader: FoodReader, portion: Portion): Portion {
  const { error } = reader.read(portion);
  if (error !== undefined) throw new ApiError(422, error);
  return portion;
}

/** How a name reads when two are compared: "Large Eggs" and "large egg" are one. */
export const nameKey = (name: string, brand: string | null | undefined) => `${stems(name).join(" ")}|${words(brand ?? "").join(" ")}`;

/**
 * The food a request to make one means, by name and brand. A dish is only ever another of its own place, a recipe only
 * a recipe, and a plain food or a product either of the two.
 */
export function sameName(foods: Food[], asked: Pick<Food, "kind" | "name"> & Partial<Pick<Food, "brand" | "placeId">>) {
  const group = (kind: Food["kind"]) => (kind === "plain" ? "product" : kind);
  return foods
    .filter(
      (food) =>
        !food.mergedInto &&
        group(food.kind) === group(asked.kind) &&
        food.placeId === (asked.placeId ?? null) &&
        nameKey(food.name, food.brand) === nameKey(asked.name, asked.brand),
    )
    .toSorted((a, b) => Number(a.archived) - Number(b.archived))[0];
}

const timesOf = (where: string) =>
  `SELECT json_extract(portion, '$.version') AS version, COUNT(*) AS n, MAX(day) AS last FROM food_entries${where} GROUP BY json_extract(portion, '$.version')`;
export const TIMES_EATEN = { all: timesOf(""), some: timesOf(` WHERE ${EATS}`) };
/** How often each version was eaten, and when last. */
export function timesEaten(db: Db, versionIds?: string[]) {
  const rows = versionIds ? db.select(TIMES_EATEN.some, [JSON.stringify(versionIds)]) : db.select(TIMES_EATEN.all);
  return new Map(rows.map((row) => [String(row.version), { timesEaten: Number(row.n), lastEaten: String(row.last) }]));
}

type Eaten = { timesEaten: number; lastEaten: string | null };
export const summed = (all: (Eaten | undefined)[]): Eaten =>
  all.reduce<Eaten>(
    (sum, one) =>
      one
        ? {
            timesEaten: sum.timesEaten + one.timesEaten,
            lastEaten: [sum.lastEaten ?? "", one.lastEaten ?? ""].toSorted()[1] || null,
          }
        : sum,
    { timesEaten: 0, lastEaten: null },
  );

/**
 * How well the words asked for match a food, or null when one matches nothing. Each has to start a word of its name,
 * brand, or packages, or of a food merged into it, whose names people still use.
 */
export function matches(asked: string[], food: Food, others: string): number | null {
  const name = stems(`${food.name} ${food.shortName ?? ""}`);
  const all = [...name, ...stems(food.brand), ...stems(others)];
  if (!asked.every((word) => all.some((one) => one.startsWith(word)))) return null;
  const own = stems(food.name).join(" ");
  const query = asked.join(" ");
  return own === query ? 3 : own.startsWith(query) ? 2 : asked.every((word) => name.some((one) => one.startsWith(word))) ? 1 : 0;
}
