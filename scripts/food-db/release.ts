/**
 * Our own food database as the server reads it (`server/src/food/database.ts`), from `out/products.ndjson`:
 *
 *   bun scripts/food-db/release.ts          write the release for local servers
 *   bun scripts/food-db/release.ts upload   write it, then put it in the bucket
 *   bun scripts/food-db/release.ts prune <previous>   run by CI after a successful deployment
 *
 * A release is never changed, so running either again does nothing new. A record the server could not read, or a food
 * that isn't in the plain list, stops it before anything is written.
 */
import { createHash } from "node:crypto";
import { statSync } from "node:fs";
import { join } from "node:path";
import { FOOD_DIR, FOOD_RELEASES } from "../../server/src/data-file";
import { barcodesKey, endingOf, indexKey, marketName, prefixKey, Product, RELEASE, scoreRow, type SearchIndex } from "../../server/src/food/database";
import { inStore, PLAIN } from "../../server/src/food/find";
import { contradiction, countsTheSame, type Label } from "../../server/src/food/label";
import { packageAmount } from "../../server/src/food/package-size";
import { searchWords } from "../../server/src/food/words";
import { localBucket } from "../../server/src/local-bucket";
import { bucket, existing, inParallel } from "../assets";
import { CURATION_FILE, curationKey } from "./lib";

/** The amount two products are compared at: the serving, or 100 where that is a spoonful, which tells too little. */
const amountOf = ({ per, serving }: Product) => (serving?.unit === per.unit && serving.quantity >= 15 ? serving.quantity : 100);
const proteinOf = (p: Product) => (p.nutrients!.p ?? 0) * (p.serving?.quantity ?? p.per.quantity) / p.per.quantity;

/** Search can show one result for equivalent labels without making one barcode use another's panel.
 * Compare what one counted item delivers. A pack of two bars is still the same bar, a mini is not. */
function sameServing(a: Product, b: Product) {
  if (a.market !== b.market || a.per.unit !== b.per.unit) return false;
  if (!a.serving || !b.serving) return true;
  // A 33 g shake and a 42 g shake can have identical protein per mL.
  if (a.per.unit === "mL" && a.nutrients!.p !== undefined && b.nutrients!.p !== undefined && Math.abs(proteinOf(a) - proteinOf(b)) > 4) return false;
  const portion = (p: Product) => p.serving!.quantity / (p.size?.quantity ?? 1);
  const left = portion(a), right = portion(b);
  if (Math.max(left, right) <= Math.min(left, right) * 1.35) return true;
  const unit = a.size?.unit;
  if (unit && unit === b.size?.unit && !/^(cup|tbsp|tsp|container|can|bottle|package|pack|bag)$/.test(unit)) return false;
  if (a.per.unit !== "mL" || !(a.size || b.size)) return true;
  const calories = (p: Product) => p.nutrients!.k! * portion(p) / p.per.quantity;
  return Math.abs(calories(a) - calories(b)) <= 40;
}

const SEARCH_FILLER = new Set("a an the all of in with for to by on flavor flavored style taste original classic natural pure organic real high pack pouch bottle can cup box bag jar tub carton container".split(" "));

/** Compare both sides of a brand boundary. Core Power can be the brand, the end of the brand
 * 'Fair Life Core Power', or the start of a Fairlife product's name. */
function brandKeys(product: Product, maker: string[], title: string[]) {
  const liquid = product.per.unit === "mL";
  const protein = proteinOf(product);
  const name = title.filter((word) => !maker.includes(word));
  const key = (brand: string[], rest: string[]) => {
    const kept = rest.filter((word) => {
      if (SEARCH_FILLER.has(word)) return false;
      if (liquid && /^(milk|milkshake|shake|drink|beverage|soda)$/.test(word)) return false;
      if (liquid && protein >= 10 && (word === "protein" || (/^\d+g$/.test(word) && Math.abs(parseInt(word) - protein) <= 1))) return false;
      return word !== "bar" || rest.includes("cream") && rest.includes("ice");
    });
    return brand.join("") + "|" + [...new Set(kept)].sort().join(" ");
  };
  const primary = maker.length ? key(maker, name) : undefined;
  const aliases: string[] = [];
  for (let i = 1; i <= Math.min(name.length - 1, 3); i++) {
    const head = name.slice(0, i), rest = name.slice(i);
    aliases.push(key(head, rest));
    if (maker.length) aliases.push(key([...maker, ...head], rest));
  }
  return { primary, aliases };
}

