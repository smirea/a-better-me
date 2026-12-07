import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bucket, trackedVersion } from "../../scripts/assets";
import type { Manifest } from "../../server/src/assets";
import { groupsOf } from "../src/catalog";
import type { Muscle } from "../src/muscles";
import { catalogSlugMap, EXERCISE_IMAGES_DIR, loadAppCatalog, MOTION_ROOT, REPO_ROOT } from "./catalog-io";

export type MotionSource = "local" | "r2";

export interface SourceInfo {
  available: boolean;
  updatedAt: number | null;
  version: string | null;
  repCount: number;
  dirty?: boolean;
  building?: boolean;
  error?: string | null;
}

export interface SourcesPayload {
  defaultSource: MotionSource;
  local: SourceInfo;
  r2: SourceInfo;
}

export interface R2CatalogEntry {
  id: string;
  catalogId: string;
  name: string;
  alternativeNames: string[];
  category: string;
  movementPattern: string;
  primaryMuscles: Muscle[];
  secondaryMuscles: Muscle[];
  stretchedMuscles: Muscle[];
  equipmentLabel: string;
  images: string[];
  revision: string;
}

const R2_CACHE_DIR = join(MOTION_ROOT, ".cache", "r2");
const MANIFEST_CACHE_DIR = join(R2_CACHE_DIR, "manifests");
const BLOB_CACHE_DIR = join(R2_CACHE_DIR, "blobs");
const REP_PATH = /^ExerciseMotion\/reps\/([^/]+)\.bin$/;
const MANIFEST_KEY = /^manifests\/([^/]+)\.json$/;

export function pickDefaultSource(
  localUpdatedAt: number | null,
  r2: { available: boolean; updatedAt: number | null },
): MotionSource {
  if (!r2.available || r2.updatedAt === null) return "local";
  if (localUpdatedAt === null) return "r2";
  return r2.updatedAt > localUpdatedAt ? "r2" : "local";
}

function runGit(args: string[]): string | null {
  const proc = Bun.spawnSync(["git", ...args], { cwd: REPO_ROOT, stdout: "pipe", stderr: "pipe" });
  if (proc.exitCode !== 0) return null;
  return new TextDecoder().decode(proc.stdout);
}

/**
 * Local freshness combines the newest git commit touching `exercise-motion/` or exported iOS motion assets with the
 * newest mtime of any dirty/untracked files in those paths, so a fresh checkout or library rebuild never masquerades
 * as newer than a more recent R2 upload.
 */
export function localFreshness(): { updatedAt: number | null; version: string | null; dirty: boolean } {
  const trackedPaths = [
    "exercise-motion/src",
    "exercise-motion/models",
    "exercise-motion/viewer/assets",
    "app-ios/Assets/ExerciseMotion",
    "app-ios/Config/Assets.xcconfig",
  ];
  const commitRaw = runGit(["log", "-1", "--format=%ct", "--", ...trackedPaths])?.trim();
  const commitSec = commitRaw ? Number(commitRaw) : Number.NaN;
  let updatedAt = Number.isFinite(commitSec) && commitSec > 0 ? commitSec * 1000 : 0;

  const statusRaw = runGit(["status", "--porcelain", "-z", "-uall", "--", ...trackedPaths]) ?? "";
  let dirty = false;
  const entries = statusRaw.split("\0").filter(Boolean);
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const code = entry.slice(0, 2);
    const rel = entry.slice(3);
    if (code.startsWith("R") || code.startsWith("C")) i++;
    if (!rel || rel.startsWith("exercise-motion/.cache/") || rel.startsWith("exercise-motion/dist/")) continue;
    dirty = true;
    const full = join(REPO_ROOT, rel);
    if (existsSync(full)) {
      const mtime = statSync(full).mtimeMs;
      if (mtime > updatedAt) updatedAt = mtime;
    }
  }

  return {
    updatedAt: updatedAt > 0 ? Math.round(updatedAt) : null,
    version: trackedVersion(),
    dirty,
  };
}

interface PackLocation {
  sha256: string;
  offset: number;
  size: number;
}

export class R2AssetSource {
  private clientPromise: Promise<Bun.S3Client> | null = null;
  private refreshPromise: Promise<void> | null = null;
  private manifest: Manifest | null = null;
  private fileMap = new Map<string, PackLocation>();
  private inFlightPacks = new Map<string, Promise<Uint8Array>>();
  private memPacks = new Map<string, Uint8Array>();
  private catalogList: R2CatalogEntry[] = [];

  status: SourceInfo = {
    available: false,
    updatedAt: null,
    version: null,
    repCount: 0,
    error: "Not loaded yet",
  };

  get catalog(): R2CatalogEntry[] {
    return this.catalogList;
  }

  private getClient(): Promise<Bun.S3Client> {
    this.clientPromise ??= bucket().catch((err) => {
      this.clientPromise = null;
      throw err;
    });
    return this.clientPromise;
  }

