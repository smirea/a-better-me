/**
 * Our own food database as the server reads it (`server/src/food/database.ts`), from `out/products.ndjson`:
 *
 *   bun scripts/food-db/release.ts          write the release for local servers
 *   bun scripts/food-db/release.ts upload   write it, then put it in the bucket, and delete all but the last three
 *
 * A release is never changed, so running either again does nothing new. A record the server could not read, or a food
 * that isn't in the plain list, stops it before anything is written.
 */
import { createHash } from "node:crypto";
import { statSync } from "node:fs";
import { join } from "node:path";
import { FOOD_DIR, FOOD_RELEASES } from "../../server/src/data-file";
import { barcodesKey, endingOf, indexKey, marketName, prefixKey, Product, RELEASE, scoreRow, type SearchIndex } from "../../server/src/food/database";
import { inStore, nameKey, PLAIN } from "../../server/src/food/find";
import { contradiction, countsTheSame, type Label } from "../../server/src/food/label";
import { searchWords, stems, words } from "../../server/src/food/words";
import { localBucket } from "../../server/src/local-bucket";
import { bucket, existing, inParallel } from "../assets";
import { CURATION_FILE, curationKey, labelInGrams } from "./lib";

/** The amount two products are compared at: the serving, or 100 where that is a spoonful, which tells too little. */
const amountOf = ({ per, serving }: Product) => (serving?.unit === per.unit && serving.quantity >= 15 ? serving.quantity : 100);

/** Filler/format words ignored when deduplicating two records of the SAME brand in search (e.g. "Peanut Butter Chip Bar" vs "Peanut Butter Chip"). */
const SEARCH_FILLER = new Set("a an the and of in with for to by on bar shake drink beverage flavor flavored style original classic natural pure organic real 100 high pack pouch bottle can cup box bag jar tub carton container".split(" "));
function brandSearchKey(brand: string, name: string): string {
  const b = words(brand).join("");
  const bStems = new Set(stems(brand));
  const raw = [...new Set(stems(name).filter((w) => !bStems.has(w)))];
  const kept = raw.filter((w) => !SEARCH_FILLER.has(w));
  return `${b}|${(kept.length ? kept : raw).sort().join(" ")}`;
}
/** The same keys as if the name's first words were the brand: "Fairlife, Core Power Vanilla" is also "Core Power, Vanilla". */
const subBrandKeys = (name: string) =>
  words(name).slice(0, 3).flatMap((_, at, first) => {
    const rest = words(name).slice(at + 1).join(" ");
    return rest ? [brandSearchKey(first.slice(0, at + 1).join(" "), rest)] : [];
  });
/** Same-brand reformulation envelope: collapses old vs current label of the exact same branded product in search (scanning each barcode still uses its own label). */
const sameBrandedProduct = (a: Product, b: Product) => [amountOf(a), amountOf(b)].every((amount) => sameBrandedAt(amount, a, b));
function sameBrandedAt(amt: number, a: Product, b: Product): boolean {
  const names = `${a.name} ${b.name}`;
  const la = labelInGrams({ per: a.per, nutrients: a.nutrients! }, names);
  const lb = labelInGrams({ per: b.per, nutrients: b.nutrients! }, names);
  if (countsTheSame(la, lb, amt)) return true;
  const at = (l: Label, id: string) => (l.nutrients[id] === undefined ? undefined : (l.nutrients[id]! * amt) / l.per.quantity);
  const near = (id: string, least: number, share: number) => {
    const va = at(la, id), vb = at(lb, id);
    return va === undefined || vb === undefined || Math.abs(va - vb) <= Math.max(least, share * Math.max(va, vb)) + 1e-6;
  };
  const netC = (l: Label) => {
    const c = at(l, "c");
    return c === undefined ? undefined : Math.max(0, c - (at(l, "291") ?? 0) - (at(l, "sa") ?? 0) - (at(l, "au") ?? 0));
  };
  const nca = netC(la), ncb = netC(lb);
  const nearNetC = nca !== undefined && ncb !== undefined && Math.abs(nca - ncb) <= Math.max(5, 0.35 * Math.max(nca, ncb)) + 1e-6;
  return near("k", 25, 0.2) && near("p", 3, 0.25) && near("f", 3, 0.25) && (near("c", 6, 0.3) || nearNetC) &&
    near("269", 10, 0.5) && near("291", 8, 0.5) && near("606", 4, 0.5) && near("307", 300, 0.5);
}

