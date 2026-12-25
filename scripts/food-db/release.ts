/**
 * Our own food database as the server reads it (`server/src/food/database.ts`), from `out/products.ndjson`:
 *
 *   bun scripts/food-db/release.ts          write the release for local servers
 *   bun scripts/food-db/release.ts upload   write it, then put it in the bucket, and delete the releases before the last
 *
 * A release is never changed, so running either again does nothing new. A record the server could not read, or a food
 * that isn't in the plain list, stops it before anything is written.
 */
import { createHash } from "node:crypto";
import { statSync } from "node:fs";
import { join } from "node:path";
import { FOOD_DIR, FOOD_RELEASES } from "../../server/src/data-file";
import { barcodesKey, endingOf, namesKey, namesLine, Product, RELEASE } from "../../server/src/food/database";
import { inStore, nameKey, PLAIN } from "../../server/src/food/find";
import { contradiction, unexplained } from "../../server/src/food/label";
import { localBucket } from "../../server/src/local-bucket";
import { bucket, existing, inParallel } from "../assets";

/** How far apart two servings that count the same can be: by an amount, or by a share of the larger. */
const SAME: Record<string, [amount: number, share: number]> = {
  k: [15, 0.1], p: [2, 0.1], f: [2, 0.1], c: [2, 0.1], "269": [3, 0.15], "291": [3, 0.15], "606": [1.5, 0.2], "307": [100, 0.25],
};

/**
 * Whether a serving of `one` counts the same as that much of `other`, but for what rounding explains and as far as both have
 * numbers. A spoonful tells too little, so one under 15 g is compared by 100 g.
 */
function countsTheSame({ per, serving, nutrients = {} }: Product, other: Product): boolean {
  if (per.unit !== other.per.unit) return false;
  const servings = (serving?.unit === per.unit && serving.quantity >= 15 ? serving.quantity : 100) / per.quantity;
  return unexplained({ per, nutrients }, other.nutrients ?? {}, per.quantity / other.per.quantity).every(({ nutrient, label, food }) => {
    const [amount, share] = SAME[nutrient]!;
    return Math.abs(label - food) * servings <= Math.max(amount, share * Math.max(label, food) * servings) + 1e-6;
  });
}

/** What is wrong with a record that its shape doesn't say. */
function problem({ barcodes, per, nutrients, packages = {}, plain, like, parts = [] }: Product): string | undefined {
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

/** The files of a release: the names, and the products by the last four digits of their barcodes. */
export function pack(lines: Iterable<string>): { names: string; barcodes: Map<string, string[]> } {
  const names: string[] = [];
  const barcodes = new Map<string, string[]>();
  const seen = new Set<string>();
  const wrong: string[] = [];
  /** The most scanned products of each name, no two of which count the same. */
  const kept = new Map<string, Product[]>();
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
    const { name, brand, plain } = product;
    if (!scans || (!plain && product.nutrients?.k === undefined)) continue;
    const key = nameKey(name, null);
    const alike = kept.get(key) ?? [];
    const same = plain ? undefined : alike.find((one) => countsTheSame(product, one));
    if (!plain && !same) kept.set(key, [...alike, product]);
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
  const { release, local, keys } = await write();
  const client = await bucket();
  const there = await existing(client, "food/");
  const send = async (key: string) => client.write(key, await new Response((await local.get(key))!.body as unknown as BodyInit).bytes(), { type: "application/gzip" });
  if (!there.has(namesKey(release))) {
    const missing = keys.filter((key) => !there.has(key));
    console.log(`${missing.length} of ${keys.length} files to upload, and the names`);
    await inParallel(missing, send, 64);
    await send(namesKey(release));
  }
  // The server reads `RELEASE` until the deploy that names the new one, so that is the one before.
  const releases = [...new Set([...there].map((key) => key.split("/")[1]!))].toSorted().toReversed();
  const kept = [...new Set([release, RELEASE, ...releases])].slice(0, 2);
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
