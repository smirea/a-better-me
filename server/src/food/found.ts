import type { FoodComponent, FoodSize } from "../../../shared/food/food";
import { derivedId } from "../../../shared/food/carry";
import { scaled, total, type Nutrients } from "../../../shared/food/nutrients";
import type { Db, RowOf } from "../agent/db";
import * as M from "../agent/models";
import { ApiError } from "../http";
import { inStore, itemCode, live, lives, newFood, packageId, plainRows, sameName } from "./find";
import { marketName, type FoodDatabase, type Product } from "./database";
import { plainFoods, type Identity, type Printed } from "./identify";
import { contradiction, differences, fits, isCalled, MACROS, pers, printsSame, proves, share, type Label } from "./label";
import { foodNames, homeOf, lookup } from "./lookup";
import { isMenuItem, menuIdOf, menuItem } from "./menus";
import { foodReader, weighs, type FoodReader } from "./reader";
import { joinedSizes, labelSizes, type Weighed } from "./sizes";
import { slug } from "./words";

type Food = RowOf<"foods">;
type Version = RowOf<"food_versions">;
type Package = RowOf<"food_products">;
export type Saved<Row> = Row & { saved: boolean };
/** The rows a food is, as they are or would be saved. */
export type FoundFood = {
  /** The food is there already, and nothing about it changes. A row of it that isn't `saved` only has more. */
  known?: true;
  /** A name search matched the brand of this particular package, including a store’s own label. */
  matchedBrand?: true;
  food: Saved<Food>;
  /** Missing when its numbers aren't known, for `problem`. */
  version?: Saved<Version>;
  problem?: string;
  product?: Saved<Package>;
  /** Where it is sold, when that is a chain (`globalPlaces`). */
  place?: Saved<RowOf<"places">>;
  /** What can be left out or added: the food each `optional` component of `version` is, by the component's id. */
  parts: Part[];
};
type Part = { id: string; food: Saved<Food>; version: Saved<Version> };

const is = <Row extends object>(row: Row, saved: boolean): Saved<Row> => ({ ...row, saved });

/** A food that is there, with its current version, that version's parts, and the package it was found by. */
export const known = (db: Db, food: Food, scanned?: Saved<Package>): FoundFood => ({ ...knownAll(db, [food])[0]!, ...(scanned && { product: scanned }) });

/** The same for many, whose versions and parts are read together. */
export function knownAll(db: Db, foods: Food[]): FoundFood[] {
  const versionsOf = (ids: string[]) => new Map(db.byIds("food_versions", ids).map((one) => [one.id, one]));
  const current = versionsOf(foods.flatMap(({ versionId }) => versionId ?? []));
  const all = foods.map((food) => {
    const version = food.versionId ? current.get(food.versionId) : undefined;
    return { food, version, lines: (version?.contents.components ?? []).filter((line) => line.optional) };
  });
  const versions = versionsOf(all.flatMap(({ lines }) => lines.map((line) => line.version)));
  const parts = lives(db, [...versions.values()].map(({ foodId }) => foodId));
  return all.map(({ food, version, lines }) => ({
    known: true,
    food: is(food, true),
    ...(version && { version: is(version, true) }),
    parts: lines.flatMap(({ id, version }) => {
      const its = versions.get(version);
      const part = its && parts.get(its.foodId);
      return part ? [{ id, food: is(part, true), version: is(its, true) }] : [];
    }),
  }));
}

/** The food of a package that is there. */
export function knownPackage(db: Db, id: string): FoundFood | undefined {
  const row = db.get("food_products", id);
  return row && known(db, live(db, row.foodId), is(row, true));
}

/** Calories and macros a food has no number for are unknown, so one that lacks what the label says of them is no match for it. */
const matching = (rule: (reader: FoodReader, food: Food, version: string, label: Label) => boolean) =>
  (db: Db, { food, version }: FoundFood, label: Label | undefined) => {
    if (!label) return true;
    if (!version) return false;
    const reader = readerOf(db, { food, version });
    return MACROS.every((id) => label.nutrients[id] === undefined || reader.math.whole(version.id)[id] !== undefined) && rule(reader, food, version.id, label);
  };
const agrees = matching((reader, _, version, label) => !differences(reader, version, label).length);
/** The same for a package that was said to be this food before, which leaves a plain food more room (`fits`). */
const stays = matching(fits);

