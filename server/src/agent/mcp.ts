import {
  createMcpHandler,
  ProtocolError,
  ProtocolErrorCode,
  Server,
  type Tool,
} from "@modelcontextprotocol/server";
import { drain, errorResponse } from "../http";
import { jsonSchema } from "./openapi";
import type { Route } from "./route";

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
export function mcpApi(routes: Route[], execute: Execute) {
  const operations = new Map(routes.map((route) => [route.operationId, route]));
  if (operations.size !== routes.length) throw new Error("Duplicate agent operation ID");
  let tools: Tool[] | undefined;
  const handler = createMcpHandler(
    () => {
      const server = new Server(
        { name: "a-better-me", version: "1" },
        {
          capabilities: { tools: {} },
          instructions:
            "Start with getOverview using the owner's IANA time zone (tz). Weights are in kg. Writes sync to the phone. PATCH replaces any supplied arrays in full.",
        },
      );
      server.setRequestHandler("tools/list", () => ({ tools: (tools ??= routes.map(tool)) }));
      server.setRequestHandler("tools/call", async ({ params }) => {
        const route = operations.get(params.name);
        if (!route) throw new ProtocolError(ProtocolErrorCode.InvalidParams, "Unknown tool");
        const { status, data } = await execute(route, params.arguments ?? {});
        const result = status >= 400 ? { status, ...(data as object) } : data;
        return {
          content: [{ type: "text", text: JSON.stringify(result) }],
          isError: status >= 400,
        };
      });
      return server;
    },
    {
      // Label requests can carry eight 8 MB base64 images plus the JSON envelope.
      maxRequestBodySize: 64 * 1024 * 1024,
    },
  );

  return async (request: Request) => {
    const origin = request.headers.get("Origin");
    if (origin !== null && origin !== new URL(request.url).origin) {
      await drain(request);
      return errorResponse(403, "Invalid origin");
    }
    return handler.fetch(request);
  };
}
