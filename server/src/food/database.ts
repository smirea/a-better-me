import type { R2Bucket } from "@cloudflare/workers-types";
import { z } from "zod";
import { nutrientAmounts } from "../../../shared/db/schema";
import { gtinCheckDigit, PLAIN } from "./find";
import stores from "./house-brands.json";
import { packageAmount, sizeInQuery, withoutUnfinishedSize } from "./package-size";
import { corrections, implied } from "./search-terms.json";
import { asked, searchWords, stem } from "./words";

/**
 * The release of our own food database that scans and searches read: North American products from Open Food Facts and USDA, each once,
 * built on the Mac by `scripts/food-db` (`docs/decisions/food-data.md`, "Our own food database"). A release is a folder
 * that never changes, so a newer one, or the way back, is a deploy of this line.
 */
export const RELEASE = "2026-12-26-0007941b";

const positive = z.number().positive();
const text = z.string().min(1);
const measured = z.strictObject({ quantity: positive, unit: z.enum(["g", "mL"]) });
const serving = measured.extend({ text: text.optional() });
export const PackagePanel = z.strictObject({
  nutrients: nutrientAmounts,
  source: z.enum(["open_food_facts", "usda", "label"]),
  sourceUrl: z.url().optional(),
});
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
  /** Only the details which vary by package. A missing ingredient list stays unknown. */
  packages: z
    .record(z.string(), z.strictObject({
      grams: positive.optional(), milliliters: positive.optional(), serving: serving.optional(), size: size.optional(),
      panel: PackagePanel.optional(), ingredients: text.optional(),
    }))
    .optional(),
  ingredients: text.optional(),
  /** The plain food it is, by its name and its numbers. */
  plain: text.optional(),
  /** The plain food it is by its name alone. A search lists those that count the same once. */
  like: text.optional(),
  parts: z.array(z.strictObject({ name: text, closest: text.optional(), grams: positive, counted: z.boolean() })).optional(),
  source: z.enum(["open_food_facts", "usda", "label"]),
  sourceUrl: z.url().optional(),
  scans: z.int().positive().optional(),
});
export type Product = z.output<typeof Product>;

/** The products with a barcode that ends in these four digits. A shorter code of a store is padded with zeros. */
export const barcodesKey = (release: string, ending: string) => `food/${release}/barcodes/${ending}.ndjson.gz`;
export const endingOf = (barcode: string) => barcode.replace(/^.*-/, "").slice(-4).padStart(4, "0");
export const indexKey = (release: string) => `food/${release}/index.json.gz`;
export const prefixKey = (release: string, prefix: string) => `food/${release}/search/${prefix}.tsv.gz`;
export type SearchIndex = {
  counts: Record<string, number>;
  vocabulary: [string, number][];
  brands: Record<string, string>;
  partial: string[];
};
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

/** Try the indexed brand as well as the literal words, allowing for spaces and an omitted possessive. */
function brandReading(terms: string[], brands: SearchIndex["brands"]) {
  for (let i = 0; i < terms.length; i++) {
    for (let size = Math.min(3, terms.length - i); size > 0; size--) {
      const part = terms.slice(i, i + size);
      // "ch" and "co" are far more often the next letters being typed than "C&H" or "C/O".
      if (part.length === 1 && part[0]!.length < 3) continue;
      // The plural rules turn "Joe's" into "jo" and "Annie's" into "anny". Keep typed
      // word boundaries when shortening a phrase, or "Joe Joe's" becomes the brand "Jojo's".
      const possessive = part.map((word) => word.endsWith("e") ? stem(word + "s") : word);
      const key = possessive.join("");
      const inferred = key.length >= 3 && brands[key];
      const brand = inferred && (size === 1 || inferred === possessive.join(" ")) ? inferred : brands[part.join("")];
      if (typeof brand === "string" && part.join(" ") !== brand) return [...terms.slice(0, i), ...brand.split(" "), ...terms.slice(i + size)];
    }
  }
}

// Search the store's own label without claiming a store stocks any particular food.
const houseBrands = Object.entries(stores).map(([store, names]) => ({
  store: searchWords(store), brands: new Set(names.map((name) => searchWords(name).join(" "))),
}));

const reviewedCorrections = new Map(Object.entries(corrections));

