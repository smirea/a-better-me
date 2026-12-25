#!/usr/bin/env bun
/**
 * Downloads the whole published datasets once into `/Users/stefan/code/a-better-me/.data/food-db/sources/`.
 * Uses a generic User-Agent and atomic `.part` -> final renames.
 */
import { existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { OFF_FILE, OFF_URL, SOURCES_DIR, USDA_BRANDED_FILE, USDA_BRANDED_URL, USER_AGENT } from "./config";

async function download(url: string, dest: string, label: string) {
  if (existsSync(dest)) {
    const sizeMB = (statSync(dest).size / 1e6).toFixed(1);
    console.log(`[skip] ${label}: already exists at ${dest} (${sizeMB} MB)`);
    return;
  }
  const part = `${dest}.part`;
  console.log(`[download] ${label} -> ${dest}`);
  const proc = Bun.spawn(
    ["curl", "-fSL", "--retry", "3", "--retry-delay", "5", "-C", "-", "-A", USER_AGENT, "-o", part, url],
    { stdout: "inherit", stderr: "inherit" },
  );
  const code = await proc.exited;
  if (code !== 0) throw new Error(`curl failed for ${label} with exit ${code}`);
  renameSync(part, dest);
  const sizeMB = (statSync(dest).size / 1e6).toFixed(1);
  console.log(`[done] ${label}: ${sizeMB} MB`);
}

if (import.meta.main) {
  mkdirSync(SOURCES_DIR, { recursive: true });
  await Promise.all([
    download(USDA_BRANDED_URL, USDA_BRANDED_FILE, "USDA Branded Foods CSV zip"),
    download(OFF_URL, OFF_FILE, "Open Food Facts CSV gz"),
  ]);
}
