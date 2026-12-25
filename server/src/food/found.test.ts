import { afterEach, describe, expect, spyOn, test } from "bun:test";
import cases from "../../../shared/food/label-cases.json";
import { testServer } from "../testing";
import { contradiction, differences, type Label } from "./label";
import { foodReader } from "./reader";

/**
 * How a barcode, a label, and a search end at the one food each is (`docs/decisions/food-data.md`, "Finding and
 * making"), with Open Food Facts and Gemini stood in for by what they would say.
 */

type Nutrients = Record<string, number>;
/** A US package on Open Food Facts, whose panel is per `grams`. */
const offProduct = (code: string, name: string, brand: string, grams: number, panel: Nutrients) => ({
  code,
  product_name: name,
  brands: brand,
  serving_quantity: grams,
  serving_quantity_unit: "g",
  serving_size: `1 serving (${grams} g)`,
  nutriments: Object.fromEntries(Object.entries(panel).map(([key, value]) => [`${key}_100g`, (value * 100) / grams])),
});
const OATS = { "energy-kcal": 150, fat: 3, carbohydrates: 27, fiber: 4, proteins: 5 };

type Part = { number?: number; name: string; plain: string; grams: number; counted?: boolean };
type World = {
  products?: ReturnType<typeof offProduct>[];
  /** What the model says each product is, by a word of its name: a plain food's name, or its own name and parts. */
  is?: Record<string, { plain?: string; name?: string; brand?: string; serving?: { quantity: number; unit: string }; parts?: Part[] }>;
  /** A word in the names of what the model gives no answer for; "" fails the whole call. */
  silent?: string;
  /** What the photos of a label show. */
  photo?: Record<string, unknown>;
  /** The ingredients they show. */
  statement?: string[];
};

/** A server whose outside world is `world`, and the calls a phone and an agent make to it. */
function serverIn(world: World) {
  const reported: string[] = [];
  const { agent, config, phone, phoneWrites } = testServer({
    report: { captureMessage: (message) => reported.push(message), captureException: () => undefined },
  });
  const text = (answer: unknown) => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] });
  spyOn(globalThis, "fetch").mockImplementation((async (url: URL | string, init?: RequestInit) => {
    const code = /product\/(\d+)/.exec(String(url))?.[1];
    if (code) {
      const product = world.products?.find((one) => one.code === code);
      return Response.json({ status: product ? 1 : 0, product });
    }
    if (String(url).includes("openfoodfacts")) return Response.json({ hits: world.products ?? [] });
    const request = JSON.parse(String(init!.body));
    if (!request.systemInstruction) {
      const schema = request.generationConfig.responseSchema.properties;
      return text("nutrients" in schema ? world.photo : { ingredients: (world.statement ?? []).map((name) => ({ name })), allergens: [] });
    }
    const asked: { number: number; name: string; brand?: string }[] = JSON.parse(request.contents[0].parts[0].text.split("Products:\n")[1]);
    if (world.silent === "") return new Response("Overloaded", { status: 503 });
    return text({
      products: asked.filter(({ name }) => !world.silent || !name.includes(world.silent)).map(({ number, name, brand }) => ({
        number, name, brand, ...Object.entries(world.is ?? {}).find(([word]) => name.includes(word))?.[1],
      })),
    });
  }) as unknown as typeof fetch);
  const call = async (method: string, path: string, body?: unknown) => {
    const response = await agent("key")(
      new Request(`http://api.test/api${path}`, {
        method, headers: { authorization: `Bearer ${config.ownerToken}` }, ...(body !== undefined && { body: JSON.stringify(body) }),
      }),
    );
    return { status: response.status, body: (await response.json()) as any };
  };
  return {
    call,
    phone,
    phoneWrites,
    reported,
    add: (barcode: string) => call("POST", "/foods", { package: { barcode } }),
    look: (barcode: string) => call("GET", `/food-database/barcode/${barcode}`),
    read: () => call("POST", "/food-database/label", { images: [{ image: btoa("photo"), mediaType: "image/jpeg" }] }),
  };
}

