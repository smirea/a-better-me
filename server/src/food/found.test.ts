import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { pack, prefixText } from "../../../scripts/food-db/release";
import cases from "../../../shared/food/label-cases.json";
import { testServer } from "../testing";
import { barcodesKey, indexKey, prefixKey, RELEASE, type Product } from "./database";
import { PLAIN, printedPackage } from "./find";
import { contradiction, differences, type Label } from "./label";
import { foodReader } from "./reader";

/**
 * How a barcode, a label, and a search end at the one food each is (`docs/decisions/food-data.md`, "Finding and
 * making"), over a release of our own food database, with Gemini stood in for by what it would say.
 */

type Nutrients = Record<string, number>;
/** A product of our own database, whose label is per `grams`. */
const made = (barcode: string, name: string, brand: string, grams: number, nutrients: Nutrients, more: Partial<Product> = {}): Product => ({
  barcodes: [barcode], name, brand, per: { quantity: grams, unit: "g" }, nutrients, serving: { quantity: grams, unit: "g" }, source: "open_food_facts", scans: 1, ...more,
});
/** The id of a food of the plain list, by its name. */
const plain = (name: string) => [...PLAIN.values()].find((food) => food.name === name)!.id;
const OATS = { k: 150, f: 3, c: 27, "291": 4, p: 5 };
const BAR = { k: 250, f: 5, c: 45, p: 9 };

type Part = { number?: number; name: string; plain: string; grams: number; counted?: boolean };
type World = {
  products?: Product[];
  /** What the model says the product of a photo is, by a word of its name: a plain food's name, or its own name and parts. */
  is?: Record<string, { plain?: string; name?: string; brand?: string; serving?: { quantity: number; unit: string }; parts?: Part[] }>;
  /** The model doesn't say what a product is. */
  silent?: true;
  /** What the photos of a label show. */
  photo?: Record<string, unknown>;
  /** The ingredients they show. */
  statement?: string[];
};

/** A server whose outside world is `world`, and the calls a phone and an agent make to it. */
function serverIn(world: World) {
  const reported: string[] = [];
  const { agent, bucket, config, phone, phoneWrites } = testServer({
    report: { captureMessage: (message) => reported.push(message), captureException: () => undefined },
  });
  const text = (answer: unknown) => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] });
  spyOn(globalThis, "fetch").mockImplementation((async (_: URL | string, init?: RequestInit) => {
    const request = JSON.parse(String(init!.body));
    if (!request.systemInstruction) {
      const schema = request.generationConfig.responseSchema.properties;
      return text("nutrients" in schema ? world.photo : { ingredients: (world.statement ?? []).map((name) => ({ name })), allergens: [] });
    }
    const asked: { number: number; name: string; brand?: string }[] = JSON.parse(request.contents[0].parts[0].text.split("Products:\n")[1]);
    if (world.silent) return new Response("Overloaded", { status: 503 });
    return text({
      products: asked.map(({ number, name, brand }) => ({
        number, name, brand, ...Object.entries(world.is ?? {}).find(([word]) => name.includes(word))?.[1],
      })),
    });
  }) as unknown as typeof fetch);
  const release = pack((world.products ?? []).map((one) => JSON.stringify(one)));
  const stocked = Promise.all([
    bucket.put(indexKey(RELEASE), Bun.gzipSync(release.index)),
    ...[...release.prefixes].map(([prefix, group]) => bucket.put(prefixKey(RELEASE, prefix), Bun.gzipSync(prefixText(group)))),
    ...[...release.barcodes].map(([ending, lines]) => bucket.put(barcodesKey(RELEASE, ending), Bun.gzipSync(lines.join("\n")))),
  ]);
  const call = async (method: string, path: string, body?: unknown) => {
    await stocked;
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
    search: async (query: string): Promise<any[]> => (await call("GET", `/food-database/search?q=${encodeURIComponent(query)}`)).body,
    read: () => call("POST", "/food-database/label", { images: [{ image: btoa("photo"), mediaType: "image/jpeg" }] }),
  };
}

afterEach(() => {
  (globalThis.fetch as unknown as { mockRestore?: () => void }).mockRestore?.();
});

const QUAKER = made("00030000010402", "Old Fashioned Oats", "Quaker", 40, OATS, { plain: plain("Rolled oats, dry") });
const OATS_PHOTO = {
  name: "Old Fashioned Oats", brand: "Quaker", barcode: "030000010402", serving: { quantity: 1, unit: "serving", grams: 40 },
  nutrients: { calories_kcal: 150, protein_g: 5, total_fat_g: 3, total_carbohydrate_g: 27 },
};
const oats = { Oats: { plain: "Rolled oats, dry" } };

