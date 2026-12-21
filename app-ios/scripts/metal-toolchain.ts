#!/usr/bin/env bun
/**
 * Installs Xcode's Metal toolchain when it is missing. The app's `.metal` shaders need it to build, and Xcode ships it
 * as a separate download (about 840 MB) that a fresh install, a new Xcode version, or a CI runner may not have.
 */
export async function ensureMetalToolchain() {
    // `xcodebuild -showComponent` takes about 14 s; asking the compiler for its version takes a tenth of a second.
    if (Bun.spawnSync(["xcrun", "metal", "--version"], { stdout: "ignore", stderr: "ignore" }).exitCode === 0) return;
    console.log("Installing Xcode's Metal toolchain (about 840 MB, once per Xcode version)…");
    for (const delay of [0, 2_000, 5_000]) {
        if (delay) {
            console.warn(`Retrying Apple's Metal toolchain catalog in ${delay / 1000}s…`);
            await Bun.sleep(delay);
        }
        const download = await Bun.$`xcodebuild -downloadComponent MetalToolchain`.nothrow();
        if (download.exitCode === 0) return;
        // A catalog lookup can fail before the download starts. Surface installation errors immediately.
        if (!download.stderr.includes("Failed fetching catalog") && !download.stdout.includes("Failed fetching catalog")) break;
    }
    throw new Error("Installing the Metal toolchain failed. Run `xcodebuild -downloadComponent MetalToolchain`.");
}

if (import.meta.main) await ensureMetalToolchain();