afterEach(() => {
  (globalThis.fetch as unknown as { mockRestore?: () => void }).mockRestore?.();
});

const QUAKER = offProduct("00030000010402", "Old Fashioned Oats", "Quaker", 40, OATS);
// 400 mg of magnesium is a mistake of the page, since 40 g of oats have 55, and 6 mg of sodium is next to none.
const STORE = offProduct("00099482434618", "ORGANIC ROLLED OATS 18 OZ", "365", 40, { ...OATS, magnesium: 0.4, sodium: 0.006 });
const OATS_PHOTO = {
  name: "Old Fashioned Oats", brand: "Quaker", barcode: "030000010402", serving: { quantity: 1, unit: "serving", grams: 40 },
  nutrients: { calories_kcal: 150, protein_g: 5, total_fat_g: 3, total_carbohydrate_g: 27 },
};
const oats = { Oats: { plain: "Rolled oats, dry" }, OATS: { plain: "Rolled oats, dry" } };

describe("a barcode", () => {
  test("packages of several brands are packages of the one plain food their leading numbers agree with", async () => {
    const server = serverIn({ products: [QUAKER, STORE], is: oats });
    const first = await server.add(QUAKER.code);
    const second = await server.add(STORE.code);
    expect([first.body.created, second.body.created]).toEqual([true, false]);
    expect(second.body.food).toMatchObject({ id: first.body.food.id, name: "Rolled oats, dry", brand: null });
    expect(second.body.food.packages.map((one: any) => one.barcode).toSorted()).toEqual([QUAKER.code, STORE.code]);
  });

  test("a package whose label differs from the plain food stays a food of its own, whatever the model says", async () => {
    const sweet = offProduct("00030000010403", "Oats", "Quaker", 40, { ...OATS, "energy-kcal": 165, sugars: 9 });
    const { body } = await serverIn({ products: [sweet], is: oats }).add(sweet.code);
    expect(body.food).toMatchObject({ id: `gtin-${sweet.code}`, kind: "product", brand: "Quaker" });
  });

  test("where a label can't tell, because it rounds to nothing or lacks calories or macros, a product is the plain food it is called", async () => {
    // Sugar's own label would say the same of 1 g as stevia's.
    const stevia = offProduct("00052100002095", "Sweetener", "Truvia", 1, { "energy-kcal": 0, fat: 0, carbohydrates: 1, proteins: 0 });
    const partial = offProduct("00052100002101", "Oil", "Bertolli", 15, { sodium: 0 });
    const jar = offProduct("00052100002125", "Organic Cinnamon", "McCormick", 0.6, { "energy-kcal": 0, fat: 0, carbohydrates: 0, proteins: 0 });
    const empty = offProduct("00052100002132", "Simply Organic Garlic Powder", "Simply Organic", 1, {});
    const is = { Sweetener: { plain: "White sugar" }, Oil: { plain: "Olive oil" }, Cinnamon: { plain: "Cinnamon" }, Garlic: { plain: "Garlic powder" } };
    const server = serverIn({ products: [stevia, partial, jar, empty], is });
    for (const { code, brands } of [stevia, partial]) expect((await server.look(code)).body.food).toMatchObject({ kind: "product", brand: brands });
    for (const [{ code }, name] of [[jar, "Cinnamon"], [empty, "Garlic powder"]] as const) {
      const { food, version, problem } = (await server.look(code)).body;
      expect(food).toMatchObject({ kind: "plain", name });
      expect(version.contents.nutrients.k).toBeGreaterThan(0);
      expect(problem).toBeUndefined();
    }
    // Its sodium says what salt is, though nothing else does.
    const salt = offProduct("00052100002118", "Salt", "Morton", 1.5, { "energy-kcal": 0, fat: 0, carbohydrates: 0, proteins: 0, sodium: 0.59 });
    expect((await serverIn({ products: [salt], is: { Salt: { plain: "Salt" } } }).look(salt.code)).body.food).toMatchObject({ kind: "plain" });
  });

  test("whatever the label of is known can be logged without the model, by what its text says", async () => {
    const bar = offProduct("00722252100900", "Chocolate Chip Bar", "Clif", 68, { "energy-kcal": 250, fat: 5, carbohydrates: 45, proteins: 9 });
    const nuts = offProduct("00722252100917", "PEANUT BAR 2.4 OZ", "Clif", 68, { "energy-kcal": 260, fat: 11, carbohydrates: 40, proteins: 11 });
    const down = serverIn({ products: [QUAKER, bar], silent: "" });
    expect((await down.add(QUAKER.code)).body.food).toMatchObject({ kind: "plain", name: "Rolled oats, dry" });
    expect((await down.add(bar.code)).body.food).toMatchObject({ kind: "product", name: "Chocolate Chip Bar", brand: "Clif" });
    expect(down.reported).toHaveLength(2);
    // One the model leaves out of a search falls back alone.
    const partly = serverIn({ products: [nuts, bar], is: { PEANUT: { name: "Peanut Bar" } }, silent: "Chocolate" });
    const { body } = await partly.call("GET", "/food-database/search?q=clif%20bar");
    expect(body.map((one: any) => one.food.name)).toEqual(["Peanut Bar", "Chocolate Chip Bar"]);
    expect(partly.reported).toHaveLength(1);
  });

  test("a product's name that was merged away leads to the food it became", async () => {
    const bar = (code: string, name: string) => offProduct(code, name, "Clif", 68, { "energy-kcal": 250, fat: 5, carbohydrates: 45, proteins: 9 });
    const [old, into, next] = [bar("00722252100900", "Chocolate Bar"), bar("00722252100917", "Energy Bar"), bar("00722252100924", "Chocolate Bar")] as const;
    const server = serverIn({ products: [old, into, next] });
    const [from, to] = [(await server.add(old.code)).body.food.id, (await server.add(into.code)).body.food.id];
    expect((await server.call("POST", `/foods/${to}/merge`, { from: [from] })).status).toBe(200);
    expect((await server.add(next.code)).body).toMatchObject({ created: false, food: { id: to } });
  });

  test("numbers that contradict each other are never saved", async () => {
    // 28 g of nuts with 6 kcal, and 18 g of fat.
    const wrong = offProduct("00011110000001", "Walnuts", "Kroger", 28, { "energy-kcal": 6, fat: 18, carbohydrates: 4, proteins: 4 });
    const server = serverIn({ products: [wrong], is: { Walnuts: { plain: "Walnuts" } } });
    expect((await server.add(wrong.code)).status).toBe(422);
    expect(await server.phone("foods")).toEqual([]);
    const { version, problem } = (await server.look(wrong.code)).body;
    expect(version).toBeUndefined();
    expect(problem).toBeString();
  });

  test("only numbers no food can have are refused", () => {
    const label = (quantity: number, unit: "g" | "mL", nutrients: Nutrients) => contradiction({ per: { quantity, unit }, nutrients });
    const real = [
      label(355, "mL", { k: 220, p: 0, f: 0, c: 5 }), // Strong cider, its alcohol not printed.
      label(170, "g", { k: 230, p: 1, f: 0, c: 9 }), // Sake, by weight.
      label(8, "g", { k: 0, p: 0, f: 0, c: 8, "269": 0 }), // Erythritol without a line of its own.
      label(100, "g", { k: 200, p: 2, f: 1.5, c: 0.1, "291": 89 }), // Psyllium in Europe, where fiber isn't a carb.
      label(15, "mL", { k: 130, p: 0, f: 14, c: 0, "606": 2 }), // Olive oil.
      label(100, "g", { k: 739 }), // Butter of which only the calories are known.
    ];
    expect(real).toEqual(real.map(() => undefined));
    const wrong = [
      label(100, "g", { k: 800, p: 0, f: 0, c: 0 }), // More than pure alcohol.
      label(100, "mL", { k: 4000, p: 0, f: 0, c: 1000 }),
      label(100, "g", { k: 100, p: 5, f: 2, c: 15, "606": 20 }),
      label(100, "g", { k: 100, p: 5, f: 2, c: 15, "269": 50 }),
    ];
    for (const why of wrong) expect(why).toBeString();
  });

  test("a food a phone saves from its answer and one an agent adds by the same barcode are one food", async () => {
    const bar = offProduct("00722252100900", "Chocolate Chip Bar", "Clif", 68, { "energy-kcal": 250, fat: 5, carbohydrates: 45, proteins: 9 });
    const server = serverIn({ products: [bar] });
    const { food, version, product } = (await server.look(bar.code)).body;
    const { body } = await server.add(bar.code);
    expect(body.food).toMatchObject({ id: food.id, versionId: version.id });
    expect(body.food.packages[0].barcode).toBe(product.id);
    const again = (await server.look(bar.code)).body;
    expect([again.food.saved, again.version.saved, again.product.saved]).toEqual([true, true, true]);
  });
});

