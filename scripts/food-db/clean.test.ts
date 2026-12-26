import { expect, test } from "bun:test";
import {
  cleanServingText, inferOffUnit, inferUsdaUnit, isWeighed, mergeNutrition, resolveUnit, type SourceRecord,
} from "./clean";

function src(overrides: Partial<SourceRecord> = {}): SourceRecord {
  return {
    source: "usda",
    date: "2024-01-01",
    perUnit: "g",
    servingQty: 30,
    servingText: "1 serving (30g)",
    nutrients: { k: 400, p: 10, f: 12, c: 63, "269": 10, "291": 5, "307": 200, "606": 2 },
    name: "Oat Granola",
    brand: "Acme",
    ingredients: "Oats, honey",
    categories: "",
    ...overrides,
  };
}

test("a printed single-serving size fixes a wrong numeric serving and rescales nutrients derived from it", () => {
  // Quaker Instant Oatmeal: calories (160) filed into serving_size while household serving prints 1 packet (43g).
  const quaker = mergeNutrition(
    src({
      source: "off", date: "2025-11-01", servingQty: 43, servingText: "1 packet (43 g)",
      name: "Instant Oatmeal Maple & Brown Sugar", brand: "Quaker",
      nutrients: { k: 372.093, p: 9.302, f: 4.651, c: 76.744, "255": 10, "307": 604.65 },
    }),
    [src({
      source: "usda", date: "2023-05-23", servingQty: 160, servingText: "1 packet (43g)",
      name: "INSTANT OATMEAL MAPLE & BROWN SUGAR", brand: "Quaker",
      nutrients: { k: 100, p: 2.5, f: 1.25, c: 20.62, "269": 7.5, "291": 1.9, "307": 162, "301": 62, "303": 2.25 },
    })],
  );
  expect(quaker.servingQty).toBe(43);
  expect(Math.round((quaker.nutrients.k! * 43) / 100)).toBe(160);
  expect(Math.round((quaker.nutrients.p! * 43) / 100)).toBe(4);
  expect(Math.round((quaker.nutrients.c! * 43) / 100)).toBe(33);

  // Bag weight (340 g) filed into serving_size while servingText prints 1/4 cup (28g).
  const cheese = mergeNutrition(null, [src({
    servingQty: 340, servingText: "1/4 cup (28g)", name: "Shredded Mozzarella Cheese",
    nutrients: { k: 24, p: 2.06, f: 1.76, c: 0, "307": 56 },
  })]);
  expect(cheese.servingQty).toBe(28);
  expect(Math.round((cheese.nutrients.k! * 28) / 100)).toBe(82);
  expect(Math.round((cheese.nutrients.p! * 28) / 100)).toBe(7);

  // Half-serving volume (15 mL) filed beside 2 Tbsp. (30mL).
  const halfHalf = mergeNutrition(null, [src({
    perUnit: "mL", servingQty: 15, servingText: "2 Tbsp. (30mL)", name: "Half and Half",
    nutrients: { k: 267, p: 6.67, f: 20, c: 6.67, "307": 100 },
  })]);
  expect(halfHalf.servingQty).toBe(30);
  expect(Math.round((halfHalf.nutrients.k! * 30) / 100)).toBe(40);
  expect(Math.round((halfHalf.nutrients.f! * 30) / 100)).toBe(3);

  // Valid per-100 density with an inflated serving updates servingQty alone without breaking density.
  const candy = mergeNutrition(null, [src({
    servingQty: 99, servingText: "12 pieces (40g)", name: "Sour Candy",
    nutrients: { k: 375, p: 0, f: 0, c: 92.5, "269": 67.5, "307": 62.5 },
  })]);
  expect(candy.servingQty).toBe(40);
  expect(candy.nutrients.k).toBe(375);

  // Typoed parenthesized weight, multi-item divisor, and prepared strings are never rewritten.
  const marinara = mergeNutrition(null, [src({
    servingQty: 113, servingText: "1/2 Cup (13g)", name: "Marinara Sauce",
    nutrients: { k: 44, p: 1.77, f: 1.77, c: 5.31, "307": 398 },
  })]);
  expect(marinara.servingQty).toBe(113);
  expect(marinara.nutrients.k).toBe(44);

  const sandwiches = mergeNutrition(null, [src({
    servingQty: 120, servingText: "2 sandwiches (241g)", name: "Breakfast Sandwich",
    nutrients: { k: 250, p: 12.5, f: 10, c: 27.5 },
  })]);
  expect(sandwiches.servingQty).toBe(120);

  const tea = mergeNutrition(null, [src({
    servingQty: 2, servingText: "1 tea bag makes 240 mL (240 mL)", name: "Green Tea Bags",
    nutrients: { k: 0, p: 0, f: 0, c: 0 },
  })]);
  expect(tea.servingQty).toBe(2);
});

