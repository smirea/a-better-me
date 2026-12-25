#!/usr/bin/env bun
/**
 * Builds `out/products.ndjson` (matching `contract.md` and `Product` in `database.ts`) from `stage/work.sqlite` and `reading/`.
 * Flags: `--out <dir>`, `--no-reading`, `--reading-dir <dir>`.
 */
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { density } from "../../shared/food/food";
import type { Nutrients } from "../../shared/food/nutrients";
import { Product } from "../../server/src/food/database";
import { PLAIN, packageId, type PlainFood } from "../../server/src/food/find";
import { contradiction, type Label } from "../../server/src/food/label";
import { stems, words } from "../../server/src/food/words";
import {
  brandCollapseKey, checkLabelContradiction, chooseBestName, cleanBrand, hasUsableName, isForeignOffTaggedUs,
  isNonFood, isStaleProduct, isSupplement, mergeNutrition, parseServingCount,
  pickCleanIngredients, printedNum, rescaleMacrosByServing, usStoreBarcode,
  type DropReason, type SourceRecord,
} from "./clean";
import { inferOffUnit } from "./ingest";
import {
  DROPPED_NOT_US_GZ, NEW_NAMES_FILE, OUT_DIR, READING_DONE_DIR, READING_TODO_DIR, SALT_TWINS_FILE, STAGE_DIR, WORK_DB,
  openGzipWriter, openNdjsonWriter, parsePackageSize, tidy,
} from "./lib";
import { countsTheSame, problem } from "./release";

