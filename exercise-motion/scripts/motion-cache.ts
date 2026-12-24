import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { createBody } from "../src/body";
import { generate, type ExerciseSpec, type Generated } from "../src/exercise";
import { EXERCISES } from "../src/exercises";
import { SPECS } from "../src/machines/core";
import { loadAppCatalog, MOTION_ROOT, readInstructionMarkdown } from "./catalog-io";

export const CACHE_DIR = join(MOTION_ROOT, ".cache", "motion-build");
export const POSE_DIR = join(MOTION_ROOT, ".cache", "motion-pose");

const SRC = join(MOTION_ROOT, "src");
const MACHINES_DIR = join(SRC, "machines");
const EXERCISES_DIR = join(SRC, "exercises");
const BARREL = join(MACHINES_DIR, "index.ts");
const ANCHORS = join(MACHINES_DIR, "anchors.json");

/**
 * Sources that only read a posed rep: the validators, the faults injected to test them, the reports. Editing one
 * checks every rep again without posing it again, which is where all the time goes.
 */
const AFTER_POSING = new Set([
  "validate.ts",
  "motion-quality.ts",
  "scene-quality.ts",
  "glb-collision.ts",
  "skin-collision.ts",
  "tri-bvh.ts",
  "faults.ts",
  "measured.ts",
  "sheet.ts",
]);

const fileHashes = new Map<string, string>();
const fileHash = (path: string) => {
  let hash = fileHashes.get(path);
  if (!hash) fileHashes.set(path, (hash = createHash("sha256").update(readFileSync(path)).digest("hex")));
  return hash;
};
const digest = (parts: string[]) => createHash("sha256").update(parts.join("\n")).digest("hex").slice(0, 16);

const engineFiles = readdirSync(SRC)
  .filter((f) => (f.endsWith(".ts") && !f.endsWith(".test.ts")) || f.endsWith(".json"))
  .sort();
/** The engine every pose runs through. The machines and helpers a spec uses are added per spec, by what it imports. */
const POSE_CORE = digest(engineFiles.filter((f) => !AFTER_POSING.has(f)).map((f) => fileHash(join(SRC, f))));
/** What turns a posed rep into a build: the checks, the build script, the camera framing, and the lifter's skin. */
const CHECK_CORE = digest([
  ...engineFiles.filter((f) => AFTER_POSING.has(f)).map((f) => fileHash(join(SRC, f))),
  ...["build.ts", "check-rep.ts", "catalog-io.ts", "motion-cache.ts"].map((f) => fileHash(join(import.meta.dir, f))),
  ...["viewer/figure.ts", "viewer/lifter-asset.ts", "viewer/look.ts", "viewer/assets/lifter.bin"].map((f) =>
    fileHash(join(MOTION_ROOT, f)),
  ),
]);

interface ModuleScan {
  /** Each runtime import: where from, and the names taken, or null for all of it. */
  imports: { from: string; names: string[] | null }[];
  exports: string[];
  /** True when it re-exports another module whole, so its own names can't be listed. */
  reexportsAll: boolean;
}

const transpiler = new Bun.Transpiler({ loader: "ts" });
const scans = new Map<string, ModuleScan>();
const IMPORT_FROM = /(?:^|\n)[ \t]*(import|export)[ \t]+([\w\s{},*$]*?)[ \t\n]+from[ \t]+["']([^"']+)["']/g;

function scanModule(path: string): ModuleScan {
  let scan = scans.get(path);
  if (scan) return scan;
  if (!path.endsWith(".ts")) {
    scans.set(path, (scan = { imports: [], exports: [], reexportsAll: false }));
    return scan;
  }
  const source = readFileSync(path, "utf8");
  const scanned = transpiler.scan(source);
  const names = new Map<string, string[] | null>();
  let reexportsAll = false;
  for (const match of source.matchAll(IMPORT_FROM)) {
    const [, keyword, clause, from] = match;
    if (/^type\b/.test(clause)) continue;
    const braces = /\{([^}]*)\}/.exec(clause);
    const whole = clause.includes("*") || !braces || clause.replace(braces[0], "").replace(/,/g, "").trim() !== "";
    if (keyword === "export" && clause.includes("*")) reexportsAll = true;
    const taken = whole
      ? null
      : braces![1]
          .split(",")
          .map((name) => name.trim())
          .filter((name) => name && !name.startsWith("type "))
          .map((name) => name.split(/\s+as\s+/)[0]);
    const before = names.get(from);
    names.set(from, before === null || taken === null ? null : [...(before ?? []), ...taken]);
  }
  scan = {
    // The transpiler lists the modules still imported once types are erased; the names come from the source.
    imports: scanned.imports.map(({ path: from }) => ({ from, names: names.get(from) ?? null })),
    exports: scanned.exports,
    reexportsAll,
  };
  scans.set(path, scan);
  return scan;
}

