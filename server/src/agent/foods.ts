import { z } from "zod";
import { FOOD_KINDS } from "../../../shared/db/schema";
import { editFood, firstVersion, checkLabel, checkVersion, mergeFoods, savePackage, splitFood } from "../food/edit";
import { askedAgain, comesBack, foodRow, lastEaten, live, matches, nameKey, newFood, packageId, packageRow, PLAIN, sameName, timesEaten, type PlainFood } from "../food/find";
import { saveFound, scan } from "../food/found";
import { foodHealth } from "../food/health";
import { history, undo } from "../food/history";
import { differences, printsSame } from "../food/label";
import type { Impact } from "../food/impact";
import { foodNames, homeOf, lookup, type FoodNames } from "../food/lookup";
import { foodReader, recipesWith, type FoodReader } from "../food/reader";
import type { FoodHost } from "../food/routes";
import { editedSizes } from "../food/sizes";
import { stems } from "../food/words";
import { allShown, shown } from "../../../shared/food/nutrients";
import { ApiError } from "../http";
import type { Db, RowOf } from "./db";
import { addDays, dayStart } from "./engine";
import * as M from "./models";
import { flag, limit, page, paged, route, type Route } from "./route";

type Food = RowOf<"foods">;

const MACROS = ["k", "p", "f", "c"];
const macros = (nutrients: Record<string, number>) =>
  Object.fromEntries(MACROS.flatMap((id) => (nutrients[id] === undefined ? [] : [[id, shown(nutrients[id])]])));
/** The portions of these entries by entry id, with what `askedAgain` needs of them loaded. */
function portionsOf(db: Db, reader: FoodReader, entryIds: string[]) {
  const rows = db.byIds("food_entries", entryIds);
  reader.loadNow(rows.map((row) => row.portion));
  return new Map(rows.map((row) => [row.id, row.portion!]));
}

/** A food's current numbers per 100 g, 100 mL, or serving, and what they rest on. */
function numbersOf(reader: FoodReader, food: Food) {
  const version = reader.at(food);
  const found = version ? reader.numbers(version) : { error: "It has no current version" };
  const from = { source: (version && reader.versions.get(version)!.source) || null, estimated: Boolean(version && reader.isGuessed(version)) };
  return "error" in found ? { ...from, per: null, nutrients: null, error: found.error } : { ...from, ...found, nutrients: allShown(found.nutrients) };
}

const identity = (food: Food) => ({
  id: food.id,
  kind: food.kind,
  name: food.name,
  shortName: food.shortName,
  brand: food.brand,
  icon: food.icon,
  placeId: food.placeId,
  saved: true,
  archived: food.archived,
  mergedInto: food.mergedInto,
  versionId: food.versionId,
});

/** Foods as lists show them, in a few reads however many there are. */
export function foodSummaries(db: Db, foods: Food[], eaten = lastEaten(db, foods.map((food) => food.id))): z.output<typeof M.FoodSummary>[] {
  const reader = foodReader(db);
  reader.load(foods.flatMap((food) => food.versionId ?? []));
  const portions = portionsOf(db, reader, foods.flatMap((food) => eaten.get(food.id)?.entryId ?? []));
  return foods.map((food) => {
    const last = eaten.get(food.id);
    const portion = last && portions.get(last.entryId);
    const { nutrients, ...numbers } = numbersOf(reader, food);
    return {
      ...identity(food),
      ...numbers,
      nutrients: nutrients && macros(nutrients),
      sizes: food.sizes.filter((size) => !size.hidden),
      lastEaten: last?.day ?? null,
      lastPortion: portion ? askedAgain(reader, portion) : null,
    };
  });
}

const packaged = ({ id, ...row }: RowOf<"food_products">): z.output<typeof M.FoodPackage> => ({ barcode: id, ...row });

