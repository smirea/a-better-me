import type { z } from "zod";
import { isPoured, sameAmount } from "../../../shared/food/carry";
import { foodSize, nutrientAmounts } from "../../../shared/db/schema";
import type { FoodComponent, FoodSize, Portion } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import { stableJson, type Change, type Db, type RowOf } from "../agent/db";
import * as M from "../agent/models";
import { ApiError } from "../http";
import { checkParts, editable, foodRow, live, named, packageId } from "./find";
import { attempt, counted, movesNothing, NO_IMPACT, type Impact } from "./impact";
import { differences, listed } from "./label";
import { entriesEating, foodReader, holding, recipesWith } from "./reader";
import { newVersion, repointed } from "./rows";
import { editedSizes, joinedSizes, ownSizes, sizesIn } from "./sizes";
import { freeSlug } from "./words";

type Food = RowOf<"foods">;
type Version = RowOf<"food_versions">;
type Contents = Version["contents"];
type VersionInput = z.output<typeof M.FoodVersionPatch>;

/*
 * Everything here runs inside the request's transaction (`atomic` in `agent/route.ts`), so what throws after a
 * write takes it back, and a dry run keeps nothing.
 */

/** The first version of a food with a fixed id has a fixed one too, so two devices that save the food make one row. */
const versionId = (foodId: string, first: boolean) =>
  first && /^(usda|gtin)-/.test(foodId) ? `${foodId}-v1` : M.newId();

/** The lines a request gives as a version holds them. One of a food that was there keeps that line's id. */
function components(db: Db, inputs: NonNullable<VersionInput["components"]>, old: FoodComponent[], now: string): FoodComponent[] {
  const asked = inputs.map(({ foodId, version, barcode, ...line }) => ({ ...line, ...named(db, { foodId, version, barcode }, now) }));
  for (const { version, changes } of asked) if (changes) checkParts(foodReader(db), version, changes.map((change) => change.id));
  const foodOf = new Map(db.byIds("food_versions", old.map((line) => line.version)).map((row) => [row.id, live(db, row.foodId).id]));
  const taken = new Set(asked.flatMap((line) => line.id ?? []));
  return asked.map(({ food, id: given, version, product, ...line }) => {
    const before = old.find((one) => !taken.has(one.id) && foodOf.get(one.version) === food.id);
    const id = given ?? before?.id ?? freeSlug(food.name, new Set([...taken, ...old.map((one) => one.id)]));
    taken.add(id);
    return { ...line, id, version, ...(product && { product }) };
  });
}

/*
 * A request can't name a size that is hidden or a version's own, or a nutrient that doesn't exist, so what a phone wrote
 * there that breaks a rule goes with the next edit of its row. Anything else an agent replaces by its name.
 */
const soundSizes = (sizes: FoodSize[]) =>
  sizes.filter((size, index) => foodSize.safeParse(size).success && sizes.findIndex((one) => one.id === size.id) === index);
function soundContents({ nutrients, sizes, ...contents }: Contents): Contents {
  const sound = Object.entries(nutrients ?? {}).filter(([id, value]) => nutrientAmounts.safeParse({ [id]: value }).success);
  const own = soundSizes(sizes ?? []);
  return { ...contents, ...(sound.length && { nutrients: Object.fromEntries(sound) }), ...(own.length && { sizes: own }) };
}

/** The version's own numbers with the ones a request gives in place of theirs, `null` taking one out, or null for none. */
function ownNumbers(old: Contents, { per, nutrients }: VersionInput): Nutrients | null {
  const was = old.nutrients;
  if (nutrients === null) return null;
  const resized = was && per && stableJson(per) !== stableJson(old.per);
  const missing = resized ? Object.keys(was).filter((id) => nutrients?.[id] === undefined) : [];
  if (missing.length)
    throw new ApiError(
      422,
      `Its numbers are for ${old.per.quantity} ${old.per.unit}, so another \`per\` needs all of them again. Missing: ${missing.join(", ")} (null takes one out). Or leave \`per\` out and give the numbers for ${old.per.quantity} ${old.per.unit}`,
    );
  const all = Object.entries({ ...was, ...nutrients }).filter((one): one is [string, number] => one[1] !== null);
  return all.length ? Object.fromEntries(all) : null;
}

