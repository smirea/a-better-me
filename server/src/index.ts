import * as Sentry from "@sentry/bun";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { bunSqlite } from "sync-engine/bun-sqlite";
import { createSpace, handleSync, LIVE_PROTOCOL } from "sync-engine/core";
import { schema } from "../../shared/db/schema";
import { agentApi } from "./agent";
import { handle } from "./api";
import { ASSETS_DIR, assetRoutes } from "./assets";
import { parseConfig } from "./config";
import { DATA_FILE } from "./data-file";
import { ABM_SERVER_MIGRATION } from "./db-migration";
import { serveLiveRamble, type LiveRambleSetup } from "./food/ramble-live";
import { GarminSyncer } from "./garmin/sync";
import { errorResponse } from "./http";
import { imagesRoute } from "./images";
import { localBucket } from "./local-bucket";
import { SENTRY_DEFAULTS, withoutDedupe } from "./sentry";
import env from "./env";

const config = parseConfig(env);
// Before `Bun.serve`, which the SDK wraps to report a thrown error. Without a DSN the SDK stays silent.
if (config.sentry)
  Sentry.init({ ...config.sentry, ...SENTRY_DEFAULTS, integrations: withoutDedupe });

mkdirSync(dirname(DATA_FILE), { recursive: true });
const driver = bunSqlite(DATA_FILE);
let publishHead: ((head: number) => void) | null = null;
const space = createSpace(driver, schema, {
  ...config.space,
  serverMigration: ABM_SERVER_MIGRATION,
  onHead: (head) => publishHead?.(head),
});
space.migrate();
// Beside the database, so a checkout's pictures go with its rows.
const pictures = localBucket(`${DATA_FILE}.images`);

const publish = () => {};
const agent = agentApi({
  report: Sentry,
  space,
  driver,
  ownerToken: config.ownerToken,
  geminiApiKey: config.geminiApiKey,
  publish,
});
const garmin = new GarminSyncer(
  space,
  driver,
  { personalApiKey: config.garminPersonalApiKey, connectTokensJson: config.garminConnectTokens },
  publish,
);

// No auth: the files are already in git, and the Worker never serves them.
const assets = assetRoutes(ASSETS_DIR);

/** A live sync socket has no data; a live Ramble socket carries its setup until it opens. */
type Socket = { setup: LiveRambleSetup; ramble?: ReturnType<typeof serveLiveRamble> } | undefined;

const server = Bun.serve<Socket>({
  development: config.environment === "development",
  idleTimeout: 120,
  port: env.API_PORT,
  fetch: (request, server) =>
    assets(request) ??
    handle<undefined>(request, {
      config,
      report: Sentry,
      images: (request) => imagesRoute(request, pictures),
      async ramble(request, setup) {
        if (server.upgrade(request, { data: { setup } })) return undefined;
        return errorResponse(400, "Expected a WebSocket upgrade");
      },
      async engine(request) {
        if (request.headers.get("upgrade")?.toLowerCase() === "websocket") {
          // Echo the subprotocol only when offered: the Swift client offers none and fails the handshake on an echo.
          const offered = request.headers
            .get("sec-websocket-protocol")
            ?.split(",")
            .some((p) => p.trim() === LIVE_PROTOCOL);
          const headers = offered ? { "Sec-WebSocket-Protocol": LIVE_PROTOCOL } : undefined;
          if (server.upgrade(request, { headers, data: undefined })) return undefined;
          return errorResponse(400, "Expected a WebSocket upgrade");
        }
        return handleSync(space, request);
      },
      agent,
      async garmin(request) {
        const url = new URL(request.url);
        if (url.pathname === "/api/garmin/status") return Response.json(garmin.status());
        const force =
          url.searchParams.get("force") === "1" || url.searchParams.get("force") === "true";
        const daysParam = url.searchParams.get("days");
        const tzParam = url.searchParams.get("tz") ?? undefined;
        return Response.json(
          await garmin.sync({
            force,
            days: daysParam ? Number(daysParam) : undefined,
            timeZone: tzParam,
          }),
        );
      },
    }),
  websocket: {
    open(ws) {
      if (!ws.data) {
        ws.subscribe("live");
        ws.send(JSON.stringify({ head: space.head(), space: space.space() }));
        return;
      }
      ws.data.ramble = serveLiveRamble(
        { send: (text) => ws.send(text), close: (code, reason) => ws.close(code, reason) },
        ws.data.setup,
      );
    },
    message(ws, message) {
      if (ws.data?.ramble) return ws.data.ramble.message(message);
      if (message === "ping") ws.send("pong");
    },
    close: (ws) => ws.data?.ramble?.close(),
  },
  error: (error) => {
    console.error(error);
    return errorResponse(500, "Internal error");
  },
});
publishHead = (head) => server.publish("live", JSON.stringify({ head }));

console.log(`Server running at ${server.url.href} over ${DATA_FILE}`);
console.log(`Sentry: ${config.sentry ? config.sentry.environment : "off"}`);