/** What is wrong with a record that its shape doesn't say. */
export function problem({ barcodes, per, nutrients, packages = {}, plain, like, parts = [], source, sourceUrl }: Product): string | undefined {
  const foreign = [plain, like, ...parts.map((part) => part.closest)].find((id) => id && !PLAIN.has(id));
  if (foreign) return `${foreign} is not a plain food`;
  if (plain && like) return "it has both `plain` and `like`";
  if (barcodes.some((id, at) => at && barcodes[at - 1]! >= id)) return "its barcodes aren't sorted";
  const nobodys = barcodes.find((id) => /^\d+$/.test(id) && inStore(id));
  if (nobodys) return `${nobodys} is a store's own code without the store`;
  const other = Object.entries(packages).find(([id, { grams, milliliters, serving }]) => !barcodes.includes(id) || !(grams ?? milliliters ?? serving));
  if (other) return `its package ${other[0]} is none of its barcodes, or has no weight or serving`;
  const badServing = Object.entries(packages).find(([, { serving, size }]) => (size && !serving) || (serving && serving.unit !== per.unit));
  if (badServing) return `its package ${badServing[0]} has a serving that doesn't match the product`;
  if (source === "label" && !sourceUrl) return "the verified label has no source";
  for (const [id, { serving, panel }] of Object.entries(packages)) {
    if (panel && (!serving || panel.nutrients.k === undefined || contradiction({ per: serving, nutrients: panel.nutrients }))) return `invalid panel for package ${id}`;
  }
  if (nutrients && !Object.keys(nutrients).length) return "its numbers are empty";
  return nutrients && contradiction({ per, nutrients });
}

/** Validates a record against `Product` and `problem`, returning the parsed record or a human-readable error. */
export function checkRecord(raw: unknown): { product?: Product; error?: string } {
  const parsed = Product.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join(", ") };
  const why = problem(parsed.data);
  return why ? { error: why } : { product: parsed.data };
}


/** A query needs only the smallest file for any of its words, even with the words in a different order.
 * For a one-letter word such as the 2 in 2%, match it in full. */
type Prefix = { rows: string[]; labels: string[]; bytes: number };
export const prefixText = ({ rows, labels }: Prefix) => rows.join("\n") + "\n\n" + labels.join("\n");

