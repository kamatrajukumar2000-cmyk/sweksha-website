import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://swekshacvd.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

type SecurityEvent = {
  component: string; event_type: string; request_method: string; request_path: string;
  http_status: number; outcome: "success" | "degraded" | "denied" | "error";
  details?: string; actor_type?: string; edge_region?: string | null; request_id?: string;
};
async function recordSecurityEvent(client: any, event: SecurityEvent) {
  if (!client) { console.error("Security event ledger unavailable; check server-side Supabase secret configuration."); return; }
  const { error } = await client.from("security_events").insert({
    ...event, details: event.details?.slice(0, 500) ?? null,
    edge_region: event.edge_region?.slice(0, 40) ?? null,
    request_id: event.request_id?.slice(0, 120) ?? null,
  });
  if (error) console.error("Security event ledger write failed:", error.message);
}

function b64url(input: Uint8Array | string) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function pemBytes(pem: string) {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  const binary = atob(body);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function googleAccessToken(service: { client_email: string; private_key: string }) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: service.client_email,
    scope: "https://www.googleapis.com/auth/analytics.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = header + "." + claim;
  const key = await crypto.subtle.importKey(
    "pkcs8", pemBytes(service.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = new Uint8Array(await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned),
  ));
  const assertion = unsigned + "." + b64url(signature);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const payload = await response.json();
  if (!response.ok || !payload.access_token) throw new Error("Google OAuth failed: " + (payload.error_description || payload.error || response.status));
  return payload.access_token as string;
}

function nullableMetric(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const requestId = req.headers.get("x-request-id") || crypto.randomUUID();
  const requestPath = new URL(req.url).pathname;
  const edgeRegion = Deno.env.get("SB_REGION") || null;
  let auditClient: any = null;
  const audit = (eventType: string, outcome: SecurityEvent["outcome"], status: number, details: string, actorType = "unknown") =>
    recordSecurityEvent(auditClient, {
      component: "ga4-realtime", event_type: eventType,
      request_method: req.method.slice(0, 12), request_path: requestPath.slice(0, 300),
      http_status: status, outcome, details, actor_type: actorType,
      edge_region: edgeRegion, request_id: requestId,
    });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    let secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!secretKey) {
      try { secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; } catch { secretKey = ""; }
    }
    if (secretKey) auditClient = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
    if (req.method !== "POST") {
      await audit("method_not_allowed", "denied", 405, "Only POST is supported.", "unknown");
      return new Response(JSON.stringify({ error: "POST required" }), { status: 405, headers: cors });
    }
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      await audit("authentication_missing", "denied", 401, "No bearer token reached the function.", "anonymous");
      return new Response(JSON.stringify({ error: "Sign-in required" }), { status: 401, headers: cors });
    }
    const supabase = createClient(url, anon, { global: { headers: { Authorization: "Bearer " + token } } });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || user?.email?.toLowerCase() !== "kamatrajukumar2000@gmail.com") {
      await audit("administrator_authorization_denied", "denied", 403, "Authenticated user did not pass the SWEKSHA administrator allowlist.", "non_admin");
      return new Response(JSON.stringify({ error: "Administrator access required" }), { status: 403, headers: cors });
    }

    const raw = Deno.env.get("GA4_SERVICE_ACCOUNT_JSON");
    const propertyId = Deno.env.get("GA4_PROPERTY_ID");
    if (!raw || !propertyId) {
      await audit("ga4_credentials_missing", "degraded", 200, "GA4 service account or property ID is not configured.", "admin");
      return new Response(JSON.stringify({
        configured: false,
        status: "setup_required",
        error: "Google Analytics credentials are not configured in Supabase yet. Add GA4_SERVICE_ACCOUNT_JSON and GA4_PROPERTY_ID to Edge Function Secrets. Property ID: 550291270.",
        required: ["GA4_SERVICE_ACCOUNT_JSON", "GA4_PROPERTY_ID"],
      }), { status: 200, headers: cors });
    }
    let service: { client_email?: string; private_key?: string };
    try { service = JSON.parse(raw); } catch { throw new Error("GA4_SERVICE_ACCOUNT_JSON is not valid JSON."); }
    if (!service.client_email || !service.private_key || !/^\d+$/.test(propertyId)) {
      await audit("ga4_configuration_invalid", "degraded", 200, "GA4 service account JSON or numeric property ID is invalid.", "admin");
      return new Response(JSON.stringify({
        configured: false,
        status: "invalid_setup",
        error: "GA4 service account JSON or numeric Property ID is invalid. Expected GA4 Property ID 550291270.",
      }), { status: 200, headers: cors });
    }
    const accessToken = await googleAccessToken(service as { client_email: string; private_key: string });
    const reportResponse = await fetch(
      "https://analyticsdata.googleapis.com/v1beta/properties/" + propertyId + ":runRealtimeReport",
      {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({
          metrics: [{ name: "activeUsers" }, { name: "eventCount" }],
          dimensions: [{ name: "eventName" }, { name: "pagePathPlusQueryString" }],
          limit: 100,
        }),
      },
    );
    const report = await reportResponse.json();
    if (!reportResponse.ok) throw new Error("GA4 Realtime API: " + (report.error?.message || reportResponse.status));
    const totals = report.totals?.[0]?.metricValues || [];
    const rows = (report.rows || []).map((r: any) => ({
      eventName: r.dimensionValues?.[0]?.value || "(not set)",
      pagePath: r.dimensionValues?.[1]?.value || "(not set)",
      activeUsers: nullableMetric(r.metricValues?.[0]?.value),
      eventCount: nullableMetric(r.metricValues?.[1]?.value),
    }));
    await audit("ga4_realtime_fetch_succeeded", "success", 200, "Google Analytics Realtime API returned a report.", "admin");
    return new Response(JSON.stringify({
      configured: true,
      source: "Google Analytics 4 Realtime Data API",
      propertyId,
      window: "Last 30 minutes",
      activeUsers: nullableMetric(totals[0]?.value),
      eventCount: nullableMetric(totals[1]?.value),
      rows,
      fetchedAt: new Date().toISOString(),
    }), { headers: cors });
  } catch (error) {
    const safeMessage = error instanceof Error ? error.message.slice(0, 350) : "Unexpected analytics error";
    await audit("ga4_realtime_fetch_failed", "error", 502, safeMessage, "admin");
    return new Response(JSON.stringify({ configured: false, status: "fetch_error", error: safeMessage }), { status: 502, headers: cors });
  }
});