import type { Space, SqlDriver } from "sync-engine/core";
import { openDb, type RowOf } from "../agent/db";
import {
  decodeHr6sRuns,
  encodeHr6sRuns,
  hrSamplesToSeries,
  type Hr6sRun,
  type HrSampleMs,
} from "./hr6s";
import { parseHomeKeyStats, parseStrainDeepDive, parseStressBff, parseWhoopRange } from "./parse";

export const WHOOP_CRON = "0 * * * *";
export const WHOOP_SYNC_ROUTE = "POST /api/whoop/sync";
export const WHOOP_STATUS_ROUTE = "GET /api/whoop/status";
export const WHOOP_TOKEN_ROUTE = "POST /api/whoop/token";
export const WHOOP_PROXY_ROUTE = "GET /api/whoop/proxy";

const API_BASE = "https://api.prod.whoop.com";
const COGNITO_PROXY_URL = `${API_BASE}/auth-service/v3/whoop/`;
export const WHOOP_WEB_CLIENT_ID = "37365lrcda1js3fapqfe2n40eh";

const COGNITO_USER_AGENT =
  "aws-sdk-swift/1.7.93 ua/2.1 api/cognito_identity_provider#1.7.93 os/ios#27.0.0 lang/swift#5.10 m/D,N,Z,b";
const IOS_APP_VERSION = "5.81.0";
const IOS_BUILD_NUMBER = "797255";
const IOS_BUNDLE_NAME = "com.whoop.iphone";

export const FOREGROUND_THROTTLE_MS = 15 * 60_000;
const ACCESS_REFRESH_MARGIN_MS = 15 * 60_000;
const KEEPALIVE_MAX_AGE_MS = 12 * 60 * 60_000;
const FULL_SYNC_INTERVAL_MS = 24 * 60 * 60_000;
const SETTLE_DAYS_MS = 2 * 86_400_000;
const BASE_RATE_LIMIT_BACKOFF_MS = 2 * 60 * 60_000;
const MAX_RATE_LIMIT_BACKOFF_MS = 24 * 60 * 60_000;
const AUTH_BACKOFF_MS = 6 * 60 * 60_000;
const MAX_UNCACHED_DAYS_PER_RUN = 14;
const DEFAULT_INITIAL_DAYS = 14;
/**
 * Older days sync without their heart rate series, three quarters of a row, once `_whoop_hr_6s` holds it in finer
 * detail. A restored backup lacks that table, so there the series stays until WHOOP is asked again. Three years of whole rows were 38 MB, and a device that catches up on them all at once and the daily backup
 * each hold that several times over in an object with 128 MB of memory.
 */
const SYNCED_HR_DAYS = 60;
const DEFAULT_TIME_ZONE = "America/Chicago";
const KCAL_PER_KJ = 1 / 4.184;
// oxlint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

/** Validates that a user-supplied WHOOP API path stays strictly on `API_BASE` (no SSRF via `//`, `\`, or schemes). */
export function validateWhoopApiPath(rawPath: string): URL {
  if (
    !rawPath ||
    !rawPath.startsWith("/") ||
    rawPath.startsWith("//") ||
    rawPath.includes("\\") ||
    rawPath.includes("://") ||
    CONTROL_CHAR_RE.test(rawPath)
  ) {
    throw new Error("WHOOP API path must be a relative path starting with /.");
  }
  let parsed: URL;
  try {
    parsed = new URL(rawPath, API_BASE);
  } catch {
    throw new Error("Invalid WHOOP API path.");
  }
  if (parsed.origin !== API_BASE) {
    throw new Error("WHOOP API path must stay on api.prod.whoop.com.");
  }
  return parsed;
}

function sanitizeZoneDurations(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) out[k] = v;
  }
  return out;
}

export interface WhoopAppToken {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  userId: number;
  clientId?: string;
  installationId?: string;
  savedAt?: string;
  refreshedAt?: string;
}

export interface WhoopTokenInput {
  accessToken?: string;
  refreshToken?: string;
  clientId?: string;
  userId?: number;
  expiresAt?: number;
  installationId?: string;
}

export interface WhoopSyncMeta {
  lastSyncAt: number | null;
  lastFullSyncAt: number | null;
  backoffUntil: number | null;
  consecutiveRateLimits: number;
  authError: string | null;
  lastError: string | null;
  lastSyncedDays: string[];
  timeZone: string | null;
}

type SyncOptions = {
  force?: boolean;
  refresh?: boolean;
  throttleMs?: number;
  days?: number;
  from?: string;
  to?: string;
  timeZone?: string;
};

export interface WhoopStatus {
  configured: boolean;
  token: {
    userId: number | null;
    clientId: string | null;
    hasRefreshToken: boolean;
    expiresAt: string | null;
    savedAt: string | null;
    refreshedAt: string | null;
    accessValid: boolean;
    canRefresh: boolean;
  };
  cache: {
    dayCount: number;
    settledDayCount: number;
    hr6sDayCount: number;
    earliestDay: string | null;
    latestDay: string | null;
  };
  lastSyncAt: number | null;
  lastFullSyncAt: number | null;
  backoffUntil: number | null;
  consecutiveRateLimits: number;
  authError: string | null;
  lastError: string | null;
  lastSyncedDays: string[];
  timeZone: string | null;
}

export type WhoopSyncOutcome =
  | {
      status: "synced";
      days: string[];
      fetchedDays: string[];
      remainingDays: string[];
      activities: number;
      syncedAt: string;
    }
  | { status: "throttled"; lastSyncAt: string; nextAllowedAt: string }
  | { status: "backoff"; backoffUntil: string; reason: string }
  | { status: "auth_required"; reason: string }
  | { status: "unavailable"; reason: string }
  | { status: "unconfigured" };

class WhoopHttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly retryAfterSec?: number,
  ) {
    super(message);
  }
}

class WhoopAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WhoopAuthError";
  }
}

interface WhoopCycleRecord {
  cycle: {
    id: number;
    during: string;
    days: string;
    scaled_strain?: number | null;
    day_strain?: number | null;
    day_kilojoules?: number | null;
    day_avg_heart_rate?: number | null;
    day_max_heart_rate?: number | null;
    data_state?: string | null;
    timezone_offset?: string | null;
  };
  sleeps?: {
    during?: string | null;
    is_nap?: boolean | null;
    score?: number | null;
    quality_duration?: number | null;
    light_sleep_duration?: number | null;
    slow_wave_sleep_duration?: number | null;
    rem_sleep_duration?: number | null;
    wake_duration?: number | null;
    in_sleep_efficiency?: number | null;
    sleep_consistency?: number | null;
    sleep_need?: number | null;
    debt_post?: number | null;
    respiratory_rate?: number | null;
  }[];
  recovery?: {
    recovery_score?: number | null;
    resting_heart_rate?: number | null;
    hrv_rmssd?: number | null;
    spo2?: number | null;
    skin_temp_celsius?: number | null;
  } | null;
  workouts?: {
    activity_id: string;
    during: string;
    sport_id?: number | null;
    score?: number | null;
    raw_intensity_score?: number | null;
    cumulative_workout_intensity?: number | null;
    average_heart_rate?: number | null;
    max_heart_rate?: number | null;
    kilojoules?: number | null;
    zone_durations_v2?: Record<string, number> | null;
  }[];
  v2_activities?: {
    id: string;
    type?: string | null;
    translated_type?: string | null;
  }[];
}

