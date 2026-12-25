import { renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { inStore, packageId } from "../../server/src/food/find";

export const DATA_DIR = "/Users/stefan/code/a-better-me/.data/food-db";
export const SOURCES_DIR = join(DATA_DIR, "sources");
export const STAGE_DIR = join(DATA_DIR, "stage");
export const OUT_DIR = join(DATA_DIR, "out", "next");
export const READING_DONE_DIR = join(DATA_DIR, "reading", "done");
export const READING_TODO_DIR = join(DATA_DIR, "reading", "todo");
export const SALT_TWINS_FILE = join(DATA_DIR, "reading", "salt-twins.tsv");
export const USER_AGENT = "food-db-build/1.0";
export const OFF_URL = "https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz";
export const OFF_FILE = join(SOURCES_DIR, "en.openfoodfacts.org.products.csv.gz");
export const USDA_VERSION = "2026-10-29";
export const USDA_URL = `https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_branded_food_csv_${USDA_VERSION}.zip`;
export const USDA_FILE = join(SOURCES_DIR, `FoodData_Central_branded_food_csv_${USDA_VERSION}.zip`);
export const WORK_DB = join(STAGE_DIR, "work.sqlite");
export const DROPPED_NOT_US_GZ = join(STAGE_DIR, "dropped-not-us.ndjson.gz");

export const tidy = (v: number) => Number(v.toPrecision(6));
export const parsePos = (raw: string | undefined) => { const n = raw ? Number(raw) : NaN; return Number.isFinite(n) && n >= 0 ? n : undefined; };

export type ParsedBarcode =
  | { kind: "gtin"; id: string; raw: string }
  | { kind: "store_packed"; id: string; itemCode: string; raw: string }
  | { kind: "invalid"; raw: string };

export function parseBarcode(raw: string): ParsedBarcode {
  const cleaned = raw.trim().replaceAll(/[\s-]/g, "");
  if (!/^\d{6,14}$/.test(cleaned) || /^0+$/.test(cleaned)) return { kind: "invalid", raw };
  let padded: string;
  try { padded = packageId(cleaned); } catch { return { kind: "invalid", raw }; }
  if (inStore(padded)) {
    const itemCode = padded.startsWith("002") ? padded.slice(2, 8) : padded.startsWith("02") ? padded.slice(1, 8) : padded.replace(/^0+/, "");
    return { kind: "store_packed", id: `unknown-${itemCode}`, itemCode, raw: cleaned };
  }
  return { kind: "gtin", id: padded, raw: cleaned };
}

const PKG_UNITS: Record<string, ["g" | "mL", number]> = {
  g: ["g", 1], gm: ["g", 1], grm: ["g", 1], kg: ["g", 1000], oz: ["g", 28.349523125], onz: ["g", 28.349523125],
  lb: ["g", 453.59237], lbs: ["g", 453.59237], ml: ["mL", 1], mlt: ["mL", 1], cl: ["mL", 10], dl: ["mL", 100],
  l: ["mL", 1000], "fl oz": ["mL", 29.5735295625], oza: ["mL", 29.5735295625],
};

export function parsePackageSize(quantity = "", unit: "g" | "mL"): number | undefined {
  if (!quantity) return undefined;
  const text = quantity.replace(/(\d+)\s*lbs?\.?,?\s*(\d+(?:\.\d+)?)\s*oz\b/gi, (b, lb, oz) =>
    Number(oz) < 16 ? `${Number(lb) + Number(oz) / 16} lb` : b,
  );
  const sizes = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*(fl\.?\s*oz|kg|grm|gm|g|lbs?|onz|oza|oz|mlt|ml|cl|dl|l)\b/gi)].flatMap((m) => {
    const said = m[2]!.toLowerCase().replace(/^fl\.?\s*oz$/, "fl oz");
    const entry = PKG_UNITS[said === "oz" && unit === "mL" ? "fl oz" : said];
    if (!entry) return [];
    const amt = Number(m[1]!.replace(",", ".")) * entry[1];
    return entry[0] === unit && amt > 0 && Number.isFinite(amt) ? [{ amt, metric: Number.isInteger(entry[1]) }] : [];
  });
  const picked = sizes.find((s) => s.metric) ?? sizes[0];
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

export async function* streamTsvRows(stream: ReadableStream<Uint8Array>): AsyncGenerator<string[]> {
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
      if (line.length) yield line.split("\t");
      start = nl + 1;
    }
    buf = buf.slice(start);
    if (done) {
      const line = buf.endsWith("\r") ? buf.slice(0, -1) : buf;
      if (line.length) yield line.split("\t");
      break;
    }
  }
}
