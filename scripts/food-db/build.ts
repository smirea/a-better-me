#!/usr/bin/env bun
/**
 * Stage 1B: Merges OFF + USDA per barcode, repairs/validates nutrients (reusing `label.ts`),
 * applies drop rules (writing dropped rows to `dropped.ndjson.gz`), collapses store-packed
 * barcodes (prefix 2) by item code, and collapses same-brand+name products across package sizes.
 */
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { nameKey } from "../../server/src/food/find";
import { alike, type Label } from "../../server/src/food/label";
import { stems } from "../../server/src/food/words";
import type { Nutrients } from "../../shared/food/nutrients";
import { DROPPED_FILE, OUT_DIR, PRODUCTS_JSON, STATS_FILE, WORK_DB } from "./config";
import {
  chooseBestName,
  cleanBrand,
  cleanProductName,
  hasUsableName,
  isForeignOffTaggedUs,
  isNonFood,
  isStaleProduct,
  isSupplement,
  type DropReason,
} from "./filters";
import { inferOffUnit } from "./ingest";
import { createMiniReader, parsePackageSize, tidy } from "./lib";
import { mergeNutrition, type RepairAction, type SourceRecord } from "./repairs";

const DROPPED_NOT_US_GZ = join(OUT_DIR, "dropped-not-us.ndjson.gz");
const DROPPED_STAGE_GZ = join(OUT_DIR, "dropped-stage.ndjson.gz");

export type PackageInfo = {
  grams?: number;
  milliliters?: number;
  storeUnknown?: true;
  itemCode?: string;
};

export type ProductRecord = {
  id: string;
  barcodes: string[];
  storeUnknown?: true;
  brand: string | null;
  name: string;
  ingredients: string | null;
  per: { quantity: 100; unit: "g" | "mL" };
  serving: { quantity: number; unit: "g" | "mL"; text?: string } | null;
  nutrients: Nutrients;
  packages: Record<string, PackageInfo>;
  source: "off" | "usda" | "both";
  date: string;
  evidence: {
    scans: number;
    hasImage: boolean;
    lastChange: string;
    inUsda: boolean;
    inOff: boolean;
    rawRows: number;
  };
  categories?: string[];
  repairs?: RepairAction[];
  nutritionProblem?: string;
};

type OffRow = {
  rowid_src: number;
  code: string;
  barcode_id: string | null;
  barcode_kind: string;
  item_code: string | null;
  name: string;
  generic_name: string;
  brand: string;
  brand_owner: string;
  quantity: string;
  product_quantity: number | null;
  serving_size: string;
  serving_quantity: number | null;
  per_unit: "g" | "mL";
  ingredients: string;
  categories: string;
  main_category: string;
  countries_tags: string;
  scans: number;
  has_image: number;
  created_at: string;
  modified_at: string;
  modified_by: string;
  creator: string;
  dq_errors: string;
  salt_sodium_mg: number | null;
  nutrients_json: string;
};

type UsdaRow = {
  fdc_id: number;
  gtin_raw: string;
  barcode_id: string | null;
  barcode_kind: string;
  item_code: string | null;
  rev_rank: number;
  description: string;
  brand_owner: string;
  brand_name: string;
  subbrand_name: string;
  ingredients: string;
  serving_size: number | null;
  per_unit: "g" | "mL";
  unit_repaired: number;
  household_serving: string;
  category: string;
  data_source: string;
  package_weight: string;
  modified_date: string;
  available_date: string;
  publication_date: string;
  discontinued_date: string;
  nutrients_json: string;
};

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
    write(obj: unknown) {
      const line = JSON.stringify(obj) + "\n";
      buf.push(line);
      bytes += line.length;
      if (bytes >= 262144) flush();
    },
    async close() {
      flush();
      await proc.stdin.end();
      const code = await proc.exited;
      if (code !== 0) throw new Error(`gzip writer exited ${code}`);
    },
  };
}

function offToSource(row: OffRow): SourceRecord {
  const isStaleUsdaCopy =
    row.scans === 0 &&
    row.has_image === 0 &&
    /^(usda-ndb-import|org-database-usda|org-usda-test)$/i.test(row.creator);
  const perUnit = inferOffUnit(row.serving_size, row.quantity, row.categories);
  return {
    source: "off",
    date: (row.modified_at || row.created_at || "").slice(0, 10),
    perUnit,
    servingQty: row.serving_quantity && row.serving_quantity > 0 ? row.serving_quantity : null,
    nutrients: JSON.parse(row.nutrients_json) as Nutrients,
    name: row.name || row.generic_name,
    ingredients: row.ingredients,
    isStaleUsdaCopy,
  };
}

