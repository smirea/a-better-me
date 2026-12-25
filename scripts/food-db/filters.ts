import { words } from "../../server/src/food/words";

export type DropReason =
  | "not_us"
  | "invalid_barcode"
  | "no_usable_name"
  | "no_numbers_and_no_ingredients"
  | "supplement"
  | "non_food"
  | "stale"
  | "discontinued";

const PLACEHOLDER_NAMES = new Set([
  "unknown",
  "test",
  "testing",
  "n/a",
  "na",
  "none",
  "null",
  "undefined",
  "product",
  "food",
  "item",
  "placeholder",
  "asdf",
  "xxx",
  "xxxx",
  "delete",
  "deleted",
  "error",
  "sample",
  "misc",
  "miscellaneous",
  "grocery",
  "groceries",
  "other",
  "unnamed",
  "no name",
  "noname",
  "temp",
  "tbd",
  "pending",
]);

export function hasUsableName(name: string): boolean {
  const s = name.trim();
  if (!s) return false;
  const lower = s.toLowerCase().replaceAll(/[^a-z0-9\s/]/g, "").trim();
  if (!lower || PLACEHOLDER_NAMES.has(lower)) return false;
  // Must contain at least 2 ASCII letters (rejects bare barcodes, punctuation, single letters)
  const letters = s.match(/[a-zA-Z]/g);
  if (!letters || letters.length < 2) return false;
  // Reject names that are mostly a barcode/SKU (e.g. "0012345678901 a")
  if (/^\d{6,}/.test(s) && letters.length < 4) return false;
  return true;
}

/** Food-like products that often get miscategorized under dietary/bodybuilding supplements. */
const FOOD_NOT_SUPPLEMENT_RE =
  /\b(protein\s*(powder|bar|shake|drink|smoothie|cookie|wafer|puff|chip|crisp|pancake|waffle|oatmeal|oats|cereal|granola|water|coffee|milk|brownie|bite|ball|mug cake|mix)|whey\s*(protein|isolate|concentrate)|casein\s*protein|plant\s*protein|pea\s*protein|soy\s*protein|collagen\s*(peptides?|protein|creamer|powder|bar|drink)|meal\s*replacement\s*(shake|drink|bar|powder)|nutrition(al)?\s*(shake|drink|bar)|energy\s*(bar|drink|gel|chew|waffle)|granola\s*bar|snack\s*bar|electrolyte\s*(drink|mix|powder|beverage|water)|hydration\s*(drink|mix|powder|multiplier)|sports?\s*drink|coffee\s*capsule|espresso\s*capsule|k-?cup|herbal\s*tea|green\s*tea|black\s*tea|mineral\s*water|sparkling\s*water|kombucha|bone\s*broth|oatmeal|cereal|milk|yogurt|juice|smoothie|chocolate|candy|cookie|cracker|chip|bread|pasta|sauce|soup|bar\b)\b/i;

/** Strict USDA categories that are dietary supplements rather than foods. */
const USDA_SUPPLEMENT_CATS = new Set([
  "Vitamins",
  "Minerals",
  "Herbal Supplements",
  "Digestive & Fiber Supplements",
  "Fatty Acid Supplements",
  "Antioxidant Supplements",
  "Amino Acid Supplements",
  "Ayurvedic Supplements",
  "Green Supplements",
  "Health Supplements and Vitamins",
  "Vitamins/Minerals/Nutritional Supplements",
  "Health Care",
  "Nutritional Supplements",
  "Children's Nutritional Supplements",
]);

/** OFF category tags indicating supplements. */
const OFF_SUPPLEMENT_CAT_RE =
  /\b(en:dietary-supplements|en:vitamin-supplements|en:vitamins|en:mineral-supplements|en:multivitamin-and-mineral-supplements|en:vitamin-and-mineral-supplements|en:vitamin-supplement|en:vitamin-mineral-combinations|en:supplement|en:supplements|en:appetite-control|en:herbal-supplements|en:probiotics|en:fish-oil-supplements|en:omega-3-supplements|en:food-supplements)\b/i;

