import { z } from "zod";
import { FOOD_KINDS } from "../../../shared/db/schema";
import type { Nutrients } from "../../../shared/food/nutrients";
import { editFood, firstVersion, checkLabel, checkVersion, mergeFoods, savePackage, splitFood } from "../food/edit";
import { live, matches, named, newFood, packageId, sameName, summed, timesEaten } from "../food/find";
import { saveFound, scan } from "../food/found";
import { foodHealth } from "../food/health";
import { history, undo } from "../food/history";
import { differences, printsSame } from "../food/label";
import { foodReader, MADE, type FoodReader } from "../food/reader";
import { editedSizes } from "../food/sizes";
import { stems } from "../food/words";
import { ApiError } from "../http";
import type { Db, RowOf } from "./db";
import * as M from "./models";
import { flag, limit, page, paged, route, type Route } from "./route";

type Food = RowOf<"foods">;
type Eaten = ReturnType<typeof timesEaten>;

const MACROS = ["k", "p", "f", "c"];
const only = (nutrients: Nutrients, ids: string[]) =>
  Object.fromEntries(ids.flatMap((id) => (nutrients[id] === undefined ? [] : [[id, nutrients[id]]])));
/** Counts first, then the newest. */
const eatenOf = (versions: { id: string }[], eaten: Eaten) => summed(versions.map((row) => eaten.get(row.id)));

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
  return foods.map((food) => {
    const { nutrients, ...numbers } = numbersOf(reader, food);
    return {
      ...identity(food),
      ...numbers,
      nutrients: nutrients && only(nutrients, MACROS),
      sizes: food.sizes.filter((size) => !size.hidden),
      ...eatenOf(versions.get(food.id) ?? [], eaten),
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
  const versions = db
    .all("food_versions", "food_id = ? ORDER BY created_at DESC, id", [food.id])
    .toSorted((a, b) => Number(b.id === food.versionId) - Number(a.id === food.versionId));
  const reader = foodReader(db);
  reader.load([...versions.map((row) => row.id), ...(food.versionId ? [food.versionId] : [])]);
  const eaten = timesEaten(db, versions.map((row) => row.id));
  const made = db
    .all("food_versions", MADE)
    .filter((row) => row.contents.components!.some((line) => reader.versions.get(line.version)?.foodId === food.id));
  const { sizes, versionId, placeId: _, notes, image, steps, ingredientSections, prepMinutes, cookMinutes, link, createdAt, updatedAt } = food;
  return {
    ...identity(food),
    ...numbersOf(reader, food),
    sizes: [...sizes.filter((size) => !size.hidden), ...sizes.filter((size) => size.hidden)],
    units: versionId ? reader.units(versionId) : [],
    ...eatenOf(versions, eaten),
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
        ...eatenOf([row], eaten),
      };
    }),
    packages: db.all("food_products", "food_id = ? ORDER BY name, id", [food.id]).map(packaged),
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

type NewFood = z.output<typeof M.FoodCreate>;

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
      food: foodDetail(db, db.find("foods", found.food.id, "food")),
    };
  }, !dryRun);
}

