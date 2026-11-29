import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { createBody } from "../src/body";
import { generate, type ExerciseSpec, type Generated } from "../src/exercise";
import { EXERCISES } from "../src/exercises";
import { loadAppCatalog, MOTION_ROOT } from "./catalog-io";

export const CACHE_DIR = join(MOTION_ROOT, ".cache", "motion-build");

const engineHash = createHash("sha256");
for (const dir of ["src", "src/machines"])
  for (const f of readdirSync(join(MOTION_ROOT, dir)).sort())
    if ((f.endsWith(".ts") && !f.endsWith(".test.ts")) || f.endsWith(".json"))
      engineHash.update(readFileSync(join(MOTION_ROOT, dir, f)));
// Helpers that several specs share (`src/exercises/_*.ts`) are part of every spec that imports them.
for (const f of readdirSync(join(MOTION_ROOT, "src", "exercises")).sort())
  if (f.startsWith("_") && f.endsWith(".ts")) engineHash.update(readFileSync(join(MOTION_ROOT, "src", "exercises", f)));
// The build script decides what is cached with each sequence too: its issues, its report and its muscles.
for (const f of ["build.ts", "catalog-io.ts", "motion-cache.ts"]) engineHash.update(readFileSync(join(import.meta.dir, f)));
/** One fingerprint over the engine's sources, so any engine edit invalidates every cached exercise. */
const ENGINE_SIG = engineHash.digest("hex").slice(0, 12);

/** Where an exercise's build is cached, or null for a spec that lives outside `src/exercises/`. */
export function cachePathFor(spec: ExerciseSpec): string | null {
  const srcPath = join(MOTION_ROOT, "src", "exercises", `${spec.id}.ts`);
  if (!existsSync(srcPath)) return null;
  const entry = loadAppCatalog().find((exercise) => exercise.id === spec.catalogId) ?? null;
  const specSig = createHash("sha256")
    .update(ENGINE_SIG)
    .update(readFileSync(srcPath))
    .update(JSON.stringify(entry))
    .digest("hex")
    .slice(0, 16);
  return join(CACHE_DIR, `${spec.id}.${specSig}.json`);
}

/** Written whole or not at all, since a watcher's build and a script's can finish the same exercise at once. */
export function writeCache(path: string, value: unknown) {
  mkdirSync(CACHE_DIR, { recursive: true });
  const partial = `${path}.${process.pid}.partial`;
  writeFileSync(partial, JSON.stringify(value));
  renameSync(partial, path);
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
 * Waits for one of the machine's posing slots, as many as there are cores to spare, and returns what gives it back.
 * A build starts a process per uncached exercise, and several builds at once (a watcher's, a script's, each agent's
 * checkout) knew nothing of each other: seven of them ran a load of 350 on this machine and every build crawled.
 */
export async function poseSlot() {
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

const cacheable = (spec: ExerciseSpec) => EXERCISES.some((exercise) => exercise.id === spec.id) && cachePathFor(spec);

/** Builds the specs not cached yet, in parallel, by the build script, so they land in the cache for the next build too. */
export async function warm(specs: ExerciseSpec[]) {
  const missing = specs.filter((spec) => {
    const path = cacheable(spec);
    return path && !existsSync(path);
  });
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
 * The generated rep of each spec, read from the build cache after warming it. Only posing a rep is slow: the body
 * and the built scene are rebuilt here in milliseconds.
 */
export async function generated(specs: ExerciseSpec[]): Promise<Omit<Generated, "keys">[]> {
  await warm(specs);
  return specs.map((spec) => {
    const path = cacheable(spec);
    if (!path) return generate(spec);
    const body = createBody();
    const { data } = JSON.parse(readFileSync(path, "utf8")) as { data: { sequence: Generated["sequence"] } };
    return { body, built: spec.build(body), sequence: data.sequence };
  });
}
