#!/usr/bin/env bun
/** Downloads Open Food Facts CSV (.gz) and USDA FoodData Central Branded Foods CSV (.zip) once. */
import { existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { OFF_FILE, OFF_URL, SOURCES_DIR, USDA_FILE, USDA_URL, USER_AGENT } from "./lib";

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

if (import.meta.main) {
  mkdirSync(SOURCES_DIR, { recursive: true });
  await Promise.all([download(USDA_URL, USDA_FILE, "USDA Branded"), download(OFF_URL, OFF_FILE, "Open Food Facts")]);
}
