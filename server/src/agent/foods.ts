import { z } from "zod";
import { FOOD_KINDS } from "../../../shared/db/schema";
import type { Portion } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import { editFood, firstVersion, checkLabel, checkVersion, mergeFoods, savePackage, splitFood } from "../food/edit";
import { askedAgain, foodRow, live, matches, named, nameKey, newFood, packageId, PLAIN, sameName, summed, timesEaten, weighs, type PlainFood } from "../food/find";
import { saveFound, scan } from "../food/found";
import { foodHealth } from "../food/health";
import { history, undo } from "../food/history";
import { differences, printsSame } from "../food/label";
import type { Impact } from "../food/impact";
import { foodReader, MADE, type FoodReader } from "../food/reader";
import { editedSizes } from "../food/sizes";
import { stems } from "../food/words";
import { ApiError } from "../http";
import type { Db, RowOf } from "./db";
import { addDays, dayStart } from "./engine";
import * as M from "./models";
import { flag, limit, page, paged, route, type Route } from "./route";

type Food = RowOf<"foods">;
type Eaten = ReturnType<typeof timesEaten>;

const MACROS = ["k", "p", "f", "c"];
const only = (nutrients: Nutrients, ids: string[]) =>
  Object.fromEntries(ids.flatMap((id) => (nutrients[id] === undefined ? [] : [[id, nutrients[id]]])));
const eatenOf = (versions: { id: string }[], eaten: Eaten) => summed(versions.map((row) => eaten.get(row.id)));
const counts = ({ times, last }: ReturnType<typeof eatenOf>) => ({ timesEaten: times, lastEaten: last?.at.slice(0, 10) ?? null });
/** Loads what `askedAgain` needs of these portions, in a few reads. */
function loadPortions(reader: FoodReader, portions: Portion[]) {
  reader.loadPortions(portions);
  const added = portions.flatMap((portion) => portion.changes ?? []).flatMap((change) => ("amount" in change && change.version ? change.version : []));
  reader.load(added.flatMap((version) => reader.foodOf(version)?.versionId ?? []));
}

