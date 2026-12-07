#!/usr/bin/env bun
import { existsSync, readFileSync, watch } from "node:fs";
import { extname, join, normalize } from "node:path";
import { CATALOG_DIR, EXERCISE_IMAGES_DIR, MOTION_ROOT } from "./catalog-io";
import { localFreshness, pickDefaultSource, R2AssetSource, type SourcesPayload } from "./r2-source";

const LIBRARY_DIR = join(MOTION_ROOT, "dist", "library");
const CUSTOM_MODELS_DIR = join(MOTION_ROOT, "models");
const GYM_MODELS_DIR = join(MOTION_ROOT, "dist", "gym", "models");
const PORT = Number(process.env.MOTION_PORT ?? process.argv[2] ?? 6162);

/** Everything the library is built from. A change to any of it rebuilds, and the open viewer reloads itself. */
const SOURCES = [join(MOTION_ROOT, "src"), join(MOTION_ROOT, "viewer"), join(MOTION_ROOT, "scripts"), CATALOG_DIR];
/** Saving several files at once is one rebuild, not one per file. */
const QUIET_MS = 300;

let building: Promise<void> | null = null;
let buildProc: ReturnType<typeof Bun.spawn> | null = null;
let again = false;
/** The build reuses every cached exercise, so it costs a fraction of a second when nothing that matters changed. */
const build = async (): Promise<void> => {
  if (building) {
    again = true;
    return building;
  }
  building = (async () => {
    do {
      again = false;
      const started = performance.now();
      const proc = Bun.spawn(["bun", join(import.meta.dir, "build.ts"), "--library-only"], {
        stdout: "inherit",
        stderr: "inherit",
      });
      buildProc = proc;
      const code = await proc.exited;
      buildProc = null;
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      console.log(code === 0 ? `Library built in ${seconds} s` : `Library build failed (exit ${code}), still serving the last one`);
    } while (again);
    building = null;
  })();
  return building;
};

const stop = () => {
  buildProc?.kill();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

const buildViewer = async (): Promise<void> => {
  const proc = Bun.spawn(["bun", join(import.meta.dir, "build.ts"), "--viewer-only"], {
    stdout: "inherit",
    stderr: "inherit",
  });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`Viewer bundle failed (exit ${code})`);
};

const r2 = new R2AssetSource();
await Promise.all([buildViewer(), r2.refresh()]);
if (!existsSync(join(LIBRARY_DIR, "index.html"))) throw new Error("The viewer build failed, so there is nothing to serve.");
void build();

let timer: ReturnType<typeof setTimeout> | undefined;
for (const dir of SOURCES)
  watch(dir, { recursive: true }, (_, file) => {
    if (!file || !/\.(ts|json|css|html|pack|bin|png)$/.test(file)) return;
    clearTimeout(timer);
    timer = setTimeout(build, QUIET_MS);
  });

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".bin": "application/octet-stream",
  ".png": "image/png",
  ".webp": "image/webp",
  ".glb": "model/gltf-binary",
};

function localRepCount(): number {
  const catalogPath = join(LIBRARY_DIR, "catalog.json");
  if (!existsSync(catalogPath)) return 0;
  try {
    const parsed = JSON.parse(readFileSync(catalogPath, "utf8")) as unknown[];
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

async function sourcesPayload(refreshR2 = false): Promise<SourcesPayload> {
  if (refreshR2) await r2.refresh(true);
  const local = localFreshness();
  const r2Info = r2.status;
  const defaultSource = pickDefaultSource(local.updatedAt, r2Info);
  return {
    defaultSource,
    local: {
      available: true,
      updatedAt: local.updatedAt,
      version: local.version,
      dirty: local.dirty,
      building: building !== null,
      repCount: localRepCount(),
    },
    r2: r2Info,
  };
}

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);

    if (pathname === "/sources.json") {
      const payload = await sourcesPayload(url.searchParams.get("refresh") === "1");
      return Response.json(payload, {
        headers: { "cache-control": "no-cache", "access-control-allow-origin": "*" },
      });
    }

    if (pathname === "/r2/catalog.json") {
      if (url.searchParams.get("refresh") === "1") await r2.refresh(true);
      if (!r2.status.available) {
        return Response.json(
          { error: r2.status.error ?? "R2 unavailable" },
          { status: 503, headers: { "cache-control": "no-cache", "access-control-allow-origin": "*" } },
        );
      }
      return Response.json(r2.catalog, {
        headers: { "cache-control": "no-cache", "access-control-allow-origin": "*" },
      });
    }

    if (pathname.startsWith("/r2/file/")) {
      const rel = pathname.slice("/r2/file/".length);
      const safeRel = normalize(rel).replace(/^(\.\.[/\\])+/, "").replace(/^\/+/, "");
      const bytes = await r2.readFile(safeRel);
      if (!bytes) return new Response("Not found", { status: 404 });
      return new Response(new Uint8Array(bytes), {
        headers: {
          "content-type": MIME[extname(safeRel)] ?? "application/octet-stream",
          "cache-control": "no-cache",
          "access-control-allow-origin": "*",
        },
      });
    }

    if (pathname === "/catalog.json" && !existsSync(join(LIBRARY_DIR, "catalog.json"))) {
      return Response.json([], {
        headers: { "cache-control": "no-cache", "access-control-allow-origin": "*" },
      });
    }

    let baseDir = LIBRARY_DIR;
    let rel = pathname;
    if (pathname.startsWith("/exercise-images/")) {
      baseDir = EXERCISE_IMAGES_DIR;
      rel = pathname.slice("/exercise-images/".length);
    } else if (pathname.startsWith("/gym-models/")) {
      rel = pathname.slice("/gym-models/".length);
      const safeModel = normalize(rel).replace(/^(\.\.[/\\])+/, "").replace(/^\/+/, "");
      baseDir = existsSync(join(CUSTOM_MODELS_DIR, safeModel)) ? CUSTOM_MODELS_DIR : GYM_MODELS_DIR;
    }
    const safeRel = normalize(rel).replace(/^(\.\.[/\\])+/, "").replace(/^\/+/, "");
    const filePath = join(baseDir, safeRel);
    if (!existsSync(filePath)) return new Response("Not found", { status: 404 });
    return new Response(Bun.file(filePath), {
      headers: {
        "content-type": MIME[extname(filePath)] ?? "application/octet-stream",
        "cache-control": "no-cache",
        "access-control-allow-origin": "*",
      },
    });
  },
});

const startup = await sourcesPayload(false);
const fmtTime = (ms: number | null) => (ms ? new Date(ms).toISOString() : "unknown");
const r2Summary = startup.r2.available
  ? `R2 ${startup.r2.version} (${startup.r2.repCount} reps, ${fmtTime(startup.r2.updatedAt)})`
  : `R2 unavailable (${startup.r2.error ?? "unknown error"})`;
console.log(
  `Exercise Motion Library serving at http://localhost:${server.port}/ | default: ${startup.defaultSource} | local ${startup.local.version ?? "none"}${startup.local.dirty ? " dirty" : ""} (${fmtTime(startup.local.updatedAt)}) vs ${r2Summary}`,
);