/** A version's row with what a request changes, `null` clearing a field. */
function withInput(db: Db, stored: Version, input: VersionInput, now: string): Version {
  const old = { ...stored, contents: soundContents(stored.contents) };
  const { ingredients, source, sourceUrl, sourceNote, components: lines, ...numbers } = input;
  const nutrients = ownNumbers(old.contents, input);
  if (nutrients && !old.contents.nutrients && !source) throw new ApiError(422, "It had no numbers of its own, so say the `source` of these");
  const given = {
    ...numbers,
    nutrients,
    // What was a guess about an old number says nothing about its new one.
    estimated: (numbers.estimated ?? (numbers.estimated === null ? [] : old.contents.estimated?.filter((id) => numbers.nutrients?.[id] === undefined)))?.filter(
      (id) => nutrients?.[id] !== undefined,
    ),
    ...(lines !== undefined && { components: lines?.length ? components(db, lines, old.contents.components ?? [], now) : null }),
  };
  const merged = { ...old.contents, ...given, estimated: given.estimated?.length ? given.estimated : null };
  return {
    ...old,
    contents: Object.fromEntries(Object.entries(merged).filter(([, value]) => value !== null && value !== undefined)) as Contents,
    ...(ingredients !== undefined && { ingredients }),
    ...(source !== undefined && { source }),
    ...(sourceUrl !== undefined && { sourceUrl }),
    ...(sourceNote !== undefined && { sourceNote }),
  };
}

const blank = (foodId: string, now: string): Version => newVersion({ id: "", foodId, contents: {} as Contents }, now);

/** The first version of a food. */
export const firstVersion = (db: Db, foodId: string, input: VersionInput, now: string): Version => ({
  ...withInput(db, blank(foodId, now), input, now),
  id: versionId(foodId, true),
});

/** Refuses a version that can't be added up or that contains its own food, which is only known once it is saved. */
export function checkVersion(db: Db, id: string, food: Pick<Food, "id" | "name">) {
  const reader = foodReader(db);
  reader.load([id]);
  for (const line of reader.versions.get(id)?.components ?? []) {
    const inside = foodReader(db);
    inside.load([line.version]);
    if ([...inside.foods.values()].some((one) => one.id === food.id || one.mergedInto === food.id))
      throw new ApiError(422, `${food.name} would contain itself, through ${reader.foodOf(line.version)?.name}`);
    const read = reader.read(line);
    if (read.error !== undefined) throw new ApiError(422, read.error);
  }
  const all = reader.numbers(id);
  if ("error" in all) throw new ApiError(422, all.error);
}

const APPLY = { fix: "it was wrong: past days follow", from_now_on: "it changed: past days stay" };

