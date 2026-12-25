#!/usr/bin/env bun
/** Downloads Open Food Facts CSV (.gz), USDA Branded Foods CSV (.zip), and the current release's curation.tsv once. */
import { existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { RELEASE } from "../../server/src/food/database";
import { bucket } from "../assets";
import { CURATION_FILE, OFF_FILE, OFF_URL, SOURCES_DIR, USDA_FILE, USDA_URL, USER_AGENT, curationKey } from "./lib";

async function download(url: string, dest: string, label: string) {
  if (existsSync(dest)) {
    console.log(`[skip] ${label} (${(statSync(dest).size / 1e6).toFixed(1)} MB)`);
    return;
  }
  const part = `${dest}.part`;
  const proc = Bun.spawn(["curl", "-fSL", "--retry", "3", "--retry-delay", "5", "-C", "-", "-A", USER_AGENT, "-o", part, url], {
    stdout: "inherit",
    stderr: "inherit",
  });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`curl failed for ${label}: ${code}`);
  renameSync(part, dest);
}

async function downloadCuration() {
  if (existsSync(CURATION_FILE)) {
    console.log(`[skip] curation.tsv (${(statSync(CURATION_FILE).size / 1e6).toFixed(1)} MB)`);
    return;
  }
  const key = curationKey(RELEASE);
  const client = await bucket();
  if (!(await client.exists(key))) throw new Error(`Missing ${key} in bucket; cannot restore ${CURATION_FILE}`);
  const gz = await client.file(key).bytes();
  const part = `${CURATION_FILE}.part`;
  await Bun.write(part, Bun.gunzipSync(gz));
  renameSync(part, CURATION_FILE);
  console.log(`[download] ${key} (${(statSync(CURATION_FILE).size / 1e6).toFixed(1)} MB)`);
}

if (import.meta.main) {
  mkdirSync(SOURCES_DIR, { recursive: true });
  await Promise.all([
    download(USDA_URL, USDA_FILE, "USDA Branded"),
    download(OFF_URL, OFF_FILE, "Open Food Facts"),
    downloadCuration(),
  ]);
}