test("a branded search leaves out what the database has and lists each food once", async () => {
  const bar = (code: string, name: string) => offProduct(code, name, "Clif", 68, { "energy-kcal": 250, fat: 5, carbohydrates: 45, proteins: 9 });
  const [saved, once, twice] = [bar("00722252100900", "Chocolate Bar"), bar("00722252100917", "Peanut Bar"), bar("00722252100924", "PEANUT bar")] as const;
  const server = serverIn({ products: [saved, once, twice] });
  await server.add(saved.code);
  const { body } = await server.call("GET", "/food-database/search?q=clif%20bar");
  expect(body.map((one: any) => one.product.id)).toEqual([once.code]);
});

test("one container of a four-pack of yogurts weighs one yogurt", async () => {
  const photo = {
    name: "Flip Yogurt", brand: "Chobani", barcode: "818290019608", package: { grams: 512 },
    serving: { quantity: 1, unit: "container", grams: 128 }, nutrients: { calories_kcal: 180, protein_g: 12, total_fat_g: 6, total_carbohydrate_g: 19 },
  };
  const { body } = await serverIn({ photo, is: { Yogurt: { serving: { quantity: 1, unit: "container" } } } }).read();
  expect(body.product.grams).toBe(128);
  expect(body.food.sizes).toMatchObject([{ id: "container", grams: 128 }, { id: "package", grams: 512 }]);
});