test("a beverage serving entered in avoirdupois ounces is converted to fluid milliliters without changing per-can nutrition", () => {
  const soda = mergeNutrition(src({
    source: "off", perUnit: "mL", servingQty: 340.194, servingText: "1 can (340.194 g)",
    name: "Classic Grape", brand: "Olipop",
    nutrients: { k: 11.758, p: 0, f: 0, c: 3.82135, "269": 1.46975, "291": 1.7637, "307": 8.8185 },
  }), []);
  expect(soda.servingQty).toBe(355);
  expect(Math.round((soda.nutrients.k! * 355) / 100)).toBe(40);
  expect(Math.round((soda.nutrients.c! * 355) / 100)).toBe(13);
  expect(Math.round((soda.nutrients["307"]! * 355) / 100)).toBe(30);
  expect(cleanServingText(soda.servingText, soda.servingQty, "mL")).toBe("1 can");

  const juice = mergeNutrition(src({
    source: "off", perUnit: "mL", servingQty: 226.796, servingText: "8 fl oz (226.8 g)",
    name: "Almond Milk", brand: "Califia Farms",
    nutrients: { k: 22.0462, p: 0.4409, f: 1.5432, c: 0.4409 },
  }), []);
  expect(juice.servingQty).toBe(240);
  expect(Math.round((juice.nutrients.k! * 240) / 100)).toBe(50);
  expect(cleanServingText(juice.servingText, juice.servingQty, "mL")).toBe("8 fl oz");
});

test("solid foods stay in grams even when measured in cups, while liquid drinks and syrups resolve to milliliters", () => {
  // Chobani 40 oz tub: USDA filed "1 cup" with missing raw unit and a weight-only package.
  expect(inferUsdaUnit("", "1 cup", "40 oz/2.5 lbs/1.13 kg", "Yogurt")).toEqual(["g", 0]);
  expect(isWeighed("1 cup", 227, "Greek Yogurt Nonfat Plain", "Chobani", "Yogurt")).toBe(true);
  expect(isWeighed("1/2 cup (122 g)", 122, "Chick Peas Garbanzos", "Goya", "Canned Vegetables")).toBe(true);
  const check = (expected: "g" | "mL", options: Parameters<typeof resolveUnit>[0]) => expect(resolveUnit(options), options.name).toBe(expected);
  check("g", { source: "usda", rawUnit: "mL", serv: 227, servText: "1 cup", name: "GREEK YOGURT NONFAT PLAIN", brand: "Chobani", cats: "Yogurt", nutrients: { k: 53 } });
  check("g", { source: "usda", rawUnit: "g", serv: 14, servText: "1 Tbsp", name: "REAL MAYONNAISE", brand: "Chosen Foods", cats: "Salad Dressing & Mayonnaise", nutrients: { k: 714 } });
  check("g", { source: "off", serv: 14, servText: "1 tbsp", qty: "15 oz", name: "Butter with Canola Oil", brand: "Land O'Lakes", cats: "", nutrients: { k: 714 } });
  check("g", { source: "off", serv: 56.7, servText: "56.7g", qty: "", name: "Sweet Lebanon Bologna", brand: "Seltzer's", cats: "", nutrients: { k: 196 } });
  check("g", { source: "off", serv: null, servText: "", qty: "16 oz", name: "Baking Soda", brand: "Arm & Hammer", cats: "", nutrients: { k: 0 } });
  check("mL", { source: "off", serv: 240, servText: "1 portion (1 cup)", qty: "64 fl oz", name: "4 Ingredient Oat Milk", brand: "Oatly", cats: "en:beverages,en:cereals-and-potatoes,en:oat-based-drinks", nutrients: { k: 33 } });
  check("mL", { source: "off", serv: 296, servText: "1 bottle (296 g)", qty: "", name: "Cherry Vanilla Protein Drink", brand: "Chobani", cats: "en:yogurts,en:dairy-drinks", nutrients: { k: 57 } });
  check("mL", { source: "off", serv: 340.194, servText: "1 can (340.194 g)", qty: "12 fl oz", name: "Clear Protein Drink Mango Peach", brand: "Protein Pop Plus", cats: "", nutrients: { k: 38.2 } });
  check("mL", { source: "off", serv: 340.194, servText: "12 oz (340.194 g)", qty: "", name: "Pineapple Salt", brand: "LMNT Sparkling", cats: "", nutrients: { k: 1.5 } });
  check("mL", { source: "usda", rawUnit: "mL", serv: 30, servText: "2 Tablespoon (30mL)", name: "BUTTER RICH SYRUP", brand: "Pearl Milling", cats: "Syrups & Molasses", nutrients: { k: 333 } });
  check("mL", { source: "usda", rawUnit: "mL", serv: 330, servText: "1 Shake", name: "CHOCOLATE PEANUT BUTTER PROTEIN SHAKE", brand: "Premier Protein", cats: "Nutritional Drinks", nutrients: { k: 48 } });
  check("mL", { source: "usda", rawUnit: "g", serv: 360, servText: "12 fl oz (360mL)", name: "Cold Brew Coffee", brand: "SToK", cats: "Coffee", nutrients: { k: 19 } });
  check("mL", { source: "usda", rawUnit: "mL", serv: 240, servText: "8 fl oz", name: "100% APPLE JUICE FROM CONCENTRATE", brand: "Mott's", cats: "Fruit Juices", nutrients: { k: 50 } });
  check("mL", { source: "off", serv: 340.194, servText: "1 portion (340.194 g)", qty: "", name: "Cherry Float", brand: "Coca-Cola", cats: "", nutrients: { k: 15000 } });
  expect(inferOffUnit("1 serving (250 g)", "1.75 L", "en:beverages,en:cereals-and-potatoes,en:oat-based-drinks", "Oat Original")).toBe("g");
});

