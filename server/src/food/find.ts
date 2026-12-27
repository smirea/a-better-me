import type { z } from "zod";
import { amountNow } from "../../../shared/food/carry";
import type { FoodChange, FoodSize, Portion } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import plainFoods from "../../../shared/food/plain-foods.json";
import type { Db, RowOf } from "../agent/db";
import type * as M from "../agent/models";
import { ApiError } from "../http";
import { saveFound } from "./found";
import type { FoodNames } from "./lookup";
import { globalPlace, menuItem } from "./menus";
import { foodReader, versionsOf, weighs, type FoodReader } from "./reader";
import { sizesIn, weight } from "./sizes";
import { freeSlug, slug, stems, words } from "./words";

type Food = RowOf<"foods">;
/** Which food a request means: one of them, or a version with the package it was eaten from. */
type Named = { foodId?: string; version?: string; barcode?: string };
type ChangeInput = z.output<typeof M.FoodChange> | (Named & { id?: string; amount: { quantity: number; unit: string } });

/** GS1 weights the rightmost digit before the check digit by three, regardless of leading zeros. */
export function gtinCheckDigit(body: string) {
  let sum = 0;
  for (let i = body.length - 1; i >= 0; i--) sum += Number(body[i]) * ((body.length - i) % 2 ? 3 : 1);
  return String((10 - sum % 10) % 10);
}

/** A package's id: any barcode as 14 digits, or `<store>-<item code>`. */
export function packageId(text: string): string {
  const id = asPackageId(text);
  if (id) return id;
  throw new ApiError(
    422,
    `"${text}" is not a barcode: 6 to 14 digits, or a store's own code as \`<store>-<item code>\`, such as \`trader-joes-51234\``,
  );
}

export function asPackageId(text: string): string | undefined {
  const digits = text.replaceAll(/[\s-]/g, "");
  const code = text.trim().toLowerCase().replaceAll(/\s+/g, "-");
  // "365" and "7-11" are stores too, so digits with dashes are a barcode only in the groups one is printed in.
  const isStores = text.includes("-") && !/(^|-)(\d{5}-\d{5}|\d{6}-\d{6})(-|$)|^(\d{4}-\d{4}|[01]-\d{6}-\d)$/.test(code);
  if (!isStores && /^\d{6,14}$/.test(digits)) return digits.padStart(14, "0");
  if ((isStores || /[a-z]/.test(code)) && /^[a-z0-9]+(-[a-z0-9]+)*-\d+$/.test(code)) return code;
}

/** Barcodes starting with 2, and short codes, are a store's own, which another store gives another item. */
export const inStore = (id: string) => !/^\d+$/.test(id) || /^(02|002|0{6,}2|0{8})/.test(id);

/**
 * What a barcode that is a store's own ends with, as `<store>-<item code>`, or undefined for any other. It holds the item's
 * code, and may hold this package's price or weight too (`2 IIIII PPPPP C`), as `ScannedBarcode` reads it.
 */
export function itemCode(id: string): string | undefined {
  if (!inStore(id) || !/^\d+$/.test(id)) return undefined;
  return id.startsWith("002") ? id.slice(2, 8) : id.startsWith("02") ? id.slice(1, 8) : id.replace(/^0+/, "");
}

