import { $ } from "bun";
import { utimesSync } from "node:fs";
import { env } from "node:process";

const directory = env.SWIFT_DIRECTORY ?? "";
if (!directory) throw new Error("Missing SWIFT_DIRECTORY");

/**
 * CI restores the last run's `.build`, and Swift recompiles every file whose timestamp changed. A checkout stamps each
 * file with the current time, so this derives the timestamp from the content instead: an unchanged file keeps its time
 * between runs, and a changed one gets another.
 */
async function stampFilesByContent() {
  const entries = (await $`git ls-files --stage -z`.text()).split("\0").filter(Boolean);
  for (const entry of entries) {
    const [mode, blob] = entry.split(" ", 2) as [string, string];
    if (!mode.startsWith("100")) continue;
    const seconds = 1_000_000_000 + Number.parseInt(blob.slice(0, 7), 16);
    utimesSync(entry.slice(entry.indexOf("\t") + 1), seconds, seconds);
  }
}

switch (Bun.argv[2]) {
  // Core's tests on the Mac: no simulator and no app build (app-ios/Package.swift).
  case "package":
    await $`bun app-ios/scripts/lint-swift.ts`;
    await stampFilesByContent();
    // The restored state names the commits the last run used, so without this a build would never see a newer
    // sync-engine. It leaves a package that hasn't moved as it is, compiled.
    await $`swift package update`.cwd(directory);
    await $`swift test`.cwd(directory);
    break;
  case "app":
    await $`bun app-ios/scripts/metal-toolchain.ts`;
    await $`bun scripts/own-packages.ts .build/SourcePackages`.cwd(directory);
    await $`xcodebuild build -project App.xcodeproj -scheme App -derivedDataPath DerivedData/ci -clonedSourcePackagesDirPath .build/SourcePackages CODE_SIGNING_ALLOWED=NO -configuration Release -destination ${"generic/platform=iOS Simulator"}`.cwd(
      directory,
    );
    break;
  default:
    throw new Error(`Unknown Swift task: ${Bun.argv[2]}`);
}