test("implausible sodium on ready-to-drink beverages and non-seasoning solids is removed while salty condiments and seasonings keep theirs", () => {
  for (const [name, value] of [["Coke Zero", 6000], ["Diet Pepsi", 6000], ["Purified Water", 768]] as const) {
    const drink = src({ source: "off", name, perUnit: "mL", servingQty: null, servingText: undefined, nutrients: { k: 0, "307": value } });
    expect(mergeNutrition(drink, []).nutrients["307"]).toBeUndefined();
  }

  // Legitimate salty liquids, electrolyte drinks, and baking powder keep sodium.
  const soy = mergeNutrition(src({
    source: "usda", perUnit: "mL", servingQty: 15, servingText: "1 Tbsp",
    name: "Soy Sauce", brand: "Kikkoman", nutrients: { k: 67, p: 6.7, f: 0, c: 6.7, "307": 6000 },
  }), []);
  expect(soy.nutrients["307"]).toBe(6000);

  const mayo = mergeNutrition(src({
    source: "off", perUnit: "mL", servingQty: null, servingText: undefined,
    name: "Avocado Oil Mayo", brand: "Primal Kitchen", nutrients: { k: 714, p: 0, f: 78.6, c: 0, "307": 607 },
  }), []);
  expect(mayo.nutrients["307"]).toBe(607);

  const lmnt = mergeNutrition(src({
    source: "off", perUnit: "mL", servingQty: 355, servingText: "1 can",
    name: "Sparkling Electrolyte Drink", brand: "LMNT", nutrients: { k: 1.4, p: 0, f: 0, c: 0.3, "307": 141 },
  }), []);
  expect(lmnt.nutrients["307"]).toBe(141);

  const bakingPowder = mergeNutrition(src({
    source: "usda", perUnit: "g", servingQty: 0.6, servingText: "1/8 tsp",
    name: "Baking Powder", brand: "Argo", nutrients: { k: 0, p: 0, f: 0, c: 0, "307": 15833 },
  }), []);
  expect(bakingPowder.nutrients["307"]).toBe(15833);
});

