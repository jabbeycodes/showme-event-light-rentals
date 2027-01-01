// Dynamic link preview for a shared invitation: /invite?e=<slug>
// The static invite.html card says "You are invited". When the slug names a
// real event, rewrite the preview meta with that event's title, host, date,
// venue and uploaded photo so WhatsApp/Facebook/X show the actual invitation.
// The main /invitations page keeps its own ShowMe Invitations card.
// Reads the same D1 database as the pickup Worker (binding DB in wrangler.toml);
// a same-origin fetch would bypass the Worker's route, so query directly.
const SAMPLES = {
  "sample-wedding": { title: "Akosua & Daniel", hosts: "The Mensah and Ofori families", event_date: "2027-08-14", venue: "The Garden Hall", area: "East Legon, Accra" },
  "sample-traditional": { title: "Esi weds Kwabena", hosts: "The Arthur and Boateng families", event_date: "2027-06-05", venue: "Arthur family house", area: "Dansoman, Accra" },
  "sample-birthday": { title: "Nana Yaa is 40!", hosts: "Nana Yaa and friends", event_date: "2027-05-15", venue: "The Rooftop", area: "Osu, Accra" },
  "sample-funeral": { title: "Opanyin Kofi Agyeman", hosts: "The Agyeman family", event_date: "2027-04-17", venue: "Community Park", area: "La, Accra" },
  "sample-corporate": { title: "Partners' Evening 2027", hosts: "Example Company Ltd", event_date: "2027-09-23", venue: "Conference Centre, Hall B", area: "Airport City, Accra" },
  "sample-church": { title: "Harvest Thanksgiving", hosts: "Example Chapel, Tema", event_date: "2027-10-31", venue: "Main auditorium", area: "Community 11, Tema" },
  "sample-naming": { title: "Baby Ama Serwaa", hosts: "The Serwaa family", event_date: "2027-03-20", venue: "Serwaa family house", area: "Madina, Accra" },
};
const esc = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 200);

function niceDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!m) return "";
  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  return `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}`;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const slug = url.searchParams.get("e") || "";
  const page = await context.next();
  if (!/^[a-z0-9][a-z0-9-]{2,80}$/i.test(slug)) return page;
  let event = SAMPLES[slug] || null;
  if (!event && context.env.DB) {
    try {
      // Same visibility rule as the public API: approved vendor or individual owner.
      event = await context.env.DB.prepare(
        "SELECT e.title,e.hosts,e.event_date,e.venue,e.area,e.photo_id FROM invite_events e " +
        "LEFT JOIN vendor_registrations v ON v.code=e.vendor_code AND v.status='approved' " +
        "LEFT JOIN invite_users u ON u.code=e.vendor_code " +
        "WHERE e.slug=? AND ((e.owner_type='individual' AND u.code IS NOT NULL) " +
        "OR (COALESCE(e.owner_type,'vendor')<>'individual' AND v.code IS NOT NULL))"
      ).bind(slug).first();
    } catch { /* fall through to the generic card */ }
  }
  if (!event || !event.title) return page;

  const title = `You are invited: ${esc(event.title)}`;
  const bits = [esc(event.hosts), niceDate(event.event_date),
    [esc(event.venue), esc(event.area)].filter(Boolean).join(", ")].filter(Boolean);
  const desc = `${bits.join(" · ")}. Open the invitation to see the details and send your reply.`;
  const image = event.photo_id
    ? `${url.origin}/pickup/api/invite/photo?e=${encodeURIComponent(slug)}&v=${encodeURIComponent(event.photo_id)}`
    : `${url.origin}/assets/og-invitation.jpg`;
  const set = (value) => ({ element(el) { el.setAttribute("content", value); } });

  return new HTMLRewriter()
    .on("title", { element(el) { el.setInnerContent(title); } })
    .on('meta[name="description"]', set(desc))
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:description"]', set(desc))
    .on('meta[property="og:url"]', set(url.href))
    .on('meta[property="og:image"]', set(image))
    .on('meta[property="og:image:alt"]', set(title))
    .on('meta[name="twitter:title"]', set(title))
    .on('meta[name="twitter:description"]', set(desc))
    .on('meta[name="twitter:image"]', set(image))
    .transform(page);
}
