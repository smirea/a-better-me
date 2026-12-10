import { bearerToken } from "sync-engine/core";
import { isOwner } from "../auth";
import { drain } from "../http";

export const AGENT_TOKEN_PREFIX = "abm_";

export const agentPath = (pathname: string) => pathname.replace(/^\/api/, "").replace(/\/+$/, "");

const howToAuthenticate = (base: string) =>
  [
    "A Better Me is a personal workout and nutrition tracker. This API reads and manages its workouts, programs, exercises, gyms, food log, foods, recipes, nutrition strategy, settings, and body metrics.",
    "Every route but this one needs a bot token. The owner creates one in the iOS app under Settings > API Tokens; it starts with `abm_` and is shown once.",
    `Send it on every request as the header \`Authorization: Bearer abm_...\`, then GET ${base} again: the answer holds the full guide, the current state, and the OpenAPI document.`,
  ].join("\n\n");

export function unauthenticatedAgentRoot(origin: string): Response {
  return Response.json({
    name: "A Better Me",
    authenticated: false,
    instructions: howToAuthenticate(`${origin}/api`),
  });
}

export async function agentUnauthorized(request: Request): Promise<Response> {
  await drain(request);
  return Response.json(
    { ok: false, error: "Missing, wrong, or revoked token" },
    { status: 401, headers: { "WWW-Authenticate": "Bearer" } },
  );
}

/**
 * Answers `/api` requests that can never authenticate against the agent API (`ownerToken` or an `abm_*` bot token)
 * at the stateless edge, so scanner probes and unauthenticated `GET /api` requests never wake the Durable Object.
 */
export async function gateAgentRequest(
  request: Request,
  ownerToken: string,
): Promise<Response | null> {
  const token = bearerToken(request);
  if (token) {
    if (token.startsWith(AGENT_TOKEN_PREFIX) && token.length > AGENT_TOKEN_PREFIX.length) {
      return null;
    }
    if (await isOwner(request, ownerToken)) return null;
  }
  const url = new URL(request.url);
  if (request.method === "GET" && agentPath(url.pathname) === "") {
    return unauthenticatedAgentRoot(url.origin);
  }
  return agentUnauthorized(request);
}