/** A label can contain the same typo as the query. Popularity alone would turn "paste" into "pasta". */
function corrected(terms: string[], { vocabulary, brands, partial }: SearchIndex, matched: boolean) {
  for (const [i, word] of terms.entries()) {
    if (!/^[a-z]{5,}$/.test(word)) continue;
    const reviewed = !matched && reviewedCorrections.get(word);
    if (reviewed) return terms.with(i, reviewed);
    const candidate = vocabulary.find(([other, weight]) => weight > 1 && neighbor(word, other));
    if (!candidate || candidate[0].startsWith(word)) continue;
    const [other, weight] = candidate;
    // Supplement literal matches only for a very lopsided transposition.
    if (matched && (other.length !== word.length || other.split("").sort().join("") !== word.split("").sort().join(""))) continue;
    const listed = vocabulary.find(([exact]) => exact === word)?.[1];
    if (matched && weight < 50 * (listed ?? 1)) continue;
    // Weight one means a single unscanned listing. After a miss, allow a spelling two orders
    // of magnitude stronger, unless the typed word itself names a brand or a common prefix.
    if (!matched && listed && (listed > 1 || weight < 100 || typeof brands[word] === "string" || partial.includes(word))) continue;
    return terms.with(i, other);
  }
}

const impliedByWord = new Map(Object.entries(implied.byWord));

/** Prefer the product itself over one containing it, a complete word over a prefix, and the named formula over a flavor.
 * Leave brand words out of BOTH sides. "Coca-Cola Zero Sugar" is the exact name even when Coca-Cola is also the brand. */
function rank(terms: string[], name: string[], brand: string[], market: string, scans: number, partial: boolean, same: string, brandNamed: boolean) {
  const words = market ? terms.filter((word) => word !== market) : terms;
  const whole = words.every((word) => name.includes(word) || brand.includes(word));
  const rest = words.filter((word) => !brand.includes(word));
  const title = name.filter((word) => !brand.includes(word));
  const start = title.findIndex((word) => word === "with" || word === "in");
  const food = start < 0 ? title : title.slice(0, start);
  const contains = (part: string[]) => rest.every((word, i) => part[i]?.startsWith(word));
  const about = rest.length ? contains(food.slice(0, rest.length)) || contains(food.slice(-rest.length)) ||
    (title[0] === rest[0] && title.at(-1) === rest.at(-1)) : brandNamed || (brand[0] === words[0] && (words.length > 1 || name[0] === words[0]));
  // An extra flavor distinguishes two products, while a category or package description may be implicit.
  const optional = (word: string) => {
    if (implied.common.includes(word) || (rest.length > 1 && implied.afterTwoWords.includes(word))) return true;
    const trigger = impliedByWord.get(word);
    if (trigger && rest.includes(trigger)) return true;
    if (!brandNamed) return false;
    return implied.brandPhrases.some((phrase) => phrase.includes(word) && phrase.every((w) => title.includes(w))) ||
      (rest.length > 0 && implied.brandCategories.some(({ names, descriptors }) =>
        (names.includes(word) || descriptors.includes(word)) && names.some((w) => title.includes(w))));
  };
  const exact = title.length > 0 && title.every((word) => rest.includes(word) || optional(word)) && rest.every((word) => title.includes(word));
  // A jar of salsa is a closer match for "Tostitos salsa" than salsa-flavored chips. Equivalent
  // jars should compete on popularity, even if one omits a descriptor like "chunky".
  const plain = brandNamed && rest.length ? PLAIN.get(same) : undefined;
  const namesFood = (plain && searchWords(plain.shortName ?? plain.name).join(" ") === rest.join(" ")) ||
    (brandNamed && rest.length > 1 && start === rest.length && contains(food));
  // An exact branded request can still find an unscanned formula, while a vague title such as "Chobani" should
  // not displace the actual product. Count domestic preference only after the words have matched.
  const trust = (scans ? 8 + Math.min(10, Math.floor(2 * Math.log2(scans))) : 0) -
    (brand.length ? 0 : 14) - (!title.length && scans < 5 ? 12 : 0) - (market ? 19 : 0);
  if (words.length === 1 && (!whole || partial)) {
    // A rare complete word like "cho" should not crowd out Chobani or Chocolate while the user is typing.
    const word = words[0]!;
    return trust + (brand[0]?.startsWith(word) ? 14 : name[0]?.startsWith(word) ? 12 : 0) + (whole ? 1 : 0);
  }
  const exactScore = exact || namesFood ? (brandNamed ? 13 : 5) : 0;
  return (whole ? 100 : 0) + exactScore + (namesFood || (about && start < 0) ? 15 : 0) + (brandNamed ? 6 : 0) + trust;
}

