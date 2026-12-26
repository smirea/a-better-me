import { contradiction } from "../../server/src/food/label";
import type { Serving } from "../../server/src/food/sizes";
import { stem, words } from "../../server/src/food/words";
import { scaled, type Nutrients } from "../../shared/food/nutrients";
import brands from "./label-brands.json";
import { tidy } from "./lib";

export type DropReason = "not_us" | "invalid_barcode" | "store_packed" | "no_usable_name" | "no_numbers_and_no_ingredients" | "supplement" | "non_food" | "stale" | "discontinued" | "reading_foreign" | "reading_notfood";
export type SourceRecord = { source: "off" | "usda"; date: string; perUnit: "g" | "mL"; servingQty: number | null; servingText?: string; nutrients: Nutrients; name: string; brand?: string; ingredients: string; categories?: string; modifiedBy?: string; isStaleUsdaCopy?: boolean };
export type MergedNutrition = { perUnit: "g" | "mL"; servingQty: number | null; servingText?: string; nutrients: Nutrients; primarySource: "off" | "usda" | "none"; date: string; macrosRescaled?: boolean; other?: { nutrients: Nutrients; perUnit: "g" | "mL"; servingQty: number | null; servingText?: string; macrosRescaled?: boolean; source: "open_food_facts" | "usda" } };

// Match whole brand names, including ambiguous names used for other foods ("prime rib").
function withBrands(pattern: RegExp, names: typeof brands.drinks) {
  const literal = (text: string) => text.split(" ").map(RegExp.escape).join("\\s+");
  const alternatives = names.map((brand) => typeof brand === "string" ? literal(brand) :
    literal(brand.name) + "(?!\\s+(?:" + brand.exceptBefore.map(literal).join("|") + "))");
  return new RegExp(pattern.source + "|\\b(?:" + alternatives.join("|") + ")\\b", pattern.flags);
}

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
const LOW_CAL_CARB_RE = /\b(inulin|chicory|resistant\s+(?:dextrin|starch|maltodextrin)|soluble\s+(?:corn|tapioca)\s+fiber|polydextrose|keto)\b/i;
const CAFFEINE_RE = /caffeine|coffee|tea\b|cocoa|cacao|chocolate|guarana|cola|kola|mate\b|guayusa|espresso|matcha|energy|pre-?workout|celsius|monster|red\s*bull|alani|bang|reign|rockstar|ghost|prime|bubbl'r|dr\.?\s*pepper|mountain\s*dew|mtn\s*dew|pepsi|coke|sunkist|barq/i;
const HIGH_NA_RE = withBrands(/\b(salt|salts|sel\b|kala\s+namak|season\w*|spice|rub|masala|curry\s+powder|bouillon|broth|stock|caldo|consomm[eé]|base|soy|tamari|shoyu|miso|baking\s+(?:soda|powder)|bicarbonate|electrolytes?|hydration|pickle|olive|anchov|caper|brine|cure|jerky|ham|bacon|salami|prosciutto|yeast|msg|glutamate|gravy|dip\s+mix|soup\s+mix|taco|chili\s+mix|ranch|marinade|sauce|mustard|worcestershire|teriyaki|fish\s+sauce|oyster\s+sauce|ramen|noodle\s+soup|dressing|pretzel|cracker|chip|popcorn|caviar|roe|seaweed|kelp|wakame|umeboshi|kimchi|sauerkraut|cheese|parmesan|feta|haloumi|halloumi|pastrami|corned\s+beef|pepperoni|sausage|hot\s+dog|frank|bologna|sardine|herring|kipper|smoked|salted|curry\s+paste|dashi|furikake|saz[oó]n|adobo|crab\s+boil|boil\b|condiment|tenderizer)\b/i, brands.saltyFoods);
const SALTY_LIQUID_OK_RE = withBrands(/\b(soup|broth|stock|bouillon|sauce|dressing|vinaigrette|marinade|glaze|brine|pickle|olive|kraut|kimchi|clam|oyster|tomato|vegetable|bloody\s+mary|michelada|margarita|martini|cooking\s+wine|season\w*|amino|soy|tamari|shoyu|miso|vinegar|concentrate|enhancer|bitters|shot|tonic|fermented|mayo|mayonnaise|ketchup|mustard|salsa|ranch|caesar|ketjap|picante|dip|spread|pesto|teriyaki|bbq|barbecue|worcestershire|buffalo)\b/i, brands.saltyDrinks);
const RTD_ELECTROLYTE_RE = withBrands(/\b(electrolytes?|hydration)\b/i, brands.electrolytes);
const FATTY_ACID_IDS = ["645", "646", "693", "851", "901", "902", "621", "629"] as const;
const TINY_CORRUPT_IDS = ["p", "f", "c", "269", "291", "539", "606", "307", "306", "301", "601"] as const;
const NON_PANEL_DV_IDS = ["312", "315", "317", "404", "405", "406", "410", "415", "417", "418", "421", "430"] as const;
const PANEL_MICRO_IDS = ["301", "303", "306", "328", "601", "693"] as const;
const CORE_PANEL_IDS = ["k", "p", "f", "c", "269", "291", "606", "307", ...PANEL_MICRO_IDS] as const;
const VOLUMES: Record<string, number> = { cup: 240, tbsp: 15, tsp: 5 };
const AVOIRDUPOIS_DRINK_ML: [number, number][] = [[226.796, 240], [340.194, 355], [453.592, 473], [566.99, 591]];
const drinkVolume = (grams: number) => AVOIRDUPOIS_DRINK_ML.find(([amount]) => Math.abs(grams - amount) <= 0.05)?.[1];
const ALCOHOL_RE = /\b(alcohol|vodka|rum|gin|whiskey|whisky|bourbon|scotch|tequila|mezcal|brandy|cognac|liqueur|wine|beer|ale|lager|ipa|stout|porter|pilsner|cider|hard\s+seltzer|seltzer|cocktail|margarita|mojito|sangria|sake|soju|prosecco|champagne|vermouth|absinthe|schnapps|amaro|aperol|campari|bitters|proof|abv|extract|en:alcoholic-beverages|en:beers|en:wines|en:spirits|kombucha|mirin|sherry|marsala)\b/i;
const isAlcoholicName = (name: string, cats = "", ing = "") => ALCOHOL_RE.test(`${name} ${cats} ${ing}`);
const isAlcoholic = (n: Nutrients, name: string, cats = "") =>
  Boolean((n["221"] && n["221"] >= 0.5) || ALCOHOL_RE.test(`${name} ${cats}`));
const USDA_IMPORTERS = new Set(["org-database-usda", "usda-ndb-import", "org-usda-test"]);
const BASE_OFF_BOTS = ["", ...USDA_IMPORTERS, "fix-code-bot", "categories-llm-bot", "roboto-app", "robotoff", "prepbot", "packbot", "tacinte", "system", "off-bot"];
const OFF_NON_NUTR_BOTS = new Set([...BASE_OFF_BOTS, "ecoscore-impact-estimator", "org-label-non-gmo-project"]);
const OFF_BOTS = new Set([...BASE_OFF_BOTS, "new-nutrition-bot", "openfoodfacts-contributors"]);
export const usdaImport = (creator = "", editors: string[] = []) =>
  USDA_IMPORTERS.has(creator.toLowerCase()) && editors.every((user) => OFF_BOTS.has(user));

const isNonNutrBot = (mod = "") => {
  const m = mod.toLowerCase().trim();
  return OFF_NON_NUTR_BOTS.has(m) || m.startsWith("fix-scanbot") || m.startsWith("org-");
};