/** One food whole. A change to it answers only its current version, and `corrected` when that was another. */
const changed = (db: Db, id: string, corrected?: string) => foodDetail(db, db.find("foods", id, "food"), (row) => row.current || row.id === corrected);
function foodDetail(db: Db, food: Food, lists?: (version: { id: string; current: boolean }) => boolean): z.output<typeof M.Food> {
  const versions = db
    .all("food_versions", "food_id = ? ORDER BY created_at DESC, id", [food.id])
    .toSorted((a, b) => Number(b.id === food.versionId) - Number(a.id === food.versionId));
  const reader = foodReader(db);
  reader.load([...versions.map((row) => row.id), ...(food.versionId ? [food.versionId] : [])]);
  const [times, eaten] = [timesEaten(db, versions.map((row) => row.id)), lastEaten(db, [food.id])];
  const last = eaten.get(food.id);
  const portion = last && portionsOf(db, reader, [last.entryId]).get(last.entryId);
  const packages = db.all("food_products", "food_id = ? ORDER BY name, id", [food.id]);
  reader.load([], packages.map((row) => row.id));
  const versionId = reader.at(food);
  const units = versionId ? reader.units(versionId) : [];
  const packed = versionId && !units.includes("container") && packages.some((row) => reader.units(versionId, row.id).includes("container"));
  const names = foodNames(db);
  const recipes = new Set(recipesWith(db, versions.map((row) => row.id)).map((one) => one.foodId));
  const listOf = (all: FoodNames[]) => all.map(({ id, name }) => ({ id, name })).toSorted((a, b) => a.name.localeCompare(b.name));
  const { sizes, notes, image, steps, ingredientSections, prepMinutes, cookMinutes, link, createdAt, updatedAt } = food;
  return {
    ...identity(food),
    ...numbersOf(reader, food),
    sizes: [...sizes.filter((size) => !size.hidden), ...sizes.filter((size) => size.hidden)],
    units: packed ? [...units, "container"] : units,
    timesEaten: [...times.values()].reduce((sum, one) => sum + one, 0),
    lastEaten: last?.day ?? null,
    lastPortion: portion ? askedAgain(reader, portion) : null,
    notes,
    image,
    steps,
    ingredientSections,
    prepMinutes,
    cookMinutes,
    link,
    versions: versions.filter(({ id }) => !lists || lists({ id, current: id === versionId })).map((row) => {
      const { contents, id, foodId: _, ...source } = row;
      const read = contents.per ? reader.read({ version: id, amount: contents.per }) : { error: "It has no contents yet" };
      return {
        id,
        current: id === versionId,
        per: contents.per ?? null,
        ownNutrients: contents.nutrients ?? null,
        estimated: contents.estimated ?? [],
        components: (contents.components ?? []).map((line) => {
          const part = reader.read(line);
          return {
            ...line,
            foodId: reader.foodOf(line.version)?.id ?? null,
            name: reader.foodOf(line.version)?.name ?? "Unknown",
            ...(part.error === undefined ? { grams: part.grams && shown(part.grams), nutrients: allShown(part.nutrients) } : { nutrients: null, error: part.error }),
          };
        }),
        grams: contents.grams ?? null,
        sizes: contents.sizes ?? [],
        ...(read.error === undefined ? { nutrients: allShown(read.nutrients) } : { nutrients: null, error: read.error }),
        ...source,
        timesEaten: times.get(id) ?? 0,
        lastEaten: eaten.get(id)?.day ?? null,
      };
    }),
    packages: packages.map(packaged),
    usedIn: listOf(names.filter((one) => recipes.has(one.id) && !one.archived)),
    mergedFrom: listOf(names.filter((one) => one.mergedInto === food.id)),
    createdAt,
    updatedAt,
  };
}

/** The summary of a plain food that nothing has used yet. */
function listed({ id, name, shortName, sizes, nutrients }: PlainFood): z.output<typeof M.FoodSummary> {
  return {
    id, kind: "plain", name, shortName: shortName ?? null, brand: null, icon: null, placeId: null, saved: false, archived: false, mergedInto: null,
    versionId: `${id}-v1`, source: "usda", estimated: false, per: { quantity: 100, unit: "g" }, nutrients: macros(nutrients), sizes,
    lastEaten: null, lastPortion: null,
  };
}

/** Where a label and a food's current numbers differ, or null when there is nothing to compare. */
function compare(db: Db, food: Food, label: RowOf<"food_products">["label"] | undefined) {
  const reader = foodReader(db);
  const version = label && reader.at(food);
  const found = version ? differences(reader, version, label) : null;
  return typeof found === "string" ? null : found;
}

