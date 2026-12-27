import { bearerToken, type Space, type SqlDriver } from "sync-engine/core";
import { z } from "zod";
import { isOwner, sha256Hex } from "../auth";
import { ApiError, drain, errorResponse as error } from "../http";
import type { Author, Keeper } from "../food/keeper";
import type { FoodHost } from "../food/routes";
import { AGENT_TOKEN_PREFIX, agentPath, agentUnauthorized, unauthenticatedAgentRoot } from "./auth";
import { openDb, openTables, type Tables } from "./db";
import * as M from "./models";
import { openApi } from "./openapi";
import { mcpApi } from "./mcp";
import type { Route } from "./route";
import { agentRoutes, snapshot } from "./routes";

/**
 * What runs the agent API: the space's own host, since bot tokens and every row live in it. `publish` tells every
 * device to pull after a request that advanced the space's head.
 */
type AgentHost = FoodHost & {
  space: Space;
  driver: SqlDriver;
  keeper: Keeper;
  ownerToken: string;
  publish(head: number): void;
  /** What the routes read as now; tests pass a clock they control. */
  clock?: () => Date;
};

type Actor = { kind: "owner" } | { kind: "bot"; id: string; name: string };

async function authenticate(request: Request, tables: Tables, ownerToken: string): Promise<Actor | null> {
  const token = bearerToken(request);
  if (!token) return null;
  if (await isOwner(request, ownerToken)) return { kind: "owner" };
  if (!token.startsWith(AGENT_TOKEN_PREFIX) || token.length <= AGENT_TOKEN_PREFIX.length)
    return null;
  const row = tables.all("api_tokens", "token_hash = ?", [await sha256Hex(token)])[0];
  return row ? { kind: "bot", id: row.id, name: row.name } : null;
}

