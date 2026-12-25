#!/usr/bin/env bun
/**
 * Stage 1A: Streams Open Food Facts CSV (.gz) and USDA FoodData Central Branded Foods CSV (.zip)
 * into a local staging SQLite database (`work.sqlite`), writing non-US rows to `dropped-not-us.ndjson.gz`.
 */
import { Database } from "bun:sqlite";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import {
  OFF_FILE,
  OUT_DIR,
  STAGE_DIR,
  USDA_BRANDED_FILE,
  USDA_BRANDED_VERSION,
  WORK_DB,
} from "./config";
import { parseBarcode, streamCsvRows, streamTsvRows, tidy } from "./lib";
import { extractOffNutrients, parsePositiveNum, USDA_NUTRIENT_MAP } from "./nutrients";

const DROPPED_NOT_US_GZ = join(OUT_DIR, "dropped-not-us.ndjson.gz");

const US_OFF_TAGS = [
  "en:united-states",
  "en:puerto-rico",
  "en:virgin-islands-of-the-united-states",
  "en:united-states-minor-outlying-islands",
];

function isUsOff(countriesTags: string): boolean {
  if (!countriesTags) return false;
  for (const tag of US_OFF_TAGS) {
    if (countriesTags.includes(tag)) return true;
  }
  return false;
}

const LIQUID_CAT_RE = /\b(beverage|drink|juice|soda|water|milk|coffee|tea|broth|stock|wine|beer|cider|kombucha|nectar|smoothie|lemonade|punch|oil|vinegar)\b/i;