/** `PATCH /foods/{id}`: everything about one food in one request. */
export function editFood(db: Db, id: string, body: z.output<typeof M.FoodPatch>, now: string): Impact {
  const { sizes, version, versionId: asked, apply, since, dryRun, reason: _, ...fields } = body;
  const food = editable(db, id, now);
  if (fields.placeId && !db.get("places", fields.placeId)) throw new ApiError(422, `No place with id ${fields.placeId}`);
  const fromNowOn = apply === "from_now_on";
  if (asked && !version) throw new ApiError(400, "`versionId` says which version `version` fixes. Send both");
  if (asked && fromNowOn) throw new ApiError(400, "An older version can only be corrected: send `apply: \"fix\"`");
  if (since && !fromNowOn) throw new ApiError(400, "`since` is the day a change began, so it goes with `apply: \"from_now_on\"`. A fix reaches every day");
  const found = asked ? db.find("food_versions", asked, "food version") : food.versionId ? db.get("food_versions", food.versionId) : undefined;
  if (asked && found!.foodId !== food.id) throw new ApiError(422, `Version ${asked} is not of ${food.name}`);
  // The version a phone points a food at may not have arrived, or be another food's. It has no current one then.
  const old = found?.foodId === food.id ? found : undefined;
  if (version && !old && !version.per)
    throw new ApiError(422, `${food.name} has no current version, so \`version\` needs \`per\`, and \`nutrients\` or \`components\``);

  const next = version && withInput(db, old ?? blank(food.id, now), version, now);
  const own = db.all("food_versions", "food_id = ?", [food.id]).map((row) => row.id);
  const added = next && (!old || (fromNowOn && stableJson(next.contents) !== stableJson(old.contents)));
  if (added) Object.assign(next, { id: versionId(food.id, !own.length), createdAt: now });
  const resized = sizes && editedSizes(food.sizes, sizes, fromNowOn);
  const save = () => {
    db.commit(
      ...(next ? [db.put("food_versions", { ...next, updatedAt: now })] : []),
      db.patch("foods", food.id, {
        ...fields,
        ...(resized && { sizes: soundSizes(resized.sizes) }),
        ...(added && { versionId: next.id }),
        updatedAt: now,
      }),
    );
    if (next) checkVersion(db, next.id, food);
    const current = since && db.get("food_versions", db.get("foods", food.id)!.versionId ?? "");
    if (current && current.foodId === food.id) moveSince(db, current, since, resized?.renamed ?? new Map(), now);
  };
  if (!sizes && !version && !since) {
    save();
    return NO_IMPACT;
  }
  const { impact, days } = attempt(db, { versions: sizes || since ? own : old ? [old.id] : [], forward: added && !sizes && !since }, save);
  const early = days.filter((one) => !since || one.day < since);
  if (!early.length || apply === "fix" || dryRun) return impact;
  const what = counted({ entryCount: early.reduce((sum, one) => sum + one.entryCount, 0), dayCount: early.length });
  throw new ApiError(
    409,
    fromNowOn
      ? `Even from ${since ?? "now"} on this moves ${what}${since ? " before it" : ""}, because a size that was missing now has a weight. Send \`apply: "fix"\` if that is right`
      : `This would move ${what}. Send \`apply: "fix"\` if ${APPLY.fix}${asked ? "" : `, or \`"from_now_on"\` if ${APPLY.from_now_on}. With \`since\`, from that day on`}`,
    { impact, apply: asked ? { fix: APPLY.fix } : APPLY },
  );
}

/**
 * Points the entries from `since` on at `target`, what the food is now, inside whatever they ate it in: each version made
 * with an older one of the food gets a copy with the current one in its place, unless its food has one like that already.
 * `renamed` are the food's sizes that are another weight now, under a new id.
 */
function moveSince(db: Db, target: Version, since: string, renamed: Map<string, string>, now: string) {
  const older = new Set(db.all("food_versions", "food_id = ?", [target.foodId]).flatMap((row) => (row.id === target.id ? [] : [row.id])));
  const holds = holding(db, older);
  const entries = entriesEating(db, holds).filter((row) => row.day >= since);
  const followed = new Map<string, string>();
  const copies: Version[] = [];

  function copy(of: Version, contents: Contents) {
    const there = [...db.all("food_versions", "food_id = ?", [of.foodId]), ...copies].find(
      (row) => row.foodId === of.foodId && stableJson(row.contents) === stableJson(contents),
    );
    if (there) return there.id;
    const row = { ...of, id: M.newId(), contents, createdAt: now, updatedAt: now };
    copies.push(row);
    return row.id;
  }
  function follow(id: string): string {
    if (!holds.has(id)) return id;
    const known = followed.get(id);
    if (known) return known;
    // Foods that contain each other have no version to go to.
    followed.set(id, id);
    const row = db.get("food_versions", id)!;
    let next: string;
    if (older.has(id)) {
      // Sizes it brought from a food merged into this one stay what they were.
      const { sizes } = row.contents;
      next = !sizes || stableJson(sizes) === stableJson(target.contents.sizes) ? target.id : copy(target, { ...target.contents, sizes });
    } else {
      const lines = row.contents.components!.map((line) => ({ ...line, version: follow(line.version) }));
      next = copy(row, { ...row.contents, components: lines });
    }
    followed.set(id, next);
    return next;
  }

  const moved = entries.flatMap(({ id, portion }) => {
    const next = repointed(portion!, ({ version, amount }) => {
      if (!version || !holds.has(version)) return undefined;
      const unit = older.has(version) && amount && renamed.get(amount.unit);
      return { version: follow(version), ...(unit && { amount: { ...amount, unit } }) };
    });
    return next === portion ? [] : [db.patch("food_entries", id, { portion: next, updatedAt: now })];
  });
  db.commit(...copies.map((row) => db.put("food_versions", row)), ...moved);
}

/** The version with its lines rewritten as a new current one, and the food pointed at it. */
export function replacing(db: Db, food: Food, old: Version, lines: FoodComponent[], now: string): Change[] {
  const id = M.newId();
  return [
    db.put("food_versions", { ...old, id, contents: { ...old.contents, components: lines }, createdAt: now, updatedAt: now }),
    db.patch("foods", food.id, { versionId: id, updatedAt: now }),
  ];
}

/** The foods a new log would use that are made with one of these versions or packages, with their current versions. */
export function currentRecipes(db: Db, holds: Iterable<string>) {
  const recipes = recipesWith(db, holds);
  const versions = new Map(db.byIds("food_versions", recipes.map((one) => one.versionId)).map((row) => [row.id, row]));
  return db.byIds("foods", recipes.map((one) => one.foodId)).map((food) => ({ food, version: versions.get(food.versionId!)! }));
}

/** `POST /foods/{id}/merge`: the foods in `from` are this one. Their versions and packages move, and no entry does. */
export function mergeFoods(db: Db, id: string, body: z.output<typeof M.FoodMerge>, now: string): Impact {
  const target = editable(db, id, now);
  const from = [...new Set(body.from)]
    .map((one) => foodRow(db, one, now))
    // Merged already, by the request this one retries.
    .filter((food) => food.mergedInto !== target.id)
    .map((food) => editable(db, food.id, now));
  for (const food of from) {
    const no = (why: string) => new ApiError(422, `${food.name} and ${target.name} can't be one food: ${why}`);
    if (food.id === target.id) throw no("they already are");
    if ((food.kind === "dish") !== (target.kind === "dish")) throw no("a dish is cooked with its butter and oil, so it only merges with a dish");
    if (food.placeId !== target.placeId) throw no("they are on the menus of different places. Change `placeId` first if that is wrong");
    if ((food.kind === "recipe") !== (target.kind === "recipe")) throw no("a recipe only merges with a recipe");
  }
  const sources = new Set(from.map((food) => food.id));
  const versions = db.all("food_versions", "food_id IN (SELECT value FROM json_each(?))", [JSON.stringify([...sources])]);
  const own = db.all("food_versions", "food_id = ?", [target.id]);
  for (const food of [target, ...from]) {
    const inside = holding(db, [...own, ...versions].filter((row) => row.foodId === food.id).map((row) => row.id));
    const outer = [...own, ...versions].find((row) => row.foodId !== food.id && inside.has(row.id));
    if (outer) throw new ApiError(422, `${food.name} is in ${db.get("foods", outer.foodId)!.name}, so they can't be one food`);
  }
  // The one whose current version new logs eat. What a size weighs there is what it weighs from now on.
  const lead = target.versionId ? target : (from.find((food) => food.versionId) ?? target);
  const all = [target, ...from];
  const sizes = all.filter((food) => food !== lead).reduce((known, food) => joinedSizes(food.sizes, known), lead.sizes);

  const { impact } = attempt(db, { versions: [...own, ...versions].map((row) => row.id) }, () => {
    if (!from.length) return;
    const was = foodReader(db);
    const then = foodReader(db);
    then.load(lead.versionId ? [lead.versionId] : []);
    then.foods.set(lead.id, { ...lead, sizes });
    /** The portion with the version that food is at from now on, at the weight it had where its unit weighs something else. */
    function restated<P extends Portion | FoodComponent>(portion: P): P {
      const food = was.foodOf(portion.version);
      if (!food || food === lead || !all.some((one) => one.id === food.id) || !lead.versionId) return portion;
      const read = (reader: typeof was, one: Portion) => {
        const found = reader.read(one);
        return found.error === undefined ? found : undefined;
      };
      const old = read(was, portion);
      if (!old) return portion;
      const amount = sameAmount(portion, old, (one) => read(then, { ...portion, version: lead.versionId!, amount: one }), isPoured(then.versions.get(lead.versionId), portion.product ? then.products.get(portion.product) : undefined));
      if (amount) return { ...portion, version: lead.versionId, amount };
      throw new ApiError(
        422,
        `${food.name} is used by the ${portion.amount.unit}, and ${target.name} can't be measured like that. It takes ${then.shown(lead.versionId)}. Give it a size that weighs the same first`,
      );
    }
    const versionIds = new Set([...own, ...versions].map((row) => row.id));
    const recipes = currentRecipes(db, versionIds);
    was.load(recipes.map(({ version }) => version.id));
    const lines = recipes.flatMap(({ food, version }) => {
      const next = version.contents.components!.map(restated);
      return next.some((line, index) => line !== version.contents.components![index]) ? replacing(db, food, version, next, now) : [];
    });
    const favorites = db.all("food_favorites").flatMap(({ id, portion }) => {
      const logs = portion && versionIds.has(portion.version) ? was.current(portion) : portion;
      const next = logs && restated(logs);
      return next === logs ? [] : [db.patch("food_favorites", id, { portion: next })];
    });
    const sizesOf = new Map(all.map((food) => [food.id, food.sizes]));
    db.commit(
      ...lines,
      ...favorites,
      ...[...own, ...versions].flatMap((row) => {
        const contents = ownSizes(row.contents, sizesOf.get(row.foodId)!, sizes);
        if (row.foodId === target.id && contents === row.contents) return [];
        return [db.patch("food_versions", row.id, { foodId: target.id, ...(contents !== row.contents && { contents }), updatedAt: now })];
      }),
      ...db
        .all("food_products", "food_id IN (SELECT value FROM json_each(?))", [JSON.stringify([...sources])])
        .map((row) => db.patch("food_products", row.id, { foodId: target.id, updatedAt: now })),
      ...from.map((food) => db.patch("foods", food.id, { archived: true, mergedInto: target.id, updatedAt: now })),
      db.patch("foods", target.id, { sizes, versionId: lead.versionId, updatedAt: now }),
    );
  });
  movesNothing("This merge", impact);
  return impact;
}