/** A food's current numbers per 100 g, 100 mL, or serving. */
function numbersOf(reader: FoodReader, food: Food) {
  const found = food.versionId ? reader.numbers(food.versionId) : { error: "It has no current version" };
  return "error" in found ? { per: null, nutrients: null, error: found.error } : found;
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
export function foodSummaries(db: Db, foods: Food[]): z.output<typeof M.FoodSummary>[] {
  const reader = foodReader(db);
  reader.load(foods.flatMap((food) => food.versionId ?? []));
  const versions = Map.groupBy(versionsOf(db, foods.map((food) => food.id)), (row) => row.foodId);
  const eaten = timesEaten(db, [...versions.values()].flat().map((row) => row.id));
  const all = foods.map((food) => ({ food, eaten: eatenOf(versions.get(food.id) ?? [], eaten) }));
  loadPortions(reader, all.flatMap((one) => one.eaten.last?.portion ?? []));
  return all.map(({ food, eaten }) => {
    const { nutrients, ...numbers } = numbersOf(reader, food);
    return {
      ...identity(food),
      ...numbers,
      nutrients: nutrients && only(nutrients, MACROS),
      sizes: food.sizes.filter((size) => !size.hidden),
      ...counts(eaten),
      lastPortion: eaten.last ? askedAgain(reader, food, eaten.last.portion) : null,
    };
  });
}

const versionsOf = (db: Db, foodIds: string[]) =>
  db.select("SELECT id, food_id AS foodId FROM food_versions WHERE food_id IN (SELECT value FROM json_each(?))", [
    JSON.stringify(foodIds),
  ]) as { id: string; foodId: string }[];

const packaged = ({ id, ...row }: RowOf<"food_products">): z.output<typeof M.FoodPackage> => ({ barcode: id, ...row });

/** One food whole: what `GET /foods/{id}` and every change to it answer. */
export function foodDetail(db: Db, food: Food): z.output<typeof M.Food> {
  const { versionId } = food;
  const versions = db
    .all("food_versions", "food_id = ? ORDER BY created_at DESC, id", [food.id])
    .toSorted((a, b) => Number(b.id === food.versionId) - Number(a.id === food.versionId));
  const reader = foodReader(db);
  reader.load([...versions.map((row) => row.id), ...(food.versionId ? [food.versionId] : [])]);
  const eaten = timesEaten(db, versions.map((row) => row.id));
  const all = eatenOf(versions, eaten);
  loadPortions(reader, all.last ? [all.last.portion] : []);
  const packages = db.all("food_products", "food_id = ? ORDER BY name, id", [food.id]);
  const units = versionId ? reader.units(versionId) : [];
  const made = db
    .all("food_versions", MADE)
    .filter((row) => row.contents.components!.some((line) => reader.versions.get(line.version)?.foodId === food.id));
  const { sizes, notes, image, steps, ingredientSections, prepMinutes, cookMinutes, link, createdAt, updatedAt } = food;
  return {
    ...identity(food),
    ...numbersOf(reader, food),
    sizes: [...sizes.filter((size) => !size.hidden), ...sizes.filter((size) => size.hidden)],
    units: units.length && !units.includes("container") && packages.some(weighs) ? [...units, "container"] : units,
    ...counts(all),
    lastPortion: all.last ? askedAgain(reader, food, all.last.portion) : null,
    notes,
    image,
    steps,
    ingredientSections,
    prepMinutes,
    cookMinutes,
    link,
    versions: versions.map((row) => {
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
            ...(part.error === undefined ? { grams: part.grams, nutrients: part.nutrients } : { nutrients: null, error: part.error }),
          };
        }),
        grams: contents.grams ?? null,
        sizes: contents.sizes ?? [],
        ...(read.error === undefined ? { nutrients: read.nutrients } : { nutrients: null, error: read.error }),
        ...source,
        ...counts(eatenOf([row], eaten)),
      };
    }),
    packages: packages.map(packaged),
    usedIn: db
      .byIds("foods", made.map((row) => row.foodId))
      .filter((one) => !one.archived && made.some((row) => row.id === one.versionId))
      .map(({ id, name }) => ({ id, name }))
      .toSorted((a, b) => a.name.localeCompare(b.name)),
    mergedFrom: db.all("foods", "merged_into = ? ORDER BY name", [food.id]).map(({ id, name }) => ({ id, name })),
    createdAt,
    updatedAt,
  };
}

/** The summary of a plain food that nothing has used yet. */
function listed({ id, name, shortName, sizes, nutrients }: PlainFood): z.output<typeof M.FoodSummary> {
  return {
    id, kind: "plain", name, shortName: shortName ?? null, brand: null, icon: null, placeId: null, saved: false, archived: false, mergedInto: null,
    versionId: `${id}-v1`, per: { quantity: 100, unit: "g" }, nutrients: only(nutrients, MACROS), sizes,
    timesEaten: 0, lastEaten: null, lastPortion: null,
  };
}

