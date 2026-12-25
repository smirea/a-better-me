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
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { FOOD_DIR, FOOD_RELEASES } from "../../server/src/data-file";
import { barcodesKey, endingOf, namesKey, namesLine, Product, RELEASE } from "../../server/src/food/database";
import { inStore, nameKey, PLAIN } from "../../server/src/food/find";
import { contradiction, type Label } from "../../server/src/food/label";
import { stems, words } from "../../server/src/food/words";
import { localBucket } from "../../server/src/local-bucket";
import { bucket, existing, inParallel } from "../assets";
import { CURATION_FILE, curationKey, labelInGrams } from "./lib";

/**
 * How far apart two amounts that count the same can be: by this much, or by a share of the larger. Labels round to a gram, get
 * carbs by subtracting the rest, and one strawberry is sweeter than another, so what matters less may differ by more.
 */
const SAME: Record<string, [amount: number, share: number]> = {
  k: [15, 0.1], p: [2.5, 0.1], f: [2.5, 0.1], c: [3, 0.1], "269": [5, 0.25], "291": [4, 0.25], "606": [2, 0.25], "307": [150, 0.3],
};

/** Whether so much of two foods, in g or mL, counts the same. What either has no number for says nothing. */
export function countsTheSame(one: Label, other: Label, amount: number): boolean {
  return (
    one.per.unit === other.per.unit &&
    Object.entries(SAME).every(([id, [least, share]]) => {
      const [a, b] = [one, other].map(({ per, nutrients }) => (nutrients[id] === undefined ? undefined : (nutrients[id] * amount) / per.quantity));
      return a === undefined || b === undefined || Math.abs(a - b) <= Math.max(least, share * Math.max(a, b)) + 1e-6;
    })
  );
}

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
function sameBrandedProduct(a: Product, b: Product): boolean {
  const amt = Math.min(amountOf(a), amountOf(b));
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
  return near("k", 25, 0.2) && near("p", 3, 0.25) && near("f", 3, 0.25) && (near("c", 6, 0.3) || nearNetC);
}

