// Dynamic link preview for a shared invitation: /invite?e=<slug>
// The static invite.html card says "You are invited". When the slug names a
// real event, rewrite the preview meta with that event's title, host, date,
// venue and uploaded photo so WhatsApp/Facebook/X show the actual invitation.
// The main /invitations page keeps its own ShowMe Invitations card.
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
  let event = null;
  try {
    const api = new URL("/pickup/api/invite/event", url.origin);
    api.searchParams.set("e", slug);
    const r = await fetch(api, { headers: { accept: "application/json" } });
    if (r.ok) event = (await r.json()).event;
  } catch { /* fall through to the generic card */ }
  if (!event || !event.title) return page;

  const title = `You are invited: ${esc(event.title)}`;
  const bits = [esc(event.hosts), niceDate(event.event_date),
    [esc(event.venue), esc(event.area)].filter(Boolean).join(", ")].filter(Boolean);
  const desc = `${bits.join(" · ")}. Open the invitation to see the details and send your reply.`;
  const image = event.photo_url
    ? new URL(event.photo_url, url.origin).href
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
