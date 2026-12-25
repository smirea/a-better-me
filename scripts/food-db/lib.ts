import { foodMath, type FoodRow, type ProductRow, type VersionRow } from "../../shared/food/food";
import type { Nutrients } from "../../shared/food/nutrients";
import { inStore, packageId } from "../../server/src/food/find";
import { differences, proves, type Difference, type Label } from "../../server/src/food/label";
import type { FoodReader } from "../../server/src/food/reader";

/**
 * Normalizes a raw barcode string into a 14-digit GTIN or a store-packed item code.
 * Barcodes starting with 2 (UPC-A `2IIIII PPPPPC` -> `002...`, EAN-13 `2IIIIII PPPPPC` -> `02...`,
 * or EAN-8 `2...`) hold a variable price or weight; we strip the variable suffix and keep the
 * item code with `storeUnknown: true`.
 */
export type ParsedBarcode =
  | { kind: "gtin"; id: string; raw: string }
  | { kind: "store_packed"; id: string; itemCode: string; raw: string }
  | { kind: "invalid"; raw: string };

export function parseBarcode(raw: string): ParsedBarcode {
  const cleaned = raw.trim().replaceAll(/[\s-]/g, "");
  if (!/^\d{6,14}$/.test(cleaned)) return { kind: "invalid", raw };
  // All zeros or degenerate repeated-zero codes are junk.
  if (/^0+$/.test(cleaned)) return { kind: "invalid", raw };
  let padded: string;
  try {
    padded = packageId(cleaned);
  } catch {
    return { kind: "invalid", raw };
  }
  if (inStore(padded)) {
    // Match `printedPackage` in `server/src/food/find.ts`:
    // `002 IIIII PPPPP C` (12-digit UPC-A starting with 2) -> `2IIIII`
    // `02 IIIIII PPPPP C` (13-digit EAN-13 starting with 2) -> `2IIIIII`
    // `0000002...` (8-digit EAN-8 starting with 2) -> strip leading zeros, keep item prefix
    let itemCode: string;
    if (padded.startsWith("002")) itemCode = padded.slice(2, 8);
    else if (padded.startsWith("02")) itemCode = padded.slice(1, 8);
    else itemCode = padded.replace(/^0+/, "");
    return { kind: "store_packed", id: `unknown-${itemCode}`, itemCode, raw: cleaned };
  }
  return { kind: "gtin", id: padded, raw: cleaned };
}

/** Six significant digits hide float noise from unit conversions, matching `openFoodFacts.ts`. */
export const tidy = (value: number) => Number(value.toPrecision(6));

const PACKAGE_UNITS: Record<string, [kind: "g" | "mL", size: number]> = {
  g: ["g", 1],
  gm: ["g", 1],
  grm: ["g", 1],
  kg: ["g", 1000],
  oz: ["g", 28.349523125],
  onz: ["g", 28.349523125],
  lb: ["g", 453.59237],
  lbs: ["g", 453.59237],
  ml: ["mL", 1],
  mlt: ["mL", 1],
  cl: ["mL", 10],
  dl: ["mL", 100],
  l: ["mL", 1000],
  "fl oz": ["mL", 29.5735295625],
  oza: ["mL", 29.5735295625],
};

/**
 * Extracts one package's net weight/volume from printed quantity text, matching `openFoodFacts.ts`.
 */
export function parsePackageSize(quantity = "", unit: "g" | "mL"): number | undefined {
  if (!quantity) return undefined;
  const text = quantity.replace(/(\d+)\s*lbs?\.?,?\s*(\d+(?:\.\d+)?)\s*oz\b/gi, (both, pounds, ounces) =>
    Number(ounces) < 16 ? `${Number(pounds) + Number(ounces) / 16} lb` : both,
  );
  const sizes = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*(fl\.?\s*oz|kg|grm|gm|g|lbs?|onz|oza|oz|mlt|ml|cl|dl|l)\b/gi)].flatMap((match) => {
    const said = match[2]!.toLowerCase().replace(/^fl\.?\s*oz$/, "fl oz");
    const mapped = PACKAGE_UNITS[said === "oz" && unit === "mL" ? "fl oz" : said];
    if (!mapped) return [];
    const [kind, size] = mapped;
    const amount = Number(match[1]!.replace(",", ".")) * size;
    return kind === unit && amount > 0 && Number.isFinite(amount) ? [{ amount, metric: Number.isInteger(size) }] : [];
  });
  const size = sizes.find((one) => one.metric) ?? sizes[0];
  return size && Number(size.amount.toPrecision(4));
}