test("a known package whose label changed is read whole again: its parts, its sizes, and what it weighs", async () => {
  const kit = offProduct("00030223047803", "Caesar Salad Kit", "Taylor", 100, { "energy-kcal": 150, fat: 12, carbohydrates: 9, proteins: 4 });
  const photo = {
    name: "Caesar Salad Kit", brand: "Taylor", barcode: "030223047803", package: { grams: 340 },
    serving: { quantity: 1, unit: "bowl", grams: 110 }, nutrients: { calories_kcal: 200, protein_g: 4, total_fat_g: 17, total_carbohydrate_g: 9 },
    parts: [{ name: "Dressing", grams: 20, own: { calories_kcal: 90, protein_g: 0, total_fat_g: 9, total_carbohydrate_g: 1 }, counted: true }],
  };
  const server = serverIn({ products: [kit], photo, is: { Salad: { serving: { quantity: 1, unit: "bowl" } } } });
  const before = (await server.add(kit.code)).body.food;
  const { food, version, product, parts } = (await server.read()).body;
  expect(food.id).toBe(before.id);
  expect(version.contents.components).toMatchObject([{ id: "dressing", version: parts[0].version.id, amount: { quantity: 20, unit: "g" } }]);
  expect(food.sizes).toMatchObject([{ id: "bowl", grams: 110 }, { id: "container", grams: 340 }, ...before.sizes]);
  expect(product.grams).toBe(340);
});