test("impossible sub-nutrients, exponent glitches and app-guessed micronutrients are stripped without harming fortified labels", () => {
  // OFF row imputed by an app without 255/209: >=3 non-panel micros below 1% DV per serving + impossible fatty acids + tiny sodium glitch.
  const guessed = mergeNutrition(src({
    source: "off", servingQty: 170, servingText: "3/4 cup (170g)",
    name: "Total 0% Milkfat", brand: "Fage",
    nutrients: {
      k: 53, p: 10.59, f: 0, c: 2.94, "269": 2.94, "539": 5.5, "307": 3.8e-8,
      "312": 0.004, "315": 0.008, "404": 0.005, "430": 0.2, "901": 0.12, "902": 0.08,
    },
  }), []);
  expect(guessed.nutrients["307"]).toBeUndefined();
  expect(guessed.nutrients["539"]).toBeUndefined();
  expect(guessed.nutrients["901"]).toBeUndefined();
  expect(guessed.nutrients["312"]).toBeUndefined();
  expect(guessed.nutrients["404"]).toBeUndefined();

  // Enriched cereal with real >=1% DV vitamins keeps its fortified micronutrients.
  const cereal = mergeNutrition(src({
    source: "off", servingQty: 40, servingText: "1 cup (40g)",
    name: "Enriched Oat Cereal", brand: "Acme",
    nutrients: { k: 375, p: 10, f: 5, c: 75, "404": 0.9, "405": 0.9, "406": 12, "417": 300 },
  }), []);
  expect(cereal.nutrients["404"]).toBe(0.9);
  expect(cereal.nutrients["417"]).toBe(300);

  // Butter with app-guessed fiber and sugar on 0 g carbs stays 0 g carbs instead of absorbing fiber into carbs.
  const butter = mergeNutrition(src({
    source: "off", servingQty: 14, servingText: "1 tbsp (14g)",
    name: "Pure Irish Butter", brand: "Kerrygold",
    nutrients: { k: 714, p: 0, f: 78.57, c: 0, "291": 2.86, "269": 7.29, "307": 714 },
  }), []);
  expect(butter.nutrients.c).toBe(0);
  expect(butter.nutrients["291"]).toBeUndefined();
  expect(butter.nutrients["269"]).toBeUndefined();

  // Cross-source backfill never adds added sugar exceeding total sugar from the secondary source.
  const pie = mergeNutrition(
    src({ source: "off", date: "2024-01-01", servingQty: 38, nutrients: { k: 421, p: 5.3, f: 15.8, c: 68.4, "269": 34.2, "539": 34.2 } }),
    [src({ source: "usda", date: "2024-06-01", servingQty: 38, nutrients: { k: 421, p: 5.3, f: 15.8, c: 68.4, "269": 31.58, "307": 368 } })],
  );
  expect(pie.primarySource).toBe("usda");
  expect(pie.nutrients["539"]).toBeUndefined();
});

test("a stripped or incomplete USDA revision does not beat a complete older one, and a newer valid revision is never replaced by a contradictory older one", () => {
  // Fage Total 0%: newest 2026-04-23 import has wrong 180g serving, blank servingText, missing fat and all panel micros.
  const fage = mergeNutrition(
    src({
      source: "off", date: "2026-11-15", servingQty: 170, servingText: "170 g",
      name: "Total 0% Milkfat", brand: "Fage",
      nutrients: {
        k: 52.94, p: 10.59, f: 0, c: 2.94, "269": 2.94, "539": 2.65,
        "312": 0.004, "315": 0.008, "404": 0.005, "901": 0.1,
      },
    }),
    [
      src({
        source: "usda", date: "2026-04-23", servingQty: 180, servingText: undefined,
        name: "Fage Total 0% Plain Greek Yogurt - 32oz", brand: "Fage",
        nutrients: { k: 50, p: 10, c: 2.78, "269": 2.78, "291": 0, "307": 36 },
      }),
      src({
        source: "usda", date: "2023-06-23", servingQty: 170, servingText: "3/4 cup (170g)",
        name: "TOTAL 0% MILKFAT", brand: "Fage",
        nutrients: { k: 53, p: 10.59, f: 0, c: 2.94, "269": 2.94, "539": 0, "301": 112, "303": 0, "306": 153, "307": 38, "328": 0, "601": 3, "606": 0, "693": 0 },
      }),
    ],
  );
  expect(fage.primarySource).toBe("usda");
  expect(fage.date).toBe("2023-06-23");
  expect(fage.servingQty).toBe(170);
  expect(fage.servingText).toBe("3/4 cup (170g)");
  expect(fage.nutrients.f).toBe(0);
  expect(fage.nutrients["539"]).toBe(0);
  expect(fage.nutrients["901"]).toBeUndefined();
  expect(fage.nutrients["312"]).toBeUndefined();

  // An intervening revision that lists only one macro cannot supply the missing protein.
  const mayo = mergeNutrition(null, [
    src({ date: "2026-04-23", servingQty: 15, servingText: undefined, nutrients: { k: 400, f: 40, c: 6.67, "307": 830 } }),
    src({ date: "2022-04-26", servingQty: 15, servingText: "1 Tbsp", nutrients: { p: 0, "693": 0 } }),
    src({ date: "2020-11-19", servingQty: 14, servingText: "1 Tbsp", nutrients: { k: 429, p: 0, f: 42.86, c: 7.14, "307": 893, "601": 36, "693": 0 } }),
  ]);
  expect(mayo.date).toBe("2020-11-19");
  expect(mayo.servingQty).toBe(14);
  expect(mayo.nutrients["307"]).toBe(893);

  // Newer valid 3-macro pickle revision is never replaced by a corrupted older 4-macro revision with wild calories.
  const pickles = mergeNutrition(null, [
    src({ date: "2023-01-26", servingQty: 28, servingText: "1 oz", name: "Kosher Dill Spears", nutrients: { k: 18, p: 0, f: 0, "307": 929 } }),
    src({ date: "2022-12-22", servingQty: 28, servingText: "1 oz", name: "Kosher Dill Spears", nutrients: { k: 429, p: 0, f: 0, c: 103.57, "269": 100, "307": 929 } }),
  ]);
  expect(pickles.date).toBe("2023-01-26");
  expect(pickles.nutrients.k).toBe(18);
});

