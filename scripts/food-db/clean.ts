import { contradiction } from "../../server/src/food/label";
import type { Serving } from "../../server/src/food/sizes";
import { stem, words } from "../../server/src/food/words";
import { scaled, type Nutrients } from "../../shared/food/nutrients";
import { tidy } from "./lib";

export type DropReason = "not_us" | "invalid_barcode" | "store_packed" | "no_usable_name" | "no_numbers_and_no_ingredients" | "supplement" | "non_food" | "stale" | "discontinued" | "reading_foreign" | "reading_notfood";
export type SourceRecord = { source: "off" | "usda"; date: string; perUnit: "g" | "mL"; servingQty: number | null; servingText?: string; nutrients: Nutrients; name: string; brand?: string; ingredients: string; categories?: string; modifiedBy?: string; isStaleUsdaCopy?: boolean };
export type MergedNutrition = { perUnit: "g" | "mL"; servingQty: number | null; servingText?: string; nutrients: Nutrients; primarySource: "off" | "usda" | "none"; date: string; macrosRescaled?: boolean; other?: { nutrients: Nutrients; perUnit: "g" | "mL"; servingQty: number | null; servingText?: string; source: "open_food_facts" | "usda" } };

const TRACE_MIN = ["303", "309", "312", "315"] as const;
const MACRO_MIN = ["301", "304", "305", "306", "307"] as const;
/** US Nutrition Facts Panel nutrients + verified label additives (polyols/allulose/alcohol/caffeine); non-panel micros on OFF rows carrying `255`/`209` are calorie-app guesses. */
const PANEL_OR_ADDITIVE = new Set(["k", "p", "f", "c", "606", "693", "601", "307", "291", "269", "539", "328", "301", "303", "306", "sa", "er", "xy", "ma", "so", "au", "221", "262"]);
const DV: Record<string, number> = {
  "301": 1300, "303": 18, "304": 420, "305": 1250, "306": 4700, "309": 11, "312": 0.9, "315": 2.3, "317": 55,
  "320": 900, "323": 15, "328": 20, "401": 90, "404": 1.2, "405": 1.3, "406": 16, "410": 5, "415": 1.7, "417": 400,
  "418": 2.4, "421": 550, "430": 120, "601": 300,
};
/**
 * The most a serving of any food or fortified drink holds, in the registry's units. Contributors mix up mg, mcg, IU, and
 * percent, which gave a serving of pretzels 15,000 days of vitamin K and Propel water 4,167% DV of B12.
 */