const domainGuide = `# A Better Me agent API

The owner's workout and nutrition data, as the iOS app holds it. Every write here lands on the server at once and reaches the phone on its next sync, within seconds while the app is open. The last write to a field wins.

## Model

- **Exercises** are the catalog (read-only, about 1,350 MacroFactor exercises) plus the owner's \`custom-\` exercises. Blocks refer to exercises by id, so look ids up with \`GET /exercises?q=bench\`. \`GET /exercises/{id}/history\` lists every logged set of one exercise with its estimated 1-RM, the input for progression.
- **Templates** are reusable workouts: an ordered list of blocks. A block holds one exercise, or several for a superset. Each exercise has sets, and a set has a \`type\`, an optional \`target\` (rep range, RIR, weight, duration), and an optional \`restSeconds\`.
- **Sessions** are logged workouts: the same block tree, where each completed set carries a \`log\` (weight, reps, RIR). \`endedAt: null\` means in progress, and at most one session can be. Each session carries read-only \`stats\`: duration, working sets, volume, sets per muscle, and per-exercise bests, derived as the app derives them.
- **Programs** are a cycle of days repeated \`cycles\` times. A day is a template (\`templateID\`) or a rest day. Program templates have \`programId\` set and may carry \`cycleTargets\`, the sets of each cycle. At most one program is active; \`GET /programs/{id}\` says which day is up next, and its \`muscleEffects\` give each day's and cycle's planned sets per muscle and how recovered each muscle is when its day comes.
- **Muscles**: an exercise loads its \`primaryMuscles\` 1 set and its \`secondaryMuscles\` 0.5 per working set, the sets per muscle the app's body maps show. \`GET /muscle-effects\` lists every exercise's muscles with the TypeScript module that computes load and recovery, dependency-free, to run on a draft before writing it; \`GET /muscle-recovery\` applies it to the logged workouts.
- **Gyms** are places to train and the equipment each has, keyed by ids from \`GET /equipment\`. \`GET /exercises?gymId=\` lists what a gym can do.
- **Settings** hold the display weight unit, the default rest per exercise category, the profile, and the Nutrition settings.
- **Foods** are everything that can be eaten, each stored once: \`plain\` (eggs, olive oil: any brand), \`product\` (one brand's own), \`dish\` (from a restaurant or store, ready to eat), and \`recipe\` (made of components). \`GET /foods?q=\` finds them, and \`GET /foods/{id}\` reads one whole. A food's numbers are in its *versions*: \`per\` an amount, \`nutrients\` of its own, \`components\` with an amount each, or both. New logs use the current version, and past ones keep the version they ate. The generic foods everyone knows are found too, with USDA's numbers and \`saved: false\`, and using one saves it: never type their numbers.
- **Amounts** are \`{ "quantity": 2, "unit": "large" }\`. A unit is a weight or volume (\`g\`, \`oz\`, \`mL\`, \`cup\`...), the id of one of the food's \`sizes\`, \`container\` for a package, or \`serving\` when its numbers are per serving. A weight is what was on the plate, after any \`changes\`; anything else counts the food as it is made. A food's \`units\` lists every one it takes, and so does the error for a wrong one.
- **Packages** are barcodes (\`GET /food-packages/{barcode}\`). Many can be one food: a package a serving of which counts the same as a plain food's is that food, and keeps its own label. With a barcode, \`POST /foods\` with only \`{ "package": { "barcode" } }\` finds its food or looks it up and saves it; you never need to type its label.
- **Food log**: an entry is a \`portion\` at a \`day\` and \`minute\`: a food's version, an amount, and what was different (\`changes\`). It holds no copy, so correcting a food corrects every day it was eaten. There are no meals. \`GET /food-log/{day}\` is one day with its totals and target, \`GET /food-log?from=&to=\` a range of them. An entry that can't be added up is left out of the totals and named in \`unresolved\`, with why. A day row (\`PUT /nutrition-days/{day}\`) marks it \`fasted\` or \`partial\`, or sets an \`override\` whose amounts replace the logged ones.
- **Changing a food** that was eaten asks what you mean: \`PATCH /foods/{id}\` answers 409 with the days that would move until you send \`apply: "fix"\` (it was wrong, past days follow) or \`"from_now_on"\` (it changed, past days stay; with \`since\`, the days from then on follow). For two changes with \`since\`, send the older one first. Either way every recipe made with it follows. \`dryRun: true\` previews any food change, merge, split, or undo. Every write to foods and entries answers with the id of its \`change\`, and \`POST /food-changes/{id}/undo\` takes it back. \`GET /food-changes\` lists them with who made each and why (send a \`reason\`). Foods are never deleted, only archived.
- **Places** are where the owner eats out: restaurants, cafés, food trucks, market stalls (\`GET /places?q=\`). A place's menu is the foods with its \`placeId\`; they list on the place's page in the app, not in the library. Starbucks, Chick-fil-A, Whole Foods Prepared Foods, and H-E-B Prepared Meals are places already, with their whole menu, before the owner has been there. An entry's \`placeId\` says where it was eaten.
- **Strategy**: a nutrition plan sets the goal, coaching program, and seven daily targets (Monday first) from its day until the next plan's. Per-nutrient goals set micronutrient bounds from a day on.
- **Supplements** are the pills, injections, and supplement groups (\`members\` non-empty) the owner takes: a label (\`serving\`, \`components\` per serving), optional priority reminder (\`notify\`, \`notifyMinute\`), and \`regimens\`, the plan over time (a dose of \`count\` servings every day, on ISO weekdays, every few days, or as needed, at a time of day, with pauses). \`PUT /supplements/{id}/plan\` changes it from a day on, as the app does, keeping the old dose in the history. What happened on a day is a dose row (\`PUT /supplements/{id}/doses/{day}\`: taken, skipped, or planned at another amount, with optional \`alterations\` when a group dose skipped or adjusted members); a day without one is whatever the plan says. A supplement's \`tags\` are ids in the \`tags\` table and its \`images\` are picture ids; read tags in \`GET /export\`.
- **Body metrics** are visual body fat, tape measurements, and the day's steps, flights climbed, and walking distance, one value per day and kind, beside the weigh-ins.
- **Apple Health** is mirrored by the phone: its weigh-ins land in \`/body-weights\` and its daily steps, flights climbed, and walking distance in \`/body-metrics\`, each with \`source: "healthkit"\`, as of the last time the app was open. They are read-only here, because only Health can change its own readings: a PATCH, PUT, or DELETE of one answers 409. Change it in the Health app, and the phone copies the change on its next open. Rows with \`source: "manual"\` are yours to write. Workouts and sleep other apps (WHOOP, the Watch) wrote to Health are in \`/health-activities\` and \`/health-sleeps\`, read-only, one row per session even when several apps recorded it. Read individual symptom samples in \`/health-symptoms\`. A zero means the person explicitly reported absence or no change. Daily blood glucose curves from CGMs (e.g. Lingo, Stelo) land in \`/health-glucose\` as compact \`[epochSec, mgDl]\` series, read-only.
- **WHOOP** telemetry is synced hourly on Cloudflare into \`/whoop-days\` (strain, recovery, HRV, RHR, sleep stages, native 0.0–3.0 stress curve, 1-minute HR, and \`keyStats\`: the statistics its app shows, with their 30-day baselines), \`/whoop-activities\` (workouts with 6-second HR), and \`/whoop-strain-graph\` (cached strain graph dataset with lossless 6s/60s/600s heart rate). All read-only.
- **Insights** are what the app computes instead of storing, recomputed on every call: \`GET /weight-trend\` (MacroFactor's trend weight), \`GET /expenditure\` (the daily TDEE estimate), \`GET /maintenance\` (the maintenance Strategy sets targets from, with the stretches, adjustments, and excluded days behind it), and \`GET /training-summary\` (sets per muscle, volume, and bests over a range). Pass \`tz\`, the owner's time zone, so days match the phone's; \`GET /api?tz=\` takes it too, and without it today is the UTC day. \`GET /export\` returns every stored row at once.

## Conventions

- Weights are always kilograms (\`weightKg\`), whatever \`settings.weightUnit\` displays. Durations are seconds; distances are meters; tape measurements are centimeters; energy is kcal.
- Nutrients are sparse maps keyed by id (\`k\` kcal, \`p\`, \`f\`, \`c\`, \`nc\` grams, USDA numbers such as \`291\` fiber, and the app's own \`sa\` sugar alcohols with \`er\`, \`xy\`, \`ma\`, \`so\` (erythritol, xylitol, maltitol, sorbitol) and \`au\` allulose, in grams). Net carbs not reported are carbs less fiber, sugar alcohols, and allulose.
- Days are \`YYYY-MM-DD\` and never move through a time zone. Day-keyed rows (nutrition days, plans, body metrics, nutrient goals) are set with PUT, which replaces the value for that key.
- Instants are ISO 8601. Ids are UUIDs, generated by the server when you omit them; compare them case-insensitively. A create given an id that exists answers 409, except foods and food entries, where sending the same thing again answers the one there is, and an entry that differs is refused with how.
- PATCH sets only the fields you send. A JSON tree such as \`blocks\`, \`days\`, or \`equipment\` is replaced whole, so read it, change it, and send it back.
- Lists that page (\`limit\`, \`offset\`) answer \`{ total, items }\`, and \`GET /food-entries\` \`{ more, items }\`; the others answer an array.
- Errors answer \`{ ok: false, error, issues? }\`, where \`error\` says what would be right, with 400 for a bad request, 401 for a missing or revoked token, 404 for an unknown id, 409 for a conflict, a food change that needs \`apply\` (with its \`impact\`), or a write to a read-only Apple Health row, and 422 for a reference to something that does not exist or an amount that can't be added up.

## Common tasks

- Review recent training: \`GET /sessions?limit=10\`, then \`GET /exercises/{id}/history\` for the lifts that matter, and \`GET /training-summary?from=\` per week for volume per muscle.
- Build a program: \`POST /programs\` with \`days\`, each \`{ "template": { "name", "blocks" } }\` or \`{}\` for rest, and \`"activate": true\`. Check its \`muscleEffects\`: \`weeklyMuscleSets\` for volume and \`underRecovered\` for days that train a muscle too soon.
- Adjust the next workouts: \`PATCH /templates/{id}\` with the changed \`blocks\`.
- Log a workout done elsewhere: \`POST /sessions\` with \`startedAt\`, \`endedAt\`, and blocks whose sets have \`log\`.
- Review eating against targets: \`GET /food-log?from=&to=\` gives each day's totals beside its target, and \`GET /weight-trend\` and \`GET /expenditure\` show what it did.
- Log a meal: find each food (\`GET /foods?q=\`, or \`POST /foods\`, which finds it or makes it; its \`lastPortion\` is an item that logs it as it was last eaten), then one \`POST /food-entries\` with the \`day\`, \`minute\`, and every food as an item: \`{ "foodId", "amount", "changes"? }\`. In \`changes\`, \`{ "id": "dressing", "part": 0 }\` left the dressing out, \`{ "id": "rice", "foodId", "amount" }\` had another food in its place, and \`{ "foodId", "amount" }\` without an \`id\` added one. What a component is \`instead\` of is left out with it: \`{ "id": "cheddar", "part": 0 }, { "id": "swiss", "part": 1 }\`. Such an \`amount\` is what was eaten in that entry, not what the whole recipe holds. To copy an entry, send its \`food.id\` as \`foodId\`, or its \`portion.product\` as \`barcode\`, with the \`amount\` and \`changes\`. Something not worth a food is \`{ "quickAdd": { "name", "nutrients" } }\`. Send your own \`id\` per item so a retry logs nothing twice.
- Log a meal eaten out: find the place (\`GET /places?q=\`, else \`POST /places\` with its name, \`kind\`, and \`mapsUrl\`), read its menu (\`GET /places/{id}\`) and reuse the dishes already there. The menus of Starbucks, Chick-fil-A, and the prepared foods of Whole Foods and H-E-B are in \`GET /food-database/search?q=\`: log an item by its \`food.id\`, and what it can be ordered with is in its components. Add what may be ordered again with \`POST /foods\`, \`kind: "dish"\` and the \`placeId\`, named as the menu does without the place's name: \`version.nutrients\` with \`source: "published"\` or \`"estimate"\`, and \`components\` when they explain it or can be left out (\`optional\`). A shared dish is a fraction of a \`serving\`, a second drink a quantity of 2.
- Correct a food: \`PATCH /foods/{id}\` with only what changes (\`{ "version": { "nutrients": { "p": 24 } } }\` leaves the other numbers alone) and \`dryRun: true\`, read the \`impact\`, then send it with \`apply\` and a \`reason\`.
- Tidy the food data: \`GET /food-health\` lists what to fix. Merge duplicates with \`POST /foods/{id}/merge\`, and take a wrong package out with \`POST /foods/{id}/split\`. Both are refused if any logged entry would add up differently.`;