/**
 * The one food a product is, by what is printed on it and what it is said to be: the food of its package, the food it is
 * known to be, the plain food or the saved product its label proves it is, or a product of its own. Where the label can't
 * tell, the name does: a jar of cinnamon whose serving rounds to nothing is cinnamon, and a packet of stevia isn't called
 * sugar.
 */
export function settle(db: Db, printed: Printed, identity: Identity, now: string): FoundFood {
  const { barcode } = printed;
  const row = barcode ? db.get("food_products", barcode) : undefined;
  const wrong = printed.label && contradiction(printed.label);
  const said = wrong ? undefined : printed.label;
  const label = said?.nutrients.k === undefined ? undefined : said;

  const its = row && live(db, row.foodId);
  const all = its && known(db, its, is(row, true));
  const sizes = labelSizes(printed.serving, identity.serving, printed.whole);
  // `container` means the package's own weight once it was scanned, so a four-pack's is one of its four.
  const seen: Weighed = sizes.find(({ id }) => id === "container") ?? printed.whole;
  if (all && stays(db, all, label)) return wrong ? all : completed(db, all, printed, identity, { label, sizes, weight: seen }, now);

  const holds = seen.grams || seen.milliliters ? seen : row;
  const packaged = (food: Food, own: Package["label"]): Saved<Package> | undefined =>
    barcode === undefined
      ? undefined
      : is(
          {
            id: barcode, foodId: food.id, brand: identity.brand, name: identity.name, store: printed.store ?? row?.store ?? null, image: row?.image ?? null,
            grams: holds?.grams ?? null, milliliters: holds?.milliliters ?? null,
            label: own,
            createdAt: row?.createdAt ?? now, updatedAt: now,
          },
          false,
        );
  // The package says otherwise now. A brand's own food follows its label, and past days are asked about on saving.
  if (its?.kind === "product" && label) {
    const versionId = M.newId();
    const { parts, components } = partsOf(db, printed, identity, its.id, versionId, label, now);
    const food = { ...its, versionId, updatedAt: now, sizes: [...sizes, ...its.sizes.filter((old) => !sizes.some(({ id }) => id === old.id))] };
    return { food: is(food, false), version: is(versionOf(printed, its.id, versionId, label, now, components), false), product: packaged(food, null)!, parts };
  }

  const { name, shortName, brand } = identity;
  const isOf = (found: FoundFood, names: string[]) =>
    agrees(db, found, said) &&
    (Boolean(said && found.version && proves(readerOf(db, found), found.version.id, said)) ||
      [name, printed.name].some((one) => isCalled(one, [brand, printed.brand ?? null], names)));
  const join = (found: FoundFood): FoundFood => {
    const own = said && { ...said, ...(printed.ingredients && { ingredients: printed.ingredients }) };
    const same = own && found.version && printsSame(readerOf(db, found), found.version, own);
    const scanned = packaged(found.food, same || !own ? null : own);
    const joined = { ...found, ...(scanned && { product: scanned }) };
    // A photo of another package shows the food too. Another package's page only says that it is one.
    return found.food.kind === "product" && printed.source === "label" && !identity.first ? completed(db, joined, printed, identity, { label, sizes, weight: seen }, now) : joined;
  };

  if (identity.is) return join(plainFood(db, identity.is, now));

  const plain = wrong ? undefined : identity.plain;
  if (plain) {
    const found = plainFood(db, plain, now);
    const { name = "", aliases = [] } = [...plainFoods(db).values()].find(({ id }) => id === plain) ?? {};
    if (isOf(found, [name, ...aliases])) return join(found);
  }
  const named = brand ? sameName(foodNames(db).filter((food) => food.kind === "product"), { kind: "product", name, brand })?.id : undefined;
  for (const id of [named, identity.known]) {
    if (!id || its || wrong) continue;
    const saved = known(db, live(db, id));
    if (isOf(saved, [db.get("foods", id)!.name])) return join(saved);
  }

  // Two devices that meet a package make the same food of it.
  const of = identity.first ?? barcode;
  const [first, firstVersion] = !of ? [] : /^\d+$/.test(of) ? [`gtin-${of}`, `gtin-${of}-v1`] : [derivedId("package", of), derivedId("package", of, "v1")];
  const [id, versionId] = first && firstVersion && !db.get("foods", first) ? [first, firstVersion] : [M.newId(), M.newId()];
  const { parts, components } = partsOf(db, printed, identity, id, versionId, label, now);
  const version = label && versionOf(printed, id, versionId, label, now, components);
  const food = newFood(
    { id, kind: "product", name, shortName, brand, versionId: version ? versionId : null, sizes },
    now,
  );
  const scanned = packaged(food, null);
  return {
    food: is(food, false),
    ...(version ? { version: is(version, false) } : { problem: wrong ? `Its numbers can't be right: ${wrong}` : "No nutrition numbers were found" }),
    ...(scanned && { product: scanned }),
    parts,
  };
}

