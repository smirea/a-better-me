# A Better Me

Offline-first personal health, nutrition, workout, and habit tracker for **iOS** and **Apple Watch**, backed by a local-first SQLite sync engine on **Cloudflare Durable Objects**, a biomechanical **Metal 3D exercise animation engine**, and an **MCP and OpenAPI 3.1 Agent API**.

Built as a unified, data-owned replacement for MacroFactor and MacroFactor Workouts—plus daily biometric telemetry, one-tap pings, supplement stacks, and full programmatic access to every table.

---

## Quick Demo

<p align="center">
  <img src="docs/media/demo.webp" alt="A Better Me iOS app walkthrough showing Dashboard, Levels, Food Log, Places and Supplements, Active Program, 3D Metal exercise animation, Live Workout with Smart Progression and plate calculator, and Pings" width="320" />
</p>

<p align="center">
  <sub>
    End-to-end walkthrough using mock data: Dashboard &amp; Insights → Muscle Levels → Food Log, Places &amp; Supplements → Active Program → Live 3D Metal Exercise Rep → Smart Progression, Rest Timer &amp; Plate Calculator → Pings Timeline &amp; Morphing Glass Drawer.<br />
    Prefer scrubbable playback? <a href="docs/media/demo.mp4">Watch the full-resolution MP4 (2.4 MB)</a>.
  </sub>
</p>

---

## Screenshots

### Dashboard, Biometrics & Pings

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/media/dashboard.png" alt="Dashboard with muscle heat map, daily macro targets, Strain & Stress curve, and Strategy trend" width="260" /><br />
      <strong>Dashboard</strong><br />
      <sub>Today's muscle heat map, macro targets, Strain &amp; Stress curve, and weight trend</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/strain-stress.png" alt="Strain and Stress detail screen with intraday stress chart, resting HR, HRV, Body Battery, sleep score, readiness, and timeline" width="260" /><br />
      <strong>Strain &amp; Stress</strong><br />
      <sub>Intraday stress curve with sleep/activity spans, biometrics, and day timeline</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/pings.png" alt="Pings chronological day timeline with morphing Liquid Glass quick-log drawer" width="260" /><br />
      <strong>Pings &amp; Day Timeline</strong><br />
      <sub>Unified timeline of sleep, meals, workouts, and one-tap logs from a morphing drawer</sub>
    </td>
  </tr>
</table>

### Nutrition, Places, Supplements & Adaptive Coaching

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/media/food-log.png" alt="Food Log with meal sections, customizable top-4 targets, C:P meal ratings, recipe breakdown, and AI meal naming" width="260" /><br />
      <strong>Food Log</strong><br />
      <sub>Meal sections, top-4 targets, C:P meal ratings, recipe breakdowns &amp; AI meal naming</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/places-supplements.png" alt="Food Log showing restaurant visit grouped under Taqueria La Esquina, detailed recipe servings, and inline daily supplements" width="260" /><br />
      <strong>Places &amp; Supplements</strong><br />
      <sub>Grouped dining venue visits, serving breakdowns, and inline daily supplement stacks</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/strategy.png" alt="Strategy screen showing Coached Program weekly macro grid, estimated maintenance expenditure, daily deficit, and weight loss goal" width="260" /><br />
      <strong>Adaptive Strategy</strong><br />
      <sub>Trend weight &amp; expenditure estimation, weekly check-ins, and coached macro targets</sub>
    </td>
  </tr>
</table>

### Workouts, Live Tracking & 3D Metal Motion Engine

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/media/live-workout.png" alt="Live Workout screen with 3D exercise thumbnail strip, Smart Progression Auto column, RIR badges, active rest timer, and visual barbell plate calculator" width="260" /><br />
      <strong>Live Workout &amp; Plate Calculator</strong><br />
      <sub>Smart Progression, RIR badges, rest timer, visual plate math &amp; custom gym keypad</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/exercise-3d.png" alt="Barbell Bench Press exercise detail with interactive 3D Metal biomechanical animation showing live muscle activation and form instructions" width="260" /><br />
      <strong>3D Metal Exercise Engine</strong><br />
      <sub>Biomechanically solved 3D reps with live muscle activation &amp; form instructions</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/levels.png" alt="Levels screen with vector body heat map and average weekly sets per muscle group" width="260" /><br />
      <strong>Levels (Muscle Volume)</strong><br />
      <sub>Vector body heat map and trailing weekly sets per muscle with contributing lifts</sub>
    </td>
  </tr>
