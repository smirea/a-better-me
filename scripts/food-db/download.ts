#!/usr/bin/env bun
/**
 * Refreshes the Open Food Facts JSONL (.gz) export and newest USDA Branded Foods CSV (.zip) release
 * into `sources/`, reusing unchanged archives and leaving the last good files intact on interruption.
 * Also restores `curation.tsv` from the current release in R2 when missing locally.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, utimesSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { RELEASE } from "../../server/src/food/database";
import { bucket } from "../assets";
import {
  CURATION_FILE, OFF_FILE, OFF_URL, SOURCES_DIR, USDA_DATASETS_URL, USER_AGENT,
  curationKey, isIsoDate, usdaFile,
} from "./lib";

type RemoteHead = { size: number; lastModified?: number; etag?: string };

const USDA_LINK_RE = /href\s*=\s*["']([^"']*FoodData_Central_branded_food_csv_(\d{4}-\d{2}-\d{2})\.zip)["']/gi;
const strongEtag = (etag: string | undefined) => (etag && !etag.startsWith("W/") ? etag : undefined);

/** Picks the newest valid dated USDA Branded Foods CSV release link from the datasets page HTML. */
export function parseLatestUsdaRelease(html: string, pageUrl = USDA_DATASETS_URL): { version: string; url: string } {
  let latest: { version: string; url: string } | undefined;
  for (const [, rawHref, version] of html.matchAll(USDA_LINK_RE)) {
    if (!version || !rawHref || !isIsoDate(version)) continue;
    if (!latest || version > latest.version) latest = { version, url: new URL(rawHref, pageUrl).href };
  }
  if (!latest) throw new Error(`No USDA Branded Foods CSV release link found at ${pageUrl}`);
  return latest;
}

/** True when `dest` already matches `head` (size, plus `mtime >= Last-Modified` for mutable URLs like OFF). */
export function isFresh(dest: string, head: RemoteHead, checkTime: boolean): boolean {
  if (!existsSync(dest)) return false;
  const stat = statSync(dest);
  if (stat.size !== head.size) return false;
  return !checkTime || (head.lastModified !== undefined && stat.mtimeMs >= head.lastModified);
}

/** Identity-keyed `.part` path so a newer remote export never resumes an older partial file. */
export function partPath(dest: string, head: RemoteHead, checkTime: boolean): string {
  const identity = checkTime ? strongEtag(head.etag) ?? head.lastModified : head.size;
  const tag = createHash("sha256").update(String(identity)).digest("hex").slice(0, 12);
  return `${dest}.${tag}.part`;
}

function removeStaleParts(dest: string, keep?: string) {
  const dir = dirname(dest);
  if (!existsSync(dir)) return;
  const base = basename(dest);
  for (const name of readdirSync(dir)) {
    if (name === keep) continue;
    if (name === `${base}.part` || (name.startsWith(`${base}.`) && name.endsWith(".part"))) {
      rmSync(join(dir, name), { force: true });
    }
  }
}

async function headRemote(url: string, label: string): Promise<RemoteHead> {
  const res = await fetch(url, { method: "HEAD", headers: { "user-agent": USER_AGENT } });
  await res.body?.cancel();
  if (!res.ok) throw new Error(`HEAD failed for ${label}: HTTP ${res.status}`);
  const size = Number(res.headers.get("content-length"));
  if (!Number.isSafeInteger(size) || size <= 0) throw new Error(`Missing archive size for ${label}`);
  const parsedTime = Date.parse(res.headers.get("last-modified") ?? "");
  return {
    size,
    lastModified: Number.isFinite(parsedTime) ? parsedTime : undefined,
    etag: res.headers.get("etag") ?? undefined,
  };
}

export async function download(url: string, dest: string, label: string, checkTime: boolean) {
  const head = await headRemote(url, label);
  if (isFresh(dest, head, checkTime)) {
    removeStaleParts(dest);
    console.log(`[skip] ${label} (${(statSync(dest).size / 1e6).toFixed(1)} MB)`);
    return;
  }

  mkdirSync(dirname(dest), { recursive: true });
  const part = partPath(dest, head, checkTime);
  removeStaleParts(dest, basename(part));

  const ifMatch = checkTime ? strongEtag(head.etag) : undefined;
  const condition = ifMatch ? `If-Match: ${ifMatch}` : checkTime && head.lastModified
    ? `If-Unmodified-Since: ${new Date(head.lastModified).toUTCString()}` : undefined;
  if ((checkTime && !condition) || (existsSync(part) && statSync(part).size > head.size)) rmSync(part, { force: true });
  if (!existsSync(part) || statSync(part).size !== head.size) {
    // Omit If-Match on dated USDA URLs: fdc.nal.usda.gov load-balances across nodes with different nginx mtime ETags.
    const args = [
      "curl", "-fSLR", "--retry", "3", "--retry-delay", "5", "-C", "-", "-A", USER_AGENT,
      ...(condition ? ["-H", condition] : []),
      "-o", part, url,
    ];
    const code = await Bun.spawn(args, { stdout: "inherit", stderr: "inherit" }).exited;
    if (code !== 0) throw new Error(`curl failed for ${label}: ${code}`);
  }

  const size = existsSync(part) ? statSync(part).size : 0;
  if (size !== head.size) throw new Error(`${label} incomplete: got ${size} bytes, expected ${head.size}`);
  if (head.lastModified) utimesSync(part, new Date(), new Date(head.lastModified));
  renameSync(part, dest);
  removeStaleParts(dest);
  console.log(`[download] ${label} (${(size / 1e6).toFixed(1)} MB)`);
}

async function downloadUsda() {
  const res = await fetch(USDA_DATASETS_URL, { headers: { "user-agent": USER_AGENT } });
  if (!res.ok) throw new Error(`USDA datasets page failed: HTTP ${res.status}`);
  const { version, url } = parseLatestUsdaRelease(await res.text());
  await download(url, usdaFile(version), `USDA Branded ${version}`, false);
}

async function downloadCuration() {
  if (existsSync(CURATION_FILE)) {
    console.log(`[skip] curation.tsv (${(statSync(CURATION_FILE).size / 1e6).toFixed(1)} MB)`);
    return;
  }
  const key = curationKey(RELEASE);
  const client = await bucket();
  if (!(await client.exists(key))) throw new Error(`Missing ${key} in bucket; cannot restore ${CURATION_FILE}`);
  mkdirSync(dirname(CURATION_FILE), { recursive: true });
  const gz = await client.file(key).bytes();
  const part = `${CURATION_FILE}.part`;
  try {
    await Bun.write(part, Bun.gunzipSync(gz));
    renameSync(part, CURATION_FILE);
  } catch (error) {
    rmSync(part, { force: true });
    throw error;
  }
  console.log(`[download] ${key} (${(statSync(CURATION_FILE).size / 1e6).toFixed(1)} MB)`);
}

if (import.meta.main) {
  mkdirSync(SOURCES_DIR, { recursive: true });
  const results = await Promise.allSettled([
    downloadUsda(),
    download(OFF_URL, OFF_FILE, "Open Food Facts", true),
    downloadCuration(),
  ]);
  const failed = results.flatMap((r) => (r.status === "rejected" ? [r.reason] : []));
  if (failed.length === 1) throw failed[0];
  if (failed.length > 1) throw new AggregateError(failed, failed.map(String).join("; "));
}
