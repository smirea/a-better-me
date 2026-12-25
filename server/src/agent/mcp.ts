import {
  createMcpHandler,
  ProtocolError,
  ProtocolErrorCode,
  Server,
  type Tool,
} from "@modelcontextprotocol/server";
import { reportServerFailure, type Report } from "../api";
import { drain, errorResponse } from "../http";
import { jsonSchema } from "./openapi";
import type { Route } from "./route";

/** Runs an operation as whoever sent the request. */
type Execute = (
  route: Route,
  args: Record<string, unknown>,
) => Promise<{ status: number; data: unknown }>;

function tool(route: Route): Tool {
  return {
    name: route.operationId,
    description: [`${route.summary} (${route.method} ${route.path})`, route.description]
      .filter(Boolean)
      .join("\n"),
    inputSchema: jsonSchema(route.input, "input") as Tool["inputSchema"],
    annotations: { readOnlyHint: route.method === "GET" },
  };
}

/** Only the catalog is shared. Each exchange gets a fresh protocol server, behind the same bearer check as REST. */
export function mcpApi(routes: Route[], report: Report) {
  const operations = new Map(routes.map((route) => [route.operationId, route]));
  if (operations.size !== routes.length) throw new Error("Duplicate agent operation ID");
  let tools: Tool[] | undefined;
  return async (request: Request, execute: Execute) => {
    const origin = request.headers.get("Origin");
    if (origin !== null && origin !== new URL(request.url).origin) {
      await drain(request);
      return errorResponse(403, "Invalid origin");
    }
    let failure: { error: unknown } | undefined;
    let legacy = false;
    const handler = createMcpHandler(
      ({ era }) => {
        legacy = era === "legacy";
        const server = new Server(
          { name: "a-better-me", version: "1" },
          {
            capabilities: { tools: {} },
            instructions:
              "Start with getOverview using the owner's IANA time zone (tz). Weights are in kg. Writes sync to the phone. PATCH replaces any supplied arrays in full. Find a food with getFoods or postFoods before logging it with postFoodEntries; its lastPortion logs it as it was last eaten. A food change that would move logged days answers 409 with what moves; dryRun previews one, and postFoodChangesByIdUndo takes back the change id a write answered with.",
          },
        );
        server.setRequestHandler("tools/list", () => ({ tools: (tools ??= routes.map(tool)) }));
        server.setRequestHandler("tools/call", async ({ params }) => {
          const route = operations.get(params.name);
          if (!route) throw new ProtocolError(ProtocolErrorCode.InvalidParams, "Unknown tool");
          try {
            const { status, data } = await execute(route, params.arguments ?? {});
            const text = JSON.stringify(status >= 400 ? { status, ...(data as object) } : data);
            if (status >= 500)
              reportServerFailure(report, `MCP ${route.operationId}`, status, text);
            return { content: [{ type: "text", text }], isError: status >= 400 };
          } catch (error) {
            // The SDK serializes throws as RPC errors. Preserve the original for the host's quota gate and crash reporting.
            failure = { error };
            throw new ProtocolError(ProtocolErrorCode.InternalError, "Internal error");
          }
        });
        return server;
      },
      {
        // Label requests can carry eight 8 MB base64 images plus the JSON envelope.
        maxRequestBodySize: 64 * 1024 * 1024,
      },
    );

    let response = await handler.fetch(request);
    // The legacy transport opens its single-response stream before the operation settles.
    // Finish that exchange before committing HTTP headers so the host can still return a quota 503.
    if (legacy && response.headers.get("content-type")?.startsWith("text/event-stream")) {
      response = new Response(await response.arrayBuffer(), response);
    }
    if (failure) throw failure.error;
    return response;
  };
}
