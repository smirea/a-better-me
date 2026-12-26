import { expect, test } from "bun:test";
import {
  checkLabelContradiction, cleanBrand, cleanServingText, inferOffUnit, inferUsdaUnit, isWeighed, mergeNutrition, resolveUnit, type SourceRecord,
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

test("trimming a corporate suffix leaves a complete brand", () => {
  expect(cleanBrand("Peanut Butter & Co., Inc.")).toBe("Peanut Butter & Co.");
  expect(cleanBrand("KETO AND CO LLC")).toBe("Keto and Co");
  expect(cleanBrand("Cookwell & Company")).toBe("Cookwell & Company");
  expect(cleanBrand("Test Foods, Inc.")).toBe("Test Foods");
  expect(cleanBrand("Test Foods LLC")).toBe("Test Foods");
});

test("a five-calorie condiment can round all three macros to zero", () => {
  const mustard = { k: 100, p: 0, f: 0, c: 0, "307": 800 };
  const label = src({ name: "Spicy Brown Mustard", nutrients: mustard, servingQty: 5, servingText: "1 tsp (5g)" });
  expect(mergeNutrition(null, [label]).nutrients).toEqual(mustard);
  expect(checkLabelContradiction({ ...mustard, k: 33 }, "mL", 15)).toBeUndefined();
  for (const grams of [null, 10, 100]) expect(checkLabelContradiction(mustard, "g", grams)).toBeDefined();
});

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

test("a Nutrition Facts heading or footnote is not a household serving", () => {
  for (const text of ["1 f food contributes to a daily diet (170 g)", "37 Per Container (18 g)", "120 calories per (28 g)", "1 , serving size (397 g)"])
    expect(cleanServingText(text, 170, "g")).toBeUndefined();
  expect(cleanServingText("2 COOKIES, PER CONTAINER ABOUT", 30, "g")).toBe("2 COOKIES");
  expect(cleanServingText("1 PACKAGE | SERVING SIZE -", 200, "g")).toBe("1 PACKAGE");
  expect(cleanServingText("Serving size 1 can (224g)", 224, "g")).toBe("1 can (224g)");
  const vegetables = "Serving size 3/4 cup frozen, 1/2 cup prepared";
  expect(cleanServingText(vegetables, 113, "g")).toBe(vegetables);
});

test("solid foods stay in grams even when measured in cups, while liquid drinks and syrups resolve to milliliters", () => {
  // Chobani 40 oz tub: USDA filed "1 cup" with missing raw unit and a weight-only package.
  expect(inferUsdaUnit("", "1 cup", "40 oz/2.5 lbs/1.13 kg", "Yogurt")).toEqual(["g", 0]);
  expect(isWeighed("1 cup", 227, "Greek Yogurt Nonfat Plain", "Chobani", "Yogurt")).toBe(true);
  expect(isWeighed("1/2 cup (122 g)", 122, "Chick Peas Garbanzos", "Goya", "Canned Vegetables")).toBe(true);
  const check = (expected: "g" | "mL", options: Parameters<typeof resolveUnit>[0]) => expect(resolveUnit(options), options.name).toBe(expected);
  check("g", { source: "off", rawUnit: "g", serv: null, servText: "", qty: "1 oz", name: "Organic Smoothie Melts", brand: "Amara", cats: "", nutrients: {} });
  check("g", { source: "usda", rawUnit: "g", serv: 140, servText: "3/4 cup", qty: "16 oz/453 g", name: "Strawberries", brand: "Pardes Farms", cats: "Frozen Fruit & Fruit Juice Concentrates", nutrients: { c: 8.57 } });
  check("g", { source: "usda", rawUnit: "g", serv: 3, servText: "1 packet, makes 8 fl oz", name: "Iced Tea", brand: "Mix", cats: "Tea Bags", nutrients: {} });
  check("mL", { source: "usda", rawUnit: "g", serv: 240, servText: "1 cup", qty: "96 fl oz/2.8 L", name: "Oat Milk", brand: "Oatly", cats: "Plant Based Milk", nutrients: { k: 46 } });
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

test("cross-source carb repair never overwrites USDA or borrows carbs across different formulations", () => {
  // Bob's Red Mill Almond Flour: OFF has higher fat (42.9 vs 35.7) and fiber (14.3 vs 7.1), so USDA's 35.7 g carbs must not be stitched onto OFF.
  const almondFlour = mergeNutrition(
    src({
      source: "off", date: "2026-03-25", servingQty: 14, servingText: "2 tbsp (14 g)",
      name: "Super-Fine Almond Flour", brand: "Bob's Red Mill", modifiedBy: "new-nutrition-bot",
      nutrients: { k: 571, p: 28.6, f: 42.9, c: 21.4, "269": 7.14, "291": 14.3, "307": 0, "606": 0 },
    }),
    [src({
      source: "usda", date: "2017-09-26", servingQty: 14, servingText: "2 Tbsp",
      name: "SUPER-FINE ALMOND FLOUR FROM BLANCHED WHOLE ALMONDS", brand: "Bob's Red Mill",
      nutrients: { k: 571, p: 28.57, f: 35.71, c: 35.71, "269": 7.14, "291": 7.1, "307": 0, "606": 0 },
    })],
  );
  expect(almondFlour.primarySource).toBe("off");
  expect(almondFlour.nutrients.c).toBe(21.4);
  expect((almondFlour.nutrients.p ?? 0) + (almondFlour.nutrients.f ?? 0) + (almondFlour.nutrients.c ?? 0)).toBeLessThan(100);

  // SunButter Chocolate: manufacturer USDA reports total carbs (25 g) and must never borrow higher carbs from a different OFF formula.
  const sunButter = mergeNutrition(
    src({
      source: "off", date: "2021-07-10", servingQty: 32, servingText: "1 serving (32 g)",
      name: "Sunflower Seed Butter Chocolate", brand: "SunButter", modifiedBy: "sara11",
      nutrients: { k: 625, p: 18.75, f: 46.875, c: 31.25, "269": 18.75, "291": 9.375, "307": 281.25 },
    }),
    [src({
      source: "usda", date: "2021-10-11", servingQty: 32, servingText: "2 Tbsp",
      name: "CHOCOLATE SUNFLOWER BUTTER, CHOCOLATE", brand: "SunButter",
      nutrients: { k: 656, p: 18.75, f: 56.25, c: 25, "269": 12.5, "291": 6.2, "307": 281 },
    })],
  );
  expect(sunButter.primarySource).toBe("usda");
  expect(sunButter.nutrients.c).toBe(25);
  expect((sunButter.nutrients.p ?? 0) + (sunButter.nutrients.f ?? 0) + (sunButter.nutrients.c ?? 0)).toBeLessThanOrEqual(100);

  // Genuine EU/net-carb OFF entry matching USDA on calories, protein, fat, and fiber still reconciles to total carbs.
  const allBran = mergeNutrition(
    src({
      source: "off", date: "2026-03-04", servingQty: 41, servingText: "3/4 cup (41 g)",
      name: "All-Bran Original", brand: "Kellogg's", modifiedBy: "pantaoapp",
      nutrients: { k: 292.683, p: 12.195, f: 4.878, c: 48.78, "269": 21.951, "291": 29.268 },
    }),
    [src({
      source: "usda", date: "2023-06-23", servingQty: 41, servingText: "3/4 cup",
      name: "ALL-BRAN ORIGINAL", brand: "Kellogg's",
      nutrients: { k: 293, p: 12.2, f: 4.88, c: 78.05, "269": 21.95, "291": 29.3 },
    })],
  );
  expect(allBran.primarySource).toBe("usda");
  expect(allBran.nutrients.c).toBe(78.05);
});

test("macros-per-serving rescaling requires scaled macros to match calories and leaves net-carb fiber labels for carb repair", () => {
  // Lay's Classic (CA): k=400 is far below rescaled 564 kcal (6P/36F/54C, only 4 g fiber), so rescaling must not emit a 400 kcal label.
  const lays = mergeNutrition(src({
    source: "off", date: "2026-04-01", servingQty: 50, servingText: "1 serving (50 g)",
    name: "Classic", brand: "Lay's", ingredients: "Potatoes, vegetable oil, salt.",
    nutrients: { k: 400, p: 3, f: 18, c: 27, "269": 1, "291": 2, "307": 250, "606": 2 },
  }), []);
  expect(lays.primarySource).toBe("none");
  expect(lays.nutrients).toEqual({});

  // ChocZero Maple Pecan Syrup: c=5 is per-100 net carbs beside fiber=70, not per-20g macros; total carbs recover to 75 and fiber stays 70.
  const syrup = mergeNutrition(src({
    source: "off", date: "2022-03-23", servingQty: 20, servingText: "1 tbsp (20g)",
    name: "Maple pecan flavored syrup", brand: "ChocZero",
    ingredients: "Non-GMO resistant dextrin, maple flavor, pecan flavor, caramel color, monk fruit extract.",
    nutrients: { k: 175, p: 0, f: 0, c: 5, "269": 0, "291": 70, "307": 0, "606": 0 },
  }), []);
  expect(syrup.primarySource).toBe("off");
  expect(syrup.macrosRescaled).toBe(false);
  expect(syrup.nutrients.c).toBe(75);
  expect(syrup.nutrients["291"]).toBe(70);

  // Genuine per-serving macros beside matching per-100 calories still rescale cleanly (including sub-1g printed protein).
  const goodChips = mergeNutrition(src({
    source: "off", date: "2026-04-01", servingQty: 50, servingText: "1 serving (50 g)",
    name: "Original Recipe", brand: "Lay's", ingredients: "Potatoes, vegetable oil, salt.",
    nutrients: { k: 540, p: 6, f: 16, c: 29, "269": 4, "291": 6, "307": 250 },
  }), []);
  expect(goodChips.primarySource).toBe("off");
  expect(goodChips.macrosRescaled).toBe(true);
  expect(goodChips.nutrients.c).toBe(58);
  expect(goodChips.nutrients.f).toBe(32);

  const molasses = mergeNutrition(src({
    source: "off", date: "2025-01-01", servingQty: 20, servingText: "1 tbsp (20 g)",
    name: "Fancy Molasses", brand: "Crosby's", ingredients: "Molasses.",
    nutrients: { k: 300, p: 0.2, f: 0, c: 15, "269": 13, "291": 0, "307": 0 },
  }), []);
  expect(molasses.primarySource).toBe("off");
  expect(molasses.macrosRescaled).toBe(true);
  expect(molasses.nutrients.k).toBe(300);
  expect(molasses.nutrients.c).toBe(75);

  // A small-serving record rejected from rescaling is not misread as kJ-as-kcal and divided by 4.184.
  const riceCrisps = mergeNutrition(src({
    source: "off", date: "2025-01-01", servingQty: 15, servingText: "15 g",
    name: "Crispy Minis Sour Cream & Onion Rice Crisps", brand: "Quaker", ingredients: "Whole grain brown rice.",
    nutrients: { k: 280, p: 1, f: 2.5, c: 11, "269": 1, "291": 1, "307": 125 },
  }), []);
  expect(riceCrisps.primarySource).toBe("none");
  expect(riceCrisps.nutrients).toEqual({});
});

test("fiber exceeding carbs drops invalid fiber instead of doubling carbs when calories already sit below available-carb energy", () => {
  // Protein Pints Coffee (90 g): 4p+9f+4c is 171 kcal > k=133, so c=16.7 already includes low-cal carbs and fiber=18.6 must not be added.
  const proteinPints = mergeNutrition(src({
    source: "off", date: "2026-05-05", servingQty: 90, servingText: "1 serving (90 g)",
    name: "Coffee", brand: "Protein Pints",
    ingredients: "Milk, cream, allulose, whey protein isolate, tapioca syrup, egg yolk, coffee, guar gum, salt, monk fruit.",
    nutrients: { k: 133.333, p: 11.111, f: 6.667, c: 16.667, "269": 3.667, "291": 18.556, "307": 63, "606": 4.444 },
  }), []);
  expect(proteinPints.primarySource).toBe("off");
  expect(Math.round((proteinPints.nutrients.c! * 90) / 100)).toBe(15);
  expect(proteinPints.nutrients["291"]).toBeUndefined();

  // N!CK'S Cheesecake Brownie (97 g): 4p+9f+4c is 186 kcal > k=124, so c=23.7 must stay 23 g/serving instead of doubling to 47 g.
  const nicks = mergeNutrition(src({
    source: "off", date: "2023-02-28", servingQty: 97, servingText: "1 serving (97 g)",
    name: "cheesecake brownie flavor", brand: "N!CK'S",
    nutrients: { k: 123.711, p: 4.124, f: 8.247, c: 23.711, "269": 1.031, "291": 24.742, "307": 154.639, "606": 6.186 },
  }), []);
  expect(nicks.primarySource).toBe("off");
  expect(Math.round((nicks.nutrients.c! * 97) / 100)).toBe(23);
  expect(nicks.nutrients["291"]).toBeUndefined();

  // Genuine net-carb entry (Hero Classic Plain Bagels: 5 g net carb, 21 g fiber, 130 kcal per 75 g) still adds fiber to recover total carbs.
  const bagel = mergeNutrition(src({
    source: "off", date: "2025-05-01", servingQty: 75, servingText: "1 bagel (75 g)",
    name: "Hero Classic Plain Bagels", brand: "Hero",
    nutrients: { k: 173.333, p: 25.333, f: 5.333, c: 6.667, "269": 0, "291": 28, "307": 373 },
  }), []);
  expect(bagel.primarySource).toBe("off");
  expect(Math.round((bagel.nutrients.c! * 75) / 100)).toBe(26);
  expect(bagel.nutrients["291"]).toBe(28);
});

test("high-calorie contradiction checks do not add extra fiber calories on top of total carbohydrates", () => {
  // Price Rite Stuffing Mix: 4p+9f+4c = 421 kcal/100g, so 643 kcal/100g must be rejected even when fiber is 75 g.
  const stuffing = { k: 642.857, p: 14.286, f: 7.143, c: 75, "269": 7.143, "291": 75, "307": 1714.29, "606": 7.143 };
  expect(checkLabelContradiction(stuffing, "g", null, "Stuffing mix")).toBeDefined();
  const merged = mergeNutrition(src({
    source: "off", date: "2022-12-20", servingQty: null, servingText: undefined,
    name: "Stuffing mix", brand: "Price Rite", nutrients: stuffing,
  }), []);
  expect(merged.primarySource).toBe("none");
  expect(merged.nutrients).toEqual({});
});

test("flavor and brand words don't turn canned drinks into 12 ounces of solids", () => {
  const unit = (name: string, brand = "Maker", servText = "1 can (340.194 g)") => resolveUnit({
    source: "off", rawUnit: "g", name, brand, cats: "", serv: 340.194, servText, nutrients: { k: 24 },
  });
  for (const name of ["Protein Soda Cotton Candy", "Pumpkin Spice Coffee", "Hemp THC Infused Soda", "Collagen Water Blueberry Mint"])
    expect(unit(name), name).toBe("mL");
  expect(unit("Orange Protein Drink", "Beyond Meat")).toBe("mL");
  for (const name of ["Ground Coffee", "Baking Soda", "Tuna in Water", "Protein Drink Powder", "Coffee Candy"])
    expect(unit(name), name).toBe("g");
});

test("a beer's untrustworthy alcohol value cannot contribute more energy than the whole drink", () => {
  const beer = (ethanol: number, k = 42) => mergeNutrition(src({
    source: "off", name: "Lager Beer", brand: "Brewer", ingredients: "", perUnit: "mL", servingQty: 355,
    servingText: "1 bottle", nutrients: { k, f: 0, p: 0.4, c: 3, "221": ethanol },
  }), []).nutrients;
  expect(beer(10.1781)).toEqual({ k: 42, f: 0, p: 0.4, c: 3 });
  expect(beer(3.945)["221"]).toBe(3.945);
  expect(beer(3.945, 0).k).toBeUndefined();
});