/** `POST /foods` with only a barcode: the food it is, saved as a scan would save it. */
async function createScanned(db: Db, barcode: string, dryRun: boolean, keys: { geminiApiKey: string | null }, now: string): Promise<z.output<typeof M.FoodFound>> {
  const found = await scan(db, barcode, keys, now);
  if (!found.version)
    throw new ApiError(422, `Open Food Facts has ${found.food.name}, but not what is in it. ${found.problem}. Send \`kind\`, \`name\`, and \`version\` with the numbers its label prints`);
  return db.transaction(() => {
    saveFound(db, found);
    const label = found.product?.label;
    const compared = label && found.food.versionId ? differences(foodReader(db), found.food.versionId, label) : null;
    return {
      created: !found.food.saved,
      foundBy: found.product?.saved ? "barcode" : found.food.saved ? "label" : null,
      dryRun,
      differences: typeof compared === "string" ? null : compared,
      change: dryRun ? null : db.change(),
      food: foodDetail(db, db.find("foods", found.food.id, "food")),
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
  const byName = known || byId || !name ? undefined : sameName(db.all("foods", "kind != 'quick_add'"), named);
  const plain = known || byId || byName ? undefined : ((asked ? PLAIN.get(asked) : undefined) ?? (name ? plainNamed(named) : undefined));
  const found = known ? live(db, known.foodId) : byId ? live(db, byId.id) : byName ? live(db, byName.id) : (plain ? foodRow(db, plain.id, now) : undefined);
  const answer = (food: Food, created: boolean) => {
    const compared = !created && label && food.versionId ? differences(foodReader(db), food.versionId, label) : null;
    return {
      created: created || Boolean(plain),
      foundBy: created ? null : known ? ("barcode" as const) : byId || (asked && plain?.id === asked) ? ("id" as const) : ("name" as const),
      dryRun,
      change: dryRun ? null : db.change(),
      differences: typeof compared === "string" ? null : compared,
      food: foodDetail(db, food),
    };
  };
  const product = (food: Food, own: typeof label): RowOf<"food_products"> => ({
    brand: food.brand, name: food.name, store: null, grams: null, milliliters: null, image: null,
    ...Object.fromEntries(Object.entries(scanned!).filter(([key]) => key !== "barcode")),
    id: barcode!, foodId: food.id, label: own, createdAt: now, updatedAt: now,
  });

  if (found) {
    if (barcode && !known) {
      checkLabel(db, found, label);
      // Kept only when it isn't word for word what the food says already.
      const same = label && found.versionId && printsSame(foodReader(db), found.versionId, label);
      db.commit(db.put("food_products", product(found, same ? null : label)));
    }
    return answer(found, false);
  }
  if (!kind || !name || !version) {
    const missing = Object.entries({ kind, name, version }).flatMap(([key, value]) => (value ? [] : [`\`${key}\``]));
    throw new ApiError(422, `${asked ? `There is no food ${asked} yet` : "There is no such food yet"}. A new one also needs ${missing.join(", ")}${barcode ? ", or send only `package` with its `barcode` to have it looked up" : ""}`);
  }
  if (fields.placeId && !db.get("places", fields.placeId)) throw new ApiError(422, `No place with id ${fields.placeId}`);
  const foodId = id ?? M.newId();
  const first = firstVersion(db, foodId, version, now);
  const food = newFood({ ...fields, id: foodId, kind, name, sizes: editedSizes([], sizes, false).sizes, versionId: first.id }, now);
  db.commit(db.put("foods", food), db.put("food_versions", first), ...(barcode ? [db.put("food_products", product(food, null))] : []));
  checkVersion(db, first.id, food);
  return answer(food, true);
}

/** The food of the plain list with exactly this name. By an alias it is only found, since one may name several foods. */
function plainNamed(asked: Pick<Food, "kind" | "name"> & Partial<Pick<Food, "brand" | "placeId">>) {
  if ((asked.kind !== "plain" && asked.kind !== "product") || asked.brand || asked.placeId) return undefined;
  const key = nameKey(asked.name, null);
  return [...PLAIN.values()].find((food) => nameKey(food.name, null) === key);
}

const outcome = "`dryRun` answers the same without keeping anything. `change` is what `POST /food-changes/{id}/undo` takes back.";

const answered = (db: Db, { dryRun }: { dryRun: boolean }, impact: Impact) => ({ dryRun, impact, change: dryRun ? null : db.change() });

export const foodsRoutes = (keys: { geminiApiKey: string | null }): Route[] => [
  route({
    method: "GET",
    path: "/foods",
    tag: "Foods",
    summary: "Find foods by name, or list them",
    description:
      "Everything that can be logged: plain foods, products, dishes, and recipes, each once. Every word of `q` has to start a word of its name, brand, packages, or a food merged into it. The best match comes first, then what is eaten most. The generic foods everyone knows (butter, eggs, rice) are found by `q` before anyone has used them, with `saved: false`: their numbers are USDA's, so never type them. Without `q`, the saved foods, what is eaten most first. `lastPortion` logs a food as it was last eaten.",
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
      const foods = db.all("foods").filter(
        (food) =>
          !food.mergedInto &&
          food.archived === query.archived &&
          (query.kind ? food.kind === query.kind : food.kind !== "quick_add") &&
          (!query.placeId || food.placeId === query.placeId),
      );
      const others = asked.length ? otherNames(db) : new Map<string, string[]>();
      const ranked = foods.flatMap((food) => {
        const rank = matches(asked, food, others.get(food.id) ?? []);
        return rank === null ? [] : [{ food, rank }];
      });
      const plain =
        asked.length && !query.archived && !query.placeId && (query.kind ?? "plain") === "plain"
          ? unsaved(db).flatMap((food) => {
              const rank = matches(asked, food, food.aliases);
              return rank === null ? [] : [{ plain: food, rank, times: 0 }];
            })
          : [];
      const eaten = timesEaten(db);
      const versions = Map.groupBy(versionsOf(db, ranked.map(({ food }) => food.id)), (row) => row.foodId);
      const nameOf = (one: { food: Food } | { plain: PlainFood }) => ("food" in one ? one.food : one.plain).name;
      const sorted = [...ranked.map((one) => ({ ...one, times: eatenOf(versions.get(one.food.id) ?? [], eaten).times })), ...plain].toSorted(
        (a, b) => b.rank - a.rank || b.times - a.times || Number("plain" in a) - Number("plain" in b) || nameOf(a).localeCompare(nameOf(b)),
      );
      const items = sorted.slice(query.offset, query.offset + query.limit);
      const saved = new Map(foodSummaries(db, items.flatMap((one) => ("food" in one ? one.food : []))).map((food) => [food.id, food]));
      return { total: sorted.length, items: items.map((one) => ("food" in one ? saved.get(one.food.id)! : listed(one.plain))) };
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
    description: `With only \`package: { "barcode" }\`, looks the package up and saves what it is: a package of the plain food its label agrees with, or a product of its own. Otherwise finds it by the package's barcode, then \`id\`, then name and brand (a dish only at its own place), so sending it twice makes one food. A package new to a food found by name is added when its label agrees, and refused with the differences when it doesn't. A food found is not changed otherwise: PATCH it. The \`id\` of a plain food alone saves it, though logging it does that too. ${outcome}`,
    body: M.FoodCreate,
    response: M.FoodFound,
    run({ db, body, now }) {
      const { id, kind, name, version, package: scanned, dryRun } = body;
      const lookUp = scanned && Object.keys(scanned).length === 1 && !id && !kind && !name && !version;
      // Not `atomic`, since a lookup has to be answered before anything can be written.
      return lookUp ? createScanned(db, scanned.barcode, dryRun, keys, now) : db.transaction(() => findOrCreate(db, body, now), !dryRun);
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
      return { ...answered(db, body, impact), food: foodDetail(db, db.find("foods", params.id!, "food")) };
    },
  }),
  route({
    method: "POST",
    path: "/foods/{id}/merge",
    tag: "Foods",
    summary: "Merge foods that turned out to be this one",
    description: `Their versions, packages, and sizes move here and they are archived. No entry is touched, and the merge is refused if any would add up differently. New logs, favorites, and recipes use this food's current version. ${outcome} That also sends back what was logged from their packages since.`,
    body: M.FoodMerge,
    response: M.FoodEdited,
    atomic: true,
    run({ db, params, body, now }) {
      const impact = mergeFoods(db, params.id!, body, now);
      return { ...answered(db, body, impact), food: foodDetail(db, db.find("foods", params.id!, "food")) };
    },
  }),
  route({
    method: "POST",
    path: "/foods/{id}/split",
    tag: "Foods",
    summary: "Split versions or packages off a food into a new one",
    description: `What was eaten of them goes along and adds up as before. The new food starts with this one's numbers and sizes: correct them from now on with PATCH. ${outcome}`,
    body: M.FoodSplit,
    response: M.FoodSplitResult,
    atomic: true,
    run({ db, params, body, now }) {
      const { impact, madeId } = splitFood(db, params.id!, body, now);
      return {
        ...answered(db, body, impact),
        food: foodDetail(db, db.find("foods", madeId, "food")),
        source: foodDetail(db, db.find("foods", params.id!, "food")),
      };
    },
  }),
  route({
    method: "GET",
    path: "/food-packages/{barcode}",
    tag: "Foods",
    summary: "Read a package by its barcode, with the food it is",
    response: M.FoodPackageFound,
    run({ db, params, now }) {
      const { food, version, product } = named(db, { barcode: params.barcode! }, now);
      const row = db.find("food_products", product!, "package");
      const reader = foodReader(db);
      reader.load([version], [row.id]);
      const found = row.label ? differences(reader, version, row.label) : null;
      return {
        package: packaged(row),
        food: foodSummaries(db, [food])[0],
        units: reader.units(version, row.id),
        differences: typeof found === "string" ? null : found,
      };
    },
  }),
  route({
    method: "PUT",
    path: "/food-packages/{barcode}",
    tag: "Foods",
    summary: "Add a package to a food, move it to another, or correct what it holds",
    description: `Only the fields sent change. Its \`label\` has to agree with the food. Entries keep the version they ate, so moving a package moves no day: to take its entries along, split the food. ${outcome}`,
    body: M.FoodPackagePut,
    response: M.FoodPackageSaved,
    atomic: true,
    run({ db, params, body, now }) {
      const { impact, id } = savePackage(db, params.barcode!, body, now);
      const row = db.find("food_products", id, "package");
      return { ...answered(db, body, impact), package: packaged(row), food: foodDetail(db, db.find("foods", row.foodId, "food")) };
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
      "`unresolved_portion`: entries left out of the totals. `no_current_version`: a food that can't be logged. `stale_components`: a recipe that couldn't follow a change. `estimated_size_used`: entries that hang on a guessed weight. `duplicate`: foods that look like one. `label_disagrees`: a package whose label isn't its food's.",
    query: z.object({ kind: z.enum(M.FOOD_ISSUES).optional() }),
    response: z.array(M.FoodIssue),
    run: ({ db, query }) => foodHealth(db).filter((issue) => !query.kind || issue.kind === query.kind),
  }),
];

/** What else each food is called: its aliases in the plain list, its packages, and the foods merged into it. */
function otherNames(db: Db) {
  const names = new Map<string, string[]>();
  const say = (id: string, ...more: string[]) => names.set(id, [...(names.get(id) ?? []), ...more]);
  for (const row of db.all("food_products")) say(row.foodId, `${row.name} ${row.brand ?? ""} ${row.store ?? ""}`);
  for (const row of db.all("foods", "merged_into IS NOT NULL")) say(live(db, row.id).id, `${row.name} ${row.brand ?? ""}`);
  for (const row of db.byIds("foods", PLAIN.keys())) say(live(db, row.id).id, ...PLAIN.get(row.id)!.aliases);
  return names;
}

/** The plain foods that aren't rows yet, but for one the owner has under another id, or merged into something else. */
function unsaved(db: Db) {
  const ids = new Set(db.byIds("foods", PLAIN.keys()).map((food) => food.id));
  const names = new Set(db.all("foods", "kind = 'plain' AND (merged_into IS NOT NULL OR archived = 0)").map((food) => nameKey(food.name, food.brand)));
  return [...PLAIN.values()].filter((food) => !ids.has(food.id) && !names.has(nameKey(food.name, null)));
}
