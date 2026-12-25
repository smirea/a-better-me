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

appendFileSync(output, `assets=${uploadsAssets}\n`);
