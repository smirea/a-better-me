import type {
  DurableObjectNamespace,
  DurableObjectState,
  ExecutionContext,
  R2Bucket,
  ScheduledController,
} from "@cloudflare/workers-types";
import * as Sentry from "@sentry/cloudflare";
import {
  authorizeQuotaControl,
  createQuotaGate,
  isQuotaExceededError,
  QUOTA_RESET_PATH,
  QUOTA_TRIP_PATH,
  QUOTA_TRIPPED_HEADER,
  quotaTrippedResponse,
  SpaceObject,
  utcDay,
} from "sync-engine/cloudflare";
import type { SqlDriver } from "sync-engine/core";
import { schema } from "../../shared/db/schema";
import { agentApi } from "./agent";
import { handle } from "./api";
import { BACKUP_CRON, backup, dump } from "./backup";
import { parseConfig, type Config, type Settings } from "./config";
import { ABM_SERVER_MIGRATION } from "./db-migration";
import { foodDatabase } from "./food/database";
import { foodKeeper } from "./food/keeper";
import { liveRambleSetup, serveLiveRamble } from "./food/ramble-live";
import { handleWhoopRequest } from "./whoop/http";
import { WHOOP_CRON, WhoopSyncer } from "./whoop/sync";
import { errorResponse } from "./http";
import { imagesRoute, listedImages, sweepImages } from "./images";
import { SENTRY_DEFAULTS, withoutDedupe } from "./sentry";

declare const WebSocketPair: typeof import("@cloudflare/workers-types").WebSocketPair;

const QUOTA_RESET_ALARM_DELAY_MS = 60_000;

type Env = Settings & { SPACE: DurableObjectNamespace; BACKUPS: R2Bucket; IMAGES: R2Bucket; ASSETS: R2Bucket };

/**
 * The owner's one space. `/dump` is reachable only through the stub, which the Worker calls from the cron alone. The
 * agent API runs here, beside the rows and the bot tokens, on the request's original `/api` path.
 */
class OwnerSpace extends SpaceObject<Env> {
  private readonly agent;
  private readonly whoop;