describe("a barcode", () => {
  test("a barcode pasted into search finds the same package and label as a scan, including after saving", async () => {
    const server = serverIn({ products: [QUAKER] });
    const code = QUAKER.barcodes[0]!;
    for (const typed of ["0 30000 01040 2", code]) {
      const [hit] = await server.search(typed);
      const { body } = await server.look(code);
      expect(hit).toMatchObject({ food: { id: body.food.id }, product: { id: code, label: body.product.label } });
      await server.add(code);
    }
    expect(await server.search("999999010402")).toEqual([]);
  });

  test("packages our database calls one plain food are packages of it, each with the label it prints", async () => {
    // Its label is further from the plain food's numbers than rounding explains, but 40 g of it count the same.
    const store = made("00099482434618", "Organic Rolled Oats", "365", 40, { ...OATS, k: 165 }, { plain: QUAKER.plain });
    const photo = { ...OATS_PHOTO, name: "Organic Rolled Oats", brand: "365", barcode: "099482434618", nutrients: { ...OATS_PHOTO.nutrients, calories_kcal: 165 } };
    const server = serverIn({ products: [QUAKER, store], photo });
    const first = await server.add(QUAKER.barcodes[0]!);
    const second = await server.add(store.barcodes[0]!);
    expect([first.body.created, second.body.created]).toEqual([true, false]);
    expect(second.body.food).toMatchObject({ id: first.body.food.id, name: "Rolled oats, dry", brand: null });
    expect(second.body.food.packages.map((row: any) => [row.barcode, row.name, row.label.nutrients.k])).toEqual([
      [QUAKER.barcodes[0], "Old Fashioned Oats", 150],
      [store.barcodes[0], "Organic Rolled Oats", 165],
    ]);
    // So a photo of it, the health check, and an agent that moves it back all leave it there.
    expect((await server.read()).body).toMatchObject({ known: true, food: { id: first.body.food.id } });
    expect((await server.call("GET", "/food-health?kind=label_disagrees")).body).toEqual([]);
  });

  test("a packet rounded to nothing much is compared in a usual size of its plain food", async () => {
    const packet = made("00013000006408", "Tomato Ketchup", "Heinz", 9, { k: 10, p: 0, f: 0, c: 2, "269": 2, "307": 85 }, { plain: plain("Ketchup") });
    const server = serverIn({ products: [packet] });
    expect((await server.add(packet.barcodes[0]!)).body.food.id).toBe(packet.plain);
    expect((await server.call("GET", "/food-health?kind=label_disagrees")).body).toEqual([]);
  });

  test("a plain food that was merged away is the food it became, for its packages and in a search", async () => {
    const server = serverIn({ products: [QUAKER] });
    const { id } = (await server.call("POST", "/foods", { kind: "plain", name: "My oats", version: { per: { quantity: 40, unit: "g" }, nutrients: OATS, source: "label" } })).body.food;
    expect((await server.call("POST", `/foods/${id}/merge`, { from: [QUAKER.plain] })).status).toBe(200);
    expect((await server.look(QUAKER.barcodes[0]!)).body.food.id).toBe(id);
    expect((await server.search("quaker oats")).map((one) => one.food.id)).toEqual([id]);
  });

  test("another package of a saved product is that product, also when the owner corrected its numbers", async () => {
    const [one, other] = ["00722252100900", "00722252100917"] as const;
    const server = serverIn({ products: [made(one, "Chocolate Chip Bar", "Clif", 68, BAR, { barcodes: [one, other], packages: { [other]: { grams: 408 } } })] });
    const { id } = (await server.add(one)).body.food;
    expect((await server.call("PATCH", `/foods/${id}`, { name: "Clif bar", version: { nutrients: { ...BAR, k: 300 } } })).status).toBe(200);
    const { body } = await server.add(other);
    expect(body).toMatchObject({ created: false, food: { id, name: "Clif bar" } });
    expect(body.food.packages.map((row: any) => [row.barcode, row.grams])).toEqual([[one, null], [other, 408]]);
  });

  const [packCode, bagCode, ozCode] = ["00014100040001", "00014100042952", "00014100049999"] as const;
  const crackers = made(packCode, "Cheddar Crackers", "Pepperidge Farm", 30, { k: 140, p: 3, f: 5, c: 20 }, {
    barcodes: [packCode, bagCode, ozCode],
    serving: { quantity: 30, unit: "g", text: "55 Pieces (30g)" },
    size: { quantity: 55, unit: "piece" },
    packages: {
      [packCode]: { grams: 56.7, serving: { quantity: 57, unit: "g", text: "1 Pack (57g)" }, size: { quantity: 1, unit: "pack" } },
      [bagCode]: { grams: 187.1 },
      [ozCode]: { serving: { quantity: 28, unit: "g", text: "1 oz" } },
    },
  });
  const [fourPack, tub] = ["00818290010001", "00818290010002"] as const;
  const yogurt = made(fourPack, "Plain Yogurt", "Chobani", 150, { k: 90, p: 15, f: 0, c: 6 }, {
    barcodes: [fourPack, tub],
    serving: { quantity: 150, unit: "g" },
    packages: {
      [fourPack]: { grams: 600, serving: { quantity: 150, unit: "g", text: "1 container" }, size: { quantity: 1, unit: "container" } },
      [tub]: { grams: 907, serving: { quantity: 170, unit: "g", text: "3/4 cup" }, size: { quantity: 0.75, unit: "cup" } },
    },
  });

  test("a scan of a multi-barcode product uses that package's serving size and count while search lists the product once", async () => {
    const server = serverIn({ products: [crackers, yogurt] });

    // Search lists the product once at its canonical serving even when another package sorts first.
    const hits = await server.search("cheddar crackers");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({
      food: { id: `gtin-${packCode}`, sizes: [{ id: "serving", grams: 30 }, { id: "piece", grams: 0.5455 }, { id: "container", grams: 187.1 }] },
      version: { contents: { per: { quantity: 30, unit: "g" }, nutrients: { k: 140, p: 3, f: 5, c: 20 } } },
      product: { id: bagCode, grams: 187.1 },
    });

    // Scanning each barcode gets its own serving size, count, scaled label, and package weight under one food id.
    const scannedPack = (await server.look(packCode)).body;
    expect(scannedPack).toMatchObject({
      food: { id: `gtin-${packCode}`, sizes: [{ id: "pack", grams: 57 }, { id: "container", grams: 56.7 }] },
      version: { contents: { per: { quantity: 57, unit: "g" }, nutrients: { k: 266, p: 5.7, f: 9.5, c: 38 } } },
      product: { id: packCode, grams: 56.7 },
    });
    const scannedBag = (await server.look(bagCode)).body;
    expect(scannedBag).toMatchObject({
      food: { id: `gtin-${packCode}`, sizes: [{ id: "serving", grams: 30 }, { id: "piece", grams: 0.5455 }, { id: "container", grams: 187.1 }] },
      version: { contents: { per: { quantity: 30, unit: "g" }, nutrients: { k: 140 } } },
      product: { id: bagCode, grams: 187.1 },
    });
    const scannedOz = (await server.look(ozCode)).body;
    expect(scannedOz.food.sizes).toEqual([{ id: "serving", name: "serving", grams: 28 }]);
    expect(scannedOz.version.contents.per).toEqual({ quantity: 28, unit: "g" });

    // Mixed containers: 4-pack keeps one cup as `container` and the whole pack as `package`; tub keeps its 3/4 cup serving.
    const scannedFourPack = (await server.look(fourPack)).body;
    expect(scannedFourPack).toMatchObject({
      food: { sizes: [{ id: "container", grams: 150 }, { id: "package", grams: 600 }] },
      version: { contents: { per: { quantity: 150, unit: "g" }, nutrients: { k: 90, p: 15, f: 0, c: 6 } } },
      product: { id: fourPack, grams: 150 },
    });
    const scannedTub = (await server.look(tub)).body;
    expect(scannedTub).toMatchObject({
      food: { sizes: [{ id: "serving", grams: 170 }, { id: "cup", grams: 226.7 }, { id: "container", grams: 907 }] },
      version: { contents: { per: { quantity: 170, unit: "g" }, nutrients: { k: 102, p: 17, f: 0, c: 6.8 } } },
      product: { id: tub, grams: 907 },
    });
    const [yogurtHit] = await server.search("chobani plain yogurt");
    expect(yogurtHit).toMatchObject({
      food: { id: `gtin-${fourPack}`, sizes: [{ id: "container", grams: 150 }, { id: "package", grams: 600 }] },
      version: { contents: { per: { quantity: 150, unit: "g" } } },
    });
    expect(yogurtHit.product.id).toBe(fourPack);
  });

  test("scanning another package of an already logged product keeps the logged food and entries intact", async () => {
    const server = serverIn({ products: [crackers, yogurt] });

    const saved = (await server.add(bagCode)).body.food;
    const logged = await server.call("POST", "/food-entries", {
      day: "2026-12-26", minute: 720, items: [{ barcode: bagCode, amount: { quantity: 1, unit: "serving" } }],
    });
    expect(logged.status).toBe(200);

    const looked = (await server.look(packCode)).body;
    expect(looked).toMatchObject({
      known: true,
      food: { id: saved.id, saved: true, sizes: saved.sizes },
      version: { id: saved.versionId, saved: true },
      product: { id: packCode, foodId: saved.id, grams: 56.7, saved: false },
    });
    const added = (await server.add(packCode)).body;
    expect(added).toMatchObject({ created: false, food: { id: saved.id, sizes: saved.sizes } });
    expect(added.food.packages.map((row: any) => [row.barcode, row.grams])).toEqual([
      [packCode, 56.7],
      [bagCode, 187.1],
    ]);

    const entry = (await server.call("GET", `/food-entries/${logged.body.entries[0].id}`)).body;
    expect(entry).toMatchObject({ grams: 30, amounts: { k: 140, p: 3, f: 5, c: 20 } });

    // Adding a four-pack to a saved tub keeps the tub's sizes and records one cup as the four-pack's container weight.
    const savedTub = (await server.add(tub)).body.food;
    const addedFourPack = (await server.add(fourPack)).body;
    expect(addedFourPack).toMatchObject({ created: false, food: { id: savedTub.id, sizes: savedTub.sizes } });
    expect(addedFourPack.food.packages.map((row: any) => [row.barcode, row.grams])).toEqual([
      [fourPack, 150],
      [tub, 907],
    ]);
  });

  test("each package of a plain food with several barcodes keeps its own serving label and weight", async () => {
    const [canister, packet] = ["00030000010402", "00030000010419"] as const;
    const multiOats = made(canister, "Old Fashioned Oats", "Quaker", 40, OATS, {
      barcodes: [canister, packet],
      plain: plain("Rolled oats, dry"),
      packages: {
        [canister]: { grams: 1190 },
        [packet]: { grams: 55, serving: { quantity: 55, unit: "g", text: "1 packet" }, size: { quantity: 1, unit: "packet" } },
      },
    });
    const server = serverIn({ products: [multiOats] });
    const first = (await server.add(canister)).body;
    const second = (await server.add(packet)).body;
    expect([first.created, second.created]).toEqual([true, false]);
    expect(second.food.id).toBe(multiOats.plain);
    expect(second.food.packages.map((row: any) => [row.barcode, row.grams, row.label.per.quantity, row.label.nutrients.k])).toEqual([
      [canister, 1190, 40, 150],
      [packet, 55, 55, 206.25],
    ]);
  });

  test("a store's own code without the store is the one product with that code, and none when two stores have it", async () => {
    const chips = (id: string) => made(id, "Corn Chips", "Trader Joe's", 28, { k: 150, f: 8, c: 17, p: 2 });
    const almonds = made("00085239270158", "Roasted Almonds", "Good & Gather", 28, { k: 170, f: 15, c: 6, p: 6 }, { plain: "usda-170158" });
    const server = serverIn({ products: [chips("trader-joes-170158"), chips("trader-joes-614207"), chips("trader-joes-210843"), almonds] });
    expect((await server.look("00170158")).body.product).toMatchObject({ id: "trader-joes-170158" });
    expect((await server.look("00614207")).body.product).toMatchObject({ id: "trader-joes-614207", store: "Trader Joe's" });
    // With this package's price behind it, as on a scale's label, and as the phone reads that.
    for (const code of ["210843007991", "210843"]) expect((await server.look(code)).body.product.id).toBe("trader-joes-210843");
    const both = serverIn({ products: [chips("trader-joes-614207"), chips("wegmans-614207")] });
    expect((await both.look("00614207")).status).toBe(404);
    expect(await both.search("00614207")).toEqual([]);
    for (const code of ["trader-joes-614207", "wegmans-614207"]) {
      expect((await both.search(code)).map((hit) => hit.product.id)).toEqual([code]);
    }
  });

  test("a package nobody saved is of the food its product's other packages make, and of two such foods the one with its numbers", async () => {
    const barcodes = ["00722252100900", "00722252100917", "00722252100924"];
    const server = serverIn({ products: [made(barcodes[0]!, "Chocolate Chip Bar", "Clif", 68, BAR, { barcodes })] });
    expect(new Set(await Promise.all(barcodes.map(async (one) => (await server.look(one)).body.food.id))).size).toBe(1);
    const { id } = (await server.add(barcodes[1]!)).body.food;
    const other = { id: "0d1c7a52-6d0e-4a55-9c5b-3f1f3d3b7a10", kind: "product", name: "New Chip Bar", brand: "Clif", package: { barcode: barcodes[0] }, version: { per: { quantity: 68, unit: "g" }, nutrients: { ...BAR, k: 350, c: 70 }, source: "label" } };
    expect((await server.call("POST", "/foods", other)).body.food.id).not.toBe(id);
    expect((await server.look(barcodes[2]!)).body.food.id).toBe(id);
  });

  test("the store saved with its own code makes the same package again, whatever the brand", async () => {
    const server = serverIn({ products: [["costco-210843", "Kirkland Signature"], ["h-e-b-614207", "H-E-B"], ["whole-foods-market-60295", "365"]].map(([id, brand]) => made(id!, "Corn Chips", brand!, 28, { k: 150, f: 8, c: 17, p: 2 })) });
    for (const [code, name] of [["210843007991", "Costco"], ["00614207", "H-E-B"], ["00060295", "Whole Foods Market"]] as const) {
      const { id, store } = (await server.look(code)).body.product;
      expect([store, printedPackage(code, store)]).toEqual([name, id]);
    }
  });

  test("a product's name that was merged away leads to the food it became", async () => {
    const [old, into, next] = [["00722252100900", "Chocolate Bar"], ["00722252100917", "Energy Bar"], ["00722252100924", "Chocolate Bar"]].map(
      ([code, name]) => made(code!, name!, "Clif", 68, BAR),
    );
    const server = serverIn({ products: [old!, into!, next!] });
    const [from, to] = [(await server.add(old!.barcodes[0]!)).body.food.id, (await server.add(into!.barcodes[0]!)).body.food.id];
    expect((await server.call("POST", `/foods/${to}/merge`, { from: [from] })).status).toBe(200);
    expect((await server.add(next!.barcodes[0]!)).body).toMatchObject({ created: false, food: { id: to } });
  });

  test("a product without numbers is never saved", async () => {
    const { nutrients: _, ...bare } = made("00011110000001", "Walnut Halves", "Kroger", 28, {});
    const server = serverIn({ products: [bare] });
    expect((await server.add("00011110000001")).status).toBe(422);
    expect(await server.phone("foods")).toEqual([]);
    const { version, problem } = (await server.look("00011110000001")).body;
    expect(version).toBeUndefined();
    expect(problem).toBeString();
  });

  test("a food a phone saves from its answer and one an agent adds by the same barcode are one food", async () => {
    for (const code of ["00722252100900", "trader-joes-614207"]) {
      const server = serverIn({ products: [made(code, "Chocolate Chip Bar", "Clif", 68, BAR)] });
      const { food, version, product } = (await server.look(code)).body;
      const { body } = await server.add(code);
      expect(body.food).toMatchObject({ id: food.id, versionId: version.id });
      expect(body.food.packages[0].barcode).toBe(product.id);
      const again = (await server.look(code)).body;
      expect([again.food.saved, again.version.saved, again.product.saved]).toEqual([true, true, true]);
    }
  });
});

