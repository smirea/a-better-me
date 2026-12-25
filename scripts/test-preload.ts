/**
 * Preloaded first by `bun test`. Tests of dates around a daylight-saving change only cross one when the process runs
 * in a zone that has it, and a shell's zone may be UTC, so every run pins the same zone. No test means the repository
 * it runs in, so none sees git's hook environment either. What they leave in the temporary folder goes when the run ends;
 * `bun test` runs no `exit` handlers.
 */
import { afterAll } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dropGitEnv } from "./git-env";

process.env.TZ = "America/New_York";
dropGitEnv();
const temporary = mkdtempSync(join(tmpdir(), "bun-tests-"));
process.env.TMPDIR = temporary;
afterAll(() => rmSync(temporary, { recursive: true, force: true }));