export function pack(lines: Iterable<string>) {
  const prefixes = new Map<string, Prefix>();
  const vocabulary = new Map<string, number>();
  const brandNames = new Map<string, number>();
  const barcodes = new Map<string, string[]>();
  const seen = new Set<string>();
  const wrong: string[] = [];
  /** The products that are shown as themselves, by name or by the plain food they are called. */
  const kept = new Map<string, Product[]>();
  /** The most scanned products of each brand+canonical name, so old vs current labels don't clutter search. */
  const keptBrand = new Map<string, Product[]>();
  /** The same products by their `subBrandKeys`, which only match another's own brand. */
  const keptSubBrand = new Map<string, Product[]>();
  /** The products shown as each of those by brand, any two of which must be the same: a search for the brand shows only one. */
  const shownAs = new Map<Product, Map<string, Product[]>>();
  let last = Infinity;
  for (const line of lines) {
    const { product, error } = checkRecord(JSON.parse(line));
    const { scans = 0 } = product ?? {};
    const why = error ?? (scans > last ? "it was scanned more than the one before it" : product!.barcodes.some((id) => seen.has(id)) ? "another record has its barcode" : undefined);
    if (why || !product) {
      wrong.push(`${line.slice(0, 120)}: ${why}`);
      continue;
    }
    last = scans;
    for (const id of product.barcodes) seen.add(id);
    for (const ending of new Set(product.barcodes.map(endingOf))) {
      if (!barcodes.has(ending)) barcodes.set(ending, []);
      barcodes.get(ending)!.push(line);
    }
    const { name, brand, plain, like, per, nutrients } = product;
    if (!plain && nutrients?.k === undefined) continue;
    let same: Product | undefined;
    if (!plain) {
      const key = like ?? nameKey(name, null);
      const maker = words(brand ?? "").join("");
      const hidesNone = (one: Product) => !maker || (shownAs.get(one)?.get(maker) ?? []).every((other) => sameBrandedProduct(product, other));
      const alike = kept.get(key) ?? [];
      same = alike.find((one) => [product, one].every((either) => countsTheSame({ per, nutrients: nutrients! }, { per: one.per, nutrients: one.nutrients! }, amountOf(either))) && hidesNone(one));
      if (!same && brand) {
        const bk = brandSearchKey(brand, name);
        const sub = subBrandKeys(name);
        const bAlike = [keptBrand, keptSubBrand].flatMap((by) => by.get(bk) ?? []).concat(sub.flatMap((key) => keptBrand.get(key) ?? []));
        same = bAlike.find((one) => sameBrandedProduct(product, one) && hidesNone(one));
        if (!same) {
          keptBrand.set(bk, [...(keptBrand.get(bk) ?? []), product]);
          for (const key of sub) keptSubBrand.set(key, [...(keptSubBrand.get(key) ?? []), product]);
        }
      }
      if (!same) kept.set(key, [...alike, product]);
      const shown = shownAs.getOrInsertComputed(same ?? product, () => new Map<string, Product[]>());
      shown.set(maker, [...(shown.get(maker) ?? []), product]);
    }

    const title = searchWords(name);
    const maker = searchWords(brand ?? "");
    const market = product.market && marketName(product.market).toLowerCase();
    const tokens = new Set([...title, ...maker, ...(market ? [market] : [])]);
    const starts = new Set<string>();
    for (const token of tokens) {
      for (let i = Math.min(2, token.length); i <= Math.min(4, token.length); i++) starts.add(token.slice(0, i));
      if (/^[a-z]{2,}$/.test(token)) vocabulary.set(token, (vocabulary.get(token) ?? 0) + scans + 1);
    }
    if (maker.length && maker.length <= 3) {
      const spelling = maker.join(" ");
      brandNames.set(spelling, (brandNames.get(spelling) ?? 0) + scans + 1);
    }
    // Name and brand words always start with a space. Keep the labels separate so a match never comes from ingredients.
    const row = [product.barcodes.join(","), plain ?? same?.barcodes[0] ?? "", " " + title.join(" "), " " + maker.join(" "), " " + (market ?? ""), scans].join("\t");
    const bytes = Buffer.byteLength(line) + 1;
    for (const start of starts) {
      const group = prefixes.getOrInsertComputed(start, () => ({ rows: [], labels: [], bytes: 0 }));
      group.rows.push(row);
      // Input is in popularity order. Most searches can answer from this file alone. The tail still has its barcode file.
      if (!plain && group.bytes + bytes <= 1_000_000) {
        group.labels.push(line);
        group.bytes += bytes;
      }
    }
  }
  if (wrong.length) throw new Error(`${wrong.length} records break the contract, such as:\n${wrong.slice(0, 20).join("\n")}`);
  // Only split crowded prefixes. "che" holds cheese and cherries as well as "chef", while nearly all
  // products under an uncommon prefix already fit beside their names.
  for (const length of [4, 3]) {
    for (const [prefix, group] of prefixes) {
      if (prefix.length !== length) continue;
      const parent = prefixes.get(prefix.slice(0, -1))!;
      if (parent.rows.length <= 1200 || group.rows.length >= parent.rows.length * 0.9) prefixes.delete(prefix);
    }
  }
  // An accidental word on a handful of packages can also be the start of a very common word.
  const partial = new Set<string>();
  for (const [word, weight] of vocabulary) {
    for (let i = 2; i < word.length && i <= 5; i++) {
      const prefix = word.slice(0, i), exact = vocabulary.get(prefix);
      if (exact && weight > 4 * exact) partial.add(prefix);
    }
  }
  // Full prefix files are needed for rare multi-word matches. For the busiest single words, rank once
  // here so the phone needn't download and re-rank over 100,000 names between keystrokes.
  const busy = 8000;
  const common = new Set([...prefixes].filter(([, group]) => group.rows.length > busy).map(([start]) => start));
  for (const [word, weight] of vocabulary) if (weight > busy) common.add(word);
  for (const word of common) {
    if (!/^[a-z]{2,}$/.test(word)) continue;
    const group = prefixes.get(word.slice(0, 4)) ?? prefixes.get(word.slice(0, 3)) ?? prefixes.get(word.slice(0, 2));
    if (!group || group.rows.length <= busy) continue;
    const terms = [word], typing = partial.has(word);
    const ranked = group.rows.flatMap((line) => {
      const hit = scoreRow(line, terms, typing);
      return hit ? [{ line, score: hit.score }] : [];
    });
    // Four rows per result at the largest request size leave room for duplicate listings.
    if (ranked.length < 160) continue;
    const leaders = new Set(ranked.sort((a, b) => b.score - a.score).slice(0, 160).map(({ line }) => line));
    const rows = group.rows.filter((line) => leaders.has(line));
    const labels = rows.flatMap((row) => {
      const [ids, same] = row.split("\t");
      if (same!.startsWith("usda-")) return [];
      const id = ids!.split(",")[0]!;
      const label = barcodes.get(endingOf(id))!.find((line) => line.includes(`"${id}"`) && (JSON.parse(line) as Product).barcodes.includes(id));
      return label ? [label] : [];
    });
    prefixes.set("~" + word, { rows, labels, bytes: 0 });
  }
  const index: SearchIndex = {
    counts: Object.fromEntries([...prefixes].map(([prefix, group]) => [prefix, group.rows.length])),
    partial: [...partial],
    vocabulary: [...vocabulary].filter(([word, n]) => word.length >= 5 && n > 1).sort((a, b) => b[1] - a[1]),
    // A brand written with different spacing should still find its most common spelling.
    brands: Object.fromEntries([...brandNames].filter(([, n]) => n > 1).sort((a, b) => a[1] - b[1]).map(([brand]) => [brand.replaceAll(" ", ""), brand])),
  };
  return { index: JSON.stringify(index), prefixes, barcodes };
}