function resolveImport(importer: string, from: string): string | null {
  if (!from.startsWith(".")) return null;
  const base = resolve(dirname(importer), from);
  for (const candidate of [base, `${base}.ts`, join(base, "index.ts")])
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  throw new Error(`${importer}: cannot resolve import "${from}"`);
}

let barrel: { byName: Map<string, string[]>; always: string[]; all: string[] } | null = null;

/** The machine modules behind the names taken from `src/machines`: the barrel re-exports them all, a spec uses a few. */
function barrelModules(names: string[] | null): string[] {
  if (!barrel) {
    barrel = { byName: new Map(), always: [], all: [] };
    for (const { from } of scanModule(BARREL).imports) {
      const path = resolveImport(BARREL, from)!;
      barrel.all.push(path);
      const scan = scanModule(path);
      if (scan.reexportsAll) barrel.always.push(path);
      for (const name of scan.exports) {
        const list = barrel.byName.get(name);
        if (list) list.push(path);
        else barrel.byName.set(name, [path]);
      }
    }
  }
  if (!names) return barrel.all;
  // A name no module lists is a type, which poses nothing.
  return [...barrel.always, ...names.flatMap((name) => barrel!.byName.get(name) ?? [])];
}

const closures = new Map<string, string[]>();

/**
 * The machine modules and exercise helpers a spec's source reaches, itself included. The engine's own sources are
 * in every key already, so they are walked through but not listed.
 */
function sourcesOf(specPath: string): string[] {
  let found = closures.get(specPath);
  if (found) return found;
  const seen = new Set<string>();
  const listed = new Set<string>();
  const stack = [specPath];
  for (let file = stack.pop(); file; file = stack.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    if (file.startsWith(MACHINES_DIR) || file.startsWith(EXERCISES_DIR)) listed.add(file);
    for (const { from, names } of scanModule(file).imports) {
      const target = resolveImport(file, from);
      if (!target || target === ANCHORS) continue;
      if (target === BARREL) stack.push(...barrelModules(names));
      else stack.push(target);
    }
  }
  found = [...listed].sort();
  closures.set(specPath, found);
  return found;
}

const specSource = (spec: ExerciseSpec) => {
  const path = join(EXERCISES_DIR, `${spec.id}.ts`);
  return existsSync(path) ? path : null;
};
const readsPath = (spec: ExerciseSpec) => join(POSE_DIR, `${spec.id}.reads.json`);

/**
 * The canonical machines and props posing the rep read from `anchors.json`, recorded beside the pose: the one input
 * its sources don't name. Null until the rep has been posed once.
 */
function readsOf(spec: ExerciseSpec): string[] | null {
  const path = readsPath(spec);
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as string[]) : null;
}

function poseKey(spec: ExerciseSpec, source: string, reads: string[]) {
  const entry = loadAppCatalog().find((exercise) => exercise.id === spec.catalogId) ?? null;
  return digest([
    POSE_CORE,
    JSON.stringify(entry),
    ...sourcesOf(source).map((path) => `${relative(MOTION_ROOT, path)} ${fileHash(path)}`),
    ...reads.map((id) => `${id} ${JSON.stringify(SPECS[id] ?? null)}`),
  ]);
}

function buildKey(spec: ExerciseSpec, pose: string, reads: string[]) {
  return digest([
    pose,
    CHECK_CORE,
    // The posture rules read stance and elbow cues from the instructions.
    readInstructionMarkdown(spec.catalogId) ?? "",
    ...reads.map((id) => {
      const glb = join(MOTION_ROOT, "models", "machines", `${id}.glb`);
      return `${id} ${existsSync(glb) ? fileHash(glb) : "none"}`;
    }),
  ]);
}

/** Where an exercise's posed rep and its build are cached, or null for a spec outside `src/exercises/` or not posed yet. */
function cachePaths(spec: ExerciseSpec, reads = readsOf(spec)): { pose: string; build: string } | null {
  const source = specSource(spec);
  if (!source || !reads) return null;
  const pose = poseKey(spec, source, reads);
  return {
    pose: join(POSE_DIR, `${spec.id}.${pose}.json`),
    build: join(CACHE_DIR, `${spec.id}.${buildKey(spec, pose, reads)}.json`),
  };
}

export interface PosedRep {
  sequence: Generated["sequence"];
  /** How long the solve took, which the report quotes. */
  seconds: number;
}

const readJson = <T>(path: string | undefined): T | null =>
  path && existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : null;

/** Written whole or not at all, since a watcher's build and a script's can finish the same exercise at once. */
function writeCache(path: string, value: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  const partial = `${path}.${process.pid}.partial`;
  writeFileSync(partial, JSON.stringify(value));
  renameSync(partial, path);
}

