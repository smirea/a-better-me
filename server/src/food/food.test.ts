import { describe, expect, test } from "bun:test";
import { carriedId } from "../../../shared/food/carry";
import { dump, restore } from "../backup";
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
    expect(dough.id).toBe(carriedId("dough", "dough-v1", ["flour-v2", "milk-v2"]));
    expect((await server.phone("food_versions")).filter((row) => row.food_id === "dough").length).toBe(2);
  });

  test("a recipe a phone put back to its old version still follows what it is made of", async () => {
    const server = testServer();
    await push(
      server,
      food("oats", "oats-v1"), version("oats-v1", "oats", 380),
      food("bowl", "bowl-v1", { kind: "recipe" }), version("bowl-v1", "bowl", ["oats-v1"]),
    );
    const becomes = (k: number) => server.ok("PATCH", "/foods/oats", { version: { nutrients: { k } }, apply: "from_now_on" });
    await becomes(400);
    await push(server, patch("foods", "bowl", { version_id: "bowl-v1" }));
    await server.ok("POST", "/foods/oats/split", { name: "Old Oats", versions: ["oats-v1"] });
    await becomes(800);
    expect((await server.ok("GET", "/foods/bowl")).nutrients.k).toBe(800);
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
    // Nor does an edit that never saw the merge, or a recipe that comes after it, change what the merge settled.
    const merged = await rowOf(server, "foods", "protein");
    await push(
      server,
      patch("foods", "protein", { version_id: "protein-v2", merged_into: null, archived: 0, sizes: [] }),
      food("shake", "shake-v1", { kind: "recipe" }),
      put("food_versions", "shake-v1", {
        food_id: "shake", contents: { per: { quantity: 1, unit: "serving" }, components: [{ id: "a", version: "protein-v1", amount: { quantity: 1, unit: "scoop" } }] },
        created_at: AT, updated_at: AT,
      }),
    );
    const { merged_into, archived, version_id, sizes } = merged;
    expect(await rowOf(server, "foods", "protein")).toMatchObject({ merged_into: "whey", archived: 1, version_id, sizes });
    expect([merged_into, archived]).toEqual(["whey", 1]);
    expect((await server.ok("GET", "/foods/shake")).nutrients.k).toBeCloseTo(100, 9);
    expect(await kcal(server, "2026-12-02")).toBeCloseTo(90, 9);
  });

  test("a fix made before a merge arrived corrects the numbers and leaves an old scoop its weight", async () => {
    const server = testServer();
    const scoop = (weight: number) => ({ sizes: [{ id: "scoop", name: "scoop", grams: weight }] });
    await push(
      server,
      food("whey", "whey-v1", scoop(40)), version("whey-v1", "whey", 400),
      food("protein", "protein-v1", scoop(30)), version("protein-v1", "protein", 400),
      entry("one", "2026-12-01", { version: "protein-v1", amount: { quantity: 1, unit: "scoop" } }),
    );
    await server.ok("POST", "/foods/whey/merge", { from: ["protein"] });
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(120, 9);
    await push(server, patch("food_versions", "protein-v1", { contents: { per: grams(100), nutrients: { k: 410 } } }));
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(123, 9);
  });

  test("a food a phone makes again, not having it yet, stays as it was changed since and goes back to that phone", async () => {
    const server = testServer();
    const yogurt = (at: string) =>
      [food("usda-1", "usda-1-v1"), version("usda-1-v1", "usda-1", 97), put("food_products", "00000000000017", { food_id: "usda-1", name: "Cup", grams: 150 })].map(
        (row) => ({ ...row, values: { ...row.values, created_at: at, updated_at: at } }),
      );
    await push(server, ...yogurt(AT), entry("first", "2026-12-01", { version: "usda-1-v1", amount: grams(100) }));
    await server.ok("PATCH", "/foods/usda-1", { version: { nutrients: { k: 222 } }, apply: "fix" });
    await server.ok("PATCH", "/foods/usda-1", { version: { nutrients: { k: 333 } }, apply: "from_now_on" });
    await server.ok("PUT", "/food-packages/00000000000017", { grams: 170 });
    const { version_id } = await rowOf(server, "foods", "usda-1");

    const { rows, rejected } = await server.phoneWrites(yogurt("2026-12-21T12:00:00.000Z"));
    expect(rejected).toEqual([]);
    expect(rows.find((row) => row.table === "foods")).toMatchObject({ values: { version_id } });
    expect(await kcal(server, "2026-12-01")).toBe(222);
    expect(await server.ok("GET", "/foods/usda-1")).toMatchObject({ nutrients: { k: 333 }, packages: [{ grams: 170 }] });
  });

  test("a row that breaks a rule is kept, counted, and named, and refused only from an agent", async () => {
    const reported: string[] = [];
    const server = testServer({ report: { captureMessage: (message) => reported.push(message), captureException: () => undefined } });
    const contents = { per: { quantity: 2, unit: "oz" }, nutrients: { k: 200 } };
    await push(
      server,
      food("bar", "bar-v1"),
      put("food_versions", "bar-v1", { food_id: "bar", contents, source_url: "the wrapper", created_at: AT, updated_at: AT }),
      entry("one", "2026-12-01", { version: "bar-v1", amount: { quantity: 4, unit: "oz" } }),
      entry("none", "2026-12-01", { version: "bar-v1", amount: grams(0) }),
    );
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(400, 9);
    const issues = await server.ok("GET", "/food-health?kind=broken_rule");
    expect(issues.map((issue: any) => [issue.foods[0]?.id, issue.entryIds])).toEqual([["bar", undefined], [undefined, ["none"]]]);
    expect(reported.length).toBe(2);
    expect((await refused(server, "PATCH", "/foods/bar", { version: contents })).status).toBeGreaterThanOrEqual(400);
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
    await server.ok("PATCH", "/foods/oats", { sizes, apply: "from_now_on" });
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
    const totals = async () => (await server.ok("GET", "/food-log?from=2026-12-01")).map((day: any) => [day.day, Math.round(day.totals.k * 1e6) / 1e6, day.unresolved]);
    const entries = await server.phone("food_entries");
    const [days, foods] = [await totals(), await server.phone("foods")];

    const { change } = await server.ok("POST", "/foods/oats/merge", { from: ["rolled"], reason: "one oat" });
    expect(await totals()).toEqual(days);
    expect(await server.phone("food_entries")).toEqual(entries);
    expect((await server.ok("GET", "/foods?q=rolled")).items.flatMap((one: any) => (one.saved ? one.id : []))).toEqual(["oats"]);
    // What is logged from now on is the same weight as before, of the food it became.
    expect((await server.ok("GET", "/food-favorites"))[0]).toMatchObject({ portion: { version: "oats-v1", amount: grams(30) } });
    expect((await current(server, "mix")).contents.components[0]).toMatchObject({ version: "oats-v1", amount: grams(30) });
    // It had oats already, so it is what it was.
    expect((await current(server, "bowl")).id).toBe("bowl-v1");

    const [found] = await server.ok("GET", "/food-changes?foodId=rolled");
    expect(found).toMatchObject({ id: change, by: "owner", reason: "one oat" });
    await server.ok("POST", `/food-changes/${change}/undo`, {});
    const same = (rows: any[]) => rows.map((row) => ({ ...row, updated_at: null })).toSorted((a, b) => String(a.id).localeCompare(String(b.id)));
    expect(same(await server.phone("foods"))).toEqual(same(foods));
    expect(await totals()).toEqual(days);
  });

  test("a merge writes an amount as its weight where the unit weighs something else, and is refused where a recipe or favorite would be lost", async () => {
    const server = await kitchen();
    const cup = (weight: number) => [{ id: "cup", name: "cup", grams: weight }];
    await push(
      server,
      food("flakes", "flakes-v1", { sizes: cup(200) }), version("flakes-v1", "flakes", 400),
      food("flour", "flour-v1", { sizes: cup(100) }), version("flour-v1", "flour", 400),
      food("cream", "cream-v1"),
      put("food_versions", "cream-v1", { food_id: "cream", contents: { per: { quantity: 100, unit: "mL" }, nutrients: { k: 400 } }, created_at: AT, updated_at: AT }),
      put("food_favorites", "cupful", { portion: { version: "flakes-v1", amount: { quantity: 1, unit: "cup" } }, created_at: AT }),
    );
    const cupful = async () => (await server.ok("GET", "/food-favorites"))[0].amounts.k;
    // The bowl has 100 g of oats, and nothing says what cream weighs.
    expect((await refused(server, "POST", "/foods/cream/merge", { from: ["oats"] })).status).toBe(409);
    // Both cups are 240 mL, and one holds twice as much.
    await server.ok("POST", "/foods/flour/merge", { from: ["flakes"] });
    expect(await cupful()).toBeCloseTo(800, 9);
  });

  test("what is kept for finding food and for expenditure is never behind the food data", async () => {
    const server = await kitchen();
    const kept = async () => {
      await server.ok("GET", "/foods?q=oats");
      await server.ok("GET", "/foods/oats");
      await server.ok("GET", "/food-entries?foodId=oats");
      await server.ok("GET", "/expenditure");
      return new Map(server.driver.exec("SELECT part, value FROM _food_lookup").map((row) => [row.part, JSON.parse(String(row.value))]));
    };
    await kept();
    const bag = { food_id: "oats", name: "Bag", grams: 500, created_at: AT, updated_at: AT };
    await push(server, food("flakes", "flakes-v1"), version("flakes-v1", "flakes", 380), put("food_products", "00000000000024", bag));
    await push(server, entry("bag", "2026-12-05", { version: "oats-v1", product: "00000000000024", amount: { quantity: 0.1, unit: "container" } }));
    await kept();
    const changes: [string, string, object][] = [
      ["PATCH", "/foods/oats", { version: { nutrients: { k: 400 } }, apply: "fix" }],
      ["PATCH", "/foods/oats", { version: { nutrients: { k: 390 } }, apply: "from_now_on", since: "2026-12-02" }],
      ["PUT", "/food-packages/00000000000024", { grams: 450, apply: "fix" }],
      ["PATCH", "/food-entries/bag", { day: "2026-12-06", changes: [{ foodId: "flakes", amount: grams(10) }] }],
      ["POST", "/foods/oats/split", { name: "Steel-Cut Oats", packages: ["00000000000024"] }],
      ["POST", "/foods/oats/merge", { from: ["flakes"] }],
    ];
    for (const [method, path, body] of changes) {
      await server.ok(method, path, body);
      const found = await kept();
      server.driver.exec("DELETE FROM _food_lookup");
      expect([path, found]).toEqual([path, await kept()]);
    }
  });

  test("foods whose numbers disagree don't merge, and one split off again after a wrong merge is itself again", async () => {
    const server = await kitchen();
    const label = (id: string, contents: object) => put("food_versions", id, { food_id: id.replace(/-v1$/, ""), contents, created_at: AT, updated_at: AT });
    await push(
      server,
      food("full", "full-v1"), label("full-v1", { per: grams(100), nutrients: { k: 97, f: 5, p: 9 } }),
      food("nonfat", "nonfat-v1"), label("nonfat-v1", { per: grams(100), nutrients: { k: 54, f: 0, p: 10 } }),
      // Per 30 g serving, the same food reads up to 5 kcal and half a gram off.
      food("cup", "cup-v1", { kind: "product" }), label("cup-v1", { per: grams(30), nutrients: { k: 15, f: 0, p: 3 } }),
      put("food_products", "00000000000024", { food_id: "cup", name: "Cup", grams: 150, created_at: AT, updated_at: AT }),
    );
    expect((await refused(server, "POST", "/foods/nonfat/merge", { from: ["full"] })).status).toBe(409);
    expect(await rowOf(server, "foods", "full")).toMatchObject({ archived: 0, merged_into: null });

    await server.ok("POST", "/foods/nonfat/merge", { from: ["cup"] });
    const { food: back } = await server.ok("POST", "/foods/nonfat/split", { name: "Cup", versions: ["cup-v1"], packages: ["24".padStart(6, "0")] });
    expect(back).toMatchObject({ id: "cup", kind: "product", archived: false, mergedInto: null, versionId: "cup-v1" });
    const { entries } = await server.ok("POST", "/food-entries", { day: "2026-12-05", items: [{ foodId: "cup", amount: grams(30) }] });
    expect(entries[0]).toMatchObject({ food: { id: "cup" }, amounts: { k: 15 } });
  });

  test("a package put on another food takes what was logged from it along as a fix, and leaves it as it was from now on", async () => {
    const [code, day] = ["00000000000024", "2026-12-05"];
    const make = async () => {
      const server = await kitchen();
      await push(
        server,
        food("bar", "bar-v1"), version("bar-v1", "bar", 200),
        put("food_products", code, { food_id: "oats", name: "Box", grams: 150, created_at: AT, updated_at: AT }),
        entry("box", day, { version: "oats-v1", product: code, amount: { quantity: 1, unit: "container" } }),
      );
      return server;
    };
    const server = await make();
    const other = { foodId: "bar", grams: 60 };
    expect((await refused(server, "PUT", `/food-packages/${code}`, other)).status).toBe(409);
    // The box logged then can't have weighed 150 g and 60 g.
    expect((await refused(server, "PUT", `/food-packages/${code}`, { ...other, apply: "from_now_on" })).status).toBe(422);
    expect(await kcal(server, day)).toBe(570);
    const { change } = await server.ok("PUT", `/food-packages/${code}`, { ...other, apply: "fix" });
    expect((await server.ok("GET", "/food-entries/box"))).toMatchObject({ food: { id: "bar" }, amounts: { k: 120 } });
    await server.ok("POST", `/food-changes/${change}/undo`, {});
    expect(await kcal(server, day)).toBe(570);

    const later = await make();
    await later.ok("PUT", `/food-packages/${code}`, { foodId: "bar", apply: "from_now_on" });
    expect((await later.ok("GET", "/food-entries/box"))).toMatchObject({ food: { id: "oats" }, amounts: { k: 570 } });
    expect((await later.ok("GET", `/food-packages/${code}`)).food.id).toBe("bar");
  });

  test("a new log in a scoop that weighs something else now is refused, and one logged before keeps it", async () => {
    const server = await kitchen();
    const log = { day: "2026-12-05", items: [{ id: crypto.randomUUID(), foodId: "oats", amount: { quantity: 1, unit: "scoop" } }] };
    await server.ok("POST", "/food-entries", log);
    await server.ok("PATCH", "/foods/oats", { sizes: [{ id: "scoop", name: "scoop", grams: 50 }], apply: "from_now_on" });
    const { status, body } = await refused(server, "POST", "/food-entries", { ...log, items: [{ ...log.items[0], id: undefined }] });
    expect(status).toBe(422);
    expect(body.error).toContain("`scoop-2` (50 g)");
    // The same request again, and another amount of what was eaten.
    expect((await server.ok("POST", "/food-entries", log)).change).toBeNull();
    const { entry: edited } = await server.ok("PATCH", `/food-entries/${log.items[0]!.id}`, { amount: { quantity: 2, unit: "scoop" } });
    expect(edited.grams).toBe(80);
  });

  test("the two foods of a split recipe each keep a version of their own", async () => {
    const server = await kitchen();
    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { k: 400 } }, apply: "from_now_on" });
    const carried = (await current(server, "bowl")).id;
    const { food: made } = await server.ok("POST", "/foods/bowl/split", { name: "Other Bowl", versions: [carried] });
    for (const id of ["bowl", made.id]) {
      const { version_id } = await rowOf(server, "foods", id);
      expect((await rowOf(server, "food_versions", version_id)).food_id).toBe(id);
    }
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

  test("a scoop that is another weight from now on is it in recipes too, and hiding or replacing a size moves no day", async () => {
    const server = testServer();
    const sizes = [{ id: "tsp", name: "tsp", grams: 2, hidden: true }, { id: "scoop", name: "scoop", grams: 30 }, { id: "cup", name: "cup", grams: 120 }];
    await push(
      server,
      food("whey", "whey-v1", { sizes }), version("whey-v1", "whey", 400),
      food("shake", "shake-v1", { kind: "recipe" }),
      put("food_versions", "shake-v1", {
        food_id: "shake", created_at: AT, updated_at: AT,
        contents: { per: { quantity: 1, unit: "serving" }, components: [{ id: "whey", version: "whey-v1", amount: { quantity: 1, unit: "scoop" } }] },
      }),
      entry("poured", "2026-12-01", { version: "whey-v1", amount: { quantity: 100, unit: "mL" } }),
      entry("shake", "2026-12-02", { version: "shake-v1", amount: { quantity: 1, unit: "serving" }, changes: [{ id: "whey", amount: { quantity: 2, unit: "scoop" } }] }),
    );
    const becomes = (weight: number, id: string, more = {}) =>
      server.ok("PATCH", "/foods/whey", { sizes: [{ id, name: "scoop", grams: weight }, { id: "cup", name: "cup", grams: 120 }], apply: "from_now_on", ...more });
    await becomes(35, "scoop");
    // A teaspoon of 2 g still says what a milliliter weighs.
    expect([await kcal(server, "2026-12-01"), await kcal(server, "2026-12-02")]).toEqual([160, 240]);
    expect((await current(server, "shake")).contents.components[0].amount).toEqual({ quantity: 1, unit: "scoop-2" });
    await becomes(40, "scoop-2", { since: "2026-12-02" });
    expect((await current(server, "shake")).contents.components[0].amount).toEqual({ quantity: 1, unit: "scoop-3" });
    expect([await kcal(server, "2026-12-01"), await kcal(server, "2026-12-02")]).toEqual([160, 320]);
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

    // What was empty when it was made counts too.
    const made = await server.ok("POST", "/foods", { kind: "product", name: "Oat Bar", version: { per: grams(100), nutrients: { k: 400 }, source: "label" } });
    await server.ok("PATCH", `/foods/${made.food.id}`, { brand: "Acme" });
    expect((await refused(server, "POST", `/food-changes/${made.change}/undo`, {})).status).toBe(409);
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

    // A package the owner has at home says nothing about the menu.
    const bar = { kind: "product", name: "Bar", version: { ...taco.version, source: "label" }, package: { barcode: "00000000000024" } };
    await server.ok("POST", "/foods", bar);
    const { status, body } = await refused(server, "POST", "/foods", { ...bar, kind: "dish", placeId: here.id });
    expect([status, body.error]).toEqual([422, expect.stringContaining("Leave out `package`")]);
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
    const { entries: [logged] } = await server.ok("POST", "/food-entries", {
      day: "2026-12-07",
      items: [{ foodId: "bowl", amount: grams(110), changes: [{ foodId: "oil", amount: grams(10) }] }],
    });
    expect(logged.amounts.k).toBeCloseTo(380 + 90, 9);
    const { entry: half } = await server.ok("PATCH", `/food-entries/${logged.id}`, { amount: grams(55) });
    expect(half.portion.changes).toEqual([{ id: "oil", version: "oil-v1", amount: grams(5) }]);
    expect(half.amounts.k).toBeCloseTo(235, 9);
    const { entry: without } = await server.ok("PATCH", `/food-entries/${logged.id}`, { changes: [{ id: "oats", part: 0.5 }], amount: grams(50) });
    expect((await server.ok("PATCH", `/food-entries/${logged.id}`, { amount: grams(25) })).entry.portion.changes).toEqual(without.portion.changes);
  });

  test("net carbs a food doesn't report count as what is left of its carbs when a change is compared", async () => {
    const server = await kitchen();
    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { c: 20 }, source: "label" }, apply: "fix" });
    const { status, body } = await refused(server, "PATCH", "/foods/oats", { version: { nutrients: { nc: 0 } } });
    expect(status).toBe(409);
    expect(body.impact.days[0]).toMatchObject({ before: { nc: 20 }, after: { nc: 0 } });
  });

  test("editing a quick add leaves the recipe and the favorite it is in as they were", async () => {
    for (const other of ["recipe", "favorite"]) {
      const server = testServer();
      const { entries: [quick] } = await server.ok("POST", "/food-entries", { day: "2026-12-10", items: [{ quickAdd: { nutrients: { k: 100 } } }] });
      if (other === "favorite") await push(server, put("food_favorites", "one", { portion: quick.portion, created_at: AT }));
      else await push(server, food("bowl", "bowl-v1"), put("food_versions", "bowl-v1", { food_id: "bowl", contents: { per: grams(100), components: [{ id: "a", ...quick.portion }] }, created_at: AT, updated_at: AT }));
      await server.ok("PATCH", `/food-entries/${quick.id}`, { quickAdd: { nutrients: { k: 500 } } });
      expect(await kcal(server, "2026-12-10")).toBe(500);
      expect(other === "favorite" ? (await server.ok("GET", "/food-favorites"))[0].amounts.k : (await server.ok("GET", "/foods/bowl")).nutrients.k).toBe(100);
    }
  });

  test("whatever can't be logged is named before anyone tries, and never logs another food", async () => {
    const server = await kitchen();
    await push(
      server,
      food("stew", "stew-v1", { kind: "recipe" }), version("stew-v1", "stew", ["gone-v1"]),
      food("rice", "oats-v1"), version("rice-v1", "rice", 130),
      put("food_favorites", "lost", { portion: { version: "oats-v1", amount: grams(10), changes: [{ id: "a", version: "gone-v1", amount: grams(5) }] }, created_at: AT }),
      put("food_products", "00000000000017", { food_id: "nobody", name: "Tub", created_at: AT, updated_at: AT }),
    );
    const issues = await server.ok("GET", "/food-health?kind=not_loggable");
    expect(issues.map((one: any) => one.barcode ?? one.foods[0]?.id).toSorted()).toEqual(["00000000000017", "oats", "rice", "stew"]);
    expect((await refused(server, "POST", "/food-entries", { day: "2026-12-10", items: [{ foodId: "rice", amount: grams(100) }] })).status).toBe(422);
  });

  test("the health check names duplicates, guessed sizes that are used, and packages that aren't their food", async () => {
    const server = await kitchen();
    await push(
      server,
      food("oat", "oat-v1", { name: "Oat" }), version("oat-v1", "oat", 200),
      food("whole-oats", "whole-oats-v1", { name: "Whole Oats" }), version("whole-oats-v1", "whole-oats", 381),
      food("egg", "egg-v1", { name: "Egg", sizes: [{ id: "large", name: "large", grams: 50, estimated: true }] }), version("egg-v1", "egg", 143),
      food("cake", "cake-v1", { name: "Cake", kind: "recipe" }), version("cake-v1", "cake", ["egg-v1"]),
      entry("eggs", "2026-12-08", { version: "egg-v1", amount: { quantity: 2, unit: "large" } }),
      entry("cake", "2026-12-07", { version: "cake-v1", amount: grams(50), changes: [{ id: "egg", amount: { quantity: 1, unit: "large" } }] }),
      put("food_products", "00000000000031", {
        food_id: "egg", name: "Egg Whites", label: { per: grams(100), nutrients: { k: 52 } }, created_at: AT, updated_at: AT,
      }),
      food("none", "", { name: "Nothing", version_id: null }),
    );
    const issues = await server.ok("GET", "/food-health");
    expect(issues.map((issue: any) => [issue.kind, ...issue.foods.map((one: any) => one.id).toSorted()])).toEqual([
      ["not_loggable", "none"],
      ["estimated_size_used", "egg"],
      ["duplicate", "oat", "oats"],
      ["duplicate", "oats", "whole-oats"],
      ["label_disagrees", "egg"],
    ]);
    expect(issues[1].entryIds).toEqual(["eggs", "cake"]);
  });
});