/** Unambiguous pill/dosage forms. */
const DOSAGE_FORM_RE =
  /\b(softgels?|caplets?|lozenges?|tinctures?|veg\s*caps?|veggie\s*caps?|vcaps?|sublingual|dietary\s*supplement|multivitamin|multi-vitamin|prenatal\s*vitamin|cough\s*drops?|throat\s*drops?)\b/i;

/** Capsules/tablets/gummies/drops when paired with supplement actives. */
const PILL_WORD_RE = /\b(capsules?|tablets?|tabs|gummies|gummy|chewables?|chews|pills?|drops|liquid\s*extract|extract|powder\s*supplement|supplement)\b/i;
const SUPPLEMENT_ACTIVE_RE =
  /\b(vitamin\s*[a-ek0-9]|vit\.?\s*[a-ek0-9]|magnesium|zinc|calcium|iron|selenium|chromium|biotin|folate|folic\s*acid|niacin|thiamin|riboflavin|b-?12|b-?6|b-?complex|d-?3|k-?2|omega-?3|fish\s*oil|krill\s*oil|cod\s*liver|flaxseed\s*oil|evening\s*primrose|probiotic|prebiotic|acidophilus|lactobacillus|melatonin|ashwagandha|turmeric|curcumin|coq-?10|ubiquinol|elderberry|echinacea|glucosamine|chondroitin|msm|berberine|quercetin|resveratrol|l-?theanine|gaba|5-?htp|valerian|saw\s*palmetto|milk\s*thistle|ginseng|ginkgo|maca\s*root|st\.?\s*john|digestive\s*enzyme|lactase|psyllium|metamucil|benefiber|creatine|bcaa|l-?carnitine|l-?glutamine|l-?arginine|l-?lysine|l-?tyrosine|n-?acetyl|nac|alpha\s*lipoic|lecithin|garcinia|horny\s*goat|tongkat|shilajit|rhodiola|astragalus|lion'?s?\s*mane|reishi|cordyceps|chlorella|chlorophyll|apple\s*cider\s*vinegar\s*(gumm|caps|tab)|garlic\s*(oil|extract|caps|tab)|cranberry\s*(extract|caps|tab)|green\s*tea\s*extract|immune\s*support|sleep\s*support|joint\s*support|hair\s*skin\s*(and|&)\s*nails|men'?s\s*one\s*a\s*day|women'?s\s*one\s*a\s*day|daily\s*multi)\b/i;

/** Also detect clear supplement names even without a dosage form (e.g. "Nature Made Vitamin D3 2000 IU"). */
const DOSAGE_UNIT_NAME_RE = /\b\d[\d,]*\s*(iu|mcg|mg)\b/i;
const PURE_VITAMIN_NAME_RE =
  /^(?:[a-z0-9'&.-]+\s+){0,3}(vitamin\s*[a-ek0-9]|multivitamin|magnesium|zinc|biotin|melatonin|ashwagandha|probiotic|fish\s*oil|omega-?3|coq-?10|glucosamine|turmeric\s*curcumin|elderberry|iron\s*\d|calcium\s*\d|folic\s*acid|b-?complex|vitamin\s*d3|vitamin\s*b12|vitamin\s*c\s*\d)/i;

export function isSupplement(name: string, offCategories: string, usdaCategory: string): boolean {
  const n = name.trim();
  const isFoodOverride = FOOD_NOT_SUPPLEMENT_RE.test(n);

  if (USDA_SUPPLEMENT_CATS.has(usdaCategory)) {
    if (!isFoodOverride) return true;
  }
  if (offCategories && OFF_SUPPLEMENT_CAT_RE.test(offCategories)) {
    if (!isFoodOverride) return true;
  }
  if (DOSAGE_FORM_RE.test(n) && !/\b(coffee|espresso|k-?cup|tea)\b/i.test(n)) {
    return true;
  }
  if (PILL_WORD_RE.test(n) && SUPPLEMENT_ACTIVE_RE.test(n) && !isFoodOverride) {
    return true;
  }
  if (DOSAGE_UNIT_NAME_RE.test(n) && SUPPLEMENT_ACTIVE_RE.test(n) && !isFoodOverride) {
    return true;
  }
  if (PURE_VITAMIN_NAME_RE.test(n) && !isFoodOverride) {
    return true;
  }
  return false;
}

const OFF_BOTS = new Set([
  "",
  "org-database-usda",
  "usda-ndb-import",
  "org-usda-test",
  "fix-code-bot",
  "new-nutrition-bot",
  "categories-llm-bot",
  "roboto-app",
  "robotoff",
  "prepbot",
  "packbot",
  "tacinte",
  "openfoodfacts-contributors",
  "system",
  "off-bot",
]);

/** Detects non-food items accidentally filed in OFF/USDA (OTC drugs, cosmetics, soaps, tobacco, pet food). */
const NON_FOOD_CAT_RE =
  /\b(en:non-food-products|en:cosmetics|en:personal-care|en:pet-food|en:dog-food|en:cat-food|en:medicines|en:over-the-counter-drugs|en:tobacco|Other Pet Food)\b/i;
const NON_FOOD_NAME_RE =
  /\b(pain\s*(&|and)\s*fever|acetaminophen|ibuprofen|naproxen|aspirin|allergy\s*relief|cold\s*(&|and)\s*flu|cough\s*syrup|antacid|laxative|hand\s*cream|crema\s*manos|body\s*lotion|body\s*wash|shampoo|hair\s*conditioner|hand\s*soap|krems[aå]pe|toothpaste|mouthwash|deodorant|antiperspirant|laundry\s*detergent|dish\s*soap|cigarette|cigarettes|tobacco|marlboro|dog\s*(food|treats?|biscuits?|chews?)|cat\s*(food|treats?|litter)|puppy\s*food|kitten\s*food|pet\s*food|gift\s*card)\b/i;

export function isNonFood(name: string, brand: string, offCategories: string, usdaCategory: string): boolean {
  if (NON_FOOD_CAT_RE.test(offCategories) || NON_FOOD_CAT_RE.test(usdaCategory)) return true;
  if (NON_FOOD_NAME_RE.test(`${brand} ${name}`)) return true;
  return false;
}

const NORTH_AMERICA_TAGS = new Set([
  "en:united-states",
  "en:canada",
  "en:mexico",
  "en:puerto-rico",
  "en:virgin-islands-of-the-united-states",
  "en:united-states-minor-outlying-islands",
  "en:world",
]);

/** Detects clearly non-English French/German/Spanish/Italian/Arabic/Cyrillic product text on non-US-prefix OFF-only rows. */
const NON_ENGLISH_SCRIPT_RE = /[\u0600-\u06FF\u0400-\u04FF\u0370-\u03FF]/;
const NON_ENGLISH_WORDS_RE =
  /\b(eau\s+min[eé]rale|eau\s+(gazeuse|de\s+table)|lait\s+(frais|demi|entier|uht|[eé]cr[eé]m[eé])|fromage\s+(blanc|herbes)|pains?\s+au|go[uû]t\s+chocolat|bl[eé]\s+complet|sans\s+sucres?|avec\s+du|demi[- ]?[eé]cr[eé]m[eé]|ingr[eé]dients?\s*:.*?\b(sucre|farine\s+de\s+bl[eé]|huile\s+de|beurre|sel|lait\s+[eé]cr[eé]m[eé]|cr[eè]me|oeufs?)\b|zutaten\s*:|vollmilch|weizenmehl|zucker|speisesalz|trinkwasser|sonnenblumen[oö]l|oliven[oö]l|leche\s+(entera|desnatada|semidesnatada)|az[uú]car|harina\s+de\s+trigo|aceite\s+de\s+girasol|queso\s+fresco|mantequilla|ingredientes\s*:.*?\b(agua|az[uú]car|harina|aceite|sal|leche)\b|ingredienti\s*:.*?\b(acqua|zucchero|farina|olio|sale|latte)\b|tartines?\s+c[eé]r[eé]ales|boisson\s+aux|yaourt\s+(nature|aux|brass[eé])|confiture\s+de|biscuits?\s+au|g[aâ]teau\s+au|jus\s+d['’]orange|cr[eè]me\s+fra[iî]che|jambon\s+de|poulet\s+r[oô]ti|chocolat\s+au\s+lait|noix\s+de\s+coco|pommes?\s+de\s+terre|huile\s+d['’]olive|huile\s+de\s+table|beurre\s+tendre|sel\s+de\s+table|galette\s+de\s+bl[eé]|qualit[eé]\s+sup[eé]rieur)\b/i;

/**
 * Identifies OFF-only rows (not in USDA) that are actually foreign products incidentally tagged `en:united-states`
 * alongside their true country (France, Morocco, UK, Germany, Spain, etc.).
 * Preserves US/Canada UPC-A (`00`..`013`, excluding 8-digit European EAN-8 `000000...`), Aldi US (`04099100`, `0406145`),
 * and single-country US imports.
 */
export function isForeignOffTaggedUs(
  barcodeId: string,
  countriesTags: string,
  name: string,
  brand: string,
  ingredients: string,
): boolean {
  const isAldiUs = /^04099100|^0406145/.test(barcodeId);
  if (isAldiUs) return false;
  const isUsUpcA = /^(00(?!0000)|01[0-3])/.test(barcodeId);
  const tags = countriesTags
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const hasForeignCountry = tags.some((t) => !NORTH_AMERICA_TAGS.has(t));
  if (!isUsUpcA && hasForeignCountry) return true;
  if (!isUsUpcA) {
    const text = `${name} ${brand} ${ingredients.slice(0, 300)}`;
    if (NON_ENGLISH_SCRIPT_RE.test(`${name} ${brand}`)) return true;
    if (NON_ENGLISH_WORDS_RE.test(text)) return true;
  }
  return false;
}

/**
 * Product is stale if it has 0 scans, no photo, and no change in 5+ years (< 2022-01-01 as of Dec 2026),
 * OR (for OFF-only) created before 2024-01-01 and only ever touched by automated bots.
 */
export function isStaleProduct(
  scans: number,
  hasImage: boolean,
  lastChange: string,
  offOnlyMeta?: { createdAt: string; modifiedAt: string; modifiedBy: string },
): boolean {
  if (scans > 0 || hasImage) return false;
  if (lastChange && lastChange < "2022-01-01") return true;
  if (offOnlyMeta) {
    const modDate = offOnlyMeta.modifiedAt.slice(0, 10);
    const crDate = offOnlyMeta.createdAt.slice(0, 10);
    if (modDate && modDate < "2024-01-01") return true;
    if (crDate && crDate < "2024-01-01" && OFF_BOTS.has(offOnlyMeta.modifiedBy.toLowerCase())) return true;
    if (!modDate && !crDate) return true;
  }
  return false;
}

const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "with", "without", "de", "la", "le", "el", "en", "con"]);
const KEEP_UPPER = new Set(["BBQ", "IPA", "USA", "US", "UK", "UHT", "GMO", "MSG", "MCT", "DHA", "EPA", "ALA", "PB", "PB&J", "BLT", "H-E-B", "HEB", "BJ'S", "A&W", "M&M'S", "M&MS", "KFC", "RXBAR", "HI-C", "7UP", "A1", "V8", "2%", "1%", "0%", "II", "III"]);

const ABBREV_MAP: Record<string, string> = {
  ckn: "Chicken",
  chkn: "Chicken",
  brst: "Breast",
  tndrln: "Tenderloin",
  tndrlns: "Tenderloins",
  org: "Organic",
  choc: "Chocolate",
  van: "Vanilla",
  strwbry: "Strawberry",
  orig: "Original",
  nat: "Natural",
  flv: "Flavor",
  flvd: "Flavored",
  flvr: "Flavor",
  pnt: "Peanut",
  btr: "Butter",
  chz: "Cheese",
  ygrt: "Yogurt",
  mlk: "Milk",
  crn: "Corn",
  whl: "Whole",
  grn: "Grain",
  wht: "Wheat",
  swt: "Sweet",
  unswt: "Unsweetened",
  rdcd: "Reduced",
  nonft: "Nonfat",
  lwft: "Lowfat",
  trky: "Turkey",
  slmn: "Salmon",
  shmp: "Shrimp",
  veg: "Vegetable",
  tom: "Tomato",
  pot: "Potato",
  gar: "Garlic",
  onn: "Onion",
  cinn: "Cinnamon",
  almnd: "Almond",
  ccnt: "Coconut",
  asstd: "Assorted",
  asst: "Assorted",
  frz: "Frozen",
  frzn: "Frozen",
  rstd: "Roasted",
  smkd: "Smoked",
  slcd: "Sliced",
  shrd: "Shredded",
  grnd: "Ground",
  bnls: "Boneless",
  sknls: "Skinless",
  trad: "Traditional",
  med: "Medium",
  lrg: "Large",
  sml: "Small",
  reg: "Regular",
  lt: "Light",
  crm: "Cream",
  crmy: "Creamy",
  crnchy: "Crunchy",
  spcy: "Spicy",
  mld: "Mild",
  hrb: "Herb",
  ranch: "Ranch",
  ital: "Italian",
  grk: "Greek",
  blubry: "Blueberry",
  rspbry: "Raspberry",
  cran: "Cranberry",
  pnppl: "Pineapple",
  lem: "Lemon",
  orng: "Orange",
  appl: "Apple",
  ban: "Banana",
  pch: "Peach",
  swtn: "Sweetened",
  swtnd: "Sweetened",
  enr: "Enriched",
  unblchd: "Unbleached",
};

function isMostlyUpper(s: string): boolean {
  const letters = s.match(/[a-zA-Z]/g);
  if (!letters || letters.length < 3) return false;
  const upper = letters.filter((c) => c >= "A" && c <= "Z").length;
  return upper / letters.length >= 0.8;
}

function titleCaseToken(token: string, isFirst: boolean, expandAbbrev: boolean): string {
  if (!token) return token;
  const upper = token.toUpperCase();
  if (KEEP_UPPER.has(upper)) return upper;
  const lower = token.toLowerCase();
  if (lower === "w/") return "with";
  if (lower === "wo/" || lower === "w/o") return "without";
  if (expandAbbrev && ABBREV_MAP[lower]) return ABBREV_MAP[lower]!;
  if (!isFirst && SMALL_WORDS.has(lower)) return lower;
  // Preserve apostrophes and hyphens: "bob's" -> "Bob's", "gluten-free" -> "Gluten-Free"
  return lower.replace(/(^|[-/(])([a-z])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

export function toTitleCase(text: string, expandAbbrev = false): string {
  return text
    .split(/\s+/)
    .map((tok, i) => titleCaseToken(tok, i === 0, expandAbbrev))
    .join(" ");
}

const CORP_SUFFIX_RE =
  /,?\s*\b(inc\.?|llc\.?|l\.l\.c\.?|corp\.?|corporation|co\.?|company|ltd\.?|limited|l\.p\.?|lp|plc|gmbh|s\.?a\.?s?\.?|s\.?r\.?l\.?|b\.?v\.?|a\/s|norge\s+as|as|holdings?|enterprises?|international|intl\.?|u\.s\.a\.?|usa|north america|america|sales|group|distributing|distribution|distributors?|marketing|manufacturing|mfg\.?|products?|industries|partners?|technical\s+services?)\b\.?$/i;

const BRAND_ALIASES: [RegExp, string][] = [
  [/^365\s+(everyday\s+value|by\s+whole\s+foods(\s+market)?|whole\s+foods(\s+market)?)$/i, "365 by Whole Foods Market"],
  [/^trader\s+joe'?s$/i, "Trader Joe's"],
  [/^the\s+kroger$/i, "Kroger"],
  [/^heb$/i, "H-E-B"],
  [/^o\s+organics?$/i, "O Organics"],
  [/^kirkland(\s+signature)?$/i, "Kirkland Signature"],
  [/^great\s+value$/i, "Great Value"],
  [/^member'?s\s+mark$/i, "Member's Mark"],
  [/^good\s*(&|and)\s*gather$/i, "Good & Gather"],
  [/^market\s+pantry$/i, "Market Pantry"],
  [/^simple\s+truth$/i, "Simple Truth"],
  [/^simple\s+truth\s+organic$/i, "Simple Truth Organic"],
  [/^nature'?s\s+promise$/i, "Nature's Promise"],
  [/^whole\s+foods\s+market$/i, "365 by Whole Foods Market"],
];

export function cleanBrand(rawBrand: string, rawOwner = ""): string {
  let b = rawBrand.trim();
  if (b) {
    // OFF brands can be comma-separated with language tags ("en:Kroger, Kroger Co")
    const parts = b
      .split(",")
      .map((p) => p.trim().replace(/^[a-z]{2}:/, ""))
      .filter((p) => p && !/^unknown|unbranded|generic|none$/i.test(p));
    b = parts[0] ?? "";
  }
  if (!b && rawOwner) {
    b = rawOwner.trim();
  }
  if (!b || /^(unbranded|unknown|none|n\/a|generic|not branded)$/i.test(b)) return "";
  // Repeatedly strip corporate suffixes at end
  for (let i = 0; i < 4; i++) {
    const next = b.replace(CORP_SUFFIX_RE, "").trim().replace(/[,-]+$/, "").trim();
    if (next === b || next.length < 2) break;
    b = next;
  }
  b = b.replace(/\s+/g, " ").trim();
  if (isMostlyUpper(b) || b === b.toLowerCase()) b = toTitleCase(b, false);
  for (const [re, canonical] of BRAND_ALIASES) {
    if (re.test(b)) return canonical;
  }
  return b;
}

/** Trailing package-size / multi-pack / marketing size expressions to strip from product names so sizes collapse cleanly. */
const TRAILING_SIZE_RE =
  /(?:[,\-–—/]\s*|\s+)(?:(?:\d+\s*[x×]\s*)?\d+(?:\.\d+)?\s*(?:fl\.?\s*oz\.?|fluid\s*ounces?|ounces?|oz\.?|lbs?\.?|pounds?|kg|g|gm|grm|grams?|ml|mlt|cl|dl|l|liters?|litres?|gal|gallons?|qt|quarts?|pt|pints?|ct\.?|count|pk\.?|pack|packs|pcs?\.?|pieces?|bars?|cans?|bottles?|bags?|pouches?|cups?|boxes?|sticks?|slices?|rolls?|sheets?)|(?:family|value|party|club|mega|giant|bonus|king|share|snack|trial|travel|mini)\s*(?:size|pack)|(?:twin|value|multi|variety|bonus|combo)[- ]?pack|single\s*serve)\b\.?$/i;

const PAREN_SIZE_RE =
  /\s*\(\s*(?:\d+\s*[x×]\s*)?\d+(?:\.\d+)?\s*(?:fl\.?\s*oz\.?|oz\.?|lbs?\.?|kg|g|ml|cl|l|ct|pk|pack|count)\b[^)]*\)/gi;

const MULTI_PACK_RE = /\s+\d+\s*[x×]\s*\d+(?:\.\d+)?\s*(?:oz|fl\.?\s*oz|g|ml|cl|lb|ct|pk)\b\.?/gi;

export function cleanProductName(rawName: string, brand: string): string {
  let s = rawName.replace(/\s+/g, " ").trim();
  if (!s) return "";

  const wasCaps = isMostlyUpper(s);
  const wasAllLower = s === s.toLowerCase() && /[a-z]/.test(s);
  // Normalize ALL-CAPS, all-lowercase, or USDA abbreviated names
  if (wasCaps) {
    s = toTitleCase(s, true);
  } else if (wasAllLower) {
    s = toTitleCase(s, false);
  } else {
    // Expand standalone retail abbreviations like "W/" even in mixed case
    s = s.replace(/\bw\//gi, "with ").replace(/\bw\/o\b/gi, "without");
  }

  // Strip parenthesized package sizes like "(12 oz)" and multi-pack patterns like "1X12.000 OZ"
  s = s.replace(PAREN_SIZE_RE, " ").replace(MULTI_PACK_RE, " ");

  // Strip trailing package sizes (up to 2 passes for "12 oz, 6 pack")
  for (let i = 0; i < 2; i++) {
    const stripped = s.replace(TRAILING_SIZE_RE, "").trim().replace(/[,;\-–—/]+$/, "").trim();
    if (stripped.length >= 3 && stripped !== s) s = stripped;
    else break;
  }

  // Strip redundant trailing ", <repeated phrase>" common in USDA ("The Original Coconut Water, Original")
  const commaParts = s.split(",").map((p) => p.trim()).filter(Boolean);
  if (commaParts.length >= 2) {
    const last = commaParts[commaParts.length - 1]!;
    const headWords = new Set(words(commaParts.slice(0, -1).join(" ")));
    const lastWords = words(last);
    if (lastWords.length > 0 && lastWords.length <= 4 && lastWords.every((w) => headWords.has(w))) {
      s = commaParts.slice(0, -1).join(", ");
    }
  }

  // Strip leading brand prefix when followed by comma, dash, or colon (e.g. "Kroger, Lactose Free Milk")
  if (brand) {
    const bw = words(brand).join(" ");
    if (bw.length >= 2) {
      const m = /^([^,:\-–—]+)[,:\-–—]\s*(.+)$/.exec(s);
      if (m && words(m[1]!).join(" ") === bw && m[2]!.trim().length >= 3) {
        s = m[2]!.trim();
      } else {
        // Also strip "BrandName Product..." when product still has >= 2 words left (unless brand is a short product name like Oreo/Cheerios/Nutella)
        const brandRe = new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:'s)?\\s+`, "i");
        const rest = s.replace(brandRe, "").trim();
        if (rest !== s && rest.split(/\s+/).length >= 2 && rest.length >= 5) {
          // Keep brand in name if the brand itself is a well-known food name (Diet Coke, Coca-Cola, Oreo, Cheerios, Nutella, etc.)
          const keepInName = /^(coca[- ]cola|diet coke|coke|pepsi|dr\.?\s*pepper|sprite|fanta|mountain dew|red bull|monster|gatorade|powerade|oreo|cheerios|cheez-?it|doritos|cheetos|pringles|goldfish|ritz|triscuit|wheat thins|pop-?tarts|nutella|spam|jell-?o|cool whip|velveeta|philadelphia|tabasco|sriracha|heinz|hellmann|miracle whip|kool-?aid|tang|ovaltine|nesquik|ensure|soylent|huel|quest|clif|rxbar|kind|larabar|built|barebells|fairlife|core power|muscle milk|premier protein|oatly|silk|chobani|fage|oikos|activia|danimal|gogurt|yakult|ben & jerry|haagen-?dazs|halo top|talenti|breyers|magnum|klondike|drumstick|eggo|digiorno|totino|hot pockets|lean cuisine|stouffer|amy'?s|annie'?s|kraft|campbell|progresso|chef boyardee|maruchan|nissin|shin ramyun|samyang|buldak)$/i;
          if (!keepInName.test(brand)) {
            s = rest;
          }
        }
      }
    }
  }

  // Fix trailing " - " or leading punctuation and capitalize first char
  s = s.replace(/^[,;:\-–—\s]+|[,;:\-–—\s]+$/g, "").replace(/\s+/g, " ").trim();
  if (s && s[0]! >= "a" && s[0]! <= "z") {
    s = s[0]!.toUpperCase() + s.slice(1);
  }
  return s;
}

/**
 * Chooses the cleaner display name between OFF and USDA when both exist for a barcode.
 */
export function chooseBestName(offName: string, offGeneric: string, usdaDesc: string, brand: string): string {
  const oRaw = offName.trim() || offGeneric.trim();
  const uRaw = usdaDesc.trim();
  if (!oRaw) return cleanProductName(uRaw, brand);
  if (!uRaw) return cleanProductName(oRaw, brand);

  const oClean = cleanProductName(oRaw, brand);
  const uClean = cleanProductName(uRaw, brand);
  if (!hasUsableName(oClean)) return uClean;
  if (!hasUsableName(uClean)) return oClean;

  // Prefer OFF when it's mixed-case and reasonably descriptive (not a 1-2 word stub while USDA has real detail)
  const oWords = words(oClean).length;
  const uWords = words(uClean).length;
  if (oWords <= 2 && uWords >= 3 && uWords <= 12) return uClean;
  if (uWords <= 2 && oWords >= 3 && oWords <= 12) return oClean;
  if (!isMostlyUpper(oRaw) && oWords >= 2) return oClean;
  if (!isMostlyUpper(uRaw) && uWords >= 2) return uClean;
  // Otherwise prefer the more concise descriptive one (avoid 15-word USDA logistics strings)
  if (oWords >= 3 && oWords <= 10) return oClean;
  return uClean;
}