/**
 * Lightweight in-memory `FoodReader` adapter over `shared/food/food.ts` so we can call
 * `server/src/food/label.ts`'s `differences()` and `proves()` directly without duplicating any logic.
 */
export function createMiniReader() {
  const foods = new Map<string, FoodRow>();
  const versions = new Map<string, VersionRow>();
  const products = new Map<string, ProductRow>();
  const math = foodMath({
    version: (id) => versions.get(id),
    food: (id) => foods.get(id),
    product: (id) => products.get(id),
  });

  const reader = {
    math,
    versions,
    foods,
    products,
    read(portion: { version: string; product?: string; amount: { quantity: number; unit: string } }) {
      try {
        return math.resolve(portion);
      } catch (err) {
        return { error: err instanceof Error ? err.message : String(err) };
      }
    },
  } as unknown as FoodReader;

  function registerFood(id: string, per: { quantity: number; unit: "g" | "mL" | "serving" }, nutrients: Nutrients, sizes: FoodRow["sizes"] = []) {
    const versionId = `${id}-v1`;
    foods.set(id, { id, sizes });
    versions.set(versionId, { id: versionId, foodId: id, per, nutrients });
    return versionId;
  }

  return {
    reader,
    registerFood,
    differences: (versionId: string, label: Label): Difference[] | string => differences(reader, versionId, label),
    proves: (versionId: string, label: Label): boolean => proves(reader, versionId, label),
  };
}

/**
 * Streams RFC-4180 CSV rows from a `ReadableStream<Uint8Array>`.
 * Yields each data row as a `string[]` (header is returned via callback or as the first yielded row).
 */
export async function* streamCsvRows(stream: ReadableStream<Uint8Array>): AsyncGenerator<string[]> {
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const reader = stream.getReader();
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let pendingQuote = false;

  while (true) {
    const { done, value } = await reader.read();
    const chunk = done ? decoder.decode() : decoder.decode(value, { stream: true });
    for (let i = 0; i < chunk.length; i++) {
      const ch = chunk[i]!;
      if (pendingQuote) {
        pendingQuote = false;
        if (ch === '"') {
          field += '"';
          continue;
        }
        quoted = false;
        // Fall through to handle `ch` outside quotes.
      }
      if (quoted) {
        if (ch === '"') {
          pendingQuote = true;
        } else {
          field += ch;
        }
      } else {
        if (ch === '"' && field.length === 0) {
          quoted = true;
        } else if (ch === ",") {
          row.push(field);
          field = "";
        } else if (ch === "\n") {
          row.push(field);
          field = "";
          yield row;
          row = [];
        } else if (ch !== "\r") {
          field += ch;
        }
      }
    }
    if (done) {
      if (pendingQuote) {
        quoted = false;
        pendingQuote = false;
      }
      if (field.length > 0 || row.length > 0) {
        row.push(field);
        yield row;
      }
      break;
    }
  }
}

/**
 * Streams tab-separated lines (used by Open Food Facts `.csv.gz` export, which is unquoted TSV).
 * Strips `\r` and yields `line.split("\t")`.
 */
export async function* streamTsvRows(stream: ReadableStream<Uint8Array>): AsyncGenerator<string[]> {
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const reader = stream.getReader();
  let buf = "";

  while (true) {
    const { done, value } = await reader.read();
    if (value) buf += decoder.decode(value, { stream: true });
    if (done) buf += decoder.decode();

    let start = 0;
    while (true) {
      const nl = buf.indexOf("\n", start);
      if (nl === -1) break;
      const line = nl > start && buf.charCodeAt(nl - 1) === 13 ? buf.slice(start, nl - 1) : buf.slice(start, nl);
      if (line.length > 0) yield line.split("\t");
      start = nl + 1;
    }
    buf = buf.slice(start);
    if (done) {
      if (buf.length > 0) {
        const line = buf.endsWith("\r") ? buf.slice(0, -1) : buf;
        if (line.length > 0) yield line.split("\t");
      }
      break;
    }
  }
}

/** Median of a sorted or unsorted non-empty array of finite numbers. */
export function median(values: number[]): number {
  const sorted = values.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}
