import type { R2Bucket } from "@cloudflare/workers-types";
import { z } from "zod";
import { nutrientAmounts } from "../../../shared/db/schema";
import { asked } from "./words";

/**
 * The release of our own food database that scans and searches read: North American products from Open Food Facts and USDA, each once,
 * built on the Mac by `scripts/food-db` (`docs/decisions/food-data.md`, "Our own food database"). A release is a folder
 * that never changes, so a newer one, or the way back, is a deploy of this line.
 */
export const RELEASE = "2026-12-25-77abd6cb";

const positive = z.number().positive();
const text = z.string().min(1);
const measured = z.strictObject({ quantity: positive, unit: z.enum(["g", "mL"]) });
const serving = measured.extend({ text: text.optional() });
const size = z.strictObject({ quantity: positive, unit: text });
/** One product, as a line of a release holds it. The release step refuses any other. */
export const Product = z.strictObject({
  /** Every package of it: 14 digits, or a store's own code as `<store>-<item code>`. */
  barcodes: z.array(z.string().regex(/^(\d{14}|[a-z0-9]+(-[a-z0-9]+)*-[1-9]\d*)$/)).min(1),
  name: text,
  shortName: text.optional(),
  brand: text.optional(),
  /** Market on a North American listing with no US label. */
  market: z.enum(["CA", "MX"]).optional(),
  /** What `nutrients` are for. */
  per: measured,
  nutrients: nutrientAmounts.optional(),
  serving: serving.optional(),
  /** What one serving counts, as `Identity.serving`. */
  size: size.optional(),
  /** Per-package weight and, when it differs from the product's, its own printed serving and count. */
  packages: z
    .record(z.string(), z.strictObject({ grams: positive.optional(), milliliters: positive.optional(), serving: serving.optional(), size: size.optional() }))
    .optional(),
  ingredients: text.optional(),
  /** The plain food it is, by its name and its numbers. */
  plain: text.optional(),
  /** The plain food it is by its name alone. A search lists those that count the same once. */
  like: text.optional(),
  parts: z.array(z.strictObject({ name: text, closest: text.optional(), grams: positive, counted: z.boolean() })).optional(),
  source: z.enum(["open_food_facts", "usda"]),
  scans: z.int().positive().optional(),
});
export type Product = z.output<typeof Product>;

/** The products with a barcode that ends in these four digits. A shorter code of a store is padded with zeros. */
export const barcodesKey = (release: string, ending: string) => `food/${release}/barcodes/${ending}.ndjson.gz`;
export const endingOf = (barcode: string) => barcode.replace(/^.*-/, "").slice(-4).padStart(4, "0");
export const indexKey = (release: string) => `food/${release}/index.json.gz`;
export const prefixKey = (release: string, prefix: string) => `food/${release}/search/${prefix}.tsv.gz`;
export type SearchIndex = { counts: Record<string, number>; vocabulary: [string, number][]; brands: Record<string, string> };
export const marketName = (market: NonNullable<Product["market"]>) => market === "CA" ? "Canada" : "Mexico";

/** A single inserted, missing, replaced or transposed letter. Never correct a number, such as a fat percentage. */
function neighbor(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i + Number(a.length > b.length)) === b.slice(i + Number(b.length > a.length));
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

/** Read a brand as it appears on the most packages, also when the query omitted or inserted a space. */
function spaced(terms: string[], brands: SearchIndex["brands"]) {
  for (let i = 0; i < terms.length; i++) {
    for (let size = Math.min(3, terms.length - i); size > 0; size--) {
      const part = terms.slice(i, i + size);
      const brand = brands[part.join("")];
      if (typeof brand === "string" && part.join(" ") !== brand) return [...terms.slice(0, i), ...brand.split(" "), ...terms.slice(i + size)];
    }
  }
}

/** An actual word or a prefix the user is still typing is stronger evidence than a spelling guess. */
function corrected(terms: string[], vocabulary: SearchIndex["vocabulary"], matched: boolean) {
  for (const [i, word] of terms.entries()) {
    if (!/^[a-z]{5,}$/.test(word)) continue;
    const candidate = vocabulary.find(([other]) => neighbor(word, other));
    if (!candidate || candidate[0].startsWith(word)) continue;
    const [other, weight] = candidate;
    // Real listings also contain typos. If matches exist, only supplement them for a very lopsided transposition
    // ("protien" occurs hundreds of times). Keep the literal matches, including a rarer brand, in contention.
    if (matched && (other.length !== word.length || other.split("").sort().join("") !== word.split("").sort().join("") ||
      weight < 50 * (vocabulary.find(([exact]) => exact === word)?.[1] ?? 1))) continue;
    return terms.with(i, other);
  }
}