function defaultMeta(): WhoopSyncMeta {
  return {
    lastSyncAt: null,
    lastFullSyncAt: null,
    backoffUntil: null,
    consecutiveRateLimits: 0,
    authError: null,
    lastError: null,
    lastSyncedDays: [],
    timeZone: null,
  };
}

interface JwtClaims {
  exp?: number;
  client_id?: string;
  "custom:user_id"?: string | number;
}

function decodeJwtClaims(jwt: string): JwtClaims {
  const part = jwt.split(".")[1] ?? "";
  if (!part) return {};
  try {
    const base64 = part.replaceAll("-", "+").replaceAll("_", "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const parsed = JSON.parse(atob(padded)) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as JwtClaims) : {};
  } catch {
    return {};
  }
}

function parseSeedToken(raw: string | null): WhoopAppToken | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<WhoopAppToken>;
    if (!parsed.accessToken && !parsed.refreshToken) return null;
    const claims = parsed.accessToken ? decodeJwtClaims(parsed.accessToken) : {};
    const claimUserId = Number(claims["custom:user_id"]);
    const userId =
      typeof parsed.userId === "number" && parsed.userId > 0
        ? parsed.userId
        : Number.isInteger(claimUserId) && claimUserId > 0
          ? claimUserId
          : 0;
    const expiresAt =
      typeof parsed.expiresAt === "number" && Number.isFinite(parsed.expiresAt)
        ? parsed.expiresAt
        : claims.exp
          ? claims.exp * 1000
          : 0;
    return {
      accessToken: parsed.accessToken ?? "",
      refreshToken: parsed.refreshToken,
      expiresAt,
      userId,
      clientId: parsed.clientId ?? claims.client_id ?? WHOOP_WEB_CLIENT_ID,
      installationId: parsed.installationId ?? crypto.randomUUID().toUpperCase(),
      savedAt: parsed.savedAt,
      refreshedAt: parsed.refreshedAt,
    };
  } catch {
    return null;
  }
}

function validTimeZone(tz: string | null | undefined): string | null {
  if (!tz) return null;
  try {
    Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return null;
  }
}