/** Both the release's short lists and full searches use exactly the same scoring and tie order. */
export function scoreRow(line: string, terms: string[], partial: boolean, house?: ReadonlySet<string>) {
  if (!terms.every((word) => line.includes(" " + word))) return;
  const [ids, same, title, maker, country, scans, amounts] = line.split("\t") as [string, string, string, string, string, string, string];
  if (house && !house.has(maker.trim())) return;
  const name = title.trim().split(" "), brand = maker.trim() ? maker.trim().split(" ") : [];
  if (terms.some((word) => /^\d+$/.test(word) && ![...name, ...brand].some((token) => token === word || token === word + "g"))) return;
  // “365 by Whole Foods Market” can be named by either half. “H-E-B Organics”
  // still shows its packaging for “H-E-B”, but the exact brand wins the ranking.
  const brandMatch = !!house || brand.length > 0 && (brand.every((word) => terms.includes(word)) ||
    (brand[1] === "by" && terms.includes(brand[0]!)) ||
    (brand.length > 2 && terms.length > 1 && brand.filter((word) => terms.includes(word) && !name.includes(word)).length >= 2));
  const matchedBrand = brandMatch || (terms.length > 1 && terms[0] === brand[0] && !name.includes(terms[0]!));
  const hiddenBrand = terms.length === 1 && same.startsWith("usda-") && brand[0]?.startsWith(terms[0]!);
  const score = rank(terms, name, brand, country.trim(), Number(scans), partial, same, brandMatch);
  // House brands fill spare places below every literal match, even one without any scans.
  return { ids, same, amounts, matchedBrand, score: score - (hiddenBrand ? 6 : 0) - (house ? 200 : 0) };
}

type Match = { barcode: string; product: Product };
type Hit = { barcode: string; score: number; labels: string; matchedBrand: boolean };