describe("a label", () => {
  const photo = (name: string, brand: string, grams: number, nutrients: Nutrients) => ({ name, brand, serving: { quantity: 1, unit: "serving", grams }, nutrients });
  const zero = { calories_kcal: 0, protein_g: 0, total_fat_g: 0, total_carbohydrate_g: 0 };

  test("one that differs from the plain food is of a food of its own, whatever the model says", async () => {
    const sweet = photo("Oats", "Quaker", 40, { ...OATS_PHOTO.nutrients, calories_kcal: 165, total_sugars_g: 9 });
    const { body } = await serverIn({ photo: sweet, is: oats }).read();
    expect(body.food).toMatchObject({ kind: "product", brand: "Quaker" });
  });

  test("one that can't tell, because it rounds to nothing or lacks calories or macros, is of the plain food the product is called", async () => {
    const is = { Sweetener: { plain: "White sugar" }, Oil: { plain: "Olive oil" }, Cinnamon: { plain: "Cinnamon" }, Garlic: { plain: "Garlic powder" }, Salt: { plain: "Salt" } };
    const read = async (shown: ReturnType<typeof photo>) => (await serverIn({ photo: shown, is }).read()).body;
    // Sugar's own label would say the same of 1 g as stevia's.
    const stevia = photo("Sweetener", "Truvia", 1, { ...zero, total_carbohydrate_g: 1 });
    const partial = photo("Oil", "Bertolli", 15, { sodium_mg: 0 });
    for (const shown of [stevia, partial]) expect((await read(shown)).food).toMatchObject({ kind: "product", brand: shown.brand });
    const jar = photo("Organic Cinnamon", "McCormick", 0.6, zero);
    const empty = photo("Simply Organic Garlic Powder", "Simply Organic", 1, {});
    for (const [shown, name] of [[jar, "Cinnamon"], [empty, "Garlic powder"]] as const) {
      const { food, version, problem } = await read(shown);
      expect(food).toMatchObject({ kind: "plain", name });
      expect(version.contents.nutrients.k).toBeGreaterThan(0);
      expect(problem).toBeUndefined();
    }
    // Its sodium says what salt is, though nothing else does.
    expect((await read(photo("Salt", "Morton", 1.5, { ...zero, sodium_mg: 590 }))).food).toMatchObject({ kind: "plain" });
  });

  test("one that is known can be logged without the model, by what its text says", async () => {
    const plain = serverIn({ photo: OATS_PHOTO, silent: true });
    expect((await plain.read()).body.food).toMatchObject({ kind: "plain", name: "Rolled oats, dry" });
    expect(plain.reported).toHaveLength(1);
    const bar = photo("Chocolate Chip Bar", "Clif", 68, { calories_kcal: 250, protein_g: 9, total_fat_g: 5, total_carbohydrate_g: 45 });
    expect((await serverIn({ photo: bar, silent: true }).read()).body.food).toMatchObject({ kind: "product", name: "Chocolate Chip Bar", brand: "Clif" });
  });

  test("numbers that contradict each other are never answered", async () => {
    // 28 g of nuts with 6 kcal, and 18 g of fat.
    const wrong = photo("Walnuts", "Kroger", 28, { calories_kcal: 6, protein_g: 4, total_fat_g: 18, total_carbohydrate_g: 4 });
    const { version, problem } = (await serverIn({ photo: wrong, is: { Walnuts: { plain: "Walnuts" } } }).read()).body;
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
});

test("a branded search lists each food once: packages of one plain food, and products alike in name and numbers", async () => {
  const oats = made("00099482434618", "Rolled Oats", "365", 40, OATS, { plain: QUAKER.plain });
  const [bar, copy, light] = [["00722252100900", "Clif", BAR], ["00722252100917", "Kind", { ...BAR, k: 255 }], ["00722252100924", "Lara", { ...BAR, k: 150, c: 20 }]].map(
    ([code, brand, nutrients]) => made(code as string, brand === "Kind" ? "Peanut OATS bars" : "Peanut Oats Bar", brand as string, 68, nutrients as Nutrients),
  ) as [Product, Product, Product];
  // Neither is USDA's coconut water by its numbers, but both are called that.
  const [pure, organic] = ["Pure Coconut Water", "Organic Coconut Water"].map((name, at) =>
    made(`0072225210093${at}`, name, "Clif", 240, { k: 45, p: 0, f: 0, c: 11 }, { like: plain("Coconut water"), scans: 5 - at }),
  ) as [Product, Product];
  const server = serverIn({ products: [{ ...QUAKER, name: "Oats", scans: 9 }, { ...bar, scans: 8 }, { ...copy, scans: 7 }, { ...oats, scans: 6 }, pure, organic, light] });
  await server.add(bar.barcodes[0]!);
  const found = async (query: string) => (await server.search(query)).filter((one) => one.food.kind !== "dish").map((one) => one.food.brand ?? one.food.name);
  expect(await found("oats")).toEqual(["Rolled oats, dry", "Clif", "Lara"]);
  expect((await server.search("oats"))[0].product).toBeUndefined();
  expect((await server.search("oats"))[0].matchedBrand).toBeUndefined();
  expect((await server.search("365 oats"))[0]).toMatchObject({
    matchedBrand: true, food: { id: QUAKER.plain }, product: { id: oats.barcodes[0], brand: "365", name: "Rolled Oats" },
  });
  // One that names a brand is about that brand's own.
  expect(await found("kind oats")).toEqual(["Kind"]);
  expect((await server.search("coconut water")).map((one) => one.food.name)).toEqual(["Pure Coconut Water"]);
});

test("a package the owner split off is that food in a search, whatever our database calls it", async () => {
  const store = made("00099482434618", "Rolled Oats", "365", 40, OATS, { plain: QUAKER.plain });
  // The one split off is the second of its product's barcodes.
  const server = serverIn({ products: [{ ...QUAKER, barcodes: ["00030000010204", QUAKER.barcodes[0]!] }, store] });
  const { id } = (await server.add(QUAKER.barcodes[0]!)).body.food;
  await server.add(store.barcodes[0]!);
  const own = (await server.call("POST", `/foods/${id}/split`, { name: "My Quaker", packages: [QUAKER.barcodes[0]] })).body.food;
  expect((await server.search("quaker oats")).map((one) => one.food.id)).toEqual([own.id]);
  expect((await server.search("quaker oats"))[0].matchedBrand).toBe(true);
  expect((await server.look(QUAKER.barcodes[0]!)).body.matchedBrand).toBeUndefined();
  expect((await server.search("365 oats")).map((one) => one.food.id)).toEqual([id]);
});

test("grouped results show the owner's saved package and corrections whichever label ranked higher", async () => {
  const products = [
    made("00000074986712", "Chocolate Deluxe Protein Bar", "Pure Protein", 50, { k: 180, p: 21 }, { scans: 9 }),
    made("00749826004181", "Chocolate Deluxe", "Pure Protein", 50, { k: 200, p: 21 }, { scans: 8 }),
  ];
  for (const product of products) {
    const server = serverIn({ products });
    const code = product.barcodes[0]!;
    const { id } = (await server.add(code)).body.food;
    expect((await server.call("PATCH", `/foods/${id}`, { name: "My bar", version: { nutrients: { k: 190, p: 20 } } })).status).toBe(200);
    const results = await server.search("pure protein chocolate deluxe");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      food: { id, name: "My bar", saved: true }, product: { id: code, saved: true },
      version: { saved: true, contents: { nutrients: { k: 190, p: 20 } } }, matchedBrand: true,
    });
  }
});

test("a product whose packages were saved as two foods is both in a search, and never a dish made with one", async () => {
  const [first, second, third] = ["00057000032463", "00057000032470", "00057000032487"] as const;
  const server = serverIn({ products: [made(first, "Tomato Ketchup", "Heinz", 17, { k: 20, p: 0, f: 0, c: 5 }, { barcodes: [first, second, third] })] });
  const save = async (barcode: string, name: string, k: number, more = {}) =>
    (await server.call("POST", "/foods", { kind: "product", name, brand: "Heinz", version: { per: { quantity: 17, unit: "g" }, nutrients: { k, p: 0, f: 0, c: k / 4 }, source: "label" }, package: { barcode }, ...more })).body.food;
  const dish = await save(first, "Fries with ketchup", 300, { kind: "dish", brand: undefined });
  expect((await server.search("heinz ketchup")).map((one) => [one.food.id === dish.id, one.food.name])).toEqual([[false, "Tomato Ketchup"]]);
  // Not even when the product has no other package.
  const mustard = serverIn({ products: [made(first, "Yellow Mustard", "Heinz", 5, { k: 5, p: 0, f: 0, c: 0 })] });
  await mustard.call("POST", "/foods", { kind: "dish", name: "Pretzel with mustard", version: { per: { quantity: 1, unit: "serving" }, nutrients: { k: 400 }, source: "label" }, package: { barcode: first } });
  const [found] = await mustard.search("heinz");
  expect([found!.food.name, found!.product, (await mustard.look(first)).body.food.name]).toEqual(["Yellow Mustard", undefined, "Pretzel with mustard"]);
  const [ordinary, light] = [await save(second, "Ketchup", 20), await save(third, "Reduced Sugar Ketchup", 5)];
  expect((await server.search("heinz ketchup")).map((one) => one.food.id)).toEqual([ordinary.id, light.id]);
});

test("a food that lacks a macro is no match by name for one that has it, and its own label's photo fills it in", async () => {
  const yogurt = (barcode: string, p: number) => made(barcode, "Greek Yogurt", "Maker", 170, { k: 120, p, f: 0, c: 29 - p });
  const [strained, plainer] = [yogurt("00011110000024", 20), yogurt("00011110000031", 6)];
  const server = serverIn({
    products: [strained, plainer],
    photo: { name: "Greek Yogurt", brand: "Maker", barcode: "011110000040", serving: { quantity: 1, unit: "serving", grams: 170 }, nutrients: { calories_kcal: 120, protein_g: 20, total_fat_g: 0, total_carbohydrate_g: 9 } },
  });
  const own = { kind: "product", name: "Greek Yogurt", brand: "Maker", version: { per: { quantity: 170, unit: "g" }, nutrients: { k: 120 }, source: "label" }, package: { barcode: "00011110000040" } };
  const { id } = (await server.call("POST", "/foods", own)).body.food;
  for (const one of [strained, plainer]) {
    const { food, version } = (await server.look(one.barcodes[0]!)).body;
    expect([food.id === id, version.contents.nutrients.p]).toEqual([false, one.nutrients!.p]);
  }
  expect((await server.read()).body).toMatchObject({ food: { id }, version: { saved: false, contents: { nutrients: { k: 120, p: 20 } } } });
});