/**
 * A food that is there, with what a label that agrees with it has and it lacks. What is there stays, whoever wrote it,
 * and so do the food's numbers. Those of a plain food are nobody's own, so its package keeps the label.
 */
function completed(
  db: Db, found: FoundFood, printed: Printed, identity: Identity,
  { label, sizes, weight }: { label?: Label; sizes: FoodSize[]; weight: Weighed }, now: string,
): FoundFood {
  const { food, version, product } = found;
  if (!version) return found;
  const { ingredients } = printed;
  const changed = <Row extends { updatedAt: string }>(row: Saved<Row>, more: Partial<Row>): Saved<Row> =>
    Object.keys(more).length ? { ...row, ...more, updatedAt: now, saved: false } : row;
  // The phone leaves the weight out when something was logged in containers of it (`LocalStore.weighing`).
  const weighed = product && !weighs(product) && Boolean(weight.grams || weight.milliliters) && { grams: weight.grams ?? null, milliliters: weight.milliliters ?? null };
  if (food.kind !== "product") {
    const own = product && ingredients && !product.label?.ingredients ? (product.label ?? label) : undefined;
    return product ? { ...found, product: changed(product, { ...weighed, ...(own && { label: { ...own, ingredients } }) }) } : found;
  }
  // What one of several packages holds is its own. A photo without a barcode is of the only one.
  const packages = db.all("food_products", "food_id = ?", [food.id]);
  const isOnly = product ? packages.every(({ id }) => id === product.id) : packages.length < 2;
  // One hidden for weighing the same as another is no news.
  const joined = joinedSizes(sizes.filter(({ id }) => isOnly || (id !== "container" && id !== "package")), food.sizes).filter((size) => food.sizes.includes(size) || !size.hidden);
  const added = label && version.contents.nutrients ? partsLacking(db, found, version, printed, identity, label, now) : { parts: [], components: [] };
  return {
    known: true,
    food: changed(food, joined.length > food.sizes.length ? { sizes: joined } : {}),
    version: changed(version, {
      ...(!version.ingredients && ingredients && { ingredients }),
      ...(added.components.length && { contents: { ...version.contents, components: [...(version.contents.components ?? []), ...added.components] } }),
    }),
    ...(product && { product: changed(product, { ...weighed }) }),
    parts: [...found.parts, ...added.parts],
  };
}

/** What comes apart in the package and isn't among what the food is made of yet, for the amount the food's numbers are for. */
function partsLacking(db: Db, found: FoundFood, version: Version, printed: Printed, identity: Identity, label: Label, now: string) {
  const reader = readerOf(db, found);
  const there = version.contents.components ?? [];
  reader.load(there.map((line) => line.version));
  const scale = pers(reader, version.id, label.per);
  // What is there has taken its room already.
  const held = there.map((line) => {
    const read = reader.read(line);
    return { id: line.id, counted: line.optional !== "extra", ...(read.error === undefined ? read : { nutrients: {}, grams: undefined }) };
  });
  const taken = scaled(total(held.filter((one) => one.counted).map((one) => one.nutrients)), scale);
  const left = Object.fromEntries(Object.entries(label.nutrients).map(([id, value]) => [id, Math.max(0, value - (taken[id] ?? 0))]));
  const { parts, components } = partsOf(
    // Under ids of their own, so that a part taken out of it before stays as it was.
    db, printed, identity, found.food.id, M.newId(), { ...label, nutrients: left }, now,
    held.map(({ id, nutrients, grams }) => ({ id, gram: scaled(nutrients, 1 / (grams || 1)) })),
  );
  return { parts, components: components.map((line) => ({ ...line, amount: { ...line.amount, quantity: tidy(line.amount.quantity / scale) } })) };
}

