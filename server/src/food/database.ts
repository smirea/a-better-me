import type { R2Bucket } from "@cloudflare/workers-types";
import { z } from "zod";
import { nutrientAmounts } from "../../../shared/db/schema";
import { stems } from "./words";

/**
 * The release of our own food database that scans and searches read: Open Food Facts' and USDA's US products, each once,
 * built on the Mac by `scripts/food-db` (`docs/decisions/food-data.md`, "Our own food database"). A release is a folder
 * that never changes, so a newer one, or the way back, is a deploy of this line.
 */
export const RELEASE = "2026-12-25-2bd2e696";

const positive = z.number().positive();
const text = z.string().min(1);
const measured = z.strictObject({ quantity: positive, unit: z.enum(["g", "mL"]) });
/** One product, as a line of a release holds it. The release step refuses any other. */
export const Product = z.strictObject({
  /** Every package of it: 14 digits, or a store's own code as `<store>-<item code>`. */
  barcodes: z.array(z.string().regex(/^(\d{14}|[a-z0-9]+(-[a-z0-9]+)*-[1-9]\d*)$/)).min(1),
  name: text,
  shortName: text.optional(),
  brand: text.optional(),
  /** What `nutrients` are for. */
  per: measured,
  nutrients: nutrientAmounts.optional(),
  serving: measured.extend({ text: text.optional() }).optional(),
  /** What one serving counts, as `Identity.serving`. */
  size: z.strictObject({ quantity: positive, unit: text }).optional(),
  packages: z.record(z.string(), z.strictObject({ grams: positive.optional(), milliliters: positive.optional() })).optional(),
  ingredients: text.optional(),
  /** The plain food it is, by its name and its numbers. */
  plain: text.optional(),
  /** The plain food it is by its name alone. */
  like: text.optional(),
  parts: z.array(z.strictObject({ name: text, closest: text.optional(), grams: positive, counted: z.boolean() })).optional(),
  source: z.enum(["open_food_facts", "usda"]),
  scans: z.int().positive().optional(),
});
export type Product = z.output<typeof Product>;

/** The products with a barcode that ends in these four digits. A shorter code of a store is padded with zeros. */
export const barcodesKey = (release: string, ending: string) => `food/${release}/barcodes/${ending}.ndjson.gz`;
export const endingOf = (barcode: string) => barcode.replace(/^.*-/, "").slice(-4).padStart(4, "0");
/** What a search reads: a line for each scanned product, the most scanned first. */
export const namesKey = (release: string) => `food/${release}/names.tsv.gz`;
/**
 * A line of it: the product's first barcode, what it is the same food as (a plain food's id, or the first barcode of a more
 * scanned product), and the words of its name and brand, each after a space. The words are as `stems` makes them, so that a
 * search just waked only has to unpack the file; after a change to `words.ts`, `scripts/food-db/release.ts` makes it again.
 */
export const namesLine = (barcode: string, same: string, name: string, brand = "") => [barcode, same, ...[name, brand].map((text) => stems(text).map((word) => ` ${word}`).join(""))].join("\t");

export type FoodDatabase = ReturnType<typeof foodDatabase>;
export function foodDatabase(bucket: R2Bucket) {
  async function read(key: string): Promise<string> {
    const file = await bucket.get(key);
    if (!file)
      throw new Error(`The food database lacks ${key}. \`bun scripts/food-db/release.ts\` writes it for local servers, and \`bun scripts/food-db/release.ts upload\` puts it in the bucket`);
    return new Response((file.body as unknown as ReadableStream<Uint8Array<ArrayBuffer>>).pipeThrough(new DecompressionStream("gzip"))).text();
  }

  /** The names in one string, since the object has 128 MB for everything it does. */
  let names: Promise<string> | undefined;
  /** The lines that have every one of these words, or a word it begins. */
  function* linesWith(all: string, words: string[]) {
    const [longest, ...rest] = words.map((word) => ` ${word}`).toSorted((a, b) => b.length - a.length) as [string, ...string[]];
    for (let end = 0, at; (at = all.indexOf(longest, end)) >= 0; ) {
      end = all.indexOf("\n", at);
      if (end < 0) end = all.length;
      const line = all.slice(all.lastIndexOf("\n", at) + 1, end);
      if (rest.every((word) => line.includes(word))) yield line.split("\t") as [barcode: string, same: string, name: string, brand: string];
    }
  }

  return {
    /** The product with this package id, or with the only one that ends so: `-614207` is that item of whichever store has it. */
    async product(id: string): Promise<{ barcode: string; product: Product } | undefined> {
      const lines = await read(barcodesKey(RELEASE, endingOf(id)));
      const found = [...lines.matchAll(new RegExp(`"([a-z0-9-]*${id})"`, "g"))];
      const [barcode, another] = new Set(found.map((match) => match[1]!));
      if (!barcode || another) return undefined;
      const at = found[0]!.index;
      const end = lines.indexOf("\n", at);
      return { barcode, product: JSON.parse(lines.slice(lines.lastIndexOf("\n", at) + 1, end < 0 ? undefined : end)) as Product };
    },

    /**
     * The foods whose name and brand have every word asked for, or a word it begins: a plain food by its id, a product by a
     * barcode. The best match comes first, then the most scanned, and of what is the same food only the first.
     */
    async search(query: string, limit: number): Promise<string[]> {
      const asked = stems(query);
      if (!asked.length) return [];
      names ??= read(namesKey(RELEASE)).catch((error: unknown) => {
        names = undefined;
        throw error;
      });
      const hits = [...linesWith(await names, asked)]
        .map(([barcode, same, name, brand]) => ({ barcode, same, rank: rank(asked, name.split(" ").slice(1), brand.split(" ").slice(1)) }))
        .toSorted((a, b) => b.rank - a.rank);
      const found = new Map<string, string>();
      for (const { barcode, same } of hits) if (!found.has(same || barcode)) found.set(same || barcode, same.startsWith("usda-") ? same : barcode);
      return [...found.values()].slice(0, limit);
    },
  };
}

/**
 * Whole words before ones only begun, so "egg" is no eggplant. Then a name that opens or closes with them, which is that
 * food and doesn't only hold some: "Chunk Chicken Breast" before "Breaded Chicken Breast Nuggets", and "Extra Virgin Olive
 * Oil" before "Sardines in Olive Oil". What the brand says is left out of that, so a brand's own foods rank by the rest.
 */
function rank(asked: string[], name: string[], brand: string[]) {
  const whole = asked.every((word) => name.includes(word) || brand.includes(word));
  const rest = asked.filter((word) => !brand.includes(word));
  const held = name.findIndex((word) => word === "with" || word === "in");
  const food = held < 0 ? name : name.slice(0, held);
  const isIt = (words: string[]) => words.length === rest.length && words.every((one) => rest.some((word) => one.startsWith(word)));
  return Number(whole) * 2 + Number(isIt(food.slice(0, rest.length)) || isIt(food.slice(-rest.length)));
}
