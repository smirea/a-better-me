import { describe, expect, test } from "bun:test";
import { carriedId } from "../../../shared/food/carry";
import { testServer } from "../testing";

/**
 * The rules of `docs/decisions/food-data.md` the server keeps, driven the way they are met: a phone syncing rows and an
 * agent calling the API.
 */

const AT = "2026-12-20T12:00:00.000Z";
type Server = ReturnType<typeof testServer>;

let seq = 0;
const put = (table: string, id: string, values: Record<string, unknown>) => ({
  seq: (seq += 1),
  table,
  id,
  op: "put",
  values: Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value && typeof value === "object" ? JSON.stringify(value) : value])),
});
const patch = (table: string, id: string, values: Record<string, unknown>) => ({ ...put(table, id, values), op: "patch" });
const grams = (quantity: number) => ({ quantity, unit: "g" });
const food = (id: string, version: string, more: Record<string, unknown> = {}) =>
  put("foods", id, { kind: "plain", name: id, version_id: version, created_at: AT, updated_at: AT, ...more });
/** `k` kcal in 100 g, or 100 g made of the versions named. */
const version = (id: string, foodId: string, of: number | string[]) =>
  put("food_versions", id, {
    food_id: foodId,
    contents: {
      per: grams(100),
      ...(typeof of === "number" ? { nutrients: { k: of } } : { components: of.map((one) => ({ id: one.replace(/-v\d+$/, ""), version: one, amount: grams(100) })) }),
    },
    created_at: AT,
    updated_at: AT,
  });
const entry = (id: string, day: string, portion: unknown) => put("food_entries", id, { day, portion, created_at: AT, updated_at: AT });

/** Pushes rows as a phone does, none of which the server may refuse. */
async function push({ phoneWrites }: Server, ...writes: unknown[]) {
  expect((await phoneWrites(writes)).rejected).toEqual([]);
}
const rowOf = async ({ phone }: Server, table: string, id: string) => (await phone(table)).find((row) => row.id === id) as any;
const current = async (server: Server, id: string) => {
  const { version_id } = await rowOf(server, "foods", id);
  return { id: version_id, contents: JSON.parse((await rowOf(server, "food_versions", version_id)).contents) };
};
const kcal = async ({ ok }: Server, day: string) => (await ok("GET", `/food-log/${day}`)).totals.k;
const refused = async ({ call }: Server, method: string, path: string, body?: unknown) => {
  const response = await call(method, path, body);
  return { status: response.status, body: (await response.json()) as any };
};