test("a label that agrees with a known package adds what is missing, and changes nothing that is there", async () => {
  const kit = offProduct("00030223047803", "Caesar Salad Kit", "Taylor", 100, { "energy-kcal": 180, fat: 15.5, carbohydrates: 8, proteins: 3.6 });
  const panel = { calories_kcal: 200, protein_g: 4, total_fat_g: 17, total_carbohydrate_g: 9 };
  const photo = {
    name: "Caesar Salad Kit", brand: "Taylor", barcode: "030223047803",
    serving: { quantity: 1, unit: "bowl", grams: 110 }, nutrients: panel,
    parts: [{ name: "Dressing", grams: 22, own: { calories_kcal: 90, protein_g: 0, total_fat_g: 9, total_carbohydrate_g: 1 }, counted: true }],
  };
  const server = serverIn({ products: [kit], photo, statement: ["romaine", "oil"], is: { Salad: { serving: { quantity: 1, unit: "bowl" } } } });
  await server.add(kit.code);
  const before = (await server.look(kit.code)).body;
  const { known, food, version, product, parts } = (await server.read()).body;
  expect(known).toBe(true);
  expect(version).toMatchObject({ id: before.version.id, ingredients: "romaine, oil", saved: false });
  // Its numbers are still for 100 g, and so is the 22 g of dressing in 110 g.
  expect(version.contents).toEqual({ ...before.version.contents, components: [{ id: "dressing", version: parts[0].version.id, amount: { quantity: 20, unit: "g" }, optional: "included" }] });
  expect(food.sizes).toEqual([...before.food.sizes, { id: "bowl", name: "bowl", grams: 110 }]);
  expect(product).toEqual(before.product);

  // Of a plain food only the package has a label, and what it says first stays.
  const bag = serverIn({ products: [QUAKER], is: oats, photo: OATS_PHOTO, statement: ["whole grain oats"] });
  await bag.add(QUAKER.code);
  const plain = (await bag.look(QUAKER.code)).body;
  const kept = (await bag.read()).body;
  expect([kept.food, kept.version]).toEqual([plain.food, plain.version]);
  expect(kept.product).toMatchObject({ label: { ingredients: "whole grain oats" }, saved: false });

  // And one with nothing new is today's answer.
  const same = serverIn({ products: [QUAKER], is: oats, photo: OATS_PHOTO });
  await same.add(QUAKER.code);
  expect((await same.read()).body).toEqual((await same.look(QUAKER.code)).body);
});

test("a photo of another package of a food, or of none it can tell, adds what the food lacks beside the parts it has", async () => {
  const kit = offProduct("00030223047803", "Caesar Salad Kit", "Taylor", 100, { "energy-kcal": 180, fat: 15.5, carbohydrates: 8, proteins: 3.6 });
  const dressing = { number: 0, name: "dressing", plain: "Caesar dressing", grams: 15 };
  const photo = {
    name: "Caesar Salad Kit", brand: "Taylor", package: { grams: 680 }, serving: { quantity: 1, unit: "bowl", grams: 110 },
    nutrients: { calories_kcal: 200, protein_g: 4, total_fat_g: 17, total_carbohydrate_g: 9 },
  };
  for (const barcode of [undefined, "030223047810"]) {
    const world: World = { products: [kit], is: { Salad: { parts: [dressing] } }, photo: { ...photo, barcode }, statement: ["romaine", "oil"] };
    const server = serverIn(world);
    await server.add(kit.code);
    const before = (await server.look(kit.code)).body;
    expect(before.version.contents.components.map((line: any) => line.id)).toEqual(["dressing"]);
    // The model calls the same dressing something else this time.
    world.is = { Salad: { parts: [{ ...dressing, name: "caesar dressing packet" }, { number: 0, name: "croutons", plain: "Croutons", grams: 10 }] } };
    const { known, food, version, product, parts } = (await server.read()).body;
    expect([known, food.id, version.id, version.ingredients]).toEqual([true, before.food.id, before.version.id, "romaine, oil"]);
    expect(version.contents.nutrients).toEqual(before.version.contents.nutrients);
    expect(version.contents.components).toMatchObject([before.version.contents.components[0], { id: "croutons", estimated: true }]);
    expect(parts.map((part: any) => part.id)).toEqual(["dressing", "croutons"]);
    // The second package's weight is its own, and without a barcode it can only be the first's.
    expect(product?.grams).toBe(barcode && 680);
    expect(food.sizes.some((size: any) => size.id === "container")).toBe(!barcode);
  }
});