const guide = (base: string) =>
  `${domainGuide}\n\nBase URL: ${base}. The OpenAPI 3.1 document below lists every operation and schema.`;

/** What is wrong when the URL has a query field its route doesn't know: ignored, a misspelled filter would match everything. */
function unknownField(url: URL, route: string, known: string[]) {
  const name = [...url.searchParams.keys()].find((one) => !known.includes(one));
  if (name === undefined) return undefined;
  return `${route} takes no "${name}" in its URL. ${known.length ? `It takes ${known.join(", ")}` : "It takes nothing there"}`;
}

/** What is wrong, and for one of several shapes ("Invalid input"), what the closest of them lacks. */
function wrong(issue: z.core.$ZodIssue): string {
  if (issue.code === "unrecognized_keys" && issue.keys.includes("product")) return `${issue.message}. A package is named by its \`barcode\``;
  if (issue.code !== "invalid_union" || !issue.errors.length) return issue.message;
  const least = Math.min(...issue.errors.map((errors) => errors.length));
  const said = issue.errors.flatMap((errors) =>
    errors.length > least
      ? []
      : errors.map((one) => (one.message.endsWith("received undefined") ? `needs \`${one.path.join(".")}\`` : [one.path.join("."), wrong(one)].filter(Boolean).join(": "))).join(", "),
  );
  return said.join(", or ");
}

