import { expect, test } from "bun:test";
import type { SyncResponse } from "sync-engine/core";
import { handle } from "./api";
import { DEV_OWNER_TOKEN } from "./config";
import { testServer } from "./testing";

const { space, app } = testServer();

const sync = (
  client: string,
  cursor: number,
  writes: unknown[],
  token: string | null = DEV_OWNER_TOKEN,
) =>
  handle(
    new Request("http://api.test/api/sync", {
      method: "POST",
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body: JSON.stringify({ protocol: 2, client, cursor, writes }),
    }),
    app,
  );

async function synced(client: string, cursor: number, writes: unknown[]): Promise<SyncResponse> {
  const response = await sync(client, cursor, writes);
  expect(response.status).toBe(200);
  return response.json() as Promise<SyncResponse>;
}

const template = {
  name: "Push",
  notes: "",
  blocks: '[{"id":"b1"}]',
  created_at: "2026-10-24T09:00:00.000Z",
  updated_at: "2026-10-24T09:00:00.000Z",
};

test("sync, the live socket, uploads, and pictures need the owner token", async () => {
  expect((await sync("a", 0, [], null)).status).toBe(401);
  expect((await sync("a", 0, [], "wrong")).status).toBe(401);
  const live = new Request("http://api.test/api/live", { headers: { upgrade: "websocket" } });
  expect((await handle(live, app)).status).toBe(401);
  expect(
    (await handle(new Request("http://api.test/api/upload", { method: "POST" }), app)).status,
  ).toBe(401);
  const picture = "http://api.test/api/images?id=0b0e7a52-6f0c-4b65-9d57-2a0d3c1e9f10";
  expect((await handle(new Request(picture), app)).status).toBe(401);
  expect((await handle(new Request(picture, { method: "PUT", body: "x" }), app)).status).toBe(401);
});

test("unauthenticated agent API probes and public root instructions never invoke the space", async () => {
  const noWake = {
    ...app,
    agent: async () => {
      throw new Error("agent space should not be woken");
    },
  };

  for (const [url, token] of [
    ["http://api.test/api", null],
    ["http://api.test/api/", null],
    ["http://api.test/api", "not-a-valid-token"],
    ["http://api.test/api", "abm_"],
  ] as const) {
    const res = await handle(
      new Request(url, { headers: token ? { authorization: `Bearer ${token}` } : {} }),
      noWake,
    );
    expect([res.status, (await res.json()).authenticated]).toEqual([200, false]);
  }

  for (const [method, url, token] of [
    ["GET", "http://api.test/api/.git-credentials", null],
    ["GET", "http://api.test/api/openapi.json", null],
    ["GET", "http://api.test/api/templates", "wrong"],
    ["GET", "http://api.test/api/templates", "abm_"],
    ["POST", "http://api.test/api", null],
    ["HEAD", "http://api.test/api", null],
  ] as const) {
    const res = await handle(
      new Request(url, {
        method,
        headers: token ? { authorization: `Bearer ${token}` } : {},
      }),
      noWake,
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toBe("Bearer");
  }

  let forwarded = false;
  const allowWake = {
    ...app,
    agent: async (req: Request) => {
      forwarded = true;
      return app.agent(req);
    },
  };
  const withBotPrefix = await handle(
    new Request("http://api.test/api/templates", {
      headers: { authorization: "Bearer abm_unknown-token" },
    }),
    allowWake,
  );
  expect([forwarded, withBotPrefix.status]).toEqual([true, 401]);

  forwarded = false;
  const withOwner = await handle(
    new Request("http://api.test/api/openapi.json", {
      headers: { authorization: `Bearer ${DEV_OWNER_TOKEN}` },
    }),
    allowWake,
  );
  expect([forwarded, withOwner.status]).toEqual([true, 200]);
});

test("a template put by one client reaches another client as a full row", async () => {
  const pushed = await synced("a", 0, [
    { seq: 1, table: "workout_templates", id: "t1", op: "put", values: template },
  ]);
  expect(pushed.acked).toBe(1);
  expect(pushed.rejected).toEqual([]);

  const pulled = await synced("b", 0, []);
  expect(pulled).toEqual({
    space: space.space(),
    head: 1,
    acked: 0,
    rejected: [],
    snapshot: true,
    next: null,
    rows: [
      {
        table: "workout_templates",
        id: "t1",
        deleted: 0,
        values: { id: "t1", ...template, program_id: null, gym_id: null, archived: 0 },
      },
    ],
  });
});

test("a value that can't be read is refused and the server row comes back", async () => {
  await synced("a", 1, [
    { seq: 2, table: "settings", id: "settings", op: "put", values: { weight_unit: "lb" } },
  ]);
  const response = await synced("b", 1, [
    { seq: 1, table: "settings", id: "settings", op: "patch", values: { weight_unit: "kg", workout: "[]" } },
  ]);
  expect(response.acked).toBe(1);
  expect(response.rejected.map((r) => [r.seq, r.id])).toEqual([[1, "settings"]]);
  expect(response.rows.map((row) => [row.id, row.deleted ? null : row.values.weight_unit])).toEqual(
    [["settings", "lb"]],
  );
});

test("a phone's row that breaks a rule is kept and reported, and an agent's is refused", async () => {
  const reported: string[] = [];
  const server = testServer({ report: { captureMessage: (message) => reported.push(message), captureException: () => undefined } });
  const at = "2026-12-20T12:00:00.000Z";
  const place = { name: "Bar", kind: "restaurant", url: "https://example.com:99999/menu", created_at: at, updated_at: at };
  // The clock was set back during the pause.
  const workout = { name: "Push", blocks: "[]", started_at: at, ended_at: at, paused_seconds: -60, notes: "" };
  const { rejected } = await server.phoneWrites([
    { seq: 1, table: "places", id: "bar", op: "put", values: place },
    { seq: 2, table: "workout_sessions", id: "push", op: "put", values: workout },
  ]);
  expect(rejected).toEqual([]);
  expect((await server.phone("places"))[0]!.url).toBe(place.url);
  expect((await server.phone("workout_sessions"))[0]!.paused_seconds).toBe(-60);
  expect(reported.length).toBe(2);
  expect((await server.call("PATCH", "/places/bar", { url: place.url })).status).toBeGreaterThanOrEqual(400);
});