test("a measured dressing the next photo calls something else stays one part, whatever is listed beside it", async () => {
  const kit = offProduct("00030223047803", "Caesar Salad Kit", "Taylor", 150, { "energy-kcal": 270, fat: 22, carbohydrates: 12, proteins: 6 });
  const world: World = { products: [kit] };
  const server = serverIn(world);
  const { id } = (await server.add(kit.code)).body.food;
  const packet = await server.call("POST", "/foods", { kind: "product", name: "Dressing", brand: "Taylor", version: { per: { quantity: 30, unit: "g" }, nutrients: { k: 135, p: 0, f: 14, c: 2 }, source: "label" } });
  const line = { id: "dressing", foodId: packet.body.food.id, amount: { quantity: 20, unit: "g" }, optional: "included" };
  expect((await server.call("PATCH", `/foods/${id}`, { version: { components: [line] } })).status).toBe(200);
  const [full, croutons] = [{ calories_kcal: 135, protein_g: 0, total_fat_g: 14, total_carbohydrate_g: 2 }, { name: "croutons", plain: "Croutons", grams: 10 }];
  const dressing = (name: string, own: Nutrients = full) => ({ name, plain: "Caesar dressing", grams: 30, own });
  // As printed whole, as a guess of the model's, and with nothing but calories.
  const lists: { name: string; plain: string; grams: number; own?: Nutrients }[][] = [
    [dressing("Caesar dressing")], [dressing("Vinaigrette packet")],
    [dressing("Vinaigrette packet"), croutons],
    [dressing("Vinaigrette packet", { calories_kcal: 135 }), { ...croutons, own: { calories_kcal: 40 } }],
  ];
  for (const parts of lists.flatMap((list) => [list, list.toReversed()])) {
    const printed = parts.filter((part) => part.own);
    world.is = { Salad: { parts: parts.map(({ name, plain, grams }) => ({ name, plain, grams, number: printed.findIndex((part) => part.name === name) + 1 })) } };
    world.photo = {
      name: "Caesar Salad Kit", brand: "Taylor", barcode: "030223047803", serving: { quantity: 1, unit: "bowl", grams: 150 },
      nutrients: { calories_kcal: 270, protein_g: 6, total_fat_g: 22, total_carbohydrate_g: 12 },
      parts: printed.map(({ name, grams, own }) => ({ name, grams, own, counted: true })),
    };
    const { known, version } = (await server.read()).body;
    expect(known).toBe(true);
    expect(version.contents.components.map((part: any) => part.id)).toEqual(["dressing", ...(parts.length > 1 ? ["croutons"] : [])]);
  }
});

test("a packet that is like nothing the food has is added, also when the photo doesn't show what it has", async () => {
  const kit = offProduct("00030223047803", "Caesar Salad Kit", "Taylor", 100, { "energy-kcal": 180, fat: 15.5, carbohydrates: 8, proteins: 3.6 });
  const croutons = { name: "croutons", plain: "Croutons", grams: 5 };
  const world: World = { products: [kit], is: { Salad: { parts: [croutons] } } };
  const server = serverIn(world);
  await server.add(kit.code);
  world.is = { Salad: { parts: [{ name: "dressing", plain: "Caesar dressing", grams: 15 }] } };
  world.photo = {
    name: "Caesar Salad Kit", brand: "Taylor", barcode: "030223047803", serving: { quantity: 1, unit: "bowl", grams: 100 },
    nutrients: { calories_kcal: 180, protein_g: 4, total_fat_g: 15, total_carbohydrate_g: 8 },
  };
  const { known, version } = (await server.read()).body;
  expect(known).toBe(true);
  expect(version.contents.components.map((line: any) => line.id)).toEqual(["croutons", "dressing"]);
});