function usdaToSource(row: UsdaRow): SourceRecord {
  return {
    source: "usda",
    date: (row.modified_date || row.available_date || row.publication_date || "").slice(0, 10),
    perUnit: row.per_unit === "mL" ? "mL" : "g",
    servingQty: row.serving_size && row.serving_size > 0 ? row.serving_size : null,
    nutrients: JSON.parse(row.nutrients_json) as Nutrients,
    name: row.description,
    ingredients: row.ingredients,
  };
}

function hasUsableNutrients(n: Nutrients, servingQty: number | null): boolean {
  const vals = Object.values(n);
  if (!vals.length) return false;
  // All zeros with no serving weight is an empty/placeholder form (matches `found.ts` `evidence()`)
  if (!servingQty && vals.every((v) => v === 0)) return false;
  return true;
}

function extractCategories(offCats: string, usdaCat: string): string[] {
  const out = new Set<string>();
  if (usdaCat) out.add(usdaCat);
  if (offCats) {
    for (const tag of offCats.split(",")) {
      const clean = tag.trim().replace(/^[a-z]{2}:/, "").replaceAll("-", " ");
      if (clean && clean !== "undefined" && clean !== "groceries") out.add(clean);
    }
  }
  return [...out].slice(0, 8);
}

function pickPackageWeight(
  off: OffRow | null,
  usda: UsdaRow | null,
  perUnit: "g" | "mL",
  servingQty: number | null,
): PackageInfo {
  const raw = usda?.package_weight || off?.quantity || "";
  let net = parsePackageSize(raw, perUnit);
  if (!net && off?.product_quantity && off.product_quantity > 0) {
    // Only trust OFF product_quantity if it's strictly larger than a serving or container-sized
    if (!servingQty || off.product_quantity > servingQty * 1.02) {
      net = tidy(off.product_quantity);
    }
  }
  // Ignore when package weight is literally equal to a tiny serving unless container wording is present
  if (net && servingQty && net <= servingQty * 1.02) {
    const text = `${raw} ${off?.serving_size ?? ""} ${usda?.household_serving ?? ""}`;
    if (!/\b(can|bottle|container|package|pack|packet|pouch|bag|bar|box|carton|tub|jar|cup|pint|quart|gallon)s?\b/i.test(text)) {
      net = undefined;
    }
  }
  if (!net) return {};
  return perUnit === "mL" ? { milliliters: net } : { grams: net };
}

function pickBestIngredients(off: OffRow | null, usda: UsdaRow | null, primary: "off" | "usda" | "none"): string | null {
  const oi = off?.ingredients?.trim() || "";
  const ui = usda?.ingredients?.trim() || "";
  if (!oi && !ui) return null;
  if (!oi) return ui;
  if (!ui) return oi;
  if (primary === "usda" && ui.length >= oi.length * 0.5) return ui;
  if (primary === "off" && oi.length >= ui.length * 0.5) return oi;
  return ui.length >= oi.length ? ui : oi;
}

function productsAgreeOnNutrition(a: ProductRecord, b: ProductRecord): boolean {
  const aHas = Object.keys(a.nutrients).length > 0;
  const bHas = Object.keys(b.nutrients).length > 0;
  if (!aHas || !bHas) return false;
  if (a.per.unit !== b.per.unit) return false;
  if (alike(a.nutrients, b.nutrients)) return true;

  // Also check via server's `label.ts` `differences()` at the label's own serving size
  const mini = createMiniReader();
  const vId = mini.registerFood("a", a.per, a.nutrients);
  const per: Label["per"] = b.serving
    ? { quantity: b.serving.quantity, unit: b.serving.unit }
    : b.per;
  const scale = per.quantity / 100;
  const bAtPer = Object.fromEntries(
    Object.entries(b.nutrients).map(([k, v]) => [k, v * scale]),
  );
  const diffs = mini.differences(vId, { per, nutrients: bAtPer });
  return Array.isArray(diffs) && diffs.length === 0;
}

function productQualityScore(p: ProductRecord): number {
  const hasNut = Object.keys(p.nutrients).length;
  const hasK = p.nutrients.k !== undefined ? 100 : 0;
  const usdaBonus = p.evidence.inUsda ? 15 : 0;
  const scanBonus = Math.min(50, p.evidence.scans * 2);
  const imgBonus = p.evidence.hasImage ? 10 : 0;
  const dateScore = p.date ? Number(p.date.slice(0, 4)) - 2015 : 0;
  return hasK + hasNut + usdaBonus + scanBonus + imgBonus + dateScore;
}