/** Prefer the product itself over one containing it, a complete word over a prefix, and the named formula over a flavor.
 * Leave brand words out of BOTH sides. "Coca-Cola Zero Sugar" is the exact name even when Coca-Cola is also the brand. */
function rank(terms: string[], name: string[], brand: string[], market: string, scans: number) {
  const words = market ? terms.filter((word) => word !== market) : terms;
  const whole = words.every((word) => name.includes(word) || brand.includes(word));
  const brandNamed = brand.length > 0 && brand.every((word) => words.includes(word));
  const rest = words.filter((word) => !brand.includes(word));
  const title = name.filter((word) => !brand.includes(word));
  const start = title.findIndex((word) => word === "with" || word === "in");
  const food = start < 0 ? title : title.slice(0, start);
  const contains = (part: string[]) => rest.every((word, i) => part[i]?.startsWith(word));
  const about = rest.length ? contains(food.slice(0, rest.length)) || contains(food.slice(-rest.length)) ||
    (title[0] === rest[0] && title.at(-1) === rest.at(-1)) : brandNamed || (words.length > 1 && brand[0] === words[0]);
  const basic = title.filter((word) => !["original", "taste", "classic", "can", "bottle", "pack"].includes(word));
  const exact = title.length > 0 && basic.every((word) => rest.includes(word) || (word === "sugar" && rest.includes("zero"))) &&
    rest.every((word) => title.includes(word));
  // An exact branded request can still find an unscanned formula, while a vague title such as "Chobani" should
  // not displace the actual product. Count domestic preference only after the words have matched.
  const trust = (scans ? 8 + Math.min(10, Math.floor(2 * Math.log2(scans))) : 0) -
    (brand.length ? 0 : 14) - (!title.length && scans < 5 ? 12 : 0) - (market ? 19 : 0);
  return (whole ? 100 : 0) + (exact ? (brandNamed ? 13 : 5) : 0) + (about && start < 0 ? 15 : 0) +
    (brandNamed ? 6 : 0) + trust;
}

type Match = { barcode: string; product: Product };
type Hit = { barcode: string; score: number; labels: string };

