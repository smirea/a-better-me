import { errorResponse } from "../http";
import type { WhoopSyncer, WhoopTokenInput } from "./sync";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Handles owner-authenticated `/whoop/*` (or `/api/whoop/*`) requests in both Worker DO and Bun dev server. */
export async function handleWhoopRequest(whoop: WhoopSyncer, request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, "");

  if (request.method === "GET" && path === "/whoop/status") {
    return Response.json(whoop.status());
  }

  if (request.method === "POST" && path === "/whoop/sync") {
    const force = url.searchParams.get("force") === "1" || url.searchParams.get("force") === "true";
    const refresh =
      url.searchParams.get("refresh") === "1" || url.searchParams.get("refresh") === "true";
    const daysParam = url.searchParams.get("days");
    const fromParam = url.searchParams.get("from") ?? undefined;
    const toParam = url.searchParams.get("to") ?? undefined;
    const tzParam = url.searchParams.get("tz") ?? undefined;
    if (fromParam && !DAY_RE.test(fromParam)) {
      return errorResponse(400, "from must be YYYY-MM-DD");
    }
    if (toParam && !DAY_RE.test(toParam)) {
      return errorResponse(400, "to must be YYYY-MM-DD");
    }
    const days = daysParam ? Number(daysParam) : undefined;
    if (days !== undefined && (!Number.isInteger(days) || days < 1 || days > 90)) {
      return errorResponse(400, "days must be an integer between 1 and 90");
    }
    return Response.json(
      await whoop.sync({
        force,
        refresh,
        days,
        from: fromParam,
        to: toParam,
        timeZone: tzParam,
      }),
    );
  }

  if (request.method === "POST" && path === "/whoop/token") {
    let body: WhoopTokenInput;
    try {
      body = (await request.json()) as WhoopTokenInput;
    } catch {
      return errorResponse(400, "Body must be JSON");
    }
    if (!body || typeof body !== "object") return errorResponse(400, "Body must be a JSON object");
    try {
      return Response.json(await whoop.setToken(body));
    } catch (error) {
      return errorResponse(400, error instanceof Error ? error.message : String(error));
    }
  }

  if (request.method === "GET" && path === "/whoop/proxy") {
    const rawPath = url.searchParams.get("path")?.trim() ?? "";
    if (!rawPath || !rawPath.startsWith("/") || rawPath.startsWith("//") || rawPath.includes("://")) {
      return errorResponse(400, "Query param `path` must be a relative WHOOP API path starting with /");
    }
    // Support query params embedded in `path` (e.g. `path=/home-service/v1/home?date=2026-12-20`) as well as extra params.
    const parsed = new URL(rawPath, "https://api.prod.whoop.com");
    const mergedParams = new URLSearchParams(parsed.searchParams);
    for (const [k, v] of url.searchParams.entries()) {
      if (k !== "path" && !mergedParams.has(k)) mergedParams.set(k, v);
    }
    try {
      return Response.json(await whoop.proxy(parsed.pathname, mergedParams));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return errorResponse(502, message);
    }
  }

  return errorResponse(404, "Not found");
}