describe("a part that comes apart", () => {
  const panel = { calories_kcal: 430, protein_g: 20, total_fat_g: 34, total_carbohydrate_g: 12 };
  const salad = { name: "Cobb Salad", brand: "Harvest", serving: { quantity: 1, unit: "bowl", grams: 298 }, nutrients: panel };
  const dressing = { number: 1, name: "dressing", plain: "Blue cheese dressing", grams: 30 };
  const model = (part: Part) => ({ Salad: { parts: [part] } });
  const only = ({ body }: { body: any }) => {
    expect(body.parts).toHaveLength(1);
    const line = body.version.contents.components[0];
    expect(line).toMatchObject({ id: body.parts[0].id, version: body.parts[0].version.id });
    return { line, part: body.parts[0] };
  };

  test("a dressing with a column of its own is what the two columns differ by, and the total counts it", async () => {
    const without = { calories_kcal: 210, protein_g: 19, total_fat_g: 11, total_carbohydrate_g: 9 };
    const { line, part } = only(await serverIn({ photo: { ...salad, parts: [{ name: "Dressing", without, withoutGrams: 255 }] }, is: model(dressing) }).read());
    expect(line).toMatchObject({ amount: { quantity: 43, unit: "g" }, optional: "included" });
    expect(part.version.contents.nutrients).toMatchObject({ k: 220, p: 1, f: 23, c: 3 });
    expect(line).not.toHaveProperty("estimated");
  });

  test("a dressing the panel leaves out is extra, with the numbers its packet prints, whatever the model calls it", async () => {
    const own = { calories_kcal: 130, protein_g: 0, total_fat_g: 13, total_carbohydrate_g: 2 };
    const photo = { ...salad, parts: [{ name: "Lemon vinaigrette packet", grams: 28, own, counted: false }] };
    for (const part of [dressing, { ...dressing, number: 0 }]) {
      const { body } = await serverIn({ photo, is: model(part) }).read();
      const at = body.version.contents.components.findIndex((one: any) => one.optional === "extra");
      expect(body.version.contents.components[at].amount).toEqual({ quantity: 28, unit: "g" });
      expect(body.parts[at].version.contents.nutrients).toMatchObject({ k: 130, f: 13, c: 2 });
    }
  });

  test("a dressing with no numbers of its own is the closest plain food, estimated, and holds no more than the whole", async () => {
    const light = { ...salad, nutrients: { calories_kcal: 200, protein_g: 12, total_fat_g: 10, total_carbohydrate_g: 15 } };
    const { line, part } = only(await serverIn({ photo: light, is: model({ ...dressing, number: 0, grams: 40 }) }).read());
    expect(line.estimated).toBe(true);
    expect(part).toMatchObject({ food: { name: "Blue cheese dressing", kind: "plain" } });
    const { nutrients, per } = part.version.contents;
    expect((nutrients.f * line.amount.quantity) / per.quantity).toBeLessThan(11);
  });

  test("two guessed parts together hold no more than the whole", async () => {
    const kit = { ...salad, nutrients: { calories_kcal: 200, protein_g: 12, total_fat_g: 10, total_carbohydrate_g: 15 } };
    const parts = [{ ...dressing, number: 0, grams: 20 }, { number: 0, name: "croutons", plain: "Croutons", grams: 20 }];
    const { body } = await serverIn({ photo: kit, is: { Salad: { parts } } }).read();
    expect(body.version.contents.components).toHaveLength(2);
    for (const id of ["k", "f", "c"]) {
      const held = body.parts.map((part: any, at: number) => (part.version.contents.nutrients[id] * body.version.contents.components[at].amount.quantity) / part.version.contents.per.quantity);
      expect(held[0] + held[1]).toBeLessThan(body.version.contents.nutrients[id] * 1.1);
    }
  });
});

describe("a label agrees with a food when it could be printed of it, at whatever serving each is", () => {
  for (const { name, food, label, agrees } of cases.cases as unknown as { name: string; food: Label; label: Label; agrees: boolean }[])
    test(name, () => {
      const reader = foodReader({ byIds: () => [] } as never);
      reader.versions.set("v", { id: "v", foodId: "f", ...food });
      reader.foods.set("f", { id: "f", name: "F", sizes: cases.sizes } as never);
      const found = differences(reader, "v", label);
      expect(typeof found !== "string" && !found.length).toBe(agrees);
    });
});