/**
 * The food of a package our own database has: the one it or another package of the same product is saved as, the plain food
 * it is, or a product of its own. Which packages are one, and which are a plain food, was decided when the database was
 * built, so its label isn't compared again. A package a dish was saved as stays the dish's, and the product is there without it.
 */
function fromDatabase(db: Db, { barcode, product }: { barcode: string; product: Product }, now: string): FoundFood {
  const { barcodes, brand, per, nutrients, serving, size, packages, plain, parts = [] } = product;
  const suffix = product.market ? ` (${marketName(product.market)})` : "";
  const name = product.name + suffix, shortName = product.shortName ? product.shortName + suffix : null;
  const isTaken = Boolean(db.get("food_products", barcode));
  const { serving: own, size: count, panel, ingredients, ...whole } = packages?.[barcode] ?? {};
  const { source, sourceUrl } = panel ?? product;
  let label = nutrients && { per, nutrients };
  if (own && panel) {
    label = { per: { quantity: own.quantity, unit: own.unit }, nutrients: panel.nutrients };
  } else if (own && nutrients && own.quantity !== per.quantity) {
    const { quantity, unit } = own;
    const amounts = Object.fromEntries(Object.entries(nutrients).map(([id, value]) => [id, value * quantity / per.quantity]));
    const printed = { per: { quantity, unit }, nutrients: amounts };
    if (!contradiction(printed)) label = printed;
  }
  // Parts are recorded for one serving, independently of the label's per-100 or per-serving basis.
  const scale = own && serving && own.unit === serving.unit ? own.quantity / serving.quantity : 1;
  const portions = scale === 1 ? parts : parts.map((part) => ({ ...part, grams: tidy(part.grams * scale) }));
  // A dish is only of its own place. Where the owner made two foods of its packages, this is of the one with its numbers.
  const others = db.byIds("food_products", barcodes).map((row) => live(db, row.foodId)).filter((food) => food.kind !== "dish");
  // Keep the owner's corrections when the packages can be measured alike. Without a density,
  // a version in grams cannot log the milliliters printed on a different package.
  const another = others.find((food) => stays(db, known(db, food), label)) ?? others.find((food) => {
    const found = known(db, food);
    return !label || !found.version || !readerOf(db, found).read({ version: found.version.id, amount: label.per }).error;
  });
  return settle(
    db,
    {
      barcode: isTaken ? undefined : barcode, name, brand, store: storeOf(barcode, brand), serving: own ?? serving, whole,
      ingredients: ingredients ?? product.ingredients, label, source,
      sourceUrl: sourceUrl ?? (source === "open_food_facts" && !inStore(barcode) ? `https://world.openfoodfacts.org/product/${barcode}` : undefined),
    },
    { is: menuIdOf(barcodes) ?? another?.id ?? plain, first: barcodes[0], name, shortName, brand: brand ?? null, serving: own ? count : size, parts: portions },
    now,
  );
}

/**
 * The store whose own code an id is, by a name that makes the same id again (`printedPackage`): the brand where that is the
 * store, and else the id's own words, since Costco sells Kirkland.
 */
function storeOf(id: string, brand = ""): string | undefined {
  const store = /^(.+)-\d+$/.exec(id)?.[1];
  return store && (slug(brand) === store ? brand : store.split("-").map(capital).join(" "));
}

/** A scan and a barcode pasted into search look up the same package, including the owner's corrections. */
export async function byBarcode(db: Db, barcode: string, database: FoodDatabase, now: string): Promise<FoundFood | undefined> {
  const there = knownPackage(db, barcode);
  if (there) return there;
  // A store's own code without the store is the one product with that code, whosever it is.
  const item = itemCode(barcode);
  const found = await database.product(item === undefined ? barcode : `-${item}`);
  if (found) return knownPackage(db, found.barcode) ?? fromDatabase(db, found, now);
}

export async function scan(db: Db, text: string, database: FoodDatabase, now: string): Promise<FoundFood> {
  const barcode = packageId(text);
  const found = await byBarcode(db, barcode, database, now);
  if (found) return found;
  const byHand = "POST /foods with `kind`, `name`, `brand`, `version` (the numbers its label prints), and this `package`";
  throw new ApiError(
    404,
    inStore(barcode)
      ? `${barcode} is a store's own code, which only the store's label explains. Save it with ${byHand}, whose \`barcode\` is \`<store>-<item code>\``
      : `Neither the owner's foods nor the food database has ${barcode}. If it is a food you find with GET /foods?q=, add it with PUT /food-packages/${barcode} and \`foodId\`. Otherwise use ${byHand}`,
  );
}