/** `POST /foods` with only a barcode: the food it is, saved as a scan would save it. */
async function createScanned(db: Db, barcode: string, dryRun: boolean, { foodDatabase }: FoodHost, now: string): Promise<z.output<typeof M.FoodFound>> {
  const found = await scan(db, barcode, foodDatabase, now);
  if (!found.version)
    throw new ApiError(422, `The food database has ${found.food.name}, but not what is in it. ${found.problem}. Send \`kind\`, \`name\`, and \`version\` with the numbers its label prints`);
  return db.transaction(() => {
    saveFound(db, found);
    comesBack(db, found.food, now);
    return {
      created: !found.food.saved,
      foundBy: found.product?.saved ? "barcode" : found.food.saved ? "label" : null,
      dryRun,
      differences: compare(db, found.food, found.product?.label),
      change: dryRun ? null : db.change(),
      food: changed(db, found.food.id),
    };
  }, !dryRun);
}

/** `POST /foods`: the food this is, made when there is none. */
function findOrCreate(db: Db, body: z.output<typeof M.FoodCreate>, now: string): z.output<typeof M.FoodFound> {
  const { dryRun, reason: _, sizes, version, package: scanned, id: asked, kind, name, ...fields } = body;
  const barcode = scanned && packageId(scanned.barcode);
  const label = version?.nutrients
    ? { per: version.per!, nutrients: version.nutrients, ...(version.ingredients && { ingredients: version.ingredients }) }
    : null;

  const known = barcode ? db.get("food_products", barcode) : undefined;
  const id = asked ?? (barcode && /^\d+$/.test(barcode) ? `gtin-${barcode}` : undefined);
  const byId = id ? db.get("foods", id) : undefined;
  const named = { kind: kind ?? "plain", name: name ?? "", ...fields };
  const byName = known || byId || !name ? undefined : sameName(foodNames(db), named);
  const plain = known || byId || byName ? undefined : ((asked ? PLAIN.get(asked) : undefined) ?? (name ? plainNamed(named) : undefined));
  const found = known ? live(db, known.foodId) : byId ? live(db, byId.id) : byName ? live(db, byName.id) : (plain ? foodRow(db, plain.id, now) : undefined);
  const answer = (food: Food, created: boolean) => {
    return {
      created: created || Boolean(plain),
      foundBy: created ? null : known ? ("barcode" as const) : byId || (asked && plain?.id === asked) ? ("id" as const) : ("name" as const),
      dryRun,
      change: dryRun ? null : db.change(),
      differences: created ? null : compare(db, food, label),
      food: changed(db, food.id),
    };
  };
  const product = (food: Food, own: typeof label): RowOf<"food_products"> => ({
    brand: food.brand, name: food.name, store: null, grams: null, milliliters: null, image: null,
    ...Object.fromEntries(Object.entries(scanned!).filter(([key]) => key !== "barcode")),
    id: barcode!, foodId: food.id, label: own, createdAt: now, updatedAt: now,
  });

  if (found && fields.placeId && found.placeId !== fields.placeId)
    throw new ApiError(422, `That is ${found.name} already, which is not on this place's menu. Leave out \`${known ? "package" : "id"}\` to make the place's own dish, or log ${found.name} there with \`placeId\` on the entry`);
  if (found) {
    comesBack(db, found, now);
    if (barcode && !known) {
      checkLabel(db, found, label);
      // Kept only when it isn't word for word what the food says already.
      const reader = foodReader(db);
      const version = label && reader.at(found);
      const same = version && printsSame(reader, db.get("food_versions", version)!, label);
      db.commit(db.put("food_products", product(found, same ? null : label)));
    }
    return answer(db.find("foods", found.id, "food"), false);
  }
  if (!kind || !name || !version) {
    const missing = Object.entries({ kind, name, version }).flatMap(([key, value]) => (value ? [] : [`\`${key}\``]));
    throw new ApiError(422, `${asked ? `There is no food ${asked} yet` : "There is no such food yet"}. A new one also needs ${missing.join(", ")}${barcode ? ", or send only `package` with its `barcode` to have it looked up" : ""}`);
  }
  if (fields.placeId && !db.get("places", fields.placeId)) throw new ApiError(422, `No place with id ${fields.placeId}`);
  const foodId = id ?? M.newId();
  const first = firstVersion(db, foodId, version, now);
  const food = newFood({ ...fields, id: foodId, kind, name, sizes: editedSizes([], sizes, false), versionId: first.id }, now);
  db.commit(db.put("foods", food), db.put("food_versions", first), ...(barcode ? [db.put("food_products", product(food, null))] : []));
  checkVersion(db, first.id, food);
  // Its recipe may have been brought up to a newer version of what it is made of.
  return answer(db.find("foods", foodId, "food"), true);
}