/** The package a label names, whose barcode may be a store's own, which says nothing without the store. */
export function printedPackage(text: string, store: string | undefined): string | undefined {
  const id = packageId(text);
  const item = itemCode(id);
  return item === undefined ? id : store && `${slug(store)}-${item}`;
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

/** The food with this id. A plain food nothing used yet, or a chain's menu item, is saved by naming it. */
export function foodRow(db: Db, id: string, now: string): Food {
  const isThere = db.get("foods", id);
  const rows = isThere ? undefined : plainRows(id, now);
  if (rows) db.commit(db.put("foods", rows.food), db.put("food_versions", rows.version));
  const item = isThere || rows ? undefined : menuItem(db, id, now);
  if (item) saveFound(db, item);
  return db.find("foods", id, "food");
}

/** The place with this id. A chain that isn't there yet is saved by naming it. */
export function placeRow(db: Db, id: string, now: string): RowOf<"places"> | undefined {
  const chain = db.get("places", id) ? undefined : globalPlace(id, now);
  if (chain) db.commit(db.put("places", chain));
  return db.get("places", id);
}

export function checkPlace(db: Db, id: string | null | undefined, now: string) {
  if (id && !placeRow(db, id, now)) throw new ApiError(422, `No place with id ${id}`);
}

/** The food with this id, or the one it was merged into. */
export function live(db: Db, id: string, seen: string[] = []): Food {
  const food = db.find("foods", id, "food");
  return food.mergedInto && !seen.includes(id) ? live(db, food.mergedInto, [...seen, id]) : food;
}

/** The same for many, by the id asked for, read together. One that isn't there is left out. */
export function lives(db: Db, ids: string[]): Map<string, Food> {
  const rows = new Map<string, Food>();
  for (let next = ids; next.length; ) {
    const read = db.byIds("foods", next);
    for (const food of read) rows.set(food.id, food);
    next = read.flatMap(({ mergedInto }) => (mergedInto && !rows.has(mergedInto) ? mergedInto : []));
  }
  const last = (food: Food, seen: string[] = []): Food => {
    const into = food.mergedInto && !seen.includes(food.id) ? rows.get(food.mergedInto) : undefined;
    return into ? last(into, [...seen, food.id]) : food;
  };
  return new Map(ids.flatMap((id) => (rows.has(id) ? [[id, last(rows.get(id)!)]] : [])));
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

/** Asking for an archived food is using it, as logging it in the app is. */
export const comesBack = (db: Db, { id, archived }: Pick<Food, "id" | "archived">, now: string) =>
  archived && db.commit(db.patch("foods", id, { archived: false, updatedAt: now }));

export function packageRow(db: Db, barcode: string): RowOf<"food_products"> {
  const id = packageId(barcode);
  const row = db.get("food_products", id);
  if (!row) throw new ApiError(404, `No package ${id} yet. POST /foods with only \`package: { "barcode": "${barcode}" }\` looks it up and saves the food it is`);
  return row;
}

/** The food a request names, with the version and package a portion of it holds. */
export function named(db: Db, { foodId, version, barcode }: Named, now: string): { food: Food; version: string; product?: string } {
  const known = barcode === undefined ? undefined : packageRow(db, barcode);
  const from = known && { product: known.id };
  if (version) {
    const food = live(db, db.find("food_versions", version, "food version").foodId);
    const other = known && live(db, known.foodId);
    if (other && other.id !== food.id) throw new ApiError(422, `Package ${known.id} is ${other.name}, and version ${version} is of ${food.name}. Send one of the two`);
    return { food, version, ...from };
  }
  const food = live(db, known ? known.foodId : foodRow(db, foodId!, now).id);
  // A phone may have pointed it at another food's version.
  if (!food.versionId || db.get("food_versions", food.versionId)?.foodId !== food.id)
    throw new ApiError(422, `${food.name} has no current version. Give it one with PATCH /foods/${food.id} and \`version\``);
  return { food, version: food.versionId, ...from };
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
    // A package of the food the component is only says what it was measured in. It is still that component, cooked and all.
    const isOwn = part && one?.product && !names.version && one.food && one.food.id === reader.home(reader.foodOf(part.version)?.id)?.id;
    return [{ id: key, amount: input.amount, ...(one && { ...(!isOwn && { version: one.version }), ...(one.product && { product: one.product }) }) }];
  });
}

type PortionInput = Named & { amount?: Portion["amount"]; changes?: ChangeInput[] };

