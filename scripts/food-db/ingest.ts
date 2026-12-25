#!/usr/bin/env bun
/**
 * Streams Open Food Facts CSV (.gz) and USDA Branded Foods CSV (.zip) into `stage/work.sqlite`,
 * saving non-US rows to `stage/dropped-not-us.ndjson.gz`.
 */
import { Database } from "bun:sqlite";
import { mkdirSync, rmSync } from "node:fs";
import type { Nutrients } from "../../shared/food/nutrients";
import {
  DROPPED_NOT_US_GZ, OFF_FILE, OUT_DIR, STAGE_DIR, USDA_FILE, USDA_VERSION, WORK_DB,
  openGzipWriter, parseBarcode, parsePos, streamCsvRows, streamTsvRows, tidy,
} from "./lib";

const US_OFF_TAGS = ["en:united-states", "en:puerto-rico", "en:virgin-islands-of-the-united-states", "en:united-states-minor-outlying-islands"];
const PANEL = new Set(["k", "f", "606", "693", "601", "307", "c", "291", "269", "539", "p", "328", "301", "303", "306"]);
export const LIQUID_CAT_RE = /\b(beverage|drink|juice|soda|water|milk|coffee|tea|broth|stock|wine|beer|cider|kombucha|nectar|smoothie|lemonade|punch|oil|vinegar|soup|sauce|dressing)\b/i;
const OFF_LIQUID_CAT_RE = /\ben:(beverages|drinks|juices|sodas|waters|milks|plant-milks|dairy-drinks|teas|coffees|broths|stocks|wines|beers|ciders|kombuchas|oils|vinegars|liquid-|fruit-juices|vegetable-juices|carbonated-drinks|energy-drinks|sports-drinks|sweetened-beverages|unsweetened-beverages|non-alcoholic-beverages|alcoholic-beverages)\b/i;
const OFF_SOLID_CAT_RE = /\b(cheeses?|chocolates?|yogurts?|butters?|creams?|breads?|crackers?|chips|pastas?|rices?|cereals?|bars?|cookies?|cakes?|candies|meats?|fishes?|seafood|poultries|nuts|seeds|beans|legumes|fruits?|vegetables?|flours?|powders?|mixes|snacks|desserts|ice-creams|spreads|fermented-milk)\b/i;
const SOLID_NAME_RE = /\b(rice|pasta|noodles?|spaghetti|macaroni|gnocchi|flour|rolled\s+oats|oatmeal|cereal|granola|quinoa|couscous|barley|lentils?|chocolate\s+chips?|morsels?|cheese|parmesan|cheddar|mozzarella|pecorino|romano|havarti|gouda|brie|feta|gruyere|provolone|ricotta|crackers?|(?:potato|tortilla|corn|apple|banana|pita|veggie|kettle)\s+chips?|pretzels?|popcorn|bread|tortillas?|bagels?|cookies?|(?:protein|granola|energy|cereal|snack|fruit|nut)\s+bars?|chicken|beef|pork|turkey|salmon|tuna|shrimp|steak|bacon|sausage|ham|jerky|tofu|(?:chia|flax|sunflower|pumpkin|hemp|sesame)\s*seeds?)\b/i;
const LIQUID_NAME_RE = /(?:milk\b|\b(oil|juice|broth|stock|sauce|dressing|vinegar|water|soda|cola|seltzer|tonic|punch|spritz|tea|coffee|drink|beverage|syrup|nectar|smoothie|shake|creamer|wine|beer|soup|liquid|extract|glaze|marinade|cider|kombucha|kefir|lemonade|cream|salsa|yogurt|dip|gravy|stew|chili|chowder|bisque|latte|espresso|matcha|chai|quencher|pepsi|sprite|gatorade|powerade|dr\.?\s*pepper|ginger\s*ale)\b)/i;
const ML_RE = /(?:^|[\d\s(/])(ml|mlt|cl|dl|l|fl\.?\s*oz|oza)\b/i;
const G_RE = /(?:^|[\d\s(/])(g|gm|grm|kg|oz|onz|lb|lbs)\b/i;

const OFF_COLS: [string, string, number][] = [
  ["proteins_100g","p",1],["fat_100g","f",1],["carbohydrates_100g","c",1],["fiber_100g","291",1],["sugars_100g","269",1],
  ["added-sugars_100g","539",1],["starch_100g","209",1],["polyols_100g","sa",1],["erythritol_100g","er",1],["maltitol_100g","ma",1],
  ["sorbitol_100g","so",1],["psicose_100g","au",1],["saturated-fat_100g","606",1],["monounsaturated-fat_100g","645",1],
  ["polyunsaturated-fat_100g","646",1],["trans-fat_100g","693",1],["omega-3-fat_100g","901",1],["alpha-linolenic-acid_100g","851",1],
  ["eicosapentaenoic-acid_100g","629",1],["docosahexaenoic-acid_100g","621",1],["omega-6-fat_100g","902",1],["cholesterol_100g","601",1e3],
  ["caffeine_100g","262",1e3],["sodium_100g","307",1e3],["vitamin-a_100g","320",1e6],["vitamin-d_100g","328",1e6],["vitamin-e_100g","323",1e3],
  ["vitamin-k_100g","430",1e6],["vitamin-c_100g","401",1e3],["vitamin-b1_100g","404",1e3],["vitamin-b2_100g","405",1e3],["vitamin-pp_100g","406",1e3],
  ["pantothenic-acid_100g","410",1e3],["vitamin-b6_100g","415",1e3],["vitamin-b9_100g","417",1e6],["vitamin-b12_100g","418",1e6],
  ["choline_100g","421",1e3],["calcium_100g","301",1e3],["copper_100g","312",1e3],["iron_100g","303",1e3],["magnesium_100g","304",1e3],
  ["manganese_100g","315",1e3],["phosphorus_100g","305",1e3],["potassium_100g","306",1e3],["selenium_100g","317",1e6],["zinc_100g","309",1e3],["water_100g","255",1],
];

const USDA_MAP = new Map<string, [string, number, number]>([
  ["1008",["k",1,1]],["2047",["k",1,2]],["2048",["k",1,2]],["1062",["k",1/4.184,3]],["1003",["p",1,1]],["1004",["f",1,1]],["1085",["f",1,2]],
  ["1005",["c",1,1]],["1050",["c",1,2]],["2039",["c",1,2]],["1079",["291",1,1]],["2033",["291",1,2]],["2000",["269",1,1]],["1063",["269",1,2]],
  ["1235",["539",1,1]],["1009",["209",1,1]],["1086",["sa",1,1]],["1078",["xy",1,1]],["1056",["so",1,1]],["1258",["606",1,1]],["1326",["606",1,2]],
  ["1257",["693",1,1]],["1329",["693",1,2]],["1292",["645",1,1]],["1327",["645",1,2]],["1293",["646",1,1]],["1328",["646",1,2]],
  ["1404",["851",1,1]],["1270",["851",1,2]],["1278",["629",1,1]],["1272",["621",1,1]],["1253",["601",1,1]],["1093",["307",1,1]],["1092",["306",1,1]],
  ["1087",["301",1,1]],["1089",["303",1,1]],["1090",["304",1,1]],["1091",["305",1,1]],["1095",["309",1,1]],["1098",["312",1,1]],["1101",["315",1,1]],
  ["1103",["317",1,1]],["1106",["320",1,1]],["2067",["320",1,2]],["1114",["328",1,1]],["1110",["328",0.025,2]],["1109",["323",1,1]],["2068",["323",1,2]],
  ["1158",["323",1,3]],["1185",["430",1,1]],["1162",["401",1,1]],["1165",["404",1,1]],["1166",["405",1,1]],["1167",["406",1,1]],["1170",["410",1,1]],
  ["1175",["415",1,1]],["1177",["417",1,1]],["1190",["417",1,2]],["1186",["417",1,3]],["1178",["418",1,1]],["1180",["421",1,1]],["1051",["255",1,1]],
  ["1057",["262",1,1]],["1018",["221",1,1]],["1210",["501",1,1]],["1211",["502",1,1]],["1212",["503",1,1]],["1213",["504",1,1]],["1214",["505",1,1]],
  ["1215",["506",1,1]],["1216",["507",1,1]],["1217",["508",1,1]],["1218",["509",1,1]],["1219",["510",1,1]],["1221",["512",1,1]],
]);

export const isSolidName = (name: string) => Boolean(name && SOLID_NAME_RE.test(name) && !LIQUID_NAME_RE.test(name));

export function inferOffUnit(serving: string, qty: string, cats: string, name = ""): "g" | "mL" {
  // Solid foods whose OFF label mistakenly typed "mL" for grams (e.g. rice 45 mL, chocolate chips 15 mL, parmesan 5 mL)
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

function inferUsdaUnit(rawUnit: string, hh: string, pkg: string, cat: string): ["g" | "mL", number] {
  const u = rawUnit.trim().toUpperCase();
  if (u === "ML" || u === "MLT") return ["mL", 0];
  if (u === "G" || u === "GRM" || u === "GM") return ["g", 0];
  const liq = /\b(ml|mlt|fl\.?\s*oz|oza|liter|litre|gal|gallon|quart|pint|cup)\b/i.test(`${hh} ${pkg}`) || LIQUID_CAT_RE.test(cat);
  return [liq && !/\b\d+\s*(g|gm|grm|lb)\b/i.test(hh) ? "mL" : "g", u ? 1 : 0];
}

function extractOffNutrients(row: string[], idx: Record<string, number>): Nutrients {
  const get = (c: string) => { const i = idx[c]; return i === undefined ? undefined : parsePos(row[i]); };
  const out: Nutrients = {};
  const kj = get("energy-kj_100g") ?? get("energy_100g");
  const kcal = get("energy-kcal_100g") ?? (kj === undefined ? undefined : kj / 4.184);
  if (kcal !== undefined) out.k = tidy(kcal);
  for (const [col, id, scale] of OFF_COLS) {
    const v = get(col);
    if (v !== undefined && (v > 0 || PANEL.has(id))) out[id] = tidy(v * scale);
  }
  if (out.c === undefined) { const ct = get("carbohydrates-total_100g"); if (ct !== undefined) out.c = tidy(ct); }
  if (out["417"] === undefined) { const f = get("folates_100g"); if (f) out["417"] = tidy(f * 1e6); }
  if (out["430"] === undefined) { const p = get("phylloquinone_100g"); if (p) out["430"] = tidy(p * 1e6); }
  if (out["307"] === undefined) { const s = get("salt_100g"); if (s !== undefined) out["307"] = tidy(s * 400); }
  const alc = get("alcohol_100g");
  if (alc) out["221"] = tidy(alc * 0.789);
  return out;
}

async function main() {
  mkdirSync(STAGE_DIR, { recursive: true });
  mkdirSync(OUT_DIR, { recursive: true });
  rmSync(WORK_DB, { force: true });

  const db = new Database(WORK_DB, { create: true });
  db.run("PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF; PRAGMA temp_store = MEMORY; PRAGMA cache_size = -131072;");
  db.run(`
    CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE off_raw (
      rowid_src INTEGER PRIMARY KEY, code TEXT NOT NULL, barcode_id TEXT, barcode_kind TEXT NOT NULL, item_code TEXT,
      name TEXT NOT NULL, generic_name TEXT NOT NULL, brand TEXT NOT NULL, brand_owner TEXT NOT NULL,
      quantity TEXT NOT NULL, product_quantity REAL, serving_size TEXT NOT NULL, serving_quantity REAL, per_unit TEXT NOT NULL,
      ingredients TEXT NOT NULL, categories TEXT NOT NULL, countries_tags TEXT NOT NULL,
      scans INTEGER NOT NULL, has_image INTEGER NOT NULL, created_at TEXT NOT NULL, modified_at TEXT NOT NULL,
      modified_by TEXT NOT NULL, creator TEXT NOT NULL, nutrients_json TEXT NOT NULL
    );
    CREATE TABLE usda_raw (
      fdc_id INTEGER PRIMARY KEY, gtin_raw TEXT NOT NULL, barcode_id TEXT, barcode_kind TEXT NOT NULL, item_code TEXT,
      rev_rank INTEGER NOT NULL, description TEXT NOT NULL, brand_owner TEXT NOT NULL, brand_name TEXT NOT NULL,
      subbrand_name TEXT NOT NULL, ingredients TEXT NOT NULL, serving_size REAL, per_unit TEXT NOT NULL,
      unit_repaired INTEGER NOT NULL, household_serving TEXT NOT NULL, category TEXT NOT NULL, package_weight TEXT NOT NULL,
      modified_date TEXT NOT NULL, available_date TEXT NOT NULL, publication_date TEXT NOT NULL,
      discontinued_date TEXT NOT NULL, nutrients_json TEXT NOT NULL
    );
  `);

  const notUs = openGzipWriter(DROPPED_NOT_US_GZ);
  const stats: Record<string, number> = {
    off_total: 0, off_not_us: 0, off_us: 0, off_gtin: 0, off_store_packed: 0, off_invalid: 0,
    usda_total: 0, usda_not_us: 0, usda_us: 0, usda_gtin: 0, usda_store_packed: 0, usda_invalid: 0, usda_unit_repaired: 0,
  };

  // 1. Stream OFF CSV
  const offIns = db.prepare(`INSERT INTO off_raw VALUES (${Array(24).fill("?").join(",")})`);
  const flushOff = db.transaction((rows: unknown[][]) => { for (const r of rows) offIns.run(...(r as Parameters<typeof offIns.run>)); });
  {
    const proc = Bun.spawn(["gunzip", "-c", OFF_FILE], { stdout: "pipe", stderr: "inherit" });
    const idx: Record<string, number> = {};
    let header = false, batch: unknown[][] = [];
    const g = (r: string[], k: string) => (idx[k] === undefined ? "" : (r[idx[k]!] ?? ""));
    for await (const row of streamTsvRows(proc.stdout)) {
      if (!header) { row.forEach((k, i) => (idx[k] = i)); header = true; continue; }
      stats.off_total!++;
      const ct = g(row, "countries_tags");
      if (!US_OFF_TAGS.some((t) => ct.includes(t))) {
        stats.off_not_us!++;
        notUs.write({ source: "off", code: g(row, "code"), reason: "not_us", name: g(row, "product_name").slice(0, 120), countries: ct.slice(0, 120) });
        continue;
      }
      stats.off_us!++;
      const code = g(row, "code").trim();
      const b = parseBarcode(code);
      stats[b.kind === "gtin" ? "off_gtin" : b.kind === "store_packed" ? "off_store_packed" : "off_invalid"]!++;
      const serv = g(row, "serving_size").trim(), qty = g(row, "quantity").trim(), cats = g(row, "categories_tags").trim();
      batch.push([
        stats.off_total, code, b.kind === "invalid" ? null : b.id, b.kind, b.kind === "store_packed" ? b.itemCode : null,
        g(row, "product_name").trim(), g(row, "generic_name").trim(), g(row, "brands").trim(), g(row, "brand_owner").trim(),
        qty, parsePos(g(row, "product_quantity")) ?? null, serv, parsePos(g(row, "serving_quantity")) ?? null, inferOffUnit(serv, qty, cats),
        g(row, "ingredients_text").trim(), cats, ct.trim(), Math.max(0, Math.trunc(Number(g(row, "unique_scans_n")) || 0)),
        g(row, "image_url") || g(row, "last_image_t") ? 1 : 0, g(row, "created_datetime").trim(), g(row, "last_modified_datetime").trim(),
        g(row, "last_modified_by").trim(), g(row, "creator").trim(), JSON.stringify(extractOffNutrients(row, idx)),
      ]);
      if (batch.length >= 10000) { flushOff(batch); batch = []; }
    }
    if (batch.length) flushOff(batch);
    await proc.exited;
  }

  // 2. Stream USDA Branded Foods CSV zip
  const folder = `FoodData_Central_branded_food_csv_${USDA_VERSION}`;
  const foodInfo = new Map<number, [string, string]>();
  {
    const p = Bun.spawn(["unzip", "-p", USDA_FILE, `${folder}/food.csv`], { stdout: "pipe", stderr: "inherit" });
    let hdr = false;
    for await (const row of streamCsvRows(p.stdout)) {
      if (!hdr) { hdr = true; continue; }
      const mc = row[5] ?? "";
      if (mc && mc !== "United States" && mc !== "US") continue;
      foodInfo.set(Number(row[0]), [(row[2] ?? "").trim(), (row[4] ?? "").trim()]);
    }
    await p.exited;
  }

  type UsdaMeta = {
    fdcId: number; gtinRaw: string; barcodeId: string | null; barcodeKind: string; itemCode: string | null;
    desc: string; owner: string; brand: string; subbrand: string; ing: string; serv: number | null;
    unit: "g" | "mL"; rep: number; hh: string; cat: string; pkg: string; mod: string; avail: string; pub: string; disc: string; sort: string;
  };
  const byGtin = new Map<string, UsdaMeta[]>();
  {
    const p = Bun.spawn(["unzip", "-p", USDA_FILE, `${folder}/branded_food.csv`], { stdout: "pipe", stderr: "inherit" });
    let hdr = false;
    for await (const row of streamCsvRows(p.stdout)) {
      if (!hdr) { hdr = true; continue; }
      stats.usda_total!++;
      const fdcId = Number(row[0]), mc = (row[15] ?? "").trim(), fi = foodInfo.get(fdcId);
      if (mc !== "United States" && mc !== "US") {
        stats.usda_not_us!++;
        notUs.write({ source: "usda", fdcId, code: (row[4] ?? "").trim(), reason: "not_us", name: fi?.[0] ?? "", countries: mc });
        continue;
      }
      stats.usda_us!++;
      const gtinRaw = (row[4] ?? "").trim(), b = parseBarcode(gtinRaw);
      const hh = (row[9] ?? "").trim(), pkg = (row[12] ?? "").trim(), cat = (row[10] ?? "").trim();
      const [unit, rep] = inferUsdaUnit(row[8] ?? "", hh, pkg, cat);
      const mod = (row[13] ?? "").trim(), avail = (row[14] ?? "").trim(), pub = fi?.[1] ?? "";
      const m: UsdaMeta = {
        fdcId, gtinRaw, barcodeId: b.kind === "invalid" ? null : b.id, barcodeKind: b.kind, itemCode: b.kind === "store_packed" ? b.itemCode : null,
        desc: fi?.[0] ?? (row[19] ?? "").trim(), owner: (row[1] ?? "").trim(), brand: (row[2] ?? "").trim(), subbrand: (row[3] ?? "").trim(),
        ing: (row[5] ?? "").trim(), serv: parsePos(row[7]) ?? null, unit, rep, hh, cat, pkg, mod, avail, pub, disc: (row[16] ?? "").trim(),
        sort: mod || avail || pub || "",
      };
      const key = gtinRaw || `fdc:${fdcId}`, list = byGtin.get(key);
      if (!list) byGtin.set(key, [m]);
      else { list.push(m); if (list.length > 2) { list.sort((a, b) => b.sort.localeCompare(a.sort) || b.fdcId - a.fdcId); list.length = 2; } }
    }
    await p.exited;
  }
  foodInfo.clear();

  const kept = new Map<number, UsdaMeta & { revRank: number }>();
  for (const list of byGtin.values()) {
    list.sort((a, b) => b.sort.localeCompare(a.sort) || b.fdcId - a.fdcId);
    const top = list[0]!;
    stats[top.barcodeKind === "gtin" ? "usda_gtin" : top.barcodeKind === "store_packed" ? "usda_store_packed" : "usda_invalid"]!++;
    if (top.rep) stats.usda_unit_repaired!++;
    list.forEach((m, r) => kept.set(m.fdcId, { ...m, revRank: r }));
  }
  byGtin.clear();

  const usdaIns = db.prepare(`INSERT OR REPLACE INTO usda_raw VALUES (${Array(22).fill("?").join(",")})`);
  const flushUsda = db.transaction((rows: unknown[][]) => { for (const r of rows) usdaIns.run(...(r as Parameters<typeof usdaIns.run>)); });
  const written = new Set<number>();
  let curFdc = -1, curN: Record<string, [number, number]> = {}, batch: unknown[][] = [];
  const emit = () => {
    const m = kept.get(curFdc);
    if (!m) return;
    const out: Nutrients = {};
    for (const [id, [v]] of Object.entries(curN)) out[id] = tidy(v);
    batch.push([
      m.fdcId, m.gtinRaw, m.barcodeId, m.barcodeKind, m.itemCode, m.revRank, m.desc, m.owner, m.brand, m.subbrand,
      m.ing, m.serv, m.unit, m.rep, m.hh, m.cat, m.pkg, m.mod, m.avail, m.pub, m.disc, JSON.stringify(out),
    ]);
    written.add(curFdc);
    if (batch.length >= 10000) { flushUsda(batch); batch = []; }
  };
  {
    const p = Bun.spawn(["unzip", "-p", USDA_FILE, `${folder}/food_nutrient.csv`], { stdout: "pipe", stderr: "inherit" });
    let hdr = false;
    for await (const row of streamCsvRows(p.stdout)) {
      if (!hdr) { hdr = true; continue; }
      const fdcId = Number(row[1]);
      if (!kept.has(fdcId)) continue;
      if (fdcId !== curFdc) { emit(); curFdc = fdcId; curN = {}; }
      const mapped = USDA_MAP.get(row[2]!);
      const amt = mapped ? parsePos(row[3]) : undefined;
      if (!mapped || amt === undefined) continue;
      const prev = curN[mapped[0]];
      if (!prev || mapped[2] < prev[1]) curN[mapped[0]] = [amt * mapped[1], mapped[2]];
    }
    emit();
    await p.exited;
  }
  for (const [fdcId, m] of kept) {
    if (written.has(fdcId)) continue;
    batch.push([m.fdcId, m.gtinRaw, m.barcodeId, m.barcodeKind, m.itemCode, m.revRank, m.desc, m.owner, m.brand, m.subbrand, m.ing, m.serv, m.unit, m.rep, m.hh, m.cat, m.pkg, m.mod, m.avail, m.pub, m.disc, "{}"]);
    if (batch.length >= 10000) { flushUsda(batch); batch = []; }
  }
  if (batch.length) flushUsda(batch);

  await notUs.close();
  db.run("CREATE INDEX idx_usda_bc ON usda_raw (barcode_id, rev_rank);");
  const setMeta = db.prepare("INSERT OR REPLACE INTO meta VALUES (?, ?)");
  for (const [k, v] of Object.entries(stats)) setMeta.run(k, String(v));
  db.close();
  console.log("[ingest] Complete:", stats);
}

if (import.meta.main) await main();