const MOST_PER_SERVING: Record<string, number> = {
  "301": 2000, "303": 36, "304": 840, "305": 2500, "306": 3500, "309": 40, "312": 4.5, "315": 8, "317": 275,
  "262": 500, "320": 4500, "323": 75, "328": 50, "401": 1200, "404": 12, "405": 13, "406": 80, "410": 50, "415": 25, "417": 1600,
  "418": 50, "421": 1100, "430": 1000, "601": 900,
};
const FORTIFIED_OR_RICH_RE = /\b(energy|electrolyte|hydrat|vitamin|protein|shake|meal\s+replacement|nutrition|pre-?workout|boost|ensure|pedialyte|liquid\s+i\.?v|yeast|cereal|oat|emergen|airborne|celsius|monster|red\s+bull|alani|prime|propel|gatorade|bodyarmor|vitaminwater|bai|muscle\s+milk|premier|fairlife|core\s+power|ovaltine|carnat|slimfast|glucerna|huel|soylent|liver|oyster|clam|mussel|sardine|tuna|salmon|spinach|kale|greens|seaweed|nori|kelp|salt|seasoning|soy\s+sauce|broth|bouillon|infant|formula|baby|toddler|bar\b|powder|mix|smoothie|juice|citrus|orange|acerola|guava|kiwi|pepper|egg|shrimp|prawn|squid|calamari|brain|kidney|gizzard|cod|herring|mackerel|anchovy|enriched|fortified|impossible|beyond|bubbl'r|naked)\b/i;
const POLYOL_RE = /itol|isomalt|polyol|sugar alcohol|hydrogenated starch|edulcorant/i;
const ALLULOSE_RE = /allulose|psicose|alulosa/i;
const CAFFEINE_RE = /caffeine|coffee|tea\b|cocoa|cacao|chocolate|guarana|cola|kola|mate\b|guayusa|espresso|matcha|energy|pre-?workout|celsius|monster|red\s*bull|alani|bang|reign|rockstar|ghost|prime|bubbl'r|dr\.?\s*pepper|mountain\s*dew|mtn\s*dew|pepsi|coke|sunkist|barq/i;
const HIGH_NA_RE = /\b(salt|seasoning|spice|rub|bouillon|broth|stock|base|soy|tamari|shoyu|miso|baking soda|bicarbonate|electrolyte|hydration|pickle|olive|anchov|caper|brine|cure|jerky|ham|bacon|salami|prosciutto|yeast|msg|glutamate|gravy|dip mix|soup mix|taco|chili mix|ranch|marinade|sauce|mustard|worcestershire|teriyaki|fish sauce|oyster sauce|ramen|noodle soup|dressing|pretzel|cracker|chip|popcorn|caviar|roe|seaweed|kelp|umeboshi|kimchi|sauerkraut|cheese|parmesan|feta|haloumi|halloumi|pastrami|corned beef|pepperoni|sausage|hot dog|frank|bologna|spam|sardine|herring|kipper|smoked|salted)\b/i;
const ALCOHOL_RE = /\b(alcohol|vodka|rum|gin|whiskey|whisky|bourbon|scotch|tequila|mezcal|brandy|cognac|liqueur|wine|beer|ale|lager|ipa|stout|porter|pilsner|cider|hard\s+seltzer|seltzer|cocktail|margarita|mojito|sangria|sake|soju|prosecco|champagne|vermouth|absinthe|schnapps|amaro|aperol|campari|bitters|proof|abv|extract|en:alcoholic-beverages|en:beers|en:wines|en:spirits|kombucha|mirin|sherry|marsala)\b/i;
const isAlcoholicName = (name: string, cats = "", ing = "") => ALCOHOL_RE.test(`${name} ${cats} ${ing}`);
const isAlcoholic = (n: Nutrients, name: string, cats = "") =>
  Boolean((n["221"] && n["221"] >= 0.5) || ALCOHOL_RE.test(`${name} ${cats}`));
const OFF_NON_NUTR_BOTS = new Set(["", "org-database-usda", "usda-ndb-import", "org-usda-test", "fix-code-bot", "categories-llm-bot", "roboto-app", "robotoff", "prepbot", "packbot", "tacinte", "ecoscore-impact-estimator", "org-label-non-gmo-project", "system", "off-bot"]);
const isNonNutrBot = (mod = "") => {
  const m = mod.toLowerCase().trim();
  return OFF_NON_NUTR_BOTS.has(m) || m.startsWith("fix-scanbot") || m.startsWith("org-");
};

const LIQUID_DRINK_RE = /\b(soda|cola|coke|pepsi|sprite|dr\.?\s*pepper|fanta|mountain\s+dew|mtn\s+dew|water|juice|milk|oat\s*milk|almond\s*milk|soy\s*milk|coconut\s*milk|tea|coffee|cold\s+brew|latte|espresso|beer|ale|lager|ipa|stout|pilsner|wine|cider|kombucha|lemonade|limeade|punch|nectar|energy\s+drink|sparkling|seltzer|protein\s+shake|nutrition(?:al)?\s+shake|milk\s*shake|smoothie|broth|stock|kefir|gatorade|powerade|bodyarmor|celsius|monster|red\s+bull|olipop|poppi|bai|vitaminwater|smartwater|yerba\s+mate|thirst\s+quencher|beverage|drink|malt|hydration|electrolyte|alani|prime|propel|snapple|arizona|la\s*croix|perrier|san\s*pellegrino|topo\s+chico|liquid\s+death|spindrift|bubly|waterloo|polar|schweppes|canada\s+dry|7up|sunkist|squirt|fresca|root\s+beer|ginger\s+ale|tonic|club\s+soda|coconut\s+water|creamer|vinegar|olive\s+oil|avocado\s+oil|canola\s+oil|vegetable\s+oil|sesame\s+oil|sunflower\s+oil|grapeseed\s+oil|corn\s+oil|peanut\s+oil|soybean\s+oil|safflower\s+oil|mct\s+oil|cooking\s+oil|oil\s+spray|syrup|half\s*(&|and)\s*half|heavy\s+cream|whipping\s+cream|eggnog|horchata|chai|matcha\s+latte|bubbl'r|bloom\s+pop|wtrmln|guinness|michelob|core\s+power|muscle\s+milk|ensure|boost|glucerna|pedialyte)\b/i;
const NOT_LIQUID_RE = /\b(powder|mix|bar|bars|cracker|chip|chips|cereal|granola|candy|gumm|chew|cheese|butter\s+(?:stick|spread|tub|salted|unsalted)|cream\s+cheese|bread|oatmeal|pasta|rice|bean|beans|seed|seeds|nut|nuts|meat|chicken|beef|pork|fish|tuna|salmon|salad|ice\s+cream|gelato|sorbet|frozen\s+dessert|pudding|pops?|popsicle|bag|bags|pods?|k-?cup|ground\s+coffee|whole\s+bean|coffee\s+bean|instant\s+coffee|tea\s+bag|loose\s+leaf|concentrate|bouillon|cube|base|seasoning|spice|rub|flour|crust|dough|waffle|pancake|muffin|donut|bagel|tortilla|wrap|pizza|soup|chili|stew|burrito|sandwich|meal|bowl|bite|bites|puff|puffs|pretzel|popcorn|jerky|sausage|bacon|ham|noodle|ramen|biscuit|wafer|marshmallow|frosting|icing|jell-?o|gelatin|flax|chia|hemp|supplement|capsule|tablet|gummy|stick\s+pack|packet|drops|mints?|gum\b|fruit\s+snack|dried|freeze-?dried|canned\s+(?:tuna|chicken|salmon|beans|corn|peas|peaches|pears|pineapple)|in\s+water|in\s+oil|packed\s+in|coconut\s+(?:oil|butter|flour|flakes?|shredded|chips?|sugar|cream)|chocolate\s+(?:bar|chip|chips|morsel|candy|truffle|bite|cookie|cake|brownie|spread|syrup|covered))\b/i;
const FL_OZ_ML = [15, 30, 118.294, 147.868, 177.441, 207.014, 226.792, 226.796, 236.588, 240, 250, 266.162, 295.735, 311.844, 325, 325.308, 330, 340, 340.194, 354.882, 355, 360, 414, 414.029, 450, 473, 473.176, 480, 500, 591, 591.47];
const isFlOzQty = (q: number | null) => Boolean(q && FL_OZ_ML.some((v) => Math.abs(q - v) <= 0.6));

/** Normalizes liquids/drinks that OFF/USDA mistakenly filed as `g` (e.g. `354.882 g` = 12 fl oz, `226.792 g` = 8 oz) to `mL`. */
export function normalizeLiquidUnit(
  perUnit: "g" | "mL", serv: number | null, servText: string, name: string, brand: string, cats: string, source: "off" | "usda",
): "g" | "mL" {
  if (perUnit === "mL") return "mL";
  const text = `${brand} ${name}`;
  if (NOT_LIQUID_RE.test(text)) return "g";
  if (/\b(yogurt|oatgurt|skyr)\b/i.test(text) && !/\b(drink|shake|smoothie|kefir)\b/i.test(text)) return "g";
  if (/\b(cake|cookie|cookies|brownie)\b/i.test(text) && !/\b(shake|drink|milk|latte|coffee|smoothie|beverage|creamer)\b/i.test(text)) return "g";
  const isYogurtDrink = /\byogurt\b/i.test(text) && /\b(drink|shake|smoothie|kefir)\b/i.test(text);
  if (!isYogurtDrink && !LIQUID_DRINK_RE.test(text) && !/\ben:(beverages|drinks|sodas|waters|juices|milks|plant-milks|teas|coffees|energy-drinks|sports-drinks|alcoholic-beverages|beers|wines)\b/i.test(cats)) return "g";
  // Oils are commonly labeled in 14 g (1 tbsp = 15 mL); keep 14 g as g unless it's 15 or mL
  if (/\boil\b/i.test(text) && serv && Math.abs(serv - 14) <= 0.5) return "g";
  if (source === "off" || isFlOzQty(serv) || /\b(can|bottle|fl\.?\s*oz|cup|tbsp|tsp|glass|carton|drink)\b/i.test(servText)) return "mL";
  return "g";
}

/** Fixes obvious OFF multi-serving strings like `10 serving (430 g)` or `6 serving (340 g)` into one serving. */
export function normalizeServingQty(serv: number | null, servText: string | undefined): number | null {
  if (!serv || serv <= 0) return serv;
  if (serv >= 200 && servText) {
    const m = /^(\d+)\s+servings?\s*\(/i.exec(servText.trim());
    if (m) {
      const count = Number(m[1]);
      if (count >= 2 && count <= 50 && serv / count >= 5) return tidy(serv / count);
    }
  }
  return serv;
}

function roundSlackK(n: Nutrients, serv: number | null): number {
  if (!serv || serv <= 0) return 25;
  const s = serv / 100;
  return (((n.k ?? 0) * s < 50 ? 2.5 : 5) + 4 * ((n.p ?? 0) * s === 0 ? 1 : 0.5) + 9 * ((n.f ?? 0) * s === 0 ? 0.5 : 0.25) + 4 * ((n.c ?? 0) * s === 0 ? 1 : 0.5)) * (100 / serv);
}

/** Reuses `label.ts`'s `contradiction()`, checking both per-100 and per-serving (so >100 mL/g servings can't slip past). */
export function checkLabelContradiction(n: Nutrients, perUnit: "g" | "mL", serv: number | null, name = "", cats = ""): string | undefined {
  if (!Object.keys(n).length) return undefined;
  if (n.k !== undefined && n.p !== undefined && n.f !== undefined && n.c !== undefined && !isAlcoholic(n, name, cats)) {
    if (n.k > 30 && n.p === 0 && n.f === 0 && n.c === 0 && (!serv || serv >= 5)) return `${tidy(n.k)} kcal with 0 g macros`;
    const macroK = 4 * n.p + 9 * n.f + 4 * n.c + 2 * (n["291"] ?? 0);
    if (n.k > macroK + Math.max(25, 0.15 * macroK) + roundSlackK(n, serv)) return `${tidy(n.k)} kcal exceeds ${tidy(macroK)} kcal from macros`;
  }
  const c100 = contradiction({ per: { quantity: 100, unit: perUnit }, nutrients: n });
  const cServ = serv && serv > 0 ? contradiction({ per: { quantity: serv, unit: perUnit }, nutrients: scaled(n, serv / 100) }) : undefined;
  if (serv && serv >= 100) return cServ ?? c100;
  if (!c100 || !serv || serv <= 0) return c100;
  if (cServ) return cServ;
  const pfc = (n.p ?? 0) + (n.f ?? 0) + (n.c ?? 0), maxPfc = perUnit === "mL" ? 151.5 : 106.5;
  // Small servings (<20 g) round each macro up by up to 0.5 g (total ~1.25 g), so 7.5 g in a 7 g serving is valid FDA rounding.
  const smallServSlack = serv < 20 ? (1.25 / serv) * 100 : 0;
  return (serv >= 5 && pfc > maxPfc + smallServSlack) || pfc > maxPfc + Math.max(10, smallServSlack) || (n.k ?? 0) > 955 ? c100 : undefined;
}

function roundness(n: Nutrients, scale: number, keys: [string, number][] = [["k", 5], ["p", 1], ["f", 0.5], ["c", 1], ["307", 5]]): number {
  let sum = 0, cnt = 0;
  for (const [id, step] of keys) { const v = n[id]; if (v === undefined || v <= 0) continue; const x = v * scale; sum += Math.abs(x - Math.round(x / step) * step) / step; cnt++; }
  return cnt ? sum / cnt : 1;
}

/** Rescales all non-k nutrients by `100 / serv` and drops any garbled sub-nutrient exceeding its parent. */
export function rescaleMacrosByServing(n: Nutrients, serv: number): Nutrients {
  const factor = 100 / serv, out: Nutrients = {};
  for (const [id, v] of Object.entries(n)) out[id] = id === "k" ? v : tidy(v * factor);
  if (out["269"] !== undefined && out.c !== undefined && out["269"] > out.c + 1.5) delete out["269"];
  if (out["291"] !== undefined && out.c !== undefined && out["291"] > out.c + 1.5) delete out["291"];
  if (out["606"] !== undefined && out.f !== undefined && out["606"] > out.f + 1.5) delete out["606"];
  if (out["539"] !== undefined && out["269"] !== undefined && out["539"] > out["269"] + 1.5) delete out["539"];
  return out;
}

function cleanSingleSource(src: SourceRecord): { nutrients: Nutrients; macrosRescaled: boolean; repaired: boolean; hadAppGuesses: boolean; hadExtremeMicro: boolean } {
  const n: Nutrients = { ...src.nutrients };
  const unit = src.perUnit, serv = src.servingQty, maxPfc = unit === "mL" ? 151.5 : 106.5;
  const hadAppGuesses = src.source === "off" && (n["255"] !== undefined || n["209"] !== undefined);
  let macrosRescaled = false, repaired = false, hadExtremeMicro = false;

  // 0. Strip calorie-app guessed micronutrients (`255` water / `209` starch on OFF) and source-less rare nutrients
  if (hadAppGuesses) {
    for (const id of Object.keys(n)) if (!PANEL_OR_ADDITIVE.has(id)) delete n[id];
    // App guesses on 0-cal coffee/tea/water sometimes invent fiber (`291`), cholesterol (`601`), or minerals
    if ((n.k ?? 0) === 0 && (n.p ?? 0) === 0 && (n.f ?? 0) === 0 && (n.c ?? 0) === 0) {
      if ((n["291"] ?? 0) > 1) delete n["291"];
      if ((n["601"] ?? 0) > 0) delete n["601"];
      if ((n["301"] ?? 0) > 0 && /\b(coffee|tea|water)\b/i.test(src.name)) delete n["301"];
      if ((n["303"] ?? 0) > 0 && /\b(coffee|tea|water)\b/i.test(src.name)) delete n["303"];
      if ((n["306"] ?? 0) > 500 && /\b(coffee|tea|water)\b/i.test(src.name)) delete n["306"];
    }
  }
  if (n["221"] !== undefined && !isAlcoholicName(src.name, src.categories, src.ingredients) && (n["221"] < 2 || Boolean(src.ingredients))) delete n["221"];
  for (const id of ["sa", "er", "xy", "ma", "so"] as const) {
    if (n[id] !== undefined && ((src.ingredients && !POLYOL_RE.test(src.ingredients)) || (id === "sa" && n[id]! < 0.25 && !POLYOL_RE.test(src.name)))) delete n[id];
  }
  if (n.au !== undefined && src.ingredients && !ALLULOSE_RE.test(src.ingredients)) delete n.au;
  if (n["262"] !== undefined && n["262"] > 0) {
    if ((src.ingredients && !CAFFEINE_RE.test(`${src.brand ?? ""} ${src.name} ${src.categories ?? ""} ${src.ingredients}`)) || (unit === "mL" && n["262"] > 150)) delete n["262"];
  }

  const alc = isAlcoholic(n, src.name, src.categories);

  // 1a. Calories per 100 beside macros per serving: rescale non-k nutrients by 100/serv when that fits calories
  if (!alc && serv && serv >= 5 && serv <= 92 && n.k !== undefined && n.k >= 40 && n.p !== undefined && n.f !== undefined && n.c !== undefined) {
    const macroK = 4 * n.p + 9 * n.f + 4 * n.c;
    if (n.k > macroK + Math.max(25, 0.15 * macroK) + roundSlackK(n, serv) && roundness(n, 1, [["p", 1], ["f", 0.5], ["c", 1]]) < 0.22) {
      const cand = rescaleMacrosByServing(n, serv);
      const sp = cand.p!, sf = cand.f!, sc = cand.c!, sMk = 4 * sp + 9 * sf + 4 * sc;
      const sLeast = 4 * sp + 9 * sf + 4 * (cand["269"] ?? 0), sFib = cand["291"] ?? 0;
      const lowCalCarb = sFib >= 5 || Boolean(n.sa || n.er || n.au);
      const fitsHi = n.k <= sMk + 2 * sFib + Math.max(25, 0.15 * sMk) + roundSlackK(cand, serv);
      const fitsLo = n.k >= sLeast * 0.78 - 20 && (lowCalCarb || n.k >= sMk * 0.55 - 25);
      if (sp + sf + sc <= maxPfc && fitsHi && fitsLo) {
        for (const k of Object.keys(n)) delete n[k];
        Object.assign(n, cand);
        macrosRescaled = true;
        repaired = true;
      }
    }
  }

  // 1b. kJ filed as kcal (checked after macros_per_serving so serv ~24 g doesn't mimic 4.184)
  if (!alc && n.k !== undefined && n.k >= 80 && n.k <= 3800 && n.p !== undefined && n.f !== undefined && n.c !== undefined) {
    const mk = 4 * n.p + 9 * n.f + 4 * n.c;
    if (mk >= 20 && n.k / mk >= 3.6 && n.k / mk <= 5.0) {
      const fixed = tidy(n.k / 4.184);
      if (Math.abs(fixed - mk) <= Math.max(15, 0.15 * mk)) { n.k = fixed; repaired = true; }
    }
  }

  // 1c. 1-cup / 1-serving (>= 120 g/mL) filed under 100 g/mL, or fl-oz-as-mL
  const pfc = (n.p ?? 0) + (n.f ?? 0) + (n.c ?? 0);
  if (serv && serv >= 120 && (pfc > maxPfc || (n.k ?? 0) > 955)) {
    if (unit === "mL" && serv >= 150 && (n.k ?? 0) > 955) {
      const tryFl = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, tidy(v / 29.5735295625)]));
      const impK = (n.k! * (serv / 29.5735295625)) / 100;
      if (!checkLabelContradiction(tryFl, unit, serv, src.name, src.categories) && impK >= 5 && impK <= 1500 && Math.abs(impK - Math.round(impK / 5) * 5) <= 1.2) { Object.assign(n, tryFl); repaired = true; }
    }
    if ((n.p ?? 0) + (n.f ?? 0) + (n.c ?? 0) > maxPfc || (n.k ?? 0) > 955) {
      const tryS = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, tidy(v * (100 / serv))]));
      const sMk = 4 * (tryS.p ?? 0) + 9 * (tryS.f ?? 0) + 4 * (tryS.c ?? 0);
      if (!checkLabelContradiction(tryS, unit, serv, src.name, src.categories) && (tryS.k === undefined || tryS.k >= sMk * 0.5 - 15) && (tryS.p ?? 0) + (tryS.f ?? 0) + (tryS.c ?? 0) <= 105 && roundness(n, 1) < 0.18) { Object.assign(n, tryS); repaired = true; }
    }
  } else if (serv && serv >= 220 && serv <= 600 && n.k !== undefined && n.k % 5 === 0 && roundness(n, 1) < 0.08) {
    const milk = /\bmilk\b/i.test(src.name) && !/\b(powder|dry|condensed|evaporated|chocolate|bar|cookie|cereal|bread|cheese|shake|protein|ice cream|butter|cream|pudding|candy|eggnog|kefir)\b/i.test(src.name);
    const drink = /\b(juice|soda|cola|lemonade|kombucha|coconut water|iced tea|sports drink|mnt dew|mountain dew|energy drink|spark|punch|nectar)\b/i.test(src.name) && !/\b(concentrate|syrup|powder|mix|bar|candy|gumm|chew|fruit snack|jelly|jam|sauce|glaze)\b/i.test(src.name);
    if ((milk && serv <= 260 && n.k >= 85 && n.k <= 220 && (n.p ?? 0) >= 6.5 && (n.c ?? 0) >= 9) || (drink && n.k >= 85 && n.k <= 320 && (n.c ?? 0) >= 21 && (n.f ?? 0) <= 1)) {
      for (const k of Object.keys(n)) n[k] = tidy(n[k]! * (100 / serv));
      repaired = true;
    }
  }

  // 2. Sodium (`307`) & Potassium (`306`) off by 1000
  if (n["307"] !== undefined) {
    const na = n["307"];
    if (na > 45_000) {
      const f = tidy(na / 1000);
      if (f <= 43_000 && (f <= 15_000 || HIGH_NA_RE.test(src.name))) n["307"] = f; else delete n["307"];
    } else if (((na > 20_000 || na * (serv || 0) / 100 > 5000) && !HIGH_NA_RE.test(src.name)) || (na > 0 && na < 1 && /\bsalt\b/i.test(src.ingredients))) delete n["307"];
  }
  if (n["306"] !== undefined) {
    const kv = n["306"];
    if (kv > 55_000) { const f = tidy(kv / 1000); if (f <= 15_000) n["306"] = f; else delete n["306"]; }
    else if (kv > 20_000 && !/\b(salt|potassium|electrolyte|cream of tartar|baking|yeast|bouillon|seasoning)\b/i.test(src.name)) delete n["306"];
  }

  // 3. Duplicate minerals, impossible iron, unit-mixup vitamins/minerals, missing fat beside sat fat, net carbs as total carbs
  for (const t of TRACE_MIN) if (n[t] !== undefined && n[t]! >= 10 && MACRO_MIN.some((m) => n[m] === n[t])) delete n[t];
  if (n["303"] !== undefined && n["303"] > 200) { delete n["303"]; hadExtremeMicro = true; }
  const microServ = serv || 100;
  const isFort = FORTIFIED_OR_RICH_RE.test(`${src.brand ?? ""} ${src.name} ${src.categories ?? ""}`);
  for (const [id, most] of Object.entries(MOST_PER_SERVING)) {
    const v = n[id];
    if (v === undefined) continue;
    const perServ = (v * microServ) / 100;
    const dv = DV[id];
    const extraCap = (id === "415" && !/\b(energy|yeast|cereal|electrolyte|vitamin|pre-?workout|celsius|monster|red\s+bull|alani|prime|liquid\s+i\.?v|bar\b|powder|shake)\b/i.test(`${src.brand ?? ""} ${src.name}`) && perServ > 5)
      || (id === "401" && /\b(protein\s+shake|milk\s*shake|yogurt)\b/i.test(src.name) && perServ > 400);
    if (perServ > most || extraCap || (dv && !isFort && perServ > 3 * dv)) {
      if (dv && perServ > 5 * dv) hadExtremeMicro = true;
      delete n[id];
    }
  }
  if (n["601"] !== undefined && n["601"] > 1500) { delete n["601"]; hadExtremeMicro = true; }
  const byVal = new Map<number, string[]>();
  for (const m of MACRO_MIN) { const v = n[m]; if (v !== undefined && v >= 20) (byVal.get(v) ?? byVal.set(v, []).get(v)!).push(m); }
  for (const ids of byVal.values()) if (ids.length >= 3) for (const id of ids) delete n[id];

  if (n["606"] && n["606"] > 0) {
    if (n.f === 0 && n["606"] > 0.5) {
      if (n.k !== undefined && 4 * (n.p ?? 0) + 4 * (n.c ?? 0) >= n.k - 10) delete n["606"]; else delete n.f;
    }
    if (n.f === undefined && n["645"] !== undefined && n["646"] !== undefined) {
      const sum = tidy(n["606"] + n["645"] + n["646"] + (n["693"] ?? 0));
      if (!checkLabelContradiction({ ...n, f: sum }, unit, serv, src.name, src.categories)) n.f = sum;
    }
  }
  if (n.c !== undefined && n["291"] !== undefined && n["291"] >= 1 && n.c < n["291"] - 1) {
    const fib = n["291"], sumC = tidy(n.c + fib);
    if (fib <= 95 && (n.p ?? 0) + (n.f ?? 0) + sumC <= maxPfc && !checkLabelContradiction({ ...n, c: sumC }, unit, serv, src.name, src.categories)) n.c = sumC;
    else delete n["291"];
  }
  return { nutrients: n, macrosRescaled, repaired, hadAppGuesses, hadExtremeMicro };
}

