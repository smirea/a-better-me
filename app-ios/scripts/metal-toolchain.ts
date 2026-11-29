#!/usr/bin/env bun
/**
 * Installs Xcode's Metal toolchain when it is missing. The app's `.metal` shaders need it to build, and Xcode ships it
 * as a separate download (about 840 MB) that a fresh install, a new Xcode version, or a CI runner may not have.
 */
export async function ensureMetalToolchain() {
    // `xcodebuild -showComponent` takes about 14 s; asking the compiler for its version takes a tenth of a second.
    if (Bun.spawnSync(["xcrun", "metal", "--version"], { stdout: "ignore", stderr: "ignore" }).exitCode === 0) return;
    console.log("Installing Xcode's Metal toolchain (about 840 MB, once per Xcode version)…");
    const download = Bun.spawn(["xcodebuild", "-downloadComponent", "MetalToolchain"], { stdout: "inherit", stderr: "inherit" });
    if ((await download.exited) !== 0) throw new Error("Installing the Metal toolchain failed. Run `xcodebuild -downloadComponent MetalToolchain`.");
}

if (import.meta.main) await ensureMetalToolchain();
