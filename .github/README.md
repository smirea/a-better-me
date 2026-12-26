# Continuous integration

`workflows/ci.yml` runs checks, tests, and builds on pull requests, default-branch pushes, and manual dispatches. On pushes, `scripts/changes.ts` detects asset uploads and changes to the food catalog pin. After a successful Worker deploy, catalog cleanup keeps the previous pin available for rollback. All CI helpers run with Bun, pinned by `.bun-version`.

Actions are pinned to commit SHAs. Dependabot checks for action updates weekly.

Bun tasks run the root `lint:ci`, `typecheck`, `test`, and `build` scripts, one job each, with a 5-minute timeout. Keep CI checks read-only. Tests pass until tests are added, and failures then fail CI. `.bun-version` and `packageManager` pin Bun to the version used during scaffolding; update them together. Commit `bun.lock` after changing dependencies. CI caches package downloads, then always installs with `--frozen-lockfile`.

Apps using env-manager never install or run it in CI. The committed readers (`env.ts`) validate the environment. The workflow's top-level `env:` holds the schema defaults they require, because no per-target values file exists in CI: scripts that run from a subdirectory read the process environment. Keep defaults harmless and complete enough for CI. If a test needs a credential, supply it explicitly through GitHub Actions secrets. Never commit `.env.local` or native local secrets, and never cache environment outputs.

No CI check needs a Mac. The pre-push hook runs `Core`'s tests, `lint:ci` runs the Swift lint, and the TestFlight workflow, the only job on an `xcode-27` runner, compiles the app after a merge to `master`. Build the app before you push a change to it.

<!-- Recorded by claude-code/claude-opus-5-6 (unknown) at the user's request, for tests and checks in CI. The Mac jobs repeated the hook's tests and the TestFlight compile, and pull requests waited on GitHub's Mac runners. -->

Configure branch protection to require the generated task names you need. After renaming the default branch, update the workflow's push branch.
