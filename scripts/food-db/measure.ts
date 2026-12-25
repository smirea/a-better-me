#!/usr/bin/env bun
/**
 * Stage 1E: Measures output sizes for:
 * 1. Full `products.ndjson` (plain, gzip, zstd)
 * 2. Minimal scan+search `products-minimal.ndjson` (plain, gzip, zstd)
 * 3. Phone name index across 3 coverage tiers (all non-plain, evidenced, scanned) as TSV, SQLite, gzip, and zstd,
 *    plus in-memory prefix-search benchmark.
 */
import { Database } from "bun:sqlite";
import { rmSync, statSync } from "node:fs";
import { join } from "node:path";
import type { ProductRecord } from "./build";
import { OUT_DIR, PRODUCTS_JSON, PRODUCTS_JSON_GZ, PRODUCTS_JSON_ZST, STAGE_DIR, WORK_DB } from "./config";

const MINIMAL_JSON = join(OUT_DIR, "products-minimal.ndjson");
const MINIMAL_GZ = join(OUT_DIR, "products-minimal.ndjson.gz");
const MINIMAL_ZST = join(OUT_DIR, "products-minimal.ndjson.zst");
const SIZES_REPORT = join(OUT_DIR, "sizes.json");

async function compress(src: string, gzDst: string, zstDst: string) {
  const [p1, p2] = [
    Bun.spawn(["sh", "-c", `gzip -6 -c "${src}" > "${gzDst}"`], { stderr: "inherit" }),
    Bun.spawn(["zstd", "-q", "-f", "-9", src, "-o", zstDst], { stderr: "inherit" }),
  ];
  const [c1, c2] = await Promise.all([p1.exited, p2.exited]);
  if (c1 !== 0 || c2 !== 0) throw new Error(`compression failed: gz=${c1}, zst=${c2}`);
}

const mb = (bytes: number) => Number((bytes / 1e6).toFixed(2));

async function buildNameIndex(
  rows: { id: string; brand: string; name: string; scans: number; unit: string; serv: number | null; k: number | null; p: number | null; f: number | null; c: number | null }[],
  prefix: string,
) {
  const tsvPath = join(STAGE_DIR, `${prefix}.tsv`);
  const tsvGz = `${tsvPath}.gz`;
  const tsvZst = `${tsvPath}.zst`;
  const sqPath = join(STAGE_DIR, `${prefix}.sqlite`);
  const sqGz = `${sqPath}.gz`;
  const sqZst = `${sqPath}.zst`;

  const w = Bun.file(tsvPath).writer();
  for (const r of rows) {
    w.write(
      `${r.id}\t${r.brand}\t${r.name}\t${r.scans}\t${r.unit}\t${r.serv ?? ""}\t${r.k ?? ""}\t${r.p ?? ""}\t${r.f ?? ""}\t${r.c ?? ""}\n`,
    );
  }
  await w.end();
  await compress(tsvPath, tsvGz, tsvZst);

  rmSync(sqPath, { force: true });
  const sq = new Database(sqPath, { create: true });
  sq.run("PRAGMA journal_mode = OFF");
  sq.run("PRAGMA synchronous = OFF");
  sq.run(`
    CREATE TABLE idx (
      id TEXT PRIMARY KEY,
      brand TEXT,
      name TEXT NOT NULL,
      scans INTEGER NOT NULL,
      unit TEXT NOT NULL,
      serv REAL,
      k REAL,
      p REAL,
      f REAL,
      c REAL
    ) WITHOUT ROWID
  `);
  const ins = sq.prepare("INSERT INTO idx VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  sq.transaction(() => {
    for (const r of rows) {
      ins.run(r.id, r.brand || null, r.name, r.scans, r.unit, r.serv, r.k, r.p, r.f, r.c);
    }
  })();
  sq.run("VACUUM");
  sq.close();
  await compress(sqPath, sqGz, sqZst);

  // Measure in-memory prefix scan time (lowercase name+brand string array)
  const hay = rows.map((r) => `${r.name} ${r.brand}`.toLowerCase());
  const t0 = performance.now();
  let hits = 0;
  for (let i = 0; i < hay.length; i++) {
    const s = hay[i]!;
    if (s.includes("greek") && s.includes("yogurt")) hits++;
  }
  const scanMs = Number((performance.now() - t0).toFixed(2));

  const res = {
    rows: rows.length,
    tsvMB: mb(statSync(tsvPath).size),
    tsvGzMB: mb(statSync(tsvGz).size),
    tsvZstMB: mb(statSync(tsvZst).size),
    sqliteMB: mb(statSync(sqPath).size),
    sqliteGzMB: mb(statSync(sqGz).size),
    sqliteZstMB: mb(statSync(sqZst).size),
    inMemoryScanMs: scanMs,
    sampleHits: hits,
  };

  // Clean up stage index files once measured
  for (const f of [tsvPath, tsvGz, tsvZst, sqPath, sqGz, sqZst]) rmSync(f, { force: true });
  return res;
}