test("a drink with nothing in it is found by its barcode and by its name", async () => {
  const water = made("00073360771422", "Lime Sparkling Water", "LaCroix", 100, { k: 0, p: 0, f: 0, c: 0 }, { per: { quantity: 100, unit: "mL" }, serving: { quantity: 355, unit: "mL" } });
  const server = serverIn({ products: [water] });
  expect((await server.look(water.barcodes[0]!)).body.version.contents.nutrients.k).toBe(0);
  expect((await server.search("lacroix lime")).map((one) => one.food.name)).toEqual(["Lime Sparkling Water"]);
});

test("a search lists the food asked for before what only holds it or starts like it, and then what is scanned most", async () => {
  const names = ["Eggplant Dip", "Sardines in Olive Oil", "Olive Oil", "Extra Virgin Olive Oil", "Bagel with Egg", "Brown Eggs"];
  const server = serverIn({ products: names.map((name, at) => made(`0007225210090${at}`, name, "Clif", 100 - at, BAR, { scans: 9 - at })) });
  const found = async (query: string) => (await server.search(query)).filter((one) => one.food.kind !== "dish").map((one) => one.food.name);
  expect(await found("olive oil")).toEqual(["Olive Oil", "Extra Virgin Olive Oil", "Sardines in Olive Oil"]);
  expect(await found("egg")).toEqual(["Brown Eggs", "Bagel with Egg", "Eggplant Dip"]);
  const tuna = made("00072252100900", "Chunk Light Tuna", "Chicken of the Sea", 85, BAR, { scans: 9 });
  const chicken = serverIn({ products: [tuna, made("00072252100917", "Chicken Breast", "Tyson", 85, BAR)] });
  expect((await chicken.search("chicken")).filter((one) => one.food.kind !== "dish").map((one) => one.food.name)).toEqual(["Chicken Breast", "Chunk Light Tuna"]);
  const seasoning = made("00072252100924", "Clásico Seasoning", "Tajín", 85, BAR, { scans: 9 });
  const tajin = serverIn({ products: [seasoning, made("00072252100931", "Tajin Peanuts", "Snak Club", 85, BAR)] });
  expect((await tajin.search("tajin")).map((one) => one.food.name)).toEqual(["Clásico Seasoning", "Tajin Peanuts"]);
});

test("a product search puts the product ahead of a menu item containing it, unless the chain is named", async () => {
  const server = serverIn({ products: [made("00072252100900", "Peanut Butter", "Maker", 68, BAR)] });
  expect((await server.search("peanut butter"))[0].food.kind).toBe("product");
  expect((await server.search("starbucks peanut butter"))[0].food.kind).toBe("dish");
  expect((await server.search("starbucks peanut butter"))[0].matchedBrand).toBe(true);
});

test("a chain's item is saved with what it can be ordered with once an agent names it, and says it no longer once logged", async () => {
  const server = serverIn({});
  const [deluxe] = await server.search("chickfila spicy deluxe");
  expect(deluxe.food).toMatchObject({ name: "Spicy Deluxe Sandwich", brand: "Chick-fil-A" });
  const id = (code: string) => deluxe.version.contents.components.find((one: { id: string }) => one.id === `${code}-cheese`).id;
  const log = async (...changes: { id: string; part: number }[]) => {
    const { status, body } = await server.call("POST", "/food-entries", {
      day: "2026-12-26", minute: 800, items: [{ foodId: deluxe.food.id, amount: { quantity: 1, unit: "sandwich" }, changes }],
    });
    expect(status).toBeLessThan(300);
    return [body.entries[0].amounts.k, body.entries[0].amounts.p].map(Math.round);
  };
  // As printed with Pepper Jack, with none, and with American.
  expect(await log()).toEqual([540, 34]);
  expect(await log({ id: id("pepper-jack"), part: 0 })).toEqual([460, 28]);
  expect(await log({ id: id("pepper-jack"), part: 0 }, { id: id("american"), part: 1 })).toEqual([510, 31]);
  expect((await server.search("spicy deluxe")).map((one) => one.food.id)).not.toContain(deluxe.food.id);
  // The owner's own foods don't answer to the chain's other names.
  expect((await server.search("cfa spicy deluxe"))[0]).toMatchObject({ known: true, food: { id: deluxe.food.id, saved: true } });
});

test("menu items that were merged are one result, and leave room for the next", async () => {
  const server = serverIn({});
  // Its cherry and root beer have the same numbers.
  const id = (all: any[], name: string) => all.find((one) => one.food.name === name).food.id;
  const all = await server.search("chick fil a frosted");
  const [cherry, beer] = [id(all, "Frosted Coca-Cola Cherry"), id(all, "Frosted Barq’s Root Beer")];
  for (const foodId of [cherry, beer]) await server.call("POST", "/food-entries", { day: "2026-12-26", minute: 800, items: [{ foodId, amount: { quantity: 1, unit: "serving" } }] });
  expect((await server.call("POST", `/foods/${beer}/merge`, { from: [cherry] })).status).toBe(200);
  const ids = (await server.search("cfa frosted")).map((one) => one.food.id);
  expect(ids).toHaveLength(all.length);
  expect(new Set(ids).size).toBe(ids.length);
});

test("what a logged item could have had is no food of the owner's until it is logged, and is still found", async () => {
  const server = serverIn({});
  const first = async (query: string) => (await server.search(query))[0].food;
  const log = async (foodId: string) => server.call("POST", "/food-entries", { day: "2026-12-26", minute: 800, items: [{ foodId, amount: { quantity: 1, unit: "salad" } }] });
  const chain = async () => (await server.call("GET", "/places?q=chick")).body.items[0];
  const menu = async () => (await server.call("GET", `/places/${(await chain()).id}`)).body.items.map((one: { name: string }) => one.name).toSorted();
  const salad = await first("chick fil a cobb salad");
  const dressing = await first("chick fil a creamy salsa dressing");
  // The chain is a place before anyone has been there, and logging what it sells is a visit.
  expect(await chain()).toMatchObject({ name: "Chick-fil-A", visitCount: 0 });
  await log(salad.id);
  await server.call("PATCH", `/foods/${salad.id}`, { version: { nutrients: { k: 720 } }, apply: "fix" });
  const everything = (await server.call("GET", `/food-database/places/${salad.placeId}`)).body.items;
  expect(everything.find((one: { food: { id: string } }) => one.food.id === salad.id).version).toMatchObject({ saved: true, contents: { nutrients: { k: 720 } } });
  expect(await chain()).toMatchObject({ id: salad.placeId, visitCount: 1 });
  expect(await menu()).toEqual([salad.name]);
  expect((await first("chick fil a creamy salsa dressing")).id).toBe(dressing.id);
  await server.call("POST", "/food-entries", { day: "2026-12-26", minute: 800, items: [{ foodId: dressing.id, amount: { quantity: 1, unit: "packet" } }] });
  expect(await menu()).toEqual([salad.name, dressing.name].toSorted());
});

test("a phone that saves a chain it doesn't have yet adds what was typed there to what the owner wrote before", async () => {
  const server = serverIn({});
  const { id } = (await server.call("GET", "/places?q=chick")).body.items[0];
  await server.call("PATCH", `/places/${id}`, { notes: "Ask for no pickles" });
  const at = "2026-12-01T10:00:00.000Z";
  const save = (seq: number, values: object) => server.phoneWrites([{
    seq, table: "places", id, op: "put",
    values: { name: "Chick-fil-A", kind: "fast_food", icon: null, image: null, maps_url: null, url: "https://www.chick-fil-a.com", notes: "", archived: 0, created_at: at, updated_at: at, ...values },
  }]);
  // What a search answers is what the phone saves with the first item it logs, however old by then.
  const { place } = (await server.search("chick fil a cobb salad"))[0];
  expect(place).toMatchObject({ id, saved: true, notes: "" });
  await save(1, { notes: place.notes });
  expect(await server.phone("places")).toMatchObject([{ id, notes: "Ask for no pickles", icon: null }]);
  await save(2, { icon: "🐄" });
  expect(await server.phone("places")).toMatchObject([{ id, notes: "Ask for no pickles", icon: "🐄" }]);
});

test("a package that is on a grocer's menu is that item, scanned or searched, and only once", async () => {
  // The food database has it as a product of the brand, in two packages.
  const bowl = made("00041220719501", "Chicken Fettuccine Alfredo Bowl", "Meal Simple", 340, { k: 700 }, { scans: 9 });
  bowl.barcodes.push("00072252100306");
  bowl.packages = { "00072252100306": { grams: 170 } };
  const server = serverIn({ products: [bowl] });
  const hits = (await server.search("chicken fettuccine alfredo bowl")).filter(({ food }) => food.name.toLowerCase() === "chicken fettuccine alfredo bowl");
  expect(hits).toMatchObject([{ food: { kind: "dish", brand: "H-E-B" }, place: { name: "H-E-B Prepared Meals" } }]);
  const { id } = hits[0]!.food;
  expect((await server.search("meal simple chicken fettuccine alfredo")).map(({ food }) => food.id)).toEqual([id]);
  for (const barcode of ["00041220719501", "00072252100306"]) {
    const scanned = (await server.call("GET", `/food-database/barcode/${barcode}`)).body;
    expect(scanned).toMatchObject({ food: { id }, version: { source: "open_food_facts" }, product: { id: barcode, foodId: id } });
  }
  await server.call("POST", "/foods", { package: { barcode: "00041220719501" } });
  expect((await server.call("GET", "/food-packages/00041220719501")).body.package).toMatchObject({ foodId: id });
  // Saved, the size that was asked for is still the one that is found.
  await server.call("POST", "/foods", { package: { barcode: "00072252100306" } });
  expect((await server.search("meal simple chicken fettuccine alfredo 170g"))[0]).toMatchObject({ food: { id }, product: { id: "00072252100306", grams: 170 } });
});

test("a dish made by hand with a menu item's name doesn't hide the item once the chain is named", async () => {
  const server = serverIn({});
  const placeId = (await server.call("GET", "/places?q=chick")).body.items[0].id;
  const made = { kind: "dish", name: "Spicy Deluxe Sandwich", placeId, version: { per: { quantity: 1, unit: "serving" }, nutrients: { k: 550 }, source: "estimate" } };
  expect((await server.call("POST", "/foods", made)).status).toBeLessThan(300);
  expect((await server.search("chick fil a spicy deluxe"))[0]).toMatchObject({ food: { name: "Spicy Deluxe Sandwich", saved: false } });
});