export type FoodDatabase = ReturnType<typeof foodDatabase>;
export function foodDatabase(bucket: R2Bucket) {
  async function read(key: string) {
    const file = await bucket.get(key);
    if (!file)
      throw new Error(`The food database lacks ${key}. \`bun scripts/food-db/release.ts\` writes it for local servers, and \`bun scripts/food-db/release.ts upload\` puts it in the bucket`);
    const stream = (file.body as unknown as ReadableStream<Uint8Array<ArrayBuffer>>).pipeThrough(new DecompressionStream("gzip"));
    return new Response(stream).text();
  }

  /** The compressed directory and the last prefix are small enough to keep between keystrokes. Share concurrent reads.
   * A failed read must not poison the next search on the same instance. */
  let directory: Promise<SearchIndex> | undefined;
  let recent: { prefix: string; text: Promise<string> } | undefined;
  function group(prefix: string) {
    if (recent?.prefix === prefix) return recent.text;
    const text = read(prefixKey(RELEASE, prefix)).catch((error: unknown) => {
      if (recent?.text === text) recent = undefined;
      throw error;
    });
    recent = { prefix, text };
    return text;
  }

  /** Whole lines that contain this spelling. */
  function* linesWith(all: string, held: string) {
    for (let end = 0, at; (at = all.indexOf(held, end)) >= 0; ) {
      end = all.indexOf("\n", at);
      if (end < 0) end = all.length;
      yield all.slice(all.lastIndexOf("\n", at) + 1, end);
    }
  }

  /** The product with this package id, or the only store's product that ends so. */
  async function product(id: string): Promise<Match | undefined> {
    const isIt = (barcode: string) => id.startsWith("-") ? barcode.endsWith(id) : barcode === id;
    const found = [...linesWith(await read(barcodesKey(RELEASE, endingOf(id))), `${id}"`)].flatMap((line) => {
      const product = JSON.parse(line) as Product;
      return product.barcodes.filter(isIt).map((barcode) => ({ barcode, product }));
    });
    return found.length === 1 ? found[0] : undefined;
  }

  /** A product with saved packages represents each food they were saved as. A dish (null) owns only its barcode.
   * Resolve saved foods and plain foods by id. Only the less popular products need a separate label read. */
  async function search(query: string, limit: number, saved: (barcode: string) => string | null | undefined = () => undefined) {
    directory ??= read(indexKey(RELEASE)).then((data) => JSON.parse(data) as SearchIndex).catch((error: unknown) => {
      directory = undefined;
      throw error;
    });
    const { counts, vocabulary, brands } = await directory;
    const found = new Map<string, Hit>();
    const homes = new Map<string, string>();
    const sorted = () => [...found].sort((a, b) => b[1].score - a[1].score).slice(0, limit);
    let floor = -Infinity;
    const offer = (id: string, barcode: string, score: number, labels: string) => {
      if (score <= floor || (found.get(id)?.score ?? -Infinity) >= score) return;
      found.set(id, { barcode, score, labels });
      // "ch" alone matches over 100,000 rows. Keep only contenders in the Worker's memory.
      if (found.size >= limit * 2) {
        const best = sorted();
        found.clear();
        for (const [key, hit] of best) found.set(key, hit);
        floor = best.at(-1)![1].score;
      }
    };
    const match = async (terms: string[]) => {
      const full = terms.filter((word) => word.length >= 2);
      const starts = (full.length ? full : terms).map((word) => {
        for (let size = Math.min(4, word.length); size > 2; size--) {
          const start = word.slice(0, size);
          if (counts[start]) return start;
        }
        return word.slice(0, 2);
      });
      if (starts.some((start) => !counts[start])) return;
      const prefix = starts.reduce((a, b) => counts[a]! <= counts[b]! ? a : b);
      const file = await group(prefix);
      const split = file.indexOf("\n\n");
      const rows = file.slice(0, split), labels = file.slice(split + 2);
      const longest = terms.reduce((a, b) => a.length >= b.length ? a : b);
      for (const line of linesWith(rows, " " + longest)) {
        if (!terms.every((word) => line.includes(" " + word))) continue;
        const [ids, same, title, maker, country, scans] = line.split("\t") as [string, string, string, string, string, string];
        const name = title.trim().split(" "), brand = maker.trim().split(" "), market = country.trim();
        if (!maker.trim()) brand.length = 0;
        if (terms.some((word) => /^\d+$/.test(word) && ![...name, ...brand].some((token) => token === word || token === word + "g"))) continue;
        const score = rank(terms, name, brand, market, Number(scans));
        const codes = ids.split(","), first = codes[0]!;
        let free: string | undefined;
        for (const barcode of codes) {
          const food = saved(barcode);
          if (food) {
            if (!homes.has(first)) homes.set(first, food);
            offer(food, barcode, score, labels);
          } else if (food !== null) free ??= barcode;
        }
        if (homes.has(first)) continue;
        offer(homes.get(same) ?? (same || first), same.startsWith("usda-") ? same : free ?? first, score, labels);
      }
    };
    const readings = asked(query);
    for (const terms of readings) {
      const alternate = spaced(terms, brands);
      if (alternate) await match(alternate);
      await match(terms);
    }
    if (readings.length) {
      const typo = corrected(readings[0]!, vocabulary, found.size > 0);
      if (typo) await match(typo);
    }
    const detailsFor = async (barcode: string, labels: string) => {
      for (const line of linesWith(labels, `"${barcode}"`)) {
        const details = JSON.parse(line) as Product;
        if (details.barcodes.includes(barcode)) return details;
      }
      return (await product(barcode))?.product;
    };
    return Promise.all(sorted().map(async ([, { barcode, labels }]) => {
      if (barcode.startsWith("usda-") || saved(barcode)) return barcode;
      const details = await detailsFor(barcode, labels);
      if (!details) return;
      // Lists show the usual serving. Use a real package for it so a later scan and the search result agree.
      if (details.packages?.[barcode]?.serving) {
        const available = details.barcodes.filter((id) => saved(id) === undefined);
        barcode = available.find((id) => !details.packages?.[id]?.serving) ??
          available.find((id) => details.packages?.[id]?.serving?.quantity === details.serving?.quantity) ?? barcode;
      }
      return { barcode, product: details };
    }));
  }
  return { product, search };
}