/** `POST /foods`: the food this is, made when there is none. */
function findOrCreate(db: Db, body: NewFood & Required<Pick<NewFood, "kind" | "name" | "version">>, now: string): z.output<typeof M.FoodFound> {
  const { dryRun, reason: _, sizes = [], version, package: scanned, id: asked, ...fields } = body;
  const barcode = scanned && packageId(scanned.barcode);
  const per = version.per!;
  const label = version.nutrients ? { per, nutrients: version.nutrients, ...(version.ingredients && { ingredients: version.ingredients }) } : null;

  const known = barcode ? db.get("food_products", barcode) : undefined;
  const id = asked ?? (barcode && /^\d+$/.test(barcode) ? `gtin-${barcode}` : undefined);
  const byId = id ? db.get("foods", id) : undefined;
  const byName = known || byId ? undefined : sameName(db.all("foods", "merged_into IS NULL AND kind != 'quick_add'"), fields);
  const found = known ? live(db, known.foodId) : byId ? live(db, byId.id) : byName;
  const answer = (food: Food, created: boolean) => {
    const compared = !created && label && food.versionId ? differences(foodReader(db), food.versionId, label) : null;
    return {
      created,
      foundBy: created ? null : known ? ("barcode" as const) : byId ? ("id" as const) : ("name" as const),
      dryRun,
      differences: typeof compared === "string" ? null : compared,
      food: foodDetail(db, food),
    };
  };
  const product = (food: Food, own: typeof label): RowOf<"food_products"> => ({
    brand: food.brand, name: food.name, store: null, grams: null, milliliters: null, image: null,
    ...Object.fromEntries(Object.entries(scanned!).filter(([key]) => key !== "barcode")),
    id: barcode!, foodId: food.id, label: own, createdAt: now, updatedAt: now,
  });

  return db.transaction(() => {
    if (found) {
      if (barcode && !known) {
        checkLabel(db, found, label);
        // Kept only when it isn't word for word what the food says already.
        const same = label && found.versionId && printsSame(foodReader(db), found.versionId, label);
        db.commit(db.put("food_products", product(found, same ? null : label)));
      }
      return answer(found, false);
    }
    if (fields.placeId && !db.get("places", fields.placeId)) throw new ApiError(422, `No place with id ${fields.placeId}`);
    const foodId = id ?? M.newId();
    const first = firstVersion(db, foodId, version, now);
    const food: Food = newFood({ ...fields, id: foodId, sizes: editedSizes([], sizes, false), versionId: first.id }, now);
    db.commit(db.put("foods", food), db.put("food_versions", first), ...(barcode ? [db.put("food_products", product(food, null))] : []));
    checkVersion(db, first.id, food);
    return answer(food, true);
  }, !dryRun);
}

const outcome = "`dryRun` answers the same without keeping anything.";