/**
 * `POST /foods/{id}/split`: these versions and packages are another food. An entry of a package keeps its numbers, so
 * the versions it was eaten as are copied for the new food.
 */
export function splitFood(db: Db, id: string, body: z.output<typeof M.FoodSplit>, now: string): { impact: Impact; madeId: string } {
  const source = editable(db, id, now);
  const all = db.all("food_versions", "food_id = ? ORDER BY created_at DESC, id", [source.id]);
  const moving = body.versions.map((one) => {
    const row = all.find((version) => version.id === one);
    if (!row) throw new ApiError(422, `${one} is not a version of ${source.name}. It has ${all.map((version) => version.id).join(", ")}`);
    return row;
  });
  const products = body.packages.map((one) => {
    const row = db.get("food_products", packageId(one));
    if (row?.foodId !== source.id) throw new ApiError(422, `${one} is not a package of ${source.name}`);
    return row;
  });
  const staying = all.filter((row) => !moving.includes(row));
  if (!staying.length) throw new ApiError(422, `${source.name} would have no version left. Rename it instead`);

  const madeId = M.newId();
  const packages = new Set(products.map((row) => row.id));
  const copies = new Map<string, Version>();
  /** The new food's copy of a version that stays, made once it is needed. */
  const copyOf = (version: string) => {
    const row = staying.find((one) => one.id === version);
    if (!row) return undefined;
    const copy = copies.get(version) ?? { ...row, id: M.newId(), foodId: madeId, updatedAt: now };
    copies.set(version, copy);
    return copy.id;
  };
  /** The same portion, naming the new food where it is eaten from one of the packages. */
  const taken = <P extends Portion | FoodComponent>(portion: P) =>
    repointed(portion, ({ version, product }) => {
      const copy = version && product && packages.has(product) ? copyOf(version) : undefined;
      return copy ? { version: copy } : undefined;
    });

  const { impact } = attempt(db, { versions: all.map((row) => row.id), products: [...packages] }, () => {
    const leaves = moving.find((row) => row.id === source.versionId);
    const stays = staying.find((row) => row.id === source.versionId) ?? staying[0]!;
    const currentId = leaves?.id ?? moving[0]?.id ?? copyOf(stays.id)!;
    /** A favorite goes with its package, else with what it logs: the food's current version, whichever it names. */
    const kept = (portion: Portion): Portion => {
      const next = taken(portion);
      const row = all.find((one) => one.id === portion.version);
      if (next !== portion || !row || !source.versionId) return next;
      const goes = portion.product ? packages.has(portion.product) : Boolean(leaves);
      return goes === moving.includes(row) ? portion : { ...portion, version: goes ? currentId : stays.id };
    };
    const moved = (table: "food_entries" | "food_favorites", rows: { id: string; portion: Portion | null }[], to: (portion: Portion) => Portion) =>
      rows.flatMap(({ id, portion }) => {
        const next = portion && to(portion);
        return next === portion ? [] : [db.patch(table, id, { portion: next })];
      });
    const portions = [
      ...moved("food_entries", entriesEating(db, new Set(), [...packages]), taken),
      ...moved("food_favorites", db.all("food_favorites"), kept),
    ];
    const recipes = currentRecipes(db, packages).flatMap(({ food, version }) => {
      const lines = version.contents.components!.map(taken);
      return lines.some((line, index) => line !== version.contents.components![index]) ? replacing(db, food, version, lines, now) : [];
    });
    const made = [...moving, ...copies.values()];
    const sizes = sizesIn(made.find((row) => row.id === currentId)!.contents, source.sizes);
    // Unless it moved, the source is at the version it was at, which has no sizes of its own.
    const left = sizesIn(stays.contents, source.sizes);
    db.commit(
      db.put("foods", {
        ...source,
        id: madeId,
        kind: body.kind ?? source.kind,
        name: body.name,
        shortName: null,
        brand: body.brand === undefined ? source.brand : body.brand,
        icon: body.icon === undefined ? source.icon : body.icon,
        image: null,
        archived: false,
        sizes,
        versionId: currentId,
        createdAt: now,
        updatedAt: now,
      }),
      ...made.map((row) => db.put("food_versions", { ...row, foodId: madeId, contents: ownSizes(row.contents, source.sizes, sizes), updatedAt: now })),
      ...staying.flatMap((row) => {
        const contents = ownSizes(row.contents, source.sizes, left);
        return contents === row.contents ? [] : [db.patch("food_versions", row.id, { contents, updatedAt: now })];
      }),
      ...products.map((row) => db.patch("food_products", row.id, { foodId: madeId, updatedAt: now })),
      ...portions,
      ...recipes,
      db.patch("foods", source.id, { ...(source.versionId && { versionId: stays.id, sizes: left }), updatedAt: now }),
    );
  });
  movesNothing("This split", impact);
  return { impact, madeId };
}