  constructor(ctx: DurableObjectState, env: Env) {
    const config = configOf(env);
    // The metered driver exists once the space does, so the keeper is told where to look for it.
    let driver: SqlDriver;
    const keeper = foodKeeper(() => driver, Sentry);
    super(ctx, env, schema, {
      ...config.space,
      serverMigration: ABM_SERVER_MIGRATION,
      hooks: keeper.hooks,
      quota: {
        project: "a-better-me",
        // Ten times the library's, at the owner's ask: converting the food log used up a day's. Cloudflare's own free limits
        // are 5,000,000 and 100,000 for all apps together, so the one for writes comes first.
        limits: { rowsRead: 2_500_000, rowsWritten: 200_000 },
        webhook: config.quotaWebhook ?? undefined,
        tripSecret: config.quotaTripSecret ?? undefined,
      },
    });
    driver = this.driver;
    // SpaceObject's `onHead` broadcasts on committed mutations; pass a no-op publish to avoid duplicate nudges.
    const publish = () => {};
    this.agent = agentApi({
      report: Sentry,
      space: this.space,
      driver: this.driver,
      keeper,
      ownerToken: config.ownerToken,
      geminiApiKey: config.geminiApiKey,
      foodDatabase: foodDatabase(env.ASSETS),
      publish,
    });
    this.whoop = new WhoopSyncer(
      this.space,
      this.driver,
      config.whoopAppTokens,
      publish,
    );
  }

  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    if (request.method === "POST" && (pathname === QUOTA_TRIP_PATH || pathname === QUOTA_RESET_PATH)) {
      return super.fetch(request);
    }
    if (pathname === "/ramble-live") return this.rambleLive();
    try {
      this.quota?.assertAdmitted();
      this.ensureMigrated();
      if (pathname === "/dump") return Response.json(dump(this.space, this.driver));
      if (pathname.startsWith("/whoop/")) return await handleWhoopRequest(this.whoop, request);
      if (pathname !== "/api" && !pathname.startsWith("/api/")) return await super.fetch(request);
      return await this.agent(request);
    } catch (error) {
      if (isQuotaExceededError(error)) {
        if (pathname === "/dump" && this.quota) {
          this.quota.markSkippedBackup();
          await this.ctx.storage.setAlarm(this.quota.nextResetAt() + QUOTA_RESET_ALARM_DELAY_MS);
        }
        return quotaTrippedResponse(error);
      }
      throw error;
    }
  }

  /** Runs a deferred daily backup after UTC midnight reset if the 09:00 UTC backup cron hit a tripped quota. */
  async alarm(): Promise<void> {
    if (this.quota?.isTripped()) {
      await this.ctx.storage.setAlarm(this.quota.nextResetAt() + QUOTA_RESET_ALARM_DELAY_MS);
      return;
    }
    const skipped = this.quota?.consumeSkippedBackup() ?? null;
    if (!skipped) return;
    try {
      this.ensureMigrated();
      const tables = dump(this.space, this.driver);
      const at = new Date();
      console.log(`Ran deferred backup to ${await backup(tables, this.env.BACKUPS, at)}`);
      const swept = await sweepImages(this.env.IMAGES, listedImages(tables), at);
      console.log(`Swept ${swept.length} pictures no row lists`);
    } catch (error) {
      if (isQuotaExceededError(error) && this.quota) {
        this.quota.markSkippedBackup();
        await this.ctx.storage.setAlarm(this.quota.nextResetAt() + QUOTA_RESET_ALARM_DELAY_MS);
        return;
      }
      throw error;
    }
  }

  /**
   * Here rather than in the stateless Worker: a Durable Object's CPU budget resets with every message, while a
   * Worker's covers the socket's whole life. The socket is accepted directly, not hibernated, so it stays out of
   * `getWebSockets()`, which the sync nudge reads.
   */
  private rambleLive(): Response {
    const setup = liveRambleSetup(configOf(this.env));
    if ("error" in setup) return errorResponse(503, setup.error);
    const { 0: client, 1: server } = new WebSocketPair();
    server.accept();
    const ramble = serveLiveRamble(
      { send: (text) => server.send(text), close: (code, reason) => server.close(code, reason) },
      setup,
    );
    // Binary frames arrive as Blobs here; reading one is async, so a chain keeps the frames and the stop in order.
    let order = Promise.resolve();
    server.addEventListener("message", (event) => {
      const data = event.data as string | ArrayBuffer | Blob;
      order = order.then(async () =>
        ramble.message(data instanceof Blob ? await data.arrayBuffer() : data),
      );
    });
    server.addEventListener("close", () => ramble.close());
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }
}

const configs = new WeakMap<Env, Config>();
/** Parsed once per bindings object, which the runtime keeps for the isolate's life. */
function configOf(env: Env): Config {
  let config = configs.get(env);
  if (!config) {
    config = parseConfig(env);
    configs.set(env, config);
  }
  return config;
}

/**
 * Reporting to `a-better-me-worker`, with a cron monitor so a backup that never runs alerts, not only one that throws.
 * A config that does not parse turns Sentry off here, so that `fetch` answers the 500 that names the missing setting.
 */
function sentryOptions(env: Env): Sentry.CloudflareOptions {
  let sentry: Config["sentry"];
  try {
    sentry = configOf(env).sentry;
  } catch {
    return { enabled: false };
  }
  if (!sentry) return { enabled: false };
  return {
    ...sentry,
    ...SENTRY_DEFAULTS,
    integrations: (defaults) => [
      ...withoutDedupe(defaults),
      Sentry.cronTriggersIntegration({
        // A local `wrangler dev` run would open a development monitor that then misses every day.
        monitorSlug: (cron) => {
          if (sentry.environment !== "production") return undefined;
          if (cron === BACKUP_CRON) return "a-better-me-backup";
          if (cron === WHOOP_CRON) return "a-better-me-whoop-sync";
          return undefined;
        },
      }),
    ],
  };
}

