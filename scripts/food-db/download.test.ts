import { afterEach, expect, test } from "bun:test";
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isFresh, parseLatestUsdaRelease, partPath } from "./download";
import { resolveUsdaSource, usdaFile, usdaFolder } from "./lib";

const tempDirs: string[] = [];
const makeTempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), "food-db-download-test-"));
  tempDirs.push(dir);
  return dir;
};

afterEach(() => {
  while (tempDirs.length) rmSync(tempDirs.pop()!, { recursive: true, force: true });
});

test("the latest USDA Branded Foods CSV release is chosen by date, ignoring JSON and invalid dates", () => {
  const html = `
    <a href="/fdc-datasets/FoodData_Central_branded_food_csv_%202019-04-02.zip">Apr 2019</a>
    <a href="/fdc-datasets/FoodData_Central_branded_food_csv_2025-12-18.zip">Dec 2025</a>
    <a href="/fdc-datasets/FoodData_Central_branded_food_json_2027-04-30.zip">Apr 2027 JSON</a>
    <a href="/fdc-datasets/FoodData_Central_branded_food_csv_2027-02-31.zip">Invalid Date</a>
    <a href="/fdc-datasets/FoodData_Central_branded_food_csv_2026-10-29.zip">Oct 2026</a>
    <a href="/fdc-datasets/FoodData_Central_branded_food_csv_2026-04-30.zip">Apr 2026</a>
  `;
  expect(parseLatestUsdaRelease(html)).toEqual({
    version: "2026-10-29",
    url: "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_branded_food_csv_2026-10-29.zip",
  });
  expect(() => parseLatestUsdaRelease("<html><body>none</body></html>")).toThrow();
});

test("a local archive is reused only when its size matches remote, and for mutable exports its timestamp is at least as new", () => {
  const dir = makeTempDir();
  const file = join(dir, "openfoodfacts-products.jsonl.gz");
  writeFileSync(file, "1234567890");
  const t = Date.parse("2026-12-26T05:00:00Z");
  utimesSync(file, new Date(t), new Date(t));

  expect(isFresh(file, { size: 10, lastModified: t }, true)).toBe(true);
  expect(isFresh(file, { size: 10, lastModified: t + 1_000 }, true)).toBe(false);
  expect(isFresh(file, { size: 11, lastModified: t }, true)).toBe(false);
  // Dated USDA releases match by size so load-balanced nodes with different mtimes still reuse the same zip.
  expect(isFresh(file, { size: 10, lastModified: t + 86_400_000 }, false)).toBe(true);
  expect(isFresh(file, { size: 11, lastModified: t }, false)).toBe(false);
});

test("each remote export stages into its own partial file so a new version never resumes an older one", () => {
  const dest = "/tmp/openfoodfacts-products.jsonl.gz";
  const p1 = partPath(dest, { etag: '"v1"', size: 100 }, true);
  const p2 = partPath(dest, { etag: '"v2"', size: 100 }, true);
  expect(p1).not.toBe(p2);
  expect(p1).toBe(partPath(dest, { etag: '"v1"', size: 100 }, true));
  // Load-balanced USDA nodes with different ETags for the same dated zip size share one resumable `.part`.
  const u1 = partPath("/tmp/usda.zip", { etag: '"node-a"', size: 451954262 }, false);
  const u2 = partPath("/tmp/usda.zip", { etag: '"node-b"', size: 451954262 }, false);
  expect(u1).toBe(u2);
});

test("ingestion resolves the newest completed USDA archive and ignores partial downloads", () => {
  const dir = makeTempDir();
  expect(() => resolveUsdaSource(dir)).toThrow(/No USDA Branded Foods archive/);

  writeFileSync(usdaFile("2026-04-30", dir), "older");
  writeFileSync(usdaFile("2026-10-29", dir), "current");
  writeFileSync(`${usdaFile("2027-04-30", dir)}.deadbeef.part`, "in-flight");

  expect(resolveUsdaSource(dir)).toEqual({
    version: "2026-10-29",
    file: usdaFile("2026-10-29", dir),
    folder: usdaFolder("2026-10-29"),
  });
});