/** The foods our own database finds by name, each once, whether they are saved or not. */
export async function searchBranded(db: Db, query: string, limit: number, database: FoodDatabase, now: string): Promise<FoundFood[]> {
  const [packages, foods] = [lookup(db, "packages"), lookup(db, "foods")];
  const saved = (barcode: string) => {
    const food = packages[barcode] && homeOf(foods, packages[barcode].foodId);
    // A menu's item is every package of its product, and any other dish only the one it was saved from.
    return food && foods[food]?.kind === "dish" && !isMenuItem(food) ? null : food;
  };
  const hits = await database.search(query, limit, saved);
  const found = new Map<string, FoundFood>();
  for (const hit of hits) {
    if (!hit) continue;
    const { barcode, product, matchedBrand } = hit;
    const one = product ? fromDatabase(db, { barcode, product }, now) : knownPackage(db, barcode) ?? plainFood(db, barcode, now);
    if (!one.version || found.has(one.food.id)) continue;
    if (matchedBrand) one.matchedBrand = true;
    found.set(one.food.id, one);
  }
  return [...found.values()];
}

/** A reader that also knows rows nobody has saved. */
function readerOf(db: Db, { food, version }: { food: Food; version?: Version }) {
  const reader = foodReader(db);
  if (!version) return reader;
  reader.load([version.id]);
  reader.versions.set(version.id, { id: version.id, foodId: food.id, ...version.contents });
  reader.foods.set(food.id, food);
  return reader;
}

const versionOf = (
  { ingredients, source, sourceUrl }: Pick<Printed, "ingredients" | "source" | "sourceUrl">,
  foodId: string,
  id: string,
  { per, nutrients }: Label,
  now: string,
  components: FoodComponent[] = [],
): Version => ({
  id, foodId, contents: { per, nutrients, ...(components.length && { components }) }, ingredients: ingredients ?? null,
  source, sourceUrl: sourceUrl ?? null, sourceNote: null, createdAt: now, updatedAt: now,
});

/** A food as it is, or a plain one or a menu's item as its first package would save it. */
function plainFood(db: Db, id: string, now: string): FoundFood {
  if (db.get("foods", id)) return known(db, live(db, id));
  const rows = plainRows(id, now);
  if (!rows) return menuItem(db, id, now)!;
  return { food: is(rows.food, false), version: is(rows.version, false), parts: [] };
}

/**
 * What comes apart in the package, but for what is `there`. A part with numbers of its own on the label is a food of its
 * own, and one without is the plain food closest to it. Whatever the label doesn't print of it is an estimate.
 */