  async refresh(force = false): Promise<SourceInfo> {
    if (this.refreshPromise && !force) {
      await this.refreshPromise;
      return this.status;
    }
    const run = (async () => {
      try {
        const client = await this.getClient();
        let latest: { key: string; version: string; updatedAt: number } | null = null;
        let continuationToken: string | undefined;
        do {
          const page = await client.list({ prefix: "manifests/", continuationToken });
          for (const obj of page.contents ?? []) {
            const match = MANIFEST_KEY.exec(obj.key);
            if (!match) continue;
            const parsed = obj.lastModified ? Date.parse(obj.lastModified) : 0;
            const updatedAt = Number.isFinite(parsed) ? parsed : 0;
            if (!latest || updatedAt > latest.updatedAt) {
              latest = { key: obj.key, version: match[1], updatedAt };
            }
          }
          continuationToken = page.isTruncated ? page.nextContinuationToken : undefined;
        } while (continuationToken);

        if (!latest) {
          this.status = {
            available: false,
            updatedAt: null,
            version: null,
            repCount: 0,
            error: "No asset manifests found in R2 bucket a-better-me-assets",
          };
          return;
        }

        if (this.manifest?.version !== latest.version) {
          const manifest = await this.loadManifest(client, latest.version);
          this.indexManifest(manifest);
        }

        this.status = {
          available: true,
          updatedAt: latest.updatedAt || null,
          version: latest.version,
          repCount: this.catalogList.length,
          error: null,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        this.status = {
          available: false,
          updatedAt: null,
          version: null,
          repCount: 0,
          error: message,
        };
      }
    })();

    this.refreshPromise = run;
    await run;
    return this.status;
  }

  private async loadManifest(client: Bun.S3Client, version: string): Promise<Manifest> {
    const cachedPath = join(MANIFEST_CACHE_DIR, `${version}.json`);
    if (existsSync(cachedPath)) {
      return JSON.parse(readFileSync(cachedPath, "utf8")) as Manifest;
    }
    const bytes = await client.file(`manifests/${version}.json`).bytes();
    mkdirSync(MANIFEST_CACHE_DIR, { recursive: true });
    const tmp = `${cachedPath}.${process.pid}.tmp`;
    writeFileSync(tmp, bytes);
    renameSync(tmp, cachedPath);
    return JSON.parse(new TextDecoder().decode(bytes)) as Manifest;
  }

  private indexManifest(manifest: Manifest) {
    this.manifest = manifest;
    const map = new Map<string, PackLocation>();
    const repIds: string[] = [];
    for (const pack of manifest.packs) {
      for (const file of pack.files) {
        map.set(file.path, { sha256: pack.sha256, offset: file.offset, size: file.size });
        const rep = REP_PATH.exec(file.path);
        if (rep) repIds.push(rep[1]);
      }
    }
    this.fileMap = map;

    const appCatalog = loadAppCatalog();
    const byCatalogId = new Map(appCatalog.map((entry) => [entry.id, entry]));
    const slugs = catalogSlugMap();
    const entries: R2CatalogEntry[] = [];
    for (const catalogId of repIds) {
      const entry = byCatalogId.get(catalogId);
      const id = slugs.get(catalogId) ?? catalogId;
      const images = (entry?.images ?? []).flatMap((stem) => {
        const r2Path = `ExerciseImages/${stem}.webp`;
        if (map.has(r2Path)) return [`/r2/file/${r2Path}`];
        if (existsSync(join(EXERCISE_IMAGES_DIR, `${stem}.webp`))) return [`/exercise-images/${stem}.webp`];
        return [];
      });
      entries.push({
        id,
        catalogId,
        name: entry?.name ?? catalogId,
        alternativeNames: entry?.alternativeNames ?? [],
        category: entry?.category ?? "other",
        movementPattern: entry?.movementPatterns[0] ?? "",
        primaryMuscles: entry?.primaryMuscles ?? [],
        secondaryMuscles: entry?.secondaryMuscles ?? [],
        stretchedMuscles: groupsOf(entry?.selection?.stretchedMuscles ?? []),
        equipmentLabel: entry
          ? [...entry.resistanceEquipment, ...entry.supportEquipment].filter(Boolean).join(" · ")
          : "",
        images,
        revision: manifest.version,
      });
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    this.catalogList = entries;
  }

  private async loadPack(sha256: string): Promise<Uint8Array> {
    const inMem = this.memPacks.get(sha256);
    if (inMem) return inMem;

    const diskPath = join(BLOB_CACHE_DIR, sha256);
    if (existsSync(diskPath)) {
      const data = new Uint8Array(readFileSync(diskPath));
      this.rememberPack(sha256, data);
      return data;
    }

    const pending = this.inFlightPacks.get(sha256);
    if (pending) return pending;

    const fetchPack = (async () => {
      const client = await this.getClient();
      const data = new Uint8Array(await client.file(`blobs/${sha256}`).bytes());
      mkdirSync(BLOB_CACHE_DIR, { recursive: true });
      const tmp = `${diskPath}.${process.pid}.tmp`;
      writeFileSync(tmp, data);
      renameSync(tmp, diskPath);
      this.rememberPack(sha256, data);
      return data;
    })().finally(() => {
      this.inFlightPacks.delete(sha256);
    });

    this.inFlightPacks.set(sha256, fetchPack);
    return fetchPack;
  }

  private rememberPack(sha256: string, data: Uint8Array) {
    if (this.memPacks.size >= 48) {
      const oldest = this.memPacks.keys().next().value;
      if (oldest) this.memPacks.delete(oldest);
    }
    this.memPacks.set(sha256, data);
  }

  async readFile(assetPath: string): Promise<Uint8Array | null> {
    if (!this.manifest) await this.refresh();
    const loc = this.fileMap.get(assetPath);
    if (!loc) return null;
    const pack = await this.loadPack(loc.sha256);
    return pack.subarray(loc.offset, loc.offset + loc.size);
  }
}