function localDayString(nowMs: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(nowMs));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function addDaysUtc(dayStr: string, delta: number): string {
  const d = new Date(`${dayStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function enumerateDays(fromDay: string, toDay: string): string[] {
  if (fromDay > toDay) return [];
  const days: string[] = [];
  for (let cur = fromDay; cur <= toDay; cur = addDaysUtc(cur, 1)) {
    days.push(cur);
    if (days.length >= 120) break;
  }
  return days;
}

export function utcDaysCovering(startMs: number, endMs: number): { day: string; startMs: number; endMs: number }[] {
  const DAY_MS = 86_400_000;
  const out: { day: string; startMs: number; endMs: number }[] = [];
  const first = Math.floor(startMs / DAY_MS) * DAY_MS;
  for (let t = first; t < endMs; t += DAY_MS) {
    out.push({ day: new Date(t).toISOString().slice(0, 10), startMs: t, endMs: t + DAY_MS });
  }
  return out;
}

function reading(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function signedReading(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function count(value: number | null | undefined): number | null {
  const n = reading(value);
  return n == null ? null : Math.round(n);
}

function millisToSec(value: number | null | undefined): number | null {
  const n = reading(value);
  return n == null ? null : Math.round(n / 1000);
}

function cycleDateOf(record: WhoopCycleRecord): string {
  const fromDays = record.cycle.days?.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  if (fromDays) return fromDays;
  const { startMs } = parseWhoopRange(record.cycle.during);
  return new Date(startMs).toISOString().slice(0, 10);
}

function uniqueBy<T, K extends keyof T>(items: readonly T[], key: K): T[] {
  return [...new Map(items.map((item) => [item[key], item])).values()];
}

function mergeCycleChunks(chunks: WhoopCycleRecord[][]): WhoopCycleRecord[] {
  const byId = new Map<number, { startMs: number; record: WhoopCycleRecord }>();
  for (const record of chunks.flat()) {
    let startMs = 0;
    try {
      startMs = parseWhoopRange(record.cycle.during).startMs;
    } catch {
      continue;
    }
    const existing = byId.get(record.cycle.id);
    if (existing) {
      byId.set(record.cycle.id, {
        startMs,
        record: {
          ...record,
          sleeps: record.sleeps?.length ? record.sleeps : existing.record.sleeps,
          recovery: record.recovery ?? existing.record.recovery,
          workouts: uniqueBy(
            [...(existing.record.workouts ?? []), ...(record.workouts ?? [])],
            "activity_id",
          ),
          v2_activities: uniqueBy(
            [...(existing.record.v2_activities ?? []), ...(record.v2_activities ?? [])],
            "id",
          ),
        },
      });
    } else {
      byId.set(record.cycle.id, { startMs, record });
    }
  }
  return [...byId.values()].toSorted((a, b) => a.startMs - b.startMs).map((entry) => entry.record);
}

function pickPrimarySleep(sleeps: WhoopCycleRecord["sleeps"]) {
  if (!sleeps || sleeps.length === 0) return null;
  const nonNaps = sleeps.filter((s) => !s.is_nap);
  const candidates = nonNaps.length > 0 ? nonNaps : sleeps;
  return candidates.toSorted(
    (a, b) => (b.quality_duration ?? 0) - (a.quality_duration ?? 0),
  )[0]!;
}

export class WhoopSyncer {
  private inFlight: Promise<WhoopSyncOutcome> | null = null;
  private refreshInFlight: Promise<WhoopAppToken> | null = null;

  constructor(
    private readonly space: Space,
    private readonly driver: SqlDriver,
    private readonly seedTokensJson: string | null,
    private readonly publish: (head: number) => void,
    private readonly fetchFn: (input: string | URL, init?: RequestInit) => Promise<Response> = (
      input,
      init,
    ) => fetch(input, init),
    private readonly clock: () => number = () => Date.now(),
  ) {}

  /** Calls `fetchFn` unbound so Cloudflare Workers never throws `TypeError: Illegal invocation` on `this`. */
  private request(input: string | URL, init?: RequestInit): Promise<Response> {
    const fn = this.fetchFn;
    return fn(input, init);
  }

  private readState<T>(key: string): T | null {
    const row = this.driver.exec("SELECT value FROM _whoop_state WHERE key = ?", [key])[0];
    if (!row || typeof row.value !== "string") return null;
    try {
      return JSON.parse(row.value) as T;
    } catch {
      return null;
    }
  }

  private writeState(key: string, value: unknown) {
    this.driver.exec("INSERT OR REPLACE INTO _whoop_state (key, value) VALUES (?, ?)", [
      key,
      JSON.stringify(value),
    ]);
  }

  private loadToken(): WhoopAppToken | null {
    const now = this.clock();
    const envSeed = parseSeedToken(this.seedTokensJson);
    let stored = this.readState<WhoopAppToken>("app_tokens");
    const seedFingerprint = this.readState<string>("app_seed_fingerprint");
    // Compare full token string (Cognito JWE/JWT headers share identical leading bytes).
    const envFingerprint = envSeed?.refreshToken || envSeed?.accessToken || null;

    if (!stored && envSeed) {
      stored = envSeed;
      this.writeState("app_tokens", stored);
      if (envFingerprint) this.writeState("app_seed_fingerprint", envFingerprint);
    } else if (
      envSeed &&
      envFingerprint &&
      seedFingerprint !== envFingerprint &&
      (!stored || (!stored.refreshToken && stored.expiresAt < now) || Boolean(this.readMeta().authError))
    ) {
      // A freshly pushed WHOOP_APP_TOKENS secret replaces a dead/expired stored session.
      stored = envSeed;
      this.writeState("app_tokens", stored);
      this.writeState("app_seed_fingerprint", envFingerprint);
      const meta = this.readMeta();
      if (meta.authError) {
        meta.authError = null;
        meta.backoffUntil = null;
        this.writeState("meta", meta);
      }
    }
    return stored;
  }

  private readMeta(): WhoopSyncMeta {
    return { ...defaultMeta(), ...this.readState<Partial<WhoopSyncMeta>>("meta") };
  }

  status(): WhoopStatus {
    const now = this.clock();
    const token = this.loadToken();
    const meta = this.readMeta();
    const dayStats = this.driver.exec(
      "SELECT COUNT(*) AS total, SUM(CASE WHEN settled = 1 THEN 1 ELSE 0 END) AS settled, MIN(id) AS earliest, MAX(id) AS latest FROM whoop_days",
    )[0];
    const hrStats = this.driver.exec("SELECT COUNT(*) AS total FROM _whoop_hr_6s")[0];

    return {
      configured: Boolean(token && (token.accessToken || token.refreshToken)),
      token: {
        userId: token?.userId && token.userId > 0 ? token.userId : null,
        clientId: token?.clientId ?? null,
        hasRefreshToken: Boolean(token?.refreshToken),
        expiresAt: token?.expiresAt ? new Date(token.expiresAt).toISOString() : null,
        savedAt: token?.savedAt ?? null,
        refreshedAt: token?.refreshedAt ?? null,
        accessValid: Boolean(token?.accessToken && token.expiresAt > now),
        canRefresh: Boolean(token?.refreshToken),
      },
      cache: {
        dayCount: Number(dayStats?.total ?? 0),
        settledDayCount: Number(dayStats?.settled ?? 0),
        hr6sDayCount: Number(hrStats?.total ?? 0),
        earliestDay: typeof dayStats?.earliest === "string" ? dayStats.earliest : null,
        latestDay: typeof dayStats?.latest === "string" ? dayStats.latest : null,
      },
      ...meta,
    };
  }

  /**
   * Saves or rotates a WHOOP app session pushed from `whoop-pull --app-login` or `--app-refresh-token`,
   * immediately verifying and persisting it in `_whoop_state` so Cloudflare remains the single token owner.
   */
  async setToken(input: WhoopTokenInput): Promise<{
    userId: number;
    clientId: string;
    expiresAt: string;
    hasRefreshToken: boolean;
  }> {
    const now = this.clock();
    const existing = this.readState<WhoopAppToken>("app_tokens");
    const installationId =
      input.installationId ?? existing?.installationId ?? crypto.randomUUID().toUpperCase();
    const accessToken = input.accessToken?.trim() || "";
    const refreshToken = input.refreshToken?.trim() || undefined;
    if (!accessToken && !refreshToken) {
      throw new Error("Provide accessToken or refreshToken.");
    }

    let token: WhoopAppToken;
    if (!accessToken && refreshToken) {
      const clientId = input.clientId?.trim() || existing?.clientId || WHOOP_WEB_CLIENT_ID;
      const rotated = await this.refreshViaCognito(refreshToken, clientId);
      const claims = decodeJwtClaims(rotated.accessToken);
      const claimUserId = Number(claims["custom:user_id"]);
      token = {
        accessToken: rotated.accessToken,
        refreshToken: rotated.refreshToken,
        expiresAt: rotated.expiresAt,
        userId: Number.isInteger(claimUserId) && claimUserId > 0 ? claimUserId : 0,
        clientId: rotated.clientId ?? clientId,
        installationId,
        savedAt: new Date(now).toISOString(),
        refreshedAt: new Date(now).toISOString(),
      };
      // Persist the rotated refresh token immediately before any follow-up bootstrap network call.
      this.writeState("app_tokens", token);
    } else {
      const claims = decodeJwtClaims(accessToken);
      const expiresAt =
        typeof input.expiresAt === "number" && Number.isFinite(input.expiresAt)
          ? input.expiresAt
          : claims.exp
            ? claims.exp * 1000
            : 0;
      if (!expiresAt) {
        throw new Error("accessToken is not a valid WHOOP JWT (missing exp claim).");
      }
      const claimUserId = Number(claims["custom:user_id"]);
      token = {
        accessToken,
        refreshToken,
        expiresAt,
        userId:
          typeof input.userId === "number" && input.userId > 0
            ? input.userId
            : Number.isInteger(claimUserId) && claimUserId > 0
              ? claimUserId
              : 0,
        clientId: input.clientId?.trim() || claims.client_id || WHOOP_WEB_CLIENT_ID,
        installationId,
        savedAt: new Date(now).toISOString(),
      };
    }

    if (!token.userId) {
      token.userId = await this.fetchBootstrapUserId(token, DEFAULT_TIME_ZONE);
    }

    this.writeState("app_tokens", token);
    const meta = this.readMeta();
    meta.authError = null;
    meta.lastError = null;
    meta.backoffUntil = null;
    meta.consecutiveRateLimits = 0;
    this.writeState("meta", meta);

    return {
      userId: token.userId,
      clientId: token.clientId ?? WHOOP_WEB_CLIENT_ID,
      expiresAt: new Date(token.expiresAt).toISOString(),
      hasRefreshToken: Boolean(token.refreshToken),
    };
  }

  /** Owner-only passthrough to `api.prod.whoop.com` using the DO's single managed token. */
  async proxy(pathname: string, searchParams: URLSearchParams): Promise<unknown> {
    const validated = validateWhoopApiPath(pathname);
    const meta = this.readMeta();
    const tz = validTimeZone(meta.timeZone) ?? DEFAULT_TIME_ZONE;
    const params: Record<string, string> = {};
    for (const [k, v] of searchParams.entries()) {
      if (k !== "path") params[k] = v;
    }
    return this.whoopGet(validated.pathname, params, tz);
  }

  private appHeaders(token: WhoopAppToken, timeZone: string): Record<string, string> {
    return {
      authorization: `Bearer ${token.accessToken}`,
      "user-agent": "iOS",
      "x-whoop-device-platform": "iOS",
      "x-whoop-ios-version": IOS_APP_VERSION,
      "x-whoop-ios-build-number": IOS_BUILD_NUMBER,
      "x-whoop-bundle-name": IOS_BUNDLE_NAME,
      "x-whoop-installation-identifier": token.installationId ?? crypto.randomUUID().toUpperCase(),
      "x-whoop-time-zone": timeZone,
      "x-whoop-clock-format": "TWELVE_HOUR",
      currency: "USD",
      locale: "en_US",
      "accept-language": "en",
      accept: "*/*",
    };
  }

  private async refreshViaCognito(refreshToken: string, clientId: string): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
    clientId?: string;
  }> {
    const res = await this.request(COGNITO_PROXY_URL, {
      method: "POST",
      headers: {
        "content-type": "application/x-amz-json-1.1",
        "x-amz-target": "AWSCognitoIdentityProviderService.InitiateAuth",
        "amz-sdk-request": "attempt=1; max=2",
        "amz-sdk-invocation-id": crypto.randomUUID(),
        "user-agent": COGNITO_USER_AGENT,
        accept: "*/*",
        "accept-language": "en-US,en;q=0.9",
      },
      body: JSON.stringify({
        AuthFlow: "REFRESH_TOKEN_AUTH",
        AuthParameters: { REFRESH_TOKEN: refreshToken },
        ClientId: clientId,
      }),
    });
    const text = await res.text();
    if (!res.ok) {
      if (res.status === 429) {
        const retryAfter =
          Number(res.headers.get("retry-after")) || Number(res.headers.get("x-ratelimit-reset")) || undefined;
        throw new WhoopHttpError(429, `WHOOP Cognito refresh rate-limited (${res.status})`, retryAfter);
      }
      let type = "";
      let detail = text.slice(0, 250);
      try {
        const parsed = JSON.parse(text) as { __type?: string; message?: string };
        type = parsed.__type ?? "";
        detail = `${type || "error"}: ${parsed.message ?? text}`;
      } catch {
        // Non-JSON response.
      }
      const isAuthFailure =
        (res.status === 400 || res.status === 401) &&
        !/TooManyRequests|LimitExceeded|InternalError|ServiceUnavailable|Throttl/i.test(type);
      if (isAuthFailure) {
        throw new WhoopAuthError(
          `WHOOP rejected the saved refresh token (${res.status}: ${detail}). Run \`whoop-pull --app-login\` to refresh Cloudflare's session.`,
        );
      }
      throw new WhoopHttpError(res.status, `WHOOP Cognito refresh failed (${res.status}): ${detail}`);
    }
    const data = JSON.parse(text) as {
      AuthenticationResult?: { AccessToken?: string; RefreshToken?: string; ExpiresIn?: number };
    };
    const auth = data.AuthenticationResult;
    if (!auth?.AccessToken) {
      throw new Error("WHOOP Cognito refresh returned no AccessToken.");
    }
    const claims = decodeJwtClaims(auth.AccessToken);
    const expiresAt = claims.exp
      ? claims.exp * 1000
      : this.clock() + (auth.ExpiresIn ?? 86_400) * 1000;
    return {
      accessToken: auth.AccessToken,
      refreshToken: auth.RefreshToken ?? refreshToken,
      expiresAt,
      clientId: claims.client_id ?? clientId,
    };
  }

  private async fetchBootstrapUserId(token: WhoopAppToken, timeZone: string): Promise<number> {
    const res = await this.request(
      `${API_BASE}/users-service/v2/bootstrap/?accountType=users&apiVersion=7&include=profile`,
      { headers: this.appHeaders(token, timeZone) },
    );
    if (!res.ok) {
      if (res.status === 401) {
        throw new WhoopAuthError("WHOOP refused the access token during bootstrap.");
      }
      throw new WhoopHttpError(res.status, `WHOOP bootstrap failed (${res.status})`);
    }
    const data = (await res.json()) as {
      id?: number;
      user?: { id?: number };
      profile?: { user_id?: number };
    };
    const userId = data.user?.id ?? data.profile?.user_id ?? data.id;
    if (typeof userId !== "number") {
      throw new Error(`WHOOP bootstrap returned no user id.`);
    }
    return userId;
  }

  /**
   * Ensures a fresh access token with single-flight coalescing so concurrent callers (`Promise.all` or
   * interleaved `/api/whoop/proxy`) never double-spend the rotating Cognito refresh token.
   */
  private async ensureToken(timeZone: string, rejectedAccessToken?: string): Promise<WhoopAppToken> {
    if (this.refreshInFlight) {
      const rotated = await this.refreshInFlight;
      if (!rejectedAccessToken || rotated.accessToken !== rejectedAccessToken) {
        return rotated;
      }
    }

    const now = this.clock();
    const current = this.loadToken();
    if (!current) {
      throw new WhoopAuthError("No WHOOP app session stored. Run `whoop-pull --app-login`.");
    }

    const forceRefresh =
      rejectedAccessToken !== undefined && current.accessToken === rejectedAccessToken;
    const lastRefreshMs = Date.parse(current.refreshedAt ?? current.savedAt ?? "") || 0;
    const dueKeepalive = lastRefreshMs > 0 && now - lastRefreshMs >= KEEPALIVE_MAX_AGE_MS;
    const nearExpiry = !current.accessToken || current.expiresAt - ACCESS_REFRESH_MARGIN_MS <= now;

    if (!forceRefresh && !nearExpiry && !dueKeepalive && current.userId > 0) {
      return current;
    }

    if (!current.refreshToken) {
      if (!forceRefresh && current.accessToken && current.expiresAt > now) {
        if (!current.userId) {
          current.userId = await this.fetchBootstrapUserId(current, timeZone);
          this.writeState("app_tokens", current);
        }
        return current;
      }
      throw new WhoopAuthError("WHOOP access token expired and has no refresh token.");
    }

    const run = this.rotateToken(current, timeZone).finally(() => {
      this.refreshInFlight = null;
    });
    this.refreshInFlight = run;
    return run;
  }

  private async rotateToken(current: WhoopAppToken, timeZone: string): Promise<WhoopAppToken> {
    const now = this.clock();
    const clientId =
      current.clientId ?? decodeJwtClaims(current.accessToken).client_id ?? WHOOP_WEB_CLIENT_ID;
    const rotated = await this.refreshViaCognito(current.refreshToken!, clientId);
    const claims = decodeJwtClaims(rotated.accessToken);
    const claimUserId = Number(claims["custom:user_id"]);
    const nowIso = new Date(now).toISOString();
    const updated: WhoopAppToken = {
      ...current,
      accessToken: rotated.accessToken,
      refreshToken: rotated.refreshToken,
      expiresAt: rotated.expiresAt,
      userId:
        current.userId > 0
          ? current.userId
          : Number.isInteger(claimUserId) && claimUserId > 0
            ? claimUserId
            : 0,
      clientId: rotated.clientId ?? clientId,
      installationId: current.installationId ?? crypto.randomUUID().toUpperCase(),
      refreshedAt: nowIso,
    };
    // Persist the rotated refresh token BEFORE any subsequent network call!
    this.writeState("app_tokens", updated);

    if (!updated.userId) {
      updated.userId = await this.fetchBootstrapUserId(updated, timeZone);
      this.writeState("app_tokens", updated);
    }
    return updated;
  }

  private async whoopGet<T>(
    pathname: string,
    params: Record<string, string | number | undefined>,
    timeZone: string,
    { allowNotFound = false } = {},
  ): Promise<T | null> {
    const url = validateWhoopApiPath(pathname);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }
    if (!url.searchParams.has("apiVersion")) url.searchParams.set("apiVersion", "7");

    let rejectedAccessToken: string | undefined;
    while (true) {
      const token = await this.ensureToken(timeZone, rejectedAccessToken);
      const res = await this.request(url.toString(), {
        headers: this.appHeaders(token, timeZone),
      });
      if (res.status === 401 && rejectedAccessToken === undefined && token.refreshToken) {
        rejectedAccessToken = token.accessToken;
        continue;
      }
      if (res.status === 204 || (allowNotFound && res.status === 404)) return null;
      const body = await res.text();
      if (res.status === 429) {
        const retryAfter =
          Number(res.headers.get("retry-after")) || Number(res.headers.get("x-ratelimit-reset")) || undefined;
        throw new WhoopHttpError(429, `WHOOP GET ${pathname} rate-limited (429)`, retryAfter);
      }
      if (res.status === 401) {
        throw new WhoopAuthError(
          `WHOOP refused the session on GET ${pathname} (401). Run \`whoop-pull --app-login\`.`,
        );
      }
      if (!res.ok) {
        throw new WhoopHttpError(
          res.status,
          `WHOOP GET ${pathname} failed (${res.status}): ${body.slice(0, 200)}`,
        );
      }
      return body ? (JSON.parse(body) as T) : null;
    }
  }

  /**
   * Syncs WHOOP data into `whoop_days`, `whoop_activities`, and `_whoop_hr_6s` with single-flight coalescing,
   * foreground throttling, settled-day skipping, automatic token keepalive, and exponential 429 backoff.
   */
  async sync(options: SyncOptions = {}): Promise<WhoopSyncOutcome> {
    if (!this.loadToken()) return { status: "unconfigured" };
    if (this.inFlight) return this.inFlight;

    const now = this.clock();
    const meta = this.readMeta();
    const incomingTz = validTimeZone(options.timeZone);
    if (incomingTz && incomingTz !== meta.timeZone) {
      meta.timeZone = incomingTz;
      this.writeState("meta", meta);
    }
    const throttleMs = options.throttleMs ?? FOREGROUND_THROTTLE_MS;
    const explicitRange = Boolean(options.from || options.to || options.days);

    if (!options.force && !options.refresh) {
      if (meta.backoffUntil != null && now < meta.backoffUntil) {
        if (meta.authError) {
          return { status: "auth_required", reason: meta.authError };
        }
        return {
          status: "backoff",
          backoffUntil: new Date(meta.backoffUntil).toISOString(),
          reason: meta.lastError ?? "Rate limited by WHOOP",
        };
      }
      if (!explicitRange && meta.lastSyncAt != null && now - meta.lastSyncAt < throttleMs) {
        return {
          status: "throttled",
          lastSyncAt: new Date(meta.lastSyncAt).toISOString(),
          nextAllowedAt: new Date(meta.lastSyncAt + throttleMs).toISOString(),
        };
      }
    }

    const run = this.executeSync(meta, options).finally(() => {
      this.inFlight = null;
    });
    this.inFlight = run;
    return run;
  }

  private async executeSync(meta: WhoopSyncMeta, options: SyncOptions): Promise<WhoopSyncOutcome> {
    const now = this.clock();
    const timeZone =
      validTimeZone(options.timeZone) ?? validTimeZone(meta.timeZone) ?? DEFAULT_TIME_ZONE;
    const today = localDayString(now, timeZone);
    const db = openDb(this.space, this.driver);

    const hasAnyDays = this.driver.exec("SELECT 1 FROM whoop_days LIMIT 1").length > 0;
    const needsFull =
      !hasAnyDays ||
      meta.lastFullSyncAt == null ||
      now - meta.lastFullSyncAt >= FULL_SYNC_INTERVAL_MS;

    let fromDay: string;
    let toDay: string;
    if (options.from || options.to) {
      toDay = options.to && options.to <= today ? options.to : today;
      fromDay = options.from ?? addDaysUtc(toDay, -(Math.max(1, options.days ?? 7) - 1));
      if (fromDay > toDay) fromDay = toDay;
    } else {
      const defaultCount = !hasAnyDays ? DEFAULT_INITIAL_DAYS : needsFull ? 7 : 2;
      const dayCount = Math.min(90, Math.max(1, options.days ?? defaultCount));
      toDay = today;
      fromDay = addDaysUtc(toDay, -(dayCount - 1));
    }

    const requestedDays = enumerateDays(fromDay, toDay);
    const existingRows = new Map(
      db
        .all("whoop_days", "id >= ? AND id <= ?", [fromDay, toDay])
        .map((row) => [row.id, row]),
    );
    const throttleMs = options.throttleMs ?? FOREGROUND_THROTTLE_MS;
    const recentlySynced = meta.lastSyncAt != null && now - meta.lastSyncAt < throttleMs;

    // Decide which days actually need fetching from WHOOP.
    const candidates = requestedDays.filter((dayStr) => {
      if (options.refresh) return true;
      const existing = existingRows.get(dayStr);
      if (!existing) return true;
      if (existing.settled) return false;
      // Unsettled days (today / yesterday) skip re-fetch when an explicit range query runs inside the throttle window.
      if (!options.force && recentlySynced && (options.from || options.to || options.days)) {
        return false;
      }
      return true;
    });

    if (candidates.length === 0) {
      // Even if all requested days are already cached, still ensure token keepalive runs on cron/force.
      if (options.force || !recentlySynced) {
        try {
          await this.ensureToken(timeZone);
        } catch (error) {
          return this.handleError(error, meta, now);
        }
      }
      const syncedAt = new Date(now).toISOString();
      return {
        status: "synced",
        days: requestedDays,
        fetchedDays: [],
        remainingDays: [],
        activities: 0,
        syncedAt,
      };
    }

    // Cap uncached days per Worker invocation so big backfills never hit subrequest or CPU limits.
    const batchDays = candidates.slice(-MAX_UNCACHED_DAYS_PER_RUN);
    const remainingDays = candidates.slice(0, candidates.length - batchDays.length);
    const batchSet = new Set(batchDays);
    const batchFrom = batchDays[0]!;
    const batchTo = batchDays.at(-1)!;

    try {
      const token = await this.ensureToken(timeZone);

      // 1. Fetch cycles/details in 7-day UTC chunks covering [batchFrom - 1d, batchTo + 1d].
      const rangeStartMs = Date.parse(`${addDaysUtc(batchFrom, -1)}T00:00:00Z`);
      const rangeEndMs = Math.min(Date.parse(`${addDaysUtc(batchTo, 2)}T00:00:00Z`), now + 60_000);
      const WEEK_MS = 7 * 86_400_000;
      const cycleChunks: WhoopCycleRecord[][] = [];
      for (let chunkStart = rangeStartMs; chunkStart < rangeEndMs; chunkStart += WEEK_MS) {
        const chunkEnd = Math.min(chunkStart + WEEK_MS, rangeEndMs);
        const res = await this.whoopGet<{ records?: WhoopCycleRecord[] }>(
          "/core-details-bff/v0/cycles/details",
          {
            id: token.userId,
            startTime: new Date(chunkStart).toISOString(),
            endTime: new Date(chunkEnd).toISOString(),
            limit: 50,
          },
          timeZone,
        );
        cycleChunks.push(res?.records ?? []);
      }

      const mergedCycles = mergeCycleChunks(cycleChunks);
      const selectedCycles = mergedCycles
        .map((record) => {
          const range = parseWhoopRange(record.cycle.during);
          const date = cycleDateOf(record);
          return { record, date, startMs: range.startMs, endMs: range.endMs };
        })
        .filter((entry) => batchSet.has(entry.date));

      // 2. Fetch 6-second heart rate only for the union of UTC days overlapping each selected cycle (never intermediate gaps).
      const hrSamplesAll: HrSampleMs[] = [];
      const hrEmptyUtcDays = new Set<string>();
      if (selectedCycles.length > 0) {
        const utcDayMap = new Map<string, { day: string; startMs: number; endMs: number }>();
        for (const c of selectedCycles) {
          for (const chunk of utcDaysCovering(c.startMs, Math.min(c.endMs ?? now, now))) {
            utcDayMap.set(chunk.day, chunk);
          }
        }
        const utcDays = [...utcDayMap.values()].toSorted((a, b) => a.startMs - b.startMs);
        for (const chunk of utcDays) {
          const cached = this.driver.exec(
            "SELECT runs, settled FROM _whoop_hr_6s WHERE day = ?",
            [chunk.day],
          )[0];
          const cachedSamples: HrSampleMs[] = (() => {
            if (typeof cached?.runs !== "string") return [];
            try {
              return decodeHr6sRuns(JSON.parse(cached.runs) as Hr6sRun[]);
            } catch {
              return [];
            }
          })();
          const isCachedSettled = !options.refresh && cached && Number(cached.settled) === 1 && cachedSamples.length > 0;
          if (isCachedSettled) {
            hrSamplesAll.push(...cachedSamples);
            continue;
          }
          const hrRes = await this.whoopGet<{ values?: { time: number; data: number | null }[] }>(
            `/metrics-service/v1/metrics/user/${token.userId}`,
            {
              name: "heart_rate",
              start: new Date(chunk.startMs).toISOString(),
              end: new Date(chunk.endMs).toISOString(),
              step: 6,
              order: "t",
            },
            timeZone,
            { allowNotFound: true },
          );
          const daySamples: HrSampleMs[] = [];
          for (const v of hrRes?.values ?? []) {
            if (v.data != null && v.data > 0 && v.time >= chunk.startMs && v.time < chunk.endMs) {
              daySamples.push({ time: v.time, bpm: v.data });
            }
          }
          if (daySamples.length > 0) {
            const runs = encodeHr6sRuns(daySamples);
            const settled = now >= chunk.endMs + SETTLE_DAYS_MS ? 1 : 0;
            this.driver.exec(
              "INSERT OR REPLACE INTO _whoop_hr_6s (day, runs, sample_count, settled, updated_at) VALUES (?, ?, ?, ?, ?)",
              [chunk.day, JSON.stringify(runs), daySamples.length, settled, new Date(now).toISOString()],
            );
            hrSamplesAll.push(...daySamples);
          } else {
            // Transient empty/404 response: preserve any previously cached 6s HR runs and keep overlapping days unsettled.
            hrEmptyUtcDays.add(chunk.day);
            if (cachedSamples.length > 0) hrSamplesAll.push(...cachedSamples);
          }
        }
      }
      hrSamplesAll.sort((a, b) => a.time - b.time);

      // 3. Per-cycle Strain Deep Dive + Stress Monitor BFF + assemble synced rows.
      const syncedAt = new Date(now).toISOString();
      const dayRows: RowOf<"whoop_days">[] = [];
      const activityRows: RowOf<"whoop_activities">[] = [];
      const staleActivityIds: string[] = [];
      let detailError: string | null = null;

      for (const { record, date, startMs, endMs } of selectedCycles) {
        const cycleEndMs = endMs ?? now;
        const prev = existingRows.get(date);
        // A day settles only once all three answered, so one that failed is asked for again.
        let detailFailed = false;
        const detail = (pathname: string, params: Record<string, string> = {}) =>
          this.whoopGet(pathname, params, timeZone, { allowNotFound: true }).catch((err) => {
            if (err instanceof WhoopHttpError && err.status === 429) throw err;
            if (err instanceof WhoopAuthError) throw err;
            detailFailed = true;
            detailError = err instanceof Error ? err.message : String(err);
            console.warn(detailError);
            return null;
          });

        const [deepDiveRaw, stressRaw, homeRaw] = await Promise.all([
          detail("/home-service/v1/deep-dive/strain", { date }),
          detail(`/health-service/v2/stress-bff/${date}`),
          detail("/home-service/v1/home", { date }),
        ]);

        const deepDive = deepDiveRaw ? parseStrainDeepDive(deepDiveRaw) : null;
        const stressSeries = stressRaw
          ? parseStressBff(stressRaw, {
              cycleStartMs: startMs,
              cycleEndMs: endMs,
              nowMs: now,
              stepMinutes: 3,
            })
          : [];

        const cycleHr6s = hrSamplesAll.filter((s) => s.time >= startMs && s.time < cycleEndMs);
        const heartRateSeries = hrSamplesToSeries(cycleHr6s, 60);

        const sleep = pickPrimarySleep(record.sleeps);
        let sleepStartAt: string | null = null;
        let sleepEndAt: string | null = null;
        if (sleep?.during) {
          try {
            const sr = parseWhoopRange(sleep.during);
            sleepStartAt = new Date(sr.startMs).toISOString();
            sleepEndAt = sr.endMs != null ? new Date(sr.endMs).toISOString() : null;
          } catch {
            // Ignore malformed sleep range.
          }
        }

        const rec = record.recovery;
        const hrvMs =
          typeof rec?.hrv_rmssd === "number" && Number.isFinite(rec.hrv_rmssd) && rec.hrv_rmssd >= 0
            ? Math.round(rec.hrv_rmssd * 1000 * 100) / 100
            : null;
        const sleepEfficiency =
          typeof sleep?.in_sleep_efficiency === "number" &&
          Number.isFinite(sleep.in_sleep_efficiency) &&
          sleep.in_sleep_efficiency >= 0
            ? Math.round(
                (sleep.in_sleep_efficiency <= 1.01
                  ? sleep.in_sleep_efficiency * 100
                  : sleep.in_sleep_efficiency) * 10,
              ) / 10
            : null;

        const prevStress = Array.isArray(prev?.stressSeries) ? prev.stressSeries : [];
        const prevHr = Array.isArray(prev?.heartRateSeries) ? prev.heartRateSeries : [];
        const finalStress = stressSeries.length > 0 ? stressSeries : prevStress;
        const finalHr = heartRateSeries.length > 0 ? heartRateSeries : prevHr;
        const cycleHadEmptyHr = utcDaysCovering(startMs, Math.min(cycleEndMs, now)).some((c) =>
          hrEmptyUtcDays.has(c.day),
        );
        const isSettled =
          !detailFailed &&
          !cycleHadEmptyHr &&
          record.cycle.data_state === "complete" &&
          endMs != null &&
          now >= endMs + SETTLE_DAYS_MS &&
          heartRateSeries.length > 0;

        dayRows.push({
          id: date,
          cycleId: record.cycle.id,
          startedAt: new Date(startMs).toISOString(),
          endedAt: endMs != null ? new Date(endMs).toISOString() : null,
          dataState: record.cycle.data_state ?? null,
          timezoneOffset: record.cycle.timezone_offset ?? null,
          strain: reading(record.cycle.scaled_strain) ?? prev?.strain ?? null,
          rawDayStrain: reading(record.cycle.day_strain) ?? prev?.rawDayStrain ?? null,
          strainTarget: reading(deepDive?.target?.value) ?? prev?.strainTarget ?? null,
          strainTargetLow: reading(deepDive?.target?.low) ?? prev?.strainTargetLow ?? null,
          strainTargetHigh: reading(deepDive?.target?.high) ?? prev?.strainTargetHigh ?? null,
          kilojoules: reading(record.cycle.day_kilojoules) ?? prev?.kilojoules ?? null,
          avgHeartRate: count(record.cycle.day_avg_heart_rate) ?? prev?.avgHeartRate ?? null,
          maxHeartRate: count(record.cycle.day_max_heart_rate) ?? prev?.maxHeartRate ?? null,
          recoveryScore: count(rec?.recovery_score) ?? prev?.recoveryScore ?? null,
          restingHeartRate: count(rec?.resting_heart_rate) ?? prev?.restingHeartRate ?? null,
          hrvMs: hrvMs ?? prev?.hrvMs ?? null,
          spo2Avg: reading(rec?.spo2) ?? prev?.spo2Avg ?? null,
          skinTempC: signedReading(rec?.skin_temp_celsius) ?? prev?.skinTempC ?? null,
          respiratoryRate: reading(sleep?.respiratory_rate) ?? prev?.respiratoryRate ?? null,
          sleepScore: count(sleep?.score) ?? prev?.sleepScore ?? null,
          sleepStartAt: sleepStartAt ?? prev?.sleepStartAt ?? null,
          sleepEndAt: sleepEndAt ?? prev?.sleepEndAt ?? null,
          sleepSeconds: millisToSec(sleep?.quality_duration) ?? prev?.sleepSeconds ?? null,
          deepSeconds: millisToSec(sleep?.slow_wave_sleep_duration) ?? prev?.deepSeconds ?? null,
          lightSeconds: millisToSec(sleep?.light_sleep_duration) ?? prev?.lightSeconds ?? null,
          remSeconds: millisToSec(sleep?.rem_sleep_duration) ?? prev?.remSeconds ?? null,
          awakeSeconds: millisToSec(sleep?.wake_duration) ?? prev?.awakeSeconds ?? null,
          sleepEfficiency: sleepEfficiency ?? prev?.sleepEfficiency ?? null,
          sleepConsistency: count(sleep?.sleep_consistency) ?? prev?.sleepConsistency ?? null,
          sleepNeedSeconds: millisToSec(sleep?.sleep_need) ?? prev?.sleepNeedSeconds ?? null,
          sleepDebtSeconds: millisToSec(sleep?.debt_post) ?? prev?.sleepDebtSeconds ?? null,
          steps: count(deepDive?.steps) ?? prev?.steps ?? null,
          contributors: deepDive?.contributors ?? prev?.contributors ?? null,
          keyStats: parseHomeKeyStats(homeRaw) ?? prev?.keyStats ?? null,
          syncedAt,
          settled: isSettled,
          stressSeries: finalStress,
          heartRateSeries: finalHr,
        });

        const existingDayActivities = db.all("whoop_activities", "day = ?", [date]);
        const existingActivityById = new Map(existingDayActivities.map((a) => [a.id, a]));
        const freshDayActivityIds = new Set<string>();
        for (const workout of record.workouts ?? []) {
          if (typeof workout.activity_id !== "string" || !workout.activity_id.trim()) continue;
          let wRange: { startMs: number; endMs: number | null };
          try {
            wRange = parseWhoopRange(workout.during);
          } catch {
            continue;
          }
          const wEndMs = wRange.endMs ?? cycleEndMs;
          const durationSeconds = Math.max(0, Math.round((wEndMs - wRange.startMs) / 1000));
          if (durationSeconds < 60) continue;
          const v2 = (record.v2_activities ?? []).find((a) => a.id === workout.activity_id);
          const name = (v2?.translated_type || v2?.type || `Sport ${workout.sport_id ?? 0}`).trim() || "Workout";
          const activityType = (v2?.type || "other").trim() || "other";
          const kj = reading(workout.kilojoules);
          const workoutHr = hrSamplesToSeries(
            cycleHr6s.filter((s) => s.time >= wRange.startMs && s.time < wEndMs),
            6,
          );
          const prevActHr = existingActivityById.get(workout.activity_id)?.heartRateSeries;
          freshDayActivityIds.add(workout.activity_id);
          activityRows.push({
            id: workout.activity_id,
            cycleId: record.cycle.id,
            day: date,
            name,
            activityType,
            sportId: typeof workout.sport_id === "number" ? Math.round(workout.sport_id) : null,
            startedAt: new Date(wRange.startMs).toISOString(),
            endedAt: new Date(wEndMs).toISOString(),
            durationSeconds,
            strain: reading(workout.score),
            rawIntensityScore: reading(workout.raw_intensity_score),
            cumulativeWorkoutIntensity: reading(workout.cumulative_workout_intensity),
            calories: kj != null ? Math.round(kj * KCAL_PER_KJ * 10) / 10 : null,
            kilojoules: kj,
            averageHeartRate: reading(workout.average_heart_rate),
            maxHeartRate: reading(workout.max_heart_rate),
            zoneDurations: sanitizeZoneDurations(workout.zone_durations_v2),
            heartRateSeries:
              workoutHr.length > 0 ? workoutHr : Array.isArray(prevActHr) ? prevActHr : [],
          });
        }
        // Prune workouts WHOOP removed or replaced on this day so stale rows never linger.
        for (const existing of existingDayActivities) {
          if (!freshDayActivityIds.has(existing.id)) staleActivityIds.push(existing.id);
        }
      }

      const freshActivityIds = new Set(activityRows.map((row) => row.id));
      const prunedActivityIds = [...new Set(staleActivityIds)].filter(
        (id) => !freshActivityIds.has(id),
      );
      // Days that aged out since the last sync go through this too. Two weeks back covers missed runs.
      const oldestSyncedHr = addDaysUtc(today, -SYNCED_HR_DAYS);
      const agedOut = [addDaysUtc(oldestSyncedHr, -14), addDaysUtc(oldestSyncedHr, -1)];
      const hasHr = (row: { heartRateSeries: unknown }) =>
        Array.isArray(row.heartRateSeries) && row.heartRateSeries.length > 0;
      const freshDays = new Set(dayRows.map((row) => row.id));
      const agedDays = db
        .all("whoop_days", "id >= ? AND id <= ?", agedOut)
        .filter((row) => hasHr(row) && !freshDays.has(row.id));
      const agedActivities = db
        .all("whoop_activities", "day >= ? AND day <= ?", agedOut)
        .filter((row) => hasHr(row) && !freshDays.has(row.day));
      const syncedHr = <T extends { startedAt: string | null; endedAt: string | null; heartRateSeries: unknown }>(
        day: string,
        row: T,
      ): T =>
        day < oldestSyncedHr && this.holdsHr6s(row.startedAt, row.endedAt)
          ? { ...row, heartRateSeries: [] }
          : row;
      const before = this.space.head();
      db.commit(
        ...[...agedDays, ...dayRows].map((row) => db.put("whoop_days", syncedHr(row.id, row))),
        ...[...agedActivities, ...activityRows].map((row) =>
          db.put("whoop_activities", syncedHr(row.day, row)),
        ),
        ...prunedActivityIds.map((id) => db.delete("whoop_activities", id)),
      );
      const after = this.space.head();
      if (after > before) this.publish(after);

      const touchedToday = batchSet.has(today) || (!options.from && !options.to);
      const coveredFullRecent =
        needsFull && remainingDays.length === 0 && toDay === today && requestedDays.length >= 7;
      const updatedMeta: WhoopSyncMeta = {
        ...meta,
        lastSyncAt: touchedToday ? now : meta.lastSyncAt,
        lastFullSyncAt: coveredFullRecent ? now : meta.lastFullSyncAt,
        backoffUntil: null,
        consecutiveRateLimits: 0,
        authError: null,
        lastError: detailError,
        lastSyncedDays: dayRows.map((r) => r.id),
      };
      this.writeState("meta", updatedMeta);

      return {
        status: "synced",
        days: requestedDays,
        fetchedDays: dayRows.map((r) => r.id),
        remainingDays,
        activities: activityRows.length,
        syncedAt,
      };
    } catch (error) {
      return this.handleError(error, meta, now);
    }
  }

  /** Whether the server's own table has readings for every UTC day a cycle or workout touches. */
  private holdsHr6s(startedAt: string | null, endedAt: string | null): boolean {
    if (!startedAt || !endedAt) return false;
    return utcDaysCovering(Date.parse(startedAt), Date.parse(endedAt)).every(
      ({ day }) =>
        this.driver.exec("SELECT 1 FROM _whoop_hr_6s WHERE day = ? AND sample_count > 0", [day]).length > 0,
    );
  }

  private handleError(error: unknown, meta: WhoopSyncMeta, now: number): WhoopSyncOutcome {
    if (error instanceof WhoopAuthError) {
      const backoffUntil = now + AUTH_BACKOFF_MS;
      this.writeState("meta", {
        ...meta,
        backoffUntil,
        authError: error.message,
        lastError: error.message,
      } satisfies WhoopSyncMeta);
      return { status: "auth_required", reason: error.message };
    }
    if (error instanceof WhoopHttpError && error.status === 429) {
      const nextCount = meta.consecutiveRateLimits + 1;
      const exponentialMs = Math.min(
        MAX_RATE_LIMIT_BACKOFF_MS,
        BASE_RATE_LIMIT_BACKOFF_MS * 2 ** (nextCount - 1),
      );
      const retryMs = error.retryAfterSec ? error.retryAfterSec * 1000 : 0;
      const backoffUntil = now + Math.max(exponentialMs, retryMs);
      this.writeState("meta", {
        ...meta,
        backoffUntil,
        consecutiveRateLimits: nextCount,
        lastError: error.message,
      } satisfies WhoopSyncMeta);
      return {
        status: "backoff",
        backoffUntil: new Date(backoffUntil).toISOString(),
        reason: error.message,
      };
    }
    this.writeState("meta", {
      ...meta,
      lastError: error instanceof Error ? error.message : String(error),
    } satisfies WhoopSyncMeta);
    if (error instanceof WhoopHttpError && error.status >= 500) {
      console.warn(error.message);
      return { status: "unavailable", reason: error.message };
    }
    throw error;
  }
}