function mergeTwoProducts(keeper: ProductRecord, other: ProductRecord): ProductRecord {
  const barcodes = [...new Set([...keeper.barcodes, ...other.barcodes])].sort();
  const packages: Record<string, PackageInfo> = { ...other.packages, ...keeper.packages };
  for (const [bc, info] of Object.entries(other.packages)) {
    if (!packages[bc] || (!packages[bc]!.grams && !packages[bc]!.milliliters)) {
      packages[bc] = info;
    }
  }
  const nutrients: Nutrients = { ...keeper.nutrients };
  for (const [k, v] of Object.entries(other.nutrients)) {
    if (nutrients[k] === undefined) nutrients[k] = v;
  }
  const inOff = keeper.evidence.inOff || other.evidence.inOff;
  const inUsda = keeper.evidence.inUsda || other.evidence.inUsda;
  const source: ProductRecord["source"] =
    keeper.source === other.source ? keeper.source : "both";
  const lastChange =
    keeper.evidence.lastChange >= other.evidence.lastChange
      ? keeper.evidence.lastChange
      : other.evidence.lastChange;
  const categories = [...new Set([...(keeper.categories ?? []), ...(other.categories ?? [])])].slice(0, 8);
  const ingredients =
    (keeper.ingredients?.length ?? 0) >= (other.ingredients?.length ?? 0)
      ? keeper.ingredients
      : other.ingredients;
  return {
    ...keeper,
    barcodes,
    packages,
    nutrients,
    ingredients,
    source,
    date: keeper.date >= other.date ? keeper.date : other.date,
    evidence: {
      scans: keeper.evidence.scans + other.evidence.scans,
      hasImage: keeper.evidence.hasImage || other.evidence.hasImage,
      lastChange,
      inUsda,
      inOff,
      rawRows: keeper.evidence.rawRows + other.evidence.rawRows,
    },
    ...(categories.length ? { categories } : {}),
  };
}

function namesSimilarForStorePacked(a: string, b: string): boolean {
  const sa = stems(a);
  const sb = stems(b);
  if (!sa.length || !sb.length) return false;
  if (sa.join(" ") === sb.join(" ")) return true;
  const setB = new Set(sb);
  const shared = sa.filter((w) => setB.has(w)).length;
  return shared / Math.min(sa.length, sb.length) >= 0.5;
}