function groupWords(name: string) {
  return searchWords(name.replace(/\bflavour/gi, "flavor").replace(/\b(?:total\s+)?0\s*%\s*(?:milkfat)?/gi, "nonfat ")
    .replace(/\bmilk\s+shake\b/gi, "milkshake")
    .replace(/\b(?:nonfat|0%)\s+(?:greek\s+)?(?:strained\s+)?yogurt\b/gi, "nonfat"));
}

/** Same-brand reformulation envelope: collapses old vs current label of the exact same branded product in search (scanning each barcode still uses its own label). */
const sameBrandedProduct = (a: Product, b: Product) => [amountOf(a), amountOf(b)].every((amount) => sameBrandedAt(amount, a, b));
function sameBrandedAt(amt: number, a: Product, b: Product): boolean {
  const la = { per: a.per, nutrients: a.nutrients! };
  const lb = { per: b.per, nutrients: b.nutrients! };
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

/** Rows arrive in descending scan count. Prefer the brand's own representative before checking
 * equivalent generic names. A match for one spelling must still be found under its other spellings. */
function searchGrouper() {
  // Reuse the barcode file's JSON lines. Keeping a parsed copy of every label alive
  // through the end of the build is expensive, and only name collisions need a comparison.
  const named = new Map<string, string[]>(), brands = new Map<string, string[]>(), aliases = new Map<string, string[]>();
  const shownAs = new Map<string, Map<string, string[]>>();
  const add = (map: Map<string, string[]>, key: string, line: string) => {
    const entries = map.getOrInsertComputed(key, () => []);
    if (!entries.includes(line)) entries.push(line);
  };
  const read = (line: string) => JSON.parse(line) as Product;
  return (product: Product, line: string) => {
    const maker = groupWords(product.brand ?? ""), title = groupWords(product.name);
    // A plain equivalent can cover many varieties, e.g. both jasmine and basmati are white rice.
    const brand = maker.join("");
    const name = product.like ? product.like + "|" + title.filter((w) => !maker.includes(w) && !SEARCH_FILLER.has(w)).join(" ") : title.join(" ");
    const keys = brandKeys(product, maker, title);
    const compatible = (one: Product) => sameServing(product, one) && sameBrandedProduct(product, one);
    const hidesNone = (root: string) => !brand || (shownAs.get(root)?.get(brand) ?? []).every((other) => compatible(read(other)));
    const matches = (root: string) => compatible(read(root)) && hidesNone(root);
    let same: string | undefined;
    if (keys.primary) same = brands.get(keys.primary)?.find(matches) ?? aliases.get(keys.primary)?.find(matches);
    for (const key of keys.aliases) {
      if (same) break;
      same = brands.get(key)?.find(matches);
    }
    if (!same) same = named.get(name)?.find((root) => {
      const one = read(root);
      return sameServing(product, one) && [product, one].every((either) =>
        countsTheSame({ per: product.per, nutrients: product.nutrients! }, { per: one.per, nutrients: one.nutrients! }, amountOf(either))) && hidesNone(root);
    });
    const root = same ?? line;
    add(named, name, root);
    if (keys.primary) {
      add(brands, keys.primary, root);
      for (const key of keys.aliases) add(aliases, key, root);
      add(shownAs.getOrInsertComputed(root, () => new Map()), brand, line);
    }
    return same && read(same).barcodes[0];
  };
}

/** What is wrong with a record that its shape doesn't say. */
export function problem({ barcodes, per, nutrients, packages = {}, plain, like, parts = [], source, sourceUrl }: Product): string | undefined {
  const foreign = [plain, like, ...parts.map((part) => part.closest)].find((id) => id && !PLAIN.has(id));
  if (foreign) return `${foreign} is not a plain food`;
  if (plain && like) return "it has both `plain` and `like`";
  if (barcodes.some((id, at) => at && barcodes[at - 1]! >= id)) return "its barcodes aren't sorted";
  const nobodys = barcodes.find((id) => /^\d+$/.test(id) && inStore(id));
  if (nobodys) return `${nobodys} is a store's own code without the store`;
  const other = Object.entries(packages).find(([id, { grams, milliliters, serving, ingredients }]) => !barcodes.includes(id) || !(grams ?? milliliters ?? serving ?? ingredients));
  if (other) return `its package ${other[0]} is none of its barcodes, or has no details`;
  if (source === "label" && !sourceUrl) return "the verified label has no source";
  for (const [id, { serving, size, panel }] of Object.entries(packages)) {
    if ((size && !serving) || (serving && serving.unit !== per.unit && !panel)) return `its package ${id} has a serving that doesn't match the product`;
    if (panel?.source === "label" && !panel.sourceUrl) return `the verified label of ${id} has no source`;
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
  const group = searchGrouper();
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
    const { name, brand, plain, nutrients } = product;
    if (!plain && nutrients?.k === undefined) continue;
    const same = plain ? undefined : group(product, line);

    const title = searchWords(name);
    const maker = searchWords(brand ?? "");
    const market = product.market && marketName(product.market).toLowerCase();
    const tokens = new Set([...title, ...maker, ...(market ? [market] : [])]);
    // Index additional ways to find the package without changing its printed name or
    // giving an abbreviation the same rank as a literal title match.
    const extra = product.shortName ? searchWords(product.shortName).filter((word) => !tokens.has(word)) : [];
    if (product.size?.unit === "slice" && !tokens.has("sliced") && /\b(turkey|ham|roast beef|chicken breast|pastrami|bologna|salami|bread|cheese)\b/i.test(name)
      && !/\b(pizza|cake|pie|sandwich|whole turkey|whole ham)\b/i.test(name)) extra.push("sliced");
    for (const word of extra) tokens.add(word);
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
    const amounts = product.barcodes.map((code) => packageAmount(product, code)).join("|");
    const fields = [product.barcodes.join(","), plain ?? same ?? "", " " + title.join(" "), " " + maker.join(" "), " " + (market ?? ""), scans, amounts];
    if (extra.length) fields.push(" " + extra.join(" "));
    const row = fields.join("\t");
    const bytes = Buffer.byteLength(line) + 1;
    for (const start of starts) {
      const group = prefixes.getOrInsertComputed(start, () => ({ rows: [], labels: [], bytes: 0 }));
      group.rows.push(row);
      // Input is in popularity order. Most searches can answer from this file alone. The tail still has its barcode file.
      if ((!plain || maker.length) && group.bytes + bytes <= 1_000_000) {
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
      const [ids] = row.split("\t");
      const id = ids!.split(",")[0]!;
      const label = barcodes.get(endingOf(id))!.find((line) => line.includes(`"${id}"`) && (JSON.parse(line) as Product).barcodes.includes(id));
      return label ? [label] : [];
    });
    prefixes.set("~" + word, { rows, labels, bytes: 0 });
  }
  const index: SearchIndex = {
    counts: Object.fromEntries([...prefixes].map(([prefix, group]) => [prefix, group.rows.length])),
    partial: [...partial],
    // Keep single unscanned listings so search can distinguish a weak spelling from a wholly unseen one.
    vocabulary: [...vocabulary].filter(([word]) => word.length >= 5).sort((a, b) => b[1] - a[1]),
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

/** Use the upload time of the final directory file. Several releases can share a date. */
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
  const there = await existing(client, `food/${release}/`);
  const send = async (key: string) => client.write(key, await new Response((await local.get(key))!.body as unknown as BodyInit).bytes(), { type: "application/gzip" });
  if (!there.has(indexKey(release))) {
    const missing = keys.filter((key) => !there.has(key));
    console.log(`${missing.length} of ${keys.length} files to upload, and the index`);
    await inParallel(missing, send, 64);
    await send(indexKey(release));
  }
  console.log(`Uploaded ${release}`);
  if (release !== RELEASE) console.log(`Now set RELEASE in server/src/food/database.ts to "${release}" and deploy`);
}

/** An unmerged branch can upload several candidates while production still needs its old
 * release. Keep the rollback version, and leave newer and unfinished uploads alone. */
export function obsoleteReleases(files: Map<string, Date>, deployed: string, previous: string) {
  const complete = newestFirst(files);
  const at = complete.indexOf(deployed);
  if (at < 0 || deployed === previous || !complete.includes(previous)) return [];
  return complete.slice(at + 1).filter((version) => version !== previous).slice(1);
}

async function prune(previous: string) {
  const client = await bucket();
  const files = await existing(client, "food/");
  const old = new Set(obsoleteReleases(files, RELEASE, previous));
  // If removal stops halfway, a later upload must see the release as incomplete.
  const keys = [...files.keys()].filter((key) => old.has(key.split("/")[1]!));
  const { markers = [], contents = [] } = Object.groupBy(keys, (key) =>
    key.endsWith("/index.json.gz") || key.endsWith("/names.tsv.gz") ? "markers" : "contents");
  for (const group of [markers, contents]) await inParallel(group, (key) => client.delete(key), 64);
  console.log(`Removed ${keys.length} files from ${old.size} older releases`);
}

if (import.meta.main) {
  const [command, previous] = process.argv.slice(2);
  if (command === "prune" && previous) await prune(previous);
  else if (command === "upload") await upload();
  else if (!command) await write();
  else {
    console.error("Usage: bun scripts/food-db/release.ts [upload | prune <previous>]");
    process.exit(1);
  }
}
