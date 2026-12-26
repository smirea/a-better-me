import { existsSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { FOOD_DIR } from "../../server/src/data-file";
import { itemCode, packageId } from "../../server/src/food/find";
import type { Label } from "../../server/src/food/label";

export const SOURCES_DIR = join(FOOD_DIR, "sources");
export const STAGE_DIR = join(FOOD_DIR, "stage");
export const OUT_DIR = join(FOOD_DIR, "out");
export const CURATION_FILE = join(FOOD_DIR, "curation.tsv");
export const curationKey = (release: string) => `food/${release}/curation.tsv.gz`;
export const USER_AGENT = "food-db-build/1.0";
export const OFF_URL = "https://static.openfoodfacts.org/data/openfoodfacts-products.jsonl.gz";
export const OFF_FILE = join(SOURCES_DIR, "openfoodfacts-products.jsonl.gz");
export const USDA_DATASETS_URL = "https://fdc.nal.usda.gov/download-datasets/";
export const usdaFolder = (version: string) => `FoodData_Central_branded_food_csv_${version}`;
export const usdaFile = (version: string, sourcesDir = SOURCES_DIR) => join(sourcesDir, `${usdaFolder(version)}.zip`);
export const WORK_DB = join(STAGE_DIR, "work.sqlite");
export const DROPPED_NOT_US_GZ = join(STAGE_DIR, "dropped-not-us.ndjson.gz");

const USDA_ARCHIVE_RE = /^FoodData_Central_branded_food_csv_(\d{4}-\d{2}-\d{2})\.zip$/;

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Resolves the newest completed USDA Branded Foods zip in `sourcesDir` (ignoring `.part` files). */
export function resolveUsdaSource(sourcesDir = SOURCES_DIR): { version: string; file: string; folder: string } {
  const files = existsSync(sourcesDir) ? readdirSync(sourcesDir) : [];
  const version = files.map((name) => USDA_ARCHIVE_RE.exec(name)?.[1] ?? "").filter(isIsoDate).sort().at(-1);
  if (!version) throw new Error(`No USDA Branded Foods archive found in ${sourcesDir}. Run \`bun scripts/food-db/download.ts\`.`);
  return { version, file: usdaFile(version, sourcesDir), folder: usdaFolder(version) };
}

export const tidy = (v: number) => Number(v.toPrecision(6));
export const parsePos = (raw: string | undefined) => { const n = raw ? Number(raw) : NaN; return Number.isFinite(n) && n >= 0 ? n : undefined; };

/** Converts a `mL` label to `g` for cross-unit comparison (oils ≈ 0.92 g/mL, other liquids ≈ 1 g/mL). */
export const labelInGrams = (label: Label, names: string): Label =>
  label.per.unit === "g"
    ? label
    : { per: { quantity: label.per.quantity * (/\boil\b/i.test(names) ? 0.92 : 1), unit: "g" }, nutrients: label.nutrients };

export type ParsedBarcode =
  | { kind: "gtin"; id: string }
  | { kind: "store_packed"; id: string; itemCode: string }
  | { kind: "invalid" };

export function parseBarcode(raw: string): ParsedBarcode {
  const cleaned = raw.trim().replaceAll(/[\s-]/g, "");
  if (!/^\d{6,14}$/.test(cleaned) || /^0+$/.test(cleaned)) return { kind: "invalid" };
  let padded: string;
  try { padded = packageId(cleaned); } catch { return { kind: "invalid" }; }
  const item = itemCode(padded);
  if (item !== undefined) return { kind: "store_packed", id: `unknown-${item}`, itemCode: item };
  return { kind: "gtin", id: padded };
}

const PKG_UNITS: Record<string, ["g" | "mL", number]> = {
  g: ["g", 1], gm: ["g", 1], grm: ["g", 1], kg: ["g", 1000], oz: ["g", 28.349523125], onz: ["g", 28.349523125],
  lb: ["g", 453.59237], lbs: ["g", 453.59237], ml: ["mL", 1], mlt: ["mL", 1], cl: ["mL", 10], dl: ["mL", 100],
  l: ["mL", 1000], "fl oz": ["mL", 29.5735295625], oza: ["mL", 29.5735295625],
};

export function parsePackageSize(quantity = "", unit: "g" | "mL"): number | undefined {
  if (!quantity) return undefined;
  const text = quantity
    .replace(/(\d)\s+\.(\d)/g, "$1.$2")
    .replace(/\b([1-9]\d{0,2}),(\d{3})\b(?=\s*(?:g|grm|gm|ml|mlt)\b)/gi, "$1$2")
    .replace(/(?:(\d+)\s+)?(\d+)\/(\d+)(?=\s*(?:fl\.?\s*oz|oz|lbs?)\b)/gi, (_, whole, numerator, denominator) =>
      String(Number(whole ?? 0) + Number(numerator) / Number(denominator)),
    )
    .replace(/(\d+)\s*lbs?\.?,?\s*(\d+(?:\.\d+)?)\s*oz\b/gi, (b, lb, oz) =>
      Number(oz) < 16 ? `${Number(lb) + Number(oz) / 16} lb` : b,
    );
  const sizes = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*(fl\.?\s*oz|kg|grm|gm|g|lbs?|onz|oza|oz|mlt|ml|cl|dl|l)\b/gi)].flatMap((m) => {
    const said = m[2]!.toLowerCase().replace(/^fl\.?\s*oz$/, "fl oz");
    const entry = PKG_UNITS[said === "oz" && unit === "mL" ? "fl oz" : said];
    if (!entry) return [];
    const amt = Number(m[1]!.replace(",", ".")) * entry[1];
    return entry[0] === unit && amt > 0 && Number.isFinite(amt) ? [{ amt, metric: Number.isInteger(entry[1]) }] : [];
  });
  const metric = sizes.find((s) => s.metric), imperial = sizes.find((s) => !s.metric);
  // Some USDA rows lost digits in conversion ("5.3 OZ/50 g"). Do not pick either of two
  // materially different net weights. The other source may still supply a reliable one.
  if (metric && imperial && Math.abs(metric.amt - imperial.amt) > Math.max(1, imperial.amt * 0.05)) return;
  const picked = metric ?? imperial;
  return picked && Number(picked.amt.toPrecision(4));
}

