// ShowMe Event Light Rentals: menu, reveals, booking forms, header lights. No dependencies.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const calm = reduce || !!(navigator.connection && navigator.connection.saveData);
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];

  /* A sticky header stays in view; explicit page-top scrolling keeps this link
     reliable on mobile, while the body anchor works without JavaScript. */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href='#top']");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.hash !== "#top") history.replaceState(history.state, "", location.pathname + location.search + "#top");
    window.scrollTo({ top: 0, left: 0, behavior: reduce ? "auto" : "smooth" });
  });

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
  try { const saved = JSON.parse(sessionStorage.getItem(KEY)); if(saved && typeof saved === "object" && !Array.isArray(saved)) for(const k of ["date","venue","type"]) if(typeof saved[k] === "string") plan[k]=saved[k]; } catch (e) {}
  const nice = (iso) => { if (!iso) return ""; const d = new Date(iso + "T12:00:00"); return isNaN(d) ? iso : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" }); };
  window.showmePlan = () => ({ date: nice(plan.date), venue: plan.venue || "", type: plan.type || "" });
  const today = new Date().toISOString().slice(0, 10); // Event dates are in Ghana (UTC).
  const fields = $$("[data-field]");

  /* Every WhatsApp link carries what the visitor already typed. Without JS the links keep their blank labels. */
  const WA = "https://wa.me/13364572361?text=", BLANK = "\nEvent date: \nVenue: \nEvent type: ";
  const tail = () => { const p = window.showmePlan(); return "\nEvent date: " + p.date + "\nVenue: " + p.venue + "\nEvent type: " + p.type; };
  const waLinks = $$(`a[href^="${WA}"]:not([data-send])`).flatMap(a => { try { const text = decodeURIComponent(a.href.slice(WA.length)); return text.endsWith(BLANK) ? [[a,text]] : []; } catch (_) { return []; } });

  /* The gear list: built by rig.js on home and rates, then sent from the main button on any page */
  const LIST = "showme-list";
  let list = null;
  const goodList = l => l && typeof l === "object" && l.qty && typeof l.qty === "object" && !Array.isArray(l.qty) && Array.isArray(l.lines) && l.lines.every(v=>typeof v === "string") && typeof l.total === "string";
  const readList = () => { list=null; try { const saved=JSON.parse(sessionStorage.getItem(LIST)); if(goodList(saved)) list=saved; } catch (_) {} };
  const listText = (l) => "Hello ShowMe Event Light Rentals, I want to check my date for " + (l.preset ? "a setup like your " + l.preset + " example" : "this gear") + ":\n" + l.lines.join("\n") + "\nGear total from your website: " + l.total + tail();
  const main = $$(".site-header .btn-wa, .book-bar .btn-wa").filter(a=>a.href.startsWith(WA)&&$("span",a)).map(a=>[a,$("span",a),$("span",a).textContent,a.href]);
  const paint = () => {
    waLinks.forEach(([a, text]) => (a.href = WA + encodeURIComponent(text.slice(0, -BLANK.length) + tail())));
    const has = list && list.lines.length;
    main.forEach(([a, label, text, initial]) => { const bar = a.closest(".book-bar"); label.textContent = has ? (bar ? "Send list" + (!list.total.includes("+") ? " · " + list.total : "") : "Send my list") : text; if (has) a.href = WA + encodeURIComponent(listText(list)); else if(!waLinks.some(([l])=>l===a)) a.href=initial; });
  };
  window.showmeList = {
    get: () => list,
    set: (l) => { list = goodList(l) ? l : null; try { list ? sessionStorage.setItem(LIST, JSON.stringify(list)) : sessionStorage.removeItem(LIST); } catch (_) {} paint(); },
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
    a.href = "https://wa.me/13364572361?text=" + encodeURIComponent(lines.join("\n")); a.target = "_blank"; a.rel = "noopener";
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

  /* No external recording or raw attribution. Conversion events use a separate
     first-party, allowlisted aggregate counter; WhatsApp and booking remain usable
     even when analytics is unavailable. */
  const pageSlug = location.pathname.replace(/\.html$/, "").replace(/\/$/, "").split("/").pop() || "home";
  /* Share a package: native share sheet on phones, copy-link fallback elsewhere.
     The shared /share/ link previews the package and opens booking preselected. */
  $$("[data-share-url]").forEach((btn) => btn.addEventListener("click", async () => {
    const data = { title: btn.dataset.shareTitle || document.title, text: btn.dataset.shareText || "", url: btn.dataset.shareUrl };
    const label = $("span", btn), original = label ? label.textContent : "";
    const feedback = (t) => { if (!label) return; label.textContent = t; setTimeout(() => (label.textContent = original), 3500); };
    if (navigator.share) {
      try { await navigator.share(data); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    let copied = false;
    try { await navigator.clipboard.writeText(data.text + " " + data.url); copied = true; } catch (e) {
      const ta = document.createElement("textarea"); ta.value = data.text + " " + data.url;
      ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.append(ta); ta.select();
      try { copied = document.execCommand("copy"); } catch (_) {} ta.remove();
    }
    feedback(copied ? "Link copied" : data.url);
  }));

  // A fixed page label can assist staff when a visitor explicitly opens WhatsApp.
  // Do not attach visitor-supplied campaign/referrer values or alter vendor links.
  addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.hasAttribute("data-own-wa") || !/^[a-z0-9-]{1,80}$/.test(pageSlug)) return;
    try {
      const url = new URL(a.href);
      if (url.origin !== "https://wa.me" || url.pathname !== "/13364572361") return;
      const existing = url.searchParams.get("text") || "";
      if (!/\bRef:/.test(existing)) { url.searchParams.set("text", existing + "\nRef: website/" + pageSlug); a.href = url.toString(); }
    } catch (_) {}
  }, true);
})();