type Amounts = Pick<Portion, "version" | "product" | "amount">[];
/** Refuses an amount in a size that was replaced or deleted, but for what an entry or a recipe `held` already. */
export function checkSizes(reader: FoodReader, asked: Amounts, held: Amounts = []) {
  reader.loadPortions([...asked, ...held]);
  for (const { version, product, amount } of asked) {
    const [row, food] = [reader.versions.get(version), reader.foodOf(version)];
    const size = row && food && sizesIn(row, food.sizes).find((one) => one.id === amount.unit);
    if (!size?.hidden || reader.units(version, product).includes(size.id)) continue;
    if (held.some((one) => one.amount.unit === size.id && reader.foodOf(one.version)?.id === food!.id)) continue;
    const instead = food!.sizes.find((one) => one.id === amountNow(amount, row, food).unit && !one.hidden);
    throw new ApiError(
      422,
      instead
        ? `1 ${size.name} of ${food!.name} is \`${instead.id}\` (${weight(instead)}) now. \`${size.id}\` is how much it was before (${weight(size)})`
        : `${food!.name} has no \`${size.id}\` (${weight(size)}) any more. It takes ${reader.shown(version, product)}`,
    );
  }
}

/**
 * A request's food, amount, and changes as a portion that can be added up, or the error that says what would be right.
 * `held` is what the entry it is for has eaten so far.
 */
export function portionOf(db: Db, input: PortionInput, now: string, held?: Portion | null): Portion {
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
        `Say which container of ${food.name} by its \`barcode\`${input.version ? " too" : " instead of `foodId`"}: ${packages.map((row) => `${row.id} (${row.name}, ${row.grams ? `${row.grams} g` : `${row.milliliters} mL`})`).join(", ")}`,
      );
  }
  return checked(reader, portion, held);
}

/** The portion with other changes. */
export function withChanges(db: Db, portion: Portion, inputs: ChangeInput[], now: string): Portion {
  const reader = foodReader(db);
  const changes = changesOf(db, reader, portion.version, inputs, now, portion.changes);
  return checked(reader, { ...portion, changes: changes.length ? changes : undefined }, portion);
}

/** Refuses a portion that can't be added up, or that is in a size the food no longer has and `held` hadn't. */
export function checked(reader: FoodReader, portion: Portion, held?: Portion | null): Portion {
  const { error } = reader.read(portion);
  if (error !== undefined) throw new ApiError(422, error);
  if (held) reader.loadPortions([held]);
  checkSizes(reader, reader.amounts(portion), held ? reader.amounts(held) : []);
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
/** Per version. `scripts/db-check.ts` checks them. `last` is the entry written last, in the phone's order (`FoodEntry.written`). */
export const EATEN = {
  times: `SELECT value AS version, (SELECT COUNT(*) ${OF_IT}) AS times FROM json_each(?)`,
  last: `SELECT value AS version, (SELECT json_array(updated_at, day, substr('000' || minute, -4), created_at, id) ${OF_IT} ORDER BY updated_at DESC, day DESC, minute DESC, created_at DESC, id DESC LIMIT 1) AS last FROM json_each(?)`,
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
    const [, day, , , entryId] = JSON.parse(at);
    const one = { at, day, entryId };
    for (const id of [version, foodOf.get(version)!]) if (!last.has(id) || last.get(id)!.at < at) last.set(id, one);
  }
  return last;
}

/** What was eaten, as a request to log it again now, or null when all of it can't be eaten like that any more. */
export function askedAgain(reader: FoodReader, last: Portion): z.output<typeof M.FoodPortionInput> | null {
  const { portion, error, lost } = reader.now(last);
  if ((error ?? lost) !== undefined) return null;
  const named = ({ version, product }: { version: string; product?: string }) => {
    const food = reader.foodOf(version)!;
    if (reader.at(food) !== version) return { version, ...(product && { barcode: product }) };
    return product ? { barcode: product } : { foodId: food.id };
  };
  const parts = new Set(reader.versions.get(portion.version)!.components?.map((line) => line.id));
  // Nor without what was eaten of a component it is made without now.
  if (last.changes?.some((change) => !parts.has(change.id) && ("part" in change ? change.part : !change.version && change.amount.quantity))) return null;
  const changes = portion.changes?.map((change) => {
    if ("part" in change) return change;
    const { id, amount, version, product } = change;
    if (!parts.has(id)) return { amount, ...named({ version: version!, product }) };
    // A component's own package goes by itself (`changesOf`), so one of another food says which.
    if (product) return { id, amount, ...(version && { version }), barcode: product };
    return { id, amount, ...(version && named({ version })) };
  });
  return { ...named(portion), amount: portion.amount, ...(changes && { changes }) };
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