const ML_UNIT_RE = /(?:^|[\d\s(/])(ml|mlt|cl|dl|l|fl\.?\s*oz|oza)\b/i;
const G_UNIT_RE = /(?:^|[\d\s(/])(g|gm|grm|kg|oz|onz|lb|lbs)\b/i;

export function inferOffUnit(servingSize: string, quantity: string, categories: string): "g" | "mL" {
  // Check parenthesized metric unit in serving_size first: "8 fl oz (240 ml)" vs "1 cup (240 g)"
  const paren = /\(([^)]+)\)/.exec(servingSize)?.[1] ?? "";
  if (paren) {
    if (ML_UNIT_RE.test(paren)) return "mL";
    if (G_UNIT_RE.test(paren)) return "g";
  }
  if (ML_UNIT_RE.test(servingSize)) return "mL";
  if (G_UNIT_RE.test(servingSize)) return "g";
  if (ML_UNIT_RE.test(quantity)) return "mL";
  if (/(?:^|[\d\s(/])(g|gm|grm|kg|lb|lbs)\b/i.test(quantity)) return "g";
  if (/(?:^|[\d\s(/])oz\b/i.test(quantity) && LIQUID_CAT_RE.test(categories)) return "mL";
  return "g";
}

function inferUsdaUnit(
  rawUnit: string,
  household: string,
  packageWeight: string,
  category: string,
): { unit: "g" | "mL"; repaired: boolean } {
  const u = rawUnit.trim().toUpperCase();
  if (u === "ML" || u === "MLT") return { unit: "mL", repaired: false };
  if (u === "G" || u === "GRM" || u === "GM") return { unit: "g", repaired: false };
  // Handle blank or corrupted USDA LI units ("MG", "IU", "MC")
  const text = `${household} ${packageWeight}`;
  const isLiquid =
    /\b(ml|mlt|fl\.?\s*oz|oza|liter|litre|gal|gallon|quart|pint|cup)\b/i.test(text) ||
    LIQUID_CAT_RE.test(category);
  const unit: "g" | "mL" = isLiquid && !/\b\d+\s*(g|gm|grm|lb)\b/i.test(household) ? "mL" : "g";
  return { unit, repaired: u !== "" };
}

function createSchema(db: Database) {
  db.run("PRAGMA journal_mode = OFF");
  db.run("PRAGMA synchronous = OFF");
  db.run("PRAGMA temp_store = MEMORY");
  db.run("PRAGMA cache_size = -131072");

  db.run(`
    CREATE TABLE meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE off_raw (
      rowid_src INTEGER PRIMARY KEY,
      code TEXT NOT NULL,
      barcode_id TEXT,
      barcode_kind TEXT NOT NULL,
      item_code TEXT,
      name TEXT NOT NULL,
      generic_name TEXT NOT NULL,
      brand TEXT NOT NULL,
      brand_owner TEXT NOT NULL,
      quantity TEXT NOT NULL,
      product_quantity REAL,
      serving_size TEXT NOT NULL,
      serving_quantity REAL,
      per_unit TEXT NOT NULL,
      ingredients TEXT NOT NULL,
      categories TEXT NOT NULL,
      main_category TEXT NOT NULL,
      countries_tags TEXT NOT NULL,
      scans INTEGER NOT NULL,
      has_image INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      modified_at TEXT NOT NULL,
      modified_by TEXT NOT NULL,
      creator TEXT NOT NULL,
      dq_errors TEXT NOT NULL,
      salt_sodium_mg REAL,
      nutrients_json TEXT NOT NULL
    );

    CREATE TABLE usda_raw (
      fdc_id INTEGER PRIMARY KEY,
      gtin_raw TEXT NOT NULL,
      barcode_id TEXT,
      barcode_kind TEXT NOT NULL,
      item_code TEXT,
      rev_rank INTEGER NOT NULL,
      description TEXT NOT NULL,
      brand_owner TEXT NOT NULL,
      brand_name TEXT NOT NULL,
      subbrand_name TEXT NOT NULL,
      ingredients TEXT NOT NULL,
      serving_size REAL,
      per_unit TEXT NOT NULL,
      unit_repaired INTEGER NOT NULL,
      household_serving TEXT NOT NULL,
      category TEXT NOT NULL,
      data_source TEXT NOT NULL,
      package_weight TEXT NOT NULL,
      modified_date TEXT NOT NULL,
      available_date TEXT NOT NULL,
      publication_date TEXT NOT NULL,
      discontinued_date TEXT NOT NULL,
      nutrients_json TEXT NOT NULL
    );
  `);
}

function openGzipWriter(path: string) {
  const proc = Bun.spawn(["gzip", "-1", "-c"], {
    stdin: "pipe",
    stdout: Bun.file(path),
    stderr: "inherit",
  });
  let buf: string[] = [];
  let bytes = 0;
  const flush = () => {
    if (!buf.length) return;
    proc.stdin.write(buf.join(""));
    buf = [];
    bytes = 0;
  };
  return {
    writeLine(line: string) {
      buf.push(line + "\n");
      bytes += line.length + 1;
      if (bytes >= 262144) flush();
    },
    async close() {
      flush();
      await proc.stdin.end();
      const code = await proc.exited;
      if (code !== 0) throw new Error(`gzip writer exited with ${code}`);
    },
  };
}

async function ingestOff(db: Database, notUsWriter: ReturnType<typeof openGzipWriter>) {
  console.log("[off] Streaming Open Food Facts CSV...");
  const t0 = performance.now();
  const proc = Bun.spawn(["gunzip", "-c", OFF_FILE], { stdout: "pipe", stderr: "inherit" });

  let header: string[] = [];
  const idx: Record<string, number> = {};
  const stats = {
    off_total_rows: 0,
    off_not_us: 0,
    off_us_rows: 0,
    off_us_gtin: 0,
    off_us_store_packed: 0,
    off_us_invalid_barcode: 0,
  };

  const insert = db.prepare(`
    INSERT INTO off_raw (
      rowid_src, code, barcode_id, barcode_kind, item_code,
      name, generic_name, brand, brand_owner,
      quantity, product_quantity, serving_size, serving_quantity, per_unit,
      ingredients, categories, main_category, countries_tags,
      scans, has_image, created_at, modified_at, modified_by, creator, dq_errors,
      salt_sodium_mg, nutrients_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let batch: unknown[][] = [];
  const flushBatch = db.transaction((rows: unknown[][]) => {
    for (const r of rows) insert.run(...(r as Parameters<typeof insert.run>));
  });

  const get = (row: string[], k: string) => {
    const i = idx[k];
    return i === undefined ? "" : (row[i] ?? "");
  };

  for await (const row of streamTsvRows(proc.stdout)) {
    if (!header.length) {
      header = row;
      header.forEach((k, i) => {
        idx[k] = i;
      });
      continue;
    }
    stats.off_total_rows++;
    const countries = get(row, "countries_tags");
    if (!isUsOff(countries)) {
      stats.off_not_us++;
      notUsWriter.writeLine(
        JSON.stringify({
          source: "off",
          code: get(row, "code"),
          reason: "not_us",
          name: get(row, "product_name").slice(0, 120),
          brand: get(row, "brands").slice(0, 80),
          countries: countries.slice(0, 120),
        }),
      );
      continue;
    }
    stats.off_us_rows++;
    const code = get(row, "code").trim();
    const parsed = parseBarcode(code);
    if (parsed.kind === "gtin") stats.off_us_gtin++;
    else if (parsed.kind === "store_packed") stats.off_us_store_packed++;
    else stats.off_us_invalid_barcode++;

    const servingSize = get(row, "serving_size").trim();
    const quantity = get(row, "quantity").trim();
    const categories = get(row, "categories_tags").trim();
    const perUnit = inferOffUnit(servingSize, quantity, categories);
    const { nutrients, saltSodiumMg } = extractOffNutrients(row, idx);
    const scans = Math.max(0, Math.trunc(Number(get(row, "unique_scans_n")) || 0));
    const hasImage = get(row, "image_url") || get(row, "last_image_t") ? 1 : 0;

    batch.push([
      stats.off_total_rows,
      code,
      parsed.kind === "invalid" ? null : parsed.id,
      parsed.kind,
      parsed.kind === "store_packed" ? parsed.itemCode : null,
      get(row, "product_name").trim(),
      get(row, "generic_name").trim(),
      get(row, "brands").trim(),
      get(row, "brand_owner").trim(),
      quantity,
      parsePositiveNum(get(row, "product_quantity")) ?? null,
      servingSize,
      parsePositiveNum(get(row, "serving_quantity")) ?? null,
      perUnit,
      get(row, "ingredients_text").trim(),
      categories,
      get(row, "main_category_en").trim(),
      countries.trim(),
      scans,
      hasImage,
      get(row, "created_datetime").trim(),
      get(row, "last_modified_datetime").trim(),
      get(row, "last_modified_by").trim(),
      get(row, "creator").trim(),
      get(row, "data_quality_errors_tags").trim(),
      saltSodiumMg ?? null,
      JSON.stringify(nutrients),
    ]);
    if (batch.length >= 10000) {
      flushBatch(batch);
      batch = [];
    }
  }
  if (batch.length) flushBatch(batch);
  await proc.exited;
  console.log(`[off] Done in ${((performance.now() - t0) / 1000).toFixed(1)}s:`, stats);
  return stats;
}

type UsdaMeta = {
  fdcId: number;
  gtinRaw: string;
  barcodeId: string | null;
  barcodeKind: string;
  itemCode: string | null;
  description: string;
  brandOwner: string;
  brandName: string;
  subbrandName: string;
  ingredients: string;
  servingSize: number | null;
  perUnit: "g" | "mL";
  unitRepaired: number;
  householdServing: string;
  category: string;
  dataSource: string;
  packageWeight: string;
  modifiedDate: string;
  availableDate: string;
  publicationDate: string;
  discontinuedDate: string;
  sortDate: string;
};

async function ingestUsda(db: Database, notUsWriter: ReturnType<typeof openGzipWriter>) {
  console.log("[usda] Streaming USDA Branded Foods CSV zip...");
  const t0 = performance.now();
  const folder = `FoodData_Central_branded_food_csv_${USDA_BRANDED_VERSION}`;

  // Pass 1: Read food.csv for description + publication_date
  const foodInfo = new Map<number, { desc: string; pubDate: string }>();
  {
    const p = Bun.spawn(["unzip", "-p", USDA_BRANDED_FILE, `${folder}/food.csv`], { stdout: "pipe", stderr: "inherit" });
    let header: string[] = [];
    for await (const row of streamCsvRows(p.stdout)) {
      if (!header.length) {
        header = row;
        continue;
      }
      const fdcId = Number(row[0]);
      const mc = row[5] ?? "";
      if (mc && mc !== "United States" && mc !== "US") continue;
      foodInfo.set(fdcId, { desc: (row[2] ?? "").trim(), pubDate: (row[4] ?? "").trim() });
    }
    await p.exited;
    console.log(`[usda] Pass 1 food.csv: ${foodInfo.size} US food entries (${((performance.now() - t0) / 1000).toFixed(1)}s)`);
  }

  // Pass 2: Read branded_food.csv, filter to US, keep top 2 newest revisions per raw GTIN
  // (so if the newest revision has contradictory/empty nutrients we can fall back to the prior one).
  const stats = {
    usda_total_rows: 0,
    usda_not_us: 0,
    usda_us_rows: 0,
    usda_us_unique_raw_gtins: 0,
    usda_us_kept_revisions: 0,
    usda_us_gtin: 0,
    usda_us_store_packed: 0,
    usda_us_invalid_barcode: 0,
    usda_us_discontinued_latest: 0,
    usda_us_unit_repaired: 0,
  };

  const byGtin = new Map<string, UsdaMeta[]>();
  {
    const p = Bun.spawn(["unzip", "-p", USDA_BRANDED_FILE, `${folder}/branded_food.csv`], {
      stdout: "pipe",
      stderr: "inherit",
    });
    let header: string[] = [];
    for await (const row of streamCsvRows(p.stdout)) {
      if (!header.length) {
        header = row;
        continue;
      }
      stats.usda_total_rows++;
      const fdcId = Number(row[0]);
      const mc = (row[15] ?? "").trim();
      const fi = foodInfo.get(fdcId);
      if (mc !== "United States" && mc !== "US") {
        stats.usda_not_us++;
        notUsWriter.writeLine(
          JSON.stringify({
            source: "usda",
            fdcId,
            code: (row[4] ?? "").trim(),
            reason: "not_us",
            name: fi?.desc ?? "",
            brand: (row[2] || row[1] || "").trim(),
            countries: mc,
          }),
        );
        continue;
      }
      stats.usda_us_rows++;
      const gtinRaw = (row[4] ?? "").trim();
      const parsed = parseBarcode(gtinRaw);
      const household = (row[9] ?? "").trim();
      const pkgWeight = (row[12] ?? "").trim();
      const category = (row[10] ?? "").trim();
      const { unit: perUnit, repaired: unitRepaired } = inferUsdaUnit(row[8] ?? "", household, pkgWeight, category);
      const modifiedDate = (row[13] ?? "").trim();
      const availableDate = (row[14] ?? "").trim();
      const publicationDate = fi?.pubDate ?? "";
      const discontinuedDate = (row[16] ?? "").trim();
      const sortDate = modifiedDate || availableDate || publicationDate || "";

      const meta: UsdaMeta = {
        fdcId,
        gtinRaw,
        barcodeId: parsed.kind === "invalid" ? null : parsed.id,
        barcodeKind: parsed.kind,
        itemCode: parsed.kind === "store_packed" ? parsed.itemCode : null,
        description: fi?.desc ?? (row[19] ?? "").trim(),
        brandOwner: (row[1] ?? "").trim(),
        brandName: (row[2] ?? "").trim(),
        subbrandName: (row[3] ?? "").trim(),
        ingredients: (row[5] ?? "").trim(),
        servingSize: parsePositiveNum(row[7]) ?? null,
        perUnit,
        unitRepaired: unitRepaired ? 1 : 0,
        householdServing: household,
        category,
        dataSource: (row[11] ?? "").trim(),
        packageWeight: pkgWeight,
        modifiedDate,
        availableDate,
        publicationDate,
        discontinuedDate,
        sortDate,
      };

      const key = gtinRaw || `fdc:${fdcId}`;
      let list = byGtin.get(key);
      if (!list) {
        byGtin.set(key, [meta]);
      } else {
        list.push(meta);
        // Keep only the top 2 newest revisions per raw GTIN
        if (list.length > 2) {
          list.sort((a, b) => b.sortDate.localeCompare(a.sortDate) || b.fdcId - a.fdcId);
          list.length = 2;
        }
      }
    }
    await p.exited;
  }
  foodInfo.clear();

  // Flatten kept fdc_ids
  const kept = new Map<number, UsdaMeta & { revRank: number }>();
  stats.usda_us_unique_raw_gtins = byGtin.size;
  for (const list of byGtin.values()) {
    list.sort((a, b) => b.sortDate.localeCompare(a.sortDate) || b.fdcId - a.fdcId);
    const latest = list[0]!;
    if (latest.barcodeKind === "gtin") stats.usda_us_gtin++;
    else if (latest.barcodeKind === "store_packed") stats.usda_us_store_packed++;
    else stats.usda_us_invalid_barcode++;
    if (latest.discontinuedDate) stats.usda_us_discontinued_latest++;
    if (latest.unitRepaired) stats.usda_us_unit_repaired++;

    for (let r = 0; r < list.length; r++) {
      const m = list[r]!;
      kept.set(m.fdcId, { ...m, revRank: r });
    }
  }
  byGtin.clear();
  stats.usda_us_kept_revisions = kept.size;
  console.log(
    `[usda] Pass 2 branded_food.csv: ${stats.usda_us_unique_raw_gtins} unique US GTINs, ${kept.size} kept revisions (${((performance.now() - t0) / 1000).toFixed(1)}s)`,
  );

  // Pass 3: Stream food_nutrient.csv (grouped by fdc_id), write directly into SQLite
  const insert = db.prepare(`
    INSERT OR REPLACE INTO usda_raw (
      fdc_id, gtin_raw, barcode_id, barcode_kind, item_code, rev_rank,
      description, brand_owner, brand_name, subbrand_name, ingredients,
      serving_size, per_unit, unit_repaired, household_serving, category,
      data_source, package_weight, modified_date, available_date, publication_date,
      discontinued_date, nutrients_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let batch: unknown[][] = [];
  const flushBatch = db.transaction((rows: unknown[][]) => {
    for (const r of rows) insert.run(...(r as Parameters<typeof insert.run>));
  });

  const written = new Set<number>();
  let curFdc = -1;
  let curNutrients: Record<string, { v: number; p: number }> = {};

  const emitCurrent = () => {
    if (curFdc === -1) return;
    const meta = kept.get(curFdc);
    if (!meta) return;
    const out: Record<string, number> = {};
    for (const [id, entry] of Object.entries(curNutrients)) {
      out[id] = tidy(entry.v);
    }
    batch.push([
      meta.fdcId,
      meta.gtinRaw,
      meta.barcodeId,
      meta.barcodeKind,
      meta.itemCode,
      meta.revRank,
      meta.description,
      meta.brandOwner,
      meta.brandName,
      meta.subbrandName,
      meta.ingredients,
      meta.servingSize,
      meta.perUnit,
      meta.unitRepaired,
      meta.householdServing,
      meta.category,
      meta.dataSource,
      meta.packageWeight,
      meta.modifiedDate,
      meta.availableDate,
      meta.publicationDate,
      meta.discontinuedDate,
      JSON.stringify(out),
    ]);
    written.add(curFdc);
    if (batch.length >= 10000) {
      flushBatch(batch);
      batch = [];
    }
  };

  {
    const p = Bun.spawn(["unzip", "-p", USDA_BRANDED_FILE, `${folder}/food_nutrient.csv`], {
      stdout: "pipe",
      stderr: "inherit",
    });
    let header: string[] = [];
    for await (const row of streamCsvRows(p.stdout)) {
      if (!header.length) {
        header = row;
        continue;
      }
      const fdcId = Number(row[1]);
      if (!kept.has(fdcId)) continue;
      if (fdcId !== curFdc) {
        emitCurrent();
        curFdc = fdcId;
        curNutrients = {};
      }
      const mapped = USDA_NUTRIENT_MAP.get(row[2]!);
      if (!mapped) continue;
      const amt = parsePositiveNum(row[3]);
      if (amt === undefined) continue;
      const prev = curNutrients[mapped.id];
      if (!prev || mapped.priority < prev.p) {
        curNutrients[mapped.id] = { v: amt * mapped.scale, p: mapped.priority };
      }
    }
    emitCurrent();
    await p.exited;
  }

  // Emit any kept fdc_ids that had zero rows in food_nutrient.csv
  for (const [fdcId, meta] of kept) {
    if (written.has(fdcId)) continue;
    batch.push([
      meta.fdcId,
      meta.gtinRaw,
      meta.barcodeId,
      meta.barcodeKind,
      meta.itemCode,
      meta.revRank,
      meta.description,
      meta.brandOwner,
      meta.brandName,
      meta.subbrandName,
      meta.ingredients,
      meta.servingSize,
      meta.perUnit,
      meta.unitRepaired,
      meta.householdServing,
      meta.category,
      meta.dataSource,
      meta.packageWeight,
      meta.modifiedDate,
      meta.availableDate,
      meta.publicationDate,
      meta.discontinuedDate,
      "{}",
    ]);
    if (batch.length >= 10000) {
      flushBatch(batch);
      batch = [];
    }
  }
  if (batch.length) flushBatch(batch);

  console.log(`[usda] Done in ${((performance.now() - t0) / 1000).toFixed(1)}s:`, stats);
  return stats;
}

if (import.meta.main) {
  mkdirSync(STAGE_DIR, { recursive: true });
  mkdirSync(OUT_DIR, { recursive: true });
  rmSync(WORK_DB, { force: true });

  const db = new Database(WORK_DB, { create: true });
  createSchema(db);
  const notUsWriter = openGzipWriter(DROPPED_NOT_US_GZ);

  const offStats = await ingestOff(db, notUsWriter);
  const usdaStats = await ingestUsda(db, notUsWriter);
  await notUsWriter.close();

  console.log("[index] Creating barcode indexes on staging DB...");
  const tIdx = performance.now();
  db.run("CREATE INDEX idx_off_barcode ON off_raw (barcode_id)");
  db.run("CREATE INDEX idx_usda_barcode ON usda_raw (barcode_id)");
  console.log(`[index] Done in ${((performance.now() - tIdx) / 1000).toFixed(1)}s`);

  const setMeta = db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries({ ...offStats, ...usdaStats })) {
    setMeta.run(k, String(v));
  }
  db.close();
  console.log(`[ingest] Complete! Staging DB: ${WORK_DB}`);
}