const macrosClose = (a: Nutrients, b: Nutrients) => (["k", "p", "f", "c"] as const).every((id) => {
  const va = a[id], vb = b[id];
  return va === undefined || vb === undefined || Math.abs(va - vb) <= Math.max(id === "k" ? 15 : 2, 0.25 * Math.max(va, vb));
});
const macrosAgree = (a: Nutrients, b: Nutrients) => (["k", "p", "f", "c"] as const).every((id) => {
  const va = a[id], vb = b[id];
  return va === undefined || vb === undefined || Math.abs(va - vb) <= Math.max(id === "k" ? 10 : 1.5, 0.1 * Math.max(va, vb));
});

export function mergeNutrition(off: SourceRecord | null, usdaRevs: SourceRecord[]): MergedNutrition {
  let usda: SourceRecord | null = null;
  for (const rev of usdaRevs) {
    const rc = cleanSingleSource(rev).nutrients;
    if (Object.keys(rc).length && !checkLabelContradiction(rc, rev.perUnit, rev.servingQty, rev.name)) { usda = rev; break; }
  }
  if (!usda && usdaRevs.length) usda = usdaRevs[0]!;
  if (!off && !usda) return { perUnit: "g", servingQty: null, nutrients: {}, primarySource: "none", date: "" };
  if (!off || !usda) {
    const only = (off ?? usda)!, { nutrients: cleaned, macrosRescaled } = cleanSingleSource(only);
    const contra = checkLabelContradiction(cleaned, only.perUnit, only.servingQty, only.name, only.categories);
    return { perUnit: only.perUnit, servingQty: only.servingQty, servingText: only.servingText, nutrients: contra ? {} : cleaned, primarySource: contra ? "none" : only.source, date: only.date, macrosRescaled };
  }

  const offN: Nutrients = { ...off.nutrients }, usdaN: Nutrients = { ...usda.nutrients };
  const serv = usda.servingQty || off.servingQty, perUnit = usda.perUnit || off.perUnit;
  let offCupRepaired = false;

  // Cross-source provable repairs (cup-as-100g ONLY divides the high side when clearly per-serving, Na/K x1000, net carbs, missing fat, duplicate minerals)
  if (serv && serv >= 120 && offN.k && usdaN.k && offN.k > 15 && usdaN.k > 15) {
    const t = serv / 100, r = offN.k / usdaN.k, offHi = Math.abs(r - t) / t <= 0.15, usdaHi = Math.abs(1 / r - t) / t <= 0.15;
    if (offHi || usdaHi) {
      const [hi, lo] = offHi ? [offN, usdaN] : [usdaN, offN];
      const macroMatches = (["p", "f", "c"] as const).some((id) => hi[id] !== undefined && lo[id] !== undefined && lo[id]! >= 0.5 && Math.abs(hi[id]! / lo[id]! - t) / t <= 0.25);
      const clearlyPerServing = t >= 1.5 || (roundness(hi, 1) < 0.08 && roundness(lo, t) < 0.08 && roundness(hi, t) > 0.25);
      if (macroMatches && clearlyPerServing && roundness(hi, 1) <= roundness(hi, t)) {
        for (const k of Object.keys(hi)) hi[k] = tidy(hi[k]! / t);
        if (offHi) offCupRepaired = true;
      }
    }
  }
  for (const id of ["307", "306"] as const) {
    const vo = offN[id], vu = usdaN[id];
    if (!vo || !vu) continue;
    const r = vo / vu;
    if ((r >= 700 && r <= 1400 && vu <= 15_000) || (vo < 1 && vu >= 10 && vu <= 15_000 && r >= 0.0004 && r <= 0.005)) offN[id] = vu;
    else if ((r >= 0.0007 && r <= 0.0014 && vo <= 15_000) || (vu < 1 && vo >= 10 && vo <= 15_000 && r >= 200 && r <= 2500)) usdaN[id] = vo;
  }
  for (const [a, b] of [[offN, usdaN], [usdaN, offN]] as const) {
    if (a.c !== undefined && b.c !== undefined && a["291"] !== undefined && a["291"] >= 1.5 && Math.abs(a.c + a["291"] - b.c) <= 1.5 + 0.05 * b.c && Math.abs(a.c - b.c) >= a["291"] * 0.65) a.c = b.c;
    if (a["606"] && a.f === undefined && b.f !== undefined && b.f >= a["606"] - 1) a.f = b.f;
    const mins = ["301", "303", "304", "305", "306", "307", "309"] as const;
    for (let i = 0; i < mins.length; i++) for (let j = i + 1; j < mins.length; j++) {
      const m1 = mins[i]!, m2 = mins[j]!, v = a[m1];
      if (v === undefined || v < 20 || a[m2] !== v) continue;
      const o1 = b[m1], o2 = b[m2];
      if (o1 === undefined || o2 === undefined || o1 === o2) continue;
      const d1 = Math.abs(v - o1) > Math.max(5, 0.2 * Math.max(v, o1)), d2 = Math.abs(v - o2) > Math.max(5, 0.2 * Math.max(v, o2));
      if (d1 && !d2) a[m1] = o1; else if (d2 && !d1) a[m2] = o2;
    }
  }

  const offRes = cleanSingleSource({ ...off, nutrients: offN }), usdaRes = cleanSingleSource({ ...usda, nutrients: usdaN });
  const offC = offRes.nutrients, usdaC = usdaRes.nutrients;
  const offOk = Object.keys(offC).length > 0 && !checkLabelContradiction(offC, off.perUnit, off.servingQty, off.name, off.categories);
  const usdaOk = Object.keys(usdaC).length > 0 && !checkLabelContradiction(usdaC, usda.perUnit, usda.servingQty, usda.name);
  if (!offOk && !usdaOk) return { perUnit, servingQty: serv, servingText: usda.servingText || off.servingText, nutrients: {}, primarySource: "none", date: off.date >= usda.date ? off.date : usda.date };

  // Prefer manufacturer-submitted USDA whenever macros agree, or when OFF was bot-touched / app-guessed / repaired / had extreme micro errors.
  const usdaPreferred =
    macrosAgree(offC, usdaC) || off.isStaleUsdaCopy || (offC.k === undefined && usdaC.k !== undefined) ||
    offCupRepaired || offRes.repaired || offRes.hadAppGuesses || offRes.hadExtremeMicro ||
    isNonNutrBot(off.modifiedBy) || !off.date || (Boolean(usda.date) && usda.date >= off.date);
  const primary: "off" | "usda" = offOk && !usdaOk ? "off" : usdaOk && !offOk ? "usda" : usdaPreferred ? "usda" : "off";

  const pSrc = primary === "off" ? off : usda, sSrc = primary === "off" ? usda : off;
  const pN = primary === "off" ? offC : usdaC, sN = primary === "off" ? usdaC : offC, sOk = primary === "off" ? usdaOk : offOk;
  const merged: Nutrients = { ...pN };
  if (sOk && macrosClose(pN, sN)) {
    const restrictFill = primary === "usda" && offRes.hadAppGuesses;
    for (const [id, val] of Object.entries(sN)) {
      if (merged[id] !== undefined) continue;
      if (restrictFill && !PANEL_OR_ADDITIVE.has(id)) continue;
      if (!checkLabelContradiction({ ...merged, [id]: val }, pSrc.perUnit, pSrc.servingQty ?? sSrc.servingQty, pSrc.name)) merged[id] = val;
    }
  }
  const winServ = pSrc.servingQty ?? sSrc.servingQty;
  const winServText = pSrc.servingQty ? (pSrc.servingText || sSrc.servingText) : (sSrc.servingText || pSrc.servingText);
  return {
    perUnit: pSrc.perUnit, servingQty: winServ, servingText: winServText, nutrients: merged, primarySource: primary,
    date: pSrc.date, macrosRescaled: primary === "off" ? offRes.macrosRescaled : usdaRes.macrosRescaled,
    ...(sOk && { other: { nutrients: sN, perUnit: sSrc.perUnit, servingQty: sSrc.servingQty, servingText: sSrc.servingText, source: sSrc.source === "off" ? "open_food_facts" : "usda" } }),
  };
}

