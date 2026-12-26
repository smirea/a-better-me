import type { z } from "zod";
import { foodSize, nutrientAmounts } from "../../../shared/db/schema";
import { amountNow } from "../../../shared/food/carry";
import type { FoodComponent, FoodSize, Portion } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import { stableJson, type Change, type Db, type RowOf } from "../agent/db";
import * as M from "../agent/models";
import { ApiError } from "../http";
import { checkParts, checkSizes, comesBack, editable, foodRow, live, named, packageId } from "./find";
import { attempt, counted, movesNothing, NO_IMPACT, type Impact } from "./impact";
import { apart, differences, fits, listed } from "./label";
import { foodNames } from "./lookup";
import { entriesEating, foodReader, holding, recipesWith } from "./reader";
import { newVersion, repointed, type Ref } from "./rows";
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
  checkSizes(foodReader(db), asked, old);
  const foodOf = new Map(db.byIds("food_versions", old.map((line) => line.version)).map((row) => [row.id, live(db, row.foodId).id]));
  const taken = new Set(asked.flatMap((line) => line.id ?? []));
  const lines = asked.map(({ food, id: given, version, product, ...line }) => {
    const before = old.find((one) => !taken.has(one.id) && foodOf.get(one.version) === food.id);
    const id = given ?? before?.id ?? freeSlug(food.name, new Set([...taken, ...old.map((one) => one.id)]));
    taken.add(id);
    return { ...line, id, version, ...(product && { product }) };
  });
  for (const { id, instead, optional } of lines) {
    if (instead === undefined) continue;
    const other = lines.find((one) => one.id === instead);
    if (optional !== "extra" || !other || other.instead !== undefined || other.id === id)
      throw new ApiError(422, `"${id}" can only be eaten \`instead\` of "${instead}" when it is an \`extra\` and that is another component, which stands in for nothing itself`);
  }
  return lines;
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

  // A brand and a kind that don't go together are only seen together (`brokenRule`).
  if (fields.kind || fields.brand) Object.assign(fields, { kind: food.kind, brand: food.brand, ...fields });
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
        ...(resized && { sizes: soundSizes(resized) }),
        ...(added && { versionId: next.id }),
        updatedAt: now,
      }),
    );
    if (next) checkVersion(db, next.id, food);
    const current = since && db.get("food_versions", db.get("foods", food.id)!.versionId ?? "");
    if (current && current.foodId === food.id) moveSince(db, current, since, now);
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
 * Makes what was eaten from `since` on be of `target`, what the food is now, inside whatever it was eaten in: each version
 * made with the food gets a copy with it as it is now, unless its food has one like that already. The entries keep the time
 * they were written, so none of them moves up in a list sorted by it.
 */
