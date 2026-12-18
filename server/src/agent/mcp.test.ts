import { expect, test } from "bun:test";
import type { Tool } from "@modelcontextprotocol/server";
import { QuotaExceededError } from "sync-engine/core";
import { handle } from "../api";
import { sha256Hex } from "../auth";
import { testServer } from "../testing";

function client({ app, config }: ReturnType<typeof testServer>, token = config.ownerToken) {
  const version = "2026-07-28";
  return (name?: string, args: object = {}, origin = "http://api.test") => {
    const method = name ? "tools/call" : "tools/list";
    return handle(
      new Request("http://api.test/api/mcp", {
        method: "POST",
        headers: {
          origin,
          authorization: `Bearer ${token}`,
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
          "mcp-protocol-version": version,
          "mcp-method": method,
          ...(name && { "mcp-name": name }),
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method,
          params: {
            ...(name && { name, arguments: args }),
            _meta: {
              "io.modelcontextprotocol/protocolVersion": version,
              "io.modelcontextprotocol/clientInfo": { name: "test", version: "1" },
              "io.modelcontextprotocol/clientCapabilities": {},
            },
          },
        }),
      }),
      app,
    );
  };
}

test("MCP advertises the full OpenAPI contract with standalone input schemas", async () => {
  const server = testServer();
  type Operation = {
    operationId: string;
    parameters: { name: string; required: boolean }[];
    requestBody?: object;
  };
  const { paths } = await server.ok<{ paths: Record<string, Record<string, Operation>> }>(
    "GET",
    "/openapi.json",
  );
  const tools: Tool[] = (await (await client(server)()).json()).result.tools;
  const operations = new Map(
    Object.values(paths)
      .flatMap((path) => Object.values(path))
      .map((op) => [op.operationId, op]),
  );
  expect(tools.map((t) => t.name).sort()).toEqual([...operations.keys()].sort());
  for (const { name, inputSchema } of tools) {
    const op = operations.get(name)!;
    const fields = op.parameters.map((param) => param.name);
    const required = op.parameters.filter((param) => param.required).map((param) => param.name);
    if (op.requestBody) {
      fields.push("body");
      required.push("body");
    }
    expect(Object.keys(inputSchema.properties ?? {}).sort()).toEqual(fields.sort());
    expect(inputSchema.required?.toSorted() ?? []).toEqual(required.sort());
    // A tool has no access to OpenAPI components or another tool's definitions.
    for (const [, ref] of JSON.stringify(inputSchema).matchAll(/"\$ref":"([^"]+)"/g)) {
      expect(ref).toStartWith("#/$defs/");
      expect(inputSchema.$defs).toHaveProperty(ref.slice("#/$defs/".length));
    }
  }
});

test("MCP honors synced token revocation, validates before writing and shares phone and REST state", async () => {
  const server = testServer();
  const token = "abm_mcp-test";
  const call = client(server, token);
  expect((await call()).status).toBe(401);
  await server.phoneWrites([
    {
      seq: 1,
      table: "api_tokens",
      id: "coach",
      op: "put",
      values: {
        name: "Coach",
        token_hash: await sha256Hex(token),
        created_at: "2026-12-17T09:00:00.000Z",
      },
    },
  ]);
  async function tool(name: string, args: object, isError = false) {
    const { result } = await (await call(name, args)).json();
    expect(result.isError).toBe(isError);
    return JSON.parse(result.content[0].text);
  }
  const create = { body: { name: "Home" } };
  expect((await call("postGyms", create, "https://other.test")).status).toBe(403);
  expect((await (await call("sync")).json()).error.code).toBe(-32602);
  expect(await tool("postGyms", { body: { name: " " } }, true)).toMatchObject({ status: 400 });
  expect(await server.phone("gym_profiles")).toHaveLength(0);
  const gym = await tool("postGyms", create);
  expect(await server.ok("GET", `/gyms/${gym.id}`)).toEqual(gym);
  const id = gym.id.toUpperCase();
  expect(await tool("deleteGymsById", { id, dryRun: true }, true)).toMatchObject({ status: 400 });
  await tool("patchGymsById", { id, body: { name: "Studio" } });
  expect(await server.phone("gym_profiles")).toMatchObject([{ id: gym.id, name: "Studio" }]);
  const tz = "America/Chicago";
  expect(await tool("getOverview", { tz })).toEqual((await server.ok("GET", `?tz=${tz}`)).state);
  await server.phoneWrites([{ seq: 2, table: "api_tokens", id: "coach", op: "delete" }]);
  expect((await call("deleteGymsById", { id })).status).toBe(401);
  expect(await server.phone("gym_profiles")).toHaveLength(1);
});

test("MCP lets the host handle quota trips and unexpected tool exceptions, including legacy streams", async () => {
  const server = testServer();
  const call = client(server);
  const legacy = () =>
    handle(
      new Request("http://api.test/api/mcp", {
        method: "POST",
        headers: {
          authorization: `Bearer ${server.config.ownerToken}`,
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
          "mcp-protocol-version": "2025-06-18",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name: "getGyms" },
        }),
      }),
      server.app,
    );
  for (const failure of [
    new QuotaExceededError({
      day: "2026-12-17",
      dimension: "rows_read",
      count: 10,
      limit: 10,
      retryAfterSeconds: 60,
    }),
    new Error("private storage detail"),
  ]) {
    server.driver.exec = () => {
      throw failure;
    };
    await expect(call("getGyms")).rejects.toBe(failure);
    await expect(legacy()).rejects.toBe(failure);
  }
});

test("a 5xx tool result gets reported once despite MCP's successful transport", async () => {
  const reports: Record<string, unknown>[] = [];
  const server = testServer({
    report: {
      captureMessage() {},
      captureException: (_, { extra }) => reports.push(extra),
    },
  });
  const response = await client(server)("postFoodDatabasePhoto", {
    body: { image: "AAAA", mediaType: "image/jpeg" },
  });
  expect(response.status).toBe(200);
  expect((await response.json()).result.isError).toBe(true);
  expect(reports).toMatchObject([{ status: 503, body: expect.stringContaining("GEMINI_API_KEY") }]);
});
