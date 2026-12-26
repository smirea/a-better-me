import { $ } from "bun";
import { appendFileSync } from "node:fs";
import { env } from "node:process";

const { BASE_SHA: base, HEAD_SHA: head, GITHUB_OUTPUT: output } = env;
if (!head || !output) throw new Error("Missing change detection environment");

const full = !base || /^0+$/.test(base);
const paths = full
  ? []
  : (await $`git diff --name-only -z ${`${base}..${head}`}`.text()).split("\0");

// What `bun scripts/assets.ts upload` packs and how, so CI uploads exactly when the bucket could lack the version.
const uploadsAssets =
  full ||
  paths.some((name) =>
    [
      "app-ios/Assets/",
      "app-ios/Config/Assets.xcconfig",
      "server/src/assets.ts",
      "scripts/assets.ts",
    ].some((path) => name.startsWith(path)),
  );

// The previous pin can be several uploads older than this deployment.
const catalog = "server/src/food/database.ts";
const previous = paths.includes(catalog)
  ? (await $`git diff -U0 ${base} ${head} -- ${catalog}`.text()).match(/^-export const RELEASE = "(\d{4}-\d{2}-\d{2}-[a-f0-9]{8})";$/m)?.[1]
  : undefined;
appendFileSync(output, `assets=${uploadsAssets}\nprevious_food=${previous ?? ""}\n`);