test("a chain's item comes first by its own name, before a shorter one with other words", async () => {
  const first = async (query: string) => (await serverIn({}).search(query))[0].food.name;
  for (const name of ["Chick-fil-A Nuggets", "Chick-fil-A Sauce", "Chick-fil-A Chicken Sandwich", "Grilled Nuggets"]) expect(await first(name)).toBe(name);
  for (const name of ["Honey", "Coke Float", "Regular Spicy Cool Wrap Packaged Meal"]) expect(await first(`chick-fil-a ${name}`)).toBe(name);
  expect(await first("chick-fil-a bacon biscuit")).toBe("Bacon Biscuit");
  expect(await first("cfa 8 oz polynesian sauce")).toBe("Polynesian Sauce, 8 oz Bottle");
  expect(await first("cfa 8oz polynesian sauce")).toBe("Polynesian Sauce, 8 oz Bottle");
  // What goes on something else is not what these ask for.
  for (const query of ["Chick-fil-A", "Chick-fil-A grilled", "Chick-fil-A spicy"]) expect(await first(query)).not.toMatch(/Filet$/);
});

test("an item sold by several counts is one food, found by any of them, and a small and a large are two", async () => {
  const server = serverIn({});
  const all = async (query: string, word: string) => (await server.search(query)).filter((one) => one.food.name.includes(word)).map((one) => one.food);
  const [nuggets, ...more] = await all("chick-fil-a grilled nuggets 12 ct", "Grilled Nuggets");
  expect(more).toEqual([]);
  const log = { day: "2026-12-26", minute: 800, items: [{ foodId: nuggets.id, amount: { quantity: 12, unit: "nugget" } }] };
  expect(Math.round((await server.call("POST", "/food-entries", log)).body.entries[0].amounts.k)).toBe(200);
  expect((await all("cfa grilled nuggets 8 ct", "Grilled Nuggets")).map(({ id }) => id)).toEqual([nuggets.id]);
  expect(await all("chick-fil-a fries", "Fries")).toHaveLength(3);
});

test("a bun or a slice of cheese of a chain is found only when the chain is named", async () => {
  const names = async (query: string) => (await serverIn({}).search(query)).map((one) => one.food.name);
  expect(await names("pepper jack cheese")).not.toContain("Pepper Jack Cheese");
  expect(await names("chick fil a pepper jack cheese")).toContain("Pepper Jack Cheese");
  // What only a sandwich's own numbers say of its cheese is no food to look for.
  expect((await names("chick fil a pepper jack")).filter((name) => name.includes("Pepper Jack"))).toEqual(["Pepper Jack Cheese"]);
  expect(await names("chick lettuce")).not.toContain("Lettuce");
});

test("an exact product stays reachable even after ten popular matches, with popularity breaking ties", async () => {
  const all = Array.from({ length: 12 }, (_, at) => made(`000722521000${10 + at}`, `Bar ${"abcdefghijkl"[at]}`, "Clif", 68, BAR));
  const found = async (scanned: number) => {
    const products = all.map((one, at) => (at < scanned ? one : { ...one, scans: undefined }));
    return (await serverIn({ products }).search("clif bar")).map((one) => one.food.name);
  };
  expect(await found(3)).toEqual(all.map(({ name }) => name));
  expect(await found(10)).toEqual(all.map(({ name }) => name));
  const exact = made("00072252100044", "Bar", "Clif", 68, BAR, { scans: undefined });
  expect((await serverIn({ products: [...all, exact] }).search("clif bar"))[0].food.name).toBe("Bar");
});

test("the requested formula beats its more popular flavor, including a repeated brand or a spaced brand name", async () => {
  const server = serverIn({ products: [
    made("00072252100018", "Lavash Bread", "Joseph's", 32, { k: 60 }, { scans: 90 }),
    made("00072252100010", "Coca-Cola Cherry Zero Sugar", "Coca-Cola", 355, { k: 0 }, { scans: 50 }),
    made("00072252100011", "Coca-Cola Zero Sugar", "Coca-Cola", 355, { k: 0 }),
    made("00072252100012", "Cookies & Cream Protein Bar", "Barebells", 55, { k: 200 }),
    made("00072252100013", "Lime Sparkling Water", "LaCroix", 355, { k: 0 }),
    made("00072252100014", "Milk Chocolate Candies", "M&M's", 30, { k: 140 }),
    made("00072252100015", "Hummus", "Trader Joe's", 30, { k: 70 }),
    made("00072252100016", "Cheddar Shells", "Annie's", 60, { k: 220 }),
    made("00072252100017", "Popcorn", "Joe & Seph's", 30, { k: 140 }),
  ] });
  for (const q of ["coca-cola zero sugar", "cocacola zero", "coke zero"]) expect((await server.search(q))[0].food.name).toBe("Coca-Cola Zero Sugar");
  expect((await server.search("barebells cookies and cream"))[0].food.brand).toBe("Barebells");
  expect((await server.search("la croix lime"))[0].food.brand).toBe("LaCroix");
  for (const q of ["trader joe hummus", "traderjoe hummus", "trader joes hummus"]) {
    expect((await server.search(q))[0]).toMatchObject({ food: { brand: "Trader Joe's" }, matchedBrand: true });
  }
  expect((await server.search("annie shells"))[0]).toMatchObject({ food: { brand: "Annie's" }, matchedBrand: true });
  expect((await server.search("joe seph")).map((hit) => hit.food.brand)).toEqual(["Joe & Seph's"]);
  for (const q of ["m&m", "M & M's", "m and m", "mandms"]) {
    expect((await server.search(q)).map((one) => one.food.brand)).toEqual(["M&M's"]);
  }
});

test("a single typo can recover a brand without changing a number or a valid flavor", async () => {
  const server = serverIn({ products: [
    made("00072252100030", "Zero Sugar Strawberry Greek Yogurt", "Chobani", 150, { k: 60 }, { scans: 90 }),
    made("00072252100031", "Total 2% Yogurt", "Fage", 170, { k: 120 }),
  ] });
  for (const q of ["chobnai", "chobanni", "chbani", "chobani strawberri", "chobeni"]) expect((await server.search(q))[0].food.brand).toBe("Chobani");
  expect(await server.search("fage 3%")).toEqual([]);
  expect(await server.search("chobani peach")).toEqual([]);
});

test("a store's own brand can satisfy the literal query, and an unavailable combination keeps its food words", async () => {
  const server = serverIn({ products: [
    made("00072252100032", "Roast Beef", "Costco", 100, { k: 190 }, { scans: 100 }),
    made("00072252100033", "Butter Pound Cake", "Walmart", 50, { k: 200 }, { scans: 90 }),
    made("00072252100034", "Penne Pasta", "Barilla", 56, { k: 200 }, { scans: 80 }),
    made("00072252100035", "French Toast Bagel", "Kirkland Signature", 98, { k: 250 }),
    made("00072252100036", "Birthday Cake Batter Bites", "Great Value", 42, { k: 170 }),
    made("00072252100037", "Tomato Paste", "Hunt's", 33, { k: 30 }),
  ] });
  const names = async (q: string) => (await server.search(q)).map((hit) => hit.food.name);
  expect(await names("costco toast")).toEqual(["French Toast Bagel"]);
  expect(await names("walmart cake batter")).toEqual(["Birthday Cake Batter Bites"]);
  expect(await names("barilla paste")).toEqual([]);
  expect(await names("barilla psata")).toEqual(["Penne Pasta"]);
});

test("a spelling printed on one package can still be a typo for another brand or a store's own label", async () => {
  const server = serverIn({ products: [
    made("00072252100302", "Breakfast Sausage", "Gardein", 50, { k: 95 }, { scans: 90 }),
    made("00072252100301", "Plant-Based Saus'ge", "Gardein", 50, { k: 90 }),
    made("00072252100303", "Pork Sausage", "Jimmy Dean", 50, { k: 160 }),
    made("00072252100304", "Sausage Patties", "Kirkland Signature", 50, { k: 140 }),
  ] });
  const names = async (q: string) => (await server.search(q)).map((hit) => hit.food.name);
  expect(await names("gardein sausge")).toEqual(["Plant-Based Saus'ge"]);
  expect(await names("jimmy dean sausge")).toEqual(["Pork Sausage"]);
  expect(await names("costco sausge")).toEqual(["Sausage Patties"]);
});

test("one unscanned listing keeps its literal matches without blocking a much stronger spelling after a miss", async () => {
  const server = serverIn({ products: [
    made("00072252100306", "Chicken Nuggets", "Maker", 90, { k: 200 }, { scans: 500 }),
    made("00072252100307", "Cream Cheese", "Philadelphia", 30, { k: 100 }, { scans: 300 }),
    made("00072252100308", "Salted Butter", "Dairy", 14, { k: 100 }, { scans: 300 }),
    made("00072252100309", "Bitter Chocolate", "Maker", 30, { k: 140 }),
    made("00072252100310", "Philidelphia Roll", "Market", 120, { k: 170 }, { scans: undefined }),
    made("00072252100311", "Candy", "Nuget", 25, { k: 110 }, { scans: undefined }),
  ] });
  expect((await server.search("philidelphia cream cheese"))[0]).toMatchObject({ matchedBrand: true, food: { brand: "Philadelphia" } });
  expect((await server.search("chicken nugets"))[0].food.name).toBe("Chicken Nuggets");
  expect((await server.search("philidelphia roll"))[0].food.name).toBe("Philidelphia Roll");
  expect((await server.search("nuget candy"))[0].food.brand).toBe("Nuget");
  expect(await server.search("dairy bitter")).toEqual([]);
});

test("a package amount finds the corresponding barcode and its own serving, even when a different package was saved", async () => {
  const bottle = "00011110000711", cans = "00011110000712", mini = "00011110000713";
  const ml = (quantity: number) => ({ quantity, unit: "mL" as const });
  const cola = made(bottle, "Original Taste", "Coca-Cola", 591, { k: 240, c: 65 }, {
    barcodes: [bottle, cans, mini], per: ml(591), serving: ml(591),
    packages: {
      [bottle]: { milliliters: 591 },
      [cans]: { milliliters: 2130, serving: ml(355) },
      [mini]: { milliliters: 1330, serving: ml(222), panel: { source: "label", nutrients: { k: 100, c: 26 }, sourceUrl: "https://example.org/mini" } },
    },
  });
  const server = serverIn({ products: [cola] });
  for (const partial of ["1", "12", "12 fl o"]) expect((await server.search("coke " + partial))[0].food.name).toBe(cola.name);
  for (const [query, code] of [["Coke 12 oz", cans], ["355ml Coke", cans], ["Coca-Cola 20 fl. oz.", bottle],
    ["Coke 12 fl oz (355 m", cans], ["Coke 12 fl oz (355 mL)", cans], ["coke 222ml / 7.5 oz", mini],
    ["coke 7.5oz", mini], ["coke 1.33 L", mini], ["coke 222 mL", mini]] as const) {
    const [hit] = await server.search(query);
    expect(hit, query).toMatchObject({ product: { id: code }, version: { contents: (await server.look(code)).body.version.contents } });
  }
  expect(await server.search("coke 223ml")).toEqual([]);
  expect(await server.search("coke 355g")).toEqual([]);
  expect(await server.search("coke 12 fl oz (222 mL)")).toEqual([]);
  expect(await server.search("coke 12 fl oz (356 mL)")).toEqual([]);
  await server.add(bottle);
  expect((await server.search("coke 12oz"))[0].product.id).toBe(cans);
});