/** The food of the plain list with exactly this name. By an alias it is only found, since one may name several foods. */
function plainNamed(asked: Pick<Food, "kind" | "name"> & Partial<Pick<Food, "brand" | "placeId">>) {
  if ((asked.kind !== "plain" && asked.kind !== "product") || asked.brand || asked.placeId) return undefined;
  const key = nameKey(asked.name, null);
  return [...PLAIN.values()].find((food) => nameKey(food.name, null) === key);
}

const outcome = "`dryRun` answers the same without keeping anything. `change` is what `POST /food-changes/{id}/undo` takes back.";

const answered = (db: Db, { dryRun }: { dryRun: boolean }, impact: Impact) => ({ dryRun, impact, change: dryRun ? null : db.change() });

export const foodsRoutes = (host: FoodHost): Route[] => [
  route({
    method: "GET",
    path: "/foods",
    tag: "Foods",
    summary: "Find foods by name, or list them",
    description:
      "Everything that can be logged: plain foods, products, dishes, and recipes, each once. Every word of `q` has to start a word of its name, brand, packages, or a food merged into it. The best match comes first, then what was logged last. The generic foods everyone knows (butter, eggs, rice) are found by `q` before anyone has used them, with `saved: false`: their numbers are USDA's, so never type them. Without `q`, the saved foods by name. `lastPortion` logs a food as it was last eaten.",
    query: z.object({
      q: z.string().optional(),
      kind: z.enum(FOOD_KINDS).optional().meta({ description: "Quick adds are listed only when asked for." }),
      placeId: M.ref.optional().meta({ description: "Only this place's menu items." }),
      archived: flag.default(false).meta({ description: "`true` lists the archived ones instead." }),
      limit: limit(50, 5000),
      offset: page.offset,
    }),
    response: paged(M.FoodSummary),
    run({ db, query }) {
      const asked = stems(query.q);
      const quick = () => db.all("foods", "kind = 'quick_add'").map(({ id, kind, name, archived }): FoodNames => ({ id, kind, name, archived }));
      const foods = (query.kind === "quick_add" ? quick() : foodNames(db)).filter(
        (food) =>
          !food.mergedInto &&
          Boolean(food.archived) === query.archived &&
          (!query.kind || food.kind === query.kind) &&
          (!query.placeId || food.placeId === query.placeId),
      );
      const others = asked.length ? otherNames(db) : new Map<string, string[]>();
      const ranked = foods.flatMap((food) => {
        const rank = matches(asked, food, others.get(food.id) ?? []);
        return rank === null ? [] : [{ food, rank, plain: undefined }];
      });
      const plain =
        asked.length && !query.archived && !query.placeId && (query.kind ?? "plain") === "plain"
          ? unsaved(db).flatMap((food) => {
              const rank = matches(asked, food, food.aliases);
              return rank === null ? [] : [{ food, rank, plain: food }];
            })
          : [];
      const eaten = asked.length ? lastEaten(db, ranked.map(({ food }) => food.id)) : undefined;
      const at = (id: string) => eaten?.get(id)?.at ?? "";
      const sorted = [...ranked, ...plain].toSorted(
        (a, b) =>
          b.rank - a.rank || at(b.food.id).localeCompare(at(a.food.id)) || Number(Boolean(a.plain)) - Number(Boolean(b.plain)) || a.food.name.localeCompare(b.food.name),
      );
      const items = sorted.slice(query.offset, query.offset + query.limit);
      const rows = db.byIds("foods", items.flatMap((one) => (one.plain ? [] : one.food.id)));
      const saved = new Map(foodSummaries(db, rows, eaten).map((food) => [food.id, food]));
      return { total: sorted.length, items: items.map((one) => (one.plain ? listed(one.plain) : saved.get(one.food.id)!)) };
    },
  }),
  route({
    method: "GET",
    path: "/foods/{id}",
    tag: "Foods",
    summary: "Read one food whole: its numbers, sizes, versions, packages, and where it is used",
    description: "A merged food still answers, with `mergedInto` naming the one to use.",
    response: M.Food,
    run({ db, params, now }) {
      if (!PLAIN.has(params.id!) || db.get("foods", params.id!)) return foodDetail(db, db.find("foods", params.id!, "food"));
      // Read as it would be saved, which a read doesn't do.
      return db.transaction(() => ({ ...foodDetail(db, foodRow(db, params.id!, now)), saved: false }), false);
    },
  }),
  route({
    method: "POST",
    path: "/foods",
    tag: "Foods",
    summary: "Find a food or make it, with its numbers, sizes, and package",
    description: `With only \`package: { "barcode" }\`, looks the package up and saves what it is: a package of a plain food or of a saved product, or a product of its own. Otherwise finds it by the package's barcode, then \`id\`, then name and brand (a dish only at its own place), so sending it twice makes one food. A package new to a food found by name is added when its label agrees, and refused with the differences when it doesn't. A food found is not changed otherwise, but for an archived one coming back: PATCH it. The \`id\` of a plain food alone saves it, though logging it does that too. ${outcome}`,
    body: M.FoodCreate,
    response: M.FoodFound,
    run({ db, body, now }) {
      const { id, kind, name, version, package: scanned, dryRun } = body;
      const lookUp = scanned && Object.keys(scanned).length === 1 && !id && !kind && !name && !version;
      // Not `atomic`, since a lookup has to be answered before anything can be written.
      return lookUp ? createScanned(db, scanned.barcode, dryRun, host, now) : db.transaction(() => findOrCreate(db, body, now), !dryRun);
    },
  }),
  route({
    method: "PATCH",
    path: "/foods/{id}",
    tag: "Foods",
    summary: "Change a food: its name and look, sizes, numbers, components, or archive it",
    description: `Send only what changes. Names, icons, and notes are just saved. When new sizes, numbers, or components would move logged days, it answers 409 with what would move until you say \`apply\`: \`fix\` or \`from_now_on\`, the latter with \`since\` when it changed on an earlier day. ${outcome}`,
    body: M.FoodPatch,
    response: M.FoodEdited,
    atomic: true,
    run({ db, params, body, now }) {
      const impact = editFood(db, params.id!, body, now);
      return { ...answered(db, body, impact), food: changed(db, params.id!, body.versionId) };
    },
  }),
  route({
    method: "POST",
    path: "/foods/{id}/merge",
    tag: "Foods",
    summary: "Merge foods that turned out to be this one",
    description: `Their versions, packages, and sizes move here and they are archived. No entry is touched. The merge is refused if any would add up differently, or if the foods' energy or macros disagree by more than 5% and label rounding. New logs, favorites, and recipes use this food's current version. ${outcome} That also sends back what was logged from their packages since.`,
    body: M.FoodMerge,
    response: M.FoodEdited,
    atomic: true,
    run({ db, params, body, now }) {
      const impact = mergeFoods(db, params.id!, body, now);
      return { ...answered(db, body, impact), food: changed(db, params.id!) };
    },
  }),
  route({
    method: "POST",
    path: "/foods/{id}/split",
    tag: "Foods",
    summary: "Split versions or packages off a food into a new one",
    description: `What was eaten of them goes along and adds up as before. The new food starts with this one's numbers and sizes: correct them from now on with PATCH. A food that was merged in here by mistake comes back as itself, under its old id, when its version is split off. ${outcome}`,
    body: M.FoodSplit,
    response: M.FoodSplitResult,
    atomic: true,
    run({ db, params, body, now }) {
      const { impact, madeId } = splitFood(db, params.id!, body, now);
      return {
        ...answered(db, body, impact),
        food: changed(db, madeId),
        source: changed(db, params.id!),
      };
    },
  }),
  route({
    method: "GET",
    path: "/food-packages/{barcode}",
    tag: "Foods",
    summary: "Read a package by its barcode, with the food it is",
    response: M.FoodPackageFound,
    run({ db, params }) {
      const row = packageRow(db, params.barcode!);
      const food = live(db, row.foodId);
      const reader = foodReader(db);
      reader.load([], [row.id]);
      const version = reader.at(food);
      return {
        package: packaged(row),
        food: foodSummaries(db, [food])[0],
        units: version ? reader.units(version, row.id) : [],
        differences: compare(db, food, row.label),
      };
    },
  }),
  route({
    method: "PUT",
    path: "/food-packages/{barcode}",
    tag: "Foods",
    summary: "Add a package to a food, move it to another, or correct what it holds",
    description: `Only the fields sent change. Its \`label\` has to agree with the food. When another weight, or what was logged from it being another food, would move logged days, it answers 409 until you say \`apply\`: \`fix\` (that was wrong, and those days follow) or, for another food, \`from_now_on\` (they stay). To take entries along without moving them, split the food. ${outcome}`,
    body: M.FoodPackagePut,
    response: M.FoodPackageSaved,
    atomic: true,
    run({ db, params, body, now }) {
      const { impact, id } = savePackage(db, params.barcode!, body, now);
      const row = db.find("food_products", id, "package");
      return { ...answered(db, body, impact), package: packaged(row), food: changed(db, row.foodId) };
    },
  }),
  route({
    method: "GET",
    path: "/food-changes",
    tag: "Foods",
    summary: "The history of a food, an entry, or everything: who changed what, when, and why",
    description: "Newest first, one item a request, holding only the fields that changed.",
    query: z.object({
      foodId: M.foodRef.optional().meta({ description: "Only changes to this food, its versions, and its packages." }),
      entryId: M.foodRef.optional().meta({ description: "Only changes to this logged entry." }),
      by: z.string().optional().meta({ description: "Only changes by `app` (the owner's phone), `owner`, or a bot token's name." }),
      from: M.day.optional().meta({ description: "Only changes made on this day or later, whatever day the food was eaten." }),
      to: M.day.optional().meta({ description: "Only changes made on this day or earlier." }),
      tz: M.timeZone.meta({ description: "The IANA time zone `from` and `to` are days in. Defaults to UTC." }),
      limit: limit(50, 500),
      before: z.coerce.number().int().optional().meta({ description: "Only changes older than this id, to page on." }),
    }),
    response: z.array(M.FoodHistory),
    run({ db, query }) {
      if (query.foodId && query.entryId) throw new ApiError(400, "Give at most one of foodId and entryId");
      const { from, to, tz, ...rest } = query;
      return history(db, { ...rest, from: from && dayStart(from, tz), to: to && dayStart(addDays(to, 1), tz) });
    },
  }),
  route({
    method: "POST",
    path: "/food-changes/{id}/undo",
    tag: "Foods",
    summary: "Undo one change",
    description: `Puts back every row it changed, archives a food it made, and is refused when a row was changed again since, naming that change. What was logged since from a package that goes back to another food goes with it. An undo is a change too, so it can be undone. ${outcome}`,
    body: M.FoodUndo,
    response: M.FoodUndone,
    atomic: true,
    run({ db, params, body, now }) {
      const change = z.coerce.number().int().parse(params.id);
      return { ...answered(db, body, undo(db, change, now)), undone: change };
    },
  }),
  route({
    method: "GET",
    path: "/food-health",
    tag: "Foods",
    summary: "What to fix in the food data",
    description:
      "`unresolved_portion`: entries left out of the totals. `not_loggable`: a food, favorite, or package that can't be logged as it is. `stale_components`: a recipe that couldn't follow a change. `estimated_size_used`: entries that use a size whose weight is a guess. `duplicate`: foods that look like one. `label_disagrees`: a package whose label isn't its food's. `broken_rule`: a row a phone wrote that an agent's request would be refused for; it counts as written.",
    query: z.object({ kind: z.enum(M.FOOD_ISSUES).optional() }),
    response: z.array(M.FoodIssue),
    run: ({ db, query }) => foodHealth(db).filter((issue) => !query.kind || issue.kind === query.kind),
  }),
];

/** What else each food is called: its aliases in the plain list, its packages, and the foods merged into it. */
function otherNames(db: Db) {
  const foods = lookup(db, "foods");
  const names = new Map<string, string[]>();
  const say = (of: string, ...more: string[]) => {
    const id = homeOf(foods, of);
    names.set(id, [...(names.get(id) ?? []), ...more]);
  };
  for (const { foodId, name } of Object.values(lookup(db, "packages"))) say(foodId, name);
  for (const [id, { name, brand, mergedInto }] of Object.entries(foods)) {
    if (mergedInto) say(id, `${name} ${brand ?? ""}`);
    say(id, ...(PLAIN.get(id)?.aliases ?? []));
  }
  return names;
}

/** The plain foods that aren't rows yet, but for one the owner has under another id, or merged into something else. */
function unsaved(db: Db) {
  const foods = foodNames(db);
  const ids = new Set(foods.map((food) => food.id));
  const names = new Set(foods.flatMap((food) => (food.kind === "plain" && (food.mergedInto || !food.archived) ? nameKey(food.name, food.brand) : [])));
  return [...PLAIN.values()].filter((food) => !ids.has(food.id) && !names.has(nameKey(food.name, null)));
}