export const foodsRoutes = (keys: { geminiApiKey: string | null }): Route[] => [
  route({
    method: "GET",
    path: "/foods",
    tag: "Foods",
    summary: "Find foods by name, or list them",
    description:
      "Everything that can be logged: plain foods, products, dishes, and recipes, each once. Every word of `q` has to start a word of its name, brand, packages, or a food merged into it. The best match comes first, then what is eaten most. Without `q`, what is eaten most.",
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
      const others = asked.length ? otherNames(db) : new Map<string, string>();
      const ranked = foods.flatMap((food) => {
        const rank = matches(asked, food, others.get(food.id) ?? "");
        return rank === null ? [] : [{ food, rank }];
      });
      const eaten = timesEaten(db);
      const versions = Map.groupBy(versionsOf(db, ranked.map(({ food }) => food.id)), (row) => row.foodId);
      const sorted = ranked
        .map((one) => ({ ...one, times: eatenOf(versions.get(one.food.id) ?? [], eaten).timesEaten }))
        .toSorted((a, b) => b.rank - a.rank || b.times - a.times || a.food.name.localeCompare(b.food.name));
      const items = sorted.slice(query.offset, query.offset + query.limit).map(({ food }) => food);
      return { total: sorted.length, items: foodSummaries(db, items) };
    },
  }),
  route({
    method: "GET",
    path: "/foods/{id}",
    tag: "Foods",
    summary: "Read one food whole: its numbers, sizes, versions, packages, and where it is used",
    description: "A merged food still answers, with `mergedInto` naming the one to use.",
    response: M.Food,
    run: ({ db, params }) => foodDetail(db, db.find("foods", params.id!, "food")),
  }),
  route({
    method: "POST",
    path: "/foods",
    tag: "Foods",
    summary: "Find or create a food, with its numbers, sizes, and package",
    description: `With only \`package: { "barcode" }\`, looks the package up and saves what it is: a package of the plain food its label agrees with, or a product of its own. Otherwise finds it by the package's barcode, then \`id\`, then name and brand (a dish only at its own place), so sending it twice makes one food. A package new to a food found by name is added when its label agrees, and refused with the differences when it doesn't. A food found is not changed otherwise: PATCH it. ${outcome}`,
    body: M.FoodCreate,
    response: M.FoodFound,
    run: ({ db, body, now }) => {
      const { kind, name, version } = body;
      return kind && name && version ? findOrCreate(db, { ...body, kind, name, version }, now) : createScanned(db, body.package!.barcode, body.dryRun, keys, now);
    },
  }),
  route({
    method: "PATCH",
    path: "/foods/{id}",
    tag: "Foods",
    summary: "Change a food: its name and look, sizes, numbers, components, or archive it",
    description: `Send only what changes. Names, icons, and notes are just saved. When new sizes, numbers, or components would move logged days, it answers 409 with what would move until you say \`apply\`: \`fix\` or \`from_now_on\`. ${outcome}`,
    body: M.FoodPatch,
    response: M.FoodEdited,
    run: ({ db, params, body, now }) =>
      editFood(db, params.id!, body, now, (impact) => ({
        dryRun: body.dryRun,
        impact,
        food: foodDetail(db, db.find("foods", params.id!, "food")),
      })),
  }),
  route({
    method: "POST",
    path: "/foods/{id}/merge",
    tag: "Foods",
    summary: "Merge foods that turned out to be this one",
    description: `Their versions, packages, and sizes move here and they are archived. No entry is touched, and the merge is refused if any would add up differently. New logs, favorites, and recipes use this food's current version. ${outcome} Undo it with \`POST /food-changes/{id}/undo\`.`,
    body: M.FoodMerge,
    response: M.FoodEdited,
    run: ({ db, params, body, now }) =>
      mergeFoods(db, params.id!, body, now, (impact) => ({
        dryRun: body.dryRun,
        impact,
        food: foodDetail(db, db.find("foods", params.id!, "food")),
      })),
  }),
  route({
    method: "POST",
    path: "/foods/{id}/split",
    tag: "Foods",
    summary: "Split versions or packages off a food into a new one",
    description: `What was eaten of them goes along and adds up as before. The new food starts with this one's numbers and sizes: correct them from now on with PATCH. ${outcome}`,
    body: M.FoodSplit,
    response: M.FoodSplitResult,
    run: ({ db, params, body, now }) =>
      splitFood(db, params.id!, body, now, (impact, madeId) => ({
        dryRun: body.dryRun,
        impact,
        food: foodDetail(db, db.find("foods", madeId, "food")),
        source: foodDetail(db, db.find("foods", params.id!, "food")),
      })),
  }),
  route({
    method: "GET",
    path: "/food-packages/{barcode}",
    tag: "Foods",
    summary: "Read a package by its barcode, with the food it is",
    response: M.FoodPackageFound,
    run({ db, params }) {
      const { food, product } = named(db, { barcode: params.barcode! });
      const row = db.find("food_products", product!, "package");
      const found = row.label && food.versionId ? differences(foodReader(db), food.versionId, row.label) : null;
      return { package: packaged(row), food: foodSummaries(db, [food])[0], differences: typeof found === "string" ? null : found };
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
    run: ({ db, params, body, now }) =>
      savePackage(db, params.barcode!, body, now, (impact, id) => {
        const row = db.find("food_products", id, "package");
        return { dryRun: body.dryRun, impact, package: packaged(row), food: foodDetail(db, db.find("foods", row.foodId, "food")) };
      }),
  }),
  route({
    method: "GET",
    path: "/food-changes",
    tag: "Foods",
    summary: "The history of a food, an entry, or everything: who changed what, when, and why",
    description: "Newest first, one item a request, holding only the fields that changed.",
    query: z.object({
      foodId: M.foodRef.optional(),
      entryId: M.foodRef.optional(),
      limit: limit(50, 500),
      before: z.coerce.number().int().optional().meta({ description: "Only changes older than this id, to page on." }),
    }),
    response: z.array(M.FoodHistory),
    run({ db, query }) {
      if (query.foodId && query.entryId) throw new ApiError(400, "Give at most one of foodId and entryId");
      return history(db, query);
    },
  }),
  route({
    method: "POST",
    path: "/food-changes/{id}/undo",
    tag: "Foods",
    summary: "Undo one change",
    description: `Puts back every row it changed, archives a food it made, and is refused when a row was changed again since, naming that change. An undo is a change too, so it can be undone. ${outcome}`,
    body: M.FoodUndo,
    response: M.FoodUndone,
    run({ db, params, body, now }) {
      const change = z.coerce.number().int().parse(params.id);
      return undo(db, change, body.dryRun, now, (impact) => ({ dryRun: body.dryRun, impact, undone: change }));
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

/** What else a food is called: its packages, and the foods merged into it. */
function otherNames(db: Db) {
  const names = new Map<string, string>();
  const say = (id: string, text: string) => names.set(id, `${names.get(id) ?? ""} ${text}`);
  for (const row of db.all("food_products")) say(row.foodId, `${row.name} ${row.brand ?? ""} ${row.store ?? ""}`);
  for (const row of db.all("foods", "merged_into IS NOT NULL")) say(live(db, row.id).id, `${row.name} ${row.brand ?? ""}`);
  return names;
}
