import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://swekshacvd.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

type Outcome = "success" | "degraded" | "denied" | "error" | "blocked_by_policy";
type AuditEvent = {
  created_at?: string;
  component: string;
  event_type: string;
  request_method: string;
  request_path: string;
  http_status: number;
  outcome: Outcome;
  details: string;
  actor_type: string;
  edge_region: string | null;
  request_id: string;
  severity?: "info" | "warning" | "critical";
};
type PlatformLogRow = {
  timestamp?: string;
  source?: string;
  request_path?: string;
  request_method?: string;
  http_status?: number | string;
  request_id?: string;
  severity_text?: string;
  auth_status?: number | string;
  auth_path?: string;
  auth_method?: string;
  auth_message?: string;
  auth_level?: string;
};

function serverKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; }
  catch { return ""; }
}

async function recordEvent(client: any, event: AuditEvent): Promise<void> {
  if (!client) return;
  const { error } = await client.from("security_events").insert({
    component: event.component,
    event_type: event.event_type,
    request_method: event.request_method,
    request_path: event.request_path,
    http_status: event.http_status,
    outcome: event.outcome === "blocked_by_policy" ? "denied" : event.outcome,
    details: event.details.slice(0, 500),
    actor_type: event.actor_type,
    edge_region: event.edge_region,
    request_id: event.request_id,
  });
  if (error) console.error("Security ledger write failed:", error.message);
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

function mapPlatformRow(row: PlatformLogRow): AuditEvent {
  const source = String(row.source || "platform");
  const rawPath = String(source === "auth_logs" ? row.auth_path || "" : row.request_path || "");
  const path = rawPath.split(/[?#]/, 1)[0].slice(0, 240);
  const method = String(source === "auth_logs" ? row.auth_method || "" : row.request_method || "").slice(0, 12);
  const status = Number(source === "auth_logs" ? row.auth_status || 0 : row.http_status || 0);
  const authFailure = source === "auth_logs";
  const expectedPolicyBlock = source === "edge_logs" && status === 403 && method === "HEAD" &&
    (path === "/rest/v1/candidate_profiles" || path === "/rest/v1/marketplace_listings");
  const isServerError = status >= 500 || ["ERROR", "FATAL"].includes(String(row.severity_text || "").toUpperCase());
  const component = ({
    edge_logs: "Supabase API Gateway",
    auth_logs: "Supabase Auth",
    function_edge_logs: "Edge Function Gateway",
    function_logs: "Edge Function Runtime",
    postgres_logs: "Postgres",
    postgrest_logs: "PostgREST",
  } as Record<string, string>)[source] || "Supabase Platform";
  const eventType = expectedPolicyBlock
    ? "expected_restricted_table_access"
    : authFailure
      ? "auth_platform_failure"
      : status === 401 || status === 403
        ? "gateway_request_denied"
        : "platform_server_error";
  const outcome: Outcome = expectedPolicyBlock ? "blocked_by_policy" : (status === 401 || status === 403) ? "denied" : "error";
  const severity: "info" | "warning" | "critical" = expectedPolicyBlock ? "info" : isServerError ? "critical" : "warning";
  const details = expectedPolicyBlock
    ? "Request denied by an intentionally restricted table policy; this is an expected access-control result, not automatically an attack."
    : authFailure
      ? "Supabase Auth recorded an authentication failure or error. User identifiers and raw log messages are intentionally withheld."
      : status
        ? "Supabase platform recorded HTTP " + status + " for " + (method || "service request") + " " + (path || "platform endpoint") + ". Review context before classifying as malicious."
        : "Supabase platform reported a server-side error. Sensitive log fields are intentionally withheld.";
  return {
    created_at: row.timestamp || new Date().toISOString(),
    component,
    event_type: eventType,
    request_method: method,
    request_path: path,
    http_status: Number.isFinite(status) ? status : 0,
    outcome,
    details,
    actor_type: "platform",
    edge_region: null,
    request_id: String(row.request_id || crypto.randomUUID()).slice(0, 100),
    severity,
  };
}

async function fetchPlatformEvents(projectRef: string, accessToken: string, start: string, end: string): Promise<AuditEvent[]> {
  const sql = `
    SELECT
      timestamp,
      source,
      coalesce(log_attributes['request.path'], log_attributes['request.pathname']) AS request_path,
      coalesce(log_attributes['request.method'], log_attributes['method']) AS request_method,
      toInt32OrZero(log_attributes['response.status_code']) AS http_status,
      log_attributes['request_id'] AS request_id,
      severity_text,
      toInt32OrZero(log_attributes['status']) AS auth_status,
      log_attributes['path'] AS auth_path,
      log_attributes['method'] AS auth_method,
      log_attributes['msg'] AS auth_message,
      log_attributes['level'] AS auth_level
    FROM logs
    WHERE
      (source = 'edge_logs' AND toInt32OrZero(log_attributes['response.status_code']) >= 400)
      OR (source = 'function_edge_logs' AND toInt32OrZero(log_attributes['response.status_code']) >= 400)
      OR (
        source = 'auth_logs'
        AND (
          toInt32OrZero(log_attributes['status']) >= 400
          OR lower(log_attributes['level']) IN ('error', 'fatal')
          OR positionCaseInsensitive(log_attributes['msg'], 'failed') > 0
          OR positionCaseInsensitive(log_attributes['msg'], 'invalid') > 0
        )
      )
      OR (source IN ('function_logs', 'postgres_logs', 'postgrest_logs')
        AND upper(severity_text) IN ('ERROR', 'FATAL')
        AND NOT (
          source = 'postgres_logs'
          AND (
            positionCaseInsensitive(event_message, 'permission denied for table candidate_profiles') > 0
            OR positionCaseInsensitive(event_message, 'permission denied for table marketplace_listings') > 0
          )
        )
      )
    ORDER BY timestamp DESC
    LIMIT 200
  `;
  const endpoint = new URL("https://api.supabase.com/v1/projects/" + encodeURIComponent(projectRef) + "/analytics/endpoints/logs");
  endpoint.searchParams.set("sql", sql);
  endpoint.searchParams.set("iso_timestamp_start", start);
  endpoint.searchParams.set("iso_timestamp_end", end);
  const response = await fetch(endpoint, {
    method: "GET",
    headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Supabase Management API returned HTTP " + response.status);
  const payload = await response.json() as { result?: PlatformLogRow[]; error?: string };
  if (payload.error) throw new Error("Supabase platform log query was rejected.");
  return Array.isArray(payload.result) ? payload.result.map(mapPlatformRow) : [];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const requestId = crypto.randomUUID();
  const requestPath = new URL(req.url).pathname.slice(0, 300);
  const edgeRegion = Deno.env.get("SB_REGION") || null;
  let auditClient: any = null;
  const audit = async (eventType: string, outcome: Outcome, status: number, details: string, actorType = "unknown") =>
    recordEvent(auditClient, {
      component: "security-monitor",
      event_type: eventType,
      request_method: req.method.slice(0, 12),
      request_path: requestPath,
      http_status: status,
      outcome,
      details,
      actor_type: actorType,
      edge_region: edgeRegion,
      request_id: requestId,
    });

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const key = serverKey();
    if (!url || !anon || !key) {
      console.error("Security monitor is missing required server configuration.");
      return json({ error: "Security monitoring is temporarily unavailable." }, 503);
    }
    auditClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

    if (req.method !== "POST") {
      await audit("method_not_allowed", "denied", 405, "Unsupported HTTP method.", "unknown");
      return json({ error: "POST required" }, 405);
    }

    const authorization = req.headers.get("Authorization") || "";
    const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
    const token = tokenMatch?.[1]?.trim() || "";
    if (!token) {
      await audit("authentication_missing", "denied", 401, "Request reached the function without a bearer token.", "anonymous");
      return json({ error: "Administrator sign-in required" }, 401);
    }

    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser(token);
    if (authError || !user) {
      await audit("authentication_invalid", "denied", 401, "Bearer token failed Supabase Auth verification.", "unauthenticated");
      return json({ error: "Administrator sign-in required" }, 401);
    }
    if (user.email?.toLowerCase() !== "kamatrajukumar2000@gmail.com") {
      await audit("administrator_authorization_denied", "denied", 403, "Verified user is not on the SWEKSHA administrator allowlist.", "authenticated_non_admin");
      return json({ error: "Administrator access required" }, 403);
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const now = new Date().toISOString();
    const [eventRows, totalCount, successCount, deniedCount, authFailureCount, degradedCount, errorCount] = await Promise.all([
      auditClient.from("security_events").select("id,created_at,component,event_type,request_method,request_path,http_status,outcome,details,actor_type,edge_region,request_id").gte("created_at", since).order("created_at", { ascending: false }).limit(100),
      auditClient.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since),
      auditClient.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since).eq("outcome", "success"),
      auditClient.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since).eq("outcome", "denied"),
      auditClient.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since).in("event_type", ["authentication_missing", "authentication_invalid", "administrator_authorization_denied"]),
      auditClient.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since).eq("outcome", "degraded"),
      auditClient.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since).eq("outcome", "error"),
    ]);
    for (const result of [eventRows, totalCount, successCount, deniedCount, authFailureCount, degradedCount, errorCount]) {
      if (result.error) throw new Error("Security event query failed: " + result.error.message);
    }

    let platformEvents: AuditEvent[] = [];
    let platformLogsStatus = "missing_management_api_token";
    const managementToken = Deno.env.get("SUPABASE_ACCESS_TOKEN") || "";
    if (managementToken) {
      try {
        platformEvents = await fetchPlatformEvents("xotqafgkubodqpirfpfb", managementToken, since, now);
        platformLogsStatus = "connected";
      } catch (error) {
        platformLogsStatus = "query_failed";
        console.error("Supabase platform log integration failed:", error instanceof Error ? error.message : "Unexpected error");
      }
    }

    const ledgerEvents = (eventRows.data || []).map((event: Record<string, unknown>) => ({
      ...event,
      severity: event.outcome === "error" ? "critical" : event.outcome === "denied" ? "warning" : "info",
    }));
    const events = [...ledgerEvents, ...platformEvents]
      .sort((a, b) => new Date(String(b.created_at || "")).getTime() - new Date(String(a.created_at || "")).getTime())
      .slice(0, 100);
    const platformDenied = platformEvents.filter(event => event.outcome === "denied").length;
    const platformAuthFailures = platformEvents.filter(event => event.event_type === "auth_platform_failure" || event.event_type === "gateway_request_denied").length;
    const platformErrors = platformEvents.filter(event => event.outcome === "error").length;

    return json({
      ok: true,
      source: "SWEKSHA security ledger + Supabase Management API platform logs",
      summary: {
        events24h: (totalCount.count || 0) + platformEvents.length,
        success: successCount.count || 0,
        denied: (deniedCount.count || 0) + platformDenied,
        authFailures: (authFailureCount.count || 0) + platformAuthFailures,
        degraded: degradedCount.count || 0,
        errors: (errorCount.count || 0) + platformErrors,
        platformEvents24h: platformEvents.length,
        returned: events.length,
        window: "Last 24 hours · latest 100 combined events shown",
      },
      events,
      coverage: {
        monitoredComponents: ["ga4-realtime", "security-monitor", "supabase-api-gateway", "supabase-auth", "edge-function-runtime", "postgres", "postgrest"],
        authenticationAttempts: platformLogsStatus === "connected" ? "captured_from_platform_auth_and_gateway_logs" : "gateway_logs_not_connected",
        clientIp: "not_collected_in_dashboard",
        visitorCountry: "not_collected_in_dashboard",
        gatewayBlockedRequests: platformLogsStatus === "connected" ? "captured_from_supabase_platform_logs" : "not_connected",
        platformLogsStatus,
        note: "Platform events are fetched server-to-server with a fine-grained Management API token. Raw IP addresses, user identifiers, bearer tokens, passwords and unfiltered provider log messages are never returned to the browser. Expected 403 responses from intentionally restricted candidate_profiles and marketplace_listings HEAD checks are labelled as policy blocks, not attacks.",
      },
      fetchedAt: now,
    });
  } catch (error) {
    const safeMessage = error instanceof Error ? error.message.slice(0, 240) : "Unexpected error";
    await audit("security_monitor_read_failed", "error", 503, safeMessage, "admin");
    console.error("Security monitor failed:", safeMessage);
    return json({ error: "Security monitoring data is temporarily unavailable." }, 503);
  }
});
