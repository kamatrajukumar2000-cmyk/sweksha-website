import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://swekshacvd.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

type Outcome = "success" | "degraded" | "denied" | "error";
type AuditEvent = {
  component: string; event_type: string; request_method: string; request_path: string;
  http_status: number; outcome: Outcome; details: string; actor_type: string;
  edge_region: string | null; request_id: string;
};

function serverKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; }
  catch { return ""; }
}

async function recordEvent(client: any, event: AuditEvent): Promise<void> {
  if (!client) { console.error("Security ledger unavailable; server credential is not configured."); return; }
  const { error } = await client.from("security_events").insert({ ...event, details: event.details.slice(0, 500) });
  if (error) console.error("Security ledger write failed:", error.message);
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const requestId = crypto.randomUUID();
  const requestPath = new URL(req.url).pathname.slice(0, 300);
  const edgeRegion = Deno.env.get("SB_REGION") || null;
  let auditClient: any = null;
  const audit = async (eventType: string, outcome: Outcome, status: number, details: string, actorType = "unknown") =>
    recordEvent(auditClient, {
      component: "security-monitor", event_type: eventType,
      request_method: req.method.slice(0, 12), request_path: requestPath,
      http_status: status, outcome, details, actor_type: actorType,
      edge_region: edgeRegion, request_id: requestId,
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
    const tokenMatch = authorization.match(/^Bearer\\s+(.+)$/i);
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

    return json({
      ok: true,
      source: "SWEKSHA server-side Edge Function audit ledger",
      summary: {
        events24h: totalCount.count || 0, success: successCount.count || 0,
        denied: deniedCount.count || 0, authFailures: authFailureCount.count || 0,
        degraded: degradedCount.count || 0, errors: errorCount.count || 0,
        returned: (eventRows.data || []).length,
        window: "Last 24 hours · latest 100 events shown",
      },
      events: eventRows.data || [],
      coverage: {
        monitoredComponents: ["ga4-realtime", "security-monitor"],
        authenticationAttempts: "captured_at_function_boundary",
        clientIp: "not_collected", visitorCountry: "not_collected",
        gatewayBlockedRequests: "not_connected",
        note: "Missing/invalid bearer tokens and verified non-admin requests reaching this function are recorded. Supabase gateway rejections before function execution, platform-wide Auth logs and GitHub Pages traffic are not ingested. Passwords, bearer tokens, raw IPs and user metadata are never stored.",
      },
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    const safeMessage = error instanceof Error ? error.message.slice(0, 240) : "Unexpected error";
    await audit("security_monitor_read_failed", "error", 503, safeMessage, "admin");
    console.error("Security monitor failed:", safeMessage);
    return json({ error: "Security monitoring data is temporarily unavailable." }, 503);
  }
});