/** What is wrong with a record that its shape doesn't say. */
export function problem({ barcodes, per, nutrients, packages = {}, plain, like, parts = [] }: Product): string | undefined {
  const foreign = [plain, like, ...parts.map((part) => part.closest)].find((id) => id && !PLAIN.has(id));
  if (foreign) return `${foreign} is not a plain food`;
  if (plain && like) return "it has both `plain` and `like`";
  if (barcodes.some((id, at) => at && barcodes[at - 1]! >= id)) return "its barcodes aren't sorted";
  const nobodys = barcodes.find((id) => /^\d+$/.test(id) && inStore(id));
  if (nobodys) return `${nobodys} is a store's own code without the store`;
  const other = Object.entries(packages).find(([id, { grams, milliliters }]) => !barcodes.includes(id) || !(grams ?? milliliters));
  if (other) return `its package ${other[0]} is none of its barcodes, or has no weight`;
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

/** The files of a release: the names, and the products by the last four digits of their barcodes. */
export function pack(lines: Iterable<string>): { names: string; barcodes: Map<string, string[]> } {
  const names: string[] = [];
  const barcodes = new Map<string, string[]>();
  const seen = new Set<string>();
  const wrong: string[] = [];
  /** The most scanned products of each name, or of each plain food they are called, no two of which count the same. */
  const kept = new Map<string, Product[]>();
  /** The most scanned products of each brand+canonical name, so old vs current labels don't clutter search. */
  const keptBrand = new Map<string, Product[]>();
  /** The same products by their `subBrandKeys`, which only match another's own brand. */
  const keptSubBrand = new Map<string, Product[]>();
  let last = Infinity;
  for (const line of lines) {
    const parsed = Product.safeParse(JSON.parse(line));
    const product = parsed.data;
    const { scans = 0 } = product ?? {};
    const why = !product
      ? parsed.error!.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join(", ")
      : scans > last
        ? "it was scanned more than the one before it"
        : (problem(product) ?? (product.barcodes.some((id) => seen.has(id)) ? "another record has its barcode" : undefined));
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
    if (!scans || (!plain && nutrients?.k === undefined)) continue;
    let same: Product | undefined;
    if (!plain) {
      const key = like ?? nameKey(name, null);
      const alike = kept.get(key) ?? [];
      same = alike.find((one) => countsTheSame({ per, nutrients: nutrients! }, { per: one.per, nutrients: one.nutrients! }, amountOf(product)));
      if (!same && brand) {
        const bk = brandSearchKey(brand, name);
        const sub = subBrandKeys(name);
        const bAlike = [keptBrand, keptSubBrand].flatMap((by) => by.get(bk) ?? []).concat(sub.flatMap((key) => keptBrand.get(key) ?? []));
        same = bAlike.find((one) => sameBrandedProduct(product, one));
        if (!same) {
          keptBrand.set(bk, [...(keptBrand.get(bk) ?? []), product]);
          for (const key of sub) keptSubBrand.set(key, [...(keptSubBrand.get(key) ?? []), product]);
        }
      }
      if (!same) kept.set(key, [...alike, product]);
    }
    names.push(namesLine(product.barcodes[0]!, plain ?? same?.barcodes[0] ?? "", name, brand));
  }
  if (wrong.length) throw new Error(`${wrong.length} records break the contract, such as:\n${wrong.slice(0, 20).join("\n")}`);
  return { names: names.join("\n"), barcodes };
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
  const { names, barcodes } = pack(linesOf(await Bun.file(products).bytes()));
  const endings = Array.from({ length: 10_000 }, (_, number) => String(number).padStart(4, "0"));
  const files = endings.map((ending) => ({ ending, text: (barcodes.get(ending) ?? []).join("\n") }));
  const hash = createHash("sha256").update(names);
  for (const { ending, text } of files) hash.update(`\n${ending}\n`).update(text);
  const release = `${statSync(products).mtime.toISOString().slice(0, 10)}-${hash.digest("hex").slice(0, 8)}`;
  const local = localBucket(FOOD_RELEASES);
  const put = (key: string, text: string) => local.put(key, Bun.gzipSync(text));
  // The names go last here and in the bucket, so a release that has them is whole.
  if (!(await local.head(namesKey(release)))) {
    await inParallel(files, ({ ending, text }) => put(barcodesKey(release, ending), text));
    await put(namesKey(release), names);
  }
  console.log(`Release ${release} is in ${FOOD_RELEASES}`);
  return { release, local, keys: endings.map((ending) => barcodesKey(release, ending)) };
}

async function upload() {
  if (!existsSync(CURATION_FILE)) throw new Error(`Missing ${CURATION_FILE}; cannot upload release without its curation`);
  const { release, local, keys } = await write();
  const client = await bucket();
  const there = await existing(client, "food/");
  const send = async (key: string) => client.write(key, await new Response((await local.get(key))!.body as unknown as BodyInit).bytes(), { type: "application/gzip" });
  if (!there.has(namesKey(release))) {
    const missing = keys.filter((key) => !there.has(key));
    console.log(`${missing.length} of ${keys.length} files to upload, curation, and the names`);
    await inParallel(missing, send, 64);
    const curKey = curationKey(release);
    if (!there.has(curKey)) await client.write(curKey, Bun.gzipSync(await Bun.file(CURATION_FILE).bytes()), { type: "application/gzip" });
    await send(namesKey(release));
  }
  // The server reads one of the older ones until the deploy that names the new one: `RELEASE`, or in a checkout that is
  // behind, the newest. One without its names never got whole.
  const whole = [...new Set([...there].map((key) => key.split("/")[1]!))].filter((one) => there.has(namesKey(one))).toSorted().toReversed();
  const kept = [...new Set([release, RELEASE, ...whole])].slice(0, 3);
  const old = [...there].filter((key) => !kept.includes(key.split("/")[1]!));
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