type PlainEntry = PlainFood & { density: number };
const PLAIN_BY_ID = new Map<string, PlainEntry>([...PLAIN.values()].map((p) => [p.id, { ...p, density: density(p.sizes, "") ?? 1 }]));
const SALT_TWINS = new Map<string, string>();
if (existsSync(SALT_TWINS_FILE)) {
  for (const raw of readFileSync(SALT_TWINS_FILE, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [a, b] = line.split("\t").map((s) => s.trim());
    if (a && b && PLAIN_BY_ID.has(a) && PLAIN_BY_ID.has(b)) { SALT_TWINS.set(a, b); SALT_TWINS.set(b, a); }
  }
}
const NEW_NAMES = new Map<string, string>();
if (existsSync(NEW_NAMES_FILE)) {
  for (const raw of readFileSync(NEW_NAMES_FILE, "utf8").split("\n").slice(1)) {
    const line = raw.replace(/\r$/, "").trim();
    if (!line || line.startsWith("#")) continue;
    const [name, id] = line.split("\t").map((s) => s.trim());
    if (name && id && (id === "none" || PLAIN_BY_ID.has(id))) NEW_NAMES.set(name, id);
  }
}

/** Mirrors `isCalled` in `server/src/food/label.ts` as an O(1) lookup table. */
const SAME_WORDS = new Set(["organic", "pure", "large"]);
const plainly = (text: string) => stems(text).filter((w) => !SAME_WORDS.has(w)).join(" ");
const EXACT_PLAIN = new Map<string, string | null>();
for (const pf of PLAIN_BY_ID.values()) for (const label of [pf.name, ...pf.aliases]) {
  const k = plainly(label);
  if (!k) continue;
  const prev = EXACT_PLAIN.get(k);
  EXACT_PLAIN.set(k, prev === undefined ? pf.id : prev === pf.id ? pf.id : null);
}
function exactPlainId(name: string, brand: string | null): string | undefined {
  const full = plainly(name), bStems = brand ? stems(brand).join(" ") : "";
  const noBrand = bStems ? plainly(` ${stems(name).join(" ")} `.replace(` ${bStems} `, " ").trim()) : full;
  const hits = new Set<string>();
  for (const k of [full, noBrand]) { const id = EXACT_PLAIN.get(k); if (id === null) return undefined; if (id) hits.add(id); }
  return hits.size === 1 ? [...hits][0] : undefined;
}

type InternalProduct = {
  barcodes: string[]; name: string; shortName?: string; brand: string | null;
  perUnit: "g" | "mL"; nutrients100: Nutrients; macrosRescaled: boolean;
  serving: { quantity: number; unit: "g" | "mL"; text?: string } | null;
  packages: Record<string, { grams?: number; milliliters?: number }>;
  ingredients?: string; parts?: Product["parts"]; plainCand?: string; fromNewName?: string;
  source: "open_food_facts" | "usda"; scans: number; hasImage: boolean; date: string;
  droppedReason?: DropReason;
};

type OffRow = { code: string; barcode_id: string | null; barcode_kind: string; item_code: string | null; name: string; generic_name: string; brand: string; brand_owner: string; quantity: string; product_quantity: number | null; serving_size: string; serving_quantity: number | null; ingredients: string; categories: string; countries_tags: string; scans: number; has_image: number; created_at: string; modified_at: string; modified_by: string; creator: string; nutrients_json: string };
type UsdaRow = { fdc_id: number; gtin_raw: string; barcode_id: string | null; barcode_kind: string; item_code: string | null; rev_rank: number; description: string; brand_owner: string; brand_name: string; subbrand_name: string; ingredients: string; serving_size: number | null; per_unit: "g" | "mL"; household_serving: string; category: string; package_weight: string; modified_date: string; available_date: string; publication_date: string; discontinued_date: string; nutrients_json: string };

const PRINTS_SERVINGS = /^(00|01[0-3]|04099100)/;
const NON_PLAIN_BRAND_RE = /\b(goldfish|chex\s*mix|m&m'?s?|nutella|hi-?chew|nutri-?grain|miss\s+vickie'?s?|popchips|popcorners|doritos|cheetos|oreo|pringles|lay'?s?|arizona|gatorade|monster|red\s+bull|skittles|snickers|reese'?s?|kit\s*kat|rxbar|iqbar|barebells|quest|clif|larabar)\b/i;
const BENIGN_WORDS = new Set("boneless skinless all natural fresh frozen chewy energy premium gourmet authentic traditional select choice prime grade usda certified kosher individually wrapped pack style brand".split(" "));
const COLLAPSE_FILLERS = new Set([...BENIGN_WORDS, "the", "pure", "origin", "classic", "bar", "drink", "beverag", "bottl", "can"]);
const MODIFIER_WORDS = new Set("0% 1% 2% whole skim nonfat lowfat reduced light lite zero free diet unsweetened sweetened unsalted salted spicy mild hot mini thin thick decaf roasted raw cooked smoked vanilla chocolate strawberry blueberry raspberry banana honey maple cinnamon garlic bbq ranch buffalo teriyaki plain crunchy creamy smooth chunky extra dark milk white lemon lime orange peach mango coconut almond peanut caramel mint mocha espresso".split(" "));

/** A product's emitted label (`per` + printed nutrients), used by `countsTheSame` and `contradiction`. */
function productLabel(p: Pick<InternalProduct, "barcodes" | "source" | "perUnit" | "serving" | "nutrients100">): Label {
  const perServing = Boolean(p.serving && p.serving.quantity > 0 && (p.source === "usda" || p.barcodes.some((b) => PRINTS_SERVINGS.test(b) || !/^\d+$/.test(b))));
  const per = perServing ? { quantity: p.serving!.quantity, unit: p.serving!.unit } : { quantity: 100, unit: p.perUnit };
  const nutrients = perServing
    ? Object.fromEntries(Object.entries(p.nutrients100).map(([id, v]) => [id, printedNum((v * per.quantity) / 100)]))
    : p.nutrients100;
  return { per, nutrients };
}

/** Per `contract.md`: serving amount for comparing a product against a plain food. */
function plainServingAmount(pf: PlainEntry, perUnit: "g" | "mL", servingQty: number | null): number {
  const first = pf.sizes[0]?.grams ? pf.sizes[0].grams / (perUnit === "mL" ? pf.density : 1) : 100;
  return !servingQty || servingQty <= 0 || (servingQty < 15 && servingQty < first / 2) ? first : servingQty;
}

const plainLabel = (pf: PlainEntry, unit: "g" | "mL"): Label =>
  ({ per: { quantity: unit === "mL" ? 100 / pf.density : 100, unit }, nutrients: pf.nutrients });

/** Matches a product label against a plain food via `countsTheSame`, retrying its salt twin when only sodium fails. */
function matchPlainWithTwin(lbl: Label | null, servingQty: number | null, plainCand: string): { plain?: string; like?: string; twinSwapped?: boolean } {
  const pf = PLAIN_BY_ID.get(plainCand)!;
  if (!lbl) return { plain: plainCand };
  const unit = lbl.per.unit as "g" | "mL", q = plainServingAmount(pf, unit, servingQty), pfLbl = plainLabel(pf, unit);
  if (countsTheSame(lbl, pfLbl, q)) return { plain: plainCand };
  const twinId = SALT_TWINS.get(plainCand);
  if (twinId && lbl.nutrients["307"] !== undefined) {
    const noNa = { ...lbl.nutrients }; delete noNa["307"];
    if (countsTheSame({ per: lbl.per, nutrients: noNa }, pfLbl, q)) {
      const twin = PLAIN_BY_ID.get(twinId)!;
      if (countsTheSame(lbl, plainLabel(twin, unit), plainServingAmount(twin, unit, servingQty))) return { plain: twinId, twinSwapped: true };
    }
  }
  return { like: plainCand };
}

const offToSource = (r: OffRow): SourceRecord => ({
  source: "off", date: (r.modified_at || r.created_at || "").slice(0, 10),
  perUnit: inferOffUnit(r.serving_size, r.quantity, r.categories),
  servingQty: r.serving_quantity && r.serving_quantity > 0 ? r.serving_quantity : null,
  nutrients: JSON.parse(r.nutrients_json) as Nutrients, name: r.name || r.generic_name,
  ingredients: r.ingredients, categories: r.categories,
  isStaleUsdaCopy: r.scans === 0 && r.has_image === 0 && /^(usda-ndb-import|org-database-usda|org-usda-test)$/i.test(r.creator),
});
const usdaToSource = (r: UsdaRow): SourceRecord => ({
  source: "usda", date: (r.modified_date || r.available_date || r.publication_date || "").slice(0, 10),
  perUnit: r.per_unit === "mL" ? "mL" : "g",
  servingQty: r.serving_size && r.serving_size > 0 ? r.serving_size : null,
  nutrients: JSON.parse(r.nutrients_json) as Nutrients, name: r.description, ingredients: r.ingredients, categories: r.category,
});
const hasNutrients = (n: Nutrients, serv: number | null) => {
  const vals = Object.values(n);
  return vals.length > 0 && (Boolean(serv) || vals.some((v) => v > 0));
};

function pickPackage(off: OffRow | null, usda: UsdaRow | null, unit: "g" | "mL", serv: number | null): { grams?: number; milliliters?: number } | undefined {
  const raw = usda?.package_weight || off?.quantity || "";
  let net = parsePackageSize(raw, unit);
  if (!net && off?.product_quantity && off.product_quantity > 0 && (!serv || off.product_quantity > serv * 1.02)) net = tidy(off.product_quantity);
  if (net && serv && net <= serv * 1.02 && !/\b(can|bottle|container|package|pack|packet|pouch|bag|bar|box|carton|tub|jar|cup|pint|quart|gallon)s?\b/i.test(`${raw} ${off?.serving_size ?? ""} ${usda?.household_serving ?? ""}`)) net = undefined;
  return net ? (unit === "mL" ? { milliliters: net } : { grams: net }) : undefined;
}

const nameGroupStems = (name: string, brand?: string | null) => {
  let s = name.replace(/\b(oat|almond|coconut|soy|cashew|hemp|rice|pea)milks?\b/gi, "$1 milk").replace(/\bprotien\b/gi, "protein").replace(/\bprotein\s+bars?\b/gi, " ");
  const bSet = brand ? new Set(stems(brand)) : null;
  const raw = [...new Set(stems(s).filter((w) => !bSet?.has(w)))];
  const kept = raw.filter((w) => !COLLAPSE_FILLERS.has(w));
  return (kept.length ? kept : raw.length ? raw : [...new Set(stems(name))]).sort();
};
const modifiersOf = (name: string) => new Set(words(name).filter((w) => MODIFIER_WORDS.has(w)));
const decisionKey = (name: string, brand: string | null) => `${stems(name).join(" ")}|${brandCollapseKey(brand)}`;

function canCollapse(a: InternalProduct, b: InternalProduct): boolean {
  if (!Object.keys(a.nutrients100).length || !Object.keys(b.nutrients100).length) return true;
  const sa = a.serving?.quantity && a.serving.quantity >= 15 ? a.serving.quantity : 100;
  const sb = b.serving?.quantity && b.serving.quantity >= 15 ? b.serving.quantity : 100;
  return countsTheSame(productLabel(a), productLabel(b), Math.min(100, sa, sb));
}

function mergeGroup(list: InternalProduct[], canonicalBrand?: string | null): InternalProduct {
  list.sort((a, b) =>
    b.scans - a.scans || Number(Object.keys(b.nutrients100).length > 0) - Number(Object.keys(a.nutrients100).length > 0) ||
    Number(b.hasImage) - Number(a.hasImage) || b.date.localeCompare(a.date) || a.barcodes[0]!.localeCompare(b.barcodes[0]!),
  );
  const p = list[0]!;
  const freshUsda = (x: InternalProduct) => Number(x.source === "usda" && x.date >= "2022");
  const numOk = (x: InternalProduct) => Object.keys(x.nutrients100).length > 0 && !contradiction(productLabel(x));
  const numList = list.filter(numOk).sort((a, b) =>
    freshUsda(b) - freshUsda(a) || b.date.localeCompare(a.date) || Number(b.source === "usda") - Number(a.source === "usda") || b.scans - a.scans || a.barcodes[0]!.localeCompare(b.barcodes[0]!),
  );
  const nWin = numList[0] ?? list.find((x) => Object.keys(x.nutrients100).length > 0) ?? p;
  const barcodes = [...new Set(list.flatMap((x) => x.barcodes))].sort();
  const packages: Record<string, { grams?: number; milliliters?: number }> = {};
  const nutrients100: Nutrients = { ...nWin.nutrients100 };
  const serv = (nWin.serving?.unit === nWin.perUnit ? nWin.serving : null) ?? p.serving ?? list.find((x) => x.serving)?.serving ?? null;
  for (const x of list) Object.assign(packages, x.packages);
  for (const x of numList.slice(1)) if (x.perUnit === nWin.perUnit) {
    for (const [id, v] of Object.entries(x.nutrients100)) {
      if (nutrients100[id] !== undefined) continue;
      if ((id === "606" && (nutrients100.f ?? 0) === 0) || ((id === "269" || id === "291") && (nutrients100.c ?? 0) === 0) || (id === "539" && (nutrients100["269"] ?? 0) === 0)) continue;
      const cand = { ...nutrients100, [id]: v };
      if (!checkLabelContradiction(cand, nWin.perUnit, serv?.quantity ?? null, p.name)) nutrients100[id] = v;
    }
  }
  const plainHolder = list.find((x) => x.plainCand && x.plainCand !== "none") ?? list.find((x) => x.plainCand);
  return {
    barcodes, name: p.name, shortName: p.shortName ?? list.find((x) => x.shortName)?.shortName,
    brand: canonicalBrand !== undefined ? canonicalBrand : p.brand, perUnit: nWin.perUnit, nutrients100, macrosRescaled: nWin.macrosRescaled,
    serving: serv, packages,
    ingredients: list.find((x) => x.source === "usda" && x.ingredients)?.ingredients ?? p.ingredients ?? list.find((x) => x.ingredients)?.ingredients,
    parts: p.parts ?? list.find((x) => x.parts)?.parts, plainCand: plainHolder?.plainCand, fromNewName: plainHolder?.fromNewName,
    source: nWin.source, scans: list.reduce((s, x) => s + x.scans, 0),
    hasImage: list.some((x) => x.hasImage), date: list.reduce((d, x) => (x.date > d ? x.date : d), p.date),
  };
}

type ReadingFact = { file: string; line: number; barcode: string; field: string; value: string };
const VALID_FIELDS = new Set(["plain", "new", "name", "short", "brand", "same", "drop", "numbers", "parts"]);

function parseParts(raw: string): Product["parts"] | string {
  let arr: unknown;
  try { arr = JSON.parse(raw); } catch { return "invalid JSON"; }
  if (!Array.isArray(arr)) return "parts must be an array";
  const out: NonNullable<Product["parts"]> = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") return "part must be an object";
    const o = item as Record<string, unknown>;
    if (typeof o.name !== "string" || !o.name.trim()) return "part missing name";
    if (typeof o.grams !== "number" || !Number.isFinite(o.grams) || o.grams <= 0) return "part invalid grams";
    if (typeof o.counted !== "boolean") return "part missing boolean counted";
    if (o.closest !== undefined && (typeof o.closest !== "string" || !PLAIN_BY_ID.has(o.closest))) return `unknown part closest id: ${String(o.closest)}`;
    out.push({ name: o.name.trim(), ...(typeof o.closest === "string" && { closest: o.closest }), grams: tidy(o.grams), counted: o.counted });
  }
  return out;
}