// --- Filters, text & serving cleaning ---

const PLACEHOLDERS = new Set("unknown test testing n/a na none null undefined product food item placeholder asdf xxx xxxx delete deleted error sample misc miscellaneous grocery groceries other unnamed no name noname temp tbd pending".split(" "));
export function hasUsableName(name: string): boolean {
  const s = name.trim(), lower = s.toLowerCase().replaceAll(/[^a-z0-9\s/]/g, "").trim();
  const letters = s.match(/[a-zA-Z]/g);
  return Boolean(lower && !PLACEHOLDERS.has(lower) && letters && letters.length >= 2 && !(/^\d{6,}/.test(s) && letters.length < 4));
}

const FOOD_OVERRIDE_RE = /\b(protein\s*(powder|bar|shake|drink|smoothie|cookie|wafer|puff|chip|crisp|pancake|waffle|oatmeal|oats|cereal|granola|water|coffee|milk|brownie|bite|ball|mug cake|mix)|whey\s*(protein|isolate|concentrate)|casein\s*protein|plant\s*protein|pea\s*protein|soy\s*protein|collagen\s*(peptides?|protein|creamer|powder|bar|drink)|meal\s*replacement|nutrition(al)?\s*(shake|drink|bar)|energy\s*(bar|drink|gel|chew|waffle)|granola\s*bar|snack\s*bar|electrolyte\s*(drink|mix|powder|beverage|water)|hydration\s*(drink|mix|powder|multiplier)|sports?\s*drink|coffee\s*capsule|espresso\s*capsule|k-?cup|herbal\s*tea|green\s*tea|black\s*tea|mineral\s*water|sparkling\s*water|kombucha|bone\s*broth|oatmeal|cereal|milk|yogurt|juice|smoothie|chocolate|candy|cookie|cracker|chip|bread|pasta|sauce|soup|bar\b)\b/i;
const USDA_SUPP_CATS = new Set(["Vitamins", "Minerals", "Herbal Supplements", "Digestive & Fiber Supplements", "Fatty Acid Supplements", "Antioxidant Supplements", "Amino Acid Supplements", "Ayurvedic Supplements", "Green Supplements", "Health Supplements and Vitamins", "Vitamins/Minerals/Nutritional Supplements", "Health Care", "Nutritional Supplements", "Children's Nutritional Supplements"]);
const OFF_SUPP_RE = /\b(en:dietary-supplements|en:vitamin-supplements|en:vitamins|en:mineral-supplements|en:multivitamin-and-mineral-supplements|en:vitamin-and-mineral-supplements|en:vitamin-supplement|en:vitamin-mineral-combinations|en:supplement|en:supplements|en:appetite-control|en:herbal-supplements|en:probiotics|en:fish-oil-supplements|en:omega-3-supplements|en:food-supplements)\b/i;
const DOSAGE_RE = /\b(softgels?|caplets?|lozenges?|tinctures?|veg\s*caps?|veggie\s*caps?|vcaps?|sublingual|dietary\s*supplement|multivitamin|multi-vitamin|prenatal\s*vitamin|cough\s*drops?|throat\s*drops?)\b/i;
const PILL_RE = /\b(capsules?|tablets?|tabs|gummies|gummy|chewables?|chews|pills?|drops|liquid\s*extract|extract|powder\s*supplement|supplement)\b/i;
const ACTIVE_RE = /\b(vitamin\s*[a-ek0-9]|vit\.?\s*[a-ek0-9]|magnesium|zinc|calcium|iron|selenium|chromium|biotin|folate|folic\s*acid|niacin|thiamin|riboflavin|b-?12|b-?6|b-?complex|d-?3|k-?2|omega-?3|fish\s*oil|krill\s*oil|cod\s*liver|flaxseed\s*oil|evening\s*primrose|probiotic|prebiotic|acidophilus|lactobacillus|melatonin|ashwagandha|turmeric|curcumin|coq-?10|ubiquinol|elderberry|echinacea|glucosamine|chondroitin|msm|berberine|quercetin|resveratrol|l-?theanine|gaba|5-?htp|valerian|saw\s*palmetto|milk\s*thistle|ginseng|ginkgo|maca\s*root|st\.?\s*john|digestive\s*enzyme|lactase|psyllium|metamucil|benefiber|creatine|bcaa|l-?carnitine|l-?glutamine|l-?arginine|l-?lysine|l-?tyrosine|n-?acetyl|nac|alpha\s*lipoic|lecithin|garcinia|tongkat|shilajit|rhodiola|astragalus|lion'?s?\s*mane|reishi|cordyceps|chlorella|chlorophyll|apple\s*cider\s*vinegar\s*(gumm|caps|tab)|garlic\s*(oil|extract|caps|tab)|cranberry\s*(extract|caps|tab)|green\s*tea\s*extract|immune\s*support|sleep\s*support|joint\s*support|hair\s*skin\s*(and|&)\s*nails|men'?s\s*one\s*a\s*day|women'?s\s*one\s*a\s*day|daily\s*multi)\b/i;
const PURE_VIT_RE = /^(?:[a-z0-9'&.-]+\s+){0,3}(vitamin\s*[a-ek0-9]|multivitamin|magnesium|zinc|biotin|melatonin|ashwagandha|probiotic|fish\s*oil|omega-?3|coq-?10|glucosamine|turmeric\s*curcumin|elderberry|iron\s*\d|calcium\s*\d|folic\s*acid|b-?complex|vitamin\s*d3|vitamin\s*b12|vitamin\s*c\s*\d)/i;

export function isSupplement(name: string, offCats: string, usdaCat: string): boolean {
  const n = name.trim();
  if (DOSAGE_RE.test(n) && !/\b(coffee|espresso|k-?cup|tea)\b/i.test(n)) return true;
  if (FOOD_OVERRIDE_RE.test(n)) return false;
  return USDA_SUPP_CATS.has(usdaCat) || OFF_SUPP_RE.test(offCats) || ((PILL_RE.test(n) || /\b\d[\d,]*\s*(iu|mcg|mg)\b/i.test(n)) && ACTIVE_RE.test(n)) || PURE_VIT_RE.test(n);
}

const NON_FOOD_CAT_RE = /\b(en:non-food-products|en:cosmetics|en:personal-care|en:pet-food|en:dog-food|en:cat-food|en:medicines|en:over-the-counter-drugs|en:tobacco|Other Pet Food)\b/i;
const NON_FOOD_NAME_RE = /\b(pain\s*(&|and)\s*fever|acetaminophen|ibuprofen|naproxen|aspirin|allergy\s*relief|cold\s*(&|and)\s*flu|cough\s*syrup|antacid|laxative|hand\s*cream|crema\s*manos|body\s*lotion|body\s*wash|shampoo|hair\s*conditioner|hand\s*soap|krems[aå]pe|toothpaste|mouthwash|deodorant|antiperspirant|laundry\s*detergent|dish\s*soap|all\s+free\s+clear|tide\s+pods?|gain\s+flings?|downy|fabric\s+softener|dryer\s+sheets?|clorox|lysol|windex|dawn\s+dish|cascade\s+dish|palmolive|cigarettes?|tobacco|marlboro|dog\s*(food|treats?|biscuits?|chews?)|cat\s*(food|treats?|litter)|puppy\s*food|kitten\s*food|pet\s*food|gift\s*card)\b/i;
export const isNonFood = (name: string, brand: string, offCats: string, usdaCat: string) =>
  NON_FOOD_CAT_RE.test(offCats) || NON_FOOD_CAT_RE.test(usdaCat) || NON_FOOD_NAME_RE.test(`${brand} ${name}`);

const NA_TAGS = new Set(["en:united-states", "en:canada", "en:mexico", "en:puerto-rico", "en:virgin-islands-of-the-united-states", "en:united-states-minor-outlying-islands", "en:world"]);
const NON_EN_SCRIPT_RE = /\p{Script=Arabic}|\p{Script=Cyrillic}|\p{Script=Greek}|\p{Script=Hebrew}|\p{Script=Devanagari}|\p{Script=Thai}|\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}/u;
const CENTRAL_EU_DIACRITIC_RE = /[łŁřŘěĚůŮőŐűŰąĄęĘśŚćĆźŹżŻńŃšŠčČžŽ]/;
const NON_EN_WORDS_RE = /\b(eau\s+(min[eé]rale|gazeuse|de\s+table)|lait\s+(frais|demi|entier|uht|[eé]cr[eé]m[eé])|fromage\s+(blanc|herbes)|pains?\s+au|go[uû]t\s+chocolat|bl[eé]\s+complet|sans\s+sucres?|demi[- ]?[eé]cr[eé]m[eé]|sauce\s+tomate|au\s+basilic|fr[eè]res|zutaten\s*:|vollmilch|weizenmehl|speisesalz|trinkwasser|sonnenblumen[oö]l|oliven[oö]l|leche\s+(entera|desnatada|semidesnatada)|az[uú]car|harina\s+de\s+trigo|aceite\s+de\s+girasol|queso\s+fresco|mantequilla|tartines?\s+c[eé]r[eé]ales|yaourt\s+(nature|aux|brass[eé])|confiture\s+de|biscuits?\s+au|g[aâ]teau\s+au|jus\s+d['’]orange|cr[eè]me\s+fra[iî]che|jambon\s+de|poulet\s+(r[oô]ti|tropical)|chocolat\s+au\s+lait|noix\s+de\s+coco|pommes?\s+de\s+terre|huile\s+d['’]olive|huile\s+de\s+table|beurre\s+tendre|sel\s+de\s+table|galette\s+de\s+bl[eé]|qualit[eé]\s+sup[eé]rieur|schweinefleisch|schweinshuft|h[aä]hnchen|rinder|k[aä]se|joghurt|schokolade|erd[aä]pfelsalat|n[oö]tf[aä]rs|parmentier\s+de|m[eé]lange\s+pour|prote[ií]na\s+vegetal\s+em\s+p[oó]|proteico|caramello|tomatikastmes|praetud|baguette\s+oliv)\b/i;
const FOREIGN_CHAIN_RE = /\b(m&s(\s+(food|collection|eat\s+well|plant\s+kitchen))?|marks\s*(&|and)\s*spencer'?s?|tesco|sainsbury'?s?|waitrose|asda|morrisons|carrefour|auchan|e\.?\s*leclerc|intermarch[eé]|monoprix|picard|mercadona|hacendado|eroski|migros|denner|rewe|edeka|kaufland|dulano|fin\s+carr[eé]|crownfield|milbona|pilos|jaouda|centrale\s+danone|sidi\s+ali|cristaline|oulm[eè]s|albert\s+heijn|woolworths|coles|esselunga|conad|spar\s+n1|garant|tipiak|soignon|dobra\s+karma|pek[aá]re[nň]|syst[eè]me\s+u|super\s+u|interspar|billa|hofer|delhaize|colruyt|pingo\s+doce|continente)\b/i;

export function isForeignOffTaggedUs(barcodeId: string, countriesTags: string, name: string, brand: string, ingredients: string): boolean {
  if (barcodeId.startsWith("04099100") || !/^\d+$/.test(barcodeId)) return false;
  if (FOREIGN_CHAIN_RE.test(brand) || FOREIGN_CHAIN_RE.test(name)) return true;
  if (NON_EN_SCRIPT_RE.test(`${name} ${brand}`) || CENTRAL_EU_DIACRITIC_RE.test(`${name} ${brand}`)) return true;
  if (!/^(00(?!0000)|01[0-3])/.test(barcodeId)) {
    const tags = countriesTags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
    if (tags.some((t) => !NA_TAGS.has(t))) return true;
    if (NON_EN_WORDS_RE.test(`${name} ${brand} ${ingredients.slice(0, 300)}`)) return true;
  }
  return false;
}

const US_STORE_SLUGS: [RegExp, string][] = [
  [/\btrader\s+(?:joe['’]?s?|joes['’]?s?|jos['’]?s?|giotto['’]?s?|jos[eé]['’]?s?|ming['’]?s?|jacques['’]?s?|darwin['’]?s?|joe-?san['’]?s?)\b/i, "trader-joes"],
  [/\b(?:kirkland(?:\s+(?:signature|fresh|organic))?|costco)\b/i, "costco"],
  [/\b(?:member['’]?s\s+mark|sam['’]?s\s+club)\b/i, "sams-club"],
  [/\b(?:walmart|marketside|great\s+value|prima\s+della)\b/i, "walmart"],
  [/\bwegmans\b/i, "wegmans"], [/\b(?:h-?e-?b|central\s+market)\b/i, "h-e-b"], [/\bpublix\b/i, "publix"],
  [/\bsprouts(?:\s+farmers\s+market)?\b/i, "sprouts"],
  [/\b(?:whole\s+foods|365\s+(?:everyday\s+value|by\s+whole\s+foods))\b/i, "whole-foods-market"],
  [/\b(?:target|good\s*&\s*gather|market\s+pantry|favorite\s+day)\b/i, "target"],
  [/\b(?:kroger|simple\s+truth|private\s+selection)\b/i, "kroger"],
  [/\bfood\s+lion\b/i, "food-lion"], [/\bmeijer\b/i, "meijer"], [/\bwinco\b/i, "winco"], [/\bworld\s+market\b/i, "world-market"],
];

/** Maps a store-packed item code to `<store-slug>-<digits without leading zeros>` when the US store is clear. */
export function usStoreBarcode(itemCode: string | null, brand: string, brandOwner: string, name: string): string | null {
  const digits = (itemCode ?? "").replace(/^0+/, "");
  if (!digits) return null;
  const text = `${brand} ${brandOwner} ${name}`;
  if (FOREIGN_CHAIN_RE.test(text)) return null;
  for (const [re, slug] of US_STORE_SLUGS) if (re.test(text)) return `${slug}-${digits}`;
  return null;
}

const OFF_BOTS = new Set(["", "org-database-usda", "usda-ndb-import", "org-usda-test", "fix-code-bot", "new-nutrition-bot", "categories-llm-bot", "roboto-app", "robotoff", "prepbot", "packbot", "tacinte", "openfoodfacts-contributors", "system", "off-bot"]);
export function isStaleProduct(scans: number, hasImage: boolean, lastChange: string, offOnly?: { createdAt: string; modifiedAt: string; modifiedBy: string }): boolean {
  if (scans > 0 || hasImage) return false;
  if (lastChange && lastChange < "2022-01-01") return true;
  if (offOnly) {
    const mod = offOnly.modifiedAt.slice(0, 10), cr = offOnly.createdAt.slice(0, 10);
    if ((mod && mod < "2024-01-01") || (cr && cr < "2024-01-01" && OFF_BOTS.has(offOnly.modifiedBy.toLowerCase())) || (!mod && !cr)) return true;
  }
  return false;
}

const SMALL_WORDS = new Set("a an and as at by for from in of on or the to with without de la le el en con".split(" "));
const KEEP_UPPER = new Set(["BBQ", "IPA", "USA", "US", "UK", "UHT", "GMO", "MSG", "MCT", "DHA", "EPA", "ALA", "PB", "PB&J", "BLT", "H-E-B", "HEB", "BJ'S", "A&W", "M&M'S", "M&MS", "KFC", "RXBAR", "IQBAR", "HI-C", "7UP", "A1", "V8", "2%", "1%", "0%", "II", "III"]);
const ABBREV: Record<string, string> = {
  ckn:"Chicken",chkn:"Chicken",brst:"Breast",tndrln:"Tenderloin",tndrlns:"Tenderloins",org:"Organic",choc:"Chocolate",van:"Vanilla",strwbry:"Strawberry",orig:"Original",nat:"Natural",flv:"Flavor",flvd:"Flavored",
  pnt:"Peanut",btr:"Butter",chz:"Cheese",ygrt:"Yogurt",mlk:"Milk",crn:"Corn",whl:"Whole",grn:"Grain",wht:"Wheat",swt:"Sweet",unswt:"Unsweetened",rdcd:"Reduced",nonft:"Nonfat",lwft:"Lowfat",trky:"Turkey",
  slmn:"Salmon",shmp:"Shrimp",veg:"Vegetable",tom:"Tomato",pot:"Potato",gar:"Garlic",onn:"Onion",cinn:"Cinnamon",almnd:"Almond",ccnt:"Coconut",asstd:"Assorted",frz:"Frozen",frzn:"Frozen",rstd:"Roasted",
  smkd:"Smoked",slcd:"Sliced",shrd:"Shredded",grnd:"Ground",bnls:"Boneless",sknls:"Skinless",trad:"Traditional",med:"Medium",lrg:"Large",sml:"Small",reg:"Regular",lt:"Light",crm:"Cream",crmy:"Creamy",crnchy:"Crunchy",
  spcy:"Spicy",mld:"Mild",hrb:"Herb",ital:"Italian",grk:"Greek",blubry:"Blueberry",rspbry:"Raspberry",cran:"Cranberry",pnppl:"Pineapple",lem:"Lemon",orng:"Orange",appl:"Apple",ban:"Banana",pch:"Peach",swtnd:"Sweetened",enr:"Enriched",unblchd:"Unbleached",
};
const isUpper = (s: string) => { const l = s.match(/[a-zA-Z]/g); return Boolean(l && l.length >= 3 && l.filter((c) => c >= "A" && c <= "Z").length / l.length >= 0.8); };
const toTitleCase = (text: string, expand = false) => text.split(/\s+/).map((tok, i) => {
  if (!tok) return tok;
  const up = tok.toUpperCase();
  if (KEEP_UPPER.has(up)) return up;
  const lo = tok.toLowerCase();
  if (lo === "w/") return "with";
  if (lo === "wo/" || lo === "w/o") return "without";
  if (expand && ABBREV[lo]) return ABBREV[lo]!;
  if (i > 0 && SMALL_WORDS.has(lo)) return lo;
  return lo.replace(/(^|[-/(])([a-z])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}).join(" ");

const CORP_RE = /,?\s*\b(inc\.?|llc\.?|l\.l\.c\.?|corp\.?|corporation|co\.?|company|ltd\.?|limited|l\.p\.?|lp|plc|gmbh|s\.?a\.?s?\.?|s\.?r\.?l\.?|b\.?v\.?|a\/s|norge\s+as|as|holdings?|enterprises?|international|intl\.?|u\.s\.a\.?|usa|north america|america|sales|group|distributing|distribution|distributors?|marketing|manufacturing|mfg\.?|products?|industries|partners?|technical\s+services?)\b\.?$/i;
const BRAND_ALIASES: [RegExp, string][] = [
  [/^(?:365(?:\s+(?:everyday\s+value|by\s+whole\s+foods(?:\s+market)?|whole\s+foods(?:\s+market)?))?|whole\s+foods\s+(?:market|365))$/i, "365 by Whole Foods Market"],
  [/^trader\s+(?:joe'?s?(?:\s+organic)?|joes'?s?|jos'?s?|joe\s+san)$/i, "Trader Joe's"], [/^the\s+kroger$/i, "Kroger"], [/^h-?e-?b$/i, "H-E-B"], [/^o\s+organics?$/i, "O Organics"],
  [/^kirkland(\s+(signature|fresh|organic))?$/i, "Kirkland Signature"], [/^great\s+value$/i, "Great Value"], [/^member'?s\s+mark$/i, "Member's Mark"],
  [/^good\s*(&|and)\s*gather$/i, "Good & Gather"], [/^simple\s+truth$/i, "Simple Truth"], [/^simple\s+truth\s+organic$/i, "Simple Truth Organic"],
  [/^nature'?s\s+promise$/i, "Nature's Promise"], [/^iq\s*bar$/i, "IQBAR"], [/^rx\s*bar$/i, "RXBAR"], [/^fage(\s+total)?$/i, "Fage"],
  [/^fa!rlife$/i, "Fairlife"], [/^purely\s+elizabeth\.?$/i, "Purely Elizabeth"], [/^dave'?s\s+killer\s+bread$/i, "Dave's Killer Bread"], [/^nature\s+valley\s+protein$/i, "Nature Valley"],
  [/^(?:coca[- ]cola(?:\s+(?:zero(?:\s+sugar)?|light\/diet\s+coke|classic|original))?|diet\s+coke|coke)$/i, "Coca-Cola"],
  [/^monster(\s+energy)?$/i, "Monster Energy"], [/^st[o0]k$|^stk$/i, "SToK"], [/^better\s*goods?$/i, "Better Goods"],
  [/^quaker\s+oats$/i, "Quaker"], [/^quest(?:\s+(?:nutrition|bar))?$/i, "Quest"], [/^think\s*thin!?$|^think!?$/i, "think!"],
];

export function cleanBrand(rawBrand: string, rawOwner = ""): string {
  let b = (rawBrand.split(",").map((p) => p.trim().replace(/^[a-z]{2}:/, "")).find((p) => p && !/^(unknown|unbranded|generic|none)$/i.test(p)) ?? rawOwner.trim()).replaceAll("’", "'");
  if (!b || /^(unbranded|unknown|none|n\/a|generic|not branded)$/i.test(b)) return "";
  for (let i = 0; i < 4; i++) {
    const next = b.replace(CORP_RE, "").trim().replace(/[,-]+$/, "").trim();
    if (next === b || next.length < 2) break;
    b = next;
  }
  b = b.replace(/\s+/g, " ").trim();
  if (isUpper(b) || b === b.toLowerCase()) b = toTitleCase(b, false);
  for (const [re, canonical] of BRAND_ALIASES) if (re.test(b)) return canonical;
  return b;
}

const TRAIL_SIZE_RE = /(?:[,\-–—/]\s*|\s+)(?:(?:\d+\s*[x×]\s*)?\d+(?:\.\d+)?\s*(?:fl\.?\s*oz\.?|fluid\s*ounces?|ounces?|oz\.?|lbs?\.?|pounds?|kg|g|gm|grm|grams?|ml|mlt|cl|dl|l|liters?|litres?|gal|gallons?|qt|quarts?|pt|pints?|ct\.?|count|pk\.?|pack|packs|pcs?\.?|pieces?|bars?|cans?|bottles?|bags?|pouches?|cups?|boxes?|sticks?|slices?|rolls?|sheets?)|(?:family|value|party|club|mega|giant|bonus|king|share|snack|trial|travel|mini)\s*(?:size|pack)|(?:twin|value|multi|variety|bonus|combo)[- ]?pack|single\s*serve)\b\.?$/i;
const KEEP_BRAND_RE = /^(coca[- ]cola|diet coke|coke|pepsi|dr\.?\s*pepper|sprite|fanta|mountain dew|red bull|monster|monster energy|gatorade|powerade|oreo|cheerios|cheez-?it|doritos|cheetos|pringles|goldfish|ritz|triscuit|wheat thins|pop-?tarts|nutella|spam|jell-?o|cool whip|velveeta|philadelphia|tabasco|sriracha|heinz|hellmann|miracle whip|kool-?aid|tang|ovaltine|nesquik|ensure|soylent|huel|core power|muscle milk|ben & jerry|haagen-?dazs|halo top|talenti|breyers|magnum|klondike|drumstick|eggo|digiorno|totino|hot pockets|lean cuisine|stouffer|kraft|campbell|progresso|chef boyardee|maruchan|nissin|shin ramyun|samyang|buldak)$/i;

export function cleanProductName(rawName: string, brand: string): string {
  let s = rawName.replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (isUpper(s)) s = toTitleCase(s, true);
  else if (s === s.toLowerCase() && /[a-z]/.test(s)) s = toTitleCase(s, false);
  else s = s.replace(/\bw\//gi, "with ").replace(/\bw\/o\b/gi, "without");
  s = s.replace(/\bnon-\s+fat\b/gi, "Nonfat")
       .replace(/\b(oat|almond|soy|coconut|cashew|hemp|rice|pea)milks?\b/gi, (_, p: string) => `${p} Milk`)
       .replace(/\s*\(\s*(?:\d+\s*[x×]\s*)?\d+(?:\.\d+)?\s*(?:fl\.?\s*oz\.?|oz\.?|lbs?\.?|kg|g|ml|cl|l|ct|pk|pack|count)\b[^)]*\)/gi, " ")
       .replace(/\s+\d+\s*[x×]\s*\d+(?:\.\d+)?\s*(?:oz|fl\.?\s*oz|g|ml|cl|lb|ct|pk)\b\.?/gi, " ");
  for (let i = 0; i < 2; i++) {
    const stripped = s.replace(TRAIL_SIZE_RE, "").trim().replace(/[,;\-–—/]+$/, "").trim();
    if (stripped.length >= 3 && stripped !== s) s = stripped; else break;
  }
  const parts = s.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const head = new Set(words(parts.slice(0, -1).join(" "))), tail = words(parts.at(-1)!);
    if (tail.length && tail.length <= 8 && tail.every((w) => head.has(w))) s = parts.slice(0, -1).join(", ");
  }
  if (brand) {
    const bw = words(brand).join(" "), m = /^([^,:\-–—]+)[,:\-–—]\s*(.+)$/.exec(s);
    if (bw.length >= 2 && m && words(m[1]!).join(" ") === bw && m[2]!.trim().length >= 3) s = m[2]!.trim();
    else if (!KEEP_BRAND_RE.test(brand)) {
      const rest = s.replace(new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:'s)?\\s+`, "i"), "").trim();
      if (rest !== s && rest.split(/\s+/).length >= 2 && rest.length >= 5) s = rest;
    }
  }
  s = s.replace(/^[,;:\-–—\s]+|[,;:\-–—\s]+$/g, "").replace(/\s+/g, " ").trim();
  return s && s[0]! >= "a" && s[0]! <= "z" ? s[0]!.toUpperCase() + s.slice(1) : s;
}

const SLOGAN_WORDS = new Set("flavored flavor organic natural original classic brain body bars bar protein high non fat nonfat".split(" "));
export function chooseBestName(offName: string, offGeneric: string, usdaDesc: string, brand: string): string {
  const oRaw = offName.trim() || offGeneric.trim(), uRaw = usdaDesc.trim();
  if (!oRaw) return cleanProductName(uRaw, brand);
  if (!uRaw) return cleanProductName(oRaw, brand);
  const oC = cleanProductName(oRaw, brand), uC = cleanProductName(uRaw, brand);
  if (!hasUsableName(oC)) return uC;
  if (!hasUsableName(uC)) return oC;
  const bw = new Set(words(brand).map(stem));
  const ows = [...new Set(words(oC).map(stem).filter((w) => !bw.has(w)))];
  const uws = [...new Set(words(uC).map(stem).filter((w) => !bw.has(w)))];
  // Prefer USDA's manufacturer description ONLY when OFF is short/generic (<=3 content words) and USDA adds real flavor/variant specificity without ugly inverted commas or SKU noise.
  const shared = ows.filter((w) => uws.includes(w)).length;
  const extraU = uws.filter((w) => !ows.includes(w) && !SLOGAN_WORDS.has(w) && !/^\d+$/.test(w)).length;
  if (ows.length >= 1 && ows.length <= 3 && shared >= Math.ceil(ows.length * 0.7) && extraU >= 1 && uws.length <= 10 && !uC.includes(",") && !/\b(?:each|case|box|pallet|pack\s+of|brain\s*\+\s*body)\b/i.test(uC)) return uC;
  const oW = words(oC).length, uW = words(uC).length;
  if (oW <= 2 && uW >= 3 && uW <= 12) return uC;
  if (uW <= 2 && oW >= 3 && oW <= 12) return oC;
  if (!isUpper(oRaw) && oW >= 2) return oC;
  if (!isUpper(uRaw) && uW >= 2) return uC;
  return oW >= 3 && oW <= 10 ? oC : uC;
}

export const brandCollapseKey = (brand: string | null | undefined) => words(brand ?? "").join("");

const BAD_LEAD_UNITS = new Set("serving servings serv serve portion portions porci porcion racion ea each unit unt unidad unidade item g gm grm gr gram grams kg mg oz onz oza ox ounce ounces fl fluid floz foz ml mlt milliliter milliliters cl dl l liter liters lb lbs pound pounds pt pint pints qt quart quarts gal gallon gallons inch in sec second seconds wt net per of".split(" "));
const CUT_PREP = new Set("of with in per from for about approx prepared as dry cooked uncooked unprepared drained plus".split(" "));
const UNIT_MAP: Record<string, string> = {
  tablespoon: "tbsp", tablespoons: "tbsp", tbsp: "tbsp", tbs: "tbsp", tb: "tbsp", thsp: "tbsp", tbl: "tbsp", tbp: "tbsp", table: "tbsp", cucharada: "tbsp", cda: "tbsp", cuillere: "tbsp", essloffel: "tbsp",
  teaspoon: "tsp", teaspoons: "tsp", tsp: "tsp", cucharadita: "tsp", cdta: "tsp", teeloffel: "tsp",
  pcs: "piece", pc: "piece", pce: "piece", plece: "piece", peice: "piece", pes: "piece", morceau: "piece", morceaux: "piece", pieza: "piece", stuck: "piece", pezzo: "piece",
  lata: "can", boite: "can", canette: "can", dose: "can", barre: "bar", barra: "bar", barrita: "bar", riegel: "bar",
  tasse: "cup", taza: "cup", verre: "glass", vaso: "glass", glas: "glass", bol: "bowl", tazon: "bowl",
  tranche: "slice", tranch: "slice", rebanada: "slice", scheibe: "slice", fetta: "slice", sllce: "slice",
  bouteille: "bottle", botella: "bottle", flasche: "bottle", bottiglia: "bottle", bolsa: "bag", sac: "bag", beutel: "bag", busta: "bag",
  pkg: "package", paquet: "packet", paquete: "packet", sachet: "packet", stickpack: "packet", cntr: "container", cont: "container", contalner: "container",
  galleta: "cookie", galletas: "cookie", keks: "cookie", cookle: "cookie", tortita: "pancake", panecillo: "roll", brotchen: "roll", oeuf: "egg", huevo: "egg", cuadrado: "square",
  pattie: "patty", patties: "patty", doughnut: "donut", filet: "fillet", pierogy: "pierogi", bowi: "bowl", sandwhich: "sandwich", sooop: "scoop", plzza: "pizza", wafel: "waffle", mallow: "marshmallow", hotdog: "hot dog", teabag: "tea bag",
  berries: "berry", strawberries: "strawberry", candies: "candy", gummies: "gummy", boxes: "box", pouches: "pouch", sandwiches: "sandwich", fries: "fry", loaves: "loaf",
};
const CONTAINER_UNITS = new Set("cup tbsp tsp can bottle bag box jar pouch packet package container carton tub tray bowl glass scoop pack slice piece stick envelope tin pot shot tube pod skillet kit".split(" "));
const ENGLISH_UNITS = new Set([
  ...CONTAINER_UNITS, "hot dog", "tea bag",
  ..."bar cookie pizza sandwich cracker chip link roll cake bun tortilla muffin meal egg bagel patty pie olive pretzel donut pop waffle biscuit cupcake wrap square pastry burrito meatball crisp burger brownie fillet bite loaf cube cone wafer shrimp ball flatbread frank sausage crust potato croissant pancake pita salad strip shell gummy pepper apple pudding date sheet danish nugget tamale taco spear pickle shake breadstick steak block truffle dumpling scone skewer cherry ravioli mint cane slider calzone naan gel twist tablet quiche parfait lollipop puff taquito straw bundle ring empanada drop macaron nut sub wedge spoon tostada fry tart tender rope matzo pierogi potsticker pocket ear enchilada biscotti stromboli wing turnover quesadilla bunny baguette heart marshmallow macaroon chop cutlet mushroom bomb crepe entree carrot drumstick creamer fritter arepa chimichanga cheesecake fig eclair orange brioche cluster mochi breast knot wrapper onion samosa noodle pinwheel clove crouton cap log pump pupusa finger beet meringue sprout sundae cobbler rib curl blondie oat almond kernel popper chunk treat dinner hunk omelet bao kabob apricot prune bean mandarin churro stroopwafel frittata bear peanut tomato disc chew popsicle crab scallop blintz whoopie kiwi flauta stalk toast floret roti strudel spray cornbread focaccia wiener berry strawberry candy".split(" "),
]);

export function parseServingCount(printed: string | undefined): Serving | undefined {
  if (!printed) return undefined;
  const head = printed.split("(")[0]!.replace(/^(?:about|approx\.?|approximately)\s+/i, "").trim();
  const m = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s+([^\d,;()]+)/.exec(head);
  if (!m) return undefined;
  const rawQty = m[1]!.trim();
  const mix = /^(\d+)\s+(\d+)\/(\d+)$/.exec(rawQty), frac = /^(\d+)\/(\d+)$/.exec(rawQty);
  const qty = mix ? Number(mix[1]) + Number(mix[2]) / Number(mix[3]) : frac ? Number(frac[1]) / Number(frac[2]) : Number(rawQty);
  if (!Number.isFinite(qty) || qty <= 0 || qty > 500) return undefined;
  const rawToks = words(m[2]!);
  if (!rawToks.length || BAD_LEAD_UNITS.has(rawToks[0]!) || (rawToks[1] && BAD_LEAD_UNITS.has(`${rawToks[0]} ${rawToks[1]}`))) return undefined;
  const cut = rawToks.findIndex((t) => CUT_PREP.has(t));
  const toks = cut >= 0 ? rawToks.slice(0, cut) : rawToks;
  const normTok = (t: string) => {
    const s = stem(t);
    for (const c of [UNIT_MAP[t], UNIT_MAP[s], t, s]) if (c && ENGLISH_UNITS.has(c)) return c;
    return undefined;
  };
  for (let i = 0; i < toks.length - 1; i++) {
    const pair = `${toks[i]} ${toks[i + 1]}`;
    if (pair === "tea bag" || pair === "hot dog") return { quantity: tidy(qty), unit: pair };
  }
  for (const t of toks) { const u = normTok(t); if (u && CONTAINER_UNITS.has(u)) return { quantity: tidy(qty), unit: u }; }
  for (let i = toks.length - 1; i >= 0; i--) { const u = normTok(toks[i]!); if (u) return { quantity: tidy(qty), unit: u }; }
  return undefined;
}

export const printedNum = (v: number) =>
  v === 0 ? 0 : Number(v.toPrecision(v >= 100 ? Math.trunc(v).toString().length : v >= 1 ? 3 : 2));

const OCR_NOISE_RE = /(?:https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|org|net|gov|co\.uk)\b|\b1?-?8(?:00|44|55|66|77|88)[-\s.]?\d{3}[-\s.]?\d{4}\b|\bnutrition\s+facts\b|\bservings?\s+per\s+container\b|\b(?:%\s*)?daily\s+value\b|\bcalories\s+from\s+fat\b|\btotal\s+fat\s+\d|\bsaturated\s+fat\s+\d|\bcholesterol\s+\d|\bsodium\s+\d+\s*mg\b|\btotal\s+carbohydrate\b|\b\d+%\s+\d+%|\b(?:distributed|manufactured|packed|imported)\s+(?:by|for)\b|\bquestions\s+(?:or|&)\s+comments\b|\bsatisfaction\s+guaranteed\b|\bvisit\s+us\s+at\b|\bcertified\s+nsf\b|\bhow2recycle\b|\bnet\s+wt\.?\b|\bcopyright\b|\btrademark\b|\bkeep\s+refrigerated\b|\*\s*\*|&(?:gt|lt);|>{3,}|[€£|{}~^_\\]|={2,}|\*{3,})/i;
const NON_EN_ING_RE = /^(?:ingr[eé]dients|zutaten|ingredientes|ingredienti)\s*:/i;

export function isCleanIngredients(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined;
  const s = raw.replace(/\s+/g, " ").trim().replace(/^ingredients\s*:\s*/i, "").trim();
  if (s.length < 3 || s.length > 4000 || OCR_NOISE_RE.test(s) || NON_EN_ING_RE.test(raw.trim())) return undefined;
  const letters = (s.match(/[a-zA-Z]/g) ?? []).length;
  if (letters < 3 || letters / s.length < 0.52) return undefined;
  if (/(?:^|\s)[a-zA-Z]\s+[a-zA-Z]\s+[a-zA-Z](?:\s|$)/.test(s) || (s.match(/%/g) ?? []).length >= 5) return undefined;
  return s;
}

/** Prefers USDA's manufacturer-submitted statement over OFF's OCR text, and omits noisy statements. */
export const pickCleanIngredients = (offIng: string | undefined, usdaIng: string | undefined) =>
  isCleanIngredients(usdaIng) ?? isCleanIngredients(offIng);