</table>

<sub>All screenshots and demo footage use synthetic mock data seeded locally (`DevSeed`, `HealthSeed`, and `GarminSeed`).</sub>

---

## Main Features

- **Unified Dashboard & Biometrics**: Today's training volume heat map beside live macro targets, calibrated intraday Strain & Stress synced from Garmin CIRQA (resting HR, HRV, Body Battery, sleep score, readiness), deduplicated Apple Health mirroring (weigh-ins, steps, flights, distance, workouts, sleep), and scrollable historical metric charts.
- **Food Log & Adaptive Nutrition Coach**: Synchronized day strip across tabs, meal sections or hour timeline, customizable top-4 nutrient columns, C:P meal ratings, collapsible recipe ingredient rows with in-place recipe **Alter** and **Explode**, on-device Apple Intelligence meal naming & short ingredient labels, dining **Places** grouping, **Supplements** stacks & check-in prompts, multi-mode Food Logger (Barcode Scan, Photo, Voice **Ramble**, USDA + Open Food Facts + branded search, Library, Quick Add), and an expenditure & weight-trend coaching engine.
- **Workouts, Programs & Smart Progression**: 1,345-exercise catalog with custom exercises, multi-cycle periodized programs & Smart Generation, gym equipment profiles with loadable weight snapping, mid-session Smart Progression (`Auto` / `Previous` + comparable-lift starting weight estimation), warm-up automation, supersets/circuits, rest timers, RIR & partial-rep logging, visual barbell plate calculator, and `.xlsx` import/export.
- **3D Metal Exercise Animation Engine (`exercise-motion/`)**: Inverse-dynamics biomechanical solver on a 47-DOF anatomical rig with 170 canonical Blender-built machines & props (239 GLBs), per-frame muscle/tendon activation shading, and baked binary exports rendered natively in Metal across 420+ exercises (inline, fullscreen interactive orbit/pan/zoom, thumbnails, and streamed frames to Apple Watch).
- **Apple Watch, Live Activities & Widgets**: Standalone watchOS workout app with Digital Crown controls, plate legends, rest haptics, and streamed 3D rep loops; Lock Screen, Dynamic Island, and Watch Smart Stack Live Activities; Home Screen & Lock Screen nutrition, steps, and Quick Action widgets plus Control Center controls.
- **Pings & Chronological Day Timeline**: Fast boolean and discrete-scale pings plus timeline notes logged from a morphing Liquid Glass drawer, interleaved automatically with meals, workouts, weigh-ins, sleep, and Health activities.
- **Offline-First Sync & Agent API**: Local GRDB SQLite store synced via [`sync-engine`](https://github.com/smirea/sync-engine) to a single Cloudflare Durable Object with daily R2 backups. Bots and AI coaches can call every agent operation over Streamable HTTP MCP at `/api/mcp` or use REST. They get a self-describing entry point at `GET /api` with domain guide, current snapshot, muscle recovery model, derived nutrition/workout metrics, and full OpenAPI 3.1 schema.

---

## Repository Structure

| Path | Role |
| --- | --- |
| `app-ios/` | Native SwiftUI iPhone app (`Sources/App`), Apple Watch app (`Sources/Watch`), Live Activity & widgets (`Sources/Widgets`), shared design tokens/models (`Sources/Shared`), and Mac-testable `Core` package (`Sources/Core`, `CoreTests/`) |
| `server/` | Shared fetch API (`src/api.ts`) running locally on Bun (`src/index.ts`) and in production on Cloudflare Workers + SQLite Durable Objects (`src/worker.ts`) |
| `shared/` | Shared Drizzle SQLite schema (`db/schema.ts`), validators, and Garmin metric helpers |
| `exercise-motion/` | Bun + Three.js + Blender 3D exercise animation solver, QA validators, web viewer, and Metal export pipeline |
| `app-web/` | React + Vite + TanStack Router web client scaffold |
| `docs/decisions/` | Architecture and product decision log ([index](docs/decisions/README.md)) |

---

## Getting Started

Requires [Bun](https://bun.sh), Xcode (for `app-ios/`), and the global `@stefan.inc/env-manager` CLI.

```sh
bun install
env-manager down               # or `env-manager gen --local` without AWS access
bun run start                  # web client and API server, with watch/reload
bun run start:client           # web client only
bun run start:server           # Bun API server over local .data/<checkout>.sqlite
```

### Connect an agent

In the iPhone app, open **Settings > API Tokens**, create a token and choose **Copy Setup for an Agent**. Existing tokens work too. Configure a Streamable HTTP server at `https://a-better-me.stf.lol/api/mcp` with the private header `Authorization: Bearer <token>`. Use a dedicated thread or project unless you want the tools everywhere. `GET /api` without a token gives setup instructions for T3 Code, Claude Code, Codex, Grok and Antigravity.

Start with `getOverview` and pass your IANA time zone as `tz`. Set `includeGuide` to true for the domain guide. Each tool name matches its OpenAPI operation ID. For example, `patchGymsById` takes `{"id":"<gym id>","body":{"name":"Studio"}}`. Any write takes effect immediately and syncs to your devices. Revoking a token disables both interfaces once the phone syncs.

The API server serves sync and Agent API routes under `/api/*` (`GET /api` explains token setup; `GET /api/openapi.json` serves the OpenAPI 3.1 spec behind a bearer token). After modifying `shared/db/schema.ts`, run `bun run generate` to regenerate the Swift sync schema.

### iOS & Apple Watch

`app-ios/` contains the Xcode project, Swift `Core` package, and executable `scripts/run` launcher:

```sh
bun run start:ios --targets
bun run start:ios -t simulator               # build, install, and watch on the worktree simulator
bun run start:ios -t simulator --health on   # also seed Apple Health steps, sleep, and weigh-ins
bun run start:ios -t simulator --pair-watch  # pair and launch the companion Apple Watch app
```

Debug simulator builds automatically seed realistic mock data (`DevSeed`) on first launch; pass `--no-seed` for an empty store. With `bun run start:server` running, open **Settings → Assets** in the simulator once to download the local exercise photos and baked 3D Metal animations. See [`app-ios/README.md`](app-ios/README.md) and [`app-ios/AGENTS.md`](app-ios/AGENTS.md) for signing, TestFlight archiving, and native testing (`swift test`).

### 3D Exercise Motion Viewer

```sh
bun run motion:serve           # build and serve the live Three.js viewer at http://localhost:6162/
bun run motion:export          # bake 3D reps into app-ios/Assets/ExerciseMotion/
```

---

## Environment

`env-manager` manages one root `.env` schema with named directory targets (`app-web`, `server`, `app-ios`, `scripts`). Edit local values only in the root `.env.local`, then run `env-manager gen --local` to project `app-web/.env.local`, `server/.env.local`, `scripts/.env.local`, each target's generated reader (`app-web/src/env.ts`, `server/src/env.ts`, `scripts/env.ts`), and `app-ios/Config/LocalSecrets.xcconfig` plus `app-ios/Config/check-env.sh`.

Values live in AWS Secrets Manager under project `a-better-me` (`dev` and `prod`):

```sh
env-manager env set dev        # select environment and download values
env-manager down               # pull latest values
env-manager up                 # push edited root .env.local values
```

Without AWS access, `env-manager gen --local` generates everything from schema defaults. A git-ignored `.env.override` pins per-checkout ports for worktrees. Keep `.env`, generated TypeScript readers (`src/env.ts`, `scripts/env.ts`), and `app-ios/Config/check-env.sh` tracked, and ignore all `.env.local` files and generated Swift xcconfigs. Release iOS builds take `API_URL` and `OWNER_TOKEN` from `prod` via `bun run env:ios`.