describe("a phone's changes", () => {
  test("a new version reaches every food made with the old one, each once, however it is reached", async () => {
    const server = testServer();
    // Flour is in dough and in sauce, and pie has both.
    await push(
      server,
      food("flour", "flour-v1"), version("flour-v1", "flour", 100),
      food("dough", "dough-v1"), version("dough-v1", "dough", ["flour-v1"]),
      food("sauce", "sauce-v1"), version("sauce-v1", "sauce", ["flour-v1"]),
      food("pie", "pie-v1"), version("pie-v1", "pie", ["dough-v1", "sauce-v1"]),
      entry("old-pie", "2026-12-01", { version: "pie-v1", amount: grams(100) }),
    );
    await push(server, version("flour-v2", "flour", 200), patch("foods", "flour", { version_id: "flour-v2" }));

    const pie = await current(server, "pie");
    const dough = await current(server, "dough");
    expect(pie.id).not.toBe("pie-v1");
    expect(dough.contents.components[0].version).toBe("flour-v2");
    expect(pie.contents.components.map((line: any) => line.version)).toEqual([dough.id, (await current(server, "sauce")).id]);
    expect((await server.phone("food_versions")).length).toBe(8);
    expect(await kcal(server, "2026-12-01")).toBe(200);
    expect((await server.ok("GET", "/foods/pie")).nutrients.k).toBe(400);
  });

  test("two ingredients changed in one push give a recipe one new version with both", async () => {
    const server = testServer();
    await push(
      server,
      food("flour", "flour-v1"), version("flour-v1", "flour", 100),
      food("milk", "milk-v1"), version("milk-v1", "milk", 50),
      food("dough", "dough-v1"), version("dough-v1", "dough", ["flour-v1", "milk-v1"]),
    );
    await push(
      server,
      version("flour-v2", "flour", 200), patch("foods", "flour", { version_id: "flour-v2" }),
      version("milk-v2", "milk", 60), patch("foods", "milk", { version_id: "milk-v2" }),
    );
    const dough = await current(server, "dough");
    expect(dough.id).toBe(carriedId("dough-v1", ["flour-v2", "milk-v2"]));
    expect((await server.phone("food_versions")).filter((row) => row.food_id === "dough").length).toBe(2);
  });

  test("foods a phone made to contain each other stay as they are, are reported, and refuse no write", async () => {
    const server = testServer();
    await push(
      server,
      food("flour", "flour-v1"), version("flour-v1", "flour", 100),
      food("chicken", "chicken-v1", { name: "Chicken" }), version("chicken-v1", "chicken", ["egg-v1", "flour-v1"]),
      food("egg", "egg-v1", { name: "Egg" }), version("egg-v1", "egg", ["chicken-v1"]),
    );
    await push(server, version("flour-v2", "flour", 200), patch("foods", "flour", { version_id: "flour-v2" }));
    expect((await current(server, "chicken")).id).toBe("chicken-v1");
    const stuck = await server.ok("GET", "/food-health?kind=stale_components");
    expect(stuck.flatMap((issue: any) => issue.foods.map((one: any) => one.id)).toSorted()).toEqual(["chicken", "egg"]);
  });

  test("a version and a package that arrive for a merged food go to the food it became, and an old scoop keeps its weight", async () => {
    const server = testServer();
    await push(
      server,
      food("whey", "whey-v1", { sizes: [{ id: "scoop", name: "scoop", grams: 30 }] }), version("whey-v1", "whey", 400),
      food("protein", "protein-v1", { sizes: [{ id: "scoop", name: "scoop", grams: 25 }] }), version("protein-v1", "protein", 400),
    );
    await server.ok("POST", "/foods/whey/merge", { from: ["protein"] });
    // Offline since before the merge.
    await push(
      server,
      food("protein", "protein-v2", { sizes: [{ id: "scoop", name: "scoop", grams: 25 }] }),
      version("protein-v2", "protein", 360),
      put("food_products", "00000000000017", { food_id: "protein", name: "Tub", created_at: AT, updated_at: AT }),
      entry("late", "2026-12-02", { version: "protein-v2", product: "00000000000017", amount: { quantity: 1, unit: "scoop" } }),
    );
    expect((await rowOf(server, "food_versions", "protein-v2")).food_id).toBe("whey");
    expect((await rowOf(server, "food_products", "00000000000017")).food_id).toBe("whey");
    expect(await rowOf(server, "foods", "protein")).toMatchObject({ merged_into: "whey", archived: 1 });
    expect(await kcal(server, "2026-12-02")).toBeCloseTo(90, 9);
  });

  test("foods, versions, and packages are never deleted", async () => {
    const server = testServer();
    await push(server, food("flour", "flour-v1"), version("flour-v1", "flour", 100));
    const { rejected } = await server.phoneWrites([
      { seq: (seq += 1), table: "foods", id: "flour", op: "delete" },
      { seq: (seq += 1), table: "food_versions", id: "flour-v1", op: "delete" },
    ]);
    expect(rejected.map((one) => one.id)).toEqual(["flour", "flour-v1"]);
    expect(await rowOf(server, "foods", "flour")).toBeDefined();
  });

  test("an entry whose version is missing is left out of the totals and named, never a silent zero", async () => {
    const server = testServer();
    await push(
      server,
      food("flour", "flour-v1"), version("flour-v1", "flour", 100),
      entry("good", "2026-12-03", { version: "flour-v1", amount: grams(100) }),
      entry("lost", "2026-12-03", { version: "nowhere", amount: grams(100) }),
      entry("alone", "2026-12-04", { version: "nowhere", amount: grams(100) }),
    );
    const days = await server.ok("GET", "/food-log?from=2026-12-03");
    expect(days[0].totals).toEqual({ k: 100 });
    expect(days[0].unresolved).toEqual([{ entryId: "lost", day: "2026-12-03", error: expect.any(String) }]);
    // Nothing is known about that day, so the expenditure doesn't read a fast.
    expect(days[1].countedKcal).toBeNull();
    const [issue] = await server.ok("GET", "/food-health?kind=unresolved_portion");
    expect(issue.entryIds.toSorted()).toEqual(["alone", "lost"]);
  });
});

