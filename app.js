// ShowMe Event Light Rentals: menu, reveals, booking forms, header lights. No dependencies.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const calm = reduce || !!(navigator.connection && navigator.connection.saveData);
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];

  /* Hero video: full truss of lights on display, looping. Poster image stays for
     reduced-motion, data-saver and no-JS visitors; the file only loads when it will play. */
  const heroVideo = $("[data-hero-video]");
  if (heroVideo && !calm) {
    const portrait = matchMedia("(max-width: 640px)").matches;
    const src = portrait ? "assets/hero-truss-loop-portrait-v2.mp4" : "assets/hero-truss-loop-v2.mp4";
    heroVideo.src = src;
    heroVideo.addEventListener("playing", () => heroVideo.classList.add("is-playing"), { once: true });
    const play = () => heroVideo.play().catch(() => {});
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting ? play() : heroVideo.pause())).observe(heroVideo);
    } else play();
  }

  /* Menu: native modal dialog, so focus, Escape and the inert page come for free */
  const menu = $("#menu"), open = $(".menu-open");
  if (menu && open && menu.showModal) {
    open.addEventListener("click", () => { menu.showModal(); open.setAttribute("aria-expanded", "true"); });
    menu.addEventListener("close", () => open.setAttribute("aria-expanded", "false"));
    menu.addEventListener("click", (e) => { if (e.target === menu || e.target.closest("a, .menu-close")) menu.close(); });
    matchMedia("(min-width: 1121px)").addEventListener("change", (e) => e.matches && menu.open && menu.close());
  }

  /* Logo: a click on the page it already points to is a full refresh from the top. Any other
     page or address (including /#gear) is a normal link, and new-tab clicks are left alone. */
  addEventListener("click", (e) => {
    const a = e.target.closest(".brand, .vc-brand, .footer-mark a");
    if (!a || a.href !== location.href || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.scrollRestoration = "manual"; // or the reload puts the old scroll position back
    location.reload();
  });
  addEventListener("load", () => setTimeout(() => (history.scrollRestoration = "auto")));

  /* Reveals: content is visible without JS */
  const reveals = $$(".reveal");
  if (calm || !("IntersectionObserver" in window)) reveals.forEach((el) => el.classList.add("is-in"));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  /* Booking details: typed once, reused by every form and by the rig builder on the page */
  const KEY = "showme-plan";
  let plan = {};
  try { plan = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) {}
  const nice = (iso) => { if (!iso) return ""; const d = new Date(iso + "T12:00:00"); return isNaN(d) ? iso : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" }); };
  window.showmePlan = () => ({ date: nice(plan.date), venue: plan.venue || "", type: plan.type || "" });
  const now = new Date(), today = new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const fields = $$("[data-field]");

  /* Every WhatsApp link carries what the visitor already typed. Without JS the links keep their blank labels. */
  const WA = "https://wa.me/233542087876?text=", BLANK = "\nEvent date: \nVenue: \nEvent type: ";
  const tail = () => { const p = window.showmePlan(); return "\nEvent date: " + p.date + "\nVenue: " + p.venue + "\nEvent type: " + p.type; };
  const waLinks = $$(`a[href^="${WA}"]:not([data-send])`).map((a) => [a, decodeURIComponent(a.href.slice(WA.length))]).filter(([, text]) => text.endsWith(BLANK));

  /* The gear list: built by rig.js on home and rates, then sent from the main button on any page */
  const LIST = "showme-list";
  let list = null;
  const readList = () => { try { list = JSON.parse(sessionStorage.getItem(LIST)); } catch (e) {} };
  const listText = (l) => "Hello ShowMe Event Light Rentals, I want to check my date for " + (l.preset ? "a setup like your " + l.preset + " example" : "this gear") + ":\n" + l.lines.join("\n") + "\nGear total from your website: " + l.total + tail();
  const main = $$(".site-header .btn-wa, .book-bar .btn-wa").map((a) => [a, $("span", a), $("span", a).textContent]);
  const paint = () => {
    waLinks.forEach(([a, text]) => (a.href = WA + encodeURIComponent(text.slice(0, -BLANK.length) + tail())));
    const has = list && list.lines.length;
    main.forEach(([a, label, text]) => { const bar = a.closest(".book-bar"); label.textContent = has ? (bar ? "Send list" + (!list.total.includes("+") ? " · " + list.total : "") : "Send my list") : text; if (has) a.href = WA + encodeURIComponent(listText(list)); });
  };
  window.showmeList = {
    get: () => list,
    set: (l) => { list = l; try { sessionStorage.setItem(LIST, JSON.stringify(l)); } catch (e) {} paint(); },
    href: (l) => WA + encodeURIComponent(l.lines.length ? listText(l) : "Hello ShowMe Event Light Rentals, I want to check my date for event lighting." + tail()),
  };
  readList();
  addEventListener("showme:plan", paint);
  addEventListener("pageshow", (e) => { if (e.persisted) { readList(); paint(); dispatchEvent(new Event("showme:list")); } });
  fields.forEach((f) => {
    const k = f.dataset.field;
    if (f.type === "date") f.min = today;
    if (["date", "venue", "type"].includes(k)) {
      if (plan[k]) f.value = plan[k];
      f.addEventListener("input", () => {
        plan[k] = f.value;
        fields.forEach((o) => { if (o !== f && o.dataset.field === k) o.value = f.value; });
        try { sessionStorage.setItem(KEY, JSON.stringify(plan)); } catch (e) {}
        dispatchEvent(new Event("showme:plan"));
      });
    }
  });
  paint();
  $$("form[data-wa-form]").forEach((form) => form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = (k) => { const f = $(`[data-field="${k}"]`, form); return f ? f.value.trim() : ""; };
    const lines = ["Hello ShowMe Event Light Rentals, I want to " + (v("enquiry") || "check my date for " + form.dataset.waForm) + ".", "Event date: " + nice(v("date")), "Venue: " + v("venue"), "Event type: " + v("type")];
    if (v("name")) lines.push("Name: " + v("name"));
    if (v("message")) lines.push("Message: " + v("message"));
    const a = document.createElement("a");
    a.href = "https://wa.me/233542087876?text=" + encodeURIComponent(lines.join("\n")); a.target = "_blank"; a.rel = "noopener";
    document.body.append(a); a.click(); a.remove();
  }));

  /* The phone booking bar steps aside while the page's own booking button is on screen */
  const bar = $(".book-bar"), busy = $$("[data-has-cta]");
  if (bar && busy.length && "IntersectionObserver" in window) {
    const on = new Set();
    const fio = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? on.add(e.target) : on.delete(e.target))); bar.classList.toggle("is-hidden", on.size > 0); }, { rootMargin: "-66px 0px 0px 0px" });
    busy.forEach((el) => fio.observe(el));
  }

  /* Header lights: five fixtures along the header edge come on as you move down the page */
  const lamps = $$(".lamps i");
  if (lamps.length) {
    let tick = false;
    const update = () => { tick = false; const max = root.scrollHeight - innerHeight, p = max > 0 ? scrollY / max : 0; lamps.forEach((l, i) => l.classList.toggle("on", p >= i / lamps.length)); };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* Short tap feedback on Android; iOS Safari has no vibrate support */
  if (!calm && "vibrate" in navigator) addEventListener("click", (e) => { if (e.target.closest(".btn, .step-btn, .switch, summary")) navigator.vibrate(10); }, { passive: true });

  /* Attribution and conversion measurement: Clarity now, GA4 when an ID is added
     as <meta name="showme-ga4-id" content="G-...">. No personal data is sent. */
  const pageSlug = location.pathname.replace(/\/$/, "").split("/").pop() || "home";
  const params = new URLSearchParams(location.search);
  let attribution = {};
  try { attribution = JSON.parse(sessionStorage.getItem("showme-attribution")) || {}; } catch (e) {}
  if (!attribution.landing_page) {
    attribution = {
      landing_page: pageSlug,
      utm_source: params.get("utm_source") || "",
      utm_medium: params.get("utm_medium") || "",
      utm_campaign: params.get("utm_campaign") || "",
      referrer_host: document.referrer ? new URL(document.referrer).hostname : ""
    };
    try { sessionStorage.setItem("showme-attribution", JSON.stringify(attribution)); } catch (e) {}
  }
  window.dataLayer = window.dataLayer || [];
  const gaId = document.querySelector('meta[name="showme-ga4-id"]')?.content || "";
  if (/^G-[A-Z0-9]+$/i.test(gaId)) {
    const tag = document.createElement("script");
    tag.async = true; tag.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gaId);
    document.head.append(tag);
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date()); window.gtag("config", gaId, { send_page_view: true });
  }
  const track = (event, detail = {}) => {
    const payload = { event, page: pageSlug, ...attribution, ...detail };
    window.dataLayer.push(payload);
    if (window.gtag) window.gtag("event", event, payload);
    try {
      if (window.clarity) {
        window.clarity("event", event);
        window.clarity("set", "landing_page", attribution.landing_page || pageSlug);
        if (attribution.utm_source) window.clarity("set", "utm_source", attribution.utm_source);
        if (detail.method) window.clarity("set", "lead_method", detail.method);
      }
    } catch (e) {}
  };
  window.showmeTrack = track;

  /* Share a package: native share sheet on phones, copy-link fallback elsewhere.
     The shared /share/ link previews the package and opens booking preselected. */
  $$("[data-share-url]").forEach((btn) => btn.addEventListener("click", async () => {
    const data = { title: btn.dataset.shareTitle || document.title, text: btn.dataset.shareText || "", url: btn.dataset.shareUrl };
    const label = $("span", btn), original = label ? label.textContent : "";
    const feedback = (t) => { if (!label) return; label.textContent = t; setTimeout(() => (label.textContent = original), 3500); };
    if (navigator.share) {
      try { await navigator.share(data); track("share", { method: "package_share", link_text: data.title }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    let copied = false;
    try { await navigator.clipboard.writeText(data.text + " " + data.url); copied = true; } catch (e) {
      const ta = document.createElement("textarea"); ta.value = data.text + " " + data.url;
      ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.append(ta); ta.select();
      try { copied = document.execCommand("copy"); } catch (_) {} ta.remove();
    }
    feedback(copied ? "Link copied" : data.url);
    track("share", { method: "package_copy_link", link_text: data.title });
  }));

  addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    let method = "";
    if (href.startsWith("https://wa.me/")) method = "whatsapp";
    else if (href.startsWith("tel:")) method = "call";
    else if (href === "/pickup") method = "pickup_form";
    else if (href.includes("showme-rate-card.pdf")) method = "rate_card_download";
    else if (href.includes("/packages")) method = "packages_view";
    else if (href.includes("calculator")) method = "calculator_view";
    if (!method) return;
    if (method === "whatsapp") {
      try {
        const url = new URL(a.href);
        let text = url.searchParams.get("text") || "";
        if (!/\bRef:/.test(text)) {
          const source = attribution.utm_source ? "/" + attribution.utm_source : "";
          text += "\nRef: website/" + pageSlug + source;
          url.searchParams.set("text", text); a.href = url.toString();
        }
      } catch (err) {}
    }
    const price = (a.textContent + " " + href).match(/GH₵\s?([\d,]+)/);
    track(method === "whatsapp" || method === "call" || method === "pickup_form" ? "generate_lead" : "select_content", {
      method, link_text: a.textContent.trim().slice(0, 80), value: price ? Number(price[1].replace(/,/g, "")) : undefined, currency: price ? "GHS" : undefined
    });
  }, true);
})();
