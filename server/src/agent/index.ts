import { bearerToken, type Space, type SqlDriver } from "sync-engine/core";
import { z } from "zod";
import { isOwner, sha256Hex } from "../auth";
import { ApiError, drain, errorResponse as error } from "../http";
import {
  AGENT_TOKEN_PREFIX,
  agentPath,
  agentUnauthorized,
  unauthenticatedAgentRoot,
} from "./auth";
import { openDb, type Db } from "./db";
import * as M from "./models";
import { openApi } from "./openapi";
import type { Method, Route } from "./route";
import { agentRoutes, snapshot } from "./routes";

/**
 * What runs the agent API: the space's own host, since bot tokens and every row live in it. `publish` tells every
 * device to pull after a request that advanced the space's head.
 */
type AgentHost = {
  space: Space;
  driver: SqlDriver;
  ownerToken: string;
  geminiApiKey: string | null;
  publish(head: number): void;
  /** What the routes read as now; tests pass a clock they control. */
  clock?: () => Date;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Actor = { kind: "owner" } | { kind: "bot"; id: string; name: string };

async function authenticate(request: Request, db: Db, ownerToken: string): Promise<Actor | null> {
  const token = bearerToken(request);
  if (!token) return null;
  if (await isOwner(request, ownerToken)) return { kind: "owner" };
  if (!token.startsWith(AGENT_TOKEN_PREFIX) || token.length <= AGENT_TOKEN_PREFIX.length)
    return null;
  const row = db.all("api_tokens", "token_hash = ?", [await sha256Hex(token)])[0];
  return row ? { kind: "bot", id: row.id, name: row.name } : null;
}

const guide = (base: string) => `# A Better Me agent API

The owner's workout and nutrition data, as the iOS app holds it. Every write here lands on the server at once and reaches the phone on its next sync, within seconds while the app is open. The last write to a field wins.

## Model

- **Exercises** are the catalog (read-only, about 1,350 MacroFactor exercises) plus the owner's \`custom-\` exercises. Blocks refer to exercises by id, so look ids up with \`GET /exercises?q=bench\`. \`GET /exercises/{id}/history\` lists every logged set of one exercise with its estimated 1-RM, the input for progression.
- **Templates** are reusable workouts: an ordered list of blocks. A block holds one exercise, or several for a superset. Each exercise has sets, and a set has a \`type\`, an optional \`target\` (rep range, RIR, weight, duration), and an optional \`restSeconds\`.
- **Sessions** are logged workouts: the same block tree, where each completed set carries a \`log\` (weight, reps, RIR). \`endedAt: null\` means in progress, and at most one session can be. Each session carries read-only \`stats\`: duration, working sets, volume, sets per muscle, and per-exercise bests, derived as the app derives them.
- **Programs** are a cycle of days repeated \`cycles\` times. A day is a template (\`templateID\`) or a rest day. Program templates have \`programId\` set and may carry \`cycleTargets\`, the sets of each cycle. At most one program is active; \`GET /programs/{id}\` says which day is up next, and its \`muscleEffects\` give each day's and cycle's planned sets per muscle and how recovered each muscle is when its day comes.
- **Muscles**: an exercise loads its \`primaryMuscles\` 1 set and its \`secondaryMuscles\` 0.5 per working set, the sets per muscle the app's body maps show. \`GET /muscle-effects\` lists every exercise's muscles with the TypeScript module that computes load and recovery, dependency-free, to run on a draft before writing it; \`GET /muscle-recovery\` applies it to the logged workouts.
- **Gyms** are places to train and the equipment each has, keyed by ids from \`GET /equipment\`. \`GET /exercises?gymId=\` lists what a gym can do.
- **Settings** hold the display weight unit, the default rest per exercise category, the profile, and the Nutrition settings.
- **Food log**: each logged food is an entry at a \`day\` and \`minute\`, holding a snapshot of the food and a \`serving\`; there are no meals. \`GET /food-log/{day}\` is one day with its totals and target, \`GET /food-log?from=&to=\` a range of them. A day row (\`PUT /nutrition-days/{day}\`) marks it \`fasted\` or \`partial\`, or sets an \`override\` whose amounts replace the logged ones.
- **Foods and recipes** are what the owner logs from: custom foods, cached USDA and Open Food Facts foods, and recipes, whose nutrition derives from their ingredients. Log one with \`POST /food-entries\` and \`foodId\` or \`recipeId\`.
- **Places** are where the owner eats out: restaurants, cafés, food trucks, market stalls (\`GET /places?q=\`). A place's menu items are custom foods and recipes with its \`placeId\`; they list on the place's page in the app, never in the library's Foods or Recipes, so a restaurant dish is never a plain recipe. An entry's \`placeId\` says where it was eaten, and its \`linkedId\` says which custom food or recipe it follows: editing a followed item rewrites every entry that follows it, while an entry without \`linkedId\` is a copy that never changes.
- **Strategy**: a nutrition plan sets the goal, coaching program, and seven daily targets (Monday first) from its day until the next plan's. Per-nutrient goals set micronutrient bounds from a day on.
- **Supplements** are the pills, injections, and supplement groups (\`members\` non-empty) the owner takes: a label (\`serving\`, \`components\` per serving), optional priority reminder (\`notify\`, \`notifyMinute\`), and \`regimens\`, the plan over time (a dose of \`count\` servings every day, on ISO weekdays, every few days, or as needed, at a time of day, with pauses). \`PUT /supplements/{id}/plan\` changes it from a day on, as the app does, keeping the old dose in the history. What happened on a day is a dose row (\`PUT /supplements/{id}/doses/{day}\`: taken, skipped, or planned at another amount, with optional \`alterations\` when a group dose skipped or adjusted members); a day without one is whatever the plan says. A supplement's \`tags\` are ids in the \`tags\` table and its \`images\` are picture ids; read tags in \`GET /export\`.
- **Body metrics** are visual body fat, tape measurements, and the day's steps, flights climbed, and walking distance, one value per day and kind, beside the weigh-ins.
- **Apple Health** is mirrored by the phone: its weigh-ins land in \`/body-weights\` and its daily steps, flights climbed, and walking distance in \`/body-metrics\`, each with \`source: "healthkit"\`, as of the last time the app was open. They are read-only here, because only Health can change its own readings: a PATCH, PUT, or DELETE of one answers 409. Change it in the Health app, and the phone copies the change on its next open. Rows with \`source: "manual"\` are yours to write. Workouts and sleep other apps (Garmin Connect, WHOOP, the Watch) wrote to Health are in \`/health-activities\` and \`/health-sleeps\`, read-only, one row per session even when several apps recorded it.
- **Insights** are what the app computes instead of storing, recomputed on every call: \`GET /weight-trend\` (MacroFactor's trend weight), \`GET /expenditure\` (the daily TDEE estimate), \`GET /maintenance\` (the maintenance Strategy sets targets from, with the stretches, adjustments, and excluded days behind it), and \`GET /training-summary\` (sets per muscle, volume, and bests over a range). Pass \`tz\`, the owner's time zone, so days match the phone's; \`GET /api?tz=\` takes it too, and without it today is the UTC day. \`GET /export\` returns every stored row at once.

## Conventions

- Weights are always kilograms (\`weightKg\`), whatever \`settings.weightUnit\` displays. Durations are seconds; distances are meters; tape measurements are centimeters; energy is kcal.
- Nutrients are sparse maps keyed by id (\`k\` kcal, \`p\`, \`f\`, \`c\`, \`nc\` grams, USDA numbers such as \`291\` fiber, and the app's own \`sa\` sugar alcohols with \`er\`, \`xy\`, \`ma\`, \`so\` (erythritol, xylitol, maltitol, sorbitol) and \`au\` allulose, in grams). Net carbs not reported are carbs less fiber, sugar alcohols, and allulose. An amount eaten is the snapshot's nutrients times \`measure.servings * quantity / measure.quantity\`.
- Days are \`YYYY-MM-DD\` and never move through a time zone. Day-keyed rows (nutrition days, plans, body metrics, nutrient goals) are set with PUT, which replaces the value for that key.
- Instants are ISO 8601. Ids are UUIDs, generated by the server when you omit them; compare them case-insensitively. A create given an id that exists answers 409.
- PATCH sets only the fields you send. A JSON tree such as \`blocks\`, \`days\`, or \`equipment\` is replaced whole, so read it, change it, and send it back.
- Lists that page (\`limit\`, \`offset\`) answer \`{ total, items }\`; the others answer an array.
- Errors answer \`{ ok: false, error, issues? }\` with 400 for a bad request, 401 for a missing or revoked token, 404 for an unknown id, 409 for a conflict or a write to a read-only Apple Health row, and 422 for a reference to something that does not exist.

## Common tasks

- Review recent training: \`GET /sessions?limit=10\`, then \`GET /exercises/{id}/history\` for the lifts that matter, and \`GET /training-summary?from=\` per week for volume per muscle.
- Build a program: \`POST /programs\` with \`days\`, each \`{ "template": { "name", "blocks" } }\` or \`{}\` for rest, and \`"activate": true\`. Check its \`muscleEffects\`: \`weeklyMuscleSets\` for volume and \`underRecovered\` for days that train a muscle too soon.
- Adjust the next workouts: \`PATCH /templates/{id}\` with the changed \`blocks\`.
- Log a workout done elsewhere: \`POST /sessions\` with \`startedAt\`, \`endedAt\`, and blocks whose sets have \`log\`.
- Review eating against targets: \`GET /food-log?from=&to=\` gives each day's totals beside its target, and \`GET /weight-trend\` and \`GET /expenditure\` show what it did.
- Log a meal: \`POST /food-entries\` per food, each with a \`food\` snapshot or a \`foodId\`, and the same \`day\` and \`minute\`.
- Log a meal eaten out: find the place (\`GET /places?q=\`, else \`POST /places\` with its name, \`kind\`, and \`mapsUrl\`), read its menu (\`GET /places/{id}\`) and reuse the items already there. Add what may be ordered again as a menu item: \`POST /foods\` with \`placeId\` for published or estimated per-serving nutrition, or \`POST /recipes\` with \`placeId\` when components explain the estimate. Name an item as the menu does, without the place's name. Then log the order in one \`POST /places/{id}/visits\`; a shared dish is a fractional serving, a second drink a second item, and a one-off a \`food\` snapshot.

Base URL: ${base}. The OpenAPI 3.1 document below lists every operation and schema.`;

function match(routes: Route[], method: string, path: string) {
  for (const route of routes) {
    if (route.method !== (method as Method)) continue;
    const names: string[] = [];
    const pattern = new RegExp(
      `^${route.path.replaceAll(/\{(\w+)\}/g, (_, name: string) => (names.push(name), "([^/]+)"))}$`,
    );
    const found = pattern.exec(path);
    if (found)
      return {
        route,
        params: Object.fromEntries(
          names.map((name, index) => {
            const value = decodeURIComponent(found[index + 1]!);
            return [name, UUID.test(value) ? value.toLowerCase() : value];
          }),
        ),
      };
  }
  return undefined;
}

/**
 * Every `/api` route but the sync engine's. `GET /api` is the entry point: without a token it explains how to get one,
 * with a token it returns the guide, a snapshot of the owner's state, and the OpenAPI document. Every other route,
 * `/openapi.json` included, answers a bare 401 without a token.
 */
export function agentApi(host: AgentHost): (request: Request) => Promise<Response> {
  const routes = agentRoutes({ geminiApiKey: host.geminiApiKey });
  return async (request) => {
    if (request.method === "GET" || request.method === "HEAD") {
      return answer(request, host, routes);
    }
    const before = host.space.head();
    const response = await answer(request, host, routes);
    const head = host.space.head();
    if (head > before) host.publish(head);
    return response;
  };
}

async function answer(request: Request, host: AgentHost, routes: Route[]): Promise<Response> {
  const url = new URL(request.url);
  const base = `${url.origin}/api`;
  const path = agentPath(url.pathname);
  const db = openDb(host.space, host.driver);

  const actor = await authenticate(request, db, host.ownerToken);
  if (!actor && request.method === "GET" && path === "") {
    return unauthenticatedAgentRoot(url.origin);
  }
  if (!actor) return agentUnauthorized(request);
  if (request.method === "GET" && path === "/openapi.json")
    return Response.json(openApi(routes, base, guide(base)));
  if (request.method === "GET" && path === "") {
    const tz = M.timeZone.safeParse(url.searchParams.get("tz") ?? undefined);
    if (!tz.success) return error(400, "tz must be an IANA time zone, such as America/New_York");
    return Response.json({
      name: "A Better Me",
      authenticated: true,
      actor,
      baseUrl: base,
      guide: guide(base),
      state: snapshot(db, tz.data, (host.clock?.() ?? new Date()).toISOString()),
      openapi: openApi(routes, base, guide(base)),
    });
  }
  const found = match(routes, request.method, path);
  if (!found) {
    await drain(request);
    return error(404, `No route ${request.method} /api${path}. GET ${base} lists every route.`);
  }
  const { route, params } = found;
  try {
    let raw: unknown;
    if (route.body) {
      try {
        const text = await request.text();
        raw = text.trim() ? JSON.parse(text) : {};
      } catch {
        return error(400, "The body must be JSON");
      }
    }
    const result = await route.run({
      db,
      params,
      query: (route.query ?? z.object({})).parse(Object.fromEntries(url.searchParams)),
      body: route.body?.parse(raw),
      now: (host.clock?.() ?? new Date()).toISOString(),
    });
    return Response.json(result);
  } catch (caught) {
    if (caught instanceof ApiError) return error(caught.status, caught.message);
    if (caught instanceof z.ZodError) {
      const issues = caught.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));
      return error(400, "Invalid request", issues);
    }
    throw caught;
  }
}