const quotaGate = createQuotaGate({ project: "a-better-me" });

/** The stub speaks the Workers Request and Response types, which this tsconfig's Bun globals do not know. */
const owner = (env: Env) =>
  env.SPACE.get(env.SPACE.idFromName("owner")) as unknown as {
    fetch(input: Request | string): Promise<Response>;
  };

async function forwardToOwner(env: Env, request: Request): Promise<Response> {
  const blocked = quotaGate.check(request);
  if (blocked) return blocked;
  return quotaGate.observe(await owner(env).fetch(request));
}

async function fetch(request: Request, env: Env): Promise<Response> {
  try {
    // Before routing, so a misconfigured deploy fails every request and logs the missing setting.
    const config = configOf(env);
    const { pathname } = new URL(request.url);
    if (request.method === "POST" && (pathname === QUOTA_TRIP_PATH || pathname === QUOTA_RESET_PATH)) {
      const denied = authorizeQuotaControl(request, config.quotaTripSecret);
      if (denied) return denied;
      const res = await owner(env).fetch(request);
      if (res.ok) {
        if (pathname === QUOTA_TRIP_PATH) quotaGate.trip(utcDay(Date.now()));
        else quotaGate.clear();
      }
      return res;
    }
    return await handle(request, {
      config,
      report: Sentry,
      images: (request) => imagesRoute(request, env.IMAGES),
      engine(request) {
        const url = new URL(request.url);
        url.pathname = url.pathname.slice("/api".length);
        return forwardToOwner(env, new Request(url, request));
      },
      agent: (request) => forwardToOwner(env, request),
      ramble(request) {
        const url = new URL(request.url);
        url.pathname = "/ramble-live";
        return owner(env).fetch(new Request(url, request));
      },
      whoop(request) {
        const url = new URL(request.url);
        url.pathname = url.pathname.slice("/api".length);
        return forwardToOwner(env, new Request(url, request));
      },
    });
  } catch (error) {
    console.error(error);
    Sentry.captureException(error);
    return errorResponse(500, "Internal error");
  }
}

/** Daily R2 backup (`0 9 * * *`) and hourly WHOOP sync (`0 * * * *`). */
async function scheduled(controller: ScheduledController, env: Env, _ctx: ExecutionContext) {
  if (controller.cron === WHOOP_CRON) {
    const res = await forwardToOwner(env, new Request("https://space/whoop/sync", { method: "POST" }));
    if (res.headers.has(QUOTA_TRIPPED_HEADER)) {
      console.log("WHOOP hourly sync skipped: project quota tripped for today");
      return;
    }
    if (!res.ok)
      throw new Error(
        `WHOOP hourly sync answered ${res.status}: ${(await res.text()).slice(0, 200)}`,
      );
    const outcome = await res.json();
    console.log("WHOOP hourly sync:", JSON.stringify(outcome));
    return;
  }
  if (controller.cron !== BACKUP_CRON) throw new Error(`No job for cron ${controller.cron}`);
  // Always hit the DO for `/dump` so a tripped DO can record `skippedBackupDay` and arm its post-reset alarm.
  const res = quotaGate.observe(await owner(env).fetch("https://space/dump"));
  if (res.headers.has(QUOTA_TRIPPED_HEADER)) {
    console.log("Daily backup deferred until after UTC reset: project quota tripped");
    return;
  }
  if (!res.ok) throw new Error(`Daily backup dump answered ${res.status}`);
  const tables = (await res.json()) as Record<string, unknown[]>;
  const at = new Date(controller.scheduledTime);
  console.log(`Backed up the space to ${await backup(tables, env.BACKUPS, at)}`);
  const swept = await sweepImages(env.IMAGES, listedImages(tables), at);
  console.log(`Swept ${swept.length} pictures no row lists`);
}

export const Space = Sentry.instrumentDurableObjectWithSentry(sentryOptions, OwnerSpace);

export default Sentry.withSentry(sentryOptions, { fetch, scheduled } as never);
