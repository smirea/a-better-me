#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MOTION_ROOT } from "./catalog-io";

/**
 * Which catalog exercises are built, by research dossier and family. Each dossier under `docs/research/` ends with a
 * "Coverage check" that assigns every exercise it covers to a family; this reads those, so the dossiers stay the one
 * place that says which exercise belongs where.
 *
 *   coverage.ts                       built / total per dossier
 *   coverage.ts <dossier>             its families, with the slugs still missing
 *   coverage.ts <dossier> --split 3   its missing families in 3 runs of about equal size, one line of slugs per family
 */
const RESEARCH = join(MOTION_ROOT, "docs", "research");
const EXERCISES = join(MOTION_ROOT, "src", "exercises");

interface Entry {
  slug: string;
  family: string;
}

function coverage(file: string): Entry[] {
  const text = readFileSync(join(RESEARCH, file), "utf8");
  const start = text.indexOf("## Coverage check");
  if (start < 0) throw new Error(`${file}: no "Coverage check" section`);
  const entries: Entry[] = [];
  for (const line of text.slice(start).split("\n")) {
    const row = /^\|(?:\s*\d+\s*\|)?\s*`?([a-z0-9]+(?:-[a-z0-9]+)*)`?\s*\|\s*([^|]+?)\s*\|/.exec(line);
    const item = /^\d+\.\s+`?([a-z0-9]+(?:-[a-z0-9]+)*)`?\s+—\s+(.+?)\s*$/.exec(line);
    const match = row ?? item;
    if (match && match[1] !== "slug") entries.push({ slug: match[1], family: match[2] });
  }
  if (entries.length === 0) throw new Error(`${file}: its "Coverage check" lists no exercises`);
  return entries;
}

const built = (slug: string) => existsSync(join(EXERCISES, `${slug}.ts`));
const dossiers = readdirSync(RESEARCH)
  .filter((file) => /^g\d+.*\.md$/.test(file))
  .sort();

const args = process.argv.slice(2);
const wanted = args.find((arg) => !arg.startsWith("--") && !/^\d+$/.test(arg));
const split = args.includes("--split") ? Number(args[args.indexOf("--split") + 1]) : 0;

if (!wanted) {
  let done = 0;
  let total = 0;
  for (const file of dossiers) {
    const entries = coverage(file);
    const have = entries.filter((entry) => built(entry.slug)).length;
    done += have;
    total += entries.length;
    console.log(`${file.slice(0, -3).padEnd(34)} ${String(have).padStart(3)} / ${String(entries.length).padStart(3)}`);
  }
  console.log(`${"total".padEnd(34)} ${String(done).padStart(3)} / ${total}`);
} else {
  const file = dossiers.find((name) => name.startsWith(wanted));
  if (!file) throw new Error(`No dossier starts with "${wanted}". Dossiers: ${dossiers.map((name) => name.slice(0, -3)).join(", ")}`);
  const families = new Map<string, string[]>();
  for (const { slug, family } of coverage(file)) {
    if (built(slug)) continue;
    const list = families.get(family);
    if (list) list.push(slug);
    else families.set(family, [slug]);
  }
  if (split > 0) {
    const missing = [...families.values()].reduce((sum, list) => sum + list.length, 0);
    const size = missing / split;
    let run = 1;
    let filled = 0;
    console.log(`# run 1`);
    for (const [family, slugs] of families) {
      if (filled > 0 && filled + slugs.length / 2 > size && run < split) {
        run++;
        filled = 0;
        console.log(`# run ${run}`);
      }
      filled += slugs.length;
      console.log(`${family}: ${slugs.join(" ")}`);
    }
  } else {
    for (const [family, slugs] of families) console.log(`${family} (${slugs.length}): ${slugs.join(" ")}`);
  }
}