/** Oats eaten on two days, once inside a bowl. */
async function kitchen() {
  const server = testServer();
  await push(
    server,
    food("oats", "oats-v1", { name: "Oats", sizes: [{ id: "scoop", name: "scoop", grams: 40 }] }), version("oats-v1", "oats", 380),
    food("bowl", "bowl-v1", { name: "Bowl", kind: "recipe" }), version("bowl-v1", "bowl", ["oats-v1"]),
    entry("plain", "2026-12-01", { version: "oats-v1", amount: { quantity: 2, unit: "scoop" } }),
    entry("inside", "2026-12-02", { version: "bowl-v1", amount: grams(100) }),
  );
  return server;
}

describe("an agent's changes", () => {
  test("numbers that would move logged days are refused with exactly what would move until they are a fix or from now on", async () => {
    const server = await kitchen();
    const version = { nutrients: { k: 400 }, source: "label" };
    const { status, body } = await refused(server, "PATCH", "/foods/oats", { version });
    expect(status).toBe(409);
    expect(body.impact).toMatchObject({
      entryCount: 2,
      days: [
        { day: "2026-12-02", before: { k: 380 }, after: { k: 400 } },
        { day: "2026-12-01", before: { k: 304 }, after: { k: 320 } },
      ],
      largest: { day: "2026-12-02", nutrient: "k", before: 380, after: 400 },
    });
    expect(body.impact.foods.map((one: any) => one.id).toSorted()).toEqual(["bowl", "oats"]);
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(304, 9);

    const preview = await server.ok("PATCH", "/foods/oats", { version, apply: "fix", dryRun: true });
    expect(preview.impact).toEqual(body.impact);
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(304, 9);

    const changed = await server.ok("PATCH", "/foods/oats", { version, apply: "from_now_on" });
    expect(changed.impact.entryCount).toBe(0);
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(304, 9);
    expect((await server.ok("GET", "/foods/bowl")).nutrients.k).toBe(400);

    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { k: 390 }, source: "label" }, versionId: "oats-v1", apply: "fix" });
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(312, 9);
    expect(await kcal(server, "2026-12-02")).toBeCloseTo(390, 9);
  });

  test("a size that weighs something else from now on is a new one, and past amounts keep the old", async () => {
    const server = await kitchen();
    const sizes = [{ id: "scoop", name: "scoop", grams: 50 }];
    expect((await refused(server, "PATCH", "/foods/oats", { sizes })).status).toBe(409);
    const { food: oats } = await server.ok("PATCH", "/foods/oats", { sizes, apply: "from_now_on" });
    expect(oats.sizes.map((size: any) => [size.id, size.grams, size.hidden ?? false])).toEqual([
      ["scoop-2", 50, false],
      ["scoop", 40, true],
    ]);
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(304, 9);
  });

  test("a food can't be made to contain itself", async () => {
    const server = await kitchen();
    const version = { components: [{ foodId: "bowl", amount: grams(10) }] };
    expect((await refused(server, "PATCH", "/foods/oats", { version, apply: "from_now_on" })).status).toBe(422);
    expect((await current(server, "oats")).id).toBe("oats-v1");
  });

  test("an amount in a unit the food lacks is refused with the units it takes", async () => {
    const server = await kitchen();
    const { status, body } = await refused(server, "POST", "/food-entries", {
      day: "2026-12-05",
      items: [{ foodId: "oats", amount: { quantity: 1, unit: "slice" } }],
    });
    expect(status).toBe(422);
    expect(body.error).toContain("scoop (40 g), g, kg, oz, lb");
    expect(body.error).not.toContain("cup");
  });

  test("a merge keeps every total, even where the two foods' scoops weigh differently, and undoing it puts everything back", async () => {
    const server = await kitchen();
    await push(
      server,
      food("rolled", "rolled-v1", { name: "Rolled Oats", sizes: [{ id: "scoop", name: "scoop", grams: 30 }, { id: "bowl", name: "bowl", grams: 60 }] }),
      version("rolled-v1", "rolled", 370),
      food("mix", "mix-v1", { name: "Mix", kind: "recipe" }),
      put("food_versions", "mix-v1", {
        food_id: "mix",
        contents: { per: grams(30), components: [{ id: "rolled", version: "rolled-v1", amount: { quantity: 1, unit: "scoop" } }] },
        created_at: AT, updated_at: AT,
      }),
      entry("scoops", "2026-12-03", { version: "rolled-v1", amount: { quantity: 1, unit: "scoop" } }),
      entry("bowls", "2026-12-03", { version: "rolled-v1", amount: { quantity: 1, unit: "bowl" } }),
      entry("mixed", "2026-12-04", { version: "mix-v1", amount: grams(30) }),
      put("food_favorites", "favorite", { portion: { version: "rolled-v1", amount: { quantity: 1, unit: "scoop" } }, created_at: AT }),
    );
    const totals = async () => (await server.ok("GET", "/food-log")).map((day: any) => [day.day, Math.round(day.totals.k * 1e6) / 1e6, day.unresolved]);
    const entries = await server.phone("food_entries");
    const [days, foods] = [await totals(), await server.phone("foods")];

    await server.ok("POST", "/foods/oats/merge", { from: ["rolled"], reason: "one oat" });
    expect(await totals()).toEqual(days);
    expect(await server.phone("food_entries")).toEqual(entries);
    expect((await server.ok("GET", "/foods?q=rolled")).items.map((one: any) => one.id)).toEqual(["oats"]);
    // What is logged from now on is the same weight as before, of the food it became.
    expect((await server.ok("GET", "/food-favorites"))[0]).toMatchObject({ portion: { version: "oats-v1", amount: grams(30) } });
    expect((await current(server, "mix")).contents.components[0]).toMatchObject({ version: "oats-v1", amount: grams(30) });

    const [change] = await server.ok("GET", "/food-changes?foodId=rolled");
    expect(change).toMatchObject({ by: "owner", reason: "one oat" });
    await server.ok("POST", `/food-changes/${change.id}/undo`, {});
    const same = (rows: any[]) => rows.map((row) => ({ ...row, updated_at: null })).toSorted((a, b) => String(a.id).localeCompare(String(b.id)));
    expect(same(await server.phone("foods"))).toEqual(same(foods));
    expect(await totals()).toEqual(days);
  });

  test("a dish never merges with a plain food, nor a food with one made of it", async () => {
    const server = await kitchen();
    await push(server, food("porridge", "porridge-v1", { kind: "dish" }), version("porridge-v1", "porridge", 100));
    await push(server, food("granola", "granola-v1"), version("granola-v1", "granola", ["oats-v1"]));
    for (const other of ["porridge", "granola"]) expect((await refused(server, "POST", "/foods/oats/merge", { from: [other] })).status).toBe(422);
  });

  test("a split by package takes what was eaten from it along and keeps every total", async () => {
    const server = await kitchen();
    await push(
      server,
      put("food_products", "00000000000024", { food_id: "oats", name: "Bag", grams: 500, created_at: AT, updated_at: AT }),
      entry("bag", "2026-12-05", { version: "oats-v1", product: "00000000000024", amount: { quantity: 0.1, unit: "container" } }),
    );
    const { food: made, source } = await server.ok("POST", "/foods/oats/split", { name: "Steel-Cut Oats", packages: ["24".padStart(6, "0")] });
    expect(await kcal(server, "2026-12-05")).toBeCloseTo(190, 9);
    expect((await server.ok("GET", `/food-entries?foodId=${made.id}`)).items.map((one: any) => one.id)).toEqual(["bag"]);
    expect((await server.ok("GET", "/food-entries?foodId=oats")).items.map((one: any) => one.id)).toEqual(["plain"]);
    expect([made.packages.length, source.packages.length]).toEqual([1, 0]);
    // Its own food now: the other's numbers can change without it.
    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { k: 100 }, source: "label" }, apply: "fix" });
    expect(await kcal(server, "2026-12-05")).toBeCloseTo(190, 9);
  });

  test("undoing a change from now on points recipes back too, and a change that was changed again since is refused", async () => {
    const server = await kitchen();
    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { k: 400 }, source: "label" }, apply: "from_now_on" });
    const [change] = await server.ok("GET", "/food-changes?foodId=oats");
    await server.ok("PATCH", "/foods/oats", { name: "Oat Flakes" });
    // A name is another field, so it doesn't stand in the way.
    await server.ok("POST", `/food-changes/${change.id}/undo`, {});
    expect((await current(server, "oats")).id).toBe("oats-v1");
    expect((await current(server, "bowl")).id).toBe("bowl-v1");
    expect((await rowOf(server, "foods", "oats")).name).toBe("Oat Flakes");

    const again = await refused(server, "POST", `/food-changes/${change.id}/undo`, {});
    expect(again.status).toBe(409);
    expect(again.body.changedBy).toBeGreaterThan(change.id);
  });

  test("making a food twice makes it once, by its barcode at any length, its id, or its name", async () => {
    const server = testServer();
    const yogurt = {
      kind: "product",
      name: "Greek Yogurt",
      brand: "Fage",
      version: { per: grams(170), nutrients: { k: 90, p: 18, c: 5, f: 0 }, source: "label" },
      package: { barcode: "689544001737", grams: 170 },
    };
    const first = await server.ok("POST", "/foods", yogurt);
    expect(first).toMatchObject({ created: true, food: { id: "gtin-00689544001737", versionId: "gtin-00689544001737-v1" } });
    const again = await server.ok("POST", "/foods", { ...yogurt, name: "Total 0%", package: { barcode: "0689544001737" } });
    expect(again).toMatchObject({ created: false, foundBy: "barcode", differences: [], food: { id: first.food.id, name: "Greek Yogurt" } });

    // The big tub's label is rounded at another serving and still the same food. Another recipe isn't.
    const tub = { ...yogurt, name: "greek yogurts", version: { per: grams(227), nutrients: { k: 120, p: 23, c: 7, f: 0 }, source: "label" }, package: { barcode: "689544001744", grams: 907 } };
    expect(await server.ok("POST", "/foods", tub)).toMatchObject({ created: false, foundBy: "name", food: { packages: [{}, {}] } });
    const other = await refused(server, "POST", "/foods", { ...tub, version: { ...tub.version, nutrients: { k: 220, p: 20, c: 7, f: 11 } }, package: { barcode: "689544001751" } });
    expect(other.status).toBe(409);
    expect(other.body.differences.map((one: any) => one.nutrient)).toEqual(["k", "p", "f"]);
    expect((await server.phone("foods")).length).toBe(1);
  });

  test("a dish only finds a dish of its own place", async () => {
    const server = testServer();
    const [here, there] = [await server.ok("POST", "/places", { name: "Here" }), await server.ok("POST", "/places", { name: "There" })];
    const taco = { kind: "dish", name: "Taco", version: { per: { quantity: 1, unit: "serving" }, nutrients: { k: 200 }, source: "estimate" } };
    const first = await server.ok("POST", "/foods", { ...taco, placeId: here.id });
    expect((await server.ok("POST", "/foods", { ...taco, placeId: there.id })).created).toBe(true);
    expect((await server.ok("POST", "/foods", { ...taco, placeId: here.id })).food.id).toBe(first.food.id);
  });

  test("a log sent twice is logged once, and an id is never two entries", async () => {
    const server = await kitchen();
    const id = "00000000-0000-4000-8000-00000000000a";
    const quick = "00000000-0000-4000-8000-00000000000b";
    const meal = {
      day: "2026-12-06",
      items: [{ id, foodId: "oats", amount: grams(100) }, { id: quick, quickAdd: { nutrients: { k: 500 } } }],
    };
    await server.ok("POST", "/food-entries", meal);
    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { k: 400 }, source: "label" }, apply: "from_now_on" });
    await server.ok("POST", "/food-entries", meal);
    expect(await kcal(server, "2026-12-06")).toBeCloseTo(880, 9);
    expect((await refused(server, "POST", "/food-entries", { ...meal, items: [{ id, foodId: "oats", amount: grams(50) }] })).status).toBe(409);
  });

  test("changing only an amount scales what was measured and leaves shares alone", async () => {
    const server = await kitchen();
    await push(server, food("oil", "oil-v1", { name: "Oil" }), version("oil-v1", "oil", 900));
    const [logged] = await server.ok("POST", "/food-entries", {
      day: "2026-12-07",
      items: [{ foodId: "bowl", amount: grams(110), changes: [{ foodId: "oil", amount: grams(10) }] }],
    });
    expect(logged.amounts.k).toBeCloseTo(380 + 90, 9);
    const half = await server.ok("PATCH", `/food-entries/${logged.id}`, { amount: grams(55) });
    expect(half.portion.changes).toEqual([{ id: "oil", version: "oil-v1", amount: grams(5) }]);
    expect(half.amounts.k).toBeCloseTo(235, 9);
    const without = await server.ok("PATCH", `/food-entries/${logged.id}`, { changes: [{ id: "oats", part: 0.5 }], amount: grams(50) });
    expect((await server.ok("PATCH", `/food-entries/${logged.id}`, { amount: grams(25) })).portion.changes).toEqual(without.portion.changes);
  });

  test("the health check names duplicates, guessed sizes that count, and packages that aren't their food", async () => {
    const server = await kitchen();
    await push(
      server,
      food("oat", "oat-v1", { name: "Oat" }), version("oat-v1", "oat", 200),
      food("whole-oats", "whole-oats-v1", { name: "Whole Oats" }), version("whole-oats-v1", "whole-oats", 381),
      food("egg", "egg-v1", { name: "Egg", sizes: [{ id: "large", name: "large", grams: 50, estimated: true }] }), version("egg-v1", "egg", 143),
      entry("eggs", "2026-12-08", { version: "egg-v1", amount: { quantity: 2, unit: "large" } }),
      put("food_products", "00000000000031", {
        food_id: "egg", name: "Egg Whites", label: { per: grams(100), nutrients: { k: 52 } }, created_at: AT, updated_at: AT,
      }),
      food("none", "", { name: "Nothing", version_id: null }),
    );
    const issues = await server.ok("GET", "/food-health");
    expect(issues.map((issue: any) => [issue.kind, ...issue.foods.map((one: any) => one.id).toSorted()])).toEqual([
      ["no_current_version", "none"],
      ["estimated_size_used", "egg"],
      ["duplicate", "oat", "oats"],
      ["duplicate", "oats", "whole-oats"],
      ["label_disagrees", "egg"],
    ]);
  });
});
