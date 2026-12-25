/**
 * Preloaded first by `bun test`. Tests of dates around a daylight-saving change only cross one when the process runs
 * in a zone that has it, and a shell's zone may be UTC, so every run pins the same zone. No test means the repository
 * it runs in, so none sees git's hook environment either. What they write to the temporary folder is in one folder per
 * run, and the next run removes it: `bun test` runs no `exit` handlers, and no `afterAll` after a bail or a crash.
 */
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dropGitEnv } from "./git-env";

process.env.TZ = "America/New_York";
dropGitEnv();

const runs = join(tmpdir(), "a-better-me-tests");
mkdirSync(join(runs, String(process.pid)), { recursive: true });
for (const pid of readdirSync(runs)) {
  try {
    process.kill(Number(pid), 0);
  } catch {
    rmSync(join(runs, pid), { recursive: true, force: true });
  }
}
process.env.TMPDIR = join(runs, String(process.pid));