async function main() {
  const t0 = performance.now();
  mkdirSync(OUT_DIR, { recursive: true });

  const db = new Database(WORK_DB);
  db.run("PRAGMA cache_size = -131072");
  db.run("PRAGMA temp_store = MEMORY");

  const metaRows = db.query("SELECT key, value FROM meta").all() as { key: string; value: string }[];
  const ingestMeta = Object.fromEntries(metaRows.map((r) => [r.key, Number(r.value)]));

  const droppedWriter = openGzipWriter(DROPPED_STAGE_GZ);
  const dropCounts: Record<DropReason, number> = {
    not_us: (ingestMeta.off_not_us ?? 0) + (ingestMeta.usda_not_us ?? 0),
    invalid_barcode: 0,
    no_usable_name: 0,
    no_numbers_and_no_ingredients: 0,
    supplement: 0,
    non_food: 0,
    stale: 0,
    discontinued: 0,
  };
  const repairCounts: Record<string, number> = {};
  const recordRepairs = (repairs: RepairAction[]) => {
    for (const r of repairs) {
      const key = `${r.rule}:${r.action}`;
      repairCounts[key] = (repairCounts[key] ?? 0) + 1;
    }
  };

  // 1. Write invalid barcode rows to dropped
  console.log("[build] Step 1: Recording invalid barcodes...");
  for (const r of db.query("SELECT code, name, brand, scans FROM off_raw WHERE barcode_kind = 'invalid'").iterate() as Iterable<any>) {
    dropCounts.invalid_barcode++;
    droppedWriter.write({ source: "off", code: r.code, reason: "invalid_barcode", name: r.name, brand: r.brand, scans: r.scans });
  }
  for (const r of db.query("SELECT fdc_id, gtin_raw, description, brand_name FROM usda_raw WHERE barcode_kind = 'invalid' AND rev_rank = 0").iterate() as Iterable<any>) {
    dropCounts.invalid_barcode++;
    droppedWriter.write({ source: "usda", fdcId: r.fdc_id, code: r.gtin_raw, reason: "invalid_barcode", name: r.description, brand: r.brand_name });
  }

  // 2. Process all standard GTINs, collapsing same barcode across OFF + USDA
  console.log("[build] Step 2: Merging standard GTINs across OFF + USDA...");
  const t2 = performance.now();

  // Build ordered barcode scan: gather all distinct GTINs from OFF and USDA
  // Load USDA GTINs in barcode order & OFF GTINs in barcode order using two streaming iterators (merge join in JS -> low RAM!)
  const offIter = db
    .query("SELECT * FROM off_raw WHERE barcode_kind = 'gtin' ORDER BY barcode_id, scans DESC, has_image DESC, modified_at DESC")
    .iterate() as IterableIterator<OffRow>;
  const usdaIter = db
    .query("SELECT * FROM usda_raw WHERE barcode_kind = 'gtin' ORDER BY barcode_id, rev_rank ASC, modified_date DESC, fdc_id DESC")
    .iterate() as IterableIterator<UsdaRow>;

  let offCur = offIter.next();
  let usdaCur = usdaIter.next();

  const candidates: ProductRecord[] = [];
  let gtinTotalDistinct = 0;
  let gtinInBoth = 0;
  let gtinOffOnly = 0;
  let gtinUsdaOnly = 0;
  let gtinKept = 0;
  let gtinWithContradiction = 0;

  while (!offCur.done || !usdaCur.done) {
    const oId = offCur.done ? null : offCur.value.barcode_id!;
    const uId = usdaCur.done ? null : usdaCur.value.barcode_id!;
    const barcodeId =
      oId && uId ? (oId <= uId ? oId : uId) : (oId ?? uId)!;

    // Collect all OFF rows for this barcodeId
    const oRows: OffRow[] = [];
    while (!offCur.done && offCur.value.barcode_id === barcodeId) {
      oRows.push(offCur.value);
      offCur = offIter.next();
    }
    // Collect all USDA rows for this barcodeId
    const uRows: UsdaRow[] = [];
    while (!usdaCur.done && usdaCur.value.barcode_id === barcodeId) {
      uRows.push(usdaCur.value);
      usdaCur = usdaIter.next();
    }

    gtinTotalDistinct++;
    if (oRows.length && uRows.length) gtinInBoth++;
    else if (oRows.length) gtinOffOnly++;
    else gtinUsdaOnly++;

    const offBest = oRows[0] ?? null;
    // Deduplicate USDA rows by revision: pick top 2 newest distinct revisions for this 14-digit GTIN
    uRows.sort((a, b) => {
      const da = a.modified_date || a.available_date || a.publication_date || "";
      const db_ = b.modified_date || b.available_date || b.publication_date || "";
      return db_.localeCompare(da) || b.fdc_id - a.fdc_id;
    });
    const usdaTop = uRows.slice(0, 2);
    const usdaBest = usdaTop[0] ?? null;

    const totalScans = oRows.reduce((s, r) => s + r.scans, 0);
    const hasImage = oRows.some((r) => r.has_image > 0);
    const rawRowsCount = oRows.length + uRows.length;

    const brand =
      cleanBrand(usdaBest?.brand_name || usdaBest?.subbrand_name || "", "") ||
      cleanBrand(offBest?.brand || "", "") ||
      cleanBrand("", usdaBest?.brand_owner || offBest?.brand_owner || "");

    const name = chooseBestName(
      offBest?.name ?? "",
      offBest?.generic_name ?? "",
      usdaBest?.description ?? "",
      brand,
    );

    const dropRow = (reason: DropReason, extra?: Record<string, unknown>) => {
      dropCounts[reason]++;
      droppedWriter.write({
        barcode: barcodeId,
        reason,
        source: offBest && usdaBest ? "both" : offBest ? "off" : "usda",
        name,
        brand: brand || null,
        scans: totalScans,
        hasImage,
        offDate: offBest?.modified_at?.slice(0, 10) || null,
        usdaDate: (usdaBest?.modified_date || usdaBest?.available_date || usdaBest?.publication_date || "").slice(0, 10) || null,
        categories: extractCategories(offBest?.categories ?? "", usdaBest?.category ?? ""),
        ...extra,
      });
    };

    // Rule 0: Foreign OFF-only product incidentally tagged en:united-states
    if (
      offBest &&
      !usdaBest &&
      isForeignOffTaggedUs(
        barcodeId,
        offBest.countries_tags ?? "",
        offBest.name || offBest.generic_name,
        offBest.brand,
        offBest.ingredients,
      )
    ) {
      dropRow("not_us", { detail: "foreign_off_tagged_us", countries: offBest.countries_tags });
      continue;
    }

    // Rule 1: No usable name
    if (!hasUsableName(name)) {
      dropRow("no_usable_name", { rawOffName: offBest?.name, rawUsdaDesc: usdaBest?.description });
      continue;
    }

    // Rule 1b: Non-food (OTC drugs, cosmetics, soaps, tobacco, pet food)
    if (isNonFood(name, brand, offBest?.categories ?? "", usdaBest?.category ?? "")) {
      dropRow("non_food");
      continue;
    }

    // Rule 2: Discontinued in USDA (and no live OFF evidence)
    if (usdaBest && usdaBest.discontinued_date && (!offBest || (totalScans === 0 && !hasImage))) {
      dropRow("discontinued", { discontinuedDate: usdaBest.discontinued_date });
      continue;
    }

    // Rule 3: Stale (no scan, no photo, and no change in 5+ years < 2022, or OFF-only bot-stale < 2024)
    const offDatePre = (offBest?.modified_at || offBest?.created_at || "").slice(0, 10);
    const usdaDatePre = (usdaBest?.modified_date || usdaBest?.available_date || usdaBest?.publication_date || "").slice(0, 10);
    const lastChangePre = offDatePre >= usdaDatePre ? offDatePre : usdaDatePre;
    if (
      isStaleProduct(
        totalScans,
        hasImage,
        lastChangePre,
        offBest && !usdaBest
          ? { createdAt: offBest.created_at, modifiedAt: offBest.modified_at, modifiedBy: offBest.modified_by }
          : undefined,
      )
    ) {
      dropRow("stale", { creator: offBest?.creator ?? null, modifiedBy: offBest?.modified_by ?? null, lastChange: lastChangePre });
      continue;
    }

    // Rule 4: Supplement filed as food
    if (isSupplement(name, offBest?.categories ?? "", usdaBest?.category ?? "")) {
      dropRow("supplement");
      continue;
    }

    // Merge & repair nutrition
    const merged = mergeNutrition(
      offBest ? offToSource(offBest) : null,
      usdaTop.map(usdaToSource),
    );
    recordRepairs(merged.repairs);
    if (merged.contradiction) gtinWithContradiction++;

    const ingredients = pickBestIngredients(offBest, usdaBest, merged.primarySource);
    const usableNut = hasUsableNutrients(merged.nutrients, merged.servingQty);

    // Rule 5: No numbers and no ingredients
    if (!usableNut && !ingredients) {
      dropRow("no_numbers_and_no_ingredients", {
        contradiction: merged.contradiction ?? null,
      });
      continue;
    }

    const pkg = pickPackageWeight(offBest, usdaBest, merged.perUnit, merged.servingQty);
    const servText =
      (merged.primarySource === "usda"
        ? usdaBest?.household_serving || offBest?.serving_size
        : offBest?.serving_size || usdaBest?.household_serving
      )?.trim() || undefined;
    const offDate = (offBest?.modified_at || offBest?.created_at || "").slice(0, 10);
    const usdaDate = (usdaBest?.modified_date || usdaBest?.available_date || usdaBest?.publication_date || "").slice(0, 10);
    const lastChange = offDate >= usdaDate ? offDate : usdaDate;
    const cats = extractCategories(offBest?.categories ?? "", usdaBest?.category ?? "");

    const validServingQty = merged.servingQty && merged.servingQty > 0 && merged.servingQty < 1000 ? merged.servingQty : null;
    const rec: ProductRecord = {
      id: barcodeId,
      barcodes: [barcodeId],
      brand: brand || null,
      name,
      ingredients,
      per: { quantity: 100, unit: merged.perUnit },
      serving: validServingQty
        ? { quantity: tidy(validServingQty), unit: merged.perUnit, ...(servText ? { text: servText } : {}) }
        : null,
      nutrients: usableNut ? merged.nutrients : {},
      packages: { [barcodeId]: pkg },
      source: merged.sourcesUsed.length === 2 ? "both" : merged.sourcesUsed[0] ?? (usdaBest ? "usda" : "off"),
      date: merged.date || lastChange,
      evidence: {
        scans: totalScans,
        hasImage,
        lastChange,
        inUsda: Boolean(usdaBest),
        inOff: Boolean(offBest),
        rawRows: rawRowsCount,
      },
      ...(cats.length ? { categories: cats } : {}),
      ...(merged.repairs.length ? { repairs: merged.repairs } : {}),
      ...(merged.contradiction ? { nutritionProblem: merged.contradiction } : {}),
    };
    candidates.push(rec);
    gtinKept++;
  }
  console.log(
    `[build] Step 2 done in ${((performance.now() - t2) / 1000).toFixed(1)}s: ${gtinTotalDistinct} distinct GTINs (${gtinInBoth} both, ${gtinOffOnly} off-only, ${gtinUsdaOnly} usda-only) -> ${gtinKept} kept`,
  );

  // 3. Process store-packed barcodes (prefix 2 / short), grouped by item_code
  console.log("[build] Step 3: Collapsing store-packed barcodes by item code...");
  const t3 = performance.now();
  const spOffIter = db
    .query("SELECT * FROM off_raw WHERE barcode_kind = 'store_packed' ORDER BY item_code, scans DESC, has_image DESC, modified_at DESC")
    .iterate() as IterableIterator<OffRow>;
  const spUsdaIter = db
    .query("SELECT * FROM usda_raw WHERE barcode_kind = 'store_packed' AND rev_rank = 0 ORDER BY item_code, modified_date DESC")
    .iterate() as IterableIterator<UsdaRow>;

  let spOffCur = spOffIter.next();
  let spUsdaCur = spUsdaIter.next();

  let spItemCodes = 0;
  let spRawRowsTotal = 0;
  let spKept = 0;

  while (!spOffCur.done || !spUsdaCur.done) {
    const oCode = spOffCur.done ? null : spOffCur.value.item_code!;
    const uCode = spUsdaCur.done ? null : spUsdaCur.value.item_code!;
    const itemCode = oCode && uCode ? (oCode <= uCode ? oCode : uCode) : (oCode ?? uCode)!;

    const oRows: OffRow[] = [];
    while (!spOffCur.done && spOffCur.value.item_code === itemCode) {
      oRows.push(spOffCur.value);
      spOffCur = spOffIter.next();
    }
    const uRows: UsdaRow[] = [];
    while (!spUsdaCur.done && spUsdaCur.value.item_code === itemCode) {
      uRows.push(spUsdaCur.value);
      spUsdaCur = spUsdaIter.next();
    }
    spItemCodes++;
    spRawRowsTotal += oRows.length + uRows.length;

    // Sub-cluster rows sharing this itemCode into distinct real products (different stores reuse item codes!)
    type SpCluster = {
      name: string;
      brand: string;
      oRows: OffRow[];
      uRows: UsdaRow[];
      nutrients: Nutrients;
      perUnit: "g" | "mL";
    };
    const clusters: SpCluster[] = [];

    const addToCluster = (name: string, brand: string, nut: Nutrients, unit: "g" | "mL", oRow?: OffRow, uRow?: UsdaRow) => {
      if (!hasUsableName(name)) {
        dropCounts.no_usable_name++;
        droppedWriter.write({
          barcode: `unknown-${itemCode}`,
          rawCode: oRow?.code ?? uRow?.gtin_raw,
          reason: "no_usable_name",
          source: oRow ? "off" : "usda",
          name,
          storeUnknown: true,
        });
        return;
      }
      const match = clusters.find((c) => {
        if (!namesSimilarForStorePacked(c.name, name)) return false;
        const cHas = Object.keys(c.nutrients).length > 0;
        const nHas = Object.keys(nut).length > 0;
        if (cHas && nHas && c.perUnit === unit) return alike(c.nutrients, nut);
        return true;
      });
      if (match) {
        if (oRow) match.oRows.push(oRow);
        if (uRow) match.uRows.push(uRow);
        if (!Object.keys(match.nutrients).length && Object.keys(nut).length) {
          match.nutrients = nut;
          match.perUnit = unit;
        }
        if (!match.brand && brand) match.brand = brand;
      } else {
        clusters.push({
          name,
          brand,
          oRows: oRow ? [oRow] : [],
          uRows: uRow ? [uRow] : [],
          nutrients: nut,
          perUnit: unit,
        });
      }
    };

    for (const u of uRows) {
      const b = cleanBrand(u.brand_name || u.subbrand_name, u.brand_owner);
      const n = cleanProductName(u.description, b);
      addToCluster(n, b, JSON.parse(u.nutrients_json), u.per_unit === "mL" ? "mL" : "g", undefined, u);
    }
    for (const o of oRows) {
      const b = cleanBrand(o.brand, o.brand_owner);
      const n = cleanProductName(o.name || o.generic_name, b);
      addToCluster(n, b, JSON.parse(o.nutrients_json), o.per_unit === "mL" ? "mL" : "g", o, undefined);
    }

    clusters.forEach((c, idx) => {
      const offBest = c.oRows[0] ?? null;
      const usdaBest = c.uRows[0] ?? null;
      const totalScans = c.oRows.reduce((s, r) => s + r.scans, 0);
      const hasImage = c.oRows.some((r) => r.has_image > 0);
      const spBarcode = `unknown-${itemCode}`;
      const id = clusters.length === 1 ? spBarcode : `${spBarcode}#${idx + 1}`;

      const dropSp = (reason: DropReason) => {
        dropCounts[reason]++;
        droppedWriter.write({
          barcode: spBarcode,
          reason,
          storeUnknown: true,
          name: c.name,
          brand: c.brand || null,
          rawRows: c.oRows.length + c.uRows.length,
          scans: totalScans,
          hasImage,
        });
      };

      if (isNonFood(c.name, c.brand, offBest?.categories ?? "", usdaBest?.category ?? "")) {
        dropSp("non_food");
        return;
      }
      if (usdaBest && usdaBest.discontinued_date && (!offBest || (totalScans === 0 && !hasImage))) {
        dropSp("discontinued");
        return;
      }
      const offDateSp = c.oRows.reduce((m, r) => {
        const d = (r.modified_at || r.created_at || "").slice(0, 10);
        return d > m ? d : m;
      }, "");
      const usdaDateSp = (usdaBest?.modified_date || usdaBest?.available_date || usdaBest?.publication_date || "").slice(0, 10);
      const lastChangeSp = offDateSp >= usdaDateSp ? offDateSp : usdaDateSp;
      if (
        isStaleProduct(
          totalScans,
          hasImage,
          lastChangeSp,
          offBest && !usdaBest
            ? { createdAt: offBest.created_at, modifiedAt: offBest.modified_at, modifiedBy: offBest.modified_by }
            : undefined,
        )
      ) {
        dropSp("stale");
        return;
      }
      if (isSupplement(c.name, offBest?.categories ?? "", usdaBest?.category ?? "")) {
        dropSp("supplement");
        return;
      }

      const merged = mergeNutrition(
        offBest ? offToSource(offBest) : null,
        c.uRows.slice(0, 2).map(usdaToSource),
      );
      recordRepairs(merged.repairs);
      const ingredients = pickBestIngredients(offBest, usdaBest, merged.primarySource);
      const usableNut = hasUsableNutrients(merged.nutrients, merged.servingQty);
      if (!usableNut && !ingredients) {
        dropSp("no_numbers_and_no_ingredients");
        return;
      }

      const offDate = c.oRows.reduce((m, r) => {
        const d = (r.modified_at || r.created_at || "").slice(0, 10);
        return d > m ? d : m;
      }, "");
      const usdaDate = (usdaBest?.modified_date || usdaBest?.available_date || usdaBest?.publication_date || "").slice(0, 10);
      const lastChange = offDate >= usdaDate ? offDate : usdaDate;
      const cats = extractCategories(offBest?.categories ?? "", usdaBest?.category ?? "");

      const validServingSp = merged.servingQty && merged.servingQty > 0 && merged.servingQty < 1000 ? merged.servingQty : null;
      const servTextSp = (offBest?.serving_size || usdaBest?.household_serving || "").trim();
      candidates.push({
        id,
        barcodes: [spBarcode],
        storeUnknown: true,
        brand: c.brand || null,
        name: c.name,
        ingredients,
        per: { quantity: 100, unit: merged.perUnit },
        serving: validServingSp
          ? {
              quantity: tidy(validServingSp),
              unit: merged.perUnit,
              ...(servTextSp ? { text: servTextSp } : {}),
            }
          : null,
        nutrients: usableNut ? merged.nutrients : {},
        packages: { [spBarcode]: { storeUnknown: true, itemCode } },
        source: merged.sourcesUsed.length === 2 ? "both" : merged.sourcesUsed[0] ?? (usdaBest ? "usda" : "off"),
        date: merged.date || lastChange,
        evidence: {
          scans: totalScans,
          hasImage,
          lastChange,
          inUsda: Boolean(usdaBest),
          inOff: Boolean(offBest),
          rawRows: c.oRows.length + c.uRows.length,
        },
        ...(cats.length ? { categories: cats } : {}),
        ...(merged.repairs.length ? { repairs: merged.repairs } : {}),
        ...(merged.contradiction ? { nutritionProblem: merged.contradiction } : {}),
      });
      spKept++;
    });
  }
  console.log(
    `[build] Step 3 done in ${((performance.now() - t3) / 1000).toFixed(1)}s: ${spRawRowsTotal} raw store-packed rows (${spItemCodes} item codes) -> ${spKept} kept products`,
  );

  // 4. Collapse same brand + name with same nutrition across multiple package sizes
  console.log("[build] Step 4: Collapsing same brand + name across package sizes...");
  const t4 = performance.now();
  const byBrandName = new Map<string, ProductRecord[]>();
  const ungrouped: ProductRecord[] = [];

  for (const p of candidates) {
    // Only collapse across barcodes when brand is known (avoids merging unrelated unbranded store items)
    // OR for non-store-packed unbranded products with exact multi-word name (>= 3 words)
    if (!p.storeUnknown && p.brand) {
      const key = nameKey(p.name, p.brand);
      const arr = byBrandName.get(key);
      if (arr) arr.push(p);
      else byBrandName.set(key, [p]);
    } else {
      ungrouped.push(p);
    }
  }

  const finalProducts: ProductRecord[] = [...ungrouped];
  let collapsedPackageCount = 0;
  let multiBarcodeProducts = 0;

  for (const group of byBrandName.values()) {
    if (group.length === 1) {
      finalProducts.push(group[0]!);
      continue;
    }
    // Highest-quality representative first
    group.sort((a, b) => productQualityScore(b) - productQualityScore(a));
    const clusters: ProductRecord[] = [];
    for (const item of group) {
      const targetIdx = clusters.findIndex((c) => productsAgreeOnNutrition(c, item));
      if (targetIdx >= 0) {
        clusters[targetIdx] = mergeTwoProducts(clusters[targetIdx]!, item);
        collapsedPackageCount++;
      } else {
        clusters.push(item);
      }
    }
    for (const c of clusters) {
      if (c.barcodes.length > 1) multiBarcodeProducts++;
      finalProducts.push(c);
    }
  }

  // Sort deterministically: most scanned first, then USDA+OFF, then id
  finalProducts.sort(
    (a, b) =>
      b.evidence.scans - a.evidence.scans ||
      Number(b.evidence.hasImage) - Number(a.evidence.hasImage) ||
      a.id.localeCompare(b.id),
  );

  console.log(
    `[build] Step 4 done in ${((performance.now() - t4) / 1000).toFixed(1)}s: ${candidates.length} -> ${finalProducts.length} products (${collapsedPackageCount} package-size barcodes collapsed into ${multiBarcodeProducts} multi-barcode products)`,
  );

  await droppedWriter.close();

  // Combine dropped-not-us.ndjson.gz + dropped-stage.ndjson.gz into one `dropped.ndjson.gz` (valid gzip concatenation!)
  console.log("[build] Combining dropped files into dropped.ndjson.gz...");
  if (existsSync(DROPPED_NOT_US_GZ)) {
    const cat = Bun.spawn(["sh", "-c", `cat "${DROPPED_NOT_US_GZ}" "${DROPPED_STAGE_GZ}" > "${DROPPED_FILE}"`]);
    const code = await cat.exited;
    if (code !== 0) throw new Error(`concat dropped failed: ${code}`);
    rmSync(DROPPED_STAGE_GZ, { force: true });
  }

  // 5. Write `products` table into work.sqlite AND stream `out/products.ndjson`
  console.log("[build] Step 5: Writing products table & out/products.ndjson...");
  db.run("DROP TABLE IF EXISTS products");
  db.run("DROP TABLE IF EXISTS product_barcodes");
  db.run(`
    CREATE TABLE products (
      id TEXT PRIMARY KEY,
      brand TEXT,
      name TEXT NOT NULL,
      source TEXT NOT NULL,
      date TEXT NOT NULL,
      scans INTEGER NOT NULL,
      has_image INTEGER NOT NULL,
      store_unknown INTEGER NOT NULL,
      barcode_count INTEGER NOT NULL,
      has_nutrients INTEGER NOT NULL,
      has_problem INTEGER NOT NULL,
      json TEXT NOT NULL
    );
    CREATE TABLE product_barcodes (
      barcode TEXT NOT NULL,
      product_id TEXT NOT NULL
    );
  `);

  const insProd = db.prepare(
    "INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insBc = db.prepare("INSERT INTO product_barcodes VALUES (?, ?)");

  const writer = Bun.file(PRODUCTS_JSON).writer();
  const insertChunk = db.transaction((chunk: ProductRecord[]) => {
    for (const p of chunk) {
      const json = JSON.stringify(p);
      writer.write(json + "\n");
      insProd.run(
        p.id,
        p.brand,
        p.name,
        p.source,
        p.date,
        p.evidence.scans,
        p.evidence.hasImage ? 1 : 0,
        p.storeUnknown ? 1 : 0,
        p.barcodes.length,
        Object.keys(p.nutrients).length > 0 ? 1 : 0,
        p.nutritionProblem ? 1 : 0,
        json,
      );
      for (const bc of p.barcodes) insBc.run(bc, p.id);
    }
  });

  for (let i = 0; i < finalProducts.length; i += 10000) {
    insertChunk(finalProducts.slice(i, i + 10000));
  }
  await writer.end();

  db.run("CREATE INDEX idx_pb_barcode ON product_barcodes (barcode)");
  db.run("CREATE INDEX idx_prod_scans ON products (scans DESC)");

  const stats = {
    ingest: ingestMeta,
    gtin: {
      distinct: gtinTotalDistinct,
      inBoth: gtinInBoth,
      offOnly: gtinOffOnly,
      usdaOnly: gtinUsdaOnly,
      keptBeforeSizeCollapse: gtinKept,
      withUnrepairedContradiction: gtinWithContradiction,
    },
    storePacked: {
      rawRows: spRawRowsTotal,
      distinctItemCodes: spItemCodes,
      keptProducts: spKept,
    },
    packageSizeCollapse: {
      before: candidates.length,
      after: finalProducts.length,
      collapsedBarcodes: collapsedPackageCount,
      multiBarcodeProducts,
    },
    drops: dropCounts,
    repairs: repairCounts,
    final: {
      products: finalProducts.length,
      totalBarcodesCovered: finalProducts.reduce((s, p) => s + p.barcodes.length, 0),
      withNutrients: finalProducts.filter((p) => Object.keys(p.nutrients).length > 0).length,
      withIngredients: finalProducts.filter((p) => Boolean(p.ingredients)).length,
      withScans: finalProducts.filter((p) => p.evidence.scans > 0).length,
      withImage: finalProducts.filter((p) => p.evidence.hasImage).length,
      fromBoth: finalProducts.filter((p) => p.source === "both").length,
      fromUsda: finalProducts.filter((p) => p.source === "usda").length,
      fromOff: finalProducts.filter((p) => p.source === "off").length,
    },
  };

  await Bun.write(STATS_FILE, JSON.stringify(stats, null, 2));
  db.close();
  console.log(`[build] Complete in ${((performance.now() - t0) / 1000).toFixed(1)}s!`);
  console.log(JSON.stringify(stats, null, 2));
}

if (import.meta.main) await main();