test("a small serving typed as per 100 g is detected against the clean source without inflating valid records", () => {
  // Bob's Red Mill Coconut: OFF typed the 15 g serving into per-100 g.
  const coconut = mergeNutrition(
    src({
      source: "off", date: "2026-05-01", servingQty: 15, servingText: "3 tbsp (15 g)",
      name: "Shredded Coconut Unsweetened", brand: "Bob's Red Mill",
      nutrients: { k: 110, p: 1, f: 10, c: 4, "269": 1, "291": 4, "307": 5000 },
    }),
    [src({
      source: "usda", date: "2023-07-18", servingQty: 15, servingText: "3 Tbsp",
      name: "SHREDDED COCONUT UNSWEETENED", brand: "Bob's Red Mill",
      nutrients: { k: 733, p: 6.67, f: 66.67, c: 26.67, "269": 6.67, "291": 26.7, "307": 33 },
    })],
  );
  expect(coconut.primarySource).toBe("usda");
  expect(coconut.nutrients.k).toBe(733);
  expect(coconut.nutrients["307"]).toBe(33);

  // Mixed-label OFF (per-bar 65 g macros beside per-100 g sugar) does not beat clean USDA.
  const bar = mergeNutrition(
    src({
      source: "off", date: "2026-12-06", servingQty: 65, servingText: "1 bar (65 g)",
      name: "Perfect Bar", brand: "Perfect Bar",
      nutrients: { k: 330, p: 15, f: 20, c: 24, "269": 27.69, "291": 6.15, "307": 161.5, "606": 6.15 },
    }),
    [src({
      source: "usda", date: "2023-10-16", servingQty: 65, servingText: "1 Bar",
      name: "DARK CHOCOLATE CHIP PEANUT BUTTER PROTEIN BAR", brand: "Perfect Bar",
      nutrients: { k: 508, p: 23.08, f: 30.77, c: 36.92, "269": 27.69, "291": 6.2, "307": 162, "606": 6.15 },
    })],
  );
  expect(bar.primarySource).toBe("usda");
  expect(bar.nutrients.k).toBe(508);
  expect(Math.round(bar.other!.nutrients.k!)).toBe(508);

  // Valid USDA eggs at 50 g are never doubled to match a 2x app-guessed OFF row.
  const eggs = mergeNutrition(
    src({
      source: "off", date: "2026-03-24", servingQty: 50, servingText: "50g", modifiedBy: "roboto-app",
      name: "Local Farm Eggs", brand: "Culinaria",
      nutrients: { k: 274, p: 24, f: 18, c: 4, "255": 76.3, "601": 852 },
    }),
    [src({
      source: "usda", date: "2017-07-14", servingQty: 50, servingText: "1 EGG",
      name: "LOCAL FARM EGGS", brand: "Culinaria",
      nutrients: { k: 140, p: 12, f: 9, c: 2, "307": 130, "601": 426 },
    })],
  );
  expect(eggs.primarySource).toBe("usda");
  expect(eggs.nutrients.k).toBe(140);
});

test("an older, more detailed panel cannot replace a different formulation or change its unit", () => {
  const reformulated = src({ date: "2026-04-23", servingText: undefined, nutrients: { k: 290, f: 6, p: 20, c: 38 } });
  const old = src({ date: "2022-12-01", nutrients: { k: 400, p: 10, f: 12, c: 63, "301": 123 } });
  expect(mergeNutrition(null, [reformulated, old]).nutrients).toEqual(reformulated.nutrients);
  const volume = src({ source: "off", perUnit: "mL", servingQty: 15, servingText: "1 tbsp", nutrients: { k: 290, f: 6, p: 20, c: 38, "301": 151 } });
  const weight = { ...reformulated, servingQty: null };
  const chosen = mergeNutrition(volume, [weight]);
  expect(chosen.primarySource).toBe("usda");
  expect(chosen.servingQty).toBeNull();
  expect(chosen.nutrients["301"]).toBeUndefined();
});
