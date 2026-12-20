import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://swekshacvd.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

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
async function googleAccessToken(service: { client_email: string; private_key: string }, scope = "https://www.googleapis.com/auth/webmasters.readonly") {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: service.client_email,
    scope,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = header + "." + claim;
  const key = await crypto.subtle.importKey("pkcs8", pemBytes(service.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned)));
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: unsigned + "." + b64url(signature),
    }),
  });
  const payload = await response.json();
  if (!response.ok || !payload.access_token) {
    throw new Error("Google OAuth failed: " + (payload.error_description || payload.error || response.status));
  }
  return payload.access_token as string;
}
function validDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value + "T00:00:00Z"));
}
function safeRows(rows: any[] = []) {
  return rows.map(row => ({
    keys: Array.isArray(row.keys) ? row.keys : [],
    clicks: Number(row.clicks || 0),
    impressions: Number(row.impressions || 0),
    ctr: Number(row.ctr || 0),
    position: Number(row.position || 0),
  }));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const respond = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: cors });
  try {
    if (req.method !== "POST") return respond({ error: "POST required" }, 405);
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anon) return respond({ error: "Supabase function configuration is incomplete." }, 500);

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return respond({ error: "Sign-in required." }, 401);
    const supabase = createClient(url, anon, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const [
      { data: { user }, error: authError },
      { data: claimsData, error: claimsError },
    ] = await Promise.all([
      supabase.auth.getUser(token),
      supabase.auth.getClaims(token),
    ]);
    if (authError || user?.email?.toLowerCase() !== "kamatrajukumar2000@gmail.com") {
      return respond({ error: "Administrator access required." }, 403);
    }
    if (claimsError || claimsData?.claims?.aal !== "aal2") {
      return respond({ error: "Administrator two-factor verification required. Return to the Admin Dashboard and complete authenticator verification." }, 403);
    }

    const raw = Deno.env.get("GA4_SERVICE_ACCOUNT_JSON");
    if (!raw) return respond({
      configured: false,
      status: "setup_required",
      error: "Add the existing Google service-account JSON as the GA4_SERVICE_ACCOUNT_JSON Supabase Edge Function secret.",
    });
    let service: { client_email?: string; private_key?: string };
    try { service = JSON.parse(raw); } catch { return respond({ configured: false, status: "invalid_setup", error: "Google service-account secret is not valid JSON." }); }
    if (!service.client_email || !service.private_key) {
      return respond({ configured: false, status: "invalid_setup", error: "Google service-account secret is missing client_email or private_key." });
    }

    let input: any = {};
    try { input = await req.json(); } catch { return respond({ error: "A JSON date-range body is required." }, 400); }
    const endDate = input.endDate;
    const startDate = input.startDate;
    if (!validDate(startDate) || !validDate(endDate) || startDate > endDate) {
      return respond({ error: "Use valid startDate and endDate values in YYYY-MM-DD format." }, 400);
    }
    const days = (Date.parse(endDate + "T00:00:00Z") - Date.parse(startDate + "T00:00:00Z")) / 86400000;
    if (days > 92) return respond({ error: "Date range is limited to 93 days per request." }, 400);

    const accessToken = await googleAccessToken(service as { client_email: string; private_key: string });
    const siteUrl = "sc-domain:swekshacvd.com";
    const endpoint = "https://www.googleapis.com/webmasters/v3/sites/" + encodeURIComponent(siteUrl) + "/searchAnalytics/query";
    async function query(dimensions: string[], rowLimit = 25) {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate, endDate, type: "web", dataState: "final",
          dimensions, rowLimit, aggregationType: "auto",
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        const message = payload.error?.message || "Search Console API returned " + response.status;
        if (response.status === 403) throw new Error("Search Console permission missing: share the sc-domain:swekshacvd.com property with this Google service-account email and grant read access. " + message);
        throw new Error("Search Console API: " + message);
      }
      return safeRows(payload.rows || []);
    }

    const [summary, queries, pages, countries, devices] = await Promise.all([
      query([] , 1),
      query(["query"], 25),
      query(["page"], 25),
      query(["country"], 25),
      query(["device"], 10),
    ]);
    let ga4: any = { configured: false, error: "GA4 report is not available." };
    try {
      const gaToken = await googleAccessToken(service as { client_email: string; private_key: string }, "https://www.googleapis.com/auth/analytics.readonly");
      async function gaReport(dimensions: string[], limit: number) {
        const response = await fetch("https://analyticsdata.googleapis.com/v1beta/properties/550291270:runReport", {
          method: "POST",
          headers: { Authorization: "Bearer " + gaToken, "Content-Type": "application/json" },
          body: JSON.stringify({
            dateRanges: [{ startDate, endDate }],
            dimensions: dimensions.map(name => ({ name })),
            metrics: [{ name: "sessions" }, { name: "activeUsers" }, { name: "keyEvents" }],
            dimensionFilter: {
              filter: {
                fieldName: "sessionDefaultChannelGroup",
                stringFilter: { matchType: "EXACT", value: "Organic Search" },
              },
            },
            orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
            limit,
          }),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error?.message || "GA4 Data API returned " + response.status);
        return payload;
      }
      const [overview, landing] = await Promise.all([
        gaReport([], 1),
        gaReport(["landingPagePlusQueryString"], 25),
      ]);
      const values = overview.rows?.[0]?.metricValues || [];
      ga4 = {
        configured: true,
        source: "Google Analytics 4 Data API",
        propertyId: "550291270",
        summary: {
          sessions: Number(values[0]?.value || 0),
          activeUsers: Number(values[1]?.value || 0),
          keyEvents: Number(values[2]?.value || 0),
        },
        landingPages: (landing.rows || []).map((row: any) => ({
          path: row.dimensionValues?.[0]?.value || "(not set)",
          sessions: Number(row.metricValues?.[0]?.value || 0),
          activeUsers: Number(row.metricValues?.[1]?.value || 0),
          keyEvents: Number(row.metricValues?.[2]?.value || 0),
        })),
      };
    } catch (gaError) {
      ga4 = { configured: false, error: gaError instanceof Error ? gaError.message.slice(0, 500) : "GA4 report unavailable." };
    }

    return respond({
      configured: true,
      source: "Google Search Console Search Analytics API",
      property: siteUrl,
      startDate, endDate,
      fetchedAt: new Date().toISOString(),
      note: "Search Console clicks are search-result clicks, not GA4 sessions or confirmed enquiries. Recent dates may be incomplete.",
      summary: summary[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 },
      queries, pages, countries, devices, ga4,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 700) : "Unexpected Search Console error.";
    return respond({ configured: false, status: "fetch_error", error: message }, 502);
  }
});
