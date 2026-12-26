import type { R2Bucket } from "@cloudflare/workers-types";
import { z } from "zod";
import { nutrientAmounts } from "../../../shared/db/schema";
import { asked, stems } from "./words";

/**
 * The release of our own food database that scans and searches read: Open Food Facts' and USDA's US products, each once,
 * built on the Mac by `scripts/food-db` (`docs/decisions/food-data.md`, "Our own food database"). A release is a folder
 * that never changes, so a newer one, or the way back, is a deploy of this line.
 */
export const RELEASE = "2026-12-25-77abd6cb";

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
  /** Market on a North American listing with no US label. */
  market: z.enum(["CA", "MX"]).optional(),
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
/** What a search reads: a line for each scanned product, the most scanned first. */
export const namesKey = (release: string) => `food/${release}/names.tsv.gz`;
/** The same for the products nobody has scanned, the shortest first, which a search reads when it found few. */
export const unscannedKey = (release: string) => `food/${release}/names-unscanned.tsv.gz`;
/** Fewer foods than this are few: less than a screen of them. */
const FEW = 10;
/**
 * A line of it: the product's barcodes, what it is the same food as (a plain food's id, or the first barcode of a more
 * scanned product), and the words of its name and brand, each after a space. The words are as `stems` makes them, so that a
 * search just waked only has to unpack the file; after a change to `words.ts`, `scripts/food-db/release.ts` makes it again.
 */
export const namesLine = (barcodes: string[], same: string, name: string, brand = "") => [barcodes.join(","), same, ...[name, brand].map((text) => stems(text).map((word) => ` ${word}`).join(""))].join("\t");