test("a soup can is searchable by net weight without using its grams as mL of soup", async () => {
  const code = "00051000282996", per = { quantity: 120, unit: "mL" as const };
  const soup = made(code, "Condensed Chicken Noodle Soup", "Campbell's", 120, { k: 60 }, {
    per, serving: per, packages: { [code]: { grams: 305 } },
  });
  const server = serverIn({ products: [soup] });
  const [hit] = await server.search("Campbells 10.75 oz");
  expect(hit).toMatchObject({ product: { id: code, grams: 305, milliliters: null }, version: { contents: { per } } });
  expect(hit.food.sizes).toMatchObject([{ id: "serving", milliliters: 120 }]);
  expect(await server.search("Campbells 305 mL")).toEqual([]);
});

test("sizes compare rounded US weights and explicit protein amounts, without matching just a prefix of a number", async () => {
  const yogurt = made("00011110000721", "Strawberry Greek Yogurt", "Oikos", 150, { k: 110, p: 15 });
  const bar = made("00011110000722", "Cookies & Cream Protein Bar", "Quest", 60, { k: 190, p: 21 });
  const server = serverIn({ products: [yogurt, bar] });
  for (const query of ["oikos 5.3 oz", "oikos 5.3 oz (150 g)", "oikos 150g", "oikos 15 g", "oikos 15g 150g"]) {
    expect((await server.search(query))[0]?.product.id, query).toBe(yogurt.barcodes[0]);
  }
  for (const query of ["quest cookies and cream 60g", "quest 21g protein"]) expect((await server.search(query))[0]?.product.id, query).toBe(bar.barcodes[0]);
  for (const query of ["quest 6g", "oikos 1g", "oikos 5.3 fl oz", "quest 22g"]) expect(await server.search(query), query).toEqual([]);
});

test("a printed panel wins over a scaled serving for the requested size only", async () => {
  const [small, regular, first, printed] = ["00011110000740", "00011110000741", "00011110000742", "00011110000743"] as const;
  const size = (quantity: number) => ({ quantity, unit: "mL" as const });
  const panel = (k: number) => ({ source: "label" as const, nutrients: { k }, sourceUrl: "https://example.org/panel" });
  const server = serverIn({ products: [made(small, "Cola", "Maker", 355, { k: 149 }, {
    barcodes: [small, regular, first, printed], per: size(355), serving: size(355),
    packages: { [small]: { serving: size(222) }, [first]: { serving: size(222), panel: panel(100) },
      [printed]: { serving: size(355), panel: panel(150) } },
  })] });
  for (const [q, id, k] of [["Maker Cola", printed, 150], ["Maker Cola 12 oz", printed, 150], ["Maker Cola 222ml", first, 100]] as const) {
    expect((await server.search(q))[0]).toMatchObject({ product: { id }, version: { source: "label", contents: { nutrients: { k } } } });
  }
});

test("a named yogurt flavor comes ahead of a more popular dessert flavor containing it", async () => {
  const yogurt = made("00011110000731", "Zero Sugar Strawberry Greek Yogurt", "Chobani", 150, { k: 60 });
  const cheesecake = { ...yogurt, barcodes: ["00011110000732"], name: "Zero Sugar Strawberry Cheesecake", scans: 40 };
  const server = serverIn({ products: [cheesecake, yogurt] });
  for (const query of ["chobani zero sugar strawberry", "chobani strawberry zero"]) expect((await server.search(query))[0].food.name).toBe(yogurt.name);
  expect((await server.search("chobani strawberry cheesecake"))[0].food.name).toBe(cheesecake.name);
});

test("a brand alone prefers the regular drink and an explicit amount in the name survives a missing serving", async () => {
  const server = serverIn({ products: [
    made("00011110000751", "Sugarfree Energy Drink", "Red Bull", 250, { k: 10 }, { scans: 20 }),
    made("00011110000752", "Energy Drink", "Red Bull", 250, { k: 110 }),
    made("00011110000753", "Vanilla 26g", "Maker", 100, { k: 41 }, { serving: undefined }),
  ] });
  expect((await server.search("red bull"))[0].food.name).toBe("Energy Drink");
  expect((await server.search("red bull sugarfree"))[0].food.name).toBe("Sugarfree Energy Drink");
  expect((await server.search("maker 26 g"))[0].food.name).toBe("Vanilla 26g");
  expect(await server.search("maker 100g")).toEqual([]);
});

test("word order distinguishes chocolate milk from milk chocolate, and a common transposition can exist on a label too", async () => {
  const server = serverIn({ products: [
    made("00072252100061", "Milk Chocolate", "Whitman", 40, { k: 190 }, { scans: 120 }),
    made("00072252100062", "Protein Bar", "Quest", 55, { k: 210 }, { scans: 110 }),
    made("00072252100063", "Chocolate Milk", "Dairy", 250, { k: 160 }),
    made("00072252100064", "Protien Bar", "Typo", 55, { k: 230 }),
  ] });
  expect((await server.search("chocolate milk"))[0].food.name).toBe("Chocolate Milk");
  expect((await server.search("milk chocolate"))[0].food.name).toBe("Milk Chocolate");
  expect((await server.search("protien bar"))[0].food.brand).toBe("Quest");
  expect((await server.search("quest protien bar"))[0].food.brand).toBe("Quest");
  expect((await server.search("typo protien bar"))[0].food.brand).toBe("Typo");
});

test("a US package wins an equal match and searching by market still finds a distinct Canadian recipe", async () => {
  const server = serverIn({ products: [
    made("00072252100020", "Cocoa Flakes", "Maker", 40, { k: 190 }, { scans: 40, market: "CA" }),
    made("00072252100021", "Cocoa Flakes", "Maker", 40, { k: 130 }),
  ] });
  const first = (await server.search("maker cocoa flakes"))[0];
  expect(first.product.id).toBe("00072252100021");
  const canada = (await server.search("maker cocoa canada"))[0];
  expect(canada.product.id).toBe("00072252100020");
  expect(canada.food.name).toContain("Canada");
});

test("a half-typed plural finds what the whole word does", async () => {
  const server = serverIn({ products: ["Blueberries", "French Fries", "Fried Rice", "Peach"].map((name, at) => made(`0007225210090${at}`, name, "Clif", 100, BAR, { scans: 9 - at })) });
  const found = async (query: string) => (await server.search(query)).map((one) => one.food.name);
  for (const typed of ["blueberr", "blueberri", "blueberrie", "blueberries"]) expect(await found(typed)).toContain("Blueberries");
  expect(await found("peache")).toContain("Peach");
  expect(await found("frie")).toEqual(expect.arrayContaining(["French Fries", "Fried Rice"]));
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
  const kit = made("00030223047803", "Caesar Salad Kit", "Taylor", 100, { k: 150, f: 12, c: 9, p: 4 });
  const photo = {
    name: "Caesar Salad Kit", brand: "Taylor", barcode: "030223047803", package: { grams: 340 },
    serving: { quantity: 1, unit: "bowl", grams: 110 }, nutrients: { calories_kcal: 200, protein_g: 4, total_fat_g: 17, total_carbohydrate_g: 9 },
    parts: [{ name: "Dressing", grams: 20, own: { calories_kcal: 90, protein_g: 0, total_fat_g: 9, total_carbohydrate_g: 1 }, counted: true }],
  };
  const server = serverIn({ products: [kit], photo, is: { Salad: { serving: { quantity: 1, unit: "bowl" } } } });
  const before = (await server.add(kit.barcodes[0]!)).body.food;
  const { food, version, product, parts } = (await server.read()).body;
  expect(food.id).toBe(before.id);
  expect(version.contents.components).toMatchObject([{ id: "dressing", version: parts[0].version.id, amount: { quantity: 20, unit: "g" } }]);
  expect(food.sizes).toMatchObject([{ id: "bowl", grams: 110 }, { id: "container", grams: 340 }, ...before.sizes]);
  expect(product.grams).toBe(340);
});

test("a label that agrees with a known package adds what is missing, and changes nothing that is there", async () => {
  const kit = made("00030223047803", "Caesar Salad Kit", "Taylor", 100, { k: 180, f: 15.5, c: 8, p: 3.6 });
  const panel = { calories_kcal: 200, protein_g: 4, total_fat_g: 17, total_carbohydrate_g: 9 };
  const photo = {
    name: "Caesar Salad Kit", brand: "Taylor", barcode: "030223047803",
    serving: { quantity: 1, unit: "bowl", grams: 110 }, nutrients: panel,
    parts: [{ name: "Dressing", grams: 22, own: { calories_kcal: 90, protein_g: 0, total_fat_g: 9, total_carbohydrate_g: 1 }, counted: true }],
  };
  const server = serverIn({ products: [kit], photo, statement: ["romaine", "oil"], is: { Salad: { serving: { quantity: 1, unit: "bowl" } } } });
  await server.add(kit.barcodes[0]!);
  const before = (await server.look(kit.barcodes[0]!)).body;
  const { known, food, version, product, parts } = (await server.read()).body;
  expect(known).toBe(true);
  expect(version).toMatchObject({ id: before.version.id, ingredients: "romaine, oil", saved: false });
  // Its numbers are still for 100 g, and so is the 22 g of dressing in 110 g.
  expect(version.contents).toEqual({ ...before.version.contents, components: [{ id: "dressing", version: parts[0].version.id, amount: { quantity: 20, unit: "g" }, optional: "included" }] });
  expect(food.sizes).toEqual([...before.food.sizes, { id: "bowl", name: "bowl", grams: 110 }]);
  expect(product).toEqual(before.product);

  // Of a plain food only the package has a label, and what it says first stays.
  const bag = serverIn({ products: [QUAKER], is: oats, photo: OATS_PHOTO, statement: ["whole grain oats"] });
  await bag.add(QUAKER.barcodes[0]!);
  const plain = (await bag.look(QUAKER.barcodes[0]!)).body;
  const kept = (await bag.read()).body;
  expect([kept.food, kept.version]).toEqual([plain.food, plain.version]);
  expect(kept.product).toMatchObject({ label: { ingredients: "whole grain oats" }, saved: false });

  // And one with nothing new is today's answer.
  const same = serverIn({ products: [QUAKER], is: oats, photo: OATS_PHOTO });
  await same.add(QUAKER.barcodes[0]!);
  expect((await same.read()).body).toEqual((await same.look(QUAKER.barcodes[0]!)).body);
});

