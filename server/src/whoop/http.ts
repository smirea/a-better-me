import { isQuotaExceededError } from "sync-engine/core";
import { errorResponse } from "../http";
import { validateWhoopApiPath, type WhoopSyncer, type WhoopTokenInput } from "./sync";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDay(value: string): boolean {
  if (!DAY_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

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
    if (fromParam && !isValidCalendarDay(fromParam)) {
      return errorResponse(400, "from must be a valid YYYY-MM-DD calendar date");
    }
    if (toParam && !isValidCalendarDay(toParam)) {
      return errorResponse(400, "to must be a valid YYYY-MM-DD calendar date");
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
      if (isQuotaExceededError(error)) throw error;
      return errorResponse(400, error instanceof Error ? error.message : String(error));
    }
  }

  if (request.method === "GET" && path === "/whoop/proxy") {
    const rawPath = url.searchParams.get("path")?.trim() ?? "";
    let parsed: URL;
    try {
      parsed = validateWhoopApiPath(rawPath);
    } catch (error) {
      return errorResponse(400, error instanceof Error ? error.message : "Invalid WHOOP API path");
    }
    // Support query params embedded in `path` (e.g. `path=/home-service/v1/home?date=2026-12-20`) as well as extra params.
    const mergedParams = new URLSearchParams(parsed.searchParams);
    for (const [k, v] of url.searchParams.entries()) {
      if (k !== "path" && !mergedParams.has(k)) mergedParams.set(k, v);
    }
    try {
      return Response.json(await whoop.proxy(parsed.pathname, mergedParams));
    } catch (error) {
      if (isQuotaExceededError(error)) throw error;
      const message = error instanceof Error ? error.message : String(error);
      return errorResponse(502, message);
    }
  }

  return errorResponse(404, "Not found");
}