export type FoodDatabase = ReturnType<typeof foodDatabase>;
export function foodDatabase(bucket: R2Bucket) {
  async function open(key: string): Promise<ReadableStream<Uint8Array<ArrayBuffer>>> {
    const file = await bucket.get(key);
    if (!file)
      throw new Error(`The food database lacks ${key}. \`bun scripts/food-db/release.ts\` writes it for local servers, and \`bun scripts/food-db/release.ts upload\` puts it in the bucket`);
    return (file.body as unknown as ReadableStream<Uint8Array<ArrayBuffer>>).pipeThrough(new DecompressionStream("gzip"));
  }
  const read = async (key: string) => new Response(await open(key)).text();
  /** Whole lines, some at a time, for a file there is no room to hold. */
  async function* linesOf(key: string) {
    let begun = "";
    for await (const text of (await open(key)).pipeThrough(new TextDecoderStream())) {
      const end = text.lastIndexOf("\n") + 1;
      if (end) yield begun + text.slice(0, end);
      begun = end ? text.slice(end) : begun + text;
    }
    yield begun;
  }

  /** The names in one string, since the object has 128 MB for everything it does. */
  let names: Promise<string> | undefined;
  /** The lines that hold a text, and where each is. */
  function* linesWith(all: string, held: string) {
    for (let end = 0, at; (at = all.indexOf(held, end)) >= 0; ) {
      end = all.indexOf("\n", at);
      if (end < 0) end = all.length;
      yield { at, line: all.slice(all.lastIndexOf("\n", at) + 1, end) };
    }
  }
  /** The foods whose names have every one of these words, or a word it begins. */
  function hitsOf(all: string, words: string[]) {
    const [longest, ...rest] = words.map((word) => ` ${word}`).toSorted((a, b) => b.length - a.length) as [string, ...string[]];
    return [...linesWith(all, longest)].flatMap(({ at, line }) => {
      if (!rest.every((word) => line.includes(word))) return [];
      const [barcodes, same, name, brand] = line.split("\t") as [string, string, string, string];
      return { at, barcodes: barcodes.split(","), same, rank: rank(words, name.split(" ").slice(1), brand.split(" ").slice(1)) };
    });
  }

  return {
    /** The product with this package id, or with the only one that ends so: `-614207` is that item of whichever store has it. */
    async product(id: string): Promise<{ barcode: string; product: Product } | undefined> {
      const isIt = (barcode: string) => (id.startsWith("-") ? barcode.endsWith(id) : barcode === id);
      const found = [...linesWith(await read(barcodesKey(RELEASE, endingOf(id))), `${id}"`)].flatMap(({ line }) => {
        const product = JSON.parse(line) as Product;
        return product.barcodes.filter(isIt).map((barcode) => ({ barcode, product }));
      });
      return found.length === 1 ? found[0] : undefined;
    },

    /**
     * The foods whose name and brand have every word asked for, or a word it begins: a plain food by its id, a product by a
     * barcode. The best match comes first, then the most scanned, and of what is the same food only the first. When those
     * are few, what nobody has scanned follows, read from its file each time: its names would take 23 MB to keep. A product
     * with packages that were saved is each food they were saved as, and is answered by a barcode of each. `saved` says which
     * food that is, or null for a dish, which is only its own package, as in a scan.
     */
    async search(query: string, limit: number, saved: (barcode: string) => string | null | undefined = () => undefined): Promise<string[]> {
      names ??= read(namesKey(RELEASE)).catch((error: unknown) => {
        names = undefined;
        throw error;
      });
      const all = await names;
      const readings = asked(query);
      const hitsIn = (some: string, before = 0) => readings.flatMap((words) => hitsOf(some, words)).map((hit) => ({ ...hit, at: before + hit.at }));
      const found = new Map<string, string>();
      /** The saved food of each product that has one, by its first barcode, which is what another names as the same. */
      const homes = new Map<string, string>();
      const add = (hits: ReturnType<typeof hitsIn>) => {
        const each = hits.map((hit) => ({
          ...hit,
          foods: hit.barcodes.flatMap((barcode) => {
            const food = saved(barcode);
            return food ? { food, barcode } : [];
          }),
        }));
        for (const { barcodes, foods } of each) if (foods.length) homes.set(barcodes[0]!, foods[0]!.food);
        for (const { barcodes, same, foods } of each.toSorted((a, b) => b.rank - a.rank || a.at - b.at)) {
          const [first] = barcodes as [string];
          const unsaved = { food: same ? (homes.get(same) ?? same) : first, barcode: same.startsWith("usda-") ? same : (barcodes.find((barcode) => saved(barcode) !== null) ?? first) };
          for (const { food, barcode } of foods.length ? foods : [unsaved]) if (!found.has(food)) found.set(food, barcode);
        }
      };
      add(hitsIn(all));
      if (found.size < Math.min(FEW, limit)) {
        const more: ReturnType<typeof hitsIn> = [];
        let before = 0;
        for await (const some of linesOf(unscannedKey(RELEASE))) {
          more.push(...hitsIn(some, before));
          before += some.length;
        }
        add(more);
      }
      return [...found.values()].slice(0, limit);
    },
  };
}

/**
 * Whole words before ones only begun, so "egg" is no eggplant. Then a name that opens or closes with them, which is that
 * food and doesn't only hold some: "Chunk Chicken Breast" before "Breaded Chicken Breast Nuggets", and "Extra Virgin Olive
 * Oil" before "Sardines in Olive Oil". What the brand says is left out of that, so a brand's own foods rank by the rest. When
 * the brand says all of it, that is the brand only by its whole name: Chicken of the Sea is no "chicken".
 */
function rank(words: string[], name: string[], brand: string[]) {
  const whole = words.every((word) => name.includes(word) || brand.includes(word));
  const rest = words.filter((word) => !brand.includes(word));
  const held = name.findIndex((word) => word === "with" || word === "in");
  const food = held < 0 ? name : name.slice(0, held);
  const isIt = (some: string[]) => some.length === rest.length && some.every((one) => rest.some((word) => one.startsWith(word)));
  return Number(whole) * 2 + Number(rest.length ? isIt(food.slice(0, rest.length)) || isIt(food.slice(-rest.length)) : brand.every((word) => words.includes(word)));
}