function match(routes: Route[], method: string, path: string) {
  for (const route of routes) {
    if (route.method !== method) continue;
    const found = route.pattern.exec(path);
    if (found) {
      const params = Object.fromEntries(
        route.pathParams.map((name, i) => [name, decodeURIComponent(found[i + 1])]),
      );
      return { route, params };
    }
  }
  return undefined;
}

/**
 * Every `/api` route but the sync engine's. `GET /api` is the entry point: without a token it explains how to get one,
 * with a token it returns the guide, a snapshot of the owner's state, and the OpenAPI document. Every other route,
 * `/openapi.json` included, answers a bare 401 without a token.
 */
export function agentApi(host: AgentHost): (request: Request) => Promise<Response> {
  const routes = agentRoutes(host, domainGuide);
  const tables = openTables(host.driver);
  const dbFor = (author: Author) =>
    openDb(host.space, host.driver, { as: (write, restores) => host.keeper.as(author, write, restores), change: () => author.change ?? null });
  const now = () => (host.clock?.() ?? new Date()).toISOString();

  async function execute(by: string, route: Route, args: Record<string, unknown>) {
    // A streamed MCP response can start before a write finishes. Publish when the operation completes.
    const before = route.method === "GET" ? undefined : host.space.head();
    try {
      const { body, ...query } = route.input.parse(args);
      const params: Record<string, string> = {};
      for (const name of route.pathParams) {
        params[name] = query[name] as string;
        delete query[name];
      }
      const reason = (body as { reason?: string } | undefined)?.reason;
      const data = await route.run({ db: dbFor({ by, reason }), params, query, body, now: now() });
      return { status: 200, data };
    } catch (caught) {
      if (caught instanceof ApiError)
        return { status: caught.status, data: { ok: false, error: caught.message, ...caught.details } };
      if (caught instanceof z.ZodError) {
        const issues = caught.issues.map((issue) => ({ path: (issue.path[0] === "body" ? issue.path.slice(1) : issue.path).join("."), message: wrong(issue) }));
        return { status: 400, data: { ok: false, error: "Invalid request", issues } };
      }
      throw caught;
    } finally {
      if (before !== undefined) {
        const head = host.space.head();
        if (head > before) host.publish(head);
      }
    }
  }

  const mcp = mcpApi(routes, host.report);
  return async (request) => {
    const url = new URL(request.url);
    const base = `${url.origin}/api`;
    const path = agentPath(url.pathname);

    const actor = await authenticate(request, tables, host.ownerToken);
    if (!actor && request.method === "GET" && path === "") {
      return unauthenticatedAgentRoot(url.origin);
    }
    if (!actor) return agentUnauthorized(request);
    const by = actor.kind === "owner" ? "owner" : actor.name;
    if (path === "/mcp") return mcp(request, (route, args) => execute(by, route, args));
    if (request.method === "GET" && (path === "/openapi.json" || path === "")) {
      const unknown = unknownField(url, `GET /api${path}`, path ? [] : ["tz"]);
      if (unknown) return error(400, unknown);
    }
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
        state: snapshot(dbFor({ by }), tz.data, now()),
        openapi: openApi(routes, base, guide(base)),
      });
    }
    const found = match(routes, request.method, path);
    if (!found) {
      await drain(request);
      return error(404, `No route ${request.method} /api${path}. GET ${base} lists every route.`);
    }
    const { route, params } = found;
    const args: Record<string, unknown> = params;
    const unknown = unknownField(url, `${route.method} ${route.path}`, Object.keys(route.query?.shape ?? {}));
    if (unknown) {
      await drain(request);
      return error(400, unknown);
    }
    for (const [name, value] of url.searchParams) args[name] = value;
    if (route.body) {
      try {
        const text = await request.text();
        args.body = text.trim() ? JSON.parse(text) : {};
      } catch {
        return error(400, "The body must be JSON");
      }
    }
    const { status, data } = await execute(by, route, args);
    return Response.json(data, { status });
  };
}
