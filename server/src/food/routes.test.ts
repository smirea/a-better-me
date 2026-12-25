import { afterEach, describe, expect, spyOn, test } from "bun:test";
import type { RambleItem } from "./ramble";
import { testServer } from "../testing";

const { config, agent } = testServer();

/** Stands in for Gemini, answering every request with `answer`. */
function stub(answer: () => Response) {
  spyOn(globalThis, "fetch").mockImplementation((async () => answer()) as unknown as typeof fetch);
}

afterEach(() => {
  (globalThis.fetch as unknown as { mockRestore?: () => void }).mockRestore?.();
});

const geminiText = (text: string) =>
  Response.json({ candidates: [{ content: { parts: [{ text }] } }] });

const ramble = (geminiApiKey: string | null, body: unknown) =>
  agent(geminiApiKey)(
    new Request("http://api.test/api/food-database/ramble", {
      method: "POST",
      headers: { authorization: `Bearer ${config.ownerToken}` },
      body: JSON.stringify(body),
    }),
  );

describe("ramble", () => {
  const body = {
    transcript: "yesterday's breakfast but raspberries instead of blueberries, and my usual coffee",
    today: "2026-10-27",
    time: "08:15",
    meals: [
      {
        id: "meal-uuid",
        day: "2026-10-26",
        meal: "breakfast",
        entries: [
          { id: "oats-uuid", name: "Oats", serving: "0.5 cup" },
          { id: "blue-uuid", name: "Blueberries", serving: "50 g" },
        ],
      },
    ],
    usual: [{ id: "coffee-uuid", name: "Coffee", serving: "1 mug" }],
  };
  const item = {
    amount: null,
    ref: "",
    scale: 1,
    changes: [],
    copy: "",
    except: [],
    meal: "",
    time: "",
    day: null,
    options: false,
    said: "",
  };

  test("the model's short aliases come back as the phone's ids, with the defaults filled in", async () => {
    stub(() =>
      geminiText(
        JSON.stringify({
          items: [
            { kind: "copy", name: "", copy: "m1", except: ["e2"], said: "yesterday's breakfast" },
            {
              kind: "food",
              name: "raspberries",
              amount: 1,
              unit: "Cup",
              meal: "breakfast",
              said: " raspberries ",
            },
            { kind: "food", name: "coffee", ref: "u1", time: "8:05" },
          ],
        }),
      ),
    );
    const response = await ramble("gemini-key", body);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      items: [
        {
          ...item,
          kind: "copy",
          name: "",
          ref: null,
          copy: "meal-uuid",
          except: ["blue-uuid"],
          meal: "breakfast",
          said: "yesterday's breakfast",
        },
        {
          ...item,
          kind: "food",
          name: "raspberries",
          amount: { quantity: 1, unit: "cup" },
          ref: null,
          copy: null,
          meal: "breakfast",
          said: "raspberries",
        },
        { ...item, kind: "food", name: "coffee", ref: "coffee-uuid", copy: null, time: "08:05" },
      ],
    });
  });

  test("spoken amounts come back in the units foods are kept in, a count without a word as pieces, and a part left out or added as its share", async () => {
    stub(() =>
      geminiText(
        JSON.stringify({
          items: [
            { kind: "food", name: "orange juice", amount: 200, unit: "ml" },
            { kind: "food", name: "water", amount: 1.5, unit: "liters" },
            { kind: "food", name: "eggs", amount: 2, unit: "egg" },
            { kind: "food", name: "bananas", amount: 2 },
            { kind: "food", name: "whey", amount: 2, unit: "Scoops" },
            { kind: "food", name: "salad", changes: [{ name: "Dressing", part: 0 }, { name: "croutons", part: 1 }] },
          ],
        }),
      ),
    );
    const { items } = await (await ramble("gemini-key", body)).json();
    expect(items.map(({ amount }: RambleItem) => amount && [amount.quantity, amount.unit])).toEqual([
      [200, "mL"], [1500, "mL"], [2, "egg"], [2, "piece"], [2, "scoop"], null,
    ]);
    expect(items[5].changes).toEqual([{ name: "dressing", part: 0 }, { name: "croutons", part: 1 }]);
  });

  test("a copy of no meal, an except outside the copied meal, and a nameless or number-only food are dropped", async () => {
    stub(() =>
      geminiText(
        JSON.stringify({
          items: [
            { kind: "copy", name: "", copy: "" },
            { kind: "copy", name: "", copy: "m1", except: ["u1"] },
            { kind: "food", name: " " },
            { kind: "food", name: "one" },
            { kind: "food", name: "two 3" },
          ],
        }),
      ),
    );
    expect(await (await ramble("gemini-key", body)).json()).toEqual({
      items: [{ ...item, kind: "copy", name: "", ref: null, copy: "meal-uuid", meal: "breakfast" }],
    });
  });

  test("the same food listed twice at one meal and time is one item with the newer details, a food at another meal is not", async () => {
    stub(() =>
      geminiText(
        JSON.stringify({
          items: [
            {
              kind: "food",
              name: "tofu",
              amount: 200,
              unit: "g",
              meal: "dinner",
              said: "200 grams of tofu",
            },
            { kind: "food", name: "rice", amount: 1, unit: "cup", meal: "dinner" },
            {
              kind: "food",
              name: "Tofu",
              amount: 150,
              unit: "g",
              meal: "dinner",
              said: "tofu 150 grams instead",
            },
            { kind: "food", name: "tofu", amount: 100, unit: "g", meal: "lunch" },
          ],
        }),
      ),
    );
    const { items } = await (await ramble("gemini-key", body)).json();
    expect(
      items.map((item: RambleItem) => [
        item.name,
        item.amount?.quantity,
        item.meal,
      ]),
    ).toEqual([
      ["Tofu", 150, "dinner"],
      ["rice", 1, "dinner"],
      ["tofu", 100, "lunch"],
    ]);
  });

  test("a ref to a logged entry whose name lacks a word of the food is dropped, so the food is searched", async () => {
    stub(() =>
      geminiText(
        JSON.stringify({
          items: [
            { kind: "food", name: "apple", ref: "u1" },
            { kind: "food", name: "coffees", ref: "u1" },
            { kind: "food", name: "Starbucks coffee", ref: "u1" },
            { kind: "food", name: "365 nonfat milk", ref: "e2" },
            { kind: "food", name: "Fairlife nonfat milk", ref: "e2" },
          ],
        }),
      ),
    );
    const milk = { id: "milk-uuid", name: "Organic Nonfat Milk By 365", serving: "200 g" };
    const meal = {
      id: "meal-uuid",
      day: "2026-10-27",
      meal: "breakfast",
      entries: [body.meals[0]!.entries[0]!, milk],
    };
    const { items } = await (await ramble("gemini-key", { ...body, meals: [meal] })).json();
    expect(
      items.map((item: { name: string; ref: string | null }) => [item.name, item.ref]),
    ).toEqual([
      ["apple", null],
      ["coffees", "coffee-uuid"],
      ["Starbucks coffee", null],
      ["365 nonfat milk", "milk-uuid"],
      ["Fairlife nonfat milk", null],
    ]);
  });

  test("a change to a food of a copied meal stands in for that entry, relative changes scale its serving", async () => {
    stub(() =>
      geminiText(
        JSON.stringify({
          items: [
            { kind: "copy", copy: "m1", meal: "lunch" },
            { kind: "food", name: "potatoes", ref: "e2", scale: 0.5 },
            { kind: "food", name: "steak", ref: "e1", amount: 200, unit: "g", scale: 0.5 },
            { kind: "food", name: "half a pear", scale: 0.5 },
            { kind: "food", name: "broccoli", ref: "e3", meal: "dinner" },
            { kind: "food", name: "oats", scale: 1, meal: "dinner" },
          ],
        }),
      ),
    );
    const dinner = {
      id: "dinner-uuid",
      day: "2026-10-26",
      meal: "dinner",
      entries: [
        { id: "steak-uuid", name: "Beef, top sirloin, steak", serving: "250 g" },
        { id: "potato-uuid", name: "Potato, baked", serving: "1 medium" },
        { id: "broc-uuid", name: "Broccoli, cooked", serving: "1 cup" },
      ],
    };
    const { items } = await (await ramble("gemini-key", { ...body, meals: [dinner] })).json();
    expect(
      items.map((item: RambleItem) => [
        item.kind,
        item.copy,
        item.except,
        item.ref,
        item.amount?.quantity,
        item.scale,
      ]),
    ).toEqual([
      ["copy", "dinner-uuid", ["potato-uuid", "steak-uuid"], null, undefined, 1],
      ["food", null, [], "potato-uuid", undefined, 0.5],
      // A said amount wins over a scale.
      ["food", null, [], "steak-uuid", 200, 1],
      // A scale with no logged food to scale counts the food.
      ["food", null, [], null, 0.5, 1],
      // The broccoli from that dinner, eaten at dinner, is no change to the lunch.
      ["food", null, [], "broc-uuid", undefined, 1],
      // A scale of 1 is no amount said, so the phone still logs the usual serving.
      ["food", null, [], null, undefined, 1],
    ]);
  });

  test("a said day carries to the items after it, copies included, until another is said", async () => {
    stub(() =>
      geminiText(
        JSON.stringify({
          items: [
            { kind: "food", name: "pizza", day: -1 },
            { kind: "copy", copy: "m1" },
            { kind: "food", name: "beer" },
            { kind: "food", name: "banana", day: 0 },
            { kind: "food", name: "coffee" },
          ],
        }),
      ),
    );
    const { items } = await (await ramble("gemini-key", body)).json();
    expect(items.map((item: { day: number | null }) => item.day)).toEqual([-1, -1, -1, 0, 0]);
  });
});

