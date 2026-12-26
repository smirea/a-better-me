#!/usr/bin/env bun
/**
 * Streams Open Food Facts JSONL (.gz) and USDA Branded Foods CSV (.zip) into `stage/work.sqlite`,
 * saving rows outside North America to `stage/dropped-not-us.ndjson.gz`.
 */
import { Database } from "bun:sqlite";
import { mkdirSync, renameSync, rmSync } from "node:fs";
import type { Nutrients } from "../../shared/food/nutrients";
import { checkLabelContradiction, inferOffUnit, inferUsdaUnit, usdaImport } from "./clean";
import {
  DROPPED_NOT_US_GZ, OFF_FILE, OUT_DIR, STAGE_DIR, WORK_DB,
  openGzipWriter, parseBarcode, parsePos, resolveUsdaSource, streamCmd, streamCsvRows, streamLines, tidy,
} from "./lib";

const US_OFF_TAGS = new Set(["en:united-states", "en:puerto-rico", "en:virgin-islands-of-the-united-states", "en:united-states-minor-outlying-islands"]);
const PANEL = new Set(["k", "f", "606", "693", "601", "307", "c", "291", "269", "539", "p", "328", "301", "303", "306"]);

const OFF_COLS: [string, string, number][] = [
  ["proteins","p",1],["fat","f",1],["carbohydrates","c",1],["fiber","291",1],["sugars","269",1],
  ["added-sugars","539",1],["starch","209",1],["polyols","sa",1],["erythritol","er",1],["maltitol","ma",1],
  ["sorbitol","so",1],["psicose","au",1],["saturated-fat","606",1],["monounsaturated-fat","645",1],
  ["polyunsaturated-fat","646",1],["trans-fat","693",1],["omega-3-fat","901",1],["alpha-linolenic-acid","851",1],
  ["eicosapentaenoic-acid","629",1],["docosahexaenoic-acid","621",1],["omega-6-fat","902",1],["cholesterol","601",1e3],
  ["caffeine","262",1e3],["sodium","307",1e3],["vitamin-a","320",1e6],["vitamin-d","328",1e6],["vitamin-e","323",1e3],
  ["vitamin-k","430",1e6],["vitamin-c","401",1e3],["vitamin-b1","404",1e3],["vitamin-b2","405",1e3],["vitamin-pp","406",1e3],
  ["pantothenic-acid","410",1e3],["vitamin-b6","415",1e3],["vitamin-b9","417",1e6],["vitamin-b12","418",1e6],
  ["choline","421",1e3],["calcium","301",1e3],["copper","312",1e3],["iron","303",1e3],["magnesium","304",1e3],
  ["manganese","315",1e3],["phosphorus","305",1e3],["potassium","306",1e3],["selenium","317",1e6],["zinc","309",1e3],["water","255",1],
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

type OffValue = number | string;
type OffPanel = {
  preparation?: string; per?: string; per_quantity?: OffValue; per_unit?: string; source?: string; last_updated_t?: number;
  nutrients?: Record<string, { source?: string; source_index?: number; value?: OffValue; unit?: string }>;
};
type OffNutrition = {
  created_t?: number;
  creator?: string;
  editors_tags?: string[];
  nutrition?: { input_sets?: OffPanel[]; aggregated_set?: OffPanel };
  nutriments?: Record<string, OffValue>;
  nutrition_data_per?: string;
  serving_quantity?: OffValue;
  serving_quantity_unit?: string;
};

const energyOf = (panel?: OffPanel) => panel?.nutrients?.["energy-kcal"] ?? panel?.nutrients?.["energy-kj"];

/** A prepared panel or a calculation from the ingredients can be the summary even when an as-sold
 * label was submitted. A serving only describes this package if its amount matches the product. */
function offPanel(row: OffNutrition) {
  const summary = row.nutrition?.aggregated_set;
  if (!summary) return;
  const energy = energyOf(summary);
  const reported = summary.preparation === "as_sold" && (summary.per === "100g" || summary.per === "100ml") &&
    energy?.source && energy.source !== "estimate" && energy.value != null;
  const matches = row.nutrition?.input_sets?.filter((panel) => {
    if (panel.preparation !== "as_sold" || !panel.source || panel.source === "estimate" || energyOf(panel)?.value == null) return false;
    if (panel.per !== "serving") return panel.per === "100g" || panel.per === "100ml";
    const quantity = amount(panel.per_quantity), unit = panel.per_unit?.toLowerCase();
    return quantity && quantity === amount(row.serving_quantity) && (unit === "g" || unit === "ml") &&
      (!row.serving_quantity_unit || row.serving_quantity_unit.toLowerCase() === unit);
  });
  matches?.sort((a, b) => (b.last_updated_t ?? 0) - (a.last_updated_t ?? 0));
  if (!reported) return matches?.[0] ?? summary;
  const serving = matches?.find((panel) => panel.per === "serving");
  if (!serving || energy.source === "manufacturer" && serving.source !== "manufacturer") return summary;

  // Some summaries put serving macros next to correctly normalized kcal. Use the complete
  // serving panel, never a guess about which individual columns to divide.
  const previous = offLabelTime(row, summary);
  if (serving.last_updated_t && serving.last_updated_t < previous) return summary;
  const s = amount(serving.per_quantity)!, unit = serving.per_unit!.toLowerCase() === "ml" ? "mL" : "g";
  const a = extractOffNutrients(row, summary), b = extractOffNutrients(row, serving);
  if (a.k === undefined || b.k === undefined || b.p === undefined || b.f === undefined || b.c === undefined ||
    checkLabelContradiction(b, unit, s)) return summary;
  const ratio = s / 100;
  const changed = ["k", "p", "f", "c", "269", "307"].filter((id) =>
    a[id] !== undefined && b[id] !== undefined && Math.abs(a[id]! - b[id]!) * ratio > (id === "k" ? 4 : id === "307" ? 5 : 0.8));
  const repeated = changed.filter((id) => id !== "k" && Math.abs(a[id]! - b[id]! * ratio) < Math.max(0.02, 0.02 * a[id]!));
  const delta = Math.abs(a.k - b.k) * ratio;
  if (repeated.length >= 2 && delta < 2) return serving;
  if (!changed.length || (serving.last_updated_t ?? 0) <= previous) return summary;
  // A new contributor can put a spoon's nutrition under the weight of the entire bottle.
  // For a large energy change require evidence that the summary copied the serving verbatim.
  const copied = repeated.length >= 2 && Math.abs(a.k - b.k * ratio) < Math.max(0.1, 0.02 * a.k);
  return copied || delta <= Math.max(5, 0.1 * a.k * ratio) ? serving : summary;
}

/** An edit to the description, category or estimated nutrients says nothing about how recently someone read the label. */
export function offLabelTime(row: OffNutrition, panel = offPanel(row)) {
  // The nutrition schema migration stamped old USDA copies as updated "packaging" panels.
  if (row.editors_tags?.length && usdaImport(row.creator, row.editors_tags)) return row.created_t || 0;
  const energy = energyOf(panel);
  const printed = panel === row.nutrition?.aggregated_set && energy?.source !== "estimate" && energy?.source_index !== undefined
    ? row.nutrition?.input_sets?.[energy.source_index]?.last_updated_t : panel?.last_updated_t;
  return printed || row.created_t || 0;
}

type Revision = { sort: string; state: string; fdcId: number };
const asSold = new Set(["UNPREPARED", "READY_TO_EAT", "READY_TO_DRINK"]);
export const usdaRevisionOrder = (a: Revision, b: Revision) =>
  b.sort.localeCompare(a.sort) || Number(asSold.has(b.state)) - Number(asSold.has(a.state)) || b.fdcId - a.fdcId;

const amount = (value: OffValue | undefined) => typeof value === "number"
  ? (Number.isFinite(value) && value >= 0 ? value : undefined)
  : parsePos(value);

/** OFF is migrating its export. The new aggregate identifies the source of EACH number. The flat CSV includes ingredient
 * estimates in the same columns as the label, even where the package never mentioned the nutrient. Older JSON rows keep
 * the estimate in a separate object. Both schemas use grams as the base unit for minerals and vitamins. */
export function extractOffNutrients(row: OffNutrition, panel = offPanel(row)): Nutrients {
  if (panel && (panel.preparation !== "as_sold" || (panel.per !== "100g" && panel.per !== "100ml" && panel.per !== "serving"))) return {};
  const portion = panel?.per === "serving" ? amount(panel.per_quantity) : undefined;
  const serving = row.nutrition_data_per === "serving" && amount(row.serving_quantity);
  const get = (id: string) => {
    if (panel) {
      const fact = panel.nutrients?.[id];
      const source = fact?.source ?? panel.source;
      if (!fact || !source || source === "estimate" || fact.unit?.startsWith("%") && id !== "alcohol") return;
      const raw = amount(fact.value);
      if (raw === undefined) return;
      if (id === "alcohol" && fact.source_index !== undefined) {
        // A percentage can't be scaled from a serving to 100 mL. If the two disagree,
        // we can't distinguish % ABV from grams of ethanol entered in the same field.
        const input = row.nutrition?.input_sets?.[fact.source_index];
        const abv = amount(input?.nutrients?.alcohol?.value);
        if (input?.per === "serving" && abv !== undefined && Math.abs(raw - abv) > 0.01) return;
      }
      const value = portion && id !== "alcohol" ? raw * 100 / portion : raw;
      if (fact.unit === "mg") return value / 1000;
      if (fact.unit === "µg" || fact.unit === "mcg") return value / 1e6;
      return value;
    }
    const legacy = row.nutriments;
    const printed = amount(legacy?.[id]);
    if (serving && printed !== undefined) return id === "alcohol" ? printed : printed * 100 / serving;
    return amount(legacy?.[id + "_100g"]);
  };
  const out: Nutrients = {};
  const kj = get("energy-kj") ?? get("energy");
  const kcal = get("energy-kcal") ?? (kj === undefined ? undefined : kj / 4.184);
  if (kcal !== undefined) out.k = tidy(kcal);
  for (const [col, id, scale] of OFF_COLS) {
    const v = get(col);
    if (v !== undefined && (v > 0 || PANEL.has(id))) out[id] = tidy(v * scale);
  }
  if (out.c === undefined) { const ct = get("carbohydrates-total"); if (ct !== undefined) out.c = tidy(ct); }
  if (out["417"] === undefined) { const f = get("folates"); if (f) out["417"] = tidy(f * 1e6); }
  if (out["430"] === undefined) { const p = get("phylloquinone"); if (p) out["430"] = tidy(p * 1e6); }
  if (out["307"] === undefined) { const s = get("salt"); if (s !== undefined) out["307"] = tidy(s * 400); }
  const alc = get("alcohol");
  if (alc) out["221"] = tidy(alc * 0.789);
  return out;
}

async function main() {
  const { file: usda, folder, version } = resolveUsdaSource();
  const off = Bun.file(OFF_FILE);
  if (!off.size) throw new Error(`Missing ${OFF_FILE}. Run \`bun scripts/food-db/download.ts\`.`);
  mkdirSync(STAGE_DIR, { recursive: true });
  mkdirSync(OUT_DIR, { recursive: true });
  const tmpDb = `${WORK_DB}.tmp`;
  rmSync(tmpDb, { force: true });

  const db = new Database(tmpDb, { create: true });
  db.run("PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF; PRAGMA temp_store = MEMORY; PRAGMA cache_size = -131072;");
  db.run(`
    CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE off_raw (
      rowid_src INTEGER PRIMARY KEY, code TEXT NOT NULL, barcode_id TEXT, barcode_kind TEXT NOT NULL, item_code TEXT,
      name TEXT NOT NULL, generic_name TEXT NOT NULL, brand TEXT NOT NULL, brand_owner TEXT NOT NULL,
      quantity TEXT NOT NULL, product_quantity REAL, serving_size TEXT NOT NULL, serving_quantity REAL, per_unit TEXT NOT NULL,
      ingredients TEXT NOT NULL, categories TEXT NOT NULL, countries_tags TEXT NOT NULL, market TEXT NOT NULL,
      scans INTEGER NOT NULL, has_image INTEGER NOT NULL, created_at TEXT NOT NULL, modified_at TEXT NOT NULL, label_at TEXT NOT NULL,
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
    off_total: 0, off_not_us: 0, off_us: 0, off_ca: 0, off_mx: 0, off_obsolete: 0, off_gtin: 0, off_store_packed: 0, off_invalid: 0,
    usda_total: 0, usda_not_us: 0, usda_us: 0, usda_gtin: 0, usda_store_packed: 0, usda_invalid: 0, usda_unit_repaired: 0,
  };

  // 1. Stream OFF JSONL
  const offIns = db.prepare(`INSERT INTO off_raw VALUES (${Array(26).fill("?").join(",")})`);
  const flushOff = db.transaction((rows: unknown[][]) => { for (const r of rows) offIns.run(...(r as Parameters<typeof offIns.run>)); });
  {
    let batch: unknown[][] = [];
    const text = (v: unknown) => typeof v === "string" ? v.trim() : "";
    const date = (seconds: number) => seconds > 0 ? new Date(seconds * 1000).toJSON() ?? "" : "";
    for await (const line of streamCmd(["gunzip", "-c", OFF_FILE], streamLines)) {
      const row = JSON.parse(line);
      stats.off_total!++;
      if (stats.off_total! % 500000 === 0) console.log(`[ingest] Read ${stats.off_total} Open Food Facts records`);
      const tags: string[] = Array.isArray(row.countries_tags) ? row.countries_tags : [];
      const market = tags.some((t) => US_OFF_TAGS.has(t)) ? "US" : tags.includes("en:canada") ? "CA" : tags.includes("en:mexico") ? "MX" : undefined;
      const code = String(row.code ?? "").trim(), name = text(row.product_name_en) || text(row.product_name);
      if (!market || row.obsolete === "on" || row.obsolete === true || row.obsolete === 1) {
        stats[market ? "off_obsolete" : "off_not_us"]!++;
        notUs.write({ source: "off", code, reason: market ? "discontinued" : "not_us", name: name.slice(0, 120), countries: tags.join(",").slice(0, 120) });
        continue;
      }
      stats[`off_${market.toLowerCase()}`]!++;
      const b = parseBarcode(code);
      stats[b.kind === "gtin" ? "off_gtin" : b.kind === "store_packed" ? "off_store_packed" : "off_invalid"]!++;
      const serv = text(row.serving_size), qty = text(row.quantity), cats = Array.isArray(row.categories_tags) ? row.categories_tags.join(",") : "";
      const panel = offPanel(row);
      const unit = panel?.per === "100ml" || panel?.per_unit?.toLowerCase() === "ml" || text(row.serving_quantity_unit).toLowerCase() === "ml"
        ? "mL" : inferOffUnit(serv, qty, cats, name);
      batch.push([
        stats.off_total, code, b.kind === "invalid" ? null : b.id, b.kind, b.kind === "store_packed" ? b.itemCode : null,
        name, text(row.generic_name_en) || text(row.generic_name), text(row.brands), text(row.brand_owner),
        qty, amount(row.product_quantity) ?? null, serv, amount(row.serving_quantity) ?? null, unit,
        text(row.ingredients_text_en) || text(row.ingredients_text), cats, tags.join(","), market,
        Math.max(0, Math.trunc(Number(row.unique_scans_n) || 0)), row.last_image_t || row.image_url ? 1 : 0,
        date(row.created_t), date(row.last_modified_t), date(offLabelTime(row, panel)), text(row.last_modified_by), text(row.creator), JSON.stringify(extractOffNutrients(row, panel)),
      ]);
      if (batch.length >= 10000) { flushOff(batch); batch = []; }
    }
    if (batch.length) flushOff(batch);
    if (!stats.off_us) throw new Error("The Open Food Facts export contained no US foods");
  }

  // 2. Stream USDA Branded Foods CSV zip
  console.log(`[ingest] Reading USDA Branded ${version}`);
  const foodInfo = new Map<number, [string, string]>();
  {
    let hdr = false;
    for await (const row of streamCmd(["unzip", "-p", usda, `${folder}/food.csv`], streamCsvRows)) {
      if (!hdr) { hdr = true; continue; }
      const mc = row[5] ?? "";
      if (mc && mc !== "United States" && mc !== "US") continue;
      foodInfo.set(Number(row[0]), [(row[2] ?? "").trim(), (row[4] ?? "").trim()]);
    }
  }

  type UsdaMeta = Revision & {
    gtinRaw: string; barcodeId: string | null; barcodeKind: string; itemCode: string | null;
    desc: string; owner: string; brand: string; subbrand: string; ing: string; serv: number | null;
    unit: "g" | "mL"; rep: number; hh: string; cat: string; pkg: string; mod: string; avail: string; pub: string; disc: string;
  };
  const byGtin = new Map<string, UsdaMeta[]>();
  {
    let hdr = false;
    for await (const row of streamCmd(["unzip", "-p", usda, `${folder}/branded_food.csv`], streamCsvRows)) {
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
        sort: mod || avail || pub || "", state: (row[17] ?? "").trim(),
      };
      const key = gtinRaw || `fdc:${fdcId}`, list = byGtin.get(key);
      if (!list) byGtin.set(key, [m]);
      else { list.push(m); if (list.length > 2) { list.sort(usdaRevisionOrder); list.length = 2; } }
    }
  }
  foodInfo.clear();

  const kept = new Map<number, UsdaMeta & { revRank: number }>();
  for (const list of byGtin.values()) {
    list.sort(usdaRevisionOrder);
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
    let hdr = false;
    for await (const row of streamCmd(["unzip", "-p", usda, `${folder}/food_nutrient.csv`], streamCsvRows)) {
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
  }
  for (const [fdcId, m] of kept) {
    if (written.has(fdcId)) continue;
    batch.push([m.fdcId, m.gtinRaw, m.barcodeId, m.barcodeKind, m.itemCode, m.revRank, m.desc, m.owner, m.brand, m.subbrand, m.ing, m.serv, m.unit, m.rep, m.hh, m.cat, m.pkg, m.mod, m.avail, m.pub, m.disc, "{}"]);
    if (batch.length >= 10000) { flushUsda(batch); batch = []; }
  }
  if (batch.length) flushUsda(batch);

  if (!stats.usda_us || !written.size) throw new Error("The USDA export contained no US foods with nutrients");
  await notUs.close();
  db.run("CREATE INDEX idx_usda_bc ON usda_raw (barcode_id, rev_rank);");
  const setMeta = db.prepare("INSERT OR REPLACE INTO meta VALUES (?, ?)");
  setMeta.run("usda_release", version);
  setMeta.run("off_release", new Date(off.lastModified).toISOString());
  for (const [k, v] of Object.entries(stats)) setMeta.run(k, String(v));
  db.close();
  renameSync(tmpDb, WORK_DB);
  console.log("[ingest] Complete:", stats);
}

if (import.meta.main) await main();
