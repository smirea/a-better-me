#!/usr/bin/env bun
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

const app = resolve(import.meta.dir, "..");
const resolvedFile = join(
  app,
  "App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved",
);
const ownRepositories = "github.com/smirea/";

/** The packages of the last build on this Mac, which a new worktree starts from. */
const seed = join(homedir(), "Library/Caches/a-better-me/SourcePackages");

type Pin = { identity: string; location: string; state: { branch?: string; revision: string } };

/**
 * Clones a packages directory, which APFS does in about two seconds without using disk space. The package state and
 * each checkout's git alternates name the directory by absolute path, so both move to the new one: a worktree would
 * otherwise read another's packages, and break once that worktree is removed.
 *
 * Worktrees share the seed without a lock, so a finished copy is swapped in by renaming and nobody sees half of one.
 * The seed only saves time: when a copy fails, or another worktree swaps first, the build goes on without it. Without
 * `replace`, packages that appeared at `to` during the copy stay, since they may be newer.
 */
function clonePackages(from: string, to: string, { replace }: { replace: boolean }) {
  const partial = `${to}.${process.pid}.partial`;
  const replaced = `${to}.${process.pid}.replaced`;
  try {
    mkdirSync(dirname(to), { recursive: true });
    const source = statSync(from).ino;
    const copy = Bun.spawnSync(["cp", "-cR", from, partial], { stderr: "pipe" });
    if (copy.exitCode) throw new Error(copy.stderr.toString().trim().split("\n")[0]);
    // A swap during the copy could mix files of two versions.
    if (statSync(from).ino !== source) throw new Error(`${from} was replaced during the copy.`);
    const checkouts = join(partial, "checkouts");
    for (const file of [
      join(partial, "workspace-state.json"),
      ...readdirSync(checkouts).map((name) => join(checkouts, name, ".git/objects/info/alternates")),
    ]) {
      if (!existsSync(file)) continue;
      const text = readFileSync(file, "utf8").replaceAll(from, to);
      // Git makes alternates read-only.
      rmSync(file);
      writeFileSync(file, text);
    }
    // Renaming onto a directory that has files fails.
    if (replace && existsSync(to)) renameSync(to, replaced);
    renameSync(partial, to);
  } catch (error) {
    console.warn(`Didn't copy the Swift packages to ${to}: ${(error as Error).message}`);
  } finally {
    for (const leftover of [partial, replaced]) rmSync(leftover, { recursive: true, force: true });
  }
}

/**
 * Makes a built checkout's packages the seed when they differ from it. Called after a build, because only then has
 * Xcode fetched the commits `refreshOwnPackages` moved the pins to.
 */
export function savePackages(sourcePackages: string) {
  // Xcode writes the same packages in a different order each time, so the lines are compared sorted. The checkouts are
  // listed too, so a seed that lost files is replaced.
  const state = (directory: string) => {
    try {
      const text = readFileSync(join(directory, "workspace-state.json"), "utf8");
      const lines = text.replaceAll(directory, "").split("\n").map((line) => line.replace(/,$/, ""));
      return [...lines, ...readdirSync(join(directory, "checkouts"))].sort().join("\n");
    } catch {
      // Missing or incomplete, or another worktree is swapping the seed right now.
      return undefined;
    }
  };
  const built = state(sourcePackages);
  if (built && built !== state(seed)) clonePackages(sourcePackages, seed, { replace: true });
}

/**
 * The owner's own packages track their branch, never a commit. Xcode builds a branch package at the
 * revision its local pin names, and dropping the pin is not enough because it then re-resolves the
 * branch from its stale cached mirror. So this moves each own pin to the branch's current head, and
 * xcodebuild fetches that commit. Nothing changes when GitHub can't be reached, so offline builds keep
 * working with what they have.
 *
 * `Package.resolved` isn't tracked, and a missing one doesn't help either: Xcode then resolves from the
 * state cached in `sourcePackages`, which CI restores. So a missing file is resolved first, with the
 * same packages directory the build uses, and its own pins are moved like any other.
 *
 * A new worktree has neither, and downloading and unzipping every package took 23 to 39 seconds of its first run, so it
 * starts from a clone of the last one built on this Mac.
 */
export async function refreshOwnPackages(sourcePackages: string) {
  if (!existsSync(sourcePackages) && existsSync(seed)) clonePackages(seed, sourcePackages, { replace: false });
  if (!existsSync(resolvedFile)) {
    const resolution = Bun.spawnSync(
      [
        "xcodebuild",
        "-resolvePackageDependencies",
        "-project",
        "App.xcodeproj",
        "-scheme",
        "App",
        "-clonedSourcePackagesDirPath",
        sourcePackages,
      ],
      { cwd: app, stdout: "ignore", stderr: "inherit" },
    );
    if (resolution.exitCode) throw new Error("Resolving the Swift packages failed.");
  }
  const resolved: { pins: Pin[] } = JSON.parse(readFileSync(resolvedFile, "utf8"));
  const heads = await Promise.all(
    resolved.pins.map(async (pin) => {
      if (!pin.location.includes(ownRepositories) || !pin.state.branch) return undefined;
      const remote = Bun.spawn(
        ["git", "ls-remote", pin.location, `refs/heads/${pin.state.branch}`],
        {
          stdout: "pipe",
          stderr: "pipe",
        },
      );
      const timeout = setTimeout(() => remote.kill(), 10_000);
      const [code, output, error] = await Promise.all([
        remote.exited,
        new Response(remote.stdout).text(),
        new Response(remote.stderr).text(),
      ]);
      clearTimeout(timeout);
      if (code !== 0) {
        console.warn(
          `Kept ${pin.identity} at ${pin.state.revision.slice(0, 7)}: git ls-remote exited ${code}. ${error.trim()}`,
        );
      }
      const head = output.split("\t")[0];
      return code === 0 && /^[0-9a-f]{40}$/.test(head) && head !== pin.state.revision
        ? head
        : undefined;
    }),
  );
  const moved = resolved.pins.filter((_, index) => heads[index]);
  if (!moved.length) return;
  resolved.pins.forEach((pin, index) => {
    if (heads[index]) pin.state.revision = heads[index];
  });
  writeFileSync(resolvedFile, `${JSON.stringify(resolved, null, 2)}\n`);
  console.log(
    `Updated ${moved.map((pin) => `${pin.identity} to ${pin.state.revision.slice(0, 7)}`).join(", ")}.`,
  );
}

if (import.meta.main) {
  if (!process.argv[2])
    throw new Error("Usage: own-packages.ts <cloned source packages directory>");
  await refreshOwnPackages(resolve(process.argv[2]));
}