const supplementLabel = (geminiApiKey: string | null, body: unknown) =>
  agent(geminiApiKey)(
    new Request("http://api.test/api/food-database/supplement-label", {
      method: "POST",
      headers: { authorization: `Bearer ${config.ownerToken}` },
      body: JSON.stringify(body),
    }),
  );

describe("supplement label", () => {
  const front = { image: btoa("front"), mediaType: "image/jpeg" };
  const panel = { image: btoa("panel"), mediaType: "image/jpeg" };

  test("a supplement panel becomes the serving and one component per row, and a blend row keeps no amount", async () => {
    stub(() =>
      geminiText(
        JSON.stringify({
          name: " Immune Defense ",
          brand: "Northwind",
          serving: { quantity: 2, unit: " veggie capsules " },
          components: [
            { name: "Vitamin C", amount: 250, unit: "mg" },
            { name: "Withanolides", amount: null, unit: null },
            { name: " ", amount: 5, unit: "mg" },
          ],
        }),
      ),
    );
    const response = await supplementLabel("gemini-key", { images: [front, panel] });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      name: "Immune Defense",
      brand: "Northwind",
      serving: { quantity: 2, unit: "veggie capsules" },
      components: [{ name: "Vitamin C", amount: 250, unit: "mg" }, { name: "Withanolides" }],
    });
  });
});