/** Refuses a package whose own label isn't this food's. */
export function checkLabel(db: Db, food: Food, label: RowOf<"food_products">["label"]) {
  if (!label || !food.versionId) return;
  const reader = foodReader(db);
  const found = differences(reader, food.versionId, label);
  if (typeof found === "string" || found.length)
    throw new ApiError(
      409,
      `The label doesn't agree with ${food.name}: ${listed(found)}. Make it a food of its own (POST /foods with \`package\`), or if ${food.name} itself changed, PATCH /foods/${food.id} with the label's numbers`,
      { foodId: food.id, ...(typeof found !== "string" && { differences: found }) },
    );
}

/** `PUT /food-packages/{barcode}`: adds a package to a food, moves it to another, or corrects what it holds. */
export function savePackage(db: Db, barcode: string, body: z.output<typeof M.FoodPackagePut>, now: string): { impact: Impact; id: string } {
  const id = packageId(barcode);
  const { foodId, apply, dryRun, reason: _, ...fields } = body;
  const old = db.get("food_products", id);
  if (!old && !foodId) throw new ApiError(422, `Package ${id} is new, so say which food it is: \`foodId\``);
  const food = editable(db, foodId ?? old!.foodId, now);
  const row: RowOf<"food_products"> = {
    ...(old ?? { id, name: food.name, brand: food.brand, store: null, grams: null, milliliters: null, image: null, label: null, createdAt: now }),
    ...fields,
    foodId: food.id,
    updatedAt: now,
  };
  if (row.foodId !== old?.foodId || fields.label) checkLabel(db, food, row.label);
  const { impact } = attempt(db, { versions: [], products: [id] }, () => db.commit(db.put("food_products", row)));
  if (impact.entryCount && !apply && !dryRun)
    throw new ApiError(
      409,
      `This weight would move ${counted(impact)}. Send \`apply: "fix"\` if the old one was wrong. A maker who changes what is in a package changes its barcode`,
      { impact },
    );
  return { impact, id };
}
