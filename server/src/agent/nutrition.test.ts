import { describe, expect, test } from "bun:test";
import { testServer } from "../testing";

let tick = Date.parse("2026-10-22T12:00:00.000Z");
// Each request a millisecond later, so rows ordered by when they were written keep the order they were sent in.
const { call, ok, phone, phoneWrites } = testServer({ clock: () => new Date(tick++) });

const status = async (method: string, path: string, body?: unknown) => ({
  status: (await call(method, path, body)).status,
});

const oats = {
  kind: "plain",
  name: "Oats",
  version: { per: { quantity: 100, unit: "g" }, nutrients: { k: 380, p: 13, f: 7, c: 68, "291": 10 }, source: "label" },
};
const amount = { quantity: 100, unit: "g" };

describe("nutrition agent API", () => {
  test("recipe sections keep their ids, which are UUIDs the phone can decode", async () => {
    const topping = "00000000-0000-4000-8000-0000000000aa";
    const { food } = await ok("POST", "/foods", oats);
    const ingredientSections = {
      sections: [{ id: topping, name: "Topping" }],
      groups: [],
      grouped: false,
    };
    const bowl = (section: string) => ({
      kind: "recipe",
      name: "Granola Bowl",
      version: { per: { quantity: 2, unit: "serving" }, components: [{ foodId: food.id, amount, section }] },
      ingredientSections,
    });
    const recipe = (await ok("POST", "/foods", bowl(topping))).food;
    expect(recipe.versions[0].components[0].section).toBe(topping);
    expect(recipe.ingredientSections).toEqual(ingredientSections);
    const row = (await phone("food_versions")).find((version) => version.id === recipe.versionId);
    expect(row!.contents).toBe(
      `{"components":[{"amount":{"quantity":100,"unit":"g"},"id":"oats","section":"${topping}","version":"${food.versionId}"}],"per":{"quantity":2,"unit":"serving"}}`,
    );

    expect((await status("POST", "/foods", { ...bowl("spices"), name: "Other Bowl" })).status).toBe(400);
    expect(
      (
        await status("PATCH", `/foods/${recipe.id}`, {
          ingredientSections: { ...ingredientSections, sections: [{ id: "spices", name: "Spices" }] },
        })
      ).status,
    ).toBe(400);
  });

  test("favorites keep the newest fifty", async () => {
    const { food } = await ok("POST", "/foods", { ...oats, name: "Favorite" });
    const ids: string[] = [];
    for (let quantity = 1; quantity <= 51; quantity++) {
      ids.push((await ok("POST", "/food-favorites", { foodId: food.id, amount: { quantity, unit: "g" } })).favorite.id);
    }
    const kept = (await ok("GET", "/food-favorites")).map((favorite: any) => favorite.id);
    expect(kept.length).toBe(50);
    expect(kept).not.toContain(ids[0]);
    expect(kept).toContain(ids[50]);
  });

  test("body metrics, plans, and nutrient goals are one row per key", async () => {
    await ok("PUT", "/body-metrics/2026-10-20/waist", { value: 86 });
    const metric = await ok("PUT", "/body-metrics/2026-10-20/waist", { value: 85.5 });
    expect(metric).toMatchObject({
      id: "2026-10-20/waist",
      day: "2026-10-20",
      kind: "waist",
      value: 85.5,
    });
    expect((await ok("GET", "/body-metrics?kind=waist")).total).toBe(1);
    expect((await status("PUT", "/body-metrics/2026-10-20/elbow", { value: 1 })).status).toBe(400);

    const targets = Array.from({ length: 7 }, () => ({
      energy: 2000,
      protein: 160,
      fat: 60,
      carbs: 200,
    }));
    const goal = {
      kind: "lose",
      targetWeightKg: 80,
      ratePercentPerWeek: -0.5,
      startedOn: "2026-10-01",
    };
    const plan = await ok("PUT", "/nutrition-plans/2026-10-01", { kind: "setup", goal, targets });
    expect(plan).toMatchObject({
      id: "2026-10-01",
      kind: "setup",
      coaching: {
        style: "coached",
        diet: "balanced",
        protein: "moderate",
        floor: "standard",
        training: "lifting",
        highDays: [],
      },
      expenditureKcal: null,
    });
    const replaced = await ok("PUT", "/nutrition-plans/2026-10-01", {
      kind: "edit",
      goal,
      targets,
      expenditureKcal: 2500,
    });
    expect(replaced.createdAt).toBe(plan.createdAt);
    expect((await ok("GET", "/nutrition-plans")).map((row: any) => [row.id, row.kind])).toEqual([
      ["2026-10-01", "edit"],
    ]);
    expect(
      (await status("PUT", "/nutrition-plans/2026-10-08", { goal, targets: targets.slice(1) }))
        .status,
    ).toBe(400);

    await ok("PUT", "/nutrient-goals/2026-10-01/291", { mode: "custom", floor: 25, ceiling: 60 });
    const reset = await ok("PUT", "/nutrient-goals/2026-10-01/291", { mode: "auto", floor: 1 });
    expect(reset).toEqual({
      id: "2026-10-01/291",
      nutrient: "291",
      startsOn: "2026-10-01",
      mode: "auto",
      floor: null,
      target: null,
      ceiling: null,
    });
    expect((await status("PUT", "/nutrient-goals/2026-10-01/fiber", { mode: "none" })).status).toBe(
      400,
    );
  });

  test("a row copied from Apple Health is read-only, and a manual value cannot replace it", async () => {
    const weighIn = "00000000-0000-4000-8000-0000000000bb";
    const steps = "2026-10-21/steps";
    await phoneWrites([
      {
        seq: 1,
        table: "body_weights",
        id: weighIn,
        op: "put",
        values: { measured_at: "2026-10-21T07:00:00.000Z", weight_kg: 88, source: "healthkit" },
      },
      {
        seq: 2,
        table: "body_metrics",
        id: steps,
        op: "put",
        values: {
          day: "2026-10-21",
          kind: "steps",
          value: 9000,
          source: "healthkit",
          updated_at: "2026-10-21T20:00:00.000Z",
        },
      },
    ]);
    expect((await status("PATCH", `/body-weights/${weighIn}`, { weightKg: 70 })).status).toBe(409);
    expect((await status("DELETE", `/body-weights/${weighIn}`)).status).toBe(409);
    expect((await status("PUT", `/body-metrics/${steps}`, { value: 1 })).status).toBe(409);
    expect((await status("DELETE", `/body-metrics/${steps}`)).status).toBe(409);
    expect((await ok("GET", `/body-weights/${weighIn}`)).weightKg).toBe(88);
    expect(
      (await ok("GET", "/body-metrics?kind=steps&from=2026-10-21&to=2026-10-21")).items[0].value,
    ).toBe(9000);
    expect((await ok("PUT", "/body-metrics/2026-10-22/steps", { value: 7000 })).source).toBe(
      "manual",
    );
  });

  test("weigh-ins take a given id and body fat; settings merge the profile and the Nutrition settings", async () => {
    const id = "00000000-0000-4000-8000-0000000000aa";
    const weight = await ok("POST", "/body-weights", {
      id,
      weightKg: 90,
      bodyFatPercent: 20,
      measuredAt: "2026-10-20T12:00:00Z",
    });
    expect(weight).toEqual({
      id,
      weightKg: 90,
      bodyFatPercent: 20,
      measuredAt: "2026-10-20T12:00:00.000Z",
      source: "manual",
    });
    expect((await status("POST", "/body-weights", { id, weightKg: 91 })).status).toBe(409);
    expect((await ok("PATCH", `/body-weights/${id}`, { weightKg: 89.5 })).weightKg).toBe(89.5);

    await ok("PATCH", "/settings", {
      nutrition: { checkInWeekday: 3, timeline: { firstHour: 6 } },
    });
    const settings = await ok("PATCH", "/settings", {
      profile: { heightCm: 180, birthDate: "1990-01-31" },
      nutrition: { timeline: { lastHour: 22 } },
    });
    expect(settings.nutrition).toEqual({
      checkInWeekday: 3,
      timeline: { firstHour: 6, lastHour: 22 },
    });
    expect(settings.profile).toEqual({ heightCm: 180, birthDate: "1990-01-31" });
    expect((await status("PATCH", "/settings", { nutrition: { checkInWeekday: 8 } })).status).toBe(
      400,
    );
    const columns = await ok("PATCH", "/settings", {
      nutrition: { summaryNutrients: ["k", "nc", "f", "291"] },
    });
    expect(columns.nutrition.summaryNutrients).toEqual(["k", "nc", "f", "291"]);
    expect(
      (
        await status("PATCH", "/settings", {
          nutrition: { summaryNutrients: ["k", "p", "p", "c"] },
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await status("PATCH", "/settings", {
          nutrition: { summaryNutrients: ["k", "p", "f", "301"] },
        })
      ).status,
    ).toBe(400);
    await ok("PATCH", "/settings", { nutrition: { summaryNutrients: ["k", "p", "f", "c"] } });

    await ok("PATCH", "/settings", { nutrition: { mealRating: { enabled: true } } });
    const rated = await ok("PATCH", "/settings", {
      nutrition: { mealRating: { formula: "caloriesPerProtein" } },
    });
    expect(rated.nutrition.mealRating).toEqual({ enabled: true, formula: "caloriesPerProtein" });
    expect(
      (await status("PATCH", "/settings", { nutrition: { mealRating: { formula: "fatPerCarb" } } }))
        .status,
    ).toBe(400);

    await ok("PATCH", "/settings", {
      nutrition: { standardFloorKcal: 1300, logger: { timeSelection: "timePad" } },
    });
    const later = await ok("PATCH", "/settings", {
      nutrition: {
        logger: { optimization: "context" },
        coachingModules: { fasting: true },
        visibleBodyMetrics: ["waist"],
      },
    });
    expect(later.nutrition).toEqual({
      checkInWeekday: 3,
      timeline: { firstHour: 6, lastHour: 22 },
      summaryNutrients: ["k", "p", "f", "c"],
      standardFloorKcal: 1300,
      logger: { timeSelection: "timePad", optimization: "context" },
      coachingModules: { fasting: true },
      visibleBodyMetrics: ["waist"],
      mealRating: { enabled: true, formula: "caloriesPerProtein" },
    });
    const stripped = await ok("PATCH", "/settings", { nutrition: { searchOpenFoodFacts: true } });
    expect(stripped.nutrition).not.toHaveProperty("searchOpenFoodFacts");
  });

  test("entries keep the meal section they were logged into when the sections change", async () => {
    const { food } = await ok("POST", "/foods", { ...oats, name: "Section Oats" });
    const items = [{ foodId: food.id, amount }];
    const log = async (body: object) => (await ok("POST", "/food-entries", { day: "2026-10-23", items, ...body })).entries[0];
    expect((await log({ minute: 9 * 60 + 30 })).section).toBe("breakfast");
    expect((await log({ minute: 9 * 60 + 30, section: "lunch" })).section).toBe("lunch");
    expect(
      (
        await status("POST", "/food-entries", {
          day: "2026-10-23",
          items,
          section: "brunch",
        })
      ).status,
    ).toBe(422);

    const sections = [
      { id: "breakfast", name: "Breakfast", start: 0 },
      { id: "brunch", name: "Brunch", start: 9 * 60 },
      { id: "dinner", name: "Dinner", start: 17 * 60 },
    ];
    const moved = await log({ minute: 8 * 60 });
    await ok("PATCH", "/settings", {
      nutrition: { mealSections: sections, timeline: { display: "sections" } },
    });
    expect((await ok("GET", `/food-entries/${moved.id}`)).section).toBe("breakfast");
    const brunch = await log({ minute: 9 * 60 + 30 });
    expect(brunch.section).toBe("brunch");
    expect((await ok("PATCH", `/food-entries/${moved.id}`, { minute: 18 * 60 })).entry.section).toBe(
      "dinner",
    );
    expect(
      (await ok("PATCH", `/food-entries/${moved.id}`, { day: "2026-10-24" })).entry.section,
    ).toBe("dinner");
    expect((await ok("GET", "/settings")).nutrition).toMatchObject({
      mealSections: sections,
      timeline: { display: "sections" },
    });

    for (const bad of [
      [],
      [sections[0], { ...sections[1], start: 0 }],
      [sections[0], sections[0]],
    ]) {
      expect(
        (await status("PATCH", "/settings", { nutrition: { mealSections: bad } })).status,
      ).toBe(400);
    }
    const [breakfast, , dinner] = sections;
    await ok("PATCH", "/settings", { nutrition: { mealSections: [breakfast, dinner] } });
    expect((await ok("GET", `/food-entries/${brunch.id}`)).section).toBe("brunch");
    await ok("PATCH", "/settings", {
      nutrition: { mealSections: [breakfast, { ...dinner!, start: 600 }] },
    });
    const rows = await phone("food_entries");
    expect(rows.find((entry) => entry.id === brunch.id)!.section).toBe("breakfast");
    expect(rows.find((entry) => entry.id === moved.id)!.section).toBe("dinner");

    await ok("PATCH", "/settings", {
      nutrition: { mealSections: [{ ...breakfast!, start: 300 }, dinner] },
    });
    expect((await log({ minute: 60 })).section).toBe("dinner");
  });
});

describe("places", () => {
  test("an order is logged at the place its menu items are from, and correcting an item corrects every visit", async () => {
    const place = await ok("POST", "/places", { name: "El Submarino", kind: "restaurant" });
    const serving = { quantity: 1, unit: "serving" };
    const { food: taco } = await ok("POST", "/foods", {
      kind: "dish",
      name: "Taco Costra",
      placeId: place.id,
      version: { per: serving, nutrients: { k: 300 }, source: "estimate" },
    });
    const { entries: [visit] } = await ok("POST", "/food-entries", {
      day: "2026-12-07",
      minute: 1170,
      items: [{ foodId: taco.id, amount: { ...serving, quantity: 0.5 } }],
    });
    expect(visit).toMatchObject({ placeId: place.id, amounts: { k: 150 } });

    await ok("PATCH", `/foods/${taco.id}`, { version: { nutrients: { k: 400 }, source: "published" }, apply: "fix" });
    expect(await ok("GET", `/places/${place.id}`)).toMatchObject({
      items: [{ id: taco.id, timesLogged: 1 }],
      visits: [{ day: "2026-12-07", totals: { k: 200 } }],
    });
  });
});