test("a photo of another package of a food, or of none it can tell, adds what the food lacks beside the parts it has", async () => {
  const kit = made("00030223047803", "Caesar Salad Kit", "Taylor", 100, { k: 180, f: 15.5, c: 8, p: 3.6 });
  const dressing = { number: 0, name: "dressing", plain: "Caesar dressing", grams: 15 };
  const photo = {
    name: "Caesar Salad Kit", brand: "Taylor", package: { grams: 680 }, serving: { quantity: 1, unit: "bowl", grams: 110 },
    nutrients: { calories_kcal: 200, protein_g: 4, total_fat_g: 17, total_carbohydrate_g: 9 },
  };
  for (const barcode of [undefined, "030223047810"]) {
    const world: World = { products: [{ ...kit, parts: [{ name: "dressing", closest: plain("Caesar dressing"), grams: 15, counted: true }] }], photo: { ...photo, barcode }, statement: ["romaine", "oil"] };
    const server = serverIn(world);
    await server.add(kit.barcodes[0]!);
    const before = (await server.look(kit.barcodes[0]!)).body;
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
  const kit = made("00030223047803", "Caesar Salad Kit", "Taylor", 150, { k: 270, f: 22, c: 12, p: 6 });
  const world: World = { products: [kit] };
  const server = serverIn(world);
  const { id } = (await server.add(kit.barcodes[0]!)).body.food;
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
  const kit = made("00030223047803", "Caesar Salad Kit", "Taylor", 100, { k: 180, f: 15.5, c: 8, p: 3.6 });
  const croutons = { name: "croutons", closest: plain("Croutons"), grams: 5, counted: true };
  const world: World = { products: [{ ...kit, parts: [croutons] }] };
  const server = serverIn(world);
  await server.add(kit.barcodes[0]!);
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

test("typing the first letters of a common brand ranks it above an obscure complete word", async () => {
  const server = serverIn({ products: [
    made("00072252100190", "Nonfat Greek Yogurt", "Chobani", 150, { k: 90 }, { scans: 85 }),
    made("00072252100191", "Chob Bar", "Bon Appesweet", 30, { k: 120 }),
    made("00072252100192", "Cho Gochujang", "Assi", 20, { k: 40 }),
  ] });
  for (const q of ["cho", "chob", "choba"]) expect((await server.search(q))[0].food.brand).toBe("Chobani");
  expect((await server.search("chob bar"))[0].food.brand).toBe("Bon Appesweet");
});

test("a common brand prefix finds recognizable products while a more specific query still finds the plain food", async () => {
  const yogurt = "usda-170894";
  const server = serverIn({ products: [
    made("00072252100193", "White Sugar", "C&H", 4, { k: 15 }, { scans: 220 }),
    made("00072252100194", "Plain Nonfat Greek Yogurt", "Chobani", 150, { k: 90 }, { scans: 147, plain: yogurt }),
    made("00072252100195", "Vanilla Greek Yogurt", "Chobani", 150, { k: 110 }, { scans: 77 }),
  ] });
  for (const q of ["ch", "cho", "chobani", "chobnai"]) expect((await server.search(q))[0].food.brand).toBe("Chobani");
  expect((await server.search("chobani plain"))[0].food.id).toBe(yogurt);
  expect((await server.search("chobnai"))[0].matchedBrand).toBe(true);
  expect((await server.search("c&h"))[0].food.brand).toBe("C&H");
});

test("a match in both the name and brand outranks a popular collaboration", async () => {
  const server = serverIn({ products: [
    made("00072252100196", "Coca-Cola Original Taste", "Coca-Cola", 355, { k: 140 }, { scans: 120 }),
    made("00072252100197", "Oreo Coca-Cola", "Oreo", 30, { k: 140 }, { scans: 95 }),
  ] });
  expect((await server.search("coca"))[0].food.brand).toBe("Coca-Cola");
});

test("the former name of Diet 7UP finds the renamed drink without treating Diet Coke as Coke Zero", async () => {
  const server = serverIn({ products: [
    made("00072252100204", "Zero Sugar", "Coca-Cola", 355, { k: 0 }, { scans: 90 }),
    made("00072252100201", "Zero Sugar Lemon Lime Soda", "7UP", 355, { k: 0 }, { scans: 6 }),
    made("00072252100202", "Diet Cherry Flavored Caffeine Free Soda", "7UP", 355, { k: 0 }),
    made("00072252100203", "Diet Coke", "Coca-Cola", 355, { k: 0 }),
  ] });
  for (const q of ["diet 7up", "7-Up Diet", "7 up sugar free"]) expect((await server.search(q))[0].food.name).toBe("Zero Sugar Lemon Lime Soda");
  expect((await server.search("diet cherry 7 up"))[0].food.name).toContain("Cherry");
  const cokes = (await server.search("diet coke")).map((hit) => hit.food.name);
  expect(cokes[0]).toBe("Diet Coke");
  expect(cokes).not.toContain("Zero Sugar");
});

test("store searches fill open places with the house brand while keeping literal matches first", async () => {
  const server = serverIn({ products: [
    made("00072252100205", "Pure Maple Syrup", "Kirkland Signature", 30, { k: 80 }, { scans: 70 }),
    made("00072252100206", "Maple Syrup", "Costco", 30, { k: 85 }),
    made("00072252100207", "Rolled Oats", "Member's Mark", 40, OATS, { plain: QUAKER.plain }),
    made("00072252100208", "Rolled Oats", "Good & Gather", 40, OATS),
    made("00072252100209", "Rolled Oats", "Great Value", 40, OATS),
    made("00072252100210", "Great Value Oat Bars", "Another Brand", 68, BAR),
    made("00072252100211", "Vanilla Protein Shake", "Equate", 330, { k: 160 }),
    made("00072252100212", "Vanilla Ice Cream", "Market Pantry", 85, { k: 120 }),
    made("00072252100213", "Pistachio Ice Cream", "Favorite Day", 85, { k: 170 }),
    made("00072252100214", "Organic Rolled Oats", "Simple Truth Organic", 40, OATS),
    made("00072252100305", "Mixed Berries", "Kirkland Signature", 100, { k: 45 }),
  ] });
  const brands = async (query: string) => (await server.search(query)).map((hit) => hit.product?.brand ?? hit.food.brand);
  expect(await brands("maple syrup costco")).toEqual(["Costco", "Kirkland Signature"]);
  expect(await brands("costco mixed berrie")).toEqual(["Kirkland Signature"]);
  expect(await brands("costco mixxed berrie")).toEqual(["Kirkland Signature"]);
  expect((await server.search("Sam's Club oats"))[0]).toMatchObject({ matchedBrand: true, product: { brand: "Member's Mark" } });
  expect(await brands("Costco Kirkland maple syrup")).toEqual(["Kirkland Signature"]);
  expect(await brands("Costco")).toEqual(["Costco"]);
  expect(await brands("Sam's Club oats")).toEqual(["Member's Mark"]);
  expect(await brands("club oats")).toEqual([]);
  expect(await brands("Target oats")).toEqual(["Good & Gather"]);
  expect(await brands("Walmart oat")).toEqual(["Great Value"]);
  expect(await brands("protein shake Walmart")).toEqual(["Equate"]);
  expect(await brands("Target ice cream")).toEqual(["Market Pantry", "Favorite Day"]);
  expect(await brands("Target favorite day ice cream")).toEqual(["Favorite Day"]);
  expect(await brands("Target Target")).toEqual([]);
  expect(await brands("Kroger oats")).toEqual(["Simple Truth Organic"]);
});

test("short names and sliced servings find the printed product without outranking a literal match", async () => {
  const server = serverIn({ products: [
    made("00072252100220", "Extra Virgin Olive Oil", "Olive Grove", 14, { k: 120 }, { shortName: "EVOO", scans: 50 }),
    made("00072252100221", "EVOO", "Mill", 14, { k: 120 }),
    made("00072252100222", "Smoked Turkey Breast", "Member's Mark", 56, { k: 60 }, { size: { unit: "slice", quantity: 2 } }),
    made("00072252100223", "Oven Roasted Turkey Breast", "Kirkland Signature", 56, { k: 60 }, { shortName: "Sliced Turkey Breast" }),
    made("00072252100224", "Turkey Pepperoni Pizza", "Kirkland Signature", 140, { k: 340 }, { size: { unit: "slice", quantity: 1 } }),
  ] });
  const names = async (query: string) => (await server.search(query)).map((hit) => hit.food.name);
  expect(await names("EVOO")).toEqual(["EVOO", "Extra Virgin Olive Oil"]);
  expect(await names("sliced turkey Costco")).toEqual(["Oven Roasted Turkey Breast"]);
  expect(await names("Sam's Club sliced turkey")).toEqual(["Smoked Turkey Breast"]);
});

test("Philly finds Philadelphia cream cheese and keeps Philly cheesesteak literal", async () => {
  const server = serverIn({ products: [
    made("00072252100226", "Philly Cheesesteak with Creamy Sauce", "Deli", 200, { k: 350 }, { scans: 200 }),
    made("00072252100225", "Original Cream Cheese", "Philadelphia", 28, { k: 100 }),
    made("00072252100227", "Cheesesteak", "Philadelphia", 180, { k: 300 }),
  ] });
  const names = async (query: string) => (await server.search(query)).filter(({ food }) => food.kind !== "dish").map((hit) => hit.food.name);
  for (const query of ["Philly cream cheese", "cream cheese philly", "philly cream chees"]) {
    expect((await names(query))[0]).toBe("Original Cream Cheese");
  }
  expect(await names("philly cheesesteak")).toEqual(["Philly Cheesesteak with Creamy Sauce"]);
});

test("a named cereal or beer beats a flavor unless the query specifies the variant", async () => {
  const server = serverIn({ products: [
    made("00072252100202", "Raisin Bran Cereal", "Kellogg's", 59, { k: 190 }, { scans: 60 }),
    made("00072252100201", "Raisin Bran with Cranberries", "Kellogg's", 55, { k: 180 }, { scans: 3 }),
    made("00072252100203", "Super Dry 0.0", "Asahi", 350, { k: 0 }, { scans: 3 }),
    made("00072252100204", "Super Dry Beer", "Asahi", 355, { k: 148 }, { scans: 1 }),
  ] });
  expect((await server.search("Kellogg's Raisin Bran"))[0].food.name).toBe("Raisin Bran Cereal");
  expect((await server.search("Kelloggs raisin bran cran"))[0].food.name).toContain("Cranberries");
  expect((await server.search("asahi super dry"))[0].food.name).toBe("Super Dry Beer");
  expect((await server.search("asahi super dry 0.0"))[0].food.name).toBe("Super Dry 0.0");
});

test("an earlier weak match for the same food does not move a tied result up", async () => {
  const rolled = plain("Rolled oats, dry");
  const popular = made("00072252100211", "Cereal with Oats", "Quaker", 40, OATS, { scans: 60, plain: rolled });
  const tied = [
    made("00072252100212", "Chocolate Oats", "Baker", 40, OATS, { scans: 52 }),
    made("00072252100213", "Rolled Oats", "Quaker", 40, OATS, { scans: 48, plain: rolled }),
  ];
  for (const products of [tied, [popular, ...tied]]) {
    const result = await serverIn({ products }).search("oats");
    expect(result[0].food.brand).toBe("Baker");
    expect(result[1].food.id).toBe(rolled);
  }
});

test("a saved weight cannot replace a new package's volume when no density is known", async () => {
  const weighed = "00041500805023", fluid = "00041500930992";
  const panel = { nutrients: { k: 15, c: 3, p: 0, f: 0, "307": 190 }, source: "label" as const, sourceUrl: "https://example.org/sauce" };
  const serving = { quantity: 15, unit: "mL" as const };
  const sauce = made(weighed, "Cayenne Sauce", "Maker", 15, { k: 15, c: 3, p: 0, f: 0, "307": 165 }, {
    barcodes: [weighed, fluid], packages: { [fluid]: { serving, panel } },
  });
  const server = serverIn({ products: [sauce] });
  expect(await server.search("Maker Cayenne Sauce")).toHaveLength(1);
  const saved = (await server.add(weighed)).body.food;
  const hit = (await server.look(fluid)).body;
  expect(hit.version.contents).toMatchObject({ per: serving, nutrients: panel.nutrients });
  expect((await server.add(fluid)).body.created).toBe(true);
  const log = await server.call("POST", "/food-entries", {
    day: "2026-12-26", minute: 720, items: [{ barcode: fluid, amount: serving }],
  });
  expect(log.status).toBe(200);
  const entry = (await server.call("GET", `/food-entries/${log.body.entries[0].id}`)).body;
  expect(entry.amounts).toMatchObject(panel.nutrients);
  expect((await server.look(weighed)).body).toMatchObject({ food: { id: saved.id }, version: { contents: { per: { unit: "g" } } } });
});

test("a verified can uses the calories printed for that can even when a bottle's serving is slightly larger", async () => {
  const bottle = "00011110000381", can = "00011110000382";
  const panel = { nutrients: { k: 150, c: 39, p: 0, f: 0, "307": 35 }, source: "label" as const, sourceUrl: "https://example.org/can" };
  const serving = { quantity: 355, unit: "mL" as const, text: "1 can" };
  const soda = made(bottle, "Lemon Lime Soda", "Soda", 360, { k: 150, c: 39, p: 0, f: 0 }, {
    per: { quantity: 360, unit: "mL" }, serving: { quantity: 360, unit: "mL" },
    barcodes: [bottle, can], ingredients: "Water, corn syrup", packages: { [can]: { serving, size: { quantity: 1, unit: "can" }, ingredients: "Water, cane sugar, lemon juice", panel } },
  });
  const server = serverIn({ products: [soda] });
  const hit = (await server.look(can)).body;
  expect(hit.version).toMatchObject({ contents: { per: { quantity: 355, unit: "mL" }, nutrients: panel.nutrients }, source: "label", sourceUrl: panel.sourceUrl });
  expect(hit.version.ingredients).toBe("Water, cane sugar, lemon juice");
  expect((await server.look(bottle)).body.version.ingredients).toBe(soda.ingredients);
  expect((await server.look(bottle)).body.version.contents.per.quantity).toBe(360);
  const saved = (await server.add(bottle)).body;
  expect((await server.look(can)).body.food).toMatchObject({ id: saved.food.id, saved: true, versionId: saved.food.versionId });
});

test("a name search prefers a retail code with a valid check digit without losing a short code on lookup", async () => {
  const short = "00000001017920", mistyped = "00811620022186", retail = "00811620022187";
  for (const codes of [[short, mistyped, retail], [mistyped, retail]]) {
    const oats = made(codes[0]!, "Oat Cereal", "Hearth", 40, OATS, { barcodes: codes });
    const server = serverIn({ products: [oats] });
    expect((await server.search("hearth"))[0]).toMatchObject({ product: { id: retail }, food: { id: `gtin-${codes[0]}` } });
    expect((await server.look(codes[0]!)).body.product.id).toBe(codes[0]);
  }
});

test("a scanned package keeps its own source, ingredients and macros instead of scaling a sibling's label", async () => {
  const first = "00011110000391", next = "00011110000392", unknown = "00011110000393";
  const nutrients = { k: 205, p: 6, f: 6, c: 31.5 };
  const food = made(first, "Granola", "Acme", 40, { k: 160, p: 4, f: 4.8, c: 25.6 }, {
    source: "usda", barcodes: [first, next, unknown], packages: {
      [first]: { ingredients: "Oats, honey" },
      [next]: { ingredients: "Oats, honey, peanuts", serving: { unit: "g", quantity: 50 }, panel: { nutrients, source: "open_food_facts" } },
    },
  });
  const server = serverIn({ products: [food] });
  expect((await server.look(first)).body.version.ingredients).toBe("Oats, honey");
  expect((await server.look(next)).body.version).toMatchObject({
    ingredients: "Oats, honey, peanuts", source: "open_food_facts", sourceUrl: "https://world.openfoodfacts.org/product/" + next,
    contents: { per: { quantity: 50, unit: "g" }, nutrients },
  });
  expect((await server.look(unknown)).body.version.ingredients).toBeNull();
});

test("asking for a brand's food favors that food over a flavor and keeps its most popular package", async () => {
  const salsa = plain("Salsa");
  const server = serverIn({ products: [
    made("00011110000461", "Salsa Verde Tortilla Chips", "Tostitos", 28, { k: 140 }, { scans: 55 }),
    made("00011110000462", "Chunky Salsa Medium", "Tostitos", 33, { k: 10 }, { plain: salsa, scans: 18 }),
    made("00011110000463", "Vanilla & Cinnamon Skyr", "Siggi's", 150, { k: 110 }, { scans: 12 }),
    made("00011110000464", "Vanilla Skyr Yogurt", "Siggi's", 150, { k: 120 }, { scans: 4 }),
    made("00011110000465", "Salsa", "Tostitos", 33, { k: 10 }, { plain: salsa, scans: 1 }),
  ] });
  const found = await server.search("tostitos salsa");
  expect(found[0]).toMatchObject({ food: { id: salsa }, product: { id: "00011110000462" } });
  expect(found.filter((it) => it.food.id === salsa)).toHaveLength(1);
  expect((await server.search("tostitos salsa verde"))[0].product.id).toBe("00011110000461");
  expect((await server.search("siggis vanilla"))[0].food.name).toBe("Vanilla Skyr Yogurt");
  expect((await server.search("siggis vanilla cinnamon"))[0].food.name).toBe("Vanilla & Cinnamon Skyr");
});

test("either name on a store brand keeps the package, with nonfat as a fallback for 0%", async () => {
  const yogurt = "usda-170894";
  const product = made("00099482476519", "Nonfat Greek Yogurt Plain", "365 by Whole Foods Market", 170, { k: 100 }, { plain: yogurt });
  const server = serverIn({ products: [
    product,
    made("00011110000472", "Zero Sugar Greek Yogurt", "Chobani", 150, { k: 60 }),
    made("00011110000473", "Plain Nonfat Greek Yogurt", "Chobani", 150, { k: 90 }),
    made("00011110000474", "Total 0% Greek Yogurt", "Fage", 150, { k: 90 }),
    made("00011110000475", "Nonfat Peach Yogurt", "Fage", 150, { k: 120 }),
    made("00011110000477", "Organic Sliced Shiitake Mushrooms", product.brand!, 85, { k: 30 }),
    made("00011110000478", "Organic Sliced Mushrooms with Sea Salt", product.brand!, 113, { k: 30 }),
    made("00011110000479", "Vanilla Nonfat Greek Yogurt", "H-E-B Organics", 150, { k: 125 }),
    made("00011110000480", "Plain Nonfat Greek Yogurt", "H-E-B", 150, { k: 90 }, { plain: yogurt }),
    made("00011110000481", "Plain Nonfat Greek Yogurt", "Great Value", 150, { k: 90 }, { plain: yogurt }),
    made("00011110000476", "Coca-Cola Original Taste", "Coca-Cola", 355, { k: 140 }, { per: { quantity: 355, unit: "mL" }, serving: { quantity: 355, unit: "mL" } }),
  ] });
  for (const query of ["whole foods greek yogurt", "greek yogurt 365", "whole foods greek yogurt 0%"]) {
    expect((await server.search(query))[0]).toMatchObject({ food: { id: yogurt }, product: { id: product.barcodes[0] } });
  }
  expect((await server.search("nonfat greek yogurt plain")).find((f) => f.food.id === yogurt)!.product).toBeUndefined();
  expect((await server.search("chobani 0%"))[0].food.name).toBe("Plain Nonfat Greek Yogurt");
  for (const query of ["walmart 0% greek yogurt", "great value 0 percent greek yogurt"]) {
    expect((await server.search(query))[0]).toMatchObject({ matchedBrand: true, food: { id: yogurt }, product: { brand: "Great Value" } });
  }
  expect((await server.search("chobani zero"))[0].food.name).toBe("Zero Sugar Greek Yogurt");
  expect((await server.search("fage 0%"))[0].food.name).toBe("Total 0% Greek Yogurt");
  expect((await server.search("organic sliced mushrooms 365"))[0].product.id).toBe("00011110000478");
  for (const query of ["heb", "H-E-B", "H.E.B."]) {
    expect((await server.search(query + " nonfat greek yogurt"))[0]).toMatchObject({ matchedBrand: true, product: { id: "00011110000480" } });
  }
  for (const query of ["coke", "Coca-Cola", "cocacola"]) {
    expect((await server.search(query + " classic 12 oz"))[0]).toMatchObject({ matchedBrand: true, food: { name: "Coca-Cola Original Taste" } });
  }
});
