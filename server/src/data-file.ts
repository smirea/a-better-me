import { spawnSync } from "node:child_process";
import { basename, join } from "node:path";

const root = join(import.meta.dir, "../..");

/** The local server's database: one file per checkout, named after its directory, so a worktree never shares data. */
export const DATA_FILE = join(root, ".data", `${basename(root)}.sqlite`);

/** Where `scripts/food-db` keeps our own food database. It takes hours to make, so every worktree reads the main checkout's. */
export const FOOD_DIR = join(
  spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" }).stdout.trim(),
  "../.data/food-db",
);
/** Its releases, as `localBucket` keeps them. */
export const FOOD_RELEASES = join(FOOD_DIR, "release");