function* linesOf(bytes: Uint8Array) {
  const decoder = new TextDecoder();
  for (let from = 0, to = 0; from < bytes.length; from = to + 1) {
    to = bytes.indexOf(10, from);
    if (to < 0) to = bytes.length;
    yield decoder.decode(bytes.subarray(from, to));
  }
}

/** Writes the release of these products to the local folder, unless it is there. */
export async function write(products = join(FOOD_DIR, "out/products.ndjson")) {

  const { index, prefixes, barcodes } = pack(linesOf(await Bun.file(products).bytes()));
  const curation = await Bun.file(CURATION_FILE).text();
  const endings = Array.from({ length: 10_000 }, (_, number) => String(number).padStart(4, "0"));
  const hash = createHash("sha256").update(index).update(curation);
  const codes = (ending: string) => (barcodes.get(ending) ?? []).join("\n");
  for (const ending of endings) hash.update(ending).update(codes(ending));
  for (const [prefix, group] of prefixes) hash.update(prefix).update(prefixText(group));
  const release = `${statSync(products).mtime.toISOString().slice(0, 10)}-${hash.digest("hex").slice(0, 8)}`;
  const local = localBucket(FOOD_RELEASES);
  const put = (key: string, text: string) => local.put(key, Bun.gzipSync(text));
  // Write the directory last, here and in the bucket, so its presence marks a complete release.
  if (!(await local.head(indexKey(release)))) {
    await inParallel(endings, (ending) => put(barcodesKey(release, ending), codes(ending)));
    await inParallel(prefixes, ([prefix, group]) => put(prefixKey(release, prefix), prefixText(group)));
    await put(curationKey(release), curation);
    await put(indexKey(release), index);
  }
  console.log(`Release ${release} is in ${FOOD_RELEASES}`);
  return { release, local, keys: [...endings.map((ending) => barcodesKey(release, ending)), ...[...prefixes.keys()].map((prefix) => prefixKey(release, prefix)), curationKey(release)] };
}

/** The whole releases among these files of the bucket by when each got whole, which its names say: a day can have several. */
export const newestFirst = (files: Map<string, Date>) =>
  [...new Set([...files.keys()].map((key) => key.split("/")[1]!))]
    .flatMap((release) => {
      const whole = files.get(indexKey(release)) ?? files.get(`food/${release}/names.tsv.gz`);
      return whole ? [{ release, whole }] : [];
    })
    .toSorted((a, b) => b.whole.getTime() - a.whole.getTime())
    .map(({ release }) => release);

async function upload() {
  const { release, local, keys } = await write();
  const client = await bucket();
  const there = await existing(client, "food/");
  const send = async (key: string) => client.write(key, await new Response((await local.get(key))!.body as unknown as BodyInit).bytes(), { type: "application/gzip" });
  if (!there.has(indexKey(release))) {
    const missing = keys.filter((key) => !there.has(key));
    console.log(`${missing.length} of ${keys.length} files to upload, and the index`);
    await inParallel(missing, send, 64);
    await send(indexKey(release));
  }
  // The server reads one of the older ones until the deploy that names the new one: `RELEASE`, or in a checkout that is
  // behind, the newest.
  const kept = [...new Set([release, RELEASE, ...newestFirst(there)])].slice(0, 3);
  const old = [...there.keys()].filter((key) => !kept.includes(key.split("/")[1]!));
  await inParallel(old, (key) => client.delete(key), 64);
  console.log(`Uploaded ${release}${old.length ? ` and deleted ${old.length} files of older ones` : ""}`);
  if (release !== RELEASE) console.log(`Now set RELEASE in server/src/food/database.ts to "${release}" and deploy`);
}

if (import.meta.main) {
  const command = process.argv[2];
  if (command && command !== "upload") {
    console.error("Usage: bun scripts/food-db/release.ts [upload]");
    process.exit(1);
  }
  await (command ? upload() : write());
}
