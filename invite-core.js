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
  // 24 designs: four per category. Colours are primary (background), secondary (text), accent (highlight).
  const D = (id, name, layout, pattern, font, primary, secondary, accent) => ({ id, name, layout, pattern, font, colors: { color_primary: primary, color_secondary: secondary, color_accent: accent } });
  const DESIGNS = {
    wedding: [D("wedding-ivory", "Ivory Lace", "center", "lace", "bodoni", "#fbfaf6", "#1e3a2c", "#2f5d46"), D("wedding-blush", "Blush Frame", "frame", "diamond", "gilda", "#fdf3f0", "#5a2333", "#c41351"), D("wedding-emerald", "Emerald Arch", "arch", "stripes", "bodoni", "#0f3527", "#f7f1de", "#d9b45b"), D("wedding-midnight", "Midnight Gold", "left", "diamond", "marcellus", "#141826", "#f2ead8", "#c9a227")],
    traditional: [D("traditional-kente", "Kente Classic", "center", "kente", "young", "#123d2c", "#fff6de", "#f2b824"), D("traditional-royal", "Royal Wine", "frame", "kente", "young", "#3d1029", "#ffeedd", "#e8a812"), D("traditional-earth", "Earth Print", "left", "stripes", "bricolage", "#f6ead8", "#4a2c14", "#b3261e"), D("traditional-white", "White and Gold", "arch", "diamond", "gilda", "#fffdf7", "#26331f", "#c98a12")],
    birthday: [D("birthday-ankara", "Ankara Pop", "left", "dots", "bricolage", "#ffc736", "#2b0b3a", "#b3134f"), D("birthday-confetti", "Confetti", "center", "dots", "bricolage", "#fff7e8", "#33204d", "#d81a60"), D("birthday-neon", "Night Party", "left", "stripes", "bricolage", "#10101c", "#f5f0ff", "#ffcf3f"), D("birthday-pastel", "Pastel Frame", "frame", "diamond", "young", "#fdeef4", "#4a2440", "#7c4dff")],
    funeral: [D("funeral-blackred", "Black and Red", "center", "stripes", "gilda", "#131112", "#f5f1ee", "#b3182a"), D("funeral-white", "White Thanksgiving", "frame", "plain", "gilda", "#faf7f2", "#2b2622", "#8a6d3b"), D("funeral-ash", "Ash Grey", "left", "plain", "gilda", "#e8e6e3", "#33302e", "#6b1f24"), D("funeral-gold", "Gold Arch", "arch", "diamond", "marcellus", "#1c1917", "#f3ead8", "#c9a227")],
    corporate: [D("corporate-navy", "Navy Grid", "left", "grid", "inter", "#f3f6fa", "#10233f", "#1b4e9b"), D("corporate-magenta", "Magenta Night", "left", "stripes", "bricolage", "#0b0b10", "#f4ede1", "#d81a60"), D("corporate-forest", "Forest Clean", "center", "grid", "inter", "#f2f7f2", "#123524", "#1d7a4f"), D("corporate-mono", "Mono Frame", "frame", "plain", "inter", "#ffffff", "#161616", "#c41351")],
    church: [D("church-purple", "Purple Arch", "arch", "plain", "marcellus", "#2a1a4a", "#f8f1e0", "#e6c36a"), D("church-whitegold", "White and Gold", "arch", "lace", "gilda", "#fffaf0", "#3a2c14", "#b8860b"), D("church-teal", "Teal Harvest", "center", "diamond", "marcellus", "#0d3331", "#eef7f2", "#e6c36a"), D("church-crimson", "Crimson Frame", "frame", "stripes", "marcellus", "#fdf3f3", "#4a1420", "#a4133c")],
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
    return el("article", { class: "inv " + classFor(e), style: styleFor(e) },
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
        e.rsvp_deadline ? fact("Reply by", el("span", { text: day(e.rsvp_deadline) })) : null));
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
  const until = (t) => { const m = /^e\.[A-Z0-9-]+\.([0-9a-z]{6,8})\./.exec(t || ""); return m ? parseInt(m[1], 36) * 1000 : 0; };
  const access = {
    get() { let t = memory; try { t = localStorage.getItem(KEY) || memory; } catch (_) {} return until(t) > Date.now() ? t : ""; },
    set(t) { memory = t; try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch (_) {} },
    ends: () => until(access.get()),
  };
  async function api(path, { method = "GET", body, owner = false } = {}) {
    const headers = {}; if (body) headers["content-type"] = "application/json"; if (owner) headers.authorization = "Bearer " + access.get();
    let r; try { r = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: "no-store", credentials: "omit" }); }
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

  /* Same email code as the listing editor. onReady runs after a good code. */
  function unlock(box, onReady, note = "") {
    let who = null;
    const say = el("p", { class: "say", role: "status", text: note });
    const phone = el("input", { type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 20, placeholder: "024 000 0000", required: true });
    const email = el("input", { type: "email", inputmode: "email", autocomplete: "email", maxlength: 160, required: true });
    const code = el("input", { inputmode: "numeric", autocomplete: "one-time-code", maxlength: 6, pattern: "[0-9]{6}", required: true });
    const send = el("button", { class: "btn btn-wa", type: "submit", text: "Email my code" }), open = el("button", { class: "btn btn-wa", type: "submit", text: "Unlock" });
    const second = el("form", { class: "iv-form", hidden: true }, field("code", "6 digit code", code, "Check your email, and the spam folder. The subject is \"Your Vendor Circle directory edit code\". It works for 15 minutes."), open);
    const first = el("form", { class: "iv-form" }, field("whatsapp", "WhatsApp number", phone), field("email", "Email address", email, "Use the number and email you registered with."), send);
    first.addEventListener("submit", (e) => { e.preventDefault(); busy(send, "Sending", async () => {
      who = { whatsapp: phone.value, email: email.value };
      try { const j = await api("vendor-edit/request", { method: "POST", body: who }); say.textContent = j.message; second.hidden = false; send.classList.replace("btn-wa", "btn-ghost"); code.focus(); } catch (x) { say.textContent = x.message; }
    }); });
    second.addEventListener("submit", (e) => { e.preventDefault(); busy(open, "Checking", async () => {
      try { const j = await api("vendor-edit/verify", { method: "POST", body: { ...who, code: code.value.trim() } }); access.set(j.access); say.textContent = ""; await onReady(); } catch (x) { say.textContent = x.message; code.select(); }
    }); });
    box.replaceChildren(first, second, say, el("p", { class: "hint" }, "Not registered yet? ", el("a", { href: "/vendors#register", text: "Apply to join free" }), ". Invitations open once your application is approved."));
  }

  /* ---------- event form, used to create and to edit ---------- */
  function eventForm({ event, vendor, submit, onSave }) {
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

    const brand = el("input", { type: "checkbox", name: "show_vendor" }); brand.checked = !!v.show_vendor;
    const button = el("button", { class: "btn btn-wa", type: "submit", text: submit }), say = el("p", { class: "say", role: "status" }), stage = el("div", { class: "iv-stage" });
    const form = el("form", { class: "iv-builder", novalidate: true, "data-clarity-mask": "True" }, el("div", { class: "iv-fields" }, pick, designPick, colorPick,
      field("title", "Event title", text("title", 90, { placeholder: "Akosua & Daniel", required: true }), "For a wedding, the couple. For a funeral, the name of the deceased."),
      field("hosts", "Host names", text("hosts", 140, { placeholder: "The Mensah and Ofori families", required: true })),
      field("event_date", "Event date", text("event_date", 10, { type: "date", min: event ? undefined : today, required: true })),
      field("event_time", "Start time", text("event_time", 5, { type: "time", required: true })),
      field("venue", "Venue", text("venue", 120, { required: true })),
      field("area", "Area", text("area", 100, { placeholder: "East Legon, Accra", required: true })),
      field("map_link", "Map link (optional)", text("map_link", 500, { type: "url", inputmode: "url", placeholder: "https://maps.app.goo.gl/..." }), "Leave empty and we make a Google Maps link from the venue and area."),
      field("rsvp_deadline", "Reply by (optional)", text("rsvp_deadline", 10, { type: "date" }), "Replies close at the end of this day."),
      field("dress_code", "Dress code (optional)", text("dress_code", 160)),
      field("gift_note", "Gift or MoMo details (optional)", area("gift_note", 400, 3, "MoMo number and the registered name"), "Anyone with the invitation link can read this. Check the number twice."),
      field("message", "Message to guests (optional)", area("message", 700, 4)),
      el("label", { class: "iv-check" }, brand, el("span", { text: "Show " + (vendor && vendor.business_name ? vendor.business_name : "my business name") + " at the foot of the invitation" }))),
      el("div", { class: "iv-side" }, el("p", { class: "iv-label", text: "Preview" }), stage),
      el("div", { class: "iv-save" }, button, say));
    const read = () => {
      const d = Object.fromEntries(new FormData(form)); d.show_vendor = brand.checked; d.rsvp_open = event ? !!event.rsvp_open : true;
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
  return { TEMPLATES, DESIGNS, PALETTES, DECLINE_REASONS, designOf, colorsOf, classFor, styleFor, mini, el, day, clock, mapUrl, vendorSlug, inviteUrl, render, access, api, busy, field, fault, clearFaults, unlock, eventForm, copy, shareText, wa };
})();
