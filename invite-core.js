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
    naming: { name: "Naming / outdooring", kicker: "You are invited to the naming ceremony of", host: "Hosted by", gifts: "Gifts" },
  };
  // 80 designs: twelve per category plus eight naming designs, Afro, luxury, floral, modern and classic. Colours are primary (background), secondary (text), accent (highlight).
  const D = (id, name, layout, pattern, font, primary, secondary, accent) => ({ id, name, layout, pattern, font, colors: { color_primary: primary, color_secondary: secondary, color_accent: accent } });
  const DESIGNS = {
    wedding: [D("wedding-ivory", "Ivory Lace", "center", "lace", "bodoni", "#fbfaf6", "#1e3a2c", "#2f5d46"), D("wedding-blush", "Blush Frame", "frame", "diamond", "gilda", "#fdf3f0", "#5a2333", "#c41351"), D("wedding-emerald", "Emerald Arch", "arch", "stripes", "bodoni", "#0f3527", "#f7f1de", "#d9b45b"), D("wedding-midnight", "Midnight Gold", "left", "diamond", "marcellus", "#141826", "#f2ead8", "#c9a227"), D("wedding-afro-gold", "Afro Gold", "arch", "adinkra", "bodoni", "#1c1207", "#fff3d6", "#d9a441"), D("wedding-kente-luxe", "Kente Luxe", "frame", "kente", "young", "#fff8e7", "#2d1608", "#b3261e"), D("wedding-floral-ivory", "Floral Ivory", "center", "floral", "gilda", "#fffaf3", "#3d2b35", "#c98a5b"), D("wedding-deco-noir", "Deco Noir", "left", "deco", "marcellus", "#0d0d12", "#f6ead2", "#c9a227"), D("wedding-sage-waves", "Sage Waves", "center", "waves", "gilda", "#eef3ec", "#233d2e", "#7a9a3d"), D("wedding-rose-arch", "Rose Arch", "arch", "floral", "bodoni", "#fff1f2", "#5a2333", "#c41351"), D("wedding-kente-chevron", "Kente Chevron", "left", "chevron", "young", "#2d1608", "#fff3d6", "#f2b824"), D("wedding-starlight", "Starlight", "center", "stars", "marcellus", "#10142e", "#f2ead8", "#d9b45b")],
    traditional: [D("traditional-kente", "Kente Classic", "center", "kente", "young", "#123d2c", "#fff6de", "#f2b824"), D("traditional-royal", "Royal Wine", "frame", "kente", "young", "#3d1029", "#ffeedd", "#e8a812"), D("traditional-earth", "Earth Print", "left", "stripes", "bricolage", "#f6ead8", "#4a2c14", "#b3261e"), D("traditional-white", "White and Gold", "arch", "diamond", "gilda", "#fffdf7", "#26331f", "#c98a12"), D("traditional-adinkra", "Adinkra Royal", "arch", "adinkra", "young", "#201006", "#fff0cf", "#e8a812"), D("traditional-mudcloth", "Mudcloth Earth", "left", "mudcloth", "bricolage", "#f3e2c7", "#2b1708", "#8c3b12"), D("traditional-ankara-luxe", "Ankara Luxe", "frame", "dots", "young", "#2b0b3a", "#fff3d6", "#ffcf3f"), D("traditional-golden-heritage", "Golden Heritage", "center", "deco", "gilda", "#fffdf4", "#332211", "#b8860b"), D("traditional-palm-royal", "Palm Royal", "arch", "palm", "young", "#0f3527", "#fff6de", "#e8a812"), D("traditional-crimson-kente", "Crimson Kente", "frame", "kente", "young", "#5a0f1c", "#ffeedd", "#f2b824"), D("traditional-indigo-adinkra", "Indigo Adinkra", "left", "adinkra", "bricolage", "#1b2340", "#f2ead8", "#e85d04"), D("traditional-ivory-chevron", "Ivory Chevron", "center", "chevron", "gilda", "#fff8e7", "#332211", "#b3261e")],
    birthday: [D("birthday-ankara", "Ankara Pop", "left", "dots", "bricolage", "#ffc736", "#2b0b3a", "#b3134f"), D("birthday-confetti", "Confetti", "center", "dots", "bricolage", "#fff7e8", "#33204d", "#d81a60"), D("birthday-neon", "Night Party", "left", "stripes", "bricolage", "#10101c", "#f5f0ff", "#ffcf3f"), D("birthday-pastel", "Pastel Frame", "frame", "diamond", "young", "#fdeef4", "#4a2440", "#7c4dff"), D("birthday-ankara-gold", "Ankara Gold", "arch", "adinkra", "bricolage", "#1d0b2e", "#fff3d6", "#ffc736"), D("birthday-afro-beat", "Afro Beat", "left", "sunburst", "bricolage", "#ff5a3c", "#2b0b3a", "#ffe45e"), D("birthday-luxury-noir", "Luxury Noir", "frame", "deco", "marcellus", "#101016", "#f6ead2", "#d9b45b"), D("birthday-floral-fiesta", "Floral Fiesta", "center", "floral", "young", "#fff5f7", "#4a1530", "#d81a60"), D("birthday-star-party", "Star Party", "center", "stars", "bricolage", "#241335", "#fff3d6", "#ffcf3f"), D("birthday-palm-sunset", "Palm Sunset", "left", "palm", "bricolage", "#ff7a59", "#2b0b3a", "#ffe45e"), D("birthday-royal-celebration", "Royal Celebration", "frame", "deco", "marcellus", "#2a1a4a", "#f8f1e0", "#e6c36a"), D("birthday-wave-pop", "Wave Pop", "arch", "waves", "bricolage", "#0d4f5c", "#ffffff", "#ffc736")],
    funeral: [D("funeral-blackred", "Black and Red", "center", "stripes", "gilda", "#131112", "#f5f1ee", "#b3182a"), D("funeral-white", "White Thanksgiving", "frame", "plain", "gilda", "#faf7f2", "#2b2622", "#8a6d3b"), D("funeral-ash", "Ash Grey", "left", "plain", "gilda", "#e8e6e3", "#33302e", "#6b1f24"), D("funeral-gold", "Gold Arch", "arch", "diamond", "marcellus", "#1c1917", "#f3ead8", "#c9a227"), D("funeral-adinkra", "Adinkra Remembrance", "arch", "adinkra", "gilda", "#171310", "#f5ead8", "#b98a44"), D("funeral-mudcloth", "Mudcloth Tribute", "left", "mudcloth", "gilda", "#efe6da", "#2b2118", "#6b1f24"), D("funeral-floral-white", "Floral White", "center", "floral", "gilda", "#fffdf8", "#332b26", "#9a7b4f"), D("funeral-luxury-frame", "Luxury Gold Frame", "frame", "deco", "marcellus", "#100f0e", "#f3ead8", "#c9a227"), D("funeral-river-calm", "River Calm", "left", "waves", "gilda", "#22303a", "#eef2f0", "#9db8c4"), D("funeral-white-arch", "White Arch", "arch", "lace", "gilda", "#fffdf8", "#332b26", "#8a6d3b"), D("funeral-kente-tribute", "Kente Tribute", "frame", "kente", "young", "#201006", "#fff0cf", "#b3261e"), D("funeral-star-remembrance", "Star Remembrance", "center", "stars", "marcellus", "#141826", "#f2ead8", "#c9a227")],
    corporate: [D("corporate-navy", "Navy Grid", "left", "grid", "inter", "#f3f6fa", "#10233f", "#1b4e9b"), D("corporate-magenta", "Magenta Night", "left", "stripes", "bricolage", "#0b0b10", "#f4ede1", "#d81a60"), D("corporate-forest", "Forest Clean", "center", "grid", "inter", "#f2f7f2", "#123524", "#1d7a4f"), D("corporate-mono", "Mono Frame", "frame", "plain", "inter", "#ffffff", "#161616", "#c41351"), D("corporate-afro-modern", "Afro Modern", "left", "mudcloth", "bricolage", "#fff7e8", "#1d1d22", "#d81a60"), D("corporate-gold-executive", "Gold Executive", "frame", "deco", "marcellus", "#11131a", "#f6ead2", "#c9a227"), D("corporate-botanical", "Botanical Clean", "center", "floral", "inter", "#f7fbf5", "#17351f", "#2f7a4d"), D("corporate-ankara-accent", "Ankara Accent", "arch", "dots", "bricolage", "#fffaf0", "#241335", "#e85d04"), D("corporate-gala-night", "Gala Night", "center", "stars", "marcellus", "#0d0d12", "#f6ead2", "#c9a227"), D("corporate-teal-wave", "Teal Wave", "left", "waves", "inter", "#eef7f7", "#0d3331", "#0e7c86"), D("corporate-chevron-bold", "Chevron Bold", "left", "chevron", "bricolage", "#fff7e8", "#1d1d22", "#d81a60"), D("corporate-palm-summit", "Palm Summit", "arch", "palm", "inter", "#f2f7f2", "#123524", "#d9a441")],
    church: [D("church-purple", "Purple Arch", "arch", "plain", "marcellus", "#2a1a4a", "#f8f1e0", "#e6c36a"), D("church-whitegold", "White and Gold", "arch", "lace", "gilda", "#fffaf0", "#3a2c14", "#b8860b"), D("church-teal", "Teal Harvest", "center", "diamond", "marcellus", "#0d3331", "#eef7f2", "#e6c36a"), D("church-crimson", "Crimson Frame", "frame", "stripes", "marcellus", "#fdf3f3", "#4a1420", "#a4133c"), D("church-adinkra-praise", "Adinkra Praise", "arch", "adinkra", "marcellus", "#160f2e", "#fff3d6", "#e6c36a"), D("church-gold-glory", "Gold Glory", "frame", "deco", "marcellus", "#171106", "#fff3d6", "#d9a441"), D("church-floral-harvest", "Floral Harvest", "center", "floral", "gilda", "#fffaf0", "#3a2c14", "#7a9a3d"), D("church-kente-thanksgiving", "Kente Thanksgiving", "left", "kente", "young", "#123d2c", "#fff6de", "#f2b824"), D("church-convention-bold", "Convention Bold", "left", "sunburst", "bricolage", "#3d1029", "#ffeedd", "#e8a812"), D("church-dove-white", "Dove White", "center", "waves", "gilda", "#fffdf8", "#3a2c14", "#7a9a3d"), D("church-star-glory", "Star Glory", "arch", "stars", "marcellus", "#160f2e", "#fff3d6", "#e6c36a"), D("church-palm-hosanna", "Palm Hosanna", "frame", "palm", "young", "#123d2c", "#fff6de", "#f2b824")],
    naming: [D("naming-white-gold", "White and Gold", "arch", "lace", "gilda", "#fffaf0", "#3a2c14", "#b8860b"), D("naming-kente-blessing", "Kente Blessing", "center", "kente", "young", "#123d2c", "#fff6de", "#f2b824"), D("naming-blush-welcome", "Blush Welcome", "frame", "floral", "gilda", "#fdf3f0", "#5a2333", "#c41351"), D("naming-sky-welcome", "Sky Welcome", "center", "waves", "bricolage", "#eef6fb", "#173a52", "#1b6ca8"), D("naming-adinkra-blessing", "Adinkra Blessing", "arch", "adinkra", "young", "#201006", "#fff0cf", "#e8a812"), D("naming-pastel-stars", "Pastel Stars", "center", "stars", "young", "#fdeef4", "#4a2440", "#7c4dff"), D("naming-palm-outdooring", "Palm Outdooring", "left", "palm", "bricolage", "#f2f7f2", "#123524", "#e85d04"), D("naming-royal-purple", "Royal Purple", "frame", "deco", "marcellus", "#2a1a4a", "#f8f1e0", "#e6c36a")],
  };
  const SAMPLE_TITLES = { wedding: "Akosua & Daniel", traditional: "Esi weds Kwabena", birthday: "Nana Yaa is 40!", funeral: "Opanyin Kofi Agyeman", corporate: "Partners' Evening", church: "Harvest Thanksgiving", naming: "Baby Ama Serwaa" };
  const PALETTES = [["Ivory and sage", "#fbfaf6", "#1e3a2c", "#2f5d46"], ["Blush and magenta", "#fdf3f0", "#5a2333", "#c41351"], ["Emerald and gold", "#0f3527", "#f7f1de", "#d9b45b"], ["Midnight and gold", "#141826", "#f2ead8", "#c9a227"], ["Kente bright", "#123d2c", "#fff6de", "#f2b824"], ["Ankara pop", "#ffc736", "#2b0b3a", "#b3134f"], ["Black and red", "#131112", "#f5f1ee", "#b3182a"], ["Navy clean", "#f3f6fa", "#10233f", "#1b4e9b"], ["Purple and gold", "#2a1a4a", "#f8f1e0", "#e6c36a"], ["White and gold", "#fffaf0", "#3a2c14", "#b8860b"]];
  const DECLINE_REASONS = ["Travel or out of town", "Work", "Health", "Another event", "Other"];
  /* Host customisation, saved on the server as one validated object. The server is the
     authority; customOf mirrors its rules so the preview and guest page never break on
     an old or hand-edited value. Empty string means "use the design". */
  const CUSTOM_ENUMS = {
    font: ["", "bodoni", "young", "gilda", "marcellus", "bricolage", "inter", "anton", "script", "georgia"],
    heading_size: ["sm", "md", "lg", "xl"], align: ["", "left", "center", "right"],
    layout: ["", "center", "left", "frame", "arch"], pattern: ["", "plain", "lace", "kente", "dots", "stripes", "diamond", "grid", "adinkra", "mudcloth", "floral", "deco", "sunburst", "chevron", "waves", "palm", "stars"],
    pattern_intensity: ["soft", "normal", "bold"], frame: ["design", "none", "thin", "double", "gold", "corners"],
    corners: ["design", "sharp", "round", "arch"], density: ["compact", "normal", "airy"],
    opening: ["none", "seal", "envelope", "kente", "doors", "arch"], greeting_lang: ["none", "twi", "ga", "ewe"], contrib_label: ["gift", "nsawa", "offering"],
    motif: ["none", "rings", "dove", "star", "heart", "flower", "cross", "crown", "leaf", "balloon", "candle"],
    motif_pos: ["top", "corner", "bottom"], music: ["none", "highlife", "gospel", "solemn", "celebration", "custom"],
    photo_filter: ["none", "warm", "bw", "bright", "soft"],
  };
  const CUSTOM_TEXT = { kicker: 90, subtitle: 120, programme: 1200, story: 900, colours_text: 160, hashtag: 60, greeting_custom: 160, tradition: 900, checklist: 900, parking: 300, kids: 300, rooms: 300, sponsor_thanks: 400, highlight_roll: 600, thank_you: 500, custom_domain: 120, then_caption: 80, now_caption: 80, birth_date: 10 };
  const CUSTOM_BOOL = ["save_the_date", "large_text", "white_label", "wishes_on", "guest_photos_on", "contrib_on", "contrib_public_total", "survey_on", "archive_mode"];
  const GREETINGS = { twi: ["Akwaaba", "Welcome, in Twi"], ga: ["Bawo", "Welcome, in Ga"], ewe: ["Woezor", "Welcome, in Ewe"] };
  const CUSTOM_SHOW = ["venue", "dress", "gifts", "programme", "story", "livestream", "hashtag", "confirm", "calendar", "parts", "gallery", "wishes", "faq", "timeline", "people", "checklist", "video", "contrib"];
  const httpsOk = (v) => { try { const u = new URL(v); return u.protocol === "https:" && !u.username && !u.password ? u.href : ""; } catch (_) { return ""; } };
  function customOf(e) {
    const raw = (e && typeof e.custom === "object" && e.custom) || {}, c = {};
    for (const [k, list] of Object.entries(CUSTOM_ENUMS)) c[k] = list.includes(raw[k]) ? raw[k] : (k === "heading_size" ? "md" : k === "pattern_intensity" || k === "density" ? "normal" : k === "frame" || k === "corners" ? "design" : k === "opening" || k === "motif" || k === "music" || k === "photo_filter" || k === "greeting_lang" ? "none" : k === "contrib_label" ? "gift" : k === "motif_pos" ? "top" : "");
    for (const [k, cap] of Object.entries(CUSTOM_TEXT)) c[k] = typeof raw[k] === "string" ? raw[k].slice(0, cap) : "";
    c.colours = Array.isArray(raw.colours) ? raw.colours.filter((x) => /^#[0-9a-fA-F]{6}$/.test(x || "")).slice(0, 4).map((x) => x.toLowerCase()) : [];
    c.livestream = typeof raw.livestream === "string" ? httpsOk(raw.livestream) : "";
    c.music_url = typeof raw.music_url === "string" ? httpsOk(raw.music_url) : "";
    c.video_url = typeof raw.video_url === "string" ? httpsOk(raw.video_url) : "";
    if (c.video_url && !/^(www\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be|player\.vimeo\.com|vimeo\.com)$/.test(new URL(c.video_url).hostname)) c.video_url = "";
    for (const k of CUSTOM_BOOL) c[k] = k === "wishes_on" ? raw[k] !== false : raw[k] === true;
    const rows = (key, cap, fields) => Array.isArray(raw[key]) ? raw[key].slice(0, cap).map((item) => { const row = {}; for (const [f, lim] of fields) row[f] = item && typeof item[f] === "string" ? item[f].slice(0, lim) : ""; return row; }).filter((row) => Object.values(row).some(Boolean)) : [];
    c.parts = rows("parts", 6, [["name", 80], ["date", 10], ["time", 5], ["venue", 120], ["map", 500]]);
    c.faq = rows("faq", 8, [["q", 160], ["a", 500]]);
    c.timeline = rows("timeline", 8, [["year", 30], ["title", 100], ["text", 300]]);
    c.people = rows("people", 12, [["name", 100], ["role", 80], ["note", 200]]);
    if (c.music === "custom" && !c.music_url) c.music = "none";
    c.countdown = raw.countdown !== false;
    const num = (v, lo, hi, dflt) => Number.isFinite(+v) && v !== "" && v !== null && v !== undefined ? Math.min(hi, Math.max(lo, Math.round(+v))) : dflt;
    c.photo_x = num(raw.photo_x, 0, 100, 50); c.photo_y = num(raw.photo_y, 0, 100, 50); c.photo_zoom = num(raw.photo_zoom, 100, 250, 100);
    const show = (raw.show && typeof raw.show === "object") ? raw.show : {};
    c.show = {}; for (const k of CUSTOM_SHOW) c.show[k] = show[k] !== false;
    return c;
  }
  const designOf = (e) => { const list = DESIGNS[e && e.template] || DESIGNS.wedding; return list.find((d) => d.id === (e && e.design)) || list[0]; };
  const hexOk = (v) => /^#[0-9a-fA-F]{6}$/.test(v || "");
  const colorsOf = (e) => { const d = designOf(e), c = {}; for (const k of ["color_primary", "color_secondary", "color_accent"]) c[k] = hexOk(e && e[k]) ? e[k].toLowerCase() : d.colors[k]; return c; };
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16), f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
  const classFor = (e) => { const key = TEMPLATES[e && e.template] ? e.template : "wedding", d = designOf(e), c = customOf(e);
    return "inv-" + key + " inv-layout-" + (c.layout || d.layout) + " inv-pattern-" + (c.pattern || d.pattern) + " inv-font-" + (c.font || d.font)
      + " inv-h-" + c.heading_size + " inv-density-" + c.density + " inv-pat-" + c.pattern_intensity
      + (c.align ? " inv-align-" + c.align : "") + (c.frame !== "design" ? " inv-frame-" + c.frame : "")
      + (c.corners !== "design" ? " inv-corners-" + c.corners : "") + " inv-photofilter-" + c.photo_filter + (c.large_text ? " inv-large" : ""); };
  const styleFor = (e) => { const c = colorsOf(e), cu = customOf(e); return "--paper:" + c.color_primary + ";--ink:" + c.color_secondary + ";--accent:" + c.color_accent + ";--soft:color-mix(in srgb," + c.color_secondary + " 68%," + c.color_primary + ");--rule:color-mix(in srgb," + c.color_secondary + " 32%," + c.color_primary + ");--on:" + (lum(c.color_accent) > 0.32 ? "#161616" : "#ffffff") + ";--px:" + cu.photo_x + "%;--py:" + cu.photo_y + "%;--pz:" + (cu.photo_zoom / 100) + ";--pat:" + (cu.pattern_intensity === "soft" ? ".45" : cu.pattern_intensity === "bold" ? "1" : ".8"); };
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
  const MOTIF_PATHS = {
    rings: [["circle", { cx: 17, cy: 26, r: 10 }], ["circle", { cx: 31, cy: 26, r: 10 }]],
    star: [["path", { d: "M24 4l5.6 12.4L43 18l-10 9 2.8 13L24 33.4 12.2 40 15 27 5 18l13.4-1.6z" }]],
    heart: [["path", { d: "M24 42S6 30.5 6 17.8C6 10.6 11.4 6 17.4 6c3 0 5.4 1.5 6.6 3.6C25.2 7.5 27.6 6 30.6 6 36.6 6 42 10.6 42 17.8 42 30.5 24 42 24 42z" }]],
    flower: [["circle", { cx: 24, cy: 13, r: 7 }], ["circle", { cx: 13, cy: 24, r: 7 }], ["circle", { cx: 35, cy: 24, r: 7 }], ["circle", { cx: 24, cy: 35, r: 7 }], ["circle", { cx: 24, cy: 24, r: 5 }]],
    cross: [["path", { d: "M21 4h6v13h13v6H27v21h-6V23H8v-6h13z" }]],
    crown: [["path", { d: "M6 36l-2-20 13 9 7-15 7 15 13-9-2 20zM8 40h32v4H8z" }]],
    leaf: [["path", { d: "M40 6C22 8 10 18 9 36c0 2 1 3 3 3C30 38 40 24 40 6zM13 37C18 26 27 17 37 11c-9 8-16 16-20 27z" }]],
    balloon: [["path", { d: "M24 4a14 16 0 1 1 0 32 14 16 0 0 1 0-32zm-3 33h6l-3 5zM24 42c-3 2 3 3 0 5" }]],
    candle: [["path", { d: "M24 3c4 5 6 8 6 11a6 6 0 1 1-12 0c0-3 2-6 6-11zM17 25h14v19H17z" }]],
    dove: [["path", { d: "M8 34c8 2 14 0 19-5-6 0-10-3-12-8 5 1 9 0 12-3-1-5 2-9 7-10l6-2-3 5c3 2 4 6 3 10-2 9-11 16-22 16-4 0-7-1-10-3z" }]],
  };
  function motifEl(c) {
    if (c.motif === "none" || !MOTIF_PATHS[c.motif]) return null;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 48 48"); svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "inv-motif inv-motif-" + c.motif_pos);
    for (const [tag, attrs] of MOTIF_PATHS[c.motif]) {
      const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      svg.append(n);
    }
    return svg;
  }
  const eventStart = (e) => { const t = Date.parse((e.event_date || "") + "T" + (e.event_time || "12:00") + ":00Z"); return isNaN(t) ? 0 : t; };
  function countdownText(e, now = Date.now()) {
    const diff = eventStart(e) - now;
    if (!diff || diff <= 0) return diff ? "The day is here" : "";
    const d = Math.floor(diff / 864e5), h = Math.floor(diff % 864e5 / 36e5), m = Math.floor(diff % 36e5 / 6e4), sec = Math.floor(diff % 6e4 / 1e3);
    return (d ? d + (d === 1 ? " day " : " days ") : "") + h + " hrs " + m + " mins " + sec + " secs to go";
  }
  function calendarLinks(e) {
    const start = eventStart(e); if (!start) return null;
    const stamp = (t) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const text = e.title || "Invitation", where = [e.venue, e.area].filter(Boolean).join(", ");
    const google = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(text)
      + "&dates=" + stamp(start) + "/" + stamp(start + 3 * 36e5) + "&location=" + encodeURIComponent(where)
      + "&details=" + encodeURIComponent("Invitation: " + (e.slug ? inviteUrl(e.slug) : ""));
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ShowMe Invitations//EN", "BEGIN:VEVENT",
      "UID:" + (e.slug || "invitation") + "@rentals.showmeworld.app", "DTSTAMP:" + stamp(Date.now()),
      "DTSTART:" + stamp(start), "DTEND:" + stamp(start + 3 * 36e5),
      "SUMMARY:" + text.replace(/[\n,;]/g, " "), "LOCATION:" + where.replace(/[\n,;]/g, " "),
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    return { google, ics: "data:text/calendar;charset=utf-8," + encodeURIComponent(ics) };
  }
  function render(e, { heading = "h1", preview = false } = {}) {
    const key = TEMPLATES[e.template] ? e.template : "wedding", t = TEMPLATES[key], c = customOf(e);
    const fact = (label, ...body) => el("div", { class: "inv-fact" }, el("dt", { text: label }), el("dd", {}, ...body));
    const long = (e.title || "").length > 34;
    const photo = e.photo_preview || e.photo_url || "", pstyle = ["arch","circle","fade","gold","duotone","split","polaroid","overlay"].includes(e.photo_style) ? e.photo_style : "arch";
    const motif = motifEl(c);
    const programme = c.show.programme && c.programme.trim() ? c.programme.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30) : [];
    const cal = c.show.calendar ? calendarLinks(e) : null;
    const extras = (c.opening !== "none" || c.music !== "none")
      ? [c.opening !== "none" ? "Opening: " + { seal: "ShowMe Seal", envelope: "envelope", kente: "Kente Curtain", doors: "Golden Doors", arch: "Arch Reveal" }[c.opening] : "",
         c.music !== "none" ? "Music: " + c.music + ", tap to play" : ""].filter(Boolean).join(" · ") : "";
    const greet = GREETINGS[c.greeting_lang];
    const sec = (title, ...kids) => el("section", { class: "inv-sec" }, el("h2", { class: "inv-sec-title", text: title }), ...kids);
    const partsSec = c.show.parts && c.parts.length ? sec("Parts of the celebration", el("ol", { class: "inv-parts" }, ...c.parts.map((part) =>
      el("li", {}, el("strong", { text: part.name }), el("span", { text: [day(part.date), clock(part.time), part.venue].filter(Boolean).join(", ") }),
        part.map && httpsOk(part.map) ? el("a", { href: httpsOk(part.map), target: "_blank", rel: "noopener nofollow", text: "Open the map" }) : null)))) : null;
    const timelineSec = c.show.timeline && c.timeline.length ? sec(key === "funeral" ? "Life and times" : "Our journey", el("ol", { class: "inv-timeline" }, ...c.timeline.map((t) =>
      el("li", {}, t.year ? el("span", { class: "inv-prog-time", text: t.year }) : null, el("span", {}, t.title ? el("strong", { text: t.title + " " }) : null, t.text || ""))))) : null;
    const peopleSec = c.show.people && c.people.length ? sec(key === "corporate" || key === "church" ? "Speakers and hosts" : "Family and hosts", el("ul", { class: "inv-people" }, ...c.people.map((person) =>
      el("li", {}, el("strong", { text: person.name }), person.role ? el("span", { text: person.role }) : null, person.note ? el("span", { text: person.note }) : null))),
      c.sponsor_thanks ? el("p", { class: "inv-lines", text: c.sponsor_thanks }) : null) : (c.sponsor_thanks ? sec("Thank you", el("p", { class: "inv-lines", text: c.sponsor_thanks })) : null);
    const faqSec = c.show.faq && c.faq.length ? sec("Questions guests ask", ...c.faq.map((f) =>
      el("details", { class: "inv-faq" }, el("summary", { text: f.q }), el("p", { text: f.a })))) : null;
    const checklistItems = c.checklist.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30);
    const checklistSec = c.show.checklist && checklistItems.length ? sec(key === "traditional" ? "Items for the ceremony" : "Good to bring", el("ul", { class: "inv-checklist" }, ...checklistItems.map((item) => el("li", { text: item })))) : null;
    const gallery = Array.isArray(e.gallery) ? e.gallery : [];
    const gallerySec = c.show.gallery && gallery.length ? sec("Photo gallery",
      (c.then_caption || c.now_caption) && gallery.length > 1 ? el("p", { class: "inv-then-now", text: "Then: " + (c.then_caption || "") + "  ·  Now: " + (c.now_caption || "") }) : null,
      el("div", { class: "inv-gallery" }, ...gallery.map((g) => el("figure", {}, el("img", { src: g.url, alt: g.caption || "Event photo", loading: "lazy", decoding: "async", "data-lightbox": g.url }), g.caption ? el("figcaption", { text: g.caption }) : null)))) : null;
    const wishes = Array.isArray(e.wishes) ? e.wishes : [];
    const wishesSec = c.wishes_on && c.show.wishes && wishes.length ? sec(key === "funeral" ? "Condolences and tributes" : "Wishes from guests",
      el("ul", { class: "inv-wishes" }, ...wishes.map((w) => el("li", {}, el("p", { text: w.message }), el("strong", { text: w.name }))))) : null;
    const videoId = (() => { if (!c.video_url) return ""; try { const u = new URL(c.video_url);
      if (u.hostname.endsWith("youtu.be")) return "yt:" + u.pathname.slice(1);
      if (u.hostname.includes("youtube")) return "yt:" + (u.searchParams.get("v") || u.pathname.split("/").pop());
      if (u.hostname.includes("vimeo")) return "vm:" + u.pathname.split("/").filter(Boolean).pop(); } catch (_) {} return ""; })();
    const videoSec = c.show.video && videoId ? sec("Watch", el("div", { class: "inv-video" },
      el("button", { class: "inv-btn quiet", type: "button", text: "Tap to load the video", "data-video": videoId }))) : null;
    return el("article", { class: "inv " + classFor(e) + (photo ? " has-photo inv-photo-" + pstyle : ""), style: styleFor(e) },
      c.motif_pos === "corner" ? motif : null,
      photo ? el("figure", { class: "inv-photo" }, el("img", { src: photo, alt: e.photo_alt || "Event photo", loading: "eager", decoding: "async" }), pstyle === "polaroid" ? el("figcaption", { text: e.title || "" }) : null) : null,
      el("div", { class: "inv-face" },
        c.motif_pos === "top" ? motif : null,
        greet ? el("p", { class: "inv-greeting", text: greet[0] + " · " + greet[1] }) : null,
        c.greeting_custom ? el("p", { class: "inv-greeting", text: c.greeting_custom }) : null,
        el("p", { class: "inv-kicker", text: c.kicker || t.kicker }),
        el(heading, { class: "inv-title" + (long ? " is-long" : ""), text: e.title || "Your event title" }),
        c.subtitle ? el("p", { class: "inv-subtitle", text: c.subtitle }) : null,
        el("p", { class: "inv-host" }, el("span", { text: t.host }), e.hosts || "Host names"),
        el("p", { class: "inv-when" }, el("strong", { text: day(e.event_date) || "Event date" }), el("span", { text: clock(e.event_time) || "Start time" })),
        c.countdown && eventStart(e) ? el("p", { class: "inv-countdown", "data-countdown": String(eventStart(e)), role: "timer", text: countdownText(e) }) : null,
        e.message ? el("p", { class: "inv-message", text: e.message }) : null,
        c.save_the_date ? el("p", { class: "inv-mode-note", text: "Save the date. The full invitation and replies open soon." }) : null,
        c.archive_mode ? el("p", { class: "inv-mode-note", text: c.thank_you || "Thank you for celebrating with us. This page stays as a keepsake." }) : null,
        preview && extras ? el("p", { class: "inv-extras-note", text: extras + " for guests" }) : null),
      c.show.story && c.story.trim() ? el("section", { class: "inv-story" }, el("h2", { class: "inv-sec-title", text: key === "funeral" ? "In loving memory" : key === "wedding" || key === "traditional" ? "Our story" : "About the day" }), el("p", { text: c.story })) : null,
      programme.length ? el("section", { class: "inv-programme" }, el("h2", { class: "inv-sec-title", text: "Programme" }),
        el("ol", {}, ...programme.map((line) => { const m = /^(.{1,28}?)\s+-\s+(.+)$/.exec(line) || /^([^:\d]{2,28}):\s+(.+)$/.exec(line);
          return el("li", {}, m ? el("span", { class: "inv-prog-time", text: m[1].trim() }) : null, el("span", { text: m ? m[2].trim() : line })); }))) : null,
      partsSec, timelineSec, peopleSec, checklistSec,
      c.tradition.trim() ? sec(key === "naming" ? "About the naming tradition" : key === "funeral" ? "About the rites" : "About the tradition", el("p", { class: "inv-lines", text: c.tradition })) : null,
      gallerySec, videoSec, wishesSec, faqSec,
      c.highlight_roll.trim() ? sec("With honour", el("p", { class: "inv-lines", text: c.highlight_roll })) : null,
      el("dl", { class: "inv-facts" },
        c.show.venue ? fact("Venue", el("strong", { text: e.venue || "Venue" }), el("span", { text: e.area || "Area" }), el("a", { href: mapUrl(e), target: "_blank", rel: "noopener nofollow", text: "Open the map" })) : null,
        c.show.dress && e.dress_code ? fact("Dress code", el("span", { text: e.dress_code })) : null,
        (c.colours_text || c.colours.length) ? fact("Colours of the day",
          c.colours.length ? el("span", { class: "inv-swatches" }, ...c.colours.map((hex) => el("span", { class: "inv-swatch-dot", style: "background:" + hex, title: hex.toUpperCase() }))) : null,
          c.colours_text ? el("span", { text: c.colours_text }) : null) : null,
        c.show.gifts && e.gift_note ? fact(t.gifts || "Gifts", el("span", { class: "inv-lines", text: e.gift_note })) : null,
        c.show.livestream && c.livestream ? fact("Livestream", el("span", { text: "Family and friends abroad can watch live." }), el("a", { href: c.livestream, target: "_blank", rel: "noopener nofollow", text: "Watch the livestream" })) : null,
        c.show.hashtag && c.hashtag ? fact("Hashtag", el("span", { class: "inv-hashtag", text: c.hashtag.startsWith("#") ? c.hashtag : "#" + c.hashtag })) : null,
        cal ? fact("Calendar", el("a", { href: cal.google, target: "_blank", rel: "noopener", text: "Add to Google Calendar" }), el("a", { href: cal.ics, download: "invitation.ics", text: "Add to Apple or Outlook" })) : null,
        c.show.confirm && e.rsvp_deadline ? fact("Confirm by", el("span", { text: day(e.rsvp_deadline) })) : null,
        c.parking ? fact("Parking", el("span", { text: c.parking })) : null,
        c.kids ? fact("Children", el("span", { text: c.kids })) : null,
        c.rooms ? fact("Rooms", el("span", { text: c.rooms })) : null,
        c.show.contrib && c.contrib_on ? fact({ gift: "MoMo gift", nsawa: "Nsawa", offering: "Offering" }[c.contrib_label], el("span", { text: e.contrib_total ? "Received so far: GH₵" + Number(e.contrib_total.total).toLocaleString("en-GH") + " from " + e.contrib_total.n + " people. Thank you." : "You can pledge below. The host confirms each gift." })) : null),
      c.motif_pos === "bottom" ? el("div", { class: "inv-motif-foot" }, motif) : null);
  }

  /* Guest extras: opening cover and tap-to-play music. Nothing plays or moves on its own;
     reduced-motion guests skip the cover entirely and go straight to the invitation. */
  const reducedMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; } };
  function openingCover(e, onOpen) {
    const c = customOf(e);
    if (c.opening === "none" || reducedMotion()) return null;
    const key = TEMPLATES[e.template] ? e.template : "wedding";
    const open = el("button", { class: "inv-btn inv-open-btn", type: "button", text: "Tap to open" });
    /* Reply choices belong after the reveal, never on the cover itself. */
    const skip = el("button", { class: "inv-open-skip", type: "button", text: "Skip the opening", onclick: () => finish(true) });
    const guestName = e.guest && e.guest.name ? e.guest.name : "";
    const cover = el("div", { class: "inv-cover inv-cover-" + c.opening + " " + classFor(e), style: styleFor(e), role: "dialog", "aria-label": "Invitation cover" },
      el("div", { class: "inv-cover-panel inv-cover-left", "aria-hidden": "true" }),
      el("div", { class: "inv-cover-panel inv-cover-right", "aria-hidden": "true" }),
      el("div", { class: "inv-cover-light", "aria-hidden": "true" }),
      el("div", { class: "inv-cover-in" },
        el("p", { class: "inv-kicker", text: "You are invited" }),
        guestName ? el("p", { class: "inv-cover-guest", text: guestName }) : null,
        el("p", { class: "inv-cover-title", text: e.title || "You are invited" }),
        el("p", { class: "inv-cover-when", text: [day(e.event_date), clock(e.event_time)].filter(Boolean).join(", ") }),
        el("div", { class: "inv-seal", "aria-hidden": "true", text: "S" }),
        open, skip));
    let finished = false, opened = false; const timers = [];
    const complete = () => { if (opened) return; opened = true; if (onOpen) onOpen(); };
    const finish = (instant) => {
      if (instant) { timers.forEach(clearTimeout); document.body.classList.remove("inv-cinematic-reveal"); cover.remove(); complete(); return; }
      if (finished) return; finished = true;
      /* Slow cinematic reveal: seal glow and names settle, light blooms,
         panels part, then the invitation card rises underneath. The reply
         choices are released only when this completes and the cover is gone. */
      cover.classList.add("is-opening");
      document.body.classList.add("inv-cinematic-reveal");
      timers.push(setTimeout(() => cover.classList.add("is-open"), 1050));
      timers.push(setTimeout(() => { cover.remove(); complete(); }, 3900));
      timers.push(setTimeout(() => document.body.classList.remove("inv-cinematic-reveal"), 5200));
    };
    open.addEventListener("click", () => finish(false));
    return cover;
  }
  /* Built-in music is generated on the phone with WebAudio: no file to download, nothing
     copyrighted, and it only starts after the guest taps. A host link plays their own file. */
  const MUSIC_NOTES = {
    highlife: { step: 300, wave: "triangle", notes: [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33], bass: [130.81, 196, 146.83, 196] },
    gospel: { step: 620, wave: "sine", notes: [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 329.63], bass: [130.81, 98, 110, 98] },
    solemn: { step: 900, wave: "sine", notes: [220, 261.63, 329.63, 261.63, 246.94, 220], bass: [110, 87.31, 98] },
    celebration: { step: 260, wave: "square", notes: [659.25, 783.99, 1046.5, 783.99, 880, 1046.5, 1174.66, 1046.5], bass: [164.81, 246.94, 220, 246.94] },
  };
  function musicButton(e) {
    const c = customOf(e);
    if (c.music === "none") return null;
    const label = { highlife: "highlife", gospel: "gospel", solemn: "solemn", celebration: "celebration", custom: "music" }[c.music];
    const btn = el("button", { class: "inv-music-btn", type: "button", "aria-pressed": "false", text: "Play " + label + " music" });
    let ctx = null, timer = 0, audio = null, playing = false;
    const stop = () => { playing = false; clearInterval(timer); if (audio) { audio.pause(); } if (ctx) ctx.suspend();
      btn.textContent = "Play " + label + " music"; btn.setAttribute("aria-pressed", "false"); };
    btn.addEventListener("click", async () => {
      if (playing) return stop();
      try {
        if (c.music === "custom") {
          if (!audio) { audio = new Audio(c.music_url); audio.preload = "none"; audio.loop = true; }
          await audio.play();
        } else {
          const spec = MUSIC_NOTES[c.music];
          ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
          await ctx.resume();
          let i = 0;
          const tone = (freq, at, dur, gain, wave) => { const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = wave; o.frequency.value = freq; g.gain.setValueAtTime(0, at);
            g.gain.linearRampToValueAtTime(gain, at + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
            o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + dur + 0.05); };
          const tick = () => { const at = ctx.currentTime + 0.05;
            tone(spec.notes[i % spec.notes.length], at, spec.step / 1000 * 1.6, 0.08, spec.wave);
            if (i % 2 === 0) tone(spec.bass[(i / 2) % spec.bass.length], at, spec.step / 1000 * 3, 0.05, "sine");
            i++; };
          tick(); timer = setInterval(tick, spec.step);
        }
        playing = true; btn.textContent = "Pause music"; btn.setAttribute("aria-pressed", "true");
      } catch (_) { btn.textContent = "Music could not play on this phone"; }
    });
    return btn;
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
    const summary = form.querySelector(".iv-error-summary");
    if (input) {
      let node = input.parentElement;
      while (node && node !== form) { if (node.tagName === "DETAILS") node.open = true; node = node.parentElement; }
      if (note) { note.textContent = error.message; note.hidden = false; }
      input.setAttribute("aria-invalid", "true");
      const label = form.querySelector('label[for="' + input.id + '"]');
      const text = "Please fix one thing: " + (label ? label.textContent.replace(/\s*\(optional\)\s*$/, "") + ". " : "") + error.message;
      if (summary) { summary.textContent = text; summary.hidden = false; }
      say.textContent = summary ? "" : text;
      input.scrollIntoView({ block: "center", behavior: "smooth" });
      setTimeout(() => input.focus({ preventScroll: true }), 60);
    } else {
      if (summary) { summary.textContent = error.message; summary.hidden = false; }
      say.textContent = summary ? "" : error.message;
    }
  }
  function clearFaults(form) { form.querySelectorAll(".err").forEach((p) => { p.hidden = true; }); form.querySelectorAll("[aria-invalid]").forEach((i) => i.removeAttribute("aria-invalid"));
    const summary = form.querySelector(".iv-error-summary"); if (summary) { summary.hidden = true; summary.textContent = ""; } }

  /* Two ways in, both by email code. Individuals planning their own event register with full
     name, WhatsApp and email. Approved vendors use the same code as the listing editor.
     onReady runs after a good code. The server decides what each access can open. */
  function unlock(box, onReady, note = "") {
    let who = null, mode = "individual";
    const say = el("p", { class: "say", role: "status", text: note });
    const name = el("input", { type: "text", autocomplete: "name", maxlength: 80, required: true });
    const phone = el("input", { type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 24, placeholder: "024 000 0000", required: true });
    const email = el("input", { type: "email", inputmode: "email", autocomplete: "email", maxlength: 160, required: true });
    const trap = el("input", { name: "website", tabindex: "-1", autocomplete: "off", "aria-hidden": "true" });
    const code = el("input", { inputmode: "numeric", autocomplete: "one-time-code", maxlength: 6, pattern: "[0-9]{6}", required: true });
    const send = el("button", { class: "btn btn-wa", type: "submit", text: "Email my code" }), open = el("button", { class: "btn btn-wa", type: "submit", text: "Unlock" });
    const nameField = field("full_name", "Your full name", name, "First and last name. This is your personal account, not a business listing.");
    const emailHint = el("p", { class: "hint", id: "f-email-h", text: "We email your 6 digit unlock code here. Use the same details each time and your events will be waiting." });
    const second = el("form", { class: "iv-form", hidden: true, novalidate: true }, field("code", "6 digit code", code, "Check your email, and the spam folder. It works for 15 minutes."), open);
    const first = el("form", { class: "iv-form", novalidate: true }, nameField, field("whatsapp", "WhatsApp number", phone),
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
    first.addEventListener("submit", (e) => { e.preventDefault(); clearFaults(first);
      const individual = mode === "individual";
      const missing = individual && name.value.trim().split(/\s+/).filter(Boolean).length < 2 ? ["full_name", "Please add your full name, first and last name."]
        : !phone.value.trim() ? ["whatsapp", "Please add your WhatsApp number."]
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? ["email", "Please add a valid email address. Your code is emailed there."] : null;
      if (missing) return fault(first, { field: missing[0], message: missing[1] }, say);
      busy(send, "Sending", async () => {
      who = individual ? { full_name: name.value, whatsapp: phone.value, email: email.value, website: trap.value }
                       : { whatsapp: phone.value, email: email.value };
      try { const j = await api(individual ? "invite/register" : "vendor-edit/request", { method: "POST", body: who });
        say.textContent = j.message; second.hidden = false; send.classList.replace("btn-wa", "btn-ghost"); code.focus(); }
      catch (x) { fault(first, x, say); }
    }); });
    second.addEventListener("submit", (e) => { e.preventDefault(); clearFaults(second);
      if (!/^[0-9]{6}$/.test(code.value.trim())) return fault(second, { field: "code", message: "Please type the 6 digit code from your email." }, say);
      busy(open, "Checking", async () => {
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
    let keptDesign = null;
    if (!event) { try { const kept = JSON.parse(localStorage.getItem("showme-invite-design")); if (kept && DESIGNS[kept.template]) { keptDesign = kept; v = { ...v, ...kept }; } } catch (_) {} }
    if (!DESIGNS[v.template]) v = { ...v, template: "wedding" };
    const startDesign = designOf(v), startColors = colorsOf(v);
    const text = (k, max, extra = {}) => { const i = el("input", { type: "text", maxlength: max, autocomplete: "off", ...extra }); i.value = v[k] || ""; return i; };
    const area = (k, max, rows, placeholder) => { const i = el("textarea", { maxlength: max, rows, placeholder }); i.value = v[k] || ""; return i; };

    // Category, design and colours.
    const pick = el("fieldset", { class: "iv-pick" }, el("legend", { text: "Category" }), ...Object.entries(TEMPLATES).map(([k, t]) => {
      const r = el("input", { type: "radio", name: "template", value: k }); r.checked = v.template === k;
      return el("label", { class: "iv-swatch " + classFor({ template: k }), style: styleFor({ template: k }) }, r, el("span", { text: t.name }));
    }));
    const designBox = el("div", { class: "iv-designs" });
    const designPick = el("fieldset", { class: "iv-design-pick" }, el("legend", { text: "Design" }), designBox);
    const colorInputs = {};
    const colorRow = el("div", { class: "iv-colors" }, ...[["color_primary", "Primary", "Background"], ["color_secondary", "Secondary", "Text"], ["color_accent", "Accent", "Highlights and buttons"]].map(([k, label, hint]) => {
      const input = el("input", { type: "color", name: k, id: "f-" + k }); input.value = startColors[k]; colorInputs[k] = input;
      const hex = el("span", { class: "iv-hex", text: startColors[k].toUpperCase() }); input.addEventListener("input", () => { hex.textContent = input.value.toUpperCase(); });
      return el("div", { class: "iv-color" }, el("label", { for: "f-" + k, text: label }), el("span", { class: "hint", text: hint }), el("span", { class: "iv-color-in" }, input, hex), el("p", { class: "err", id: "f-" + k + "-e", hidden: true }));
    }));
    const paletteBox = el("div", { class: "iv-palettes" });
    const setColors = (c) => { for (const k in colorInputs) { colorInputs[k].value = c[k]; colorInputs[k].dispatchEvent(new Event("input", { bubbles: true })); } };
    const resetColors = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Use the design colours", onclick: () => setColors(designOf(read()).colors) });
    const colorPick = el("fieldset", { class: "iv-color-pick" }, el("legend", { text: "Colours" }),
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
    /* Customisation controls, grouped so the builder stays calm on a phone.
       Field names carry a cu_ prefix; read() folds them into one custom object. */
    const cu = customOf(v);
    const cuText = (k, max, extra = {}) => { const i = el("input", { type: "text", maxlength: max, autocomplete: "off", ...extra }); i.value = cu[k] || ""; return i; };
    const cuArea = (k, max, rows, placeholder) => { const i = el("textarea", { maxlength: max, rows, placeholder }); i.value = cu[k] || ""; return i; };
    const cuSelect = (k, options) => { const i = el("select", {}, ...options.map(([val, label]) => el("option", { value: val, text: label }))); i.value = cu[k]; return i; };
    const cuRange = (k, lo, hi) => { const i = el("input", { type: "range", min: lo, max: hi, step: 1 }); i.value = cu[k]; return i; };
    const cuCheck = (name, label, on) => { const i = el("input", { type: "checkbox", name }); i.checked = on;
      return el("label", { class: "iv-check iv-check-sm" }, i, el("span", { text: label })); };
    const group = (title, open, id, ...kids) => el("details", { class: "iv-group", id: "iv-sec-" + id, open: open || undefined },
      el("summary", { text: title }), el("div", { class: "iv-group-in" }, ...kids));
    const lookGroup = group("Look and layout", false, "look",
      field("cu_font", "Heading font", cuSelect("font", [["", "Design font"], ["bodoni", "Bodoni, elegant serif"], ["young", "Young Serif, warm"], ["gilda", "Gilda, classic serif"], ["marcellus", "Marcellus, formal"], ["bricolage", "Bricolage, bold modern"], ["inter", "Inter, clean"], ["anton", "Anton, poster bold"], ["script", "Script, handwritten"], ["georgia", "Georgia, book serif"]])),
      field("cu_heading_size", "Heading size", cuSelect("heading_size", [["sm", "Small"], ["md", "Medium"], ["lg", "Large"], ["xl", "Extra large"]])),
      field("cu_align", "Text alignment", cuSelect("align", [["", "Design alignment"], ["left", "Left"], ["center", "Centre"], ["right", "Right"]])),
      field("cu_layout", "Layout", cuSelect("layout", [["", "Design layout"], ["center", "Centred"], ["left", "Left aligned"], ["frame", "Framed"], ["arch", "Arch"]])),
      field("cu_pattern", "Pattern", cuSelect("pattern", [["", "Design pattern"], ["plain", "Plain band"], ["kente", "Kente"], ["adinkra", "Adinkra rings"], ["mudcloth", "Mudcloth"], ["chevron", "Chevron"], ["waves", "Waves"], ["palm", "Palm"], ["stars", "Stars"], ["floral", "Floral"], ["lace", "Lace"], ["diamond", "Diamond"], ["dots", "Ankara dots"], ["stripes", "Stripes"], ["grid", "Grid"], ["deco", "Deco fans"], ["sunburst", "Sunburst"]])),
      field("cu_pattern_intensity", "Pattern strength", cuSelect("pattern_intensity", [["soft", "Soft"], ["normal", "Normal"], ["bold", "Bold"]])),
      field("cu_frame", "Border and frame", cuSelect("frame", [["design", "Design frame"], ["none", "No frame"], ["thin", "Thin line"], ["double", "Double line"], ["gold", "Gold frame"], ["corners", "Corner marks"]])),
      field("cu_corners", "Corners", cuSelect("corners", [["design", "Design corners"], ["sharp", "Sharp"], ["round", "Rounded"], ["arch", "Arch top"]])),
      field("cu_density", "Spacing", cuSelect("density", [["compact", "Compact"], ["normal", "Normal"], ["airy", "Airy"]])),
      field("cu_motif", "Motif", cuSelect("motif", [["none", "No motif"], ["rings", "Rings"], ["dove", "Dove"], ["star", "Star"], ["heart", "Heart"], ["flower", "Flower"], ["cross", "Cross"], ["crown", "Crown"], ["leaf", "Leaf"], ["balloon", "Balloon"], ["candle", "Candle"]])),
      field("cu_motif_pos", "Motif position", cuSelect("motif_pos", [["top", "Above the title"], ["corner", "Top corner"], ["bottom", "At the foot"]])));
    const photoGroup = group("Photo (optional)", false, "photo", photoImg, (() => { const f = field("photo", "Invitation photo (optional)", photoInput); f.classList.add("iv-photo-pick"); return f; })(), photoNote,
      el("p", { class: "hint", text: "Photo style. Tap one and watch the preview blend it into the design." }), styleBox,
      field("cu_photo_x", "Photo position, left to right", cuRange("photo_x", 0, 100)),
      field("cu_photo_y", "Photo position, top to bottom", cuRange("photo_y", 0, 100)),
      field("cu_photo_zoom", "Photo zoom", cuRange("photo_zoom", 100, 250)),
      field("cu_photo_filter", "Photo filter", cuSelect("photo_filter", [["none", "No filter"], ["warm", "Warm"], ["bw", "Black and white"], ["bright", "Bright"], ["soft", "Soft"]])),
      photoRemove);
    const swatchInputs = [0, 1, 2, 3].map((i) => { const input = el("input", { type: "color", name: "cu_colour" + i, "aria-label": "Colour of the day " + (i + 1) });
      input.value = cu.colours[i] || [startColors.color_accent, startColors.color_primary, startColors.color_secondary, "#d9b45b"][i]; return input; });
    const extrasGroup = group("Guest extras", false, "extras",
      cuCheck("cu_countdown", "Show the countdown to the day", cu.countdown),
      field("cu_opening", "Opening animation", cuSelect("opening", [["none", "None, straight to the invitation"], ["seal", "ShowMe Seal"], ["kente", "Kente Curtain"], ["doors", "Golden Doors"], ["arch", "Arch Reveal"], ["envelope", "Envelope"]]),
        "Guests tap to open. The reply stays one tap away, and guests who prefer reduced motion skip it."),
      field("cu_music", "Music", cuSelect("music", [["none", "No music"], ["highlife", "Highlife, built in"], ["gospel", "Gospel, built in"], ["solemn", "Solemn, built in"], ["celebration", "Celebration, built in"], ["custom", "My own music link"]]),
        "Music only plays after a guest taps. Built-in music downloads nothing."),
      field("cu_music_url", "Your music link (only for my own music)", (() => { const i = el("input", { type: "url", inputmode: "url", maxlength: 500, placeholder: "Paste the https link here" }); i.value = cu.music_url || ""; return i; })(),
        "A direct https link to an audio file you have the right to share."),
      field("cu_livestream", "Livestream link (optional)", (() => { const i = el("input", { type: "url", inputmode: "url", maxlength: 500, placeholder: "Paste the https link here" }); i.value = cu.livestream || ""; return i; })(),
        "For family abroad. YouTube, Facebook or Zoom link."),
      field("cu_colours_text", "Colours of the day (optional)", cuText("colours_text", 160, { placeholder: "Emerald, gold and ivory" })),
      cuCheck("cu_colours_on", "Show colour swatches", cu.colours.length > 0),
      el("div", { class: "field f-cu_colours" }, el("span", { class: "iv-label", text: "Swatches" }), el("div", { class: "iv-swatches" }, ...swatchInputs)),
      field("cu_hashtag", "Hashtag (optional)", cuText("hashtag", 60, { placeholder: "#AkosuaWedsDaniel" })),
      el("div", { class: "field f-cu_show" }, el("span", { class: "iv-label", text: "Sections guests see" }),
        el("div", { class: "iv-checks" }, ...[["venue", "Venue and map"], ["dress", "Dress code"], ["gifts", "Gifts and MoMo"], ["programme", "Programme"], ["story", "Story"], ["livestream", "Livestream"], ["hashtag", "Hashtag"], ["calendar", "Add to calendar"], ["confirm", "Confirm by date"]]
          .map(([k, label]) => cuCheck("cu_show_" + k, label, cu.show[k])))));
    const wordsGroup = group("Words and details", true, "words",
      field("title", "Event title", text("title", 90, { placeholder: "Akosua & Daniel", required: true }), "For a wedding, the couple. For a funeral, the name of the deceased. For a naming, the baby."),
      field("cu_kicker", "Opening line (optional)", cuText("kicker", 90), "Leave empty for the usual line for this category."),
      field("cu_subtitle", "Subtitle (optional)", cuText("subtitle", 120, { placeholder: "Together with their families" })),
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
      field("cu_story", "Story or family note (optional)", cuArea("story", 900, 4, "How you met, a tribute, or a note from the family")),
      field("cu_programme", "Programme, one item per line (optional)", cuArea("programme", 1200, 6, "9:00 am - Opening prayer\n10:00 am - Ceremony\n12:00 pm - Reception"),
        "Write the time, a dash, then the item. Funeral, naming, church and multi-part days can list each part."));
    const lines = (arr, fmt) => (arr || []).map(fmt).join("\n");
    const parityGroup = group("Parts, story and people", false, "parts",
      el("p", { class: "hint", text: "Multi-day wedding, funeral service and burial, corporate sessions or church days: add up to 6 parts and guests confirm each part." }),
      field("cu_parts_text", "Event parts, one per line (optional)", (() => { const i = el("textarea", { maxlength: 2400, rows: 4, placeholder: "Traditional ceremony | 2027-08-13 | 10:00 | Family house, Osu\nReception | 2027-08-14 | 13:00 | The Garden Hall" }); i.value = lines(cu.parts, (x) => [x.name, x.date, x.time, x.venue, x.map].filter(Boolean).join(" | ")); return i; })(),
        "Name, date, time, venue and map link, separated by |. Up to 6 parts."),
      field("cu_timeline_text", "Story timeline, one per line (optional)", (() => { const i = el("textarea", { maxlength: 2400, rows: 4, placeholder: "2021 | We met | At a naming ceremony in Osu" }); i.value = lines(cu.timeline, (x) => [x.year, x.title, x.text].filter(Boolean).join(" | ")); return i; })(), "Year, title, short text. Up to 8."),
      field("cu_people_text", "Speakers, hosts or sponsors, one per line (optional)", (() => { const i = el("textarea", { maxlength: 2400, rows: 4, placeholder: "Rev. Example | Officiant |\nExample Ltd | Sponsor | Thank you" }); i.value = lines(cu.people, (x) => [x.name, x.role, x.note].filter(Boolean).join(" | ")); return i; })(), "Name, role, note. Up to 12."),
      field("cu_faq_text", "Guest questions, one per line (optional)", (() => { const i = el("textarea", { maxlength: 3000, rows: 4, placeholder: "Where do I park? | Inside the gate, ushers will guide you." }); i.value = lines(cu.faq, (x) => [x.q, x.a].filter(Boolean).join(" | ")); return i; })(), "Question | answer. Up to 8."),
      field("cu_checklist", "Checklist, one item per line (optional)", cuArea("checklist", 900, 4, "Engagement items, or what guests should bring")),
      field("cu_tradition", "Tradition explainer (optional)", cuArea("tradition", 900, 3, "For naming: the eighth day, Din To, and what family will do. For funeral: the rites in order.")),
      field("cu_highlight_roll", "Guest highlight roll (optional)", cuArea("highlight_roll", 600, 3, "Names of elders, parents or special guests to honour")),
      field("cu_sponsor_thanks", "Sponsor or family thank-you (optional)", cuArea("sponsor_thanks", 400, 2)));
    const guestGroup = group("Wishes, gallery, gifts and modes", false, "wishes",
      cuCheck("cu_wishes_on", "Wishes wall on (you approve each wish first)", cu.wishes_on),
      cuCheck("cu_guest_photos_on", "Guests can upload photos (you approve each one first)", cu.guest_photos_on),
      el("p", { class: "hint", text: "Your own gallery photos, up to 20, are added from the guest list page after you save. Captions and then-and-now labels live there too." }),
      field("cu_then_caption", "Then caption (optional)", cuText("then_caption", 80, { placeholder: "2017, when we met" })),
      field("cu_now_caption", "Now caption (optional)", cuText("now_caption", 80, { placeholder: "2027, our wedding" })),
      field("cu_video_url", "Video link, YouTube or Vimeo (optional)", (() => { const i = el("input", { type: "url", inputmode: "url", maxlength: 500, placeholder: "https://www.youtube.com/watch?v=..." }); i.value = cu.video_url || ""; return i; })(), "Guests tap to load it, so it uses no data until they choose."),
      cuCheck("cu_contrib_on", "MoMo contribution pledges on", cu.contrib_on),
      field("cu_contrib_label", "Contribution label", cuSelect("contrib_label", [["gift", "MoMo gift"], ["nsawa", "Nsawa (funeral)"], ["offering", "Offering (church)"]])),
      cuCheck("cu_contrib_public_total", "Show the received total to guests (amounts stay private otherwise)", cu.contrib_public_total),
      cuCheck("cu_survey_on", "Post-event survey on (3 questions)", cu.survey_on),
      cuCheck("cu_save_the_date", "Save-the-date mode (replies hidden until you turn this off)", cu.save_the_date),
      cuCheck("cu_archive_mode", "Archive keepsake mode after the event (replies closed, gallery and wishes stay)", cu.archive_mode),
      field("cu_thank_you", "Thank-you message for archive mode (optional)", cuArea("thank_you", 500, 2)),
      cuCheck("cu_large_text", "Large text by default, kind to elders", cu.large_text),
      field("cu_greeting_lang", "Second-language greeting", cuSelect("greeting_lang", [["none", "None"], ["twi", "Twi: Akwaaba"], ["ga", "Ga: Bawo"], ["ewe", "Ewe: Woezor"]])),
      field("cu_greeting_custom", "Your own second-language line (optional)", cuText("greeting_custom", 160)),
      field("cu_parking", "Parking note (optional)", cuText("parking", 300)),
      field("cu_kids", "Children programme (optional)", cuText("kids", 300)),
      field("cu_rooms", "Breakout or room notes (optional)", cuText("rooms", 300)),
      field("cu_birth_date", "Baby birth date for naming helper (optional)", (() => { const i = el("input", { type: "date" }); i.value = cu.birth_date || ""; return i; })(), "We show the eighth day on your guest list page."),
      cuCheck("cu_white_label", "White label: hide the ShowMe and business footer", cu.white_label),
      field("custom_slug", "Your link name (optional)", (() => { const i = el("input", { type: "text", maxlength: 60, autocomplete: "off", placeholder: "akosua-and-daniel" }); i.value = v.slug || ""; return i; })(), "6 to 60 small letters, numbers or dashes. If it is taken we will tell you. Changing it breaks old links."),
      field("cu_custom_domain", "Custom domain request (optional)", cuText("custom_domain", 120, { placeholder: "invites.example.com" }), "Recorded for setup. A custom domain is not instant: we confirm DNS steps with you before it can go live."));
    const brand = el("input", { type: "checkbox", name: "show_vendor" }); brand.checked = !!v.show_vendor;
    const button = el("button", { class: "btn btn-wa iv-create-btn", type: "submit", text: submit }), say = el("p", { class: "say", role: "status" }), stage = el("div", { class: "iv-stage" });
    const summary = el("p", { class: "iv-error-summary", role: "alert", hidden: true });
    const draftNote = el("p", { class: "iv-draft-note hint", role: "status", hidden: true });
    const clearDraft = el("button", { class: "btn btn-ghost btn-sm iv-clear-draft", type: "button", text: "Clear saved draft", hidden: true });
    const previewToggle = el("button", { class: "btn btn-ghost iv-preview-toggle", type: "button", "aria-expanded": "false", text: "Preview" });
    const jumpNav = el("nav", { class: "iv-jumpnav", "aria-label": "Invitation builder sections" },
      ...[["design", "Design"], ["words", "Words"], ["parts", "Parts"], ["wishes", "Wishes"], ["look", "Look"], ["photo", "Photo"], ["extras", "Extras"]].map(([id, label]) =>
        el("button", { class: "iv-jump-link", type: "button", text: label, onclick: () => {
          const sec = form.querySelector("#iv-sec-" + id); if (!sec) return; sec.open = true;
          sec.scrollIntoView({ block: "start", behavior: "smooth" }); } })));
    const side = el("div", { class: "iv-side" }, el("p", { class: "iv-label", text: "Preview" }), stage);
    previewToggle.addEventListener("click", () => { const open = side.classList.toggle("is-open");
      previewToggle.textContent = open ? "Close preview" : "Preview"; previewToggle.setAttribute("aria-expanded", open ? "true" : "false"); });
    const form = el("form", { class: "iv-builder", novalidate: true, "data-clarity-mask": "True" },
      jumpNav,
      el("div", { class: "iv-fields" },
        group("Category, design and colours", true, "design", pick, designPick, colorPick),
        wordsGroup, parityGroup, guestGroup, lookGroup, photoGroup, extrasGroup,
        isVendor ? el("label", { class: "iv-check" }, brand, el("span", { text: "Show " + ((owner && owner.name) || (vendor && vendor.business_name) || "my business name") + " at the foot of the invitation" })) : null),
      side,
      el("div", { class: "iv-save" }, summary, say, draftNote,
        el("div", { class: "iv-save-row" }, previewToggle, button, clearDraft)));
    const read = () => {
      const d = Object.fromEntries(new FormData(form));
      const custom = { show: {} };
      for (const k of Object.keys(d)) if (k.startsWith("cu_")) { const key = k.slice(3);
        if (key.startsWith("show_")) custom.show[key.slice(5)] = true;
        else if (key === "countdown") custom.countdown = true;
        else if (key.startsWith("colour")) { /* folded below */ }
        else custom[key] = d[k];
        delete d[k]; }
      if (!custom.countdown) custom.countdown = false;
      for (const k of CUSTOM_BOOL) custom[k] = !!(form.elements["cu_" + k] && form.elements["cu_" + k].checked);
      const parseLines = (name, fields, cap) => String((form.elements[name] || {}).value || "").split("\n").map((line) => line.trim()).filter(Boolean).slice(0, cap)
        .map((line) => { const cells = line.split("|").map((x) => x.trim()); const row = {}; fields.forEach((f, i) => { row[f] = cells[i] || ""; }); return row; });
      custom.parts = parseLines("cu_parts_text", ["name", "date", "time", "venue", "map"], 6);
      custom.timeline = parseLines("cu_timeline_text", ["year", "title", "text"], 8);
      custom.people = parseLines("cu_people_text", ["name", "role", "note"], 12);
      custom.faq = parseLines("cu_faq_text", ["q", "a"], 8);
      for (const n of ["cu_parts_text", "cu_timeline_text", "cu_people_text", "cu_faq_text"]) delete d[n];
      for (const k of CUSTOM_SHOW) if (!(k in custom.show)) custom.show[k] = false;
      const coloursOn = form.elements.cu_colours_on && form.elements.cu_colours_on.checked;
      custom.colours = coloursOn ? swatchInputs.map((i) => i.value) : [];
      for (const k of ["photo_x", "photo_y", "photo_zoom"]) custom[k] = Number(custom[k]);
      delete d.photo; d.custom = customOf({ custom });
      d.show_vendor = isVendor && brand.checked; d.rsvp_open = event ? !!event.rsvp_open : true;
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
    const draw = () => { stage.replaceChildren(render(read(), { heading: "h3", preview: true })); drawPalettes(); };
    pick.addEventListener("change", () => { const d = DESIGNS[form.elements.template.value][0]; drawDesigns(d.id); setColors(d.colors); });
    designBox.addEventListener("change", () => { setColors(designOf(read()).colors); });
    form.addEventListener("input", draw);
    drawDesigns(startDesign.id); draw();
    /* Draft autosave for a new invitation: typed work survives a reload or a
       flat battery. It clears itself once the invitation is created. */
    const DRAFT_KEY = "showme-invite-draft";
    if (!event) {
      const collect = () => { const fields = {};
        form.querySelectorAll("input, select, textarea").forEach((i) => { if (!i.name || i.type === "file") return;
          if (i.type === "radio") { if (i.checked) fields[i.name] = { v: i.value }; }
          else if (i.type === "checkbox") fields[i.name] = { c: i.checked };
          else fields[i.name] = { v: i.value }; });
        return fields; };
      let draftTimer = 0;
      const saveDraft = () => { clearTimeout(draftTimer); draftTimer = setTimeout(() => {
        try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ fields: collect(), at: Date.now() })); } catch (_) {}
        draftNote.textContent = "Draft saved on this device."; draftNote.hidden = false; clearDraft.hidden = false; }, 400); };
      form.addEventListener("input", saveDraft); form.addEventListener("change", saveDraft);
      clearDraft.addEventListener("click", () => { try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
        draftNote.textContent = "Saved draft cleared. What is on screen stays until you leave."; clearDraft.hidden = true; });
      try {
        const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
        if (draft && draft.fields && Object.keys(draft.fields).length) {
          const apply = (name) => { const saved = draft.fields[name]; if (!saved) return;
            form.querySelectorAll('[name="' + name + '"]').forEach((i) => {
              if (i.type === "radio") i.checked = i.value === saved.v;
              else if (i.type === "checkbox") i.checked = !!saved.c;
              else if (i.tagName === "SELECT") { if ([...i.options].some((o) => o.value === saved.v)) i.value = saved.v; }
              else i.value = saved.v ?? ""; }); };
          apply("template"); drawDesigns((draft.fields.design || {}).v || startDesign.id);
          Object.keys(draft.fields).forEach((name) => { if (name !== "template" && name !== "design") apply(name); });
          if (keptDesign) { form.elements.template.value = keptDesign.template;
            form.querySelector('input[name=template]:checked').dispatchEvent(new Event("change", { bubbles: true }));
            if (form.elements.design) form.elements.design.value = keptDesign.design;
            setColors(keptDesign); }
          draw();
          draftNote.textContent = "Your saved draft is back. Keep going, or clear it below.";
          draftNote.hidden = false; clearDraft.hidden = false;
        }
      } catch (_) {}
    }
    form.addEventListener("submit", (e) => { e.preventDefault(); clearFaults(form);
      const need = [["title", "Please add the event title."], ["hosts", "Please add the host names."],
        ["event_date", "Please choose the event date."], ["event_time", "Please choose the start time."],
        ["venue", "Please add the venue."], ["area", "Please add the area, like East Legon, Accra."]]
        .find(([name]) => !String((form.elements[name] || {}).value || "").trim());
      if (need) return fault(form, { field: need[0], message: need[1] }, say);
      if (form.elements.rsvp_deadline.value && form.elements.rsvp_deadline.value > form.elements.event_date.value)
        return fault(form, { field: "rsvp_deadline", message: "The confirm-by date must be on or before the event date." }, say);
      busy(button, "Saving", async () => {
      try { say.textContent = ""; await onSave(read(), say);
        if (!event) { try { localStorage.removeItem("showme-invite-draft"); localStorage.removeItem("showme-invite-design"); } catch (_) {} }
      } catch (x) { if (x.status === 401) throw x; fault(form, x, say); }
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
  return { TEMPLATES, DESIGNS, CUSTOM_ENUMS, CUSTOM_SHOW, GREETINGS, customOf, countdownText, openingCover, musicButton, PHOTO_STYLES: ["arch","circle","fade","gold","duotone","split","polaroid","overlay"], PALETTES, DECLINE_REASONS, designOf, colorsOf, classFor, styleFor, mini, el, day, clock, mapUrl, vendorSlug, inviteUrl, render, access, api, busy, field, fault, clearFaults, unlock, eventForm, copy, shareText, wa };
})();