/** Median kcal/100 of non-flagged products sharing similar content stems (for `numbers wrong` whole-serving recovery). */
function buildPeerIndex(records: InternalProduct[], badSet: Set<InternalProduct>) {
  const byStem = new Map<string, InternalProduct[]>();
  for (const r of records) {
    if (badSet.has(r) || r.droppedReason || r.nutrients100.k === undefined) continue;
    for (const s of nameGroupStems(r.name)) (byStem.get(s) ?? byStem.set(s, []).get(s)!).push(r);
  }
  return (rec: InternalProduct, overrideName?: string): { median: number; peers: number } | null => {
    const qs = nameGroupStems(overrideName || rec.name);
    if (!qs.length) return null;
    const minShare = qs.length >= 2 ? 2 : 1;
    const counts = new Map<InternalProduct, number>();
    for (const s of qs) {
      const list = byStem.get(s);
      if (!list || (qs.length >= 2 && list.length > 60000)) continue;
      for (const p of list) if (p !== rec && p.perUnit === rec.perUnit) counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    let best = [...counts.entries()].filter(([, c]) => c >= minShare);
    if (best.length < 3 && minShare > 1) best = [...counts.entries()];
    if (best.length < 3) return null;
    best.sort((a, b) => b[1] - a[1]);
    const topScore = best[0]![1];
    let pick = best.filter(([, c]) => c >= Math.max(minShare, topScore - 1));
    if (pick.length < 3) pick = best.slice(0, Math.min(25, best.length));
    const ks = pick.map(([p]) => p.nutrients100.k!).sort((a, b) => a - b);
    const mid = Math.floor(ks.length / 2);
    return { median: ks.length % 2 ? ks[mid]! : (ks[mid - 1]! + ks[mid]!) / 2, peers: ks.length };
  };
}

function applyReadingFacts(
  records: InternalProduct[],
  droppedBarcodes: Map<string, string>,
  readingDir: string,
  drop: (reason: DropReason, row: Record<string, unknown>) => void,
) {
  const report = {
    files: [] as string[], lines: 0, applied: {} as Record<string, number>, newMappedNone: 0, unmappedNew: {} as Record<string, number>, alreadyDropped: 0, alreadyMerged: 0, readSilent: 0,
    refused: [] as { file: string; line: number; barcode: string; field: string; value: string; reason: string }[],
    sameContradictions: [] as { a: string; b: string; nameA: string; nameB: string }[],
    numbersActions: [] as { barcode: string; name: string; flag: string; action: string; rawK?: number; scaledK?: number; medianK?: number; serving?: number }[],
  };
  if (!existsSync(readingDir)) return { records, nameDecisions: new Map<string, string>(), barcodeDecisions: new Map<string, string>(), report };
  const files = readdirSync(readingDir).filter((f) => f.endsWith(".tsv")).sort();
  report.files = files;

  const byBc = new Map<string, InternalProduct>();
  for (const r of records) for (const bc of r.barcodes) byBc.set(bc, r);

  const facts: ReadingFact[] = [];
  const refuse = (f: ReadingFact, reason: string) => {
    report.refused.push({ ...f, reason });
    console.warn(`[reading] REFUSED ${f.file}:${f.line} ${f.barcode}\t${f.field}\t${f.value.slice(0, 80)} -> ${reason}`);
  };

  for (const file of files) {
    const lines = readFileSync(join(readingDir, file), "utf8").split("\n");
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i]!.replace(/\r$/, "");
      if (!raw.trim() || raw.startsWith("#")) continue;
      report.lines++;
      const cols = raw.split("\t");
      const rawBc = (cols[0] ?? "").trim(), field = (cols[1] ?? "").trim(), value = cols.slice(2).join("\t").trim();
      const f: ReadingFact = { file, line: i + 1, barcode: rawBc, field, value };
      if (cols.length < 3 || !rawBc || !field) { refuse(f, "expected 3 tab-separated columns"); continue; }
      if (!VALID_FIELDS.has(field)) { refuse(f, `unknown field "${field}"`); continue; }
      let bc: string;
      try { bc = packageId(rawBc); } catch { refuse(f, "invalid barcode"); continue; }
      f.barcode = bc;
      if (!byBc.has(bc)) {
        const why = droppedBarcodes.get(bc);
        if ((field === "drop" || field === "new") && why) { report.alreadyDropped++; continue; }
        if (field === "new") continue;
        refuse(f, why ? `barcode already dropped by build (${why})` : "unknown barcode");
        continue;
      }
      facts.push(f);
    }
  }
  const inc = (k: string) => (report.applied[k] = (report.applied[k] ?? 0) + 1);

  // 1. drops
  for (const f of facts.filter((x) => x.field === "drop")) {
    if (f.value !== "foreign" && f.value !== "notfood") { refuse(f, `invalid drop value "${f.value}"`); continue; }
    const rec = byBc.get(f.barcode)!;
    if (!rec.droppedReason) {
      rec.droppedReason = f.value === "foreign" ? "reading_foreign" : "reading_notfood";
      drop(rec.droppedReason, { barcodes: rec.barcodes, name: rec.name, brand: rec.brand });
      inc(`drop:${f.value}`);
    }
  }

  // 2. numbers (serving | wrong) — with whole-serving recovery on `wrong`
  const numFacts = facts.filter((x) => x.field === "numbers");
  const nameOverride = new Map(facts.filter((x) => x.field === "name" && x.value).map((x) => [x.barcode, x.value]));
  const badSet = new Set(numFacts.map((f) => byBc.get(f.barcode)!));
  const peerMedian = numFacts.some((f) => f.value === "wrong") ? buildPeerIndex(records, badSet) : null;
  for (const f of numFacts) {
    if (f.value !== "serving" && f.value !== "wrong") { refuse(f, `invalid numbers value "${f.value}"`); continue; }
    const rec = byBc.get(f.barcode)!;
    if (rec.droppedReason) continue;
    const serv = rec.serving?.quantity ?? 0;
    if (f.value === "serving") {
      let action: string;
      if (rec.macrosRescaled) action = "already_repaired_by_build";
      else if (serv >= 5 && serv < 98 && Object.keys(rec.nutrients100).length) {
        const scaled = rescaleMacrosByServing(rec.nutrients100, serv);
        const contra = checkLabelContradiction(scaled, rec.perUnit, serv, rec.name);
        if (!contra) { rec.nutrients100 = scaled; rec.macrosRescaled = true; action = `rescaled_macros_by_${tidy(100 / serv)}`; }
        else { rec.nutrients100 = {}; action = `removed:${contra}`; }
      } else { rec.nutrients100 = {}; action = "removed_no_serving"; }
      report.numbersActions.push({ barcode: f.barcode, name: rec.name, flag: "serving", action });
      inc("numbers:serving");
    } else {
      const rawK = rec.nutrients100.k;
      const hasMacros = rec.nutrients100.p !== undefined || rec.nutrients100.f !== undefined || rec.nutrients100.c !== undefined;
      let recovered = false, why = "no_serving_or_empty", scaledK: number | undefined, medianK: number | undefined;
      if (serv >= 5 && serv <= 95 && rawK !== undefined && rawK >= 10 && hasMacros) {
        const factor = 100 / serv;
        const scaledAll = Object.fromEntries(Object.entries(rec.nutrients100).map(([id, v]) => [id, tidy(v * factor)]));
        scaledK = scaledAll.k;
        const cLabel = contradiction({ per: { quantity: 100, unit: rec.perUnit }, nutrients: scaledAll });
        const cMacro = checkLabelContradiction(scaledAll, rec.perUnit, serv, rec.name);
        if (cLabel || cMacro) why = `contradiction:${cLabel ?? cMacro}`;
        else {
          const peer = peerMedian?.(rec, nameOverride.get(f.barcode));
          if (!peer || peer.median < 15) why = "no_similar_peers";
          else {
            medianK = tidy(peer.median);
            if (scaledK! >= 15 && Math.abs(scaledK! - peer.median) <= 0.30 * peer.median && Math.abs(scaledK! - peer.median) < Math.abs(rawK - peer.median)) {
              rec.nutrients100 = scaledAll;
              recovered = true;
            } else why = `outside_30pct_median(${tidy(scaledK!)}_vs_${medianK})`;
          }
        }
      }
      if (recovered) {
        report.numbersActions.push({ barcode: f.barcode, name: nameOverride.get(f.barcode) ?? rec.name, flag: "wrong", action: "kept_as_serving", rawK, scaledK, medianK, serving: serv });
        inc("numbers:wrong:kept_as_serving");
      } else {
        rec.nutrients100 = {};
        report.numbersActions.push({ barcode: f.barcode, name: nameOverride.get(f.barcode) ?? rec.name, flag: "wrong", action: `removed:${why}`, rawK, scaledK, medianK, serving: serv || undefined });
        inc("numbers:wrong:removed");
      }
    }
  }

  // 3. same (<other barcode>) — check numbers don't contradict before merging
  const removed = new Set<InternalProduct>();
  for (const f of facts.filter((x) => x.field === "same")) {
    let otherBc: string;
    try { otherBc = packageId(f.value); } catch { refuse(f, `invalid target barcode "${f.value}"`); continue; }
    const a = byBc.get(f.barcode)!, b = byBc.get(otherBc);
    if (!b) { const why = droppedBarcodes.get(otherBc); refuse(f, why ? `target already dropped (${why})` : `unknown target barcode ${otherBc}`); continue; }
    if (a.droppedReason || b.droppedReason) continue;
    if (a === b) { report.alreadyMerged++; continue; }
    if (Object.keys(a.nutrients100).length && Object.keys(b.nutrients100).length && !canCollapse(a, b)) {
      report.sameContradictions.push({ a: f.barcode, b: otherBc, nameA: a.name, nameB: b.name });
      console.warn(`[reading] SAME CONTRADICTION ${f.barcode} (${a.name}) vs ${otherBc} (${b.name})`);
      continue;
    }
    const merged = mergeGroup([a, b]);
    removed.add(a); removed.add(b);
    for (const bc of merged.barcodes) byBc.set(bc, merged);
    records.push(merged);
    inc("same");
  }

  // 4. name, short, brand, parts, plain, new (via reading/new-names.tsv)
  const barcodeDecisions = new Map<string, string>(), nameDecisions = new Map<string, string>();
  for (const f of facts) {
    if (f.field === "drop" || f.field === "numbers" || f.field === "same" || f.field === "new") continue;
    const rec = byBc.get(f.barcode)!;
    if (rec.droppedReason) continue;
    if (f.field === "name") { if (!f.value) refuse(f, "empty name"); else { rec.name = f.value; inc("name"); } }
    else if (f.field === "short") { if (!f.value) refuse(f, "empty short"); else { rec.shortName = f.value === "none" ? undefined : f.value; inc("short"); } }
    else if (f.field === "brand") { if (!f.value) refuse(f, "empty brand"); else { rec.brand = f.value === "none" ? null : f.value; inc("brand"); } }
    else if (f.field === "parts") { const p = parseParts(f.value); if (typeof p === "string") refuse(f, p); else { rec.parts = p; inc("parts"); } }
    else if (f.field === "plain") {
      if (f.value !== "none" && !PLAIN_BY_ID.has(f.value)) refuse(f, `unknown plain food id "${f.value}"`);
      else { rec.plainCand = f.value; barcodeDecisions.set(f.barcode, f.value); inc("plain"); }
    }
  }
  for (const f of facts.filter((x) => x.field === "new")) {
    const rec = byBc.get(f.barcode)!;
    if (rec.droppedReason) continue;
    const mapped = NEW_NAMES.get(f.value);
    if (mapped === undefined) { report.unmappedNew[f.value] = (report.unmappedNew[f.value] ?? 0) + 1; continue; }
    if (mapped === "none") { report.newMappedNone++; continue; }
    if (!rec.plainCand || rec.plainCand === "none") {
      rec.plainCand = mapped; rec.fromNewName = f.value; barcodeDecisions.set(f.barcode, mapped); inc("new:plain");
    }
  }
  const unmapped = Object.entries(report.unmappedNew).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (unmapped.length) console.warn(`[reading] UNMAPPED new names (${unmapped.length}):\n${unmapped.map(([n, c]) => `  ${c}\t${n}`).join("\n")}`);
  // Mark every barcode in a finished packet's todo file without an explicit `plain` line as decided "none"
  for (const file of files) {
    const m = /^(\d+)-(\d+)\.tsv$/.exec(file);
    const todoPath = m ? join(READING_TODO_DIR, m[1]!, `${m[2]!}.tsv`) : null;
    if (!todoPath || !existsSync(todoPath)) continue;
    const tLines = readFileSync(todoPath, "utf8").split("\n");
    for (let i = 1; i < tLines.length; i++) {
      const rawBc = tLines[i]!.split("\t")[0]?.trim();
      if (!rawBc) continue;
      let bc: string;
      try { bc = packageId(rawBc); } catch { continue; }
      if (barcodeDecisions.has(bc)) continue;
      barcodeDecisions.set(bc, "none");
      report.readSilent++;
      const rec = byBc.get(bc);
      if (rec && !rec.droppedReason && !rec.plainCand) rec.plainCand = "none";
    }
  }
  const liveRecords = records.filter((r) => !removed.has(r) && !r.droppedReason);
  for (const r of liveRecords) if (r.plainCand) {
    const dk = decisionKey(r.name, r.brand);
    if (r.plainCand !== "none" || !nameDecisions.has(dk)) nameDecisions.set(dk, r.plainCand);
    for (const bc of r.barcodes) if (!barcodeDecisions.has(bc)) barcodeDecisions.set(bc, r.plainCand);
  }
  return { records: liveRecords, nameDecisions, barcodeDecisions, report };
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (flag: string) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
  const outDir = arg("--out") ?? OUT_DIR;
  const useReading = !args.includes("--no-reading");
  const readingDir = arg("--reading-dir") ?? READING_DONE_DIR;

  mkdirSync(outDir, { recursive: true });
  const db = new Database(WORK_DB, { readonly: true });
  const dropped = openGzipWriter(`${STAGE_DIR}/dropped-stage.ndjson.gz`);
  const drops: Record<string, number> = {};
  const droppedBarcodes = new Map<string, string>();
  const drop = (reason: DropReason, row: Record<string, unknown>) => {
    drops[reason] = (drops[reason] ?? 0) + 1;
    dropped.write({ reason, ...row });
    if (typeof row.barcode === "string") droppedBarcodes.set(row.barcode, reason);
    if (Array.isArray(row.barcodes)) for (const b of row.barcodes) droppedBarcodes.set(String(b), reason);
  };

  const repairCounts: Record<string, number> = {};
  const offMap = new Map<string, OffRow>();
  for (const r of db.query("SELECT * FROM off_raw").all() as OffRow[]) {
    if (r.barcode_kind === "invalid" || !r.barcode_id) { drop("invalid_barcode", { source: "off", code: r.code, name: r.name }); continue; }
    const bc = r.barcode_kind === "store_packed" ? usStoreBarcode(r.item_code, r.brand, r.brand_owner, r.name) : r.barcode_id;
    if (!bc) { drop("store_packed", { source: "off", code: r.code, name: r.name, brand: r.brand }); continue; }
    const prev = offMap.get(bc);
    if (!prev || r.scans > prev.scans || (r.scans === prev.scans && r.modified_at > prev.modified_at)) offMap.set(bc, r);
  }
  const usdaMap = new Map<string, UsdaRow[]>();
  for (const r of db.query("SELECT * FROM usda_raw ORDER BY barcode_id, rev_rank").all() as UsdaRow[]) {
    if (r.barcode_kind === "invalid" || !r.barcode_id) { if (r.rev_rank === 0) drop("invalid_barcode", { source: "usda", code: r.gtin_raw, name: r.description }); continue; }
    const bc = r.barcode_kind === "store_packed" ? usStoreBarcode(r.item_code, r.brand_name, r.brand_owner, r.description) : r.barcode_id;
    if (!bc) { if (r.rev_rank === 0) drop("store_packed", { source: "usda", code: r.gtin_raw, name: r.description, brand: r.brand_name }); continue; }
    (usdaMap.get(bc) ?? usdaMap.set(bc, []).get(bc)!).push(r);
  }

  const allBarcodes = [...new Set([...offMap.keys(), ...usdaMap.keys()])].sort();
  const singleProducts: InternalProduct[] = [];
  let contradictions = 0;

  for (const bc of allBarcodes) {
    const off = offMap.get(bc) ?? null, usdaRevs = usdaMap.get(bc) ?? [], usda = usdaRevs[0] ?? null;
    const brand = cleanBrand(usda?.brand_name || usda?.subbrand_name || off?.brand || usda?.brand_owner || off?.brand_owner || "", usda?.brand_owner || off?.brand_owner || "") || null;
    const name = chooseBestName(off?.name ?? "", off?.generic_name ?? "", usda?.description ?? "", brand ?? "");
    if (off && !usda && isForeignOffTaggedUs(bc, off.countries_tags, off.name || off.generic_name, brand ?? off.brand, off.ingredients)) { drop("not_us", { barcode: bc, name: off.name, brand }); continue; }
    if (!hasUsableName(name)) { drop("no_usable_name", { barcode: bc, rawName: off?.name || usda?.description }); continue; }
    if (isNonFood(name, brand ?? "", off?.categories ?? "", usda?.category ?? "")) { drop("non_food", { barcode: bc, name, brand }); continue; }
    if (isSupplement(name, off?.categories ?? "", usda?.category ?? "")) { drop("supplement", { barcode: bc, name, brand }); continue; }
    const scans = off?.scans ?? 0, hasImage = Boolean(off?.has_image);
    const offDate = (off?.modified_at || off?.created_at || "").slice(0, 10), usdaDate = (usda?.modified_date || usda?.available_date || usda?.publication_date || "").slice(0, 10);
    const lastChange = offDate >= usdaDate ? offDate : usdaDate;
    if (usda && !off && usda.discontinued_date) { drop("discontinued", { barcode: bc, name, brand }); continue; }
    if (isStaleProduct(scans, hasImage, lastChange, off && !usda ? { createdAt: off.created_at, modifiedAt: off.modified_at, modifiedBy: off.modified_by } : undefined)) { drop("stale", { barcode: bc, name, brand }); continue; }
    const merged = mergeNutrition(off ? offToSource(off) : null, usdaRevs.map(usdaToSource));
    for (const r of merged.repairs) repairCounts[`${r.rule}:${r.action}`] = (repairCounts[`${r.rule}:${r.action}`] ?? 0) + 1;
    if (merged.contradiction) contradictions++;
    const usableN = hasNutrients(merged.nutrients, merged.servingQty), ingredients = pickCleanIngredients(off?.ingredients, usda?.ingredients);
    if (!usableN && !ingredients) { drop("no_numbers_and_no_ingredients", { barcode: bc, name, brand }); continue; }
    const servText = (merged.primarySource === "off" ? (off?.serving_size || usda?.household_serving) : (usda?.household_serving || off?.serving_size))?.trim() || undefined;
    const serving = merged.servingQty ? { quantity: tidy(merged.servingQty), unit: merged.perUnit, ...(servText && { text: servText }) } : null;
    const pkg = pickPackage(off, usda, merged.perUnit, merged.servingQty);
    const source: "open_food_facts" | "usda" = merged.primarySource === "off" ? "open_food_facts" : merged.primarySource === "usda" ? "usda" : usda ? "usda" : "open_food_facts";
    singleProducts.push({ barcodes: [bc], name, brand, perUnit: merged.perUnit, nutrients100: usableN ? merged.nutrients : {}, macrosRescaled: Boolean(merged.macrosRescaled), serving, packages: pkg ? { [bc]: pkg } : {}, ingredients, source, scans, hasImage, date: lastChange });
  }

  // Collapse branded duplicates: compare brands without spaces/punctuation/accents; most common spelling wins
  const unbranded: InternalProduct[] = [], byBrand = new Map<string, InternalProduct[]>();
  for (const p of singleProducts) {
    const bk = brandCollapseKey(p.brand);
    if (!bk) unbranded.push(p); else (byBrand.get(bk) ?? byBrand.set(bk, []).get(bk)!).push(p);
  }
  const collapsed: InternalProduct[] = [...unbranded];
  let collapsedByName = 0;
  for (const items of byBrand.values()) {
    const spellCounts = new Map<string, { n: number; scans: number }>();
    for (const p of items) if (p.brand) { const c = spellCounts.get(p.brand) ?? { n: 0, scans: 0 }; c.n++; c.scans += p.scans; spellCounts.set(p.brand, c); }
    const canonicalBrand = [...spellCounts.entries()].sort((a, b) => b[1].n - a[1].n || b[1].scans - a[1].scans || a[0].localeCompare(b[0]))[0]?.[0] ?? items[0]!.brand;
    const byKey = new Map<string, InternalProduct[]>();
    for (const p of items) { const k = nameGroupStems(p.name, canonicalBrand).join(" "); (byKey.get(k) ?? byKey.set(k, []).get(k)!).push(p); }
    type Cl = { item: InternalProduct; stems: Set<string>; mods: Set<string> };
    const clusters: Cl[] = [];
    for (const group of byKey.values()) {
      const buckets: InternalProduct[][] = [];
      for (const p of group) { const hit = buckets.find((b) => canCollapse(b[0]!, p)); if (hit) { hit.push(p); collapsedByName++; } else buckets.push([p]); }
      for (const b of buckets) { const m = mergeGroup(b, canonicalBrand); clusters.push({ item: m, stems: new Set(nameGroupStems(m.name, canonicalBrand)), mods: modifiersOf(m.name) }); }
    }
    clusters.sort((a, b) => b.item.scans - a.item.scans || a.item.barcodes[0]!.localeCompare(b.item.barcodes[0]!));
    const kept: Cl[] = [], byStem = new Map<string, Cl[]>();
    for (const c of clusters) {
      let hit: Cl | undefined;
      if (c.stems.size >= 2) {
        const seen = new Set<Cl>();
        for (const s of c.stems) {
          const list = byStem.get(s);
          if (!list || list.length > 250) continue;
          for (const k of list) {
            if (seen.has(k)) continue;
            seen.add(k);
            if (k.stems.size < 2 || k.mods.size !== c.mods.size || ![...k.mods].every((m) => c.mods.has(m))) continue;
            let inter = 0; for (const x of c.stems) if (k.stems.has(x)) inter++;
            const isSub = inter === Math.min(c.stems.size, k.stems.size) && Math.abs(c.stems.size - k.stems.size) <= 2;
            if ((isSub || inter / (c.stems.size + k.stems.size - inter) >= 0.75) && canCollapse(k.item, c.item)) { hit = k; break; }
          }
          if (hit) break;
        }
      }
      if (hit) { hit.item = mergeGroup([hit.item, c.item], canonicalBrand); collapsedByName++; }
      else { kept.push(c); for (const s of c.stems) (byStem.get(s) ?? byStem.set(s, []).get(s)!).push(c); }
    }
    for (const k of kept) collapsed.push(k.item);
  }

  const { records: liveRecords, nameDecisions, barcodeDecisions, report: readingReport } = useReading
    ? applyReadingFacts(collapsed, droppedBarcodes, readingDir, drop)
    : { records: collapsed, nameDecisions: new Map<string, string>(), barcodeDecisions: new Map<string, string>(), report: null };

  // Plain-food matching + contract validation (same `Product` & `problem` check as `release.ts`, so release refuses 0)
  let plainMatched = 0, plainLiked = 0, plainTwinSwapped = 0, plainFromNew = 0, likeFromNew = 0, finalStrippedNutrients = 0;
  const finalRecords: Product[] = [];
  for (const p of liveRecords) {
    const hasN = Object.keys(p.nutrients100).length > 0;
    const lbl = hasN ? productLabel(p) : { per: { quantity: 100, unit: p.perUnit }, nutrients: undefined as Nutrients | undefined };
    let nutrients = lbl.nutrients;
    let per = lbl.per as { quantity: number; unit: "g" | "mL" };
    if (nutrients) {
      let c = contradiction({ per, nutrients });
      if (c?.includes("saturated fat") && nutrients["606"] !== undefined) { const t = { ...nutrients }; delete t["606"]; if (!contradiction({ per, nutrients: t })) nutrients = t; }
      else if (c?.includes("sugar") && nutrients["269"] !== undefined) { const t = { ...nutrients }; delete t["269"]; if (!contradiction({ per, nutrients: t })) nutrients = t; }
      c = contradiction({ per, nutrients });
      if (c) { nutrients = undefined; per = { quantity: 100, unit: p.perUnit }; finalStrippedNutrients++; }
    }
    if (!nutrients && !p.ingredients) { drop("no_numbers_and_no_ingredients", { barcodes: p.barcodes, name: p.name, brand: p.brand }); continue; }

    const exactOk = p.scans === 0 && Boolean(nutrients) && !NON_PLAIN_BRAND_RE.test(p.brand ?? "");
    const plainCand = p.plainCand ?? nameDecisions.get(decisionKey(p.name, p.brand)) ?? (exactOk ? exactPlainId(p.name, p.brand) : undefined);
    let plain: string | undefined, like: string | undefined;
    if (plainCand && plainCand !== "none" && PLAIN_BY_ID.has(plainCand)) {
      const m = matchPlainWithTwin(nutrients ? { per, nutrients } : null, p.serving?.quantity ?? null, plainCand);
      plain = m.plain; like = m.like;
      if (plain) { plainMatched++; if (m.twinSwapped) plainTwinSwapped++; if (p.fromNewName) plainFromNew++; }
      else if (like) { plainLiked++; if (p.fromNewName) likeFromNew++; }
    }
    const size = parseServingCount(p.serving?.text);
    const rec: Product = {
      barcodes: p.barcodes, name: p.name,
      ...(p.shortName && p.shortName !== p.name && { shortName: p.shortName }),
      ...(p.brand && { brand: p.brand }),
      per, ...(nutrients && Object.keys(nutrients).length > 0 && { nutrients }),
      ...(p.serving && { serving: p.serving }), ...(size && { size }),
      ...(Object.keys(p.packages).length > 0 && { packages: p.packages }),
      ...(p.ingredients && { ingredients: p.ingredients }),
      ...(plain && { plain }), ...(like && { like }),
      ...(p.parts?.length && { parts: p.parts }),
      source: p.source, ...(p.scans > 0 && { scans: p.scans }),
    };
    const parsed = Product.safeParse(rec);
    const why = !parsed.success ? parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ") : problem(parsed.data);
    if (why) { console.warn(`[build] REFUSED FINAL ${rec.barcodes[0]} (${rec.name}): ${why}`); continue; }
    finalRecords.push(parsed.data!);
  }

  finalRecords.sort((a, b) => (b.scans ?? 0) - (a.scans ?? 0) || Number(Boolean(b.nutrients)) - Number(Boolean(a.nutrients)) || a.barcodes[0]!.localeCompare(b.barcodes[0]!));

  const out = openNdjsonWriter(join(outDir, "products.ndjson"));
  for (const r of finalRecords) out.write(r);
  await out.close();
  await dropped.close();
  const tmpDrop = join(outDir, "dropped.ndjson.gz.tmp");
  const dropParts = [DROPPED_NOT_US_GZ, `${STAGE_DIR}/dropped-stage.ndjson.gz`].filter(existsSync);
  if ((await Bun.spawn(["cat", ...dropParts], { stdout: Bun.file(tmpDrop), stderr: "inherit" }).exited) !== 0) throw new Error("Failed writing dropped.ndjson.gz");
  renameSync(tmpDrop, join(outDir, "dropped.ndjson.gz"));
  if (barcodeDecisions.size) {
    const lines = [...barcodeDecisions.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([bc, dec]) => `${bc}\t${dec}`);
    writeFileSync(join(outDir, "decisions.tsv.tmp"), lines.join("\n") + "\n");
    renameSync(join(outDir, "decisions.tsv.tmp"), join(outDir, "decisions.tsv"));
  }
  const meta: Record<string, number> = {};
  for (const { key, value } of db.query("SELECT key, value FROM meta").all() as { key: string; value: string }[]) meta[key] = Number(value);
  db.close();
  const stats = {
    outDir, ingest: meta, uniqueBarcodes: allBarcodes.length, drops: { ...drops, not_us_ingest: (meta.off_not_us ?? 0) + (meta.usda_not_us ?? 0) },
    singleProducts: singleProducts.length, collapsedByName, finalProducts: finalRecords.length,
    scannedProducts: finalRecords.filter((r) => (r.scans ?? 0) > 0).length, withNutrients: finalRecords.filter((r) => Boolean(r.nutrients)).length,
    withIngredients: finalRecords.filter((r) => Boolean(r.ingredients)).length, withSize: finalRecords.filter((r) => Boolean(r.size)).length,
    withParts: finalRecords.filter((r) => Boolean(r.parts?.length)).length, plainMatched, plainLiked, plainTwinSwapped, plainFromNew, likeFromNew, finalStrippedNutrients, contradictions, repairs: repairCounts,
    ...(readingReport && { reading: { ...readingReport, refusedCount: readingReport.refused.length, refused: readingReport.refused.slice(0, 50) } }),
  };
  writeFileSync(join(outDir, "stats.json.tmp"), JSON.stringify(stats, null, 2) + "\n");
  renameSync(join(outDir, "stats.json.tmp"), join(outDir, "stats.json"));
  console.log("[build] Complete:", JSON.stringify({ ...stats, reading: readingReport ? { files: readingReport.files.length, lines: readingReport.lines, applied: readingReport.applied, newMappedNone: readingReport.newMappedNone, unmappedNewCount: Object.keys(readingReport.unmappedNew).length, alreadyDropped: readingReport.alreadyDropped, alreadyMerged: readingReport.alreadyMerged, readSilent: readingReport.readSilent, refused: readingReport.refused.length, sameContradictions: readingReport.sameContradictions.length, numbersActions: readingReport.numbersActions.length } : null }, null, 2));
}

if (import.meta.main) await main();