describe("an agent that runs the log", () => {
  const id = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`;
  const serving = { quantity: 1, unit: "serving" };

  test("a log that can't mean what it says is refused, and nothing of it is kept", async () => {
    const server = await kitchen();
    await push(server, food("oil", "oil-v1"), version("oil-v1", "oil", 900));
    const oats = { foodId: "oats", amount: grams(100) };
    const quickAdd = { nutrients: { k: 100 } };
    const cases: [number, unknown[]][] = [
      [400, [{ ...oats, id: id(1) }, { foodId: "bowl", amount: grams(100), id: id(1) }]],
      [400, [{ quickAdd, amount: { ...serving, quantity: 2 } }]],
      [400, [{ quickAdd, changes: [{ id: "oats", part: 0 }] }]],
      // The bowl has no such part, so this is neither a replacement nor an addition.
      [422, [oats, { foodId: "bowl", amount: grams(100), changes: [{ id: "milk", foodId: "oil", amount: grams(10) }] }]],
      // A package is needed to know what a container of it holds.
      [422, [oats, { foodId: "oats", amount: { quantity: 1, unit: "container" } }]],
    ];
    for (const [status, items] of cases) expect((await refused(server, "POST", "/food-entries", { day: "2026-12-10", items })).status).toBe(status);
    expect((await server.ok("GET", "/food-log/2026-12-10")).entries).toEqual([]);
  });

  test("an id sent again for another version, meal, or place is refused and says what differs", async () => {
    const server = await kitchen();
    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { k: 400 } }, apply: "from_now_on" });
    const place = await server.ok("POST", "/places", { name: "Here" });
    const item = { id: id(1), foodId: "oats", amount: grams(100) };
    const meal = { day: "2026-12-10", minute: 540, items: [item] };
    await server.ok("POST", "/food-entries", meal);
    expect((await server.ok("POST", "/food-entries", meal)).change).toBeNull();
    const { foodId: _, ...old } = { ...item, version: "oats-v1" };
    for (const other of [{ ...meal, items: [old] }, { ...meal, section: "dinner" }, { ...meal, placeId: place.id }, { ...meal, minute: 541 }]) {
      const { status, body } = await refused(server, "POST", "/food-entries", other);
      expect([status, body.differs.length]).toEqual([409, 1]);
    }
  });

  test("numbers sent for a version change only themselves, and null takes one out", async () => {
    const server = await kitchen();
    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { p: 13, f: 7 }, source: "label" }, apply: "fix" });
    const { food } = await server.ok("PATCH", "/foods/oats", { version: { nutrients: { k: 370, f: null } }, apply: "fix" });
    expect(food.nutrients).toEqual({ k: 370, p: 13 });
    expect(food.versions[0].source).toBe("label");
    // At another amount, what isn't sent is unknown.
    expect((await refused(server, "PATCH", "/foods/oats", { version: { per: grams(40), nutrients: { k: 150 } }, apply: "fix" })).status).toBe(422);
  });

  test("each change answers with the id that takes it back, and its undo says what it moves", async () => {
    const server = await kitchen();
    const quick = await server.ok("POST", "/food-entries", { day: "2026-12-10", items: [{ quickAdd: { nutrients: { k: 72 } } }] });
    const preview = await server.ok("POST", `/food-changes/${quick.change}/undo`, { dryRun: true });
    expect(preview).toMatchObject({ change: null, impact: { entryCount: 1, days: [{ day: "2026-12-10", before: { k: 72 }, after: {} }] } });
    expect(await kcal(server, "2026-12-10")).toBe(72);
    await server.ok("POST", `/food-changes/${quick.change}/undo`, {});
    expect((await server.ok("GET", "/food-log/2026-12-10")).entries).toEqual([]);

    const moved = await server.ok("PATCH", "/food-entries/plain", { day: "2026-12-11" });
    const deleted = await server.ok("DELETE", "/food-entries/plain");
    await server.ok("POST", `/food-changes/${deleted.change}/undo`, {});
    expect(await kcal(server, "2026-12-11")).toBeCloseTo(304, 9);
    const back = await server.ok("POST", `/food-changes/${moved.change}/undo`, {});
    expect(back.impact.days.map((one: any) => one.day)).toEqual(["2026-12-11", "2026-12-01"]);
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(304, 9);
    // The undo is a change like any other.
    await server.ok("POST", `/food-changes/${back.change}/undo`, {});
    expect(await kcal(server, "2026-12-11")).toBeCloseTo(304, 9);
  });

  test("the history is found by who and when, and says what an entry ate", async () => {
    let now = "2026-12-10T12:00:00.000Z";
    const server = testServer({ clock: () => new Date(now) });
    await push(server, food("oats", "oats-v1", { name: "Oats" }), version("oats-v1", "oats", 380), entry("late", "2026-12-10", { version: "oats-v1", amount: grams(100) }));
    now = "2026-12-12T04:30:00.000Z";
    const { change } = await server.ok("PATCH", "/food-entries/late", { minute: 600 });
    const found = async (query: string) => (await server.ok("GET", `/food-changes?${query}`)).map((one: any) => one.id);
    expect(await found("by=owner")).toEqual([change]);
    expect(await found("by=app")).toEqual([change - 1]);
    // 04:30 UTC is still the evening before in New York.
    expect(await found("from=2026-12-11&to=2026-12-11&tz=America/New_York")).toEqual([change]);
    expect(await found("from=2026-12-12&tz=America/New_York")).toEqual([]);
    expect((await server.ok("GET", "/food-changes?entryId=late"))[0].rows[0].name).toBe("Oats");
  });

  test("a query field nothing reads is refused on every route", async () => {
    const server = testServer();
    for (const path of ["/foods?name=oats", "/food-log/2026-12-10?day=1", "/sessions?nope=1", "?nope=1", "/openapi.json?nope=1"])
      expect((await refused(server, "GET", path)).status).toBe(400);
  });

  test("undoing a merge takes along what was logged from the other food's package since", async () => {
    const server = testServer();
    const whey = (brand: string, scoop: number, barcode: string) => ({
      kind: "product", name: "Whey", brand, sizes: [{ name: "scoop", grams: scoop }],
      version: { per: grams(100), nutrients: { k: 400 }, source: "label" }, package: { barcode, grams: 900 },
    });
    const a = (await server.ok("POST", "/foods", whey("A", 40, "111111111117"))).food;
    const b = (await server.ok("POST", "/foods", whey("B", 50, "222222222224"))).food;
    const { change } = await server.ok("POST", `/foods/${a.id}/merge`, { from: [b.id] });
    await server.ok("POST", "/food-entries", { day: "2026-12-10", items: [{ barcode: "222222222224", amount: { quantity: 1, unit: "scoop" } }] });
    expect(await kcal(server, "2026-12-10")).toBeCloseTo(160, 9);
    const { impact } = await server.ok("POST", `/food-changes/${change}/undo`, {});
    expect(impact.days).toEqual([{ day: "2026-12-10", entryCount: 1, before: { k: 160 }, after: { k: 200 } }]);
    expect((await server.ok("GET", `/food-entries?foodId=${b.id}`)).items[0].grams).toBe(50);
  });

  test("from now on with an earlier day moves what was eaten since, in recipes too, and says so first", async () => {
    const server = await kitchen();
    await push(server, entry("before", "2026-11-30", { version: "bowl-v1", amount: grams(100) }));
    const change = { version: { nutrients: { k: 400 } }, sizes: [{ id: "scoop", name: "scoop", grams: 50 }], apply: "from_now_on", since: "2026-12-01" };
    const preview = await server.ok("PATCH", "/foods/oats", { ...change, dryRun: true });
    expect(preview.impact.days.map((one: any) => [one.day, one.before.k, one.after.k])).toEqual([
      ["2026-12-02", 380, 400],
      ["2026-12-01", 304, 400],
    ]);
    const done = await server.ok("PATCH", "/foods/oats", change);
    expect(done.impact).toEqual(preview.impact);
    expect([await kcal(server, "2026-11-30"), await kcal(server, "2026-12-01"), await kcal(server, "2026-12-02")]).toEqual([380, 400, 400]);
    await server.ok("POST", `/food-changes/${done.change}/undo`, {});
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(304, 9);
    expect(await kcal(server, "2026-12-02")).toBeCloseTo(380, 9);
  });

  test("a scoop that is another weight since a day is that in every entry and recipe from then on", async () => {
    const server = await kitchen();
    const shake = { per: serving, components: [{ id: "oats", version: "oats-v1", amount: { quantity: 1, unit: "scoop" } }] };
    await push(
      server,
      food("shake", "shake-v1", { kind: "recipe" }), put("food_versions", "shake-v1", { food_id: "shake", contents: shake, created_at: AT, updated_at: AT }),
      entry("shake", "2026-12-02", { version: "shake-v1", amount: serving }),
      entry("before", "2026-11-30", { version: "shake-v1", amount: serving }),
    );
    await server.ok("PATCH", "/foods/oats", { sizes: [{ id: "scoop", name: "scoop", grams: 50 }], apply: "from_now_on", since: "2026-12-01" });
    expect(await kcal(server, "2026-11-30")).toBeCloseTo(152, 9);
    expect(await kcal(server, "2026-12-01")).toBeCloseTo(380, 9);
    expect(await kcal(server, "2026-12-02")).toBeCloseTo(380 + 190, 9);
    expect((await server.ok("GET", "/foods/shake")).nutrients.k).toBeCloseTo(190, 9);
    // The phone lists foods by when an entry was written, and nobody wrote these now.
    expect((await rowOf(server, "food_entries", "shake")).updated_at).toBe(AT);
  });

  test("a plain food is found before anyone used it, and using it saves it", async () => {
    const server = testServer();
    const [butter] = (await server.ok("GET", "/foods?q=butter")).items;
    expect(butter).toMatchObject({ kind: "plain", saved: false });
    const toast = (await server.ok("GET", "/foods?q=toast")).items[0];
    expect((await server.ok("GET", `/foods/${toast.id}`)).saved).toBe(false);
    expect(await server.phone("foods")).toEqual([]);

    const { food: recipe } = await server.ok("POST", "/foods", {
      kind: "recipe", name: "Buttered Toast",
      version: { per: serving, components: [{ foodId: toast.id, amount: grams(30) }, { foodId: butter.id, amount: grams(10) }] },
    });
    expect(recipe.nutrients.k).toBeCloseTo(toast.nutrients.k * 0.3 + butter.nutrients.k * 0.1, 6);
    await server.ok("POST", "/food-entries", { day: "2026-12-10", items: [{ foodId: butter.id, amount: grams(5) }] });
    const found = (await server.ok("GET", "/foods?q=butter")).items.filter((one: any) => one.id === butter.id);
    expect(found).toMatchObject([{ saved: true, lastEaten: "2026-12-10" }]);
    expect((await server.phone("foods")).length).toBe(3);
  });

  test("a food gives the portion last eaten as a log takes it, at its current numbers", async () => {
    const server = await kitchen();
    await push(server, food("milk", "milk-v1", { name: "Milk" }), version("milk-v1", "milk", 60));
    const usual = { foodId: "bowl", amount: grams(150), changes: [{ id: "oats", part: 0.5 }, { foodId: "milk", amount: grams(100) }] };
    await server.ok("POST", "/food-entries", { day: "2026-12-10", items: [usual] });
    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { k: 400 } }, apply: "from_now_on" });
    const [{ lastPortion }] = (await server.ok("GET", "/foods?q=bowl")).items;
    expect(lastPortion).toEqual(usual);
    const { entries } = await server.ok("POST", "/food-entries", { day: "2026-12-11", items: [lastPortion] });
    expect(entries[0].portion.version).toBe((await current(server, "bowl")).id);
    expect(entries[0].amounts.k).toBeCloseTo(200 + 60, 9);
  });

  test("a meal is offered whole or not at all: what was added to it has to be loggable too", async () => {
    const server = await kitchen();
    await push(server, food("soup", "soup-v1"), version("soup-v1", "soup", 50));
    const portion = { version: "oats-v1", amount: grams(50), changes: [{ id: "soup", version: "soup-v1", amount: { quantity: 1, unit: "bowl" } }] };
    await push(server, entry("late", "2026-12-10", portion));
    expect((await server.ok("GET", "/foods/oats")).lastPortion).toBeNull();
    expect((await server.ok("GET", "/foods?q=oats")).items[0].lastPortion).toBeNull();
  });

  test("nor is a meal offered without what was measured of a component it is made without now", async () => {
    for (const [changes, offered] of [
      [[{ id: "oats", amount: grams(150) }], false], [[{ id: "oats", part: 2 }], false],
      [[{ id: "oats", part: 0 }], true], [[{ id: "oats", amount: grams(0) }], true],
    ] as const) {
      const server = await kitchen();
      await push(server, food("rice", "rice-v1"), version("rice-v1", "rice", 130));
      const portion = { version: "bowl-v1", amount: grams(100), changes };
      await push(server, entry("late", "2026-12-10", portion), put("food_favorites", "one", { portion, created_at: AT }));
      // A favorite of it is no reason to refuse the change.
      await server.ok("PATCH", "/foods/bowl", { version: { components: [{ foodId: "rice", amount: grams(100) }] }, apply: "from_now_on" });
      expect(Boolean((await server.ok("GET", "/foods/bowl")).lastPortion)).toBe(offered);
    }
  });

  test("a component measured in containers of its package is that again when the portion last eaten is logged", async () => {
    const eaten = { id: "oats", product: "00000000000024", amount: { quantity: 0.1, unit: "container" } };
    // The second swapped the component for the same food, uncooked.
    for (const change of [eaten, { ...eaten, version: "oats-v1" }]) {
      const server = await kitchen();
      const portion = { version: "pot-v1", amount: { quantity: 1, unit: "serving" }, changes: [change] };
      await push(
        server,
        put("food_products", "00000000000024", { food_id: "oats", name: "Bag", grams: 500, created_at: AT, updated_at: AT }),
        food("pot", "pot-v1", { kind: "recipe" }),
        put("food_versions", "pot-v1", {
          food_id: "pot", contents: { per: { quantity: 1, unit: "serving" }, grams: 60, components: [{ id: "oats", version: "oats-v1", amount: grams(100) }] },
          created_at: AT, updated_at: AT,
        }),
        entry("late", "2026-12-10", portion),
      );
      const { lastPortion } = await server.ok("GET", "/foods/pot");
      const { entries: [again] } = await server.ok("POST", "/food-entries", { day: "2026-12-11", items: [lastPortion] });
      expect(again.portion).toEqual(portion);
    }
  });

  test("a favorite and the portion last eaten are the same thing now, of the entry written last", async () => {
    const server = await kitchen();
    await push(server, food("cream", "cream-v1"), version("cream-v1", "cream", 250));
    const portion = { version: "oats-v1", amount: { quantity: 1, unit: "scoop" }, changes: [{ id: "cream", version: "cream-v1", amount: grams(20) }] };
    await push(
      server,
      put("food_favorites", "one", { portion, created_at: AT }),
      { ...entry("late", "2026-11-01", portion), values: { ...entry("late", "2026-11-01", portion).values, updated_at: "2026-12-21T12:00:00.000Z" } },
    );
    await server.ok("PATCH", "/foods/cream", { version: { nutrients: { k: 450 } }, apply: "from_now_on" });
    await server.ok("PATCH", "/foods/oats", { sizes: [{ id: "scoop", name: "scoop", grams: 60 }], apply: "from_now_on" });
    const [favorite] = await server.ok("GET", "/food-favorites");
    const { lastPortion } = await server.ok("GET", "/foods/oats");
    const { entries: [again] } = await server.ok("POST", "/food-entries", { day: "2026-12-10", items: [lastPortion] });
    expect(favorite.amounts.k).toBeCloseTo(228 + 90, 9);
    expect(again.amounts).toEqual(favorite.amounts);
  });

  test("an old version can be logged from its package, and never from another food's", async () => {
    const server = await kitchen();
    const barcode = "00000000000024";
    await push(server, food("rice", "rice-v1"), version("rice-v1", "rice", 130), put("food_products", barcode, { food_id: "oats", name: "Cup", grams: 80, created_at: AT, updated_at: AT }));
    await server.ok("PATCH", "/foods/oats", { version: { nutrients: { k: 400 } }, apply: "from_now_on" });
    const cup = (version: string) => ({ day: "2026-12-10", items: [{ version, barcode, amount: { quantity: 1, unit: "container" } }] });
    expect((await server.ok("POST", "/food-entries", cup("oats-v1"))).entries[0].amounts.k).toBeCloseTo(304, 9);
    expect((await refused(server, "POST", "/food-entries", cup("rice-v1"))).status).toBe(422);
  });

  test("a restored backup can still undo, and gives no change's id out again", async () => {
    const [server, copy] = [await kitchen(), testServer()];
    const { change } = await server.ok("PATCH", "/foods/oats", { name: "Rolled Oats" });
    restore(JSON.parse(JSON.stringify(dump(server.space, server.driver))), copy.space, copy.driver);
    expect((await copy.ok("PATCH", "/foods/oats", { notes: "Steel-cut" })).change).toBe(change + 1);
    await copy.ok("POST", `/food-changes/${change}/undo`, {});
    expect((await copy.ok("GET", "/foods/oats")).name).toBe("Oats");
  });

  test("every unit a food lists can be logged", async () => {
    const server = await kitchen();
    await push(server, put("food_products", "00000000000024", { food_id: "oats", name: "Bag", grams: 500, created_at: AT, updated_at: AT }));
    const { units } = await server.ok("GET", "/foods/oats");
    expect(units).toContain("container");
    for (const unit of units)
      await server.ok("POST", "/food-entries", { day: "2026-12-10", items: [{ ...(unit === "container" ? { barcode: "00000000000024" } : { foodId: "oats" }), amount: { quantity: 1, unit } }] });
  });
});
