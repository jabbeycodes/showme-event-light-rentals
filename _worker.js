// Cloudflare Pages: saves quote requests to the D1 database bound as DB.
// _routes.json sends only /api/* here, so normal pages are served as before.
const EVENT_TYPES = ["Wedding", "Party", "Concert", "Church program", "Corporate event", "Other"];
const GUESTS = ["Up to 100", "100 to 300", "300 to 600", "More than 600"];
const PACKAGES = ["Not sure yet", "Glow", "Celebration", "Stage", "By the piece"];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
const clean = (v, max) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : "";

async function saveQuote(request, env) {
  if (request.method !== "POST") return json({ error: "Use POST" }, 405);
  // Only our own pages may post here.
  const origin = request.headers.get("Origin");
  if (origin !== new URL(request.url).origin) return json({ error: "Not allowed" }, 403);
  if (!(request.headers.get("Content-Type") || "").startsWith("application/json")) return json({ error: "Send JSON" }, 415);

  let d;
  try {
    const raw = await request.text();
    if (raw.length > 4000) return json({ error: "Too long" }, 413);
    d = JSON.parse(raw);
  } catch { return json({ error: "Bad JSON" }, 400); }
  if (!d || typeof d !== "object") return json({ error: "Bad JSON" }, 400);

  // Hidden field: people leave it empty, spam bots fill it. Say OK, save nothing.
  if (d.website) return json({ ok: true });

  const lead = {
    name: clean(d.name, 80),
    phone: clean(d.phone, 24),
    date: clean(d.date, 10),
    venue: clean(d.venue, 120),
    type: clean(d.event_type, 40),
    guests: clean(d.guests, 20),
    pkg: clean(d.package, 20) || "Not sure yet",
  };
  const digits = lead.phone.replace(/\D/g, "");
  const day = new Date(lead.date + "T00:00:00Z");
  const realDay = /^\d{4}-\d{2}-\d{2}$/.test(lead.date) && !isNaN(day) && day.toISOString().startsWith(lead.date);
  if (!lead.name || !lead.venue || digits.length < 9 || digits.length > 15 || !realDay ||
      !EVENT_TYPES.includes(lead.type) || !GUESTS.includes(lead.guests) || !PACKAGES.includes(lead.pkg)) {
    return json({ error: "Check the details" }, 400);
  }

  if (!env.DB) return json({ error: "Database not connected" }, 503);
  try {
    // Flood guard: 5 an hour from one number, 100 an hour overall.
    const n = await env.DB.prepare(
      "SELECT COUNT(*) AS total, COALESCE(SUM(phone_digits = ?), 0) AS mine FROM quote_requests WHERE created_at > datetime('now', '-1 hour')"
    ).bind(digits).first();
    if (n.mine >= 5 || n.total >= 100) return json({ error: "Too many requests" }, 429);

    await env.DB.prepare(
      "INSERT INTO quote_requests (name, phone, phone_digits, event_date, venue, event_type, guests, package) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(lead.name, lead.phone, digits, lead.date, lead.venue, lead.type, lead.guests, lead.pkg).run();
  } catch (e) {
    console.error("quote save failed", e && e.message);
    return json({ error: "Could not save" }, 500);
  }
  return json({ ok: true }, 201);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/quote") return saveQuote(request, env);
    if (pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
    return env.ASSETS.fetch(request);
  },
};