function partsOf(
  db: Db, printed: Printed, { parts: named, brand }: Identity, parent: string, versionOfParent: string, label: Label | undefined, now: string,
  there: { id: string; gram: Nutrients }[] = [],
) {
  const parts: Part[] = [];
  const components: FoodComponent[] = [];
  if (!label) return { parts, components };
  const { serving } = printed;
  const servings = serving?.unit === label.per.unit ? label.per.quantity / serving.quantity : 1;
  const guesses: { amount: FoodComponent["amount"]; weight: number; nutrients: Nutrients }[] = [];
  // One the model left out is still what the label says.
  const left = (printed.parts ?? []).flatMap(({ name }, at) => (named.some((part) => part.printed === at) ? [] : [{ name, printed: at, closest: undefined, grams: 0, counted: true }]));
  const shown = [...named, ...left]
    .map(({ name, printed: at, closest, grams, counted }) => {
      const prints = at === undefined ? undefined : printed.parts?.[at];
      const plain = closest ? plainFood(db, closest, now) : undefined;
      const weight = prints?.grams ?? grams;
      const like = plain?.version && readerOf(db, plain).read({ version: plain.version.id, amount: { quantity: weight, unit: "g" } });
      const guess = like && like.error === undefined ? like.nutrients : undefined;
      // What the packet doesn't print, at the calories it does.
      const more = guess?.k && prints?.nutrients?.k !== undefined ? scaled(guess, prints.nutrients.k / guess.k) : {};
      return { name, line: slug(name), prints, plain, weight, counted, guess, more, nutrients: prints?.nutrients ? { ...more, ...prints.nutrients } : guess };
    })
    .filter(({ weight, nutrients }) => weight > 0 && nutrients)
    .filter(({ line }, index, all) => all.findIndex((one) => one.line === line) === index);
  // The model may call one dressing two things, so what is there is what the photo shows by that name, or else what is most
  // like it, when anything is.
  const isNamed = ({ id }: { id: string }) => shown.some(({ line }) => line === id);
  for (const { id, gram } of [...there.filter(isNamed), ...there.filter((one) => !isNamed(one))]) {
    const far = (one: (typeof shown)[number]) => (one.line === id ? -1 : apart(scaled(one.nutrients!, 1 / one.weight), gram));
    const [nearest] = shown.toSorted((a, b) => far(a) - far(b));
    if (nearest && far(nearest) < ALIKE) shown.splice(shown.indexOf(nearest), 1);
  }
  for (const { name, line, prints, plain, weight, counted, guess, more, nutrients } of shown) {
    let optional: "included" | "extra" = (prints?.counted ?? counted) ? "included" : "extra";
    const guessed = !prints?.grams && { estimated: true as const };
    if (prints?.nutrients) {
      const id = derivedId("part", parent, line);
      const versionId = derivedId("part", versionOfParent, line);
      const there = db.get("foods", id);
      const estimated = Object.keys(more).filter((one) => prints.nutrients![one] === undefined);
      const version = versionOf({ ...printed, ingredients: undefined }, id, versionId, { per: { quantity: weight, unit: "g" }, nutrients: nutrients! }, now);
      if (estimated.length) version.contents.estimated = estimated;
      const food = there ? { ...there, versionId, updatedAt: now } : newFood({ id, kind: "product", name: capital(name), brand, versionId }, now);
      parts.push({ id: line, food: is(food, false), version: is(version, false) });
      components.push({ id: line, version: versionId, amount: { quantity: tidy(weight * servings), unit: "g" }, optional, ...guessed });
    } else if (plain?.version && guess) {
      // A guess can't hold more than the whole food does. When it has next to no room, the label can't be counting it.
      const room = optional === "extra" ? 1 : share(scaled(label.nutrients, 1 / servings), guess);
      if (room < 0.25) optional = "extra";
      const amount = { quantity: tidy(weight * servings), unit: "g" };
      if (guessed) {
        const fits = room < 0.25 ? 1 : room;
        amount.quantity = Math.max(1, Math.round(weight * fits * servings));
        if (optional === "included") guesses.push({ amount, weight: weight * fits, nutrients: scaled(guess, fits) });
      }
      parts.push({ id: line, food: plain.food, version: plain.version });
      components.push({ id: line, version: plain.version.id, amount, optional, ...guessed });
    }
  }
  // Nor can all of them together, or a salad without its dressing and its croutons would be nothing.
  const fits = share(scaled(label.nutrients, 1 / servings), total(guesses.map((one) => one.nutrients)));
  if (fits < 1) for (const { amount, weight } of guesses) amount.quantity = Math.max(1, Math.round(weight * fits * servings));
  return { parts, components };
}

/** How unlike two foods are, by the protein, fat, and carbs in a gram, and by its calories in grams of fat, as far as both say. */
const apart = (a: Nutrients, b: Nutrients) =>
  Object.entries({ p: 1, f: 1, c: 1, k: 1 / 9 }).reduce((sum, [id, one]) => sum + (a[id] === undefined || b[id] === undefined ? 0 : one * Math.abs(a[id] - b[id])), 0);
/** One dressing under two names is mostly less than this apart, and what else is in a kit mostly more: croutons, nuts, cheese. */
const ALIKE = 0.35;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const tidy = (value: number) => Number(value.toPrecision(4));
const unsaved = <Row extends { saved: boolean }>(row: Row | undefined): Omit<Row, "saved">[] => {
  if (!row || row.saved) return [];
  const { saved: _, ...values } = row;
  return [values];
};

/** Saves the rows that aren't there yet, as a phone would. */
export function saveFound(db: Db, found: FoundFood) {
  const foods = [...found.parts, found];
  db.commit(
    ...foods.flatMap(({ food }) => unsaved(food).map((row) => db.put("foods", row as Food))),
    ...foods.flatMap(({ version }) => unsaved(version).map((row) => db.put("food_versions", row as Version))),
    ...unsaved(found.product).map((row) => db.put("food_products", row as Package)),
    ...unsaved(found.place).map((row) => db.put("places", row as RowOf<"places">)),
  );
}
