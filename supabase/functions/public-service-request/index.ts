import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://swekshacvd.com", "https://www.swekshacvd.com"]);
const recent = new Map<string, number[]>();
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Vary": "Origin",
});

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  if (!allowedOrigins.has(origin)) return new Response("Origin not allowed", { status: 403 });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors(origin) });
  const headers = { ...cors(origin), "Content-Type": "application/json" };
  try {
    const raw = await req.text();
    if (raw.length > 10000) return Response.json({ error: "Request too large" }, { status: 413, headers });
    const body = JSON.parse(raw);
    if (typeof body.website === "string" && body.website.trim()) return Response.json({ ok: true }, { headers });
    const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const now = Date.now();
    const attempts = (recent.get(ip) ?? []).filter(t => now - t < 15 * 60 * 1000);
    if (attempts.length >= 4) return Response.json({ error: "Please wait before sending another request." }, { status: 429, headers });
    attempts.push(now); recent.set(ip, attempts);

    const name = String(body.name ?? "").trim().slice(0, 160);
    const phone = String(body.phone ?? "").trim().slice(0, 50);
    const email = String(body.email ?? "").trim().slice(0, 254);
    const company = String(body.company ?? "").trim().slice(0, 180);
    const machineType = String(body.machine_type ?? "").trim().slice(0, 80);
    const make = String(body.machine_make ?? "").trim().slice(0, 120);
    const model = String(body.machine_model ?? "").trim().slice(0, 120);
    const serial = String(body.serial_number ?? "").trim().slice(0, 120);
    const location = String(body.location ?? "").trim().slice(0, 180);
    const issue = String(body.issue ?? "").trim().slice(0, 3000);
    const priority = String(body.priority ?? "normal").trim().slice(0, 30);
    const problemCategory = String(body.problem_category ?? "").trim().slice(0, 100);
    const machineStatus = String(body.machine_status ?? "").trim().slice(0, 80);
    const sourcePage = trackingValue(body.source_page) || "service-operations.html";
    const trackingValue = (value: unknown) => String(value ?? "").replace(/[^a-zA-Z0-9._~:/?&=%+\-]/g, "").slice(0, 240);
    const tracking = {
      gclid: trackingValue(body.gclid),
      gbraid: trackingValue(body.gbraid),
      wbraid: trackingValue(body.wbraid),
      utm_source: trackingValue(body.utm_source),
      utm_medium: trackingValue(body.utm_medium),
      utm_campaign: trackingValue(body.utm_campaign),
      utm_term: trackingValue(body.utm_term),
      utm_content: trackingValue(body.utm_content),
      landing_page: trackingValue(body.landing_page),
    };
    if (!name || !phone || !machineType || !issue || !location) return Response.json({ error: "Please complete the required fields." }, { status: 400, headers });
    if (!/^[+0-9()\-\s]{7,50}$/.test(phone)) return Response.json({ error: "Please enter a valid phone or WhatsApp number." }, { status: 400, headers });
    const secrets = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const secret = secrets.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!secret) throw new Error("Server configuration unavailable");
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const message = [
      "PUBLIC SERVICE REQUEST",
      `Company: ${company || "Not provided"}`,
      `Machine type: ${machineType}`,
      `Make: ${make || "Not provided"}`,
      `Model: ${model || "Not provided"}`,
      `Serial number: ${serial || "Not provided"}`,
      `Plant location: ${location || "Not provided"}`,
      `Problem category: ${problemCategory || "Not selected"}`,
      `Machine status: ${machineStatus || "Not provided"}`,
      `Priority: ${priority}`,
      `Problem: ${issue}`,
      `Email: ${email || "Not provided"}`,
      "ATTRIBUTION (internal)",
      ...Object.entries(tracking).filter(([, value]) => value).map(([key, value]) => `${key}: ${value}`),
    ].join("\n");
    const { data, error } = await supabase.from("enquiries").insert({
      enquiry_type: "service",
      department: "CVD/MPCVD Machine Service",
      service_category: "Machine Service",
      source_page: sourcePage,
      name,
      company: company || null,
      email: email || null,
      whatsapp: phone,
      subject: `CVD/MPCVD Service Request · ${machineType}`,
      message,
      status: "new",
    }).select("id").single();
    if (error) throw error;
    return Response.json({ ok: true, reference: String(data.id).slice(0, 8).toUpperCase() }, { headers });
  } catch (error) {
    console.error("service-request submission failed", error);
    return Response.json({ error: "We could not submit your request right now. Please use WhatsApp as an alternative." }, { status: 500, headers });
  }
});