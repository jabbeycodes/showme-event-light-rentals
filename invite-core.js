/* ShowMe digital invitations: shared by /invitations, /invite and /invite-manage. No dependencies.
   Everything a person typed is written with textContent, never as HTML. */
const Invite = (() => {
  "use strict";
  // Branch previews have no API of their own, so they call the live one. Every other host uses its own origin.
  const API = (/\.showme-event-light-rentals-git\.pages\.dev$/.test(location.hostname) ? "https://rentals.showmeworld.app" : "") + "/pickup/api/";
  const TEMPLATES = {
    wedding: { name: "Wedding", kicker: "You are invited to the wedding of", host: "With the blessing of" },
    traditional: { name: "Traditional marriage", kicker: "Traditional marriage ceremony", host: "The families" },
    birthday: { name: "Birthday", kicker: "Come and celebrate", host: "Hosted by" },
    funeral: { name: "Funeral", kicker: "Funeral rites and celebration of life", host: "Announced by", gifts: "Donations" },
    corporate: { name: "Corporate", kicker: "Invitation", host: "Hosted by" },
    church: { name: "Church", kicker: "You are invited to worship with us", host: "Hosted by", gifts: "Offering" },
  };
  // 48 designs: eight per category, Afro, luxury, floral, modern and classic. Colours are primary (background), secondary (text), accent (highlight).
  const D = (id, name, layout, pattern, font, primary, secondary, accent) => ({ id, name, layout, pattern, font, colors: { color_primary: primary, color_secondary: secondary, color_accent: accent } });
  const DESIGNS = {
    wedding: [D("wedding-ivory", "Ivory Lace", "center", "lace", "bodoni", "#fbfaf6", "#1e3a2c", "#2f5d46"), D("wedding-blush", "Blush Frame", "frame", "diamond", "gilda", "#fdf3f0", "#5a2333", "#c41351"), D("wedding-emerald", "Emerald Arch", "arch", "stripes", "bodoni", "#0f3527", "#f7f1de", "#d9b45b"), D("wedding-midnight", "Midnight Gold", "left", "diamond", "marcellus", "#141826", "#f2ead8", "#c9a227"), D("wedding-afro-gold", "Afro Gold", "arch", "adinkra", "bodoni", "#1c1207", "#fff3d6", "#d9a441"), D("wedding-kente-luxe", "Kente Luxe", "frame", "kente", "young", "#fff8e7", "#2d1608", "#b3261e"), D("wedding-floral-ivory", "Floral Ivory", "center", "floral", "gilda", "#fffaf3", "#3d2b35", "#c98a5b"), D("wedding-deco-noir", "Deco Noir", "left", "deco", "marcellus", "#0d0d12", "#f6ead2", "#c9a227")],
    traditional: [D("traditional-kente", "Kente Classic", "center", "kente", "young", "#123d2c", "#fff6de", "#f2b824"), D("traditional-royal", "Royal Wine", "frame", "kente", "young", "#3d1029", "#ffeedd", "#e8a812"), D("traditional-earth", "Earth Print", "left", "stripes", "bricolage", "#f6ead8", "#4a2c14", "#b3261e"), D("traditional-white", "White and Gold", "arch", "diamond", "gilda", "#fffdf7", "#26331f", "#c98a12"), D("traditional-adinkra", "Adinkra Royal", "arch", "adinkra", "young", "#201006", "#fff0cf", "#e8a812"), D("traditional-mudcloth", "Mudcloth Earth", "left", "mudcloth", "bricolage", "#f3e2c7", "#2b1708", "#8c3b12"), D("traditional-ankara-luxe", "Ankara Luxe", "frame", "dots", "young", "#2b0b3a", "#fff3d6", "#ffcf3f"), D("traditional-golden-heritage", "Golden Heritage", "center", "deco", "gilda", "#fffdf4", "#332211", "#b8860b")],
    birthday: [D("birthday-ankara", "Ankara Pop", "left", "dots", "bricolage", "#ffc736", "#2b0b3a", "#b3134f"), D("birthday-confetti", "Confetti", "center", "dots", "bricolage", "#fff7e8", "#33204d", "#d81a60"), D("birthday-neon", "Night Party", "left", "stripes", "bricolage", "#10101c", "#f5f0ff", "#ffcf3f"), D("birthday-pastel", "Pastel Frame", "frame", "diamond", "young", "#fdeef4", "#4a2440", "#7c4dff"), D("birthday-ankara-gold", "Ankara Gold", "arch", "adinkra", "bricolage", "#1d0b2e", "#fff3d6", "#ffc736"), D("birthday-afro-beat", "Afro Beat", "left", "sunburst", "bricolage", "#ff5a3c", "#2b0b3a", "#ffe45e"), D("birthday-luxury-noir", "Luxury Noir", "frame", "deco", "marcellus", "#101016", "#f6ead2", "#d9b45b"), D("birthday-floral-fiesta", "Floral Fiesta", "center", "floral", "young", "#fff5f7", "#4a1530", "#d81a60")],
    funeral: [D("funeral-blackred", "Black and Red", "center", "stripes", "gilda", "#131112", "#f5f1ee", "#b3182a"), D("funeral-white", "White Thanksgiving", "frame", "plain", "gilda", "#faf7f2", "#2b2622", "#8a6d3b"), D("funeral-ash", "Ash Grey", "left", "plain", "gilda", "#e8e6e3", "#33302e", "#6b1f24"), D("funeral-gold", "Gold Arch", "arch", "diamond", "marcellus", "#1c1917", "#f3ead8", "#c9a227"), D("funeral-adinkra", "Adinkra Remembrance", "arch", "adinkra", "gilda", "#171310", "#f5ead8", "#b98a44"), D("funeral-mudcloth", "Mudcloth Tribute", "left", "mudcloth", "gilda", "#efe6da", "#2b2118", "#6b1f24"), D("funeral-floral-white", "Floral White", "center", "floral", "gilda", "#fffdf8", "#332b26", "#9a7b4f"), D("funeral-luxury-frame", "Luxury Gold Frame", "frame", "deco", "marcellus", "#100f0e", "#f3ead8", "#c9a227")],
    corporate: [D("corporate-navy", "Navy Grid", "left", "grid", "inter", "#f3f6fa", "#10233f", "#1b4e9b"), D("corporate-magenta", "Magenta Night", "left", "stripes", "bricolage", "#0b0b10", "#f4ede1", "#d81a60"), D("corporate-forest", "Forest Clean", "center", "grid", "inter", "#f2f7f2", "#123524", "#1d7a4f"), D("corporate-mono", "Mono Frame", "frame", "plain", "inter", "#ffffff", "#161616", "#c41351"), D("corporate-afro-modern", "Afro Modern", "left", "mudcloth", "bricolage", "#fff7e8", "#1d1d22", "#d81a60"), D("corporate-gold-executive", "Gold Executive", "frame", "deco", "marcellus", "#11131a", "#f6ead2", "#c9a227"), D("corporate-botanical", "Botanical Clean", "center", "floral", "inter", "#f7fbf5", "#17351f", "#2f7a4d"), D("corporate-ankara-accent", "Ankara Accent", "arch", "dots", "bricolage", "#fffaf0", "#241335", "#e85d04")],
    church: [D("church-purple", "Purple Arch", "arch", "plain", "marcellus", "#2a1a4a", "#f8f1e0", "#e6c36a"), D("church-whitegold", "White and Gold", "arch", "lace", "gilda", "#fffaf0", "#3a2c14", "#b8860b"), D("church-teal", "Teal Harvest", "center", "diamond", "marcellus", "#0d3331", "#eef7f2", "#e6c36a"), D("church-crimson", "Crimson Frame", "frame", "stripes", "marcellus", "#fdf3f3", "#4a1420", "#a4133c"), D("church-adinkra-praise", "Adinkra Praise", "arch", "adinkra", "marcellus", "#160f2e", "#fff3d6", "#e6c36a"), D("church-gold-glory", "Gold Glory", "frame", "deco", "marcellus", "#171106", "#fff3d6", "#d9a441"), D("church-floral-harvest", "Floral Harvest", "center", "floral", "gilda", "#fffaf0", "#3a2c14", "#7a9a3d"), D("church-kente-thanksgiving", "Kente Thanksgiving", "left", "kente", "young", "#123d2c", "#fff6de", "#f2b824")],
  };
  const SAMPLE_TITLES = { wedding: "Akosua & Daniel", traditional: "Esi weds Kwabena", birthday: "Nana Yaa is 40!", funeral: "Opanyin Kofi Agyeman", corporate: "Partners' Evening", church: "Harvest Thanksgiving" };
  const PALETTES = [["Ivory and sage", "#fbfaf6", "#1e3a2c", "#2f5d46"], ["Blush and magenta", "#fdf3f0", "#5a2333", "#c41351"], ["Emerald and gold", "#0f3527", "#f7f1de", "#d9b45b"], ["Midnight and gold", "#141826", "#f2ead8", "#c9a227"], ["Kente bright", "#123d2c", "#fff6de", "#f2b824"], ["Ankara pop", "#ffc736", "#2b0b3a", "#b3134f"], ["Black and red", "#131112", "#f5f1ee", "#b3182a"], ["Navy clean", "#f3f6fa", "#10233f", "#1b4e9b"], ["Purple and gold", "#2a1a4a", "#f8f1e0", "#e6c36a"], ["White and gold", "#fffaf0", "#3a2c14", "#b8860b"]];
  const DECLINE_REASONS = ["Travel or out of town", "Work", "Health", "Another event", "Other"];
  const designOf = (e) => { const list = DESIGNS[e && e.template] || DESIGNS.wedding; return list.find((d) => d.id === (e && e.design)) || list[0]; };
  const hexOk = (v) => /^#[0-9a-fA-F]{6}$/.test(v || "");
  const colorsOf = (e) => { const d = designOf(e), c = {}; for (const k of ["color_primary", "color_secondary", "color_accent"]) c[k] = hexOk(e && e[k]) ? e[k].toLowerCase() : d.colors[k]; return c; };
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16), f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
  const classFor = (e) => { const key = TEMPLATES[e && e.template] ? e.template : "wedding", d = designOf(e); return "inv-" + key + " inv-layout-" + d.layout + " inv-pattern-" + d.pattern + " inv-font-" + d.font; };
  const styleFor = (e) => { const c = colorsOf(e); return "--paper:" + c.color_primary + ";--ink:" + c.color_secondary + ";--accent:" + c.color_accent + ";--soft:color-mix(in srgb," + c.color_secondary + " 68%," + c.color_primary + ");--rule:color-mix(in srgb," + c.color_secondary + " 32%," + c.color_primary + ");--on:" + (lum(c.color_accent) > 0.32 ? "#161616" : "#ffffff"); };
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    n.append(...kids.filter((x) => x !== null && x !== undefined && x !== false));
    return n;
  };
  const day = (iso, opt = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) => {
    const d = new Date(iso + "T12:00:00Z"); return iso && !isNaN(d) ? d.toLocaleDateString("en-GB", { ...opt, timeZone: "UTC" }) : "";
  };
  const clock = (t) => { const m = /^(\d\d):(\d\d)$/.exec(t || ""); return m ? ((+m[1] % 12) || 12) + ":" + m[2] + (+m[1] < 12 ? " am" : " pm") : ""; };
  const mapUrl = (e) => {
    try { const u = new URL(e.map_link); if (u.protocol === "https:") return u.href; } catch (_) {}
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([e.venue, e.area, "Ghana"].filter(Boolean).join(", "));
  };
  const vendorSlug = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const inviteUrl = (slug) => location.origin + "/invite?e=" + encodeURIComponent(slug);

  /* ---------- the invitation itself: the same code draws the guest page and the builder preview ---------- */
  function render(e, { heading = "h1" } = {}) {
    const key = TEMPLATES[e.template] ? e.template : "wedding", t = TEMPLATES[key];
    const fact = (label, ...body) => el("div", { class: "inv-fact" }, el("dt", { text: label }), el("dd", {}, ...body));
    const long = (e.title || "").length > 34;
    const photo = e.photo_preview || e.photo_url || "", pstyle = ["arch","circle","fade","gold","duotone","split","polaroid","overlay"].includes(e.photo_style) ? e.photo_style : "arch";
    return el("article", { class: "inv " + classFor(e) + (photo ? " has-photo inv-photo-" + pstyle : ""), style: styleFor(e) },
      photo ? el("figure", { class: "inv-photo" }, el("img", { src: photo, alt: e.photo_alt || "Event photo", loading: "eager", decoding: "async" }), pstyle === "polaroid" ? el("figcaption", { text: e.title || "" }) : null) : null,
      el("div", { class: "inv-face" },
        el("p", { class: "inv-kicker", text: t.kicker }),
        el(heading, { class: "inv-title" + (long ? " is-long" : ""), text: e.title || "Your event title" }),
        el("p", { class: "inv-host" }, el("span", { text: t.host }), e.hosts || "Host names"),
        el("p", { class: "inv-when" }, el("strong", { text: day(e.event_date) || "Event date" }), el("span", { text: clock(e.event_time) || "Start time" })),
        e.message ? el("p", { class: "inv-message", text: e.message }) : null),
      el("dl", { class: "inv-facts" },
        fact("Venue", el("strong", { text: e.venue || "Venue" }), el("span", { text: e.area || "Area" }), el("a", { href: mapUrl(e), target: "_blank", rel: "noopener nofollow", text: "Open the map" })),
        e.dress_code ? fact("Dress code", el("span", { text: e.dress_code })) : null,
        e.gift_note ? fact(t.gifts || "Gifts", el("span", { class: "inv-lines", text: e.gift_note })) : null,
        e.rsvp_deadline ? fact("Confirm by", el("span", { text: day(e.rsvp_deadline) })) : null));
  }

  // Small live preview of one design, used in the landing gallery and the builder.
  function mini(template, designId, colors) {
    const e = { template, design: designId, title: SAMPLE_TITLES[template] || "Your event", ...(colors || {}) };
    return el("div", { class: "inv inv-mini " + classFor(e), style: styleFor(e), "aria-hidden": "true" },
      el("div", { class: "inv-face" }, el("p", { class: "inv-kicker", text: TEMPLATES[template].kicker }), el("p", { class: "inv-title", text: e.title }), el("p", { class: "inv-mini-when", text: "Accra, Ghana" })));
  }

  /* ---------- API and the vendor's two hour access ---------- */
  const KEY = "showme-invite-access";
  let memory = ""; // used when the browser blocks storage
  const until = (t) => { const m = /^[ei]\.[A-Z0-9-]+\.([0-9a-z]{6,8})\./.exec(t || ""); return m ? parseInt(m[1], 36) * 1000 : 0; };
  const access = {
    get() { let t = memory; try { t = localStorage.getItem(KEY) || memory; } catch (_) {} return until(t) > Date.now() ? t : ""; },
    set(t) { memory = t; try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch (_) {} },
    ends: () => until(access.get()),
  };
  async function api(path, { method = "GET", body, owner = false, raw = false } = {}) {
    const headers = {}; if (body && !raw) headers["content-type"] = "application/json"; if (raw && body) headers["content-type"] = body.type || "application/octet-stream"; if (owner) headers.authorization = "Bearer " + access.get();
    let r; try { r = await fetch(API + path, { method, headers, body: body ? (raw ? body : JSON.stringify(body)) : undefined, cache: "no-store", credentials: "omit" }); }
    catch (_) { throw Object.assign(new Error("No connection. Check your internet and try again."), { status: 0 }); }
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.ok) throw Object.assign(new Error((j && j.error) || "Something went wrong. Please try again."), { status: r.status, field: j && j.field });
    return j;
  }
  // Runs one action from a button: no double taps, and the button says what is happening.
  async function busy(button, label, work) {
    if (button.disabled) return; const old = button.textContent; button.disabled = true; button.textContent = label;
    try { return await work(); } finally { button.disabled = false; button.textContent = old; }
  }
  function field(name, label, input, hint) {
    const id = "f-" + name; input.id = id; input.name = name;
    const err = el("p", { class: "err", id: id + "-e", hidden: true });
    input.setAttribute("aria-describedby", [hint && id + "-h", id + "-e"].filter(Boolean).join(" "));
    input.addEventListener("input", () => { err.hidden = true; input.removeAttribute("aria-invalid"); });
    return el("div", { class: "field f-" + name }, el("label", { for: id, text: label }), input, hint ? el("p", { class: "hint", id: id + "-h", text: hint }) : null, err);
  }
  function fault(form, error, say) {
    const input = error.field && form.elements[error.field], note = input && document.getElementById(input.id + "-e");
    if (note) { note.textContent = error.message; note.hidden = false; input.setAttribute("aria-invalid", "true"); input.focus(); say.textContent = ""; }
    else say.textContent = error.message;
  }
  function clearFaults(form) { form.querySelectorAll(".err").forEach((p) => { p.hidden = true; }); form.querySelectorAll("[aria-invalid]").forEach((i) => i.removeAttribute("aria-invalid")); }

  /* Two ways in, both by email code. Individuals planning their own event register with full
     name, WhatsApp and email. Approved vendors use the same code as the listing editor.
     onReady runs after a good code. The server decides what each access can open. */
  function unlock(box, onReady, note = "") {
    let who = null, mode = "individual";
    const say = el("p", { class: "say", role: "status", text: note });
    const name = el("input", { type: "text", autocomplete: "name", maxlength: 80, required: true });
    const phone = el("input", { type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 24, placeholder: "024 000 0000", required: true });
    const email = el("input", { type: "email", inputmode: "email", autocomplete: "email", maxlength: 160, required: true });
    const trap = el("input", { name: "website", tabindex: "-1", autocomplete: "off" });
    const code = el("input", { inputmode: "numeric", autocomplete: "one-time-code", maxlength: 6, pattern: "[0-9]{6}", required: true });
    const send = el("button", { class: "btn btn-wa", type: "submit", text: "Email my code" }), open = el("button", { class: "btn btn-wa", type: "submit", text: "Unlock" });
    const nameField = field("full_name", "Your full name", name, "First and last name. This is your personal account, not a business listing.");
    const emailHint = el("p", { class: "hint", id: "f-email-h", text: "We email your 6 digit unlock code here. Use the same details each time and your events will be waiting." });
    const second = el("form", { class: "iv-form", hidden: true }, field("code", "6 digit code", code, "Check your email, and the spam folder. It works for 15 minutes."), open);
    const first = el("form", { class: "iv-form" }, nameField, field("whatsapp", "WhatsApp number", phone),
      el("div", { class: "field f-email" }, el("label", { for: "f-email", text: "Email address" }), email, emailHint, el("p", { class: "err", id: "f-email-e", hidden: true })),
      el("label", { class: "inv-trap", "aria-hidden": "true" }, "Website", trap), send);
    email.id = "f-email"; email.name = "email";
    const foot = el("p", { class: "hint" });
    const tabs = el("div", { class: "iv-cats", role: "group", "aria-label": "Who is making the invitation" });
    function draw() {
      const individual = mode === "individual";
      tabs.replaceChildren(...[["individual", "Planning my own event"], ["vendor", "Approved vendor"]].map(([k, label]) =>
        el("button", { class: "iv-cat" + (mode === k ? " is-on" : ""), type: "button", "aria-pressed": mode === k ? "true" : "false", text: label,
          onclick: () => { mode = k; second.hidden = true; say.textContent = ""; draw(); } })));
      nameField.hidden = !individual; name.required = individual;
      emailHint.textContent = individual
        ? "We email your 6 digit unlock code here. Use the same details each time and your events will be waiting."
        : "Use the WhatsApp number and email you registered your business with. The code subject is \"Your Vendor Circle directory edit code\".";
      foot.replaceChildren(...(individual
        ? ["Free for your own wedding, birthday, funeral, church or family event. No directory listing and no business branding, just your invitation and guest list. ",
           el("a", { href: "/privacy#invitations", text: "How we handle your details" }), "."]
        : ["Not registered yet? ", el("a", { href: "/vendors#register", text: "Apply to join free" }),
           ". Vendor invitations, with your business name at the foot, open once your application is approved."]));
    }
    first.addEventListener("submit", (e) => { e.preventDefault(); busy(send, "Sending", async () => {
      const individual = mode === "individual";
      who = individual ? { full_name: name.value, whatsapp: phone.value, email: email.value, website: trap.value }
                       : { whatsapp: phone.value, email: email.value };
      try { const j = await api(individual ? "invite/register" : "vendor-edit/request", { method: "POST", body: who });
        say.textContent = j.message; second.hidden = false; send.classList.replace("btn-wa", "btn-ghost"); code.focus(); }
      catch (x) { fault(first, x, say); }
    }); });
    second.addEventListener("submit", (e) => { e.preventDefault(); busy(open, "Checking", async () => {
      try { const j = mode === "individual"
          ? await api("invite/verify", { method: "POST", body: { email: who.email, code: code.value.trim() } })
          : await api("vendor-edit/verify", { method: "POST", body: { ...who, code: code.value.trim() } });
        access.set(j.access); say.textContent = ""; await onReady(); }
      catch (x) { say.textContent = x.message; code.select(); }
    }); });
    draw();
    box.replaceChildren(tabs, first, second, say, foot);
  }

  /* ---------- event form, used to create and to edit ---------- */
  function eventForm({ event, vendor, owner, submit, onSave }) {
    const isVendor = owner ? owner.type === "vendor" : !!vendor;
    const today = new Date().toISOString().slice(0, 10);
    let v = event || { template: "wedding", show_vendor: 1 };
    if (!event) { try { const kept = JSON.parse(localStorage.getItem("showme-invite-design")); if (kept && DESIGNS[kept.template]) v = { ...v, ...kept }; } catch (_) {} }
    if (!DESIGNS[v.template]) v = { ...v, template: "wedding" };
    const startDesign = designOf(v), startColors = colorsOf(v);
    const text = (k, max, extra = {}) => { const i = el("input", { type: "text", maxlength: max, autocomplete: "off", ...extra }); i.value = v[k] || ""; return i; };
    const area = (k, max, rows, placeholder) => { const i = el("textarea", { maxlength: max, rows, placeholder }); i.value = v[k] || ""; return i; };

    // Step 1: category. Step 2: one of its four designs. Step 3: colours.
    const pick = el("fieldset", { class: "iv-pick" }, el("legend", { text: "1. Category" }), ...Object.entries(TEMPLATES).map(([k, t]) => {
      const r = el("input", { type: "radio", name: "template", value: k }); r.checked = v.template === k;
      return el("label", { class: "iv-swatch " + classFor({ template: k }), style: styleFor({ template: k }) }, r, el("span", { text: t.name }));
    }));
    const designBox = el("div", { class: "iv-designs" });
    const designPick = el("fieldset", { class: "iv-design-pick" }, el("legend", { text: "2. Design" }), designBox);
    const colorInputs = {};
    const colorRow = el("div", { class: "iv-colors" }, ...[["color_primary", "Primary", "Background"], ["color_secondary", "Secondary", "Text"], ["color_accent", "Accent", "Highlights and buttons"]].map(([k, label, hint]) => {
      const input = el("input", { type: "color", name: k, id: "f-" + k }); input.value = startColors[k]; colorInputs[k] = input;
      const hex = el("span", { class: "iv-hex", text: startColors[k].toUpperCase() }); input.addEventListener("input", () => { hex.textContent = input.value.toUpperCase(); });
      return el("div", { class: "iv-color" }, el("label", { for: "f-" + k, text: label }), el("span", { class: "hint", text: hint }), el("span", { class: "iv-color-in" }, input, hex), el("p", { class: "err", id: "f-" + k + "-e", hidden: true }));
    }));
    const paletteBox = el("div", { class: "iv-palettes" });
    const setColors = (c) => { for (const k in colorInputs) { colorInputs[k].value = c[k]; colorInputs[k].dispatchEvent(new Event("input", { bubbles: true })); } };
    const resetColors = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Use the design colours", onclick: () => setColors(designOf(read()).colors) });
    const colorPick = el("fieldset", { class: "iv-color-pick" }, el("legend", { text: "3. Colours" }),
      el("p", { class: "hint", text: "Pick a palette, or tap a colour to choose your own. The preview updates at once." }), paletteBox, colorRow, resetColors);

    let pendingPhoto = null, removePhoto = false, photoPreview = v.photo_url || "";
    const photoInput = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp" });
    const photoImg = el("img", { class: "iv-photo-thumb", alt: "Invitation photo preview", hidden: !photoPreview }); if (photoPreview) photoImg.src = photoPreview;
    const photoNote = el("p", { class: "hint", text: photoPreview ? "This photo shows on the invitation. Choose another to replace it, or remove it." : "Optional. Add a couple, host or event photo. JPG, PNG or WebP, up to 2 MB. Anyone with the invitation link can see it." });
    const photoRemove = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Remove photo", hidden: !photoPreview, onclick: () => { pendingPhoto = null; removePhoto = true; photoPreview = ""; photoInput.value = ""; photoImg.hidden = true; photoRemove.hidden = true; photoNote.textContent = "Photo will be removed when you save."; draw(); } });
    photoInput.addEventListener("change", () => { const f = photoInput.files[0]; if (!f) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 2097152) { photoNote.textContent = "Use a JPG, PNG or WebP photo, up to 2 MB."; photoInput.value = ""; return; }
      pendingPhoto = f; removePhoto = false; photoPreview = URL.createObjectURL(f); photoImg.src = photoPreview; photoImg.hidden = false; photoRemove.hidden = false; photoNote.textContent = f.name + " ready. It uploads when you save."; draw(); });
    const styleBox = el("div", { class: "iv-photo-styles", role: "radiogroup", "aria-label": "Photo style" }, ...[["arch","Arch"],["circle","Circle"],["fade","Full-bleed fade"],["gold","Gold frame"],["duotone","Duotone"],["split","Split"],["polaroid","Polaroid"],["overlay","Background overlay"]].map(([val,label]) => { const r = el("input", { type: "radio", name: "photo_style", value: val }); r.checked = (v.photo_style || "arch") === val; return el("label", { class: "iv-photo-style" }, r, el("span", { class: "iv-photo-style-demo demo-" + val }), el("span", { text: label })); }));
    const photoField = el("fieldset", { class: "iv-photo-pick" }, el("legend", { text: "4. Photo (optional)" }), photoImg, photoInput, photoNote, el("p", { class: "hint", text: "Photo style. Tap one and watch the preview blend it into the design." }), styleBox, photoRemove);
    const brand = el("input", { type: "checkbox", name: "show_vendor" }); brand.checked = !!v.show_vendor;
    const button = el("button", { class: "btn btn-wa", type: "submit", text: submit }), say = el("p", { class: "say", role: "status" }), stage = el("div", { class: "iv-stage" });
    const form = el("form", { class: "iv-builder", novalidate: true, "data-clarity-mask": "True" }, el("div", { class: "iv-fields" }, pick, designPick, colorPick, photoField,
      field("title", "Event title", text("title", 90, { placeholder: "Akosua & Daniel", required: true }), "For a wedding, the couple. For a funeral, the name of the deceased."),
      field("hosts", "Host names", text("hosts", 140, { placeholder: "The Mensah and Ofori families", required: true })),
      field("event_date", "Event date", text("event_date", 10, { type: "date", min: event ? undefined : today, required: true })),
      field("event_time", "Start time", text("event_time", 5, { type: "time", required: true })),
      field("venue", "Venue", text("venue", 120, { required: true })),
      field("area", "Area", text("area", 100, { placeholder: "East Legon, Accra", required: true })),
      field("map_link", "Map link (optional)", text("map_link", 500, { type: "url", inputmode: "url", placeholder: "https://maps.app.goo.gl/..." }), "Leave empty and we make a Google Maps link from the venue and area."),
      field("rsvp_deadline", "Confirm by (optional)", text("rsvp_deadline", 10, { type: "date" }), "Confirmations close at the end of this day."),
      field("dress_code", "Dress code (optional)", text("dress_code", 160)),
      field("gift_note", "Gift or MoMo details (optional)", area("gift_note", 400, 3, "MoMo number and the registered name"), "Anyone with the invitation link can read this. Check the number twice."),
      field("message", "Message to guests (optional)", area("message", 700, 4)),
      isVendor ? el("label", { class: "iv-check" }, brand, el("span", { text: "Show " + ((owner && owner.name) || (vendor && vendor.business_name) || "my business name") + " at the foot of the invitation" })) : null),
      el("div", { class: "iv-side" }, el("p", { class: "iv-label", text: "Preview" }), stage),
      el("div", { class: "iv-save" }, button, say));
    const read = () => {
      const d = Object.fromEntries(new FormData(form)); d.show_vendor = isVendor && brand.checked; d.rsvp_open = event ? !!event.rsvp_open : true;
      if (photoPreview) d.photo_preview = photoPreview; d._photo_file = pendingPhoto; d._photo_remove = removePhoto;
      if (!d.design) d.design = designOf(d).id;
      return d;
    };
    function drawDesigns(selectedId) {
      const cat = form.elements.template.value || "wedding";
      designBox.replaceChildren(...DESIGNS[cat].map((d) => {
        const r = el("input", { type: "radio", name: "design", value: d.id }); r.checked = d.id === selectedId;
        return el("label", { class: "iv-design" }, r, mini(cat, d.id), el("span", { class: "iv-design-name", text: d.name }));
      }));
    }
    function drawPalettes() {
      const c = colorsOf(read());
      if (!paletteBox.children.length) paletteBox.replaceChildren(...PALETTES.map(([name, p, s2, a]) =>
        el("button", { class: "iv-palette", type: "button", title: name, "aria-label": "Palette: " + name,
          onclick: () => setColors({ color_primary: p, color_secondary: s2, color_accent: a }) },
          el("span", { style: "background:" + p }), el("span", { style: "background:" + s2 }), el("span", { style: "background:" + a }), el("b", { text: name }))));
      [...paletteBox.children].forEach((btn, i) => { const [, p, s2, a] = PALETTES[i], active = c.color_primary === p && c.color_secondary === s2 && c.color_accent === a; btn.classList.toggle("is-on", active); btn.setAttribute("aria-pressed", active ? "true" : "false"); });
    }
    const draw = () => { stage.replaceChildren(render(read(), { heading: "h3" })); drawPalettes(); };
    pick.addEventListener("change", () => { const d = DESIGNS[form.elements.template.value][0]; drawDesigns(d.id); setColors(d.colors); });
    designBox.addEventListener("change", () => { setColors(designOf(read()).colors); });
    form.addEventListener("input", draw);
    drawDesigns(startDesign.id); draw();
    form.addEventListener("submit", (e) => { e.preventDefault(); clearFaults(form); busy(button, "Saving", async () => {
      try { say.textContent = ""; await onSave(read(), say); } catch (x) { if (x.status === 401) throw x; fault(form, x, say); }
    }).catch((x) => { say.textContent = "Your access ran out. Unlock again in another tab, then press save here. Nothing you typed is lost."; }); });
    return form;
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) {
      const t = el("textarea", { style: "position:fixed;opacity:0" }); t.value = text; document.body.append(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (_) {} t.remove(); return ok;
    }
  }
  const shareText = (e) => ["You are invited: " + e.title, day(e.event_date) + ", " + clock(e.event_time), e.venue + ", " + e.area, "", "See the invitation and reply here:", inviteUrl(e.slug)].join("\n");
  const wa = (text, phone = "") => "https://wa.me/" + phone + "?text=" + encodeURIComponent(text);
  return { TEMPLATES, DESIGNS, PHOTO_STYLES: ["arch","circle","fade","gold","duotone","split","polaroid","overlay"], PALETTES, DECLINE_REASONS, designOf, colorsOf, classFor, styleFor, mini, el, day, clock, mapUrl, vendorSlug, inviteUrl, render, access, api, busy, field, fault, clearFaults, unlock, eventForm, copy, shareText, wa };
})();
