import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://swekshacvd.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function serverKey() {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try {
    return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || "";
  } catch {
    return "";
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "POST required" }), { status: 405, headers: cors });
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!url || !anon || !token) {
      return new Response(JSON.stringify({ error: "Administrator sign-in required" }), { status: 401, headers: cors });
    }

    const userClient = createClient(url, anon, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser(token);
    if (authError || user?.email?.toLowerCase() !== "kamatrajukumar2000@gmail.com") {
      return new Response(JSON.stringify({ error: "Administrator access required" }), { status: 403, headers: cors });
    }

    const key = serverKey();
    if (!key) {
      return new Response(JSON.stringify({ error: "Server-side database credential is unavailable." }), { status: 503, headers: cors });
    }
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [eventRows, totalCount, successCount, deniedCount, degradedCount, errorCount] = await Promise.all([
      admin.from("security_events")
        .select("id,created_at,component,event_type,request_method,request_path,http_status,outcome,details,actor_type,edge_region,request_id")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(100),
      admin.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since),
      admin.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since).eq("outcome", "success"),
      admin.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since).eq("outcome", "denied"),
      admin.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since).eq("outcome", "degraded"),
      admin.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", since).eq("outcome", "error"),
    ]);
    for (const result of [eventRows, totalCount, successCount, deniedCount, degradedCount, errorCount]) {
      if (result.error) throw new Error("Security event query failed: " + result.error.message);
    }

    const events = eventRows.data || [];
    const summary = {
      events24h: totalCount.count || 0,
      success: successCount.count || 0,
      denied: deniedCount.count || 0,
      degraded: degradedCount.count || 0,
      errors: errorCount.count || 0,
      returned: events.length,
      window: "Last 24 hours · latest 100 events shown",
    };
    return new Response(JSON.stringify({
      ok: true,
      source: "SWEKSHA server-side Edge Function audit ledger",
      summary,
      events,
      coverage: {
        monitoredComponents: ["ga4-realtime"],
        clientIp: "not_collected",
        visitorCountry: "not_collected",
        gatewayBlockedRequests: "not_connected",
        note: "This endpoint reports only instrumented SWEKSHA Edge Function events. Supabase gateway/auth platform logs and requests blocked before function execution require a separate provider log-drain or secured platform-log integration.",
      },
      fetchedAt: new Date().toISOString(),
    }), { headers: cors });
  } catch (error) {
    console.error("security-monitor failed:", error instanceof Error ? error.message : "Unexpected error");
    return new Response(JSON.stringify({ error: "Security monitoring data is temporarily unavailable." }), { status: 503, headers: cors });
  }
});