async function main() {
  const t0 = performance.now();
  const db = new Database(WORK_DB, { readonly: true });

  const plainByProd = new Map<string, string>(
    (db.query("SELECT product_id, plain_id FROM plain_matches").all() as { product_id: string; plain_id: string }[]).map((r) => [r.product_id, r.plain_id]),
  );

  console.log("[measure] Compressing full products.ndjson...");
  await compress(PRODUCTS_JSON, PRODUCTS_JSON_GZ, PRODUCTS_JSON_ZST);

  console.log("[measure] Writing minimal scan+search products-minimal.ndjson...");
  const minWriter = Bun.file(MINIMAL_JSON).writer();
  const allSearchRows: Parameters<typeof buildNameIndex>[0] = [];
  const evidencedRows: Parameters<typeof buildNameIndex>[0] = [];
  const scannedRows: Parameters<typeof buildNameIndex>[0] = [];
  const scanned2Rows: Parameters<typeof buildNameIndex>[0] = [];

  for (const r of db.query("SELECT json FROM products").iterate() as Iterable<{ json: string }>) {
    const p = JSON.parse(r.json) as ProductRecord;
    const plainId = plainByProd.get(p.id);
    const nonEmptyPkgs: Record<string, number> = {};
    for (const [bc, info] of Object.entries(p.packages)) {
      const w = info.grams ?? info.milliliters;
      if (w) nonEmptyPkgs[bc] = w;
    }

    // Minimal object holding everything a barcode scan or search needs
    const minimal: Record<string, unknown> = {
      id: p.id,
      ...(p.barcodes.length > 1 ? { barcodes: p.barcodes } : {}),
      ...(p.storeUnknown ? { storeUnknown: true } : {}),
      ...(p.brand ? { brand: p.brand } : {}),
      name: p.name,
      ...(plainId ? { plainId } : {}),
      per: p.per.unit,
      ...(p.serving ? { serving: p.serving.text ? [p.serving.quantity, p.serving.text] : p.serving.quantity } : {}),
      ...(!plainId && Object.keys(p.nutrients).length ? { nutrients: p.nutrients } : {}),
      ...(Object.keys(nonEmptyPkgs).length ? { packages: nonEmptyPkgs } : {}),
      ...(p.evidence.scans ? { scans: p.evidence.scans } : {}),
    };
    minWriter.write(JSON.stringify(minimal) + "\n");

    // Name index excludes plain-matched products (plain foods are already in the 583-row bundled catalog)
    // and excludes rows without calories (can't show macros in search)
    if (!plainId && p.nutrients.k !== undefined) {
      const row = {
        id: p.id,
        brand: p.brand ?? "",
        name: p.name,
        scans: p.evidence.scans,
        unit: p.per.unit,
        serv: p.serving?.quantity ?? null,
        k: Math.round(p.nutrients.k),
        p: p.nutrients.p !== undefined ? Math.round(p.nutrients.p * 10) / 10 : null,
        f: p.nutrients.f !== undefined ? Math.round(p.nutrients.f * 10) / 10 : null,
        c: p.nutrients.c !== undefined ? Math.round(p.nutrients.c * 10) / 10 : null,
      };
      allSearchRows.push(row);
      if (p.evidence.scans > 0 || p.evidence.hasImage) evidencedRows.push(row);
      if (p.evidence.scans >= 1) scannedRows.push(row);
      if (p.evidence.scans >= 2) scanned2Rows.push(row);
    }
  }
  await minWriter.end();

  console.log("[measure] Compressing products-minimal.ndjson...");
  await compress(MINIMAL_JSON, MINIMAL_GZ, MINIMAL_ZST);

  console.log("[measure] Building & measuring phone name index tiers...");
  const [idxAll, idxEvidenced, idxScanned1, idxScanned2] = await Promise.all([
    buildNameIndex(allSearchRows, "idx-all"),
    buildNameIndex(evidencedRows, "idx-evidenced"),
    buildNameIndex(scannedRows, "idx-scanned1"),
    buildNameIndex(scanned2Rows, "idx-scanned2"),
  ]);

  const report = {
    fullProducts: {
      ndjsonMB: mb(statSync(PRODUCTS_JSON).size),
      gzipMB: mb(statSync(PRODUCTS_JSON_GZ).size),
      zstdMB: mb(statSync(PRODUCTS_JSON_ZST).size),
    },
    minimalScanAndSearch: {
      ndjsonMB: mb(statSync(MINIMAL_JSON).size),
      gzipMB: mb(statSync(MINIMAL_GZ).size),
      zstdMB: mb(statSync(MINIMAL_ZST).size),
    },
    phoneNameIndex: {
      allNonPlainWithCalories: idxAll,
      withScanOrPhoto: idxEvidenced,
      withAtLeast1Scan: idxScanned1,
      withAtLeast2Scans: idxScanned2,
    },
  };

  await Bun.write(SIZES_REPORT, JSON.stringify(report, null, 2));
  db.close();
  console.log(`[measure] Done in ${((performance.now() - t0) / 1000).toFixed(1)}s:`);
  console.log(JSON.stringify(report, null, 2));
}

if (import.meta.main) await main();