// A short or mistyped code can still find a product. Prefer a complete retail GTIN when
// choosing between otherwise interchangeable packages for a name search.
function retailCode(id: string) {
  return /^\d{14}$/.test(id) && !id.startsWith("000000") && id[13] === gtinCheckDigit(id.slice(0, -1));
}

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
    const index = await directory;
    const { counts, brands, partial } = index;
    let size = sizeInQuery(query);
    const found = new Map<string, Hit>();
    const homes = new Map<string, { food: string; barcode: string }>();
    const sorted = () => [...found].sort((a, b) => b[1].score - a[1].score).slice(0, limit);
    let floor = -Infinity;
    const offer = (id: string, barcode: string, { score, matchedBrand }: Pick<Hit, "score" | "matchedBrand">, labels: string, replaces?: string) => {
      // A sibling can supply a better score, but the result needs the owner's barcode in either row order.
      const sibling = replaces && found.get(replaces);
      if (replaces && sibling) {
        found.delete(replaces);
        score = Math.max(score, sibling.score);
      } else if (score <= floor) return;
      if ((found.get(id)?.score ?? -Infinity) >= score) return;
      // Ties follow the order of the best matching labels, even when a weaker match for the same
      // food came earlier in the full file but was omitted from the short list.
      found.delete(id);
      found.set(id, { barcode, score, labels, matchedBrand });
      // "ch" alone matches over 100,000 rows. Keep only contenders in the Worker's memory.
      if (found.size >= limit * 2) {
        const best = sorted();
        found.clear();
        for (const [key, hit] of best) found.set(key, hit);
        floor = best.at(-1)![1].score;
      }
    };
    const match = async (terms: string[], fullList = false, house?: ReadonlySet<string>): Promise<void> => {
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
      const word = terms[0]!;
      const typing = terms.length === 1 && partial.includes(word);
      const quick = !size && !fullList && terms.length === 1 && counts["~" + word];
      const file = await group(quick ? "~" + word : prefix);
      const split = file.indexOf("\n\n");
      const rows = file.slice(0, split), labels = file.slice(split + 2);
      const longest = terms.reduce((a, b) => a.length >= b.length ? a : b);
      for (const line of linesWith(rows, " " + longest)) {
        const scored = scoreRow(line, terms, typing, house);
        if (!scored) continue;
        const { ids, same, amounts, matchedBrand } = scored;
        let codes = ids.split(",");
        const first = codes[0]!;
        if (size) {
          const { matches } = size, sizes = amounts.split("|");
          codes = codes.filter((_, i) => matches(sizes[i]!));
        }
        if (!codes.length) continue;
        const groupId = same || first, plain = same.startsWith("usda-");
        let free: string | undefined, savedHere = false;
        for (const barcode of codes) {
          const food = saved(barcode);
          if (food) {
            savedHere = true;
            // A package split off from a plain food doesn't own every other brand of that food.
            const claim = !plain && !homes.has(groupId);
            if (claim) homes.set(groupId, { food, barcode });
            offer(food, barcode, scored, labels, claim ? groupId : undefined);
          } else if (food !== null) free ??= barcode;
        }
        if (savedHere) continue;
        const home = homes.get(groupId);
        const generic = !size && !matchedBrand && plain;
        offer(home?.food ?? groupId, home?.barcode ?? (generic ? same : free ?? codes[0]!), scored, labels);
      }
      // A user can have merged several of the leading packages into a single saved food.
      if (quick && found.size < limit) await match(terms, true);
    };
    const matchBrands = async (readings: string[][]) => {
      for (const terms of readings) {
        const alternate = brandReading(terms, brands);
        if (alternate) await match(alternate);
        await match(terms);
      }
      if (found.size >= limit) return;
      for (const terms of readings) {
        for (const { store, brands } of houseBrands) {
          if (terms.length <= store.length || !store.every((word) => terms.includes(word))) continue;
          // Read one list for the food, even if the store has several brands.
          const rest = terms.filter((word) => !store.includes(word));
          if (rest.length) await match(rest, true, brands);
        }
      }
    };
    const matchReadings = async (readings: string[][]) => {
      await matchBrands(readings);
      // Try “nonfat” only after every literal spelling, including the store's own labels.
      if (!found.size && /(?:^|\s)0\s*(?:%|percent\b)/i.test(size?.name ?? query)) {
        await matchBrands(readings.map((terms) => terms.map((term) => term === "0" ? "nonfat" : term)));
      }
    };
    const matchName = async (name: string) => {
      const readings = asked(name);
      await matchReadings(readings);
      const typo = readings[0] && corrected(readings[0], index, found.size > 0);
      if (typo) await matchReadings(asked(typo.join(" ")));
    };
    const name = size?.name ?? query;
    await matchName(name);
    if (!found.size) {
      const prefix = withoutUnfinishedSize(name);
      if (prefix) await matchName(prefix);
    }
    // An amount may be printed in the name even when the structured serving is missing.
    if (size && !found.size) {
      size = undefined;
      for (const terms of asked(query)) await match(terms);
    }
    const detailsFor = async (barcode: string, labels: string) => {
      for (const line of linesWith(labels, `"${barcode}"`)) {
        const details = JSON.parse(line) as Product;
        if (details.barcodes.includes(barcode)) return details;
      }
      return (await product(barcode))?.product;
    };
    return Promise.all(sorted().map(async ([, { barcode, labels, matchedBrand }]) => {
      if (barcode.startsWith("usda-") || saved(barcode)) return { barcode, matchedBrand, product: undefined };
      const details = await detailsFor(barcode, labels);
      if (!details) return;
      // Prefer a printed panel for the requested size (otherwise the usual serving) over
      // estimating the nutrition by scaling another package.
      if (details.barcodes.length > 1) {
        const available = details.barcodes.filter((id) => {
          if (saved(id) !== undefined) return false;
          const own = details.packages?.[id]?.serving;
          return size ? size.matches(packageAmount(details, id)) : !own || own.quantity === details.serving?.quantity;
        });
        barcode = available.find((id) => details.packages?.[id]?.panel?.source === "label") ?? available.find(retailCode) ?? available[0] ?? barcode;
      }
      return { barcode, matchedBrand, product: details };
    }));
  }
  return { product, search };
}