function moveSince(db: Db, target: Version, since: string, now: string) {
  const { sizes: sizesNow } = db.get("foods", target.foodId)!;
  const own = new Map(db.all("food_versions", "food_id = ?", [target.foodId]).map((row) => [row.id, row]));
  const holds = holding(db, own.keys());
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
    if (!holds.has(id) || id === target.id) return id;
    const known = followed.get(id);
    if (known) return known;
    // Foods that contain each other have no version to go to.
    followed.set(id, id);
    const row = own.get(id) ?? db.get("food_versions", id)!;
    let next = id;
    if (own.has(id)) {
      // Sizes it brought from a food merged into this one stay what they were.
      const { sizes } = row.contents;
      next = !sizes || stableJson(sizes) === stableJson(target.contents.sizes) ? target.id : copy(target, { ...target.contents, sizes });
    } else {
      const lines = row.contents.components!.map((line) => ({ ...line, ...moved(line) }));
      if (stableJson(lines) !== stableJson(row.contents.components)) next = copy(row, { ...row.contents, components: lines });
    }
    followed.set(id, next);
    return next;
  }
  function amountOf({ version, product, amount }: Ref) {
    const row = own.get(version ?? "");
    return row && amount ? amountNow(amount, row.contents, { sizes: sizesNow }, product ? db.get("food_products", product) : undefined) : amount;
  }
  /** An entry, a food in its changes, or a line of a recipe, with the version and the unit it has from then on. */
  const moved = (ref: Ref): Ref | undefined => (ref.version && holds.has(ref.version) ? { version: follow(ref.version), ...(ref.amount && { amount: amountOf(ref) }) } : undefined);
  /** The portion with what was measured of its own components in the units those have from then on. */
  function measured(portion: Portion): Portion {
    const lines = holds.has(portion.version) ? (own.get(portion.version) ?? db.get("food_versions", portion.version)!).contents.components : undefined;
    const changes = portion.changes?.map((change) => {
      const line = "amount" in change && !change.version ? lines?.find((one) => one.id === change.id) : undefined;
      return line && "amount" in change ? { ...change, amount: amountOf({ version: line.version, product: change.product ?? line.product, amount: change.amount })! } : change;
    });
    return changes ? { ...portion, changes } : portion;
  }

  const entries = entriesEating(db, holds).flatMap(({ id, day, portion }) => {
    const next = day >= since ? repointed(measured(portion!), moved) : portion;
    return stableJson(next) === stableJson(portion) ? [] : [db.patch("food_entries", id, { portion: next })];
  });
  db.commit(...copies.map((row) => db.put("food_versions", row)), ...entries);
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
  const all = [target, ...from];
  const lead = all.find((food) => [...own, ...versions].some((row) => row.id === food.versionId && row.foodId === food.id)) ?? target;
  const reader = foodReader(db);
  for (const food of all) {
    const why = food !== lead && apart(reader, food, lead);
    if (why)
      throw new ApiError(
        409,
        `${food.name} and ${lead.name} can't be one food by their numbers: ${why}. If one is wrong, or lacks what the other is measured in, correct it first with PATCH /foods/${food.id} or /foods/${lead.id}. If only a package is on the wrong food, move it with PUT /food-packages/{barcode}`,
      );
  }
  const sizes = all.filter((food) => food !== lead).reduce((known, food) => joinedSizes(food.sizes, known), lead.sizes);

  // The keeper brings the recipes to that version, at the weights they had, and a favorite reads it by itself.
  const { impact } = attempt(db, { versions: [...own, ...versions].map((row) => row.id) }, () => {
    if (!from.length) return;
    const sizesOf = new Map(all.map((food) => [food.id, food.sizes]));
    db.commit(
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
 * the versions it was eaten as are copied for the new food. A food whose current version goes was merged in here by
 * mistake: it comes back as itself, so what names it doesn't go on as this one.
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

  const leaves = moving.find((row) => row.id === source.versionId);
  const merged = db.byIds("foods", foodNames(db).flatMap((food) => (food.mergedInto && moving.some((row) => row.id === food.versionId) ? food.id : [])));
  const own = merged.find((food) => food.versionId === (leaves ?? moving[0])?.id) ?? merged[0];
  const madeId = own?.id ?? M.newId();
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
    const from = own ?? { ...source, shortName: null, image: null, createdAt: now };
    db.commit(
      db.put("foods", {
        ...from,
        id: madeId,
        kind: body.kind ?? from.kind,
        name: body.name,
        brand: body.brand === undefined ? from.brand : body.brand,
        icon: body.icon === undefined ? from.icon : body.icon,
        archived: false,
        mergedInto: null,
        sizes,
        versionId: currentId,
        updatedAt: now,
      }),
      ...merged.filter((food) => food !== own).map((food) => db.patch("foods", food.id, { mergedInto: madeId, updatedAt: now })),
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
  const reader = foodReader(db);
  const version = label && reader.at(food);
  if (!version) return;
  const found = differences(reader, version, label);
  if (!fits(reader, food, version, label))
    throw new ApiError(
      409,
      `The label doesn't agree with ${food.name}: ${listed(found)}. Make it a food of its own (POST /foods with \`package\`), or if ${food.name} itself changed, PATCH /foods/${food.id} with the label's numbers`,
      { foodId: food.id, ...(typeof found !== "string" && { differences: found }) },
    );
}

/** What was logged, saved, or made from this package as another food, as this one's current version. */
function asFood(db: Db, id: string, food: Food, now: string): Change[] {
  const reader = foodReader(db);
  const to = <P extends Portion | FoodComponent>(portion: P): P => {
    reader.loadPortions([portion]);
    return repointed(portion, ({ version, product }) =>
      version && product === id && reader.home(reader.versions.get(version)?.foodId)?.id !== food.id ? { version: named(db, { foodId: food.id }, now).version } : undefined,
    );
  };
  const eaten = (table: "food_entries" | "food_favorites", rows: { id: string; portion: Portion | null }[]) =>
    rows.flatMap((row) => {
      const portion = row.portion && to(row.portion);
      return portion === row.portion ? [] : [db.patch(table, row.id, { portion })];
    });
  return [
    ...eaten("food_entries", entriesEating(db, new Set(), [id])),
    ...eaten("food_favorites", db.all("food_favorites")),
    ...db.byIds("food_versions", holding(db, [], [id])).flatMap((row) => {
      const components = row.contents.components!.map(to);
      return components.every((line, index) => line === row.contents.components![index]) ? [] : [db.patch("food_versions", row.id, { contents: { ...row.contents, components }, updatedAt: now })];
    }),
  ];
}

/**
 * `PUT /food-packages/{barcode}`: adds a package to a food, moves it to another, or corrects what it holds. What was
 * logged from one that moves either was the other food all along (`fix`) or stays what it was (`from_now_on`), as when a
 * phone makes a package a food of its own (`FoodBook.ownFood`).
 */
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
  if (foodId) comesBack(db, food, now);
  const others = foodId ? asFood(db, id, food, now) : [];
  const stays = 'Send `apply: "from_now_on"` to leave what was logged from it as it was';
  const fix = `if ${others.length ? `what was logged from it was ${food.name} all along` : "the old weight was wrong. A maker who changes what is in a package changes its barcode"}`;
  try {
    const { impact } = attempt(db, { versions: [], products: [id] }, () => db.commit(db.put("food_products", row), ...(apply === "from_now_on" ? [] : others)));
    if (apply === "from_now_on" && (impact.entryCount || impact.foods.length))
      throw new ApiError(422, `From now on, what was logged stays as it is, and another weight would change what a container of it held. Leave the weight out, or send \`apply: "fix"\` ${fix}`, { impact });
    if (impact.entryCount && !apply && !dryRun)
      throw new ApiError(409, `This would move ${counted(impact)}. Send \`apply: "fix"\` ${fix}${others.length ? `. ${stays}` : ""}`, { impact });
    return { impact, id };
  } catch (error) {
    // Something logged in a unit the other food lacks can't become it.
    if (error instanceof ApiError && error.details.unresolved && others.length) throw new ApiError(error.status, `${error.message}. Give ${food.name} that unit first. ${stays}`, error.details);
    throw error;
  }
}