/** Drops what an exercise cached under earlier keys, so the cache holds one pose and one build of each. */
function prune(keep: string) {
  const dir = dirname(keep);
  const prefix = basename(keep).replace(/[0-9a-f]{16}\.json$/, "");
  for (const file of readdirSync(dir))
    if (file.startsWith(prefix) && /^[0-9a-f]{16}\.json$/.test(file.slice(prefix.length)) && join(dir, file) !== keep)
      rmSync(join(dir, file), { force: true });
}

export const hasPose = (spec: ExerciseSpec) => existsSync(cachePaths(spec)?.pose ?? "");
export const hasBuild = (spec: ExerciseSpec) => existsSync(cachePaths(spec)?.build ?? "");
export const readPose = (spec: ExerciseSpec) => readJson<PosedRep>(cachePaths(spec)?.pose);
export const readBuild = <T>(spec: ExerciseSpec) => (cacheable(spec) ? readJson<T>(cachePaths(spec)?.build) : null);

/** Caches a posed rep with the canonical machines and props posing it read (`specReads()` from `src/machines/core`). */
export function writePose(spec: ExerciseSpec, rep: PosedRep, reads: string[]) {
  // A machine a spec builds once at module scope is read before the pose starts, but it is still drawn.
  const drawn = [
    ...(rep.sequence.glb ?? []).map((ref) => ref.id),
    ...rep.sequence.props.flatMap((prop) => (prop.kind === "glb" ? [prop.glbId] : [])),
  ].map((id) => id.replace(/^machines\//, ""));
  const sorted = [...new Set([...reads, ...drawn])].sort();
  const paths = cachePaths(spec, sorted);
  if (!paths) return;
  writeCache(paths.pose, rep);
  writeCache(readsPath(spec), sorted);
  prune(paths.pose);
}

export function writeBuild(spec: ExerciseSpec, built: unknown) {
  const paths = cachePaths(spec);
  if (!paths) return;
  writeCache(paths.build, built);
  prune(paths.build);
}

const SLOT_DIR = join(tmpdir(), "motion-build-slots");

const slotIsStale = (slot: string) => {
  try {
    const owner = Number(readFileSync(slot, "utf8"));
    // A slot is created and then written, so one caught empty is only stale once it has stayed that way.
    if (!owner) return Date.now() - statSync(slot).mtimeMs > 10_000;
    process.kill(owner, 0);
    return false;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ESRCH";
  }
};

/**
 * Waits for one of the machine's build slots, as many as there are cores to spare, and returns what gives it back.
 * A build starts a process per uncached exercise, and several builds at once (a watcher's, a script's, each agent's
 * checkout) knew nothing of each other: seven of them ran a load of 350 on this machine and every build crawled.
 * The process that does the work holds the slot, so a worker that outlives its build still counts, and holds it while
 * checking too: that takes seconds of a core, and a validator edit checks every rep again.
 */
export async function buildSlot() {
  mkdirSync(SLOT_DIR, { recursive: true });
  const count = Math.max(1, availableParallelism() - 1);
  for (;;) {
    for (let i = 0; i < count; i++) {
      const slot = join(SLOT_DIR, String(i));
      try {
        writeFileSync(slot, String(process.pid), { flag: "wx" });
        return () => rmSync(slot, { force: true });
      } catch {
        if (slotIsStale(slot)) rmSync(slot, { force: true });
      }
    }
    await Bun.sleep(200);
  }
}

/** The caches are keyed by id, so a draft that shares a registered exercise's id must not read or write them. */
const cacheable = (spec: ExerciseSpec) => EXERCISES.includes(spec) && specSource(spec) !== null;

/**
 * Builds the specs not posed yet, in parallel, by the build script. A caller that reads the checks too passes
 * `hasBuild`, so a rep posed before a validator changed is checked again here instead of by the caller.
 */
export async function warm(specs: ExerciseSpec[], ready: (spec: ExerciseSpec) => boolean = hasPose) {
  const missing = specs.filter((spec) => cacheable(spec) && !ready(spec));
  if (missing.length) {
    const proc = Bun.spawn(["bun", join(import.meta.dir, "build.ts"), "--cache-only", ...missing.map((spec) => spec.id)], {
      stdout: "inherit",
      stderr: "inherit",
    });
    const code = await proc.exited;
    if (code !== 0) throw new Error(`Building ${missing.map((spec) => spec.id).join(", ")} failed with exit code ${code}`);
  }
}

/**
 * The generated rep of each spec, read from the pose cache after warming it. Only posing a rep is slow: the body
 * and the built scene are rebuilt here in milliseconds.
 */
export async function generated(specs: ExerciseSpec[]): Promise<Omit<Generated, "keys">[]> {
  await warm(specs);
  return specs.map((spec) => {
    const posed = cacheable(spec) ? readPose(spec) : null;
    if (!posed) return generate(spec);
    const body = createBody();
    return { body, built: spec.build(body), sequence: posed.sequence };
  });
}