const LIQUID_CAT_RE = /\b(beverage|drink|juice|soda|water|milk|coffee|tea|broth|stock|wine|beer|cider|kombucha|nectar|smoothie|lemonade|punch|oil|vinegar|soup|sauce|dressing)\b/i;
const USDA_DRINK_CAT_RE = /\b(beverage|drink|juice|soda|water|milk|coffee|tea|wine|beer|cider|kombucha|nectar|smoothie|lemonade|punch)\b/i;
const OFF_LIQUID_CAT_RE = /\ben:(beverages|drinks|juices|sodas|waters|milks|plant-milks|dairy-drinks|teas|coffees|broths|stocks|wines|beers|ciders|kombuchas|oils|vinegars|liquid-|fruit-juices|vegetable-juices|carbonated-drinks|energy-drinks|sports-drinks|sweetened-beverages|unsweetened-beverages|non-alcoholic-beverages|alcoholic-beverages)\b/i;
const OFF_SOLID_CAT_RE = /(?:^|,)en:(?:cheeses?|chocolates?|yogurts?|butters?|creams?|breads?|crackers?|chips|crisps|salty-snacks|sweet-snacks|pastas?|rices?|cereals?|breakfast-cereals|bars?|cookies?|biscuits|cakes?|candies|meats?|fishes?|seafood|poultries|nuts|seeds|beans|legumes|fruits?|vegetables?|flours?|powders?|mixes|snacks|desserts|ice-creams|spreads|fermented-milk)(?:,|$)/i;
const SOLID_NAME_RE = /\b(rice|pasta|noodles?|spaghetti|macaroni|gnocchi|flour|rolled\s+oats|oatmeal|cereal|granola|quinoa|couscous|barley|lentils?|garbanzos?|chick\s*peas?|beans?|peas?|chocolate\s+chips?|morsels?|cheese|parmesan|cheddar|mozzarella|pecorino|romano|havarti|gouda|brie|feta|gruyere|provolone|ricotta|yogurt|oatgurt|skyr|butter(?!milk)|margarine|shortening|spread|crackers?|(?:potato|tortilla|corn|apple|banana|pita|veggie|kettle)\s+chips?|(?:veggie|potato|cheese)\s+straws?|puffs?|pretzels?|popcorn|bread|tortillas?|bagels?|cookies?|(?:protein|granola|energy|cereal|snack|fruit|nut)\s+bars?|chicken|beef|pork|turkey|salmon|tuna|shrimp|steak|bacon|sausage|ham|jerky|bologna|salami|pepperoni|pastrami|prosciutto|meatballs?|tofu|salad|baking\s+(?:soda|powder)|(?:sea|kosher|table|iodized|himalayan|celtic|finishing|garlic|onion|seasoned)\s+salt|(?:chia|flax|sunflower|pumpkin|hemp|sesame)\s*seeds?|peanuts?|almonds?|cashews?|walnuts?|pecans?|pistachios?|macadamias?|mixed\s+nuts?)\b/i;
const LIQUID_NAME_RE = /(?:milk\b|\b(oil(?!\s+(?:spread|veggie|chip|cracker|popcorn|straw))|juice|broth|stock|sauce|dressing|vinegar|water|soda(?!\s+cracker)|cola|seltzer(?!'s)|tonic|punch|spritz|tea|coffee|drink|drinkable|beverage|syrup|nectar|smoothie|shake|creamer|wine|beer|soup|liquid|extract|glaze|marinade|cider|kombucha|kefir|lemonade|cream(?!\s+cheese)|salsa|dip|gravy|stew|chili|chowder|bisque|latte|espresso|matcha|chai|quencher|ginger\s*ale)\b)/i;
const ML_RE = /(?:^|[\d\s(/])(ml|mlt|cl|dl|l|fl\.?\s*oz|oza)\b/i;
const printedVolume = (text: string) => ML_RE.test(text) && !/\b(makes|prepared|reconstituted|diluted|tea\s+bag|pod)\b/i.test(text);
const G_RE = /(?:^|[\d\s(/])(g|gm|grm|kg|oz|onz|lb|lbs)\b/i;
const LIQUID_DRINK_RE = withBrands(/\b(soda|cola|water|juice|milk|(?:oat|almond|soy|coconut|cashew|hemp|rice|pea)\s*milk|tea|coffee|cold\s+brew|latte|espresso|beer|ale|lager|ipa|stout|porter|pilsner|wine|cider|kombucha|lemonade|limeade|punch|nectar|energy\s+drink|protein\s+drink|clear\s+protein|drinkable\s+(?:greek\s+)?yogurt|sparkling|seltzer(?!'s)|protein\s+shake|nutrition(?:al)?\s+shake|milk\s*shake|smoothie|broth|stock|kefir|yerba\s+mate|thirst\s+quencher|beverage|drink|malt|hydration|electrolyte|root\s+beer|ginger\s+ale|tonic|club\s+soda|coconut\s+water|creamer|vinegar|olive\s+oil|avocado\s+oil|canola\s+oil|vegetable\s+oil|sesame\s+oil|sunflower\s+oil|grapeseed\s+oil|corn\s+oil|peanut\s+oil|soybean\s+oil|safflower\s+oil|mct\s+oil|cooking\s+oil|oil\s+spray|syrup|half\s*(&|and)\s*half|heavy\s+cream|whipping\s+cream|eggnog|horchata|chai|matcha\s+latte)\b/i, brands.drinks);
const SHAKE_RE = withBrands(/\b(shake|drink|milk|latte|coffee|smoothie|beverage|creamer)\b/i, brands.shakes);
const NOT_LIQUID_RE = withBrands(/\b(powder|mix|bar|bars|smoothie\s+melts?|cracker|chip|chips|cereal|granola|candy|gumm|chew|cheese|butter(?!milk)\s+(?:stick|spread|tub|salted|unsalted|with)|plant\s+butter|peanut\s+butter|almond\s+butter|margarine|shortening|spread|cream\s+cheese|baking\s+(?:soda|powder)|(?:table|kosher|iodized|himalayan|celtic|finishing|garlic|onion|seasoned)\s+salt|bread|oatmeal|pasta|rice|bean|beans|garbanzo|chick\s*pea|seed|seeds|nut|nuts|meat|chicken|beef|pork|turkey|fish|tuna|salmon|bologna|salami|pepperoni|pastrami|prosciutto|salad|ice\s+cream|gelato|sorbet|frozen\s+dessert|pudding|(?:ice|cake|freezer|otter|fudge|freeze|fruit|cream|yogurt|keto|cookie|oat)\s+pops?|popsicles?|bag|bags|pods?|k-?cup|ground\s+coffee|whole\s+bean|coffee\s+bean|instant\s+coffee|tea\s+bag|loose\s+leaf|(?<!from\s)concentrate|bouillon|cube|base|seasoning|spice|rub|flour|crust|dough|waffle|pancake|muffin|donut|bagel|tortilla|wrap|pizza|soup|chili|stew|burrito|sandwich|meal|bowl|bite|bites|puff|puffs|(?:veggie|potato|cheese)\s+straws?|pretzel|popcorn|jerky|sausage|bacon|ham|noodle|ramen|biscuit|wafer|marshmallow|frosting|icing|gelatin|flax|chia|hemp|supplement|capsule|tablet|gummy|pre-?workout|stick\s+pack|packet|drops|mints?|gum\b|fruit\s+snack|dried|freeze-?dried|canned\s+(?:tuna|chicken|salmon|beans|corn|peas|peaches|pears|pineapple)|in\s+water|in\s+oil|packed\s+in|coconut\s+(?:oil|butter|flour|flakes?|shredded|chips?|sugar|cream)|chocolate\s+(?:bar|chip|chips|morsel|candy|truffle|bite|cookie|cake|brownie|spread|syrup|covered))\b/i, brands.solids);
const DENSE_LIQUID_OK_RE = /\b(oil|syrup|honey|molasses|agave|creamer|liqueur|liquor|vodka|rum|gin|whiskey|whisky|bourbon|scotch|tequila|brandy|cognac|spirit|concentrate|glaze|dressing|vinaigrette|mayo|mayonnaise|sauce|condensed\s+milk|evaporated\s+milk|heavy\s+cream|whipping\s+cream|half\s*(&|and)\s*half|ghee|extract|vinegar|marinade|tahini|pesto|egg\s*nog)\b/i;
const FL_OZ_ML = [15, 30, 118.294, 147.868, 177.441, 207.014, 226.792, 226.796, 236.588, 240, 250, 266.162, 295.735, 311.844, 325, 325.308, 330, 340, 340.194, 354.882, 355, 360, 414, 414.029, 450, 473, 473.176, 480, 500, 591, 591.47];
const isFlOzQty = (q: number | null) => Boolean(q && FL_OZ_ML.some((v) => Math.abs(q - v) <= 0.6));
const isYogurtDrinkName = (text: string) => /\b(yogurt|oatgurt|skyr)\b/i.test(text) && /\b(drink|drinkable|shake|smoothie|kefir|beverage)\b/i.test(text);
const isSolidName = (name: string) => {
  if (!name) return false;
  if (/\b(yogurt|oatgurt|skyr)\b/i.test(name) && !isYogurtDrinkName(name)) return true;
  if (/\b(butter(?!milk)|margarine|shortening)\b/i.test(name) && !/\b(syrup|shake|drink|smoothie|latte|coffee|tea|creamer|soda|beer|cider|wine|liqueur|juice|beverage|milk|broth|soup|sauce|glaze|extract|oil\s+spray)\b/i.test(name)) return true;
  if (/\b(baking\s+(?:soda|powder)|bologna|salami|pepperoni|(?:veggie|potato|cheese)\s+straws?|garbanzo|chick\s*pea|pre-?workout)\b/i.test(name) && !/\b(protein\s+drink|clear\s+protein|energy\s+drink|sports\s+drink)\b/i.test(name)) return true;
  return SOLID_NAME_RE.test(name) && !LIQUID_NAME_RE.test(name) && !LIQUID_DRINK_RE.test(name);
};

/** Single solid/liquid unit inference for Open Food Facts rows (shared by `ingest.ts` and `build.ts`). */
export function inferOffUnit(serving: string, qty: string, cats: string, name = ""): "g" | "mL" {
  if (isSolidName(name) && !(OFF_LIQUID_CAT_RE.test(cats) && !OFF_SOLID_CAT_RE.test(cats))) return "g";
  const paren = /\(([^)]+)\)/.exec(serving)?.[1] ?? "";
  if (paren) {
    if (ML_RE.test(paren)) return "mL";
    if (G_RE.test(paren)) return "g";
  }
  if (ML_RE.test(serving)) return "mL";
  if (G_RE.test(serving)) return "g";
  if (ML_RE.test(qty)) return "mL";
  if (/(?:^|[\d\s(/])(g|gm|grm|kg|lb|lbs)\b/i.test(qty)) return "g";
  if (/(?:^|[\d\s(/])oz\b/i.test(qty) && OFF_LIQUID_CAT_RE.test(cats) && !OFF_SOLID_CAT_RE.test(cats)) return "mL";
  return "g";
}

/** Single solid/liquid unit inference for USDA rows (shared by `ingest.ts`). */
export function inferUsdaUnit(rawUnit: string, hh: string, pkg: string, cat: string): ["g" | "mL", number] {
  const u = rawUnit.trim().toUpperCase();
  if (u === "ML" || u === "MLT") return ["mL", 0];
  if (u === "G" || u === "GRM" || u === "GM") return ["g", 0];
  // Never treat `cup` alone as liquid: USDA files yogurt, cereal, nuts, beans, cheese and produce in cups.
  const explicitVol = /\b(ml|mlt|fl\.?\s*oz|oza|liter|litre|gal|gallon|quart|pint)\b/i;
  const weightOnlyPkg = /\b\d+(?:\.\d+)?\s*(g|gm|grm|kg|lb|lbs)\b/i.test(pkg) && !explicitVol.test(pkg);
  const liq = explicitVol.test(`${hh} ${pkg}`) || (LIQUID_CAT_RE.test(cat) && !weightOnlyPkg);
  return [liq && !/\b\d+(?:\.\d+)?\s*(g|gm|grm|lb|lbs)\b/i.test(hh) && (!weightOnlyPkg || explicitVol.test(hh)) ? "mL" : "g", u ? 1 : 0];
}

function normalizeLiquidUnit(
  perUnit: "g" | "mL", serv: number | null, servText: string, name: string, brand: string, cats: string, source: "off" | "usda",
): "g" | "mL" {
  if (perUnit === "mL") return "mL";
  const text = `${brand} ${name}`;
  // When both a drink name and an ounce conversion agree, check the food itself for
  // solid forms. "Cotton candy" describes the flavor in "Cotton Candy Protein Soda".
  const description = serv && drinkVolume(serv) && LIQUID_DRINK_RE.test(name)
    ? name.replace(/\b(cotton candy|pumpkin spice|hemp|mint)\b/gi, "") : text;
  if (NOT_LIQUID_RE.test(description)) return "g";
  const isYogurtDrink = isYogurtDrinkName(text) || (/\ben:yogurts\b/i.test(cats) && /\b(drink|drinkable|shake|smoothie|kefir|beverage)\b/i.test(text));
  if (/(?:^|,)en:(?:chips|crisps|salty-snacks|sweet-snacks|crackers|cookies|biscuits|bars|cereals|chocolates|candies|cheeses|meats|breads)(?:,|$)/i.test(cats)) return "g";
  if (/(?:^|,)en:yogurts(?:,|$)/i.test(cats) && !isYogurtDrink) return "g";
  if (/\b(yogurt|oatgurt|skyr)\b/i.test(text) && !isYogurtDrink) return "g";
  if (/\b(cake|cookie|cookies|brownie)\b/i.test(text) && !SHAKE_RE.test(text)) return "g";
  const usdaDrinkCat = source === "usda" && USDA_DRINK_CAT_RE.test(cats) && !/\b(powder|mix|tea\s+bag|condensed\s+soup|soup|cheese|butter|spread|yogurt|ice\s+cream|frozen\s+yogurt|mayo|mayonnaise|dressing|sauce)\b/i.test(`${cats} ${text}`);
  const printedMl = printedVolume(servText);
  if (!isYogurtDrink && !LIQUID_DRINK_RE.test(text) && !usdaDrinkCat && !printedMl && !/\ben:(beverages|drinks|sodas|waters|juices|milks|plant-milks|teas|coffees|energy-drinks|sports-drinks|alcoholic-beverages|beers|wines)\b/i.test(cats)) return "g";
  if (/\b(bag|bar|piece|gumm|candy|cookie|cracker)\b/i.test(servText)) return "g";
  if (serv && serv <= 15 && !printedMl && /\b(milk|juice|soda|cola|water|tea|coffee|lemonade|beer|wine|kombucha|beverage|drink|shake|hydration|electrolyte|energy)\b/i.test(text) && !/\b(creamer|concentrate|syrup|oil|vinegar|extract|espresso|shot|enhancer)\b/i.test(text)) return "g";
  if (source === "off" || printedMl || isFlOzQty(serv) || /\b(can|bottle|fl\.?\s*oz|cup|tbsp|tsp|glass|carton|drink)\b/i.test(servText)) return "mL";
  return "g";
}

/** Single solid/liquid resolver for `build.ts`: infers unit, keeps 14 g/mL oil tbsp in `g`, promotes liquids filed as `g`, and flips dense solids filed as `mL` back to `g`. */
export function resolveUnit(opts: {
  source: "off" | "usda"; rawUnit?: "g" | "mL"; serv: number | null; servText: string; qty?: string;
  name: string; brand: string; cats: string; nutrients: Nutrients;
}): "g" | "mL" {
  const full = `${opts.brand} ${opts.name}`;
  // USDA's "Frozen Fruit & Fruit Juice Concentrates" includes strawberries weighed in
  // grams. A category or cup measure alone cannot turn an explicit weight into a volume.
  if (opts.source === "usda" && opts.rawUnit === "g" && !ML_RE.test(opts.qty ?? "") && !printedVolume(opts.servText) &&
      (G_RE.test(opts.qty ?? "") || !isFlOzQty(opts.serv) || !LIQUID_DRINK_RE.test(opts.name))) return "g";
  let unit: "g" | "mL" = opts.source === "off"
    ? opts.rawUnit ?? inferOffUnit(opts.servText, opts.qty ?? "", opts.cats, opts.name)
    : (opts.rawUnit === "mL" && !isSolidName(opts.name) ? "mL" : "g");
  // Oils labeled per 14 g (1 tbsp ≈ 15 mL) stay in `g`, even when OFF typed `14 mL`.
  const isOilTbsp = /\boil\b/i.test(full) && !NOT_LIQUID_RE.test(full) && opts.serv != null && Math.abs(opts.serv - 14) <= 0.5;
  if (opts.source === "off" && unit === "mL" && opts.serv === 14 && /\boil\b/i.test(opts.name)) unit = "g";
  else if (!isOilTbsp) unit = normalizeLiquidUnit(unit, opts.serv, opts.servText, opts.name, opts.brand, opts.cats, opts.source);
  return unit === "mL" && (opts.nutrients.k ?? 0) > 250 && (opts.nutrients.k ?? 0) <= 955 && !DENSE_LIQUID_OK_RE.test(full) ? "g" : unit;
}

const TINY_SERVING_OK_RE = /\b(spice|salt|pepper|seasoning|herb|rub|cinnamon|garlic|onion|paprika|cumin|oregano|basil|thyme|turmeric|ginger|clove|nutmeg|curry|chili\s+powder|spray|mint|mints|gum\b|sweetener|stevia|monk\s+fruit|splenda|sucralose|aspartame|erythritol|allulose|extract|yeast|baking\s+(?:powder|soda)|cream\s+of\s+tartar|tea\s+bag|pod|k-?cup|espresso|instant\s+coffee|drop|drops|bitters|tabasco|hot\s+sauce|food\s+color|saffron|vanilla\s+bean|bouillon|tic\s+tac|altoids)\b/i;

/** Fixes obvious multi-serving strings (`10 serving (430 g)`), package-weight serving bugs (`453g` with `1 serving (14 g)`), and broken `<= 1` servings. */
export function normalizeServingQty(serv: number | null, servText: string | undefined, name = "", kcal100 = 0): number | null {
  if (!serv || serv <= 0) return serv;
  // Some US cereal panels give dry nutrition per 100 g but weigh the serving with milk. A dry portion
  // from the other source can still be used. Subtracting a guessed weight for the milk would change it.
  if (serv >= 100 && kcal100 >= 300 && /\bwith\b.*\bmilk\b/i.test(servText ?? "")) return null;
  if (serv <= 1.2 && !TINY_SERVING_OK_RE.test(name)) return null;
  // Corrupted `8 fl oz` typed as `8 g` on milk/juice/soda/drinks
  if (serv <= 15 && /\b(milk|juice|soda|cola|lemonade|kombucha|coconut\s+water|energy\s+drink|sports\s+drink|protein\s+shake)\b/i.test(name) && !/\b(powder|mix|concentrate|creamer|evaporated|condensed|syrup|bar|candy|gumm|cookie|cheese|chocolate)\b/i.test(name) && /\bg\b/i.test(servText ?? "")) return null;
  if (serv >= 200 && servText) {
    const trimmed = servText.trim();
    const m = /^(\d+)\s+servings?\s*\(/i.exec(trimmed);
    if (m) {
      const count = Number(m[1]);
      if (count >= 2 && count <= 50 && serv / count >= 5) return tidy(serv / count);
    }
    const p = /^1\s+serving\s*\(\s*(\d+(?:\.\d+)?)\s*(g|ml)\s*\)$/i.exec(trimmed);
    if (p) {
      const w = Number(p[1]);
      if (w >= 2 && w <= 500 && serv > w * 1.8) return tidy(w);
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
    // E.g. a teaspoon of mustard can print 5 kcal while each macro rounds to 0 g.
    // Per-100 values in the sources are rounded to the nearest whole kcal.
    if (n.k > 30 && n.p === 0 && n.f === 0 && n.c === 0 && (!serv || (serv >= 5 && Math.abs(n.k - 500 / serv) > 0.5))) {
      return `${tidy(n.k)} kcal with 0 g macros`;
    }
    // `c` is total carbohydrates on US/CA panels (and after single-source cleaning), so fiber is already inside `c`.
    const macroK = 4 * n.p + 9 * n.f + 4 * n.c;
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

function rescaleByServing(n: Nutrients, serv: number, keep: (id: string, v: number) => boolean): Nutrients {
  const factor = 100 / serv, out: Nutrients = {};
  for (const [id, v] of Object.entries(n)) out[id] = keep(id, v) ? v : tidy(v * factor);
  const fixSub = (sub: string, parent: string) => {
    const sv = out[sub], pv = out[parent], raw = n[sub];
    if (sv === undefined || pv === undefined || sv <= pv + 1.5) return;
    // Mixed panels can already have a per-100 sub-nutrient beside per-serving macros; keep it when it fits as-is and rounds cleanly per serving.
    const perServ = raw !== undefined ? (raw * serv) / 100 : NaN;
    if (raw !== undefined && raw <= pv + 1.5 && perServ >= 0.4 && Math.abs(perServ - Math.round(perServ * 2) / 2) <= 0.08) out[sub] = raw;
    else delete out[sub];
  };
  fixSub("269", "c");
  fixSub("291", "c");
  fixSub("606", "f");
  fixSub("539", "269");
  return out;
}

/** Rescales all non-k nutrients by `100 / serv` and drops any garbled sub-nutrient exceeding its parent. */
export const rescaleMacrosByServing = (n: Nutrients, serv: number) => rescaleByServing(n, serv, (id) => id === "k");

/** Rescales all nutrients (including `k`, keeping ABV-derived `221` alcohol when <=20) from per-serving to per-100. */
export const rescaleAllByServing = (n: Nutrients, serv: number) => rescaleByServing(n, serv, (id, v) => id === "221" && v <= 20);

const excessAlcohol = (n: Nutrients) => n["221"] !== undefined && n.k !== undefined && 7 * n["221"] > 1.25 * n.k + 5;

/** Rounding or filling in missing nutrients from a second label can put a part above its total.
 * Keep the total and leave that part unknown, including on the individual package's label. */
export function withoutExcess(nutrients: Nutrients): Nutrients {
  let n = nutrients;
  const omit = (id: string) => {
    if (n === nutrients) n = { ...n };
    delete n[id];
  };
  for (const [part, total] of [["269", "c"], ["291", "c"], ["539", "269"], ["539", "c"], ["606", "f"], ["693", "f"]] as const) {
    if (n[part]! > n[total]!) omit(part);
  }
  if (excessAlcohol(n)) omit("221");
  return n;
}

const DISQUALIFY_SERVING_PAREN_RE = /[,&+|]|\b(and|with|or|per|makes|prepared|cooked|baked|reconstituted|recon\.?|mixed|drained|edible|diluted|dry\s+mix|net\s+wt|package\s+wt|pkg\.?\s*wt|frosted|unpopped|popped)\b/i;

function rescaleNutrientsBy(n: Nutrients, factor: number): Nutrients {
  const out: Nutrients = {};
  for (const [id, v] of Object.entries(n)) out[id] = id === "221" && v <= 20 ? v : tidy(v * factor);
  return out;
}

/** Some records divide the printed amounts by the bag weight, or even by the calorie count.
 * Correct the divisor only when the rest of the panel also points to the printed serving. */
function repairServingFromEvidence(src: SourceRecord) {
  const { servingQty: serv, perUnit: unit } = src, n = { ...src.nutrients };
  const unchanged = { servingQty: serv, nutrients: n, rescaled: false };
  if (!serv) return unchanged;
  if (unit === "mL") {
    // An exact multiple of 28.3495 here means ounces of weight were used for fluid ounces.
    const ml = drinkVolume(serv);
    if (ml) return { servingQty: ml, nutrients: rescaleNutrientsBy(n, serv / ml), rescaled: true };
  }
  const hh = src.servingText?.trim() ?? "";
  const m = /^[^()]+\(\s*(\d+(?:\.\d+)?)\s*(g|gm|grm|ml|mlt)\s*\)$/i.exec(hh);
  if (!m || DISQUALIFY_SERVING_PAREN_RE.test(hh)) return unchanged;
  const pVal = Number(m[1]), pUnit = m[2]!.toLowerCase().startsWith("m") ? "mL" : "g";
  const ratio = serv / pVal;
  if (pVal < 2 || pVal > 1500 || pUnit !== unit || (ratio <= 1.25 && ratio >= 0.8) || !Object.keys(n).length) return unchanged;
  const count = parseServingCount(hh);
  const volTarget = count && VOLUMES[count.unit] ? VOLUMES[count.unit]! * count.quantity : undefined;
  // Leave plausible half-cups with a typo like "1/2 Cup (13g)" and counts like "2 sandwiches (241g)" alone.
  if (volTarget && Math.abs(serv - volTarget) <= 0.15 * volTarget && Math.abs(pVal - volTarget) > 0.3 * volTarget) return unchanged;
  if (count && count.quantity >= 2 && !volTarget && Math.abs(pVal / count.quantity - serv) <= 0.06 * serv) return unchanged;
  const cand = rescaleNutrientsBy(n, ratio);
  const origBad = Boolean(checkLabelContradiction(n, unit, serv, src.name, src.categories));
  const candOk = !checkLabelContradiction(cand, unit, pVal, src.name, src.categories);
  const macroKeys: [string, number][] = [["p", 1], ["f", 0.5], ["c", 1]];
  const rServ = roundness(n, serv / 100), rPVal = roundness(n, pVal / 100);
  // For large servings (>=150), USDA's integer rounding of per-100 kcal blurs k*serv/100; check 2-decimal macros too.
  const rServMacro = roundness(n, serv / 100, macroKeys), rPValMacro = roundness(n, pVal / 100, macroKeys);
  const roundAtServ = rServ < 0.08 || (serv >= 150 && rServMacro < 0.06 && rPValMacro > 0.2);
  const notRoundAtPVal = rPVal > 0.18 || (serv >= 150 && rPValMacro > 0.2);
  const volMatchesPVal = Boolean(volTarget && Math.abs(pVal - volTarget) <= 0.1 * pVal && Math.abs(serv - volTarget) > 0.25 * volTarget);
  const kcalAsServ = n.k !== undefined && Math.abs(n.k - 100) <= 2 && serv >= 20 && rServ < 0.12;
  const roundServing = n.k && roundAtServ && ((serv >= pVal * 1.4 && notRoundAtPVal) || volMatchesPVal);
  if (candOk && (origBad || kcalAsServ || roundServing)) return { servingQty: tidy(pVal), nutrients: cand, rescaled: true };
  if (!origBad && !candOk && serv >= pVal * 1.4 && (rPVal < 0.15 || serv === 100) &&
    !checkLabelContradiction(n, unit, pVal, src.name, src.categories)) unchanged.servingQty = tidy(pVal);
  return unchanged;
}

function cleanSingleSource(src: SourceRecord, pre = repairServingFromEvidence(src)): { nutrients: Nutrients; servingQty: number | null; macrosRescaled: boolean; repaired: boolean; hadAppGuesses: boolean; hadExtremeMicro: boolean } {
  const n: Nutrients = pre.nutrients;
  const unit = src.perUnit, serv = pre.servingQty, maxPfc = unit === "mL" ? 151.5 : 106.5;
  const microServ = serv || 100;
  // Detect calorie-app guessed profiles: `255`/`209` on OFF, OR >=3 non-panel DV micros below 1% DV per serving.
  const tinyNonPanelDv = src.source === "off"
    ? NON_PANEL_DV_IDS.filter((id) => n[id] !== undefined && n[id]! > 0 && (n[id]! * microServ) / 100 < 0.01 * DV[id]!).length
    : 0;
  const hadAppGuesses = src.source === "off" && (n["255"] !== undefined || n["209"] !== undefined || tinyNonPanelDv >= 3);
  let macrosRescaled = false, repaired = pre.rescaled, hadExtremeMicro = false;

  // 0. Strip calorie-app guessed micronutrients (`255`/`209` or sub-1%-DV imputed micros on OFF), tiny exponent glitches, and source-less rare nutrients
  for (const id of TINY_CORRUPT_IDS) if (n[id] !== undefined && n[id]! > 0 && n[id]! < 1e-4) delete n[id];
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
  if (n["221"] !== undefined) {
    const explicitAlc = /\b(beer|wine|cider|seltzer|ale\b|lager|stout|ipa\b|pilsner|porter|kombucha|vodka|rum\b|gin\b|whisk|bourbon|scotch|tequila|brandy|cognac|liqueur|liquor|champagne|prosecco|sake|soju|mead|sangria|cocktail|margarita|mimosa|non-?alcoholic|0\.0%)\b/i.test(`${src.name} ${src.categories}`);
    if ((n["221"] < 0.5 && !explicitAlc) || (!isAlcoholicName(src.name, src.categories, src.ingredients) && (n["221"] < 2 || Boolean(src.ingredients)))) delete n["221"];
  }
  for (const id of ["sa", "er", "xy", "ma", "so"] as const) {
    if (n[id] !== undefined && ((src.ingredients && !POLYOL_RE.test(src.ingredients)) || (id === "sa" && n[id]! < 0.25 && !POLYOL_RE.test(src.name)))) delete n[id];
  }
  if (n.au !== undefined && src.ingredients && !ALLULOSE_RE.test(src.ingredients)) delete n.au;
  if (n["262"] !== undefined && n["262"] > 0) {
    if ((src.ingredients && !CAFFEINE_RE.test(`${src.brand ?? ""} ${src.name} ${src.categories ?? ""} ${src.ingredients}`)) || (unit === "mL" && n["262"] > 150)) delete n["262"];
  }

  const alc = isAlcoholic(n, src.name, src.categories);

  // 1a. Calories per 100 beside macros per serving (OFF-only): rescale non-k nutrients by 100/serv when that fits calories
  if (src.source === "off" && !alc && serv && serv >= 5 && serv <= 92 && n.k !== undefined && n.k >= 40 && n.p !== undefined && n.f !== undefined && n.c !== undefined) {
    const macroK = 4 * n.p + 9 * n.f + 4 * n.c;
    const macroKeys: [string, number][] = [["p", 1], ["f", 0.5], ["c", 1]];
    // Net-carb entries (`c < fiber`) explain their calories via `2 * fiber` and belong in step 3's carb repair, not serving rescaling.
    const netCarbExplainsK = n["291"] !== undefined && n["291"] >= 1 && n.c < n["291"] - 1
      && n.k <= macroK + 2 * n["291"] + Math.max(25, 0.15 * (macroK + 2 * n["291"])) + roundSlackK(n, serv);
    const bigMacros = macroKeys.filter(([id]) => n[id]! >= 1);
    const r1 = roundness(n, 1, macroKeys), r1Big = roundness(n, 1, bigMacros), rServBig = roundness(n, serv / 100, bigMacros);
    const hasPer100Macro = bigMacros.some(([id, step]) => {
      const v = n[id]!;
      return Math.abs(v - Math.round(v / step) * step) / step > 0.15
        && Math.abs(v * (serv / 100) - Math.round((v * (serv / 100)) / step) * step) / step < 0.1;
    });
    if (!netCarbExplainsK && n.k > macroK + Math.max(25, 0.15 * macroK) + roundSlackK(n, serv) && r1 < 0.22 && !(r1Big > 0.05 && rServBig <= r1Big) && !hasPer100Macro) {
      const cand = rescaleMacrosByServing(n, serv);
      const sp = cand.p!, sf = cand.f!, sc = cand.c!, sMk = 4 * sp + 9 * sf + 4 * sc;
      const sLeast = 4 * sp + 9 * sf + 4 * (cand["269"] ?? 0), sFib = cand["291"] ?? 0;
      const sLow = sFib + (cand.sa ?? 0) + (cand.er ?? 0) + (cand.xy ?? 0) + (cand.ma ?? 0) + (cand.so ?? 0) + (cand.au ?? 0);
      const lowCalText = `${src.name} ${src.ingredients}`;
      const hasLowCalIng = POLYOL_RE.test(lowCalText) || ALLULOSE_RE.test(lowCalText) || LOW_CAL_CARB_RE.test(lowCalText);
      const sMinK = hasLowCalIng ? sLeast : 4 * sp + 9 * sf + 4 * Math.max(0, sc - sLow);
      const candSlack = roundSlackK(cand, serv);
      const maxScaledPfc = serv >= 20 && unit === "g" ? 105 : maxPfc;
      const fitsHi = n.k <= sMk + Math.max(25, 0.15 * sMk) + candSlack;
      const fitsLo = n.k >= sLeast * 0.78 - 20 && n.k >= sMinK - Math.max(25, 0.15 * sMinK) - candSlack;
      if (sp + sf + sc <= maxScaledPfc && fitsHi && fitsLo && !checkLabelContradiction(cand, unit, serv, src.name, src.categories)) {
        for (const k of Object.keys(n)) delete n[k];
        Object.assign(n, cand);
        macrosRescaled = true;
        repaired = true;
      }
    }
  }

  // 1b. kJ filed as kcal (skip small-serving records with <=955 kcal and broken-carb records so serving-size errors don't mimic 4.184)
  if (!alc && n.k !== undefined && n.k >= 80 && n.k <= 3800 && (n.k > 955 || !serv || serv >= 80) && n.p !== undefined && n.f !== undefined && n.c !== undefined && !(n["269"] !== undefined && n["269"] > n.c + 1.5)) {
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

  // 2. Sodium (`307`) & Potassium (`306`) off by 1000, plus implausible sodium on ready-to-drink beverages and non-seasoning solids
  const labelText = `${src.brand ?? ""} ${src.name} ${src.categories ?? ""}`;
  const isHighNa = HIGH_NA_RE.test(labelText);
  if (n["307"] !== undefined) {
    const na = n["307"];
    const rtdDrink = unit === "mL" && (serv === null || serv >= 60) && !SALTY_LIQUID_OK_RE.test(labelText);
    const rtdElec = rtdDrink && RTD_ELECTROLYTE_RE.test(labelText);
    const rtdCap = rtdElec ? (serv === null ? 3000 : 1000) : 600;
    if (na > 45_000) {
      const f = tidy(na / 1000);
      if (f <= 43_000 && (!rtdDrink || f <= rtdCap) && (f <= 15_000 || isHighNa)) n["307"] = f; else delete n["307"];
    } else if (
      (rtdDrink && na > rtdCap)
      || ((na > 10_000 || (na * (serv || 100)) / 100 > 5000) && !isHighNa)
      || (na > 0 && na < 1 && /\bsalt\b/i.test(src.ingredients))
    ) {
      delete n["307"];
    }
  }
  if (n["306"] !== undefined) {
    const kv = n["306"];
    if (kv > 55_000) { const f = tidy(kv / 1000); if (f <= 15_000) n["306"] = f; else delete n["306"]; }
    else if (kv > 20_000 && !/\b(salt|potassium|electrolyte|cream of tartar|baking|yeast|bouillon|seasoning)\b/i.test(labelText)) delete n["306"];
  }

  // 3. Duplicate minerals, impossible iron, unit-mixup vitamins/minerals, fatty-acid/fat and sugar/fiber/carb contradictions
  for (const t of TRACE_MIN) if (n[t] !== undefined && n[t]! >= 10 && MACRO_MIN.some((m) => n[m] === n[t])) delete n[t];
  if (n["303"] !== undefined && n["303"] > 200) { delete n["303"]; hadExtremeMicro = true; }
  const isFort = FORTIFIED_OR_RICH_RE.test(labelText);
  for (const [id, most] of Object.entries(MOST_PER_SERVING)) {
    const v = n[id];
    if (v === undefined) continue;
    const perServ = (v * microServ) / 100;
    const dv = DV[id];
    const extraCap = (id === "415" && !/\b(energy|yeast|cereal|electrolyte|vitamin|pre-?workout|celsius|monster|red\s+bull|alani|prime|liquid\s+i\.?v|bar\b|powder|shake)\b/i.test(`${src.brand ?? ""} ${src.name}`) && perServ > 5)
      || (id === "401" && /\b(protein\s+shake|milk\s*shake|yogurt)\b/i.test(src.name) && perServ > 400)
      || (id === "301" && v > 1500 && !/\b(cheese|parmesan|powder|mix|baking|sardine|sesame|tahini|tofu|chia|supplement|milk\s+powder|whey|protein\s+powder)\b/i.test(`${src.brand ?? ""} ${src.name}`));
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
      if (n.k !== undefined && 4 * (n.p ?? 0) + 4 * (n.c ?? 0) >= n.k - 10) { delete n["606"]; repaired = true; } else delete n.f;
    } else if (n.f !== undefined && n.f > 0 && n["606"] > n.f + 1.5) {
      const mk = 4 * (n.p ?? 0) + 9 * n.f + 4 * (n.c ?? 0);
      if (n.k === undefined || Math.abs(mk - n.k) <= Math.max(40, 0.25 * n.k)) { delete n["606"]; repaired = true; }
    }
    if (n.f === undefined && n["645"] !== undefined && n["646"] !== undefined) {
      const sum = tidy(n["606"] + n["645"] + n["646"] + (n["693"] ?? 0));
      if (!checkLabelContradiction({ ...n, f: sum }, unit, serv, src.name, src.categories)) n.f = sum;
    }
  }
  if (n.f !== undefined) {
    for (const id of FATTY_ACID_IDS) {
      if (n[id] !== undefined && ((n.f === 0 && n[id]! > 0) || n[id]! > n.f + 1.5)) delete n[id];
    }
  }
  if (n.c !== undefined && n["291"] !== undefined && n["291"] >= 1 && n.c < n["291"] - 1) {
    const fib = n["291"], sumC = tidy(n.c + fib);
    const mkAvail = 4 * (n.p ?? 0) + 9 * (n.f ?? 0) + 4 * n.c;
    // Avoid turning 0-carb fat/protein/spice items (e.g. butter with app-guessed fiber) into carb foods,
    // and avoid doubling carbs when calories already sit below available-carb energy (`c` already includes low-cal carbs/fiber).
    const fatProteinFitsK = n.c === 0 && n.k !== undefined && 4 * (n.p ?? 0) + 9 * (n.f ?? 0) >= n.k - 15;
    const availExceedsK = n.k !== undefined && (n.k < mkAvail - roundSlackK(n, serv) || (n.k < mkAvail && n.c >= 0.8 * fib));
    const usdaNotNet = src.source === "usda" && (n.k === undefined || n.k <= mkAvail + 10);
    if (!fatProteinFitsK && !availExceedsK && !usdaNotNet && fib <= 95 && (n.p ?? 0) + (n.f ?? 0) + sumC <= maxPfc && !checkLabelContradiction({ ...n, c: sumC }, unit, serv, src.name, src.categories)) { n.c = sumC; repaired = true; }
    else { delete n["291"]; repaired = true; }
  }
  if (n.c !== undefined && n["269"] !== undefined) {
    if (n["269"] > n.c + 1.5 || (n.c === 0 && n["269"] > 0 && (serv === null || (serv >= 10 && (n["269"] * serv) / 100 >= 0.5)))) {
      const mk = 4 * (n.p ?? 0) + 9 * (n.f ?? 0) + 4 * n.c;
      if (n.c === 0 || n.k === undefined || Math.abs(mk - n.k) <= Math.max(40, 0.25 * n.k)) { delete n["269"]; repaired = true; }
    }
  }
  if (n["539"] !== undefined) {
    if (n["539"] > 100 || (n["269"] !== undefined && n["539"] > n["269"] + 1.5) || (n.c !== undefined && n["539"] > n.c + 1.5) || (n["269"] === 0 && n["539"] > 0)) {
      delete n["539"];
    }
  }
  // OFF sometimes records the grams in a whole beer as its percentage by volume.
  // A conflicting percentage is unreliable. A zero-calorie alcoholic drink is unreliable too.
  if (excessAlcohol(n)) {
    if (n.k === 0 && isAlcoholicName(src.name, src.categories, src.ingredients)) delete n.k;
    delete n["221"];
  }
  return { nutrients: n, servingQty: serv, macrosRescaled, repaired, hadAppGuesses, hadExtremeMicro };
}

const macrosClose = (a: Nutrients, b: Nutrients) => (["k", "p", "f", "c"] as const).every((id) => {
  const va = a[id], vb = b[id];
  return va === undefined || vb === undefined || Math.abs(va - vb) <= Math.max(id === "k" ? 15 : 2, 0.25 * Math.max(va, vb));
});
const macrosAgree = (a: Nutrients, b: Nutrients) => (["k", "p", "f", "c"] as const).every((id) => {
  const va = a[id], vb = b[id];
  return va === undefined || vb === undefined || Math.abs(va - vb) <= Math.max(id === "k" ? 10 : 1.5, 0.1 * Math.max(va, vb));
});
const macroCount = (n: Nutrients) => (["k", "p", "f", "c"] as const).filter((id) => n[id] !== undefined).length;
const microCount = (n: Nutrients) => PANEL_MICRO_IDS.filter((id) => n[id] !== undefined).length;
const coreCount = (n: Nutrients) => CORE_PANEL_IDS.filter((id) => n[id] !== undefined).length;

/** Revisions arrive newest first. A sparse import can displace a full panel even if it omitted
 * calories or the serving text. Keep the newest unless a more complete revision agrees with it. */
function pickUsdaRevision(revisions: SourceRecord[]) {
  let best: { rev: SourceRecord; res: ReturnType<typeof cleanSingleSource> } | undefined;
  for (const rev of revisions) {
    const res = cleanSingleSource(rev), n = res.nutrients;
    if (!Object.keys(n).length || checkLabelContradiction(n, rev.perUnit, res.servingQty, rev.name, rev.categories)) continue;
    if (best) {
      const current = best.res.nutrients;
      if (best.rev.perUnit !== rev.perUnit) continue;
      const samePortion = current.k === undefined && best.res.servingQty && res.servingQty &&
        macrosClose(scaled(current, best.res.servingQty / 100), scaled(n, res.servingQty / 100));
      if (!samePortion && !macrosClose(current, n)) continue;
      const addsDetails = !best.rev.servingText && !microCount(current) && microCount(n) &&
        (rev.servingText || coreCount(n) >= coreCount(current) + 3);
      if (macroCount(n) < macroCount(current) || (macroCount(n) === macroCount(current) && !addsDetails)) continue;
      if (current.k !== undefined && n.k === undefined) continue;
    }
    best = { rev, res };
    if (macroCount(n) === 4 && (rev.servingText || microCount(n))) break;
  }
  return best;
}

export function mergeNutrition(off: SourceRecord | null, usdaRevs: SourceRecord[]): MergedNutrition {
  const chosen = pickUsdaRevision(usdaRevs), usda = chosen?.rev ?? usdaRevs[0] ?? null;
  if (!off && !usda) return { perUnit: "g", servingQty: null, nutrients: {}, primarySource: "none", date: "" };
  if (!off || !usda) {
    const only = (off ?? usda)!, res = chosen?.res ?? cleanSingleSource(only);
    const contra = checkLabelContradiction(res.nutrients, only.perUnit, res.servingQty, only.name, only.categories);
    return { perUnit: only.perUnit, servingQty: res.servingQty, servingText: only.servingText, nutrients: contra ? {} : res.nutrients, primarySource: contra ? "none" : only.source, date: only.date, macrosRescaled: res.macrosRescaled };
  }

  const offPre = repairServingFromEvidence(off), usdaPre = repairServingFromEvidence(usda);
  const offN = offPre.nutrients, usdaN = usdaPre.nutrients;
  const sameUnit = off.perUnit === usda.perUnit;
  const serv = usdaPre.servingQty ?? (sameUnit ? offPre.servingQty : null), perUnit = usda.perUnit;
  const maxPfc = perUnit === "mL" ? 151.5 : 106.5;
  let offServRepaired = false, usdaServRepaired = false;

  // A gram of a food and a milliliter of it can have different nutrient densities.
  if (sameUnit) {
    // Check whether one source put per-serving values in the per-100 fields.
    if (serv && serv >= 120 && offN.k && usdaN.k && offN.k > 15 && usdaN.k > 15) {
      const t = serv / 100, r = offN.k / usdaN.k, offHi = Math.abs(r - t) / t <= 0.15, usdaHi = Math.abs(1 / r - t) / t <= 0.15;
      if (offHi || usdaHi) {
        const [hi, lo] = offHi ? [offN, usdaN] : [usdaN, offN];
        const macroMatches = (["p", "f", "c"] as const).some((id) => hi[id] !== undefined && lo[id] !== undefined && lo[id]! >= 0.5 && Math.abs(hi[id]! / lo[id]! - t) / t <= 0.25);
        const clearlyPerServing = t >= 1.5 || (roundness(hi, 1) < 0.08 && roundness(lo, t) < 0.08 && roundness(hi, t) > 0.25);
        if (macroMatches && clearlyPerServing && roundness(hi, 1) <= roundness(hi, t)) {
          for (const k of Object.keys(hi)) hi[k] = tidy(hi[k]! / t);
          if (offHi) offServRepaired = true; else usdaServRepaired = true;
        }
      }
    } else if (serv && serv >= 5 && serv <= 85 && offN.k && usdaN.k && offN.k > 15 && usdaN.k > 15) {
      const t = serv / 100, offLo = Math.abs(offN.k / usdaN.k - t) / t <= 0.12, usdaLo = Math.abs(usdaN.k / offN.k - t) / t <= 0.12;
      if (offLo || usdaLo) {
        const [lo, hi] = offLo ? [offN, usdaN] : [usdaN, offN];
        const hiKPerServ = hi.k! * t;
        const hiKRound = Math.abs(hiKPerServ - Math.round(hiKPerServ / 5) * 5) <= 1.2;
        const macroMatches = (["p", "f", "c"] as const).some((id) => lo[id] !== undefined && hi[id] !== undefined && hi[id]! >= 2 && Math.abs(lo[id]! / hi[id]! - t) / t <= 0.25);
        // Never scale an already-round-per-serving USDA record up to match an app-guessed or non-round OFF record (e.g. 2x eggs at 50g).
        const safeTarget = offLo || (roundness(lo, t) > 0.15 && hi["255"] === undefined && hi["209"] === undefined);
        const clearlyPerServing = hiKRound && safeTarget && roundness(lo, 1) < 0.08 && roundness(hi, t) < 0.12 && (t <= 0.65 || roundness(lo, t) > 0.22);
        if (macroMatches && clearlyPerServing) {
          // Handle mixed labels (e.g. per-bar macros beside per-100g sub-nutrients) by only scaling keys closer to `t * hi[id]` than `hi[id]`.
          const scaledLo: Nutrients = {};
          for (const [id, v] of Object.entries(lo)) {
            const hv = hi[id];
            const already100 = hv !== undefined && hv > 0 && Math.abs(v - hv) <= Math.abs(v - hv * t) * 0.5;
            scaledLo[id] = (id === "221" && v <= 20) || already100 ? v : tidy(v / t);
          }
          const loSrc = offLo ? off : usda;
          if ((scaledLo.p ?? 0) + (scaledLo.f ?? 0) + (scaledLo.c ?? 0) <= maxPfc && !checkLabelContradiction(scaledLo, loSrc.perUnit, serv, loSrc.name, loSrc.categories)) {
            for (const k of Object.keys(lo)) delete lo[k];
            Object.assign(lo, scaledLo);
            if (offLo) offServRepaired = true; else usdaServRepaired = true;
          }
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
    const nearNum = (a: number | undefined, b: number | undefined, abs: number, rel: number) =>
      a === undefined || b === undefined || Math.abs(a - b) <= Math.max(abs, rel * Math.max(a, b));
    // Only Open Food Facts carries EU/available-carb entries beside USDA total-carb labels; never overwrite USDA carbs from OFF,
    // and only replace OFF carbs when the rest of the panel describes the same formulation and stays valid.
    if (
      offN.c !== undefined && usdaN.c !== undefined && offN["291"] !== undefined && offN["291"] >= 2
      && usdaN.c > offN.c
      && Math.abs(offN.c + offN["291"] - usdaN.c) <= 1.5 + 0.05 * usdaN.c
      && usdaN.c - offN.c >= offN["291"] * 0.75
      && nearNum(offN.k, usdaN.k, 20, 0.12) && nearNum(offN.p, usdaN.p, 1.5, 0.15)
      && nearNum(offN.f, usdaN.f, 1.5, 0.15) && nearNum(offN["291"], usdaN["291"], 1.5, 0.2)
      && (offN.p ?? 0) + (offN.f ?? 0) + usdaN.c <= maxPfc
      && !checkLabelContradiction({ ...offN, c: usdaN.c }, off.perUnit, offPre.servingQty ?? serv, off.name, off.categories)
    ) {
      offN.c = usdaN.c;
      offServRepaired = true;
    }
    for (const [a, b, aSrc, aServ] of [[offN, usdaN, off, offPre.servingQty], [usdaN, offN, usda, usdaPre.servingQty]] as const) {
      if (a["606"] && a.f === undefined && b.f !== undefined && b.f >= a["606"] - 1 && nearNum(a.p, b.p, 2, 0.25) && nearNum(a.c, b.c, 2, 0.25) && !checkLabelContradiction({ ...a, f: b.f }, aSrc.perUnit, aServ, aSrc.name, aSrc.categories)) a.f = b.f;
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
  }

  const offRes = cleanSingleSource(off, offPre), usdaRes = cleanSingleSource(usda, usdaPre);
  const offC = offRes.nutrients, usdaC = usdaRes.nutrients;
  const offOk = Object.keys(offC).length > 0 && !checkLabelContradiction(offC, off.perUnit, offRes.servingQty, off.name, off.categories);
  const usdaOk = Object.keys(usdaC).length > 0 && !checkLabelContradiction(usdaC, usda.perUnit, usdaRes.servingQty, usda.name, usda.categories);
  if (!offOk && !usdaOk) return { perUnit, servingQty: serv, servingText: usda.servingText || off.servingText, nutrients: {}, primarySource: "none", date: off.date >= usda.date ? off.date : usda.date };

  // Prefer manufacturer-submitted USDA whenever macros agree, OFF has all-zero macros while USDA has real kcal, OFF is incomplete/missing serving text on close macros, or OFF was bot-touched / app-guessed / repaired / had extreme micro errors.
  const offCore = coreCount(offC), usdaCore = coreCount(usdaC);
  const offAllZero = (offC.k ?? 0) === 0 && (offC.p ?? 0) === 0 && (offC.f ?? 0) === 0 && (offC.c ?? 0) === 0 && (usdaC.k ?? 0) >= 10;
  const usdaMissingMacro = macroCount(usdaC) < macroCount(offC);
  const usdaCleanerClose = macrosClose(offC, usdaC) && usda.date >= "2022" && (usdaCore > offCore + 1 || (!off.servingText && Boolean(usda.servingText)));
  const usdaPreferred = (offC.k === undefined || usdaC.k !== undefined) && (
    macrosAgree(offC, usdaC) || offAllZero || usdaCleanerClose || off.isStaleUsdaCopy || (offC.k === undefined && usdaC.k !== undefined) ||
    (!usdaMissingMacro && !usdaServRepaired && (
      offServRepaired || offRes.repaired || offRes.hadAppGuesses || offRes.hadExtremeMicro ||
      isNonNutrBot(off.modifiedBy) || !off.date || (Boolean(usda.date) && usda.date >= off.date)
    )));
  const primary: "off" | "usda" = offOk && !usdaOk ? "off" : usdaOk && !offOk ? "usda" : usdaPreferred ? "usda" : "off";

  const pSrc = primary === "off" ? off : usda, sSrc = primary === "off" ? usda : off;
  const pRes = primary === "off" ? offRes : usdaRes, sRes = primary === "off" ? usdaRes : offRes;
  const pN = primary === "off" ? offC : usdaC, sN = primary === "off" ? usdaC : offC, sOk = primary === "off" ? usdaOk : offOk;
  const merged: Nutrients = { ...pN };
  if (sameUnit && sOk && macrosClose(pN, sN)) {
    const restrictFill = primary === "usda" && offRes.hadAppGuesses;
    for (const [id, val] of Object.entries(sN)) {
      if (merged[id] !== undefined) continue;
      if (restrictFill && !PANEL_OR_ADDITIVE.has(id)) continue;
      if ((id === "606" || (FATTY_ACID_IDS as readonly string[]).includes(id)) && ((merged.f === 0 && val > 0) || (merged.f !== undefined && val > merged.f + 1.5))) continue;
      if ((id === "269" || id === "291") && ((merged.c === 0 && val > 0) || (merged.c !== undefined && val > merged.c + 1.5))) continue;
      if (id === "539" && (((merged["269"] === 0 || merged.c === 0) && val > 0) || (merged["269"] !== undefined && val > merged["269"] + 1.5) || (merged.c !== undefined && val > merged.c + 1.5))) continue;
      if (!checkLabelContradiction({ ...merged, [id]: val }, pSrc.perUnit, pRes.servingQty ?? sRes.servingQty, pSrc.name, pSrc.categories)) merged[id] = val;
    }
  }
  const winServ = pRes.servingQty ?? (sameUnit ? sRes.servingQty : null);
  const secServMatches = Boolean(pRes.servingQty && sRes.servingQty && Math.abs(sRes.servingQty - pRes.servingQty) <= 0.05 * pRes.servingQty && sSrc.perUnit === pSrc.perUnit);
  const winServText = pRes.servingQty ? (pSrc.servingText || (secServMatches ? sSrc.servingText : undefined)) : (sameUnit ? sSrc.servingText : undefined);
  return {
    perUnit: pSrc.perUnit, servingQty: winServ, servingText: winServText, nutrients: merged, primarySource: primary,
    date: pSrc.date, macrosRescaled: pRes.macrosRescaled,
    ...(sOk && { other: { nutrients: sN, perUnit: sSrc.perUnit, servingQty: sRes.servingQty, servingText: sSrc.servingText, macrosRescaled: sRes.macrosRescaled, source: sSrc.source === "off" ? "open_food_facts" : "usda" } }),
  };
}

// --- Filters, text & serving cleaning ---

const PLACEHOLDERS = new Set("unknown test testing n/a na none null undefined product food item placeholder asdf xxx xxxx delete deleted error sample misc miscellaneous grocery groceries other unnamed no name noname temp tbd pending keto wavy deli site umm lab body like love mom baby core fuel flow reds ace eggd spag ready".split(" "));
const SHORT_OK_NO_VOWEL = new Set("bbq tvp mrp pb pb2 mct msg ipa v8 a1 7up mm mms".split(" "));
const SHORT_FOOD_NOUN = new Set("milk egg eggs tuna rice cola pea peas cake soda beer tofu ghee guac chia pear crab ham lamb beef ziti orzo okra kale oat oats feta skyr udon pita roti soup corn mayo pie wrap dip nut nuts ice whey evoo taco chex nido nuun ag1 tuc lomo gyro yuca maiz puri kvas mylk gob lomi brie jam tea rum gin rye yam yams cod eel fig figs plum date bean pork duck veal".split(" "));
const STORE_ONLY_BRAND_RE = /^(?:trader\s+joe'?s?|great\s+value|kirkland(?:\s+signature)?|member'?s\s+mark|good\s*&\s*gather|simple\s+truth|365(?:\s+by\s+whole\s+foods\s+market)?|whole\s+foods\s+market|kroger|publix|meijer|wegmans|h-?e-?b|aldi|walmart|target|costco|sprouts|save\s+on\s+foods|our\s+family|giant\s+eagle|redner'?s?|wawa|food\s+lion|winco|signature\s+select|marketside|essential\s+everyday|nature'?s\s+promise|bowl\s*&\s*basket|hy-?vee|safeway|albertsons|shoprite|stop\s*&\s*shop|hannaford|giant|food\s+city|schnucks|frys|ralphs|fred\s+meyer|smith'?s?|king\s+soopers)$/i;

export function hasUsableName(name: string, brand = ""): boolean {
  const s = name.trim(), lower = s.toLowerCase().replaceAll(/[^a-z0-9\s/]/g, "").trim();
  const letters = s.match(/[a-zA-Z]/g);
  if (!lower || PLACEHOLDERS.has(lower) || !letters || letters.length < 2 || (/^\d{6,}/.test(s) && letters.length < 4)) return false;
  if (/^(.)\1{2,}$/.test(lower)) return false;
  if (lower.length <= 4 && !SHORT_FOOD_NOUN.has(lower) && !SHORT_OK_NO_VOWEL.has(lower)) {
    if (/(.)\1\1/.test(lower) || !/[aeiouy]/.test(lower)) return false;
    if (brand) {
      const bNorm = words(brand).join(""), bInit = words(brand).map((w) => w[0]).join("");
      if (bNorm.length > lower.length && (bNorm.startsWith(lower) || bInit === lower)) return false;
    }
  }
  if (brand) {
    const bw = words(brand).join(" "), nw = words(s).join(" ");
    if (STORE_ONLY_BRAND_RE.test(brand.trim()) && nw === bw) return false;
    if (/\bby\s+/i.test(brand) && bw.length > nw.length && bw.startsWith(`${nw} `) && nw.split(" ").length <= 2) return false;
  }
  return true;
}

const USDA_SUPP_CATS = new Set(["Vitamins", "Minerals", "Herbal Supplements", "Digestive & Fiber Supplements", "Fatty Acid Supplements", "Antioxidant Supplements", "Amino Acid Supplements", "Ayurvedic Supplements", "Green Supplements", "Health Supplements and Vitamins", "Vitamins/Minerals/Nutritional Supplements", "Health Care", "Nutritional Supplements", "Children's Nutritional Supplements"]);
const OFF_SUPP_RE = /\b(en:dietary-supplements|en:vitamin-supplements|en:vitamins|en:mineral-supplements|en:multivitamin-and-mineral-supplements|en:vitamin-and-mineral-supplements|en:vitamin-supplement|en:vitamin-mineral-combinations|en:supplement|en:supplements|en:appetite-control|en:herbal-supplements|en:probiotics|en:fish-oil-supplements|en:omega-3-supplements|en:food-supplements)\b/i;
const PILL_FORM_RE = /\b(softgels?|caplets?|lozenges?|tinctures?|veg\s*caps?|veggie\s*caps?|vcaps?|sublingual|capsules?|tablets?|tabs\b|pills?|cough\s*drops?|throat\s*drops?)\b/i;
const FISH_OIL_RE = /\b(fish\s*oil|krill\s*oil|cod\s*liver\s*oil|omega-?3\s*(?:fish|krill|algae|oil|epa|dha|triple|ultra|softgel|caps?|gumm|supplement)?|flaxseed\s*oil\s*(?:softgel|caps?|supplement)|evening\s*primrose\s*oil)\b/i;
const PURE_SUPP_NAME_RE = /\b(multivitamin|multi-?vitamin|daily\s+multi|prenatal\s*(?:vitamin|multi|1-?daily)|one\s+a\s+day|centrum\s+silver|vitamin\s+[a-ek0-9]\b|vit(?:\.\s*|\s+)[a-ek0-9]\b|d3\s*\+\s*k2|b-?12\b|b-?complex|magnesium|zinc\b|melatonin|ashwagandha|coq-?10|ubiquinol|glucosamine|chondroitin|berberine|quercetin|resveratrol|l-?theanine|gaba\b|5-?htp|valerian|saw\s*palmetto|milk\s*thistle|st\.?\s*john|lactase|biotin|folic\s*acid|folate|selenium|chromium|calcium\s*\d|turmeric\s*curcumin|propolis|elderberry\s*(?:gumm|syrup|extract|caps?|lozenge)|hair\s*skin\s*(?:and|&)\s*nails|immune\s*support|sleep\s*support|joint\s*support|detox\s+cleanse|colon\s+cleanse|latte\s+cleanse|adabolic|ada\s+bolic|collagen\s*\+\s*aloe|amino\s+k\.?e\.?m\.?)\b/i;
const REAL_FOOD_NAME_RE = /\b(protein|whey|casein|collagen|creatine|bar\b|bars\b|puff\b|puffs\b|shake\b|shakes\b|milkshake|smoothie|milk\b|yogurt|yoggies|cottage\s+cheese|cheese\b|granola|cereal|oatmeal|oats\b|chips?\b|crackers?|cookies?|brownie|wafer|pancake|waffle|bread|pasta|biscotti|soda\b|kombucha|tea\b|coffee|espresso|water\b|juice\b|lemonade|drink\b|beverage|electrolyte|hydration|peanut\s+powder|pbfit|pb2|salt\b|seasoning|spice|cinnamon|cacao|chocolate|candy|trail\s+mix|deluxe\s+mix|nuts?\b|seeds?\b|flax|chia|hemp|broth|soup|sauce|liquid\s+aminos|coconut\s+aminos|honey|syrup|greens?\b|supergreens?|superfoods?|fiber|psyllium|metamucil|benefiber|meal\s+replacement|pre-?workout|bcaa|eaa|amino)\b/i;
const REAL_FOOD_CAT_RE = /\b(en:protein-bars|en:protein-shakes|en:protein-powders|en:bars|en:cereal-bars|en:milks|en:yogurts|en:fermented-milk-products|en:fermented-drinks|en:kombuchas|en:sodas|en:chips-and-fries|en:breakfast-cereals|en:granolas|en:cheeses|en:beverages|en:plant-based-foods)\b/i;
const ACTIVE_RE = /\b(vitamin\s+[a-ek0-9]\b|vit(?:\.\s*|\s+)[a-ek0-9]\b|magnesium|zinc|calcium|iron|selenium|chromium|biotin|folate|folic\s*acid|niacin|thiamin|riboflavin|b-?12\b|b-?6\b|b-?complex|d-?3\b|k-?2\b|omega-?3|fish\s*oil|krill\s*oil|cod\s*liver|flaxseed\s*oil|evening\s*primrose|probiotic|prebiotic|acidophilus|lactobacillus|melatonin|ashwagandha|turmeric|curcumin|coq-?10|ubiquinol|elderberry|echinacea|glucosamine|chondroitin|msm|berberine|quercetin|resveratrol|l-?theanine|gaba|5-?htp|valerian|saw\s*palmetto|milk\s*thistle|ginseng|ginkgo|maca\s*root|st\.?\s*john|digestive\s*enzyme|lactase|chlorella|chlorophyll|garcinia|tongkat|shilajit|rhodiola|astragalus|lion'?s?\s*mane|reishi|cordyceps)\b/i;

const FOOD_USDA_CAT_RE = /\b(candy|chocolate|cookies|biscuits|milk|cheese|yogurt|snacks|cereal|bread|pasta|seasoning|drinks|beverages|juices|tea|coffee|soup|broth|sauces|meat|poultry|seafood|fruits|vegetables|nuts|seeds)\b/i;

/** Drops non-food supplements (vitamins, minerals, fish oil, pills, herbal extracts) while keeping real food, drinks, protein/collagen, and creatine. */
export function isSupplement(
  name: string, offCats: string, usdaCat: string, brand = "", nutrients?: Nutrients, servQty?: number | null,
): boolean {
  const txt = `${brand} ${name}`.trim();
  const isFoodTablet = /\b(coffee|espresso|k-?cup|tea|nespresso|keurig|hot\s+chocolate|chocolate\s+tablet|bouillon|broth|electrolyte|hydration|nuun)\b/i.test(txt) || (Boolean(usdaCat) && !USDA_SUPP_CATS.has(usdaCat) && FOOD_USDA_CAT_RE.test(usdaCat));
  const isCreatine = /\bcreatine\b/i.test(txt);
  if (PILL_FORM_RE.test(txt) && !isFoodTablet) return true;
  if (FISH_OIL_RE.test(txt) && !/(?:milk\b|\bmix\b|\bgranola\b|\bbars?\b|\byogurt\b|\bbread\b|\begg|\bsalmon\b|\bsardine|\btuna\b|\bwalnut|\bchia\b|\bflaxseed\s+meal)/i.test(txt)) return true;
  const isVitGummy = /\bgumm(?:y|ies)\b/i.test(txt) && (PURE_SUPP_NAME_RE.test(txt) || /\b(probiotic|prebiotic|vitamin|multivitamin|daily\s+multi|fiber|greens\b|supergreens?|superfoods?|sleep|calm|stress|immune|collagen|acv|apple\s+cider|elderberry)\b/i.test(txt)) && !isCreatine;
  if (isVitGummy) return true;
  if (isCreatine) return false;
  const isFortifiedFood = /\b(with|plus|\+|added|enriched|fortified|good\s+source\s+of)\s+(?:calcium|vitamin|iron|zinc|probiotic|prebiotic|omega|fiber|protein|immune\s+support)\b/i.test(txt);
  const isTeaOrDrinkCat = /\b(en:teas|en:herbal-teas|en:beverages|en:sodas|en:kombuchas|en:milks|en:yogurts|en:candies)\b/i.test(offCats) || /\b(traditional\s+medicinals|pedialyte|propel)\b/i.test(txt);
  const hasRealFoodWord = isFortifiedFood || isTeaOrDrinkCat || /(?:milk\b|\bprotein\b|\bwhey\b|\bbars?\b|\bpuffs?\b|\bshakes?\b|\bmilkshake\b|\byogurt\b|\bcereal\b|\bgranola\b|\bbread\b|\bbiscotti\b|\bjuice\b|\borange\b|\bapple\b|\bfruit\b|\bveggie\b|\bprunes?\b|\btea\b|\bcoffee\b|\bsoda\b|\bkombucha\b|\bwater\b|\bdrink\b|\bbeverage\b|\bchips?\b|\bcrackers?\b|\bcookies?\b|\bcheese\b|\boatmeal\b|\bsmoothie\b|\bcollagen\b|\bliquid\s+aminos\b|\bcoconut\s+aminos\b|\bsalt\b|\bseasoning\b|\bcinnamon\b|\bcacao\b|\btrail\s+mix\b|\bdeluxe\s+mix\b)/i.test(txt);
  if (PURE_SUPP_NAME_RE.test(txt) && !hasRealFoodWord) return true;
  const k = nutrients?.k ?? 0, p = nutrients?.p ?? 0;
  const hasFoodMacros = servQty && servQty > 0
    ? ((k * servQty) / 100 >= 30 || (p * servQty) / 100 >= 3)
    : (k >= 100 || p >= 8);
  if (hasFoodMacros) return false;
  if (REAL_FOOD_NAME_RE.test(txt) || REAL_FOOD_CAT_RE.test(offCats)) return false;
  if (usdaCat && !USDA_SUPP_CATS.has(usdaCat)) return false;
  return USDA_SUPP_CATS.has(usdaCat) || OFF_SUPP_RE.test(offCats) || (/\b(drops|liquid\s+extract|extract|chewables?|chews|supplement|\d[\d,]*\s*(?:iu|mcg|mg))\b/i.test(txt) && ACTIVE_RE.test(txt));
}

const NON_FOOD_CAT_RE = /\b(en:non-food-products|en:cosmetics|en:personal-care|en:pet-food|en:dog-food|en:cat-food|en:medicines|en:over-the-counter-drugs|en:tobacco|Other Pet Food)\b/i;
const NON_FOOD_NAME_RE = /\b(pain\s*(&|and)\s*fever|acetaminophen|ibuprofen|naproxen|aspirin|allergy\s*relief|cold\s*(&|and)\s*flu|cough\s*syrup|antacid|laxative|hand\s*cream|crema\s*manos|body\s*lotion|body\s*wash|shampoo|conditioner|hand\s*soap|krems[aå]pe|toothpaste|mouthwash|deodorant|antiperspirant|laundry\s*detergent|dish\s*soap|all\s+free\s+clear|tide\s+pods?|downy|fabric\s+softener|dryer\s+sheets?|clorox|lysol|windex|dawn\s+dish|cascade\s+dish|palmolive|cigarettes?|tobacco|marlboro|dog\s*(food|treats?|biscuits?|chews?)|cat\s*(food|treats?|litter)|pet\s*food|gift\s*card|waxed\s*floss|dental\s*floss|candylicious\s*bubbles|cbd\s+oil)\b/i;
const NON_FOOD_ING_RE = /\b(behentrimonium|cetyl\s+alcohol|sodium\s+lauryl\s+sulfate|sodium\s+laureth\s+sulfate|cocamidopropyl|dimethicone|hair\s+conditioner|hydrating\s+conditioner|arthritis\s+pain)\b/i;
export const isNonFood = (name: string, brand: string, offCats: string, usdaCat: string, ingredients = "") =>
  NON_FOOD_CAT_RE.test(offCats) || NON_FOOD_CAT_RE.test(usdaCat) || NON_FOOD_NAME_RE.test(`${brand} ${name}`) || (Boolean(ingredients) && NON_FOOD_ING_RE.test(ingredients));

const NA_TAGS = new Set(["en:united-states", "en:canada", "en:mexico", "en:puerto-rico", "en:virgin-islands-of-the-united-states", "en:united-states-minor-outlying-islands", "en:world"]);
const NON_EN_SCRIPT_RE = /\p{Script=Arabic}|\p{Script=Cyrillic}|\p{Script=Greek}|\p{Script=Hebrew}|\p{Script=Devanagari}|\p{Script=Thai}|\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}/u;
const CENTRAL_EU_DIACRITIC_RE = /[łŁřŘěĚůŮőŐűŰąĄęĘśŚćĆźŹżŻńŃšŠčČžŽðÐþÞğĞıİşŞūŪāĀēĒīĪōŌ]/;
const NORDIC_DIACRITIC_RE = /[äöåÄÖÅ]/;
const UNAMBIGUOUS_NON_EN_RE = /\b(fritada\s+de|en\s+salsa\s+verde|r[oô]ti\s+de\s+porc|p[aâ]t[eé]\s+de\s+foie|nuggets\s+v[eé]g[eé]tal|k[uü]rbisw[uü]rfel|filet\s+de\s+sardine|con\s+cobertura|gschn[aä]tzlets|farinha\s+de\s+trigo|semilla\s+de\s+chia|miel\s+pura|origine\s+del\s+latte|siero\s+di\s+latte)\b/i;
const NON_EN_WORDS_RE = /\b(eau\s+(min[eé]rale|gazeuse|de\s+table)|lait\s+(frais|demi|entier|uht|[eé]cr[eé]m[eé])|fromage\s+(blanc|herbes)|pains?\s+au|go[uû]t\s+chocolat|bl[eé]\s+complet|sans\s+sucres?|demi[- ]?[eé]cr[eé]m[eé]|sauce\s+tomate|au\s+basilic|fr[eè]res|zutaten\s*:|vollmilch|edelvollmilch|weizenmehl|speisesalz|trinkwasser|sonnenblumen[oö]l|oliven[oö]l|traubenzucker|brathering|zwiebeln|fructosesirup|mit\s+(?:salz|kalbfleisch|s[uü][ßs]kartoffel|bio)|leche\s+(entera|desnatada|semidesnatada)|az[uú]car|harina\s+(?:de\s+trigo|para)|aceite\s+de\s+girasol|queso\s+fresco|mantequilla|tartines?\s+c[eé]r[eé]ales|yaourt\s+(nature|aux|brass[eé])|confiture\s+de|biscuits?\s+au|g[aâ]teau\s+au|jus\s+d['’]orange|cr[eè]me\s+fra[iî]che|jambon\s+de|poulet\s+(r[oô]ti|tropical)|chocolat\s+au\s+lait|noix\s+de\s+coco|pommes?\s+de\s+terre|huile\s+d['’]olive|huile\s+de\s+table|beurre\s+tendre|sel\s+de\s+table|galette\s+de\s+bl[eé]|qualit[eé]\s+sup[eé]rieur|schweinefleisch|schweinshuft|h[aä]hnchen|rinder|k[aä]se|joghurt|schokolade|erd[aä]pfelsalat|n[oö]tf[aä]rs|parmentier\s+de|m[eé]lange\s+pour|prote[ií]na\s+vegetal\s+em\s+p[oó]|proteico|caramello|tomatikastmes|praetud|baguette\s+oliv|varkensbraadworst|rundergehakt|kabeljauw|jugo\s+exprimido|ciruelas\s+pasas|ensalada\s+de|huevos\s+cocidos|yogur\s+parcialmente|mistura\s+para|en\s+aceite|lomo\s+embuchado|paleta\s+bellota|stick\s+de\s+fuet|pean[oø]tter|maisstivelse|rapsolje|surdeigs|sjokolade|kvarg|dos\s+de\s+cabillaud|flavours?|flavoured|yoghurt|hydrolysed|fetta)\b/i;
const FOREIGN_CHAIN_RE = /\b(m&s(\s+(food|collection|eat\s+well|plant\s+kitchen))?|marks\s*(&|and)\s*spencer'?s?|tesco|sainsbury'?s?|waitrose|asda|morrisons|carrefour|auchan|e\.?\s*leclerc|monoprix|picard|mercadona|hacendado|eroski|migros|denner|rewe|edeka|kaufland|dulano|fin\s+carr[eé]|crownfield|milbona|pilos|jaouda|sidi\s+ali|cristaline|oulm[eè]s|albert\s+heijn|woolworths(?:food)?|coles|esselunga|conad|spar\s+n1|garant|tipiak|soignon|dobra\s+karma|super\s+u|billa|hofer|delhaize|colruyt|pingo\s+doce|continente|pick\s+n\s+pay|dunnes\s+stores|caf[eé]\s+sol|supervalu|harris\s+farm\s+markets|leader\s+price|co-?op\s+irresistible|mivolis|feneberg|felfel|prozis|bulla|pauls\s+professional|al\s+rawabi|mini\s*stop|newgate\s+express|cowbelle|ashfields|pams\b|biogen)\b/i;
const US_ALDI_LIDL_PREFIX_RE = /^(?:04099100|0406145|0406146|0406936|04056489)/;
const FOREIGN_GS1_UNSCANNED_RE = /^(?:042|043|045|046|047|048|049|050|052|053|056|057|059|0600|062|069|070|073|0750|076|077|078|080|084|0858|086|087|088|089|093|094|0955)/;
const US_IMPORT_BRAND_RE = /\b(ikea|lindt|barilla|kikkoman|biscoff|lotus|ferrero|nutella|rummo|de\s+cecco|san\s+pellegrino|perrier|evian|kerrygold|foppen|fabbri|lavazza|illy|pocky|nongshim|samyang|maruchan|nissin|haribo|ritter\s+sport|toblerone|loacker|kinder|walkers|twinings|pg\s+tips|yorkshire\s+tea|marmite|vegemite|kewpie|sriracha|huy\s+fong|lee\s+kum\s+kee|goya|jarritos|topo\s+chico|guinness|heineken|corona|modelo|stella\s+artois|peroni|asahi|sapporo|jose\s+andres|prime)\b/i;
const US_IMPERIAL_SERVING_RE = /\b(fl\.?\s*oz|oz\.?|lbs?|cups?|tbsp|tsp|tablespoons?|teaspoons?)\b/i;

export function isForeignOffTaggedUs(
  barcodeId: string, countriesTags: string, name: string, brand: string, ingredients: string,
  scans = 1, servingSize = "", quantity = "",
): boolean {
  if (barcodeId.startsWith("04099100") || !/^\d+$/.test(barcodeId)) return false;
  if (FOREIGN_CHAIN_RE.test(brand) || FOREIGN_CHAIN_RE.test(name)) return true;
  if (NON_EN_SCRIPT_RE.test(`${name} ${brand}`) || CENTRAL_EU_DIACRITIC_RE.test(`${name} ${brand}`)) return true;
  if (UNAMBIGUOUS_NON_EN_RE.test(`${name} ${brand} ${ingredients.slice(0, 300)}`)) return true;
  if (/^chocolat$/i.test(name.trim())) return true;
  if (!/^(00(?!0000)|01[0-3])/.test(barcodeId)) {
    const tags = countriesTags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
    if (tags.some((t) => !NA_TAGS.has(t))) return true;
    if (NON_EN_WORDS_RE.test(`${name} ${brand} ${ingredients.slice(0, 300)}`)) return true;
    if (NORDIC_DIACRITIC_RE.test(`${name} ${brand}`) && !US_ALDI_LIDL_PREFIX_RE.test(barcodeId)) return true;
    if (/^spar$/i.test(brand.trim())) return true;
    // Unscanned OFF-only rows on non-US GS1 prefixes (AU/UK/IE/EU/JP/CN/KR/ZA/LATAM) are >95% foreign leaks unless labeled in US imperial units or a known US import brand.
    if (scans === 0 && !US_ALDI_LIDL_PREFIX_RE.test(barcodeId) && FOREIGN_GS1_UNSCANNED_RE.test(barcodeId)) {
      if (!US_IMPERIAL_SERVING_RE.test(`${servingSize} ${quantity}`) && !US_IMPORT_BRAND_RE.test(`${brand} ${name}`)) return true;
    }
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
  [/^fa!rlife$/i, "Fairlife"], [/^health-ade\s+kombucha$/i, "Health-Ade"], [/^purely\s+elizabeth\.?$/i, "Purely Elizabeth"], [/^dave'?s\s+killer\s+bread$/i, "Dave's Killer Bread"], [/^nature\s+valley\s+protein$/i, "Nature Valley"],
  [/^(?:coca[- ]cola(?:\s+(?:zero(?:\s+sugar)?|light\/diet\s+coke|classic|original))?|diet\s+coke|coke)$/i, "Coca-Cola"],
  [/^monster(\s+energy)?$/i, "Monster Energy"], [/^st[o0]k$|^stk$/i, "SToK"], [/^better\s*goods?$/i, "Better Goods"],
  [/^quaker\s+oats$/i, "Quaker"], [/^quest(?:\s+(?:nutrition|bar))?$/i, "Quest"], [/^think\s*thin!?$|^think!?$/i, "think!"],
];

export function cleanBrand(rawBrand: string, rawOwner = ""): string {
  const JUNK_BRAND = /^(unknown|unbranded|generic|none|n\/a|not branded|organic|natural|fresh|brand|food|restaurant item)$/i;
  let b = (rawBrand.split(",").map((p) => p.trim().replace(/^[a-z]{2}:/, "")).find((p) => p && !JUNK_BRAND.test(p)) ?? rawOwner.trim()).replaceAll("’", "'");
  if (!b || JUNK_BRAND.test(b)) return "";
  for (let i = 0; i < 4; i++) {
    const next = b.replace(CORP_RE, "").trim().replace(/[,-]+$/, "").trim();
    // Stripping the company in "Smith & Co." would leave a dangling conjunction and a different brand.
    if (next === b || next.length < 2 || /\s(?:&|and)$/i.test(next)) break;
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
  let s = rawName.replace(/\s+/g, " ").trim().replace(/^"+|"+$/g, "").replaceAll('""', '"').trim();
  if (!s) return "";
  if (isUpper(s)) s = toTitleCase(s, true);
  else if (s === s.toLowerCase() && /[a-z]/.test(s)) s = toTitleCase(s, false);
  else s = s.replace(/\bw\//gi, "with ").replace(/\bw\/o\b/gi, "without");
  s = s.replace(/\bnon-\s+fat\b/gi, "Nonfat")
       .replace(/\b(oat|almond|soy|coconut|cashew|hemp|rice|pea)milks?\b/gi, (_, p: string) => `${p} Milk`)
       .replace(/\s*\(\s*(?:\d+\s*[x×]\s*)?\d+(?:\.\d+)?\s*(?:fl\.?\s*oz\.?|oz\.?|lbs?\.?|kg|g|ml|cl|l|ct|pk|pack|count)\b[^)]*\)/gi, " ")
       .replace(/\s+\d+\s*[x×]\s*\d+(?:\.\d+)?\s*(?:oz|fl\.?\s*oz|g|ml|cl|lb|ct|pk)\b\.?/gi, " ")
       .replace(/,?\s*\bClean,\s*Thaw\s*&\s*Serve\b/gi, "")
       .replace(/\s+\d+\/\d+(?:\.\d+)?(?:\s*(?:oz\.?|lb\.?))?(?:\s*IW)?\b/gi, "");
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
export function chooseBestName(offName: string, offGeneric: string, usdaDesc: string, brand: string, rawOffBrand = ""): string {
  const oRaw = offName.trim() || offGeneric.trim(), uRaw = usdaDesc.trim();
  // When OFF put the full product description into `brand` (e.g. "Miss Vickies Made With Avocado Oil Sea Salt And Vinegar" with name "Miss Vickies" or "N/a"), recover it.
  const brandTitle = (() => {
    const rb = rawOffBrand.split(",")[0]?.trim() ?? "";
    if (!rb || CORP_RE.test(rb) || STORE_ONLY_BRAND_RE.test(rb) || /\bby\s+/i.test(rb)) return "";
    const rw = words(rb);
    if (rw.length < 3) return "";
    const oClean = cleanProductName(oRaw, brand);
    if (!hasUsableName(oClean, brand)) return cleanProductName(rb, "");
    const ow = words(oClean);
    if (ow.length <= 2 && rw.join(" ").startsWith(`${ow.join(" ")} `)) return cleanProductName(rb, "");
    return "";
  })();
  if (!oRaw && !uRaw) return brandTitle;
  if (!oRaw) return cleanProductName(uRaw, brand);
  if (!uRaw) return brandTitle || cleanProductName(oRaw, brand);
  const oC = brandTitle || cleanProductName(oRaw, brand), uC = cleanProductName(uRaw, brand);
  if (!hasUsableName(oC, brand)) return uC;
  if (!hasUsableName(uC, brand)) return oC;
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

export function cleanServingText(raw: string | undefined, qty: number | null, unit: "g" | "mL"): string | undefined {
  if (!raw) return undefined;
  let s = raw.replace(/\uFFFD/g, "").replace(/\s+/g, " ").trim();
  // OCR can capture a heading, the number of servings in the package or a label footnote.
  // Keep a separate measure before the noise ("2 COOKIES, PER CONTAINER ABOUT").
  // "Serving size 1 can (224g)" gives a count. Keep both measures in descriptions
  // like "Serving size 3/4 cup frozen, 1/2 cup prepared" without choosing one.
  s = s.replace(/^serving size[: ]+(?=\d[^(]*\([\d.]+\s*(?:g|ml)\)$)/i, "");
  const noise = /\b(?:amount\/serving|serving\s*sizes?(?![: ]+\d)|per containers?|calories|(?:nutrition\s*)?facts|nutrition advice|contributes to|daily (?:diet|value))\b/i;
  if (noise.test(s)) {
    s = s.split(/[,|]/, 1)[0]!.trim();
    if (noise.test(s) || !/[a-z]/i.test(s)) return undefined;
  }
  // Normalize legacy USDA GDSN unit codes and round noisy floats (e.g. `28.000000000000004g` -> `28g`).
  s = s.replace(/\bOZA\b/g, "fl oz").replace(/\bONZ\b/g, "oz").replace(/\bGRM\b/g, "g").replace(/\bMLT\b/g, "mL");
  s = s.replace(/\b(\d+\.\d{3,})\b/g, (_, num: string) => String(Math.round(Number(num) * 10) / 10));
  // Drop bare weight strings that contradict the winning serving quantity or unit (e.g. `"15g"` on `30mL`, `"340.194 g"` on `355mL`).
  const bare = /^(\d+(?:\.\d+)?)\s*(g|ml)$/i.exec(s);
  if (bare && qty) {
    const v = Number(bare[1]), u = bare[2]!.toLowerCase() === "ml" ? "mL" : "g";
    if (u !== unit || Math.abs(v - qty) > Math.max(2, 0.2 * qty)) return undefined;
  }
  // Drop trailing parenthesized gram/mL weight that contradicts the resolved serving or unit (e.g. `"1 can (340.2 g)"` on `355 mL`).
  if (qty) {
    const trail = /^(.*?)\s*\(\s*(\d+(?:\.\d+)?)\s*(g|ml)\s*\)$/i.exec(s);
    if (trail && trail[1]!.trim()) {
      const v = Number(trail[2]), u = trail[3]!.toLowerCase() === "ml" ? "mL" : "g";
      if (u !== unit || Math.abs(v - qty) > Math.max(2, 0.2 * qty)) s = trail[1]!.trim();
    }
  }
  return s || undefined;
}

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

/** What is counted out but sold by volume. */
const COUNTED_LIQUIDS = new Set(["tea bag", ..."shake drop pump creamer gel pop popsicle bar sandwich cube straw spoon spray".split(" ")]);
const PACKED_IN_RE = /\sin\s.*\b(oil|water|brine|syrup|juice|sauce)\b|\bwater chestnuts?\b/i;
/**
 * Whether a serving filed in mL is a weight by the package's own words: "Sardines in Olive Oil", "1/2 cup (127 g)", 28 for
 * a quarter cup of pecans, "1 scoop (6 g)", or "6 pieces" of oysters. A can or a bottle in grams is one too, unless a drink is in it.
 */
export function isWeighed(text: string | undefined, quantity: number | null, name: string, brand: string, cats: string): boolean {
  if (PACKED_IN_RE.test(name)) return true;
  if (!text || !quantity) return false;
  const printed = Number(/([\d.]+)\s*g(?:rams?)?\b/i.exec(text)?.[1]), grams = Math.abs(printed - quantity) <= 0.03 * quantity;
  const { unit = "", quantity: number = 0 } = parseServingCount(text) ?? {};
  const volume = (VOLUMES[unit] ?? 0) * number;
  if (volume) {
    if (isSolidName(name)) return true;
    if (grams && normalizeLiquidUnit("g", quantity, text, name, brand, cats, "off") === "g") return true;
    return Math.abs(quantity - volume) > (grams ? 0.03 : 0.25) * volume;
  }
  if (unit === "piece" || unit === "slice" || (unit && !CONTAINER_UNITS.has(unit) && !COUNTED_LIQUIDS.has(unit))) return true;
  return grams && (/^(scoop|stick|packet)$/.test(unit) || normalizeLiquidUnit("g", quantity, text, name, brand, cats, "off") === "g");
}

export const printedNum = (v: number) =>
  v === 0 ? 0 : Number(v.toPrecision(v >= 100 ? Math.trunc(v).toString().length : v >= 1 ? 3 : 2));

const OCR_NOISE_RE = /(?:https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|org|net|gov|co\.uk)\b|\b1?-?8(?:00|44|55|66|77|88)[-\s.]?\d{3}[-\s.]?\d{4}\b|\bnutrition\s+facts\b|\bservings?\s+per\s+container\b|\b(?:%\s*)?daily\s+value\b|\bcalories\s+from\s+fat\b|\btotal\s+fat\s+\d|\bsaturated\s+fat\s+\d|\bcholesterol\s+\d|\bsodium\s+\d+\s*mg\b|\btotal\s+carbohydrate\b|\b\d+%\s+\d+%|\b(?:distributed|manufactured|packed|imported)\s+(?:by|for)\b|\bquestions\s+(?:or|&)\s+comments\b|\bsatisfaction\s+guaranteed\b|\bvisit\s+us\s+at\b|\bcertified\s+nsf\b|\bhow2recycle\b|\bnet\s+wt\.?\b|\bcopyright\b|\btrademark\b|\bkeep\s+refrigerated\b|\*\s*\*|&(?:gt|lt);|>{3,}|[€£|{}~^_\\]|={2,}|\*{3,})/i;
const NON_EN_ING_RE = /^(?:ingrédients|zutaten|ingredientes|ingredienti)\s*:/i;

export function isCleanIngredients(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined;
  const s = raw.replace(/\s+/g, " ").trim().replace(/^ingredients\s*:\s*/i, "").trim();
  if (s.length < 3 || s.length > 4000 || /^(?:undefined|null|none|n\/a|unknown)$/i.test(s) || OCR_NOISE_RE.test(s) || NON_EN_ING_RE.test(raw.trim())) return undefined;
  const letters = (s.match(/[a-zA-Z]/g) ?? []).length;
  if (letters < 3 || letters / s.length < 0.52) return undefined;
  if (/(?:^|\s)[a-zA-Z]\s+[a-zA-Z]\s+[a-zA-Z](?:\s|$)/.test(s) || (s.match(/%/g) ?? []).length >= 5) return undefined;
  return s;
}

/** Prefers USDA's manufacturer-submitted statement over OFF's OCR text, and omits noisy statements. */
export const pickCleanIngredients = (offIng: string | undefined, usdaIng: string | undefined) =>
  isCleanIngredients(usdaIng) ?? isCleanIngredients(offIng);
