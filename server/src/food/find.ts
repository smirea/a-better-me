import type { z } from "zod";
import { isPoured, sameAmount } from "../../../shared/food/carry";
import type { FoodChange, FoodSize, Portion } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import plainFoods from "../../../shared/food/plain-foods.json";
import type { Db, RowOf } from "../agent/db";
import type * as M from "../agent/models";
import { ApiError } from "../http";
import type { FoodNames } from "./lookup";
import { foodReader, versionsOf, type FoodReader } from "./reader";
import { freeSlug, slug, stems, words } from "./words";

type Food = RowOf<"foods">;
/** Which food a request means, one of them given. */
type Named = { foodId?: string; version?: string; barcode?: string };
type ChangeInput = z.output<typeof M.FoodChange> | (Named & { id?: string; amount: { quantity: number; unit: string } });

/** A package's id: any barcode as 14 digits, or `<store>-<item code>`. */
export function packageId(text: string): string {
  // "365" is a store too, and `365-201234` its item, where `ScannedBarcode` made it so on the phone.
  if (/^\d{1,5}-2\d{5,6}$/.test(text)) return text;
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

export type PlainFood = { id: string; name: string; shortName?: string; aliases: string[]; sizes: FoodSize[]; nutrients: Nutrients };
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

/** The food with this id. A plain food nothing used yet is saved by naming it. */
export function foodRow(db: Db, id: string, now: string): Food {
  const rows = db.get("foods", id) ? undefined : plainRows(id, now);
  if (rows) db.commit(db.put("foods", rows.food), db.put("food_versions", rows.version));
  return db.find("foods", id, "food");
}

/** The food with this id, or the one it was merged into. */
export function live(db: Db, id: string, seen: string[] = []): Food {
  const food = db.find("foods", id, "food");
  return food.mergedInto && !seen.includes(id) ? live(db, food.mergedInto, [...seen, id]) : food;
}

/** A food to change, which a merged one no longer is. */
export function editable(db: Db, id: string, now: string): Food {
  const food = foodRow(db, id, now);
  if (food.mergedInto)
    throw new ApiError(409, `${food.name} was merged into ${live(db, id).name}. Use ${food.mergedInto}`, { mergedInto: food.mergedInto });
  if (food.kind === "quick_add")
    throw new ApiError(409, `${food.name} is a quick add. Change it with \`quickAdd\` in PATCH /food-entries/{id}`);
  return food;
}

export function packageRow(db: Db, barcode: string): RowOf<"food_products"> {
  const id = packageId(barcode);
  const row = db.get("food_products", id);
  if (!row) throw new ApiError(404, `No package ${id} yet. POST /foods with only \`package: { "barcode": "${barcode}" }\` looks it up and saves the food it is`);
  return row;
}

/** The food a request names, with the version and package a portion of it holds. */
export function named(db: Db, { foodId, version, barcode }: Named, now: string): { food: Food; version: string; product?: string } {
  if (version) {
    const row = db.find("food_versions", version, "food version");
    return { food: live(db, row.foodId), version };
  }
  const known = barcode === undefined ? undefined : packageRow(db, barcode);
  const product = known?.id;
  const food = live(db, known ? known.foodId : foodRow(db, foodId!, now).id);
  if (!food.versionId)
    throw new ApiError(422, `${food.name} has no current version. Give it one with PATCH /foods/${food.id} and \`version\``);
  return { food, version: food.versionId, ...(product && { product }) };
}

const lacks = (name: string, id: string, known: string[]) =>
  `${name} has no component "${id}". ${known.length ? `It has ${known.join(", ")}` : "It is made of nothing listed"}. To add a food, name it without an \`id\``;

/** Refuses a share of a component this version doesn't have, which would change nothing. */
export function checkParts(reader: FoodReader, version: string, ids: string[]) {
  reader.load([version]);
  const parts = reader.versions.get(version)?.components ?? [];
  const unknown = ids.find((id) => !parts.some((part) => part.id === id));
  if (unknown === undefined) return;
  const known = parts.map((line) => `${line.id} (${reader.foodOf(line.version)?.name ?? "unknown"}${line.optional ? `, ${line.optional}` : ""})`);
  throw new ApiError(422, lacks(reader.foodOf(version)?.name ?? version, unknown, known));
}

/**
 * Changes as a portion holds them, each of a component the version has or of a food that is added. `held` are the ones
 * an entry has, whose added foods can be named by the id they got.
 */
function changesOf(db: Db, reader: FoodReader, version: string, inputs: ChangeInput[], now: string, held: FoodChange[] = []): FoodChange[] {
  reader.load([version]);
  const parts = reader.versions.get(version)?.components ?? [];
  const added = held.flatMap((change) => ("amount" in change && change.version && !parts.some((part) => part.id === change.id) ? [change] : []));
  const taken = new Set([...parts.map((part) => part.id), ...inputs.flatMap((input) => input.id ?? [])]);
  return inputs.flatMap((input): FoodChange[] => {
    const { id } = input;
    const names: Named = "part" in input ? {} : input;
    const before = "amount" in input ? added.find((change) => change.id === id) : undefined;
    if (id && !before) checkParts(reader, version, [id]);
    const part = parts.find((line) => line.id === id);
    const one = names.foodId || names.version || names.barcode ? named(db, names, now) : before && { food: undefined, version: before.version!, product: before.product };
    // As made is no change.
    if ("part" in input) return input.part === (part!.optional === "extra" ? 0 : 1) ? [] : [input];
    const key = id ?? freeSlug(one!.food!.name, taken);
    taken.add(key);
    return [{ id: key, amount: input.amount, ...(one && { version: one.version, ...(one.product && { product: one.product }) }) }];
  });
}

/** Whether a package is a `container` to measure in. */
export const weighs = (row: Pick<RowOf<"food_products">, "grams" | "milliliters">) => Boolean(row.grams || row.milliliters);

type PortionInput = Named & { amount?: Portion["amount"]; changes?: ChangeInput[] };

/** A request's food, amount, and changes as a portion that can be added up, or the error that says what would be right. */
export function portionOf(db: Db, input: PortionInput, now: string): Portion {
  const reader = foodReader(db);
  const { food, version, product } = named(db, input, now);
  if (!input.amount) {
    reader.load([version], product ? [product] : []);
    throw new ApiError(422, `Say how much ${food.name}: \`amount\` with a quantity and one of ${reader.shown(version, product)}`);
  }
  const changes = changesOf(db, reader, version, input.changes ?? [], now);
  const portion: Portion = { version, ...(product && { product }), amount: input.amount, ...(changes.length && { changes }) };
  if (portion.amount.unit === "container" && !product && reader.read({ version, amount: portion.amount }).error !== undefined) {
    const packages = db.all("food_products", "food_id = ? ORDER BY id", [food.id]).filter(weighs);
    if (packages.length)
      throw new ApiError(
        422,
        `Say which container of ${food.name} by its \`barcode\` instead of \`foodId\`: ${packages.map((row) => `${row.id} (${row.name}, ${row.grams ? `${row.grams} g` : `${row.milliliters} mL`})`).join(", ")}`,
      );
  }
  return checked(reader, portion);
}

/** The portion with other changes. */
export function withChanges(db: Db, portion: Portion, inputs: ChangeInput[], now: string): Portion {
  const reader = foodReader(db);
  const changes = changesOf(db, reader, portion.version, inputs, now, portion.changes);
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
 * a recipe, and a plain food or a product either of the two. One merged away comes last, and means what it became.
 */
export function sameName(foods: FoodNames[], asked: Pick<Food, "kind" | "name"> & Partial<Pick<Food, "brand" | "placeId">>) {
  const group = (kind: Food["kind"]) => (kind === "plain" ? "product" : kind);
  return foods
    .filter(
      (food) =>
        group(food.kind) === group(asked.kind) &&
        (food.placeId ?? null) === (asked.placeId ?? null) &&
        nameKey(food.name, food.brand) === nameKey(asked.name, asked.brand),
    )
    .toSorted((a, b) => Number(Boolean(a.mergedInto)) - Number(Boolean(b.mergedInto)) || Number(Boolean(a.archived)) - Number(Boolean(b.archived)))[0];
}

const OF_IT = "FROM food_entries WHERE json_extract(portion, '$.version') = value";
/** Per version. `scripts/db-check.ts` checks them. `last` sorts by the day, then the minute, then when it was logged. */
export const EATEN = {
  times: `SELECT value AS version, (SELECT COUNT(*) ${OF_IT}) AS times FROM json_each(?)`,
  last: `SELECT value AS version, (SELECT day || substr('000' || minute, -4) || created_at || ' ' || id ${OF_IT} ORDER BY day DESC, minute DESC, created_at DESC LIMIT 1) AS last FROM json_each(?)`,
};
/** How often each version was eaten, which reads every entry of them. */
export const timesEaten = (db: Db, versionIds: string[]) =>
  new Map(db.exec(EATEN.times, [JSON.stringify(versionIds)]).map((row) => [String(row.version), Number(row.times)]));

export type LastEaten = Map<string, { at: string; day: string; entryId: string }>;
/** What was eaten last of each food, and of each version of it, by id. */
export function lastEaten(db: Db, foodIds: Iterable<string>): LastEaten {
  const foodOf = new Map(versionsOf(db, foodIds).map((row) => [row.id, row.foodId]));
  const last: LastEaten = new Map();
  for (const row of db.exec(EATEN.last, [JSON.stringify([...foodOf.keys()])])) {
    if (row.last === null) continue;
    const [version, at] = [String(row.version), String(row.last)];
    const one = { at, day: at.slice(0, 10), entryId: at.slice(at.indexOf(" ") + 1) };
    for (const id of [version, foodOf.get(version)!]) if (!last.has(id) || last.get(id)!.at < at) last.set(id, one);
  }
  return last;
}

/**
 * What was eaten of a food, as a new log of it now would ask for it, or null when its current version can't be eaten
 * like that. `reader` has loaded the portion, the food's current version, and those of what was added.
 */
export function askedAgain(reader: FoodReader, food: Food, last: Portion): z.output<typeof M.FoodPortionInput> | null {
  if (!food.versionId) return null;
  const parts = new Set(reader.versions.get(food.versionId)?.components?.map((line) => line.id));
  const mine = (product: string | undefined, of: Food) => (product && reader.products.get(product)?.foodId === of.id ? product : undefined);
  const product = mine(last.product, food);
  const read = (one: Portion) => {
    const found = reader.read(one);
    return found.error === undefined ? found : undefined;
  };
  // A size from before a merge, or the container of a package that is another food's now, may weigh something else here.
  const same = (was: Portion, now: Portion) =>
    now.product !== was.product || reader.versions.get(was.version)?.sizes ? sameAmount(was, read(was), (amount) => read({ ...now, amount }), isPoured(reader.versions.get(now.version), now.product ? reader.products.get(now.product) : undefined)) : was.amount;
  type Asked = NonNullable<z.output<typeof M.FoodPortionInput>["changes"]>[number];
  const changes = (last.changes ?? []).flatMap((change): { now: NonNullable<Portion["changes"]>[number]; input: Asked }[] => {
    const id = parts.has(change.id) ? { id: change.id } : undefined;
    if ("part" in change) return id ? [{ now: change, input: change }] : [];
    const of = change.version ? reader.foodOf(change.version) : undefined;
    if (!of?.versionId) return id && !change.version ? [{ now: change, input: { ...id, amount: change.amount } }] : [];
    const scanned = mine(change.product, of);
    const amount = same({ version: change.version!, product: change.product, amount: change.amount }, { version: of.versionId, product: scanned, amount: change.amount });
    if (!amount) return [];
    return [
      {
        now: { id: change.id, amount, version: of.versionId, ...(scanned && { product: scanned }) },
        input: { ...id, amount, ...(scanned ? { barcode: scanned } : { foodId: of.id }) },
      },
    ];
  });
  const now: Portion = { ...last, version: food.versionId, product, changes: changes.map((one) => one.now) };
  const amount = same(last, now);
  if (!amount || !read({ ...now, amount })) return null;
  return { ...(product ? { barcode: product } : { foodId: food.id }), amount, ...(changes.length && { changes: changes.map((one) => one.input) }) };
}

/**
 * How well the words asked for match a food, or null when one matches nothing. Each has to start a word of its name,
 * brand, or of what else it is called: its aliases, its packages, and the foods merged into it.
 */
export function matches(asked: string[], food: { name: string; shortName?: string | null; brand?: string | null }, others: string[]): number | null {
  const name = stems(`${food.name} ${food.shortName ?? ""}`);
  const all = [...name, ...stems(food.brand), ...others.flatMap(stems)];
  if (!asked.every((word) => all.some((one) => one.startsWith(word)))) return null;
  const own = stems(food.name).join(" ");
  const query = asked.join(" ");
  return [own, ...others.map((other) => stems(other).join(" "))].includes(query) ? 3 : own.startsWith(query) ? 2 : asked.every((word) => name.some((one) => one.startsWith(word))) ? 1 : 0;
}