/** Atomic NDJSON writer: writes to `.tmp` and renames so stale tails can never survive; escapes U+2028/U+2029. */
export function openNdjsonWriter(path: string) {
  const tmp = `${path}.tmp`;
  rmSync(tmp, { force: true });
  const writer = Bun.file(tmp).writer();
  return {
    write: (obj: unknown) => writer.write(JSON.stringify(obj).replaceAll("\u2028", "\\u2028").replaceAll("\u2029", "\\u2029") + "\n"),
    async close() { await writer.end(); renameSync(tmp, path); },
  };
}

export function openGzipWriter(path: string) {
  const tmp = `${path}.tmp`;
  rmSync(tmp, { force: true });
  const proc = Bun.spawn(["gzip", "-1", "-c"], { stdin: "pipe", stdout: Bun.file(tmp), stderr: "inherit" });
  let buf: string[] = [], bytes = 0;
  const flush = () => { if (!buf.length) return; proc.stdin.write(buf.join("")); buf = []; bytes = 0; };
  return {
    write(obj: unknown) {
      const line = JSON.stringify(obj).replaceAll("\u2028", "\\u2028").replaceAll("\u2029", "\\u2029") + "\n";
      buf.push(line); bytes += line.length;
      if (bytes >= 262144) flush();
    },
    async close() {
      flush(); await proc.stdin.end();
      if ((await proc.exited) !== 0) throw new Error("gzip writer failed");
      renameSync(tmp, path);
    },
  };
}

/** Runs `cmd`, streaming its stdout through `parse`, and throws if the process exits non-zero. */
export async function* streamCmd<T>(
  cmd: string[],
  parse: (stream: ReadableStream<Uint8Array>) => AsyncGenerator<T>,
): AsyncGenerator<T> {
  const proc = Bun.spawn(cmd, { stdout: "pipe", stderr: "inherit" });
  let finished = false;
  try {
    yield* parse(proc.stdout);
    finished = true;
  } finally {
    if (!finished) proc.kill();
  }
  const code = await proc.exited;
  if (code !== 0) throw new Error(`\`${cmd.join(" ")}\` failed with exit code ${code}`);
}

export async function* streamCsvRows(stream: ReadableStream<Uint8Array>): AsyncGenerator<string[]> {
  const dec = new TextDecoder("utf-8", { fatal: false });
  const r = stream.getReader();
  let row: string[] = [], field = "", quoted = false, pending = false;
  while (true) {
    const { done, value } = await r.read();
    const chunk = done ? dec.decode() : dec.decode(value, { stream: true });
    for (let i = 0; i < chunk.length; i++) {
      const ch = chunk[i]!;
      if (pending) {
        pending = false;
        if (ch === '"') { field += '"'; continue; }
        quoted = false;
      }
      if (quoted) {
        if (ch === '"') pending = true;
        else field += ch;
      } else if (ch === '"' && !field.length) quoted = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\n") { row.push(field); field = ""; yield row; row = []; }
      else if (ch !== "\r") field += ch;
    }
    if (done) {
      if (field.length || row.length) { row.push(field); yield row; }
      break;
    }
  }
}

export async function* streamLines(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const dec = new TextDecoder("utf-8", { fatal: false });
  const r = stream.getReader();
  let buf = "";
  while (true) {
    const { done, value } = await r.read();
    if (value) buf += dec.decode(value, { stream: true });
    if (done) buf += dec.decode();
    let start = 0;
    for (let nl = buf.indexOf("\n", start); nl !== -1; nl = buf.indexOf("\n", start)) {
      const line = nl > start && buf.charCodeAt(nl - 1) === 13 ? buf.slice(start, nl - 1) : buf.slice(start, nl);
      if (line.length) yield line;
      start = nl + 1;
    }
    buf = buf.slice(start);
    if (done) {
      const line = buf.endsWith("\r") ? buf.slice(0, -1) : buf;
      if (line.length) yield line;
      break;
    }
  }
}
