/* Event Day Simulator. Two parts in one file, no library, no outside service:
     1. ShowmeSim: plain functions for state, layout, advice, timeline and links. Tested by tools/test_event_day_simulator.mjs.
     2. The page: form, moments, rig.js scene, SVG floor plan, share and vendor panel.
   Every measurement is in metres. The layout grid is half a metre. */
(() => {
  "use strict";
  const GRID = 0.5, SQFT = 10.7639;
  const { min, max, round, ceil, floor, abs, sqrt, hypot } = Math;
  const snap = (v) => round(v / GRID) * GRID;
  const clamp = (v, a, b) => min(b, max(a, v));
  const cedi = (n) => "GH₵" + Number(n).toLocaleString("en-US");

  /* Package names, prices and contents mirror packages.html. The test fails if either side changes alone.
     kit order: PAR, moving head, COB, strobe, fog, fireworks fountain, mirror ball, T-stand, truss */
  const PART = ["par", "beam", "cob", "strobe", "fog", "spark", "mirror", "tstand", "truss"];
  const GEAR = [["PAR light", "PAR lights"], ["moving head", "moving heads"], ["COB spotlight", "COB spotlights"], ["strobe", "strobes"], ["fog machine", "fog machines"], ["fireworks fountain", "fireworks fountains"], ["mirror ball", "mirror balls"], ["T-stand", "T-stands"], ["8m goal-post truss", "8m goal-post trusses"]];
  const PACKAGES = {
    wedding: [["essential", "Essential", 2000, [6, 2, 0, 2, 1, 0, 0, 1, 0]], ["classic", "Classic", 3000, [10, 4, 2, 2, 1, 0, 1, 2, 0]], ["signature", "Signature", 4200, [12, 6, 2, 4, 1, 2, 1, 2, 0]], ["luxury", "Luxury", 6500, [16, 8, 4, 6, 2, 4, 1, 2, 1]], ["grand-luxury", "Grand Luxury", 8000, [20, 10, 4, 10, 2, 4, 1, 4, 1]]],
    church: [["worship", "Worship", 2200, [8, 2, 2, 0, 0, 0, 0, 2, 0]], ["revival", "Revival", 3200, [12, 4, 4, 0, 1, 0, 0, 2, 0]], ["convention", "Convention", 5300, [16, 6, 4, 4, 1, 0, 0, 2, 1]], ["gospel-concert", "Gospel Concert", 7000, [20, 10, 4, 8, 2, 0, 0, 4, 1]]],
    corporate: [["business", "Business", 1800, [8, 0, 2, 0, 0, 0, 0, 2, 0]], ["executive", "Executive", 2800, [12, 2, 4, 0, 0, 0, 0, 2, 0]], ["prestige", "Prestige", 4500, [16, 4, 4, 0, 0, 0, 0, 2, 1]], ["gala", "Gala", 6800, [20, 8, 4, 4, 1, 4, 0, 4, 1]]],
    concert: [["live", "Live", 3200, [8, 4, 2, 4, 1, 0, 0, 2, 0]], ["pro-stage", "Pro Stage", 5500, [12, 6, 4, 6, 2, 0, 0, 2, 1]], ["headliner", "Headliner", 6800, [16, 8, 4, 8, 2, 2, 0, 2, 1]], ["festival", "Festival", 8000, [20, 10, 4, 10, 2, 4, 0, 4, 1]]],
    funeral: [["tribute", "Tribute", 1800, [8, 0, 2, 0, 0, 0, 0, 2, 0]], ["remembrance", "Remembrance", 2700, [12, 2, 4, 0, 0, 0, 0, 2, 0]], ["celebration-of-life", "Celebration of Life", 4800, [20, 4, 4, 0, 0, 0, 0, 4, 1]]],
  };

  const MOMENTS = ["entrance", "ceremony", "dinner", "firstdance", "party"];
  const STANDARD = ["Entrance", "Ceremony", "Dinner", "First dance", "Party"];
  /* cat: which ShowMe package family fits. seats: round tables of ten, or chairs in blocks of fifty.
     at: minutes after the start time for each moment. live: how lively the crowd gets, 0 to 1. need: vendors most events of this kind rely on. */
  const TYPES = {
    wedding: { label: "Wedding", cat: "wedding", seats: "tables", dance: true, names: STANDARD, at: [0, 30, 120, 180, 210], end: 330, live: 1, need: ["venue", "decor", "catering", "dj", "mc", "photo"] },
    traditional: { label: "Traditional marriage", cat: "wedding", seats: "tables", dance: true, names: ["Family arrival", "Engagement", "Meal", "Couple's dance", "Party"], at: [0, 30, 120, 180, 210], end: 300, live: .9, need: ["venue", "decor", "catering", "dj", "mc", "photo"] },
    birthday: { label: "Birthday", cat: "wedding", seats: "tables", dance: true, names: ["Entrance", "Cake and toast", "Dinner", "First dance", "Party"], at: [0, 45, 75, 135, 150], end: 300, live: 1, need: ["venue", "decor", "catering", "dj", "photo"] },
    church: { label: "Church program", cat: "church", seats: "rows", dance: false, names: ["Arrival", "Message", "Refreshments", "Worship", "Praise"], at: [0, 60, 180, 15, 120], end: 210, live: .65, need: ["venue", "dj", "mc", "photo"] },
    corporate: { label: "Corporate event", cat: "corporate", seats: "tables", dance: false, names: ["Arrival", "Program", "Dinner", "Awards", "After party"], at: [0, 30, 120, 180, 225], end: 300, live: .6, need: ["venue", "catering", "dj", "mc", "photo"] },
    concert: { label: "Concert", cat: "concert", seats: "rows", dance: false, names: ["Doors open", "Opening act", "Interval", "Headliner", "Finale"], at: [0, 60, 120, 150, 225], end: 255, live: 1, need: ["venue", "dj", "mc", "photo", "power"] },
    funeral: { label: "Funeral", cat: "funeral", seats: "rows", dance: false, names: ["Arrival", "Service", "Refreshments", "Tributes", "Thanksgiving"], at: [0, 30, 150, 90, 120], end: 240, live: .05, need: ["venue", "decor", "catering", "dj", "mc"] },
  };
  const VENUES = { hall: "Event hall", hotel: "Hotel ballroom", garden: "Garden", beach: "Beach", home: "Family house or compound", church: "Church building", grounds: "Open grounds" };
  const ROOMS = { auto: null, small: [12, 9], medium: [18, 13], large: [26, 19], xlarge: [40, 28] };
  const STAGES = { none: null, small: [4, 3], medium: [6, 4], large: [10, 5] };
  const DANCES = { none: 0, small: 4, medium: 6, large: 8, xlarge: 10 };
  const COLOURS = { magenta: "Magenta and gold", amber: "Amber and gold", violet: "Violet", blue: "Blue", white: "Warm white" };
  const STYLES = { classic: "Classic", simple: "Simple", garden: "Garden", kente: "Kente", modern: "Modern", grand: "Grand" };
  const VENDORS = { venue: "Venue", decor: "Decorator", catering: "Caterer", dj: "DJ or sound", mc: "MC", photo: "Photo and video", planner: "Planner", power: "Generator or backup power" };
  const GUESTS = [10, 1000];
  const DEFAULTS = { mode: "client", type: "wedding", guests: 150, venue: "hall", place: "indoor", room: "auto", stage: "auto", dance: "auto", colour: "magenta", start: "15:00", style: "classic", vendors: [], moment: "entrance", moved: {} };

  /* ---------- links ---------- */
  const KEYS = { mode: "m", type: "t", guests: "g", venue: "v", place: "p", room: "r", stage: "s", dance: "d", colour: "c", start: "h", style: "k", vendors: "b", moment: "n", moved: "l" };
  const ONE_OF = { mode: ["client", "vendor"], type: Object.keys(TYPES), venue: Object.keys(VENUES), place: ["indoor", "outdoor"], room: Object.keys(ROOMS), stage: ["auto", ...Object.keys(STAGES)], dance: ["auto", ...Object.keys(DANCES)], colour: Object.keys(COLOURS), style: Object.keys(STYLES), moment: MOMENTS };
  const ITEM_ID = /^(stage|dance|dj|door|l[1-4]|t\d{1,2})$/;
  /* Anything can arrive in a link, so every value is checked and a bad one falls back to the default. */
  function normalise(raw) {
    const s = { ...DEFAULTS, vendors: [], moved: {} };
    for (const k in ONE_OF) if (ONE_OF[k].includes(raw[k])) s[k] = raw[k];
    const g = round(Number(raw.guests)); if (raw.guests !== undefined && raw.guests !== "" && Number.isFinite(g)) s.guests = clamp(g, ...GUESTS);
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.start || "")) s.start = raw.start;
    if (Array.isArray(raw.vendors)) s.vendors = Object.keys(VENDORS).filter((v) => raw.vendors.includes(v));
    for (const [id, p] of Object.entries(raw.moved || {})) if (ITEM_ID.test(id) && Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) s.moved[id] = [snap(p[0]), snap(p[1])];
    return s;
  }
  function encode(s) {
    const q = new URLSearchParams();
    for (const k in KEYS) {
      if (k === "vendors") { if (s.vendors.length) q.set("b", s.vendors.join(".")); }
      else if (k === "moved") { const l = Object.entries(s.moved).map(([id, [x, y]]) => `${id}.${round(x / GRID)}.${round(y / GRID)}`).join("_"); if (l) q.set("l", l); }
      else q.set(KEYS[k], k === "start" ? s.start.replace(":", "") : String(s[k]));
    }
    return q.toString();
  }
  function decode(search) {
    const q = new URLSearchParams(search), raw = {};
    for (const k in KEYS) if (q.has(KEYS[k])) raw[k] = q.get(KEYS[k]);
    if (raw.start) raw.start = raw.start.replace(/^(\d\d)(\d\d)$/, "$1:$2");
    raw.vendors = (raw.vendors || "").split(".");
    raw.moved = Object.fromEntries((raw.moved || "").slice(0, 1200).split("_").map((t) => t.split(".")).filter((p) => p.length === 3 && p[1] !== "" && p[2] !== "").map(([id, x, y]) => [id, [Number(x) * GRID, Number(y) * GRID]]));
    return normalise(raw);
  }

  /* ---------- sizes and layout ---------- */
  /* Dance floor rule: 2 to 3 square feet for each guest. We aim for the middle. */
  const danceRule = (guests) => ({ low: guests * 2, high: guests * 3, side: max(3, round(sqrt(guests * 2.5 / SQFT))) });
  function sizes(s) {
    const T = TYPES[s.type];
    const stageKey = s.stage !== "auto" ? s.stage : T.cat === "concert" ? (s.guests > 200 ? "large" : "medium") : T.cat === "funeral" ? "small" : s.guests <= 80 ? "small" : s.guests <= 300 ? "medium" : "large";
    const dance = s.dance !== "auto" ? DANCES[s.dance] : T.dance ? danceRule(s.guests).side : 0;
    const each = T.seats === "tables" ? 10 : 50, units = ceil(s.guests / each), per = T.seats === "tables" && units > 25 ? 4 : 1;
    const size = T.seats === "rows" ? [5.5, 4.5] : per === 4 ? [6, 6] : [2.6, 2.6];
    return { T, stageKey, stage: STAGES[stageKey], dance, each, units, per, shapes: ceil(units / per), size };
  }
  const soundName = (T) => T.seats === "rows" || T.cat === "corporate" ? "Sound" : "DJ and sound";
  const rect = (i, pad = 0) => [i.x - i.w / 2 - pad, i.y - i.h / 2 - pad, i.x + i.w / 2 + pad, i.y + i.h / 2 + pad];
  const hits = (a, b) => a[0] < b[2] - .01 && b[0] < a[2] - .01 && a[1] < b[3] - .01 && b[1] < a[3] - .01;

  /* Stage at the top, dance floor in front of it, DJ beside both, entrance opposite with a clear aisle, seats around. */
  function place(z, W, H) {
    const cx = W / 2, [sw, sh] = z.stage || [4, 1], top = .5, foot = top + sh, d = z.dance;
    const items = [{ id: "stage", kind: "stage", name: z.stage ? "Stage and backdrop" : "Backdrop", x: cx, y: top + sh / 2, w: sw, h: sh }];
    if (d) items.push({ id: "dance", kind: "dance", name: "Dance floor", x: cx, y: foot + 1 + d / 2, w: d, h: d });
    items.push({ id: "dj", kind: "dj", name: soundName(z.T), x: snap(min(W - 1.5, cx + sw / 2 + 2.5)), y: snap(top + max(1, sh / 2)), w: 2.5, h: 1.5 });
    items.push({ id: "door", kind: "door", name: "Entrance", x: snap(cx), y: H, w: 2, h: .5 });
    const wide = max(sw, d) / 2 + 1, side = snap(H * .62);
    const front = max(foot + .5, 3); /* never on top of the DJ when there is no stage */
    [[cx - wide, front], [cx + wide, front], [.5, side], [W - .5, side]].forEach(([x, y], i) => items.push({ id: "l" + (i + 1), kind: "light", name: "Lighting position " + (i + 1), x: snap(clamp(x, .5, W - .5)), y: snap(y), w: 1, h: 1 }));
    const [w, h] = z.size, gap = z.per === 4 ? 1.5 : z.T.seats === "rows" ? 1 : .9, clear = items.map((i) => rect(i, { light: .1, door: 1 }[i.kind] || .9));
    const spots = [], first = ceil((1 + w / 2) / GRID) * GRID, dx = ceil((w + gap) / GRID) * GRID, dy = ceil((h + gap) / GRID) * GRID;
    const focus = d ? foot + 1 + d / 2 : foot;
    for (let y = ceil((foot + (d ? .5 : 1.5) + h / 2) / GRID) * GRID; y + h / 2 <= H - 1; y += dy)
      for (let x = first; cx + x + w / 2 <= W - .4; x += dx)
        for (const q of [-1, 1]) { const p = { x: cx + q * x, y, w, h }; if (!clear.some((c) => hits(rect(p), c))) spots.push({ ...p, far: hypot(p.x - cx, p.y - focus) }); }
    spots.sort((a, b) => a.far - b.far || a.y - b.y || a.x - b.x);
    return { items, spots, fits: (!d || foot + 1 + d <= H - 1) && cx + sw / 2 + 1 <= W };
  }
  const signature = (z, W, H) => [W, H, z.T.seats, z.per, z.stageKey, z.dance].join();
  const held = (i, x, y, W, H) => {
    if (i.kind !== "door") return [snap(clamp(x, i.w / 2, W - i.w / 2)), snap(clamp(y, i.h / 2, H - i.h / 2))].map((v, k) => clamp(v, [i.w, i.h][k] / 2, [W, H][k] - [i.w, i.h][k] / 2));
    /* the entrance slides along the walls */
    x = snap(clamp(x, 0, W)); y = snap(clamp(y, 0, H));
    const near = [[x, 0, y], [x, H, H - y], [0, y, x], [W, y, W - x]].sort((a, b) => a[2] - b[2])[0];
    return [near[0], near[1]];
  };
  function layout(s) {
    const z = sizes(s); let W, H, p;
    if (ROOMS[s.room]) { [W, H] = ROOMS[s.room]; p = place(z, W, H); }
    else for (W = 12; W <= 80; W += 2) { H = round(W * .75); p = place(z, W, H); if (p.fits && p.spots.length >= z.shapes) break; }
    const shown = min(z.shapes, p.spots.length), unit = z.T.seats === "tables" ? "Table" : "Seating block";
    const seats = p.spots.slice(0, shown).map((q, i) => {
      const count = min(z.per, z.units - i * z.per);
      return { id: "t" + (i + 1), kind: "seat", rows: z.T.seats === "rows", count, name: z.per > 1 ? `Table group ${i + 1}, ${count} ${count === 1 ? "table" : "tables"}` : `${unit} ${i + 1}`, x: q.x, y: q.y, w: q.w, h: q.h };
    });
    const items = [...p.items, ...seats];
    for (const i of items) { i.home = [i.x, i.y]; if (s.moved[i.id]) [i.x, i.y] = held(i, ...s.moved[i.id], W, H); }
    return { W, H, items, z, sig: signature(z, W, H), seated: seats.reduce((n, i) => n + i.count, 0), units: z.units, tight: !p.fits || shown < z.shapes };
  }
  function overlaps(L) {
    const out = [], solid = L.items.filter((i) => i.kind !== "light" && i.kind !== "door");
    solid.forEach((a, k) => solid.slice(k + 1).forEach((b) => { if (hits(rect(a), rect(b))) out.push([a, b]); }));
    return out;
  }

  /* ---------- time ---------- */
  const mins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const clock = (n) => { n = ((n % 1440) + 1440) % 1440; const h = floor(n / 60); return `${h % 12 || 12}:${String(n % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
  function timeline(s) {
    const T = TYPES[s.type], t0 = mins(s.start);
    return {
      ready: clock(t0 - 60),
      moments: MOMENTS.map((id, i) => ({ id, name: T.names[i], at: t0 + T.at[i], time: clock(t0 + T.at[i]) })).sort((a, b) => a.at - b.at),
      end: t0 + T.end, endTime: clock(t0 + T.end),
    };
  }

  /* ---------- advice ---------- */
  /* The same guest steps as the lighting cost calculator, so the two tools never disagree. */
  function recommend(s) {
    const cat = TYPES[s.type].cat, list = PACKAGES[cat], g = s.guests;
    let i = g <= 80 ? 0 : g <= 150 ? 1 : g <= 250 ? 2 : g <= 400 ? 3 : list.length - 1;
    if (s.style === "grand") i++;
    if (s.style === "simple") i--;
    if (s.place === "outdoor" && g > 150) i++;
    const [slug, name, price, kit] = list[clamp(i, 0, list.length - 1)], id = cat + "-" + slug;
    return { id, cat, name, price, kit, href: "/full-service-booking?package=" + id };
  }
  const gearList = (kit) => kit.map((n, i) => n ? `${n} ${GEAR[i][n > 1 ? 1 : 0]}` : "").filter(Boolean);
  const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

  function advise(s, L = layout(s)) {
    const { z } = L, T = z.T, tl = timeline(s), out = [], add = (id, title, text, link) => out.push({ id, title, text, link });
    const unit = T.seats === "tables" ? "tables of 10" : "blocks of 50 chairs", has = (v) => s.vendors.includes(v);
    if (L.tight) add("space", "The space is tight", `With clear aisles this room holds about ${L.seated} of the ${L.units} ${unit} you need. Choose a larger space, a smaller stage or dance floor, or fewer guests.`);
    const clash = overlaps(L);
    if (clash.length) add("overlap", clash.length === 1 ? "Two items overlap" : `${clash.length} overlaps on the plan`, `${clash[0][0].name} and ${clash[0][1].name} share the same floor. Move one of them or reset the layout.`);
    const door = L.items.find((i) => i.id === "door"), way = rect(door, 1);
    const block = L.items.find((i) => i.kind !== "door" && hits(rect(i), way));
    if (block) add("door", "The entrance is blocked", `${block.name} sits within a metre of the entrance. Leave a clear way in and out.`);
    const dance = L.items.find((i) => i.id === "dance"), dj = L.items.find((i) => i.id === "dj"), rule = danceRule(s.guests);
    if (dance && z.dance ** 2 * SQFT < rule.low) add("dance", "The dance floor is small for your guests", `${s.guests} guests need about ${rule.low} to ${rule.high} square feet. This one is ${round(z.dance ** 2 * SQFT)}.`);
    if (dance && hypot(dance.x - dj.x, dance.y - dj.y) > z.dance / 2 + 7) add("dj", "The DJ is far from the dance floor", "Keep the DJ close to the dancers and to a power point.");
    if (s.place === "outdoor") {
      add("rain", "Plan for rain", "Book a canopy or an indoor fallback for guests, sound and lights. Agree who makes the call to move, and when.");
      if (!has("power")) add("power", "Confirm the power", "Outdoor venues often need a generator. Ask the venue what it can supply, then share it with your lighting and sound teams.", ["/power-backup-for-events-accra", "Read the power backup guide"]);
    }
    if (tl.end >= 1440) add("late", "This runs past midnight", `On this timeline the event closes near ${tl.endTime}. Check the venue closing time, noise rules and transport home.`);
    else if (tl.end >= 1380) add("late", "This is a late finish", `On this timeline the event closes near ${tl.endTime}. One late speech will push it towards midnight, so check the venue closing time.`);
    const missing = T.need.filter((v) => !has(v));
    if (missing.length) add("vendors", missing.length === 1 ? "One vendor still to book" : `${missing.length} vendors still to book`, `Not ticked yet: ${list(missing.map((v) => VENDORS[v]))}.`, ["/vendor-directory", "Find vendors in the directory"]);
    return out;
  }
  function summary(s, L = layout(s)) {
    const { z } = L, T = z.T, rule = danceRule(s.guests), ft = (m) => round(m * 3.28084);
    return {
      seats: T.seats === "tables" ? `${L.units} round ${L.units === 1 ? "table" : "tables"} of 10` : `${L.units} ${L.units === 1 ? "block" : "blocks"} of up to 50 chairs`,
      dance: z.dance ? `${z.dance} x ${z.dance} m (${ft(z.dance)} x ${ft(z.dance)} ft)` : "None",
      danceNote: z.dance ? `Rule of thumb for ${s.guests} guests: ${rule.low} to ${rule.high} sq ft` : T.dance ? "You chose no dance floor" : "Not usual for this event. Add one if you want it",
      stage: z.stage ? `${z.stage[0]} x ${z.stage[1]} m` : "Backdrop only",
      room: `${L.W} x ${L.H} m`, roomNote: s.room === "auto" ? "Smallest space that keeps the aisles clear" : "The space you chose",
      line: `${T.label} for ${s.guests} guests, ${s.place === "outdoor" ? "outdoors" : "indoors"}, ${VENUES[s.venue].toLowerCase()}. Starts ${clock(mins(s.start))}.`,
    };
  }

  /* ---------- moments ---------- */
  /* on: share of each gear type that works in the moment, in PART order. */
  const SCENES = {
    entrance: { on: [1, .5, 1, 0, 1, 1, 0, 1, 1], energy: .5, focus: ["door", "stage"] },
    ceremony: { on: [.6, 0, 1, 0, 0, 0, 0, 1, 1], energy: .06, focus: ["stage", "seat"] },
    dinner: { on: [1, 0, .5, 0, 0, 0, 1, 1, 1], energy: .14, focus: ["seat"] },
    firstdance: { on: [.8, 1, 1, 0, 1, 1, 1, 1, 1], energy: .42, focus: ["dance", "light"] },
    party: { on: [1, 1, 1, 1, 1, 0, 1, 1, 1], energy: 1, focus: ["dance", "dj", "light"] },
  };
  const COPY = {
    wedding: ["The doors open and every phone goes up. Light leads the couple from the entrance to the stage.", "Soft light on two faces. The beams rest so the vows hold the room.", "Tables glow, food looks good and guests can see who they are talking to.", "The room dims and the dance floor becomes the only place to look.", "Everything runs. Moving heads follow the DJ and the floor fills up."],
    traditional: ["Both families arrive. A clear, bright way in lets everyone see who is walking.", "Steady light on the couple, the elders and the gifts, so the cameras miss nothing.", "Warm light over the tables while the families eat and talk.", "The couple take the floor. Light gathers around them.", "Highlife, jama and every light working."],
    birthday: ["The celebrant walks in and the light follows.", "Clean light on the cake, the toast and the photos.", "The room settles into a glow while guests eat.", "The celebrant opens the floor.", "Full lights, full dance floor."],
    church: ["The house is lit so people find a seat with ease.", "Clear light on the speaker. Nothing moves behind the message.", "Bright, simple light while people greet each other.", "Colour rises slowly and the stage carries the room.", "The band lifts and the lights lift with it."],
    corporate: ["Brand colour on the walls as guests check in.", "Even light on the speaker, good for cameras and slides.", "Lower light at the tables so conversation takes over.", "The winner's walk gets its own light.", "The formal part is done. The room can loosen up."],
    concert: ["Low colour on the stage builds the wait.", "Half the rig works, so there is somewhere left to go.", "House light for drinks and changeover.", "The headliner walks out and the rig opens up.", "Last song. Every light in the package that suits it is on."],
    funeral: ["Quiet, warm light as the family receives guests.", "Still light on the family, the officiant and the portrait.", "Gentle light over the seating while people share a meal.", "One clear light on whoever is speaking.", "Warmer light for thanks and song. No strobes and no effects."],
  };
  function scene(s) {
    const S = SCENES[s.moment], T = TYPES[s.type], i = MOMENTS.indexOf(s.moment), kit = recommend(s).kit, z = sizes(s), calm = T.cat === "funeral" || T.cat === "church";
    const qty = { dmx: 1 }, on = [];
    kit.forEach((n, k) => {
      const v = calm && PART[k] === "spark" ? 0 : ceil(n * S.on[k]);
      qty[PART[k]] = v; if (v && k < 7) on.push(`${v} ${GEAR[k][v > 1 ? 1 : 0]}`);
    });
    const focus = S.focus.filter((k) => k !== "dance" || z.dance); if (!z.dance && S.focus.includes("dance")) focus.unshift("stage");
    return { name: T.names[i], copy: COPY[s.type][i], qty, on, energy: S.energy * T.live, focus };
  }

  const api = { DEFAULTS, TYPES, VENUES, VENDORS, STYLES, COLOURS, PACKAGES, MOMENTS, normalise, encode, decode, danceRule, sizes, layout, held, overlaps, timeline, recommend, gearList, advise, summary, scene, cedi, clock };
  window.ShowmeSim = api;

  /* ====================================================================== the page */
  const root = typeof document === "undefined" ? null : document.getElementById("sim");
  if (!root) return;
  const $ = (id) => document.getElementById(id), $$ = (q, p = root) => [...p.querySelectorAll(q)];
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const NS = "http://www.w3.org/2000/svg";
  const sv = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text !== undefined) n.textContent = text; return n; };
  const form = $("sim-form"), plan = $("sim-plan"), live = $("sim-live");
  let state = decode(location.search), L = layout(state), picked = "stage", touched = false;

  let rig = null;
  try { rig = window.ShowmeRig360 ? window.ShowmeRig360.mount($("sim-stage")) : null; } catch (e) {}
  if (!rig) $("sim-stage").classList.add("no-picture"); /* the plan and the advice work without the picture */

  let spoken = 0;
  const announce = (text, wait = 500) => { clearTimeout(spoken); spoken = setTimeout(() => { live.textContent = text; }, wait); };

  /* ---------- form ---------- */
  function fill() {
    for (const f of form.elements) {
      if (!f.name) continue;
      if (f.name === "vendors") f.checked = state.vendors.includes(f.value);
      else if (f.type === "radio") f.checked = state[f.name] === f.value;
      else f.value = state[f.name];
    }
  }
  function read() {
    const d = new FormData(form), raw = Object.fromEntries(d);
    if (raw.guests === "") raw.guests = state.guests;
    if (!raw.start) raw.start = state.start;
    return normalise({ ...state, ...raw, vendors: d.getAll("vendors") });
  }
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", (e) => {
    /* while someone is still typing 150, do not rebuild for 1 and 15 */
    if (e.target.name === "guests" && (e.target.value === "" || +e.target.value < GUESTS[0])) return;
    update(read());
  });
  form.addEventListener("change", (e) => { if (e.target.name === "guests" || e.target.name === "start") { update(read()); fill(); } });

  function update(next, quiet) {
    const before = L; touched = true;
    let note = "", fresh = layout({ ...next, moved: {} });
    if (Object.keys(next.moved).length && fresh.sig !== before.sig) { next = { ...next, moved: {} }; note = "The floor changed size, so the layout was rebuilt. "; }
    state = next; L = layout(state);
    paint(before.sig !== L.sig || before.units !== L.units);
    $("plan-note").textContent = note.trim();
    if (!quiet) announce(note + summary(state, L).line + " Suggested package: " + recommend(state).name + ", " + cedi(recommend(state).price) + ".", 700);
  }
  let urlTimer = 0;
  function syncUrl() {
    if (!touched) return;
    clearTimeout(urlTimer); urlTimer = setTimeout(() => { try { history.replaceState(null, "", location.pathname + "?" + encode(state) + location.hash); } catch (e) {} }, 250);
  }

  /* ---------- moments ---------- */
  const strip = $("sim-moments");
  strip.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-moment]"); if (!b || b.dataset.moment === state.moment) return;
    state = { ...state, moment: b.dataset.moment }; touched = true; paintMoment(); paintLinks(); syncUrl();
    const c = scene(state); announce(c.name + ". " + c.copy, 100);
  });
  function paintMoments() {
    const tl = timeline(state);
    tl.moments.forEach((m) => {
      const b = strip.querySelector(`[data-moment="${m.id}"]`); b.querySelector("b").textContent = m.name; b.querySelector("small").textContent = m.time; strip.append(b);
    });
    $("time-ready").textContent = tl.ready; $("time-end").textContent = tl.endTime;
  }
  let drawn = "";
  function paintMoment() {
    const c = scene(state);
    $$("button[data-moment]", strip).forEach((b) => b.setAttribute("aria-pressed", b.dataset.moment === state.moment));
    $("scene-name").textContent = c.name; $("scene-copy").textContent = c.copy;
    $("scene-on").textContent = c.on.join(", ") + ".";
    const names = { door: "entrance", stage: L.z.stage ? "stage" : "backdrop", seat: "seating", dance: "dance floor", dj: soundName(L.z.T) === "Sound" ? "sound desk" : "DJ", light: "lighting positions" };
    $("plan-focus").textContent = `${c.name}: attention is on the ${list(c.focus.map((k) => names[k]))}.`;
    $$(".pl", plan).forEach((g) => g.classList.toggle("is-focus", c.focus.includes(g.dataset.kind)));
    const key = JSON.stringify([c.qty, state.colour, c.energy]);
    if (rig && key !== drawn) {
      drawn = key; $("sim-canvas").setAttribute("aria-label", `${c.name}, stage lighting preview with an audience`);
      try { rig.set(c.qty, { look: state.colour, energy: c.energy, soft: true }); } catch (e) { $("sim-stage").classList.add("no-picture"); }
    }
  }

  /* ---------- floor plan ---------- */
  const where = (i) => `${i.x} metres from the left, ${i.y} metres from the back`;
  const label = (i) => `${i.name}, ${where(i)}`;
  function drawPlan() {
    const hadFocus = plan.contains(document.activeElement);
    const { W, H } = L, f = max(.6, W * .034); plan.replaceChildren(); plan.setAttribute("viewBox", `-.6 -.6 ${W + 1.2} ${H + 1.2}`); plan.style.setProperty("--ratio", `${W + 1.2} / ${H + 1.2}`);
    const grid = sv("g", { class: "pl-grid", "aria-hidden": "true" }); let d = "";
    for (let x = 1; x < W; x++) d += `M${x} 0V${H}`; for (let y = 1; y < H; y++) d += `M0 ${y}H${W}`;
    grid.append(sv("path", { d }), sv("rect", { x: 0, y: 0, width: W, height: H, class: "pl-wall" })); plan.append(grid);
    for (const i of L.items) {
      const g = sv("g", { class: "pl", "data-id": i.id, "data-kind": i.kind, tabindex: 0, role: "button", "aria-describedby": "plan-help" }), w = i.w, h = i.h, box = (x, y, bw, bh, c, r = .12) => sv("rect", { x, y, width: bw, height: bh, rx: r, class: c });
      /* a finger-sized target around small items */
      const pad = max(0, W * .052 - min(w, h) / 2); g.append(sv("rect", { x: -w / 2 - pad, y: -h / 2 - pad, width: w + pad * 2, height: h + pad * 2, class: "pl-hit" }));
      const say = (t, y = 0, c = "") => g.append(sv("text", { y, "font-size": f, class: c }, t));
      if (i.kind === "stage") { g.append(box(-w / 2, -h / 2, w, h, "pl-body")); g.append(box(-w / 2, -h / 2, w, .35, "pl-drape", 0)); say(L.z.stage ? "Stage" : "Backdrop", .15); }
      else if (i.kind === "dance") { g.append(box(-w / 2, -h / 2, w, h, "pl-body")); let c = ""; for (let k = 1; k < w; k++) c += `M${-w / 2 + k} ${-h / 2}v${h}M${-w / 2} ${-h / 2 + k}h${w}`; g.append(sv("path", { d: c, class: "pl-tile" })); say(w * 1.6 > f * 5 ? "Dance floor" : "Dance"); }
      else if (i.kind === "dj") { g.append(box(-w / 2, -h / 2, w, h, "pl-body")); say(i.name === "Sound" ? "Sound" : "DJ"); }
      else if (i.kind === "door") { g.append(sv("g", { class: "pl-door" })); say("Entrance"); }
      else if (i.kind === "light") { g.append(sv("path", { d: "M0 -.55L.55 0 0 .55-.55 0Z", class: "pl-body" })); }
      else if (i.rows) { g.append(box(-w / 2, -h / 2, w, h, "pl-body")); let c = ""; for (let r = 0; r < 5; r++) for (let k = 0; k < 10; k++) if (r !== 2 || k < 3 || k > 6) c += `M${(-2.25 + k * .5).toFixed(2)} ${(-1.7 + r * .85).toFixed(2)}h.01`; g.append(sv("path", { d: c, class: "pl-chairs" })); say("50"); }
      else {
        const at = i.count === 1 ? [[0, 0]] : [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].slice(0, i.count);
        for (const [x, y] of at) { g.append(sv("circle", { cx: x, cy: y, r: .8, class: "pl-body" })); let c = ""; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; c += `M${(x + Math.cos(a) * 1.08).toFixed(2)} ${(y + Math.sin(a) * 1.08).toFixed(2)}h.01`; } g.append(sv("path", { d: c, class: "pl-chairs" })); }
        say(i.count === 1 ? i.id.slice(1) : "x" + i.count);
      }
      plan.append(g); i.node = g; setItem(i);
    }
    const sel = $("plan-item"); sel.replaceChildren(...L.items.map((i) => el("option", { value: i.id, textContent: i.name })));
    if (!L.items.some((i) => i.id === picked)) picked = "stage";
    pick(picked); if (hadFocus) L.items.find((i) => i.id === picked).node.focus({ preventScroll: true });
  }
  function setItem(i) {
    const g = i.node; g.setAttribute("transform", `translate(${i.x} ${i.y})`); g.setAttribute("aria-label", label(i));
    if (i.kind === "door") {
      const flat = i.y === 0 || i.y === L.H, f = max(.6, L.W * .034); g.querySelector(".pl-door").replaceChildren(sv("rect", flat ? { x: -1, y: -.2, width: 2, height: .4 } : { x: -.2, y: -1, width: .4, height: 2 }));
      const t = g.querySelector("text"); t.setAttribute("x", flat ? 0 : i.x === 0 ? .5 : -.5); t.setAttribute("y", flat ? (i.y === 0 ? f * 1.1 : -f * .9) : 0); t.style.textAnchor = flat ? "middle" : i.x === 0 ? "start" : "end";
    }
  }
  function pick(id) {
    picked = id; $("plan-item").value = id;
    for (const i of L.items) { i.node.classList.toggle("is-picked", i.id === id); i.node.setAttribute("aria-pressed", i.id === id); }
  }
  function moveTo(i, x, y) { const [a, b] = held(i, x, y, L.W, L.H); if (a === i.x && b === i.y) return false; i.x = a; i.y = b; setItem(i); return true; }
  function commit(i) {
    const moved = { ...state.moved }; if (i.x === i.home[0] && i.y === i.home[1]) delete moved[i.id]; else moved[i.id] = [i.x, i.y];
    state = { ...state, moved }; touched = true; $("plan-note").textContent = ""; paintAdvice(); syncUrl();
    const clash = overlaps(L).find((p) => p.includes(i)); announce(label(i) + (clash ? `. Overlaps ${(clash[0] === i ? clash[1] : clash[0]).name}` : ""), 250);
  }
  const nudge = (i, dx, dy) => { if (moveTo(i, i.x + dx, i.y + dy)) commit(i); else announce(i.name + " is at the edge", 100); };
  const itemOf = (e) => { const g = e.target.closest && e.target.closest(".pl"); return g && L.items.find((i) => i.id === g.dataset.id); };
  const point = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(plan.getScreenCTM().inverse()); return [p.x, p.y]; };
  let drag = null;
  plan.addEventListener("pointerdown", (e) => {
    const i = itemOf(e); if (!i || e.button || drag) return;
    const [x, y] = point(e); drag = { i, id: e.pointerId, dx: x - i.x, dy: y - i.y, from: [i.x, i.y] };
    try { i.node.setPointerCapture(e.pointerId); } catch (_) {}
    pick(i.id); i.node.classList.add("is-drag");
  });
  plan.addEventListener("pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; const [x, y] = point(e); moveTo(drag.i, x - drag.dx, y - drag.dy); });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { i, from } = drag; drag = null; i.node.classList.remove("is-drag");
    if (e.type !== "pointerup") { [i.x, i.y] = from; setItem(i); return; } /* the browser took the gesture: put it back */
    if (i.x !== from[0] || i.y !== from[1]) commit(i);
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => plan.addEventListener(t, drop));
  /* touch-action on SVG children is not honoured everywhere, so also hold the page still while an item is touched */
  plan.addEventListener("touchstart", (e) => { if (itemOf(e) && e.touches.length === 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  const ARROWS = { ArrowLeft: [-GRID, 0], ArrowRight: [GRID, 0], ArrowUp: [0, -GRID], ArrowDown: [0, GRID] };
  plan.addEventListener("keydown", (e) => {
    const i = itemOf(e); if (!i || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = ARROWS[e.key];
    if (a) { e.preventDefault(); const k = e.shiftKey ? 4 : 1; pick(i.id); nudge(i, a[0] * k, a[1] * k); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(i.id); announce(i.name + " selected. Use the arrow keys to move it.", 50); }
  });
  plan.addEventListener("focusin", (e) => { const i = itemOf(e); if (i) pick(i.id); });
  $("plan-item").addEventListener("change", (e) => pick(e.target.value));
  $$("[data-move]").forEach((b) => b.addEventListener("click", () => { const i = L.items.find((q) => q.id === picked), [x, y] = ARROWS[b.dataset.move]; nudge(i, x, y); }));
  $("plan-reset").addEventListener("click", () => {
    state = { ...state, moved: {} }; touched = true; L = layout(state); drawPlan(); paintMoment(); paintAdvice(); syncUrl();
    $("plan-note").textContent = "Layout reset to the suggested plan."; announce("Layout reset to the suggested plan.", 50);
  });

  /* ---------- plan summary, advice and package ---------- */
  function paintAdvice() {
    const s = summary(state, L), notes = advise(state, L), p = recommend(state);
    for (const k of ["seats", "dance", "danceNote", "stage", "room", "roomNote", "line"]) $$(`[data-out="${k}"]`).forEach((n) => (n.textContent = s[k]));
    $("advice").replaceChildren(...notes.map((n) => { const li = el("li", {}, el("h3", { textContent: n.title }), el("p", { textContent: n.text })); if (n.link) li.append(el("a", { className: "text-link", href: n.link[0], textContent: n.link[1] })); return li; }));
    $("advice-none").hidden = notes.length > 0;
    $("colour-name").textContent = COLOURS[state.colour]; $("pkg-name").textContent = p.name; $("pkg-price").textContent = cedi(p.price); $("pkg-deposit").textContent = cedi(p.price / 2);
    $("pkg-gear").textContent = gearList(p.kit).join(", ") + ", with DMX controller and complete cabling.";
    $("pkg-book").href = p.href; $("pkg-book").textContent = `Request the ${p.name} package`;
    paintLinks();
  }

  /* ---------- share ---------- */
  /* The links carry the moment and the layout too, so refresh them on every change. */
  function paintLinks() {
    $("share-wa").href = "https://wa.me/?text=" + encodeURIComponent(shareText() + "\n" + shareUrl());
    paintQuote();
  }
  /* A shared link always opens the client view, on whichever host the page is served from. */
  function shareUrl() { return location.origin + location.pathname + "?" + encode({ ...state, mode: "client" }); }
  function shareText() { return `${summary(state, L).line} See the lighting, the floor plan and the timeline here:`; }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const t = el("textarea", { value: text }); t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (_) {} t.remove(); return ok;
    }
  }
  const said = (id, text) => { $(id).textContent = text; };
  $("share-copy").addEventListener("click", async (e) => {
    const url = shareUrl(), b = e.currentTarget;
    if (await copy(url)) { said("share-say", "Link copied. It opens this exact plan."); b.focus(); }
    else { $("share-link").hidden = false; $("share-link").value = url; $("share-link").select(); said("share-say", "Copy the link below."); }
  });
  if (navigator.share) {
    $("share-native").hidden = false;
    $("share-native").addEventListener("click", async () => { try { await navigator.share({ title: "Our event day plan", text: shareText(), url: shareUrl() }); } catch (e) { if (!e || e.name !== "AbortError") said("share-say", "Sharing did not open. Use Copy link instead."); } });
  }

  /* ---------- modes and the vendor panel ---------- */
  /* The vendor panel is a member benefit, not a secret. Its code is in this public file, so nothing private may ever go in it.
     It opens only when the member service accepts the access token saved by vendor-resources. */
  let access = "idle";
  const SAY = {
    checking: ["Checking your member access", "One moment."],
    locked: ["Vendor mode is for Circle members", "Register your business free and it opens on this device straight away. You do not wait for approval."],
    ended: ["Your access on this device has ended", "Unlock again with the WhatsApp number and email address you registered with."],
    offline: ["We could not check your access", "The member service did not answer. Your plan is safe on this page. Try again in a moment."],
  };
  function paintAccess(a) {
    access = a; const open = a === "open"; paintMode();
    if (!open) { $("vendor-title").textContent = SAY[a][0]; $("vendor-text").textContent = SAY[a][1]; $("vendor-retry").hidden = a !== "offline"; $("vendor-register").hidden = a !== "locked"; $("vendor-unlock").hidden = a === "checking"; $("vendor-unlock").className = "btn " + (a === "ended" ? "btn-wa" : "btn-ghost"); }
    else paintQuote();
  }
  let checking = false;
  async function checkAccess() {
    if (checking || access === "open") return;
    let token = ""; try { const a = JSON.parse(localStorage.getItem("showme-vendor-access")); token = a && typeof a.token === "string" ? a.token : ""; } catch (e) {}
    if (!token) return paintAccess("locked");
    checking = true; paintAccess("checking");
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
    try {
      const r = await fetch("/pickup/api/vendor-resources", { headers: { authorization: "Bearer " + token }, cache: "no-store", signal: stop.signal });
      if (r.status === 401 || r.status === 403) return paintAccess("ended");
      const body = r.ok && !r.redirected && /^text\/html(?:;|$)/i.test(r.headers.get("content-type") || "") ? await r.text() : "";
      /* a preview host can answer any address with an ordinary page, so look for the member tools themselves */
      const good = body && !/<!doctype|<html\b|<head\b|<body\b/i.test(body) && ["quote", "q-print", "profit", "checklists", "templates"].every((id) => new RegExp(`\\bid=["']?${id}["'\\s>]`).test(body));
      paintAccess(good ? "open" : "offline");
    } catch (e) { paintAccess("offline"); } finally { clearTimeout(timer); checking = false; }
  }
  $("vendor-retry").addEventListener("click", checkAccess);
  function paintMode() {
    const vendor = state.mode === "vendor", open = access === "open";
    $$("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === state.mode));
    $("vendor-locked").hidden = !vendor || open; $("vendor-ready").hidden = $("vendor-open").hidden = !(vendor && open); $("client-share").hidden = vendor && open;
  }
  function setMode(mode) { state = { ...state, mode }; paintMode(); if (mode === "vendor") checkAccess(); }
  $$("[data-mode]").forEach((b) => b.addEventListener("click", () => { if (state.mode === b.dataset.mode) return; touched = true; setMode(b.dataset.mode); syncUrl(); announce(b.dataset.mode === "vendor" ? "Vendor mode." : "Client mode.", 100); }));

  /* Quote lines stay in this page. They never go into the link, the address bar or any request. */
  const lines = $("q-lines");
  function addLine(focus) {
    const n = lines.childElementCount + 1; if (n > 12) return;
    const row = el("li", { className: "q-line" }, el("label", { className: "tool-field" }, "Item", el("input", { type: "text", maxLength: 80, className: "q-name", placeholder: "Hall decoration" })), el("label", { className: "tool-field" }, "Amount (GH₵)", el("input", { type: "number", min: 0, step: 50, inputMode: "decimal", className: "q-amount" })), el("button", { type: "button", className: "q-drop", ariaLabel: "Remove item " + n, textContent: "Remove" }));
    lines.append(row); $("q-add").disabled = n >= 12; if (focus) row.querySelector("input").focus();
  }
  $("q-add").addEventListener("click", () => addLine(true));
  lines.addEventListener("click", (e) => { const b = e.target.closest(".q-drop"); if (!b) return; b.closest("li").remove(); if (!lines.childElementCount) addLine(); $$(".q-drop", lines).forEach((d, i) => d.setAttribute("aria-label", "Remove item " + (i + 1))); $("q-add").disabled = false; $("q-add").focus(); paintQuote(); });
  $("vendor-open").addEventListener("input", () => paintQuote());
  function quote() {
    const rows = $$(".q-line", lines).map((r) => ({ name: r.querySelector(".q-name").value.trim(), amount: max(0, Number(r.querySelector(".q-amount").value) || 0) })).filter((r) => r.name || r.amount);
    const total = round(rows.reduce((n, r) => n + r.amount, 0) * 100) / 100, pct = clamp(Number($("q-deposit").value) || 0, 0, 100);
    return { from: $("q-business").value.trim(), rows, total, pct, deposit: round(total * pct) / 100 };
  }
  function quoteText() {
    const q = quote(), tl = timeline(state), s = summary(state, L);
    return [q.from ? "Quote from " + q.from : "Event quote", s.line, `Plan: ${s.seats}. Dance floor: ${s.dance}. Stage: ${s.stage}.`, "", ...q.rows.map((r) => `${r.name || "Item"}: ${cedi(r.amount)}`), "Total: " + cedi(q.total), ...(q.pct ? [`Deposit (${q.pct}%): ${cedi(q.deposit)}`] : []), "", "Timeline", ...tl.moments.map((m) => `${m.time} ${m.name}`), "", "See the plan: " + shareUrl()].join("\n");
  }
  function paintQuote() {
    if (access !== "open") return;
    const q = quote(); $("q-total").textContent = cedi(q.total); $("q-deposit-out").textContent = cedi(q.deposit);
    $("q-wa").href = "https://wa.me/?text=" + encodeURIComponent(quoteText());
  }
  $("q-copy").addEventListener("click", async () => said("q-say", await copy(quoteText()) ? "Quote copied with the plan link." : "Copying is blocked here. Use WhatsApp instead."));
  const show = $("present");
  $("q-present").addEventListener("click", () => {
    const q = quote(), s = summary(state, L), tl = timeline(state), map = plan.cloneNode(true);
    map.removeAttribute("id"); map.setAttribute("role", "img"); map.setAttribute("aria-label", "Floor plan"); map.removeAttribute("aria-labelledby"); map.removeAttribute("aria-describedby"); map.querySelectorAll(".pl").forEach((g) => { for (const a of ["tabindex", "role", "aria-pressed", "aria-label", "aria-describedby"]) g.removeAttribute(a); g.classList.remove("is-picked"); });
    $("present-body").replaceChildren(
      el("p", { className: "present-from", textContent: q.from ? "Prepared by " + q.from : "Your event day" }), el("h2", { id: "present-title", textContent: TYPES[state.type].label + " plan" }), el("p", { className: "lead", textContent: s.line }), map,
      el("ol", { className: "present-time" }, ...tl.moments.map((m) => el("li", {}, el("b", { textContent: m.time }), " " + m.name))),
      ...(q.rows.length ? [el("table", {}, el("caption", { textContent: "Quote" }), el("tbody", {}, ...[...q.rows.map((r) => [r.name || "Item", r.amount]), ["Total", q.total], ...(q.pct ? [[`Deposit (${q.pct}%)`, q.deposit]] : [])].map(([a, b]) => el("tr", {}, el("th", { scope: "row", textContent: a }), el("td", { textContent: cedi(b) })))))] : []));
    show.showModal();
  });
  $("present-close").addEventListener("click", () => show.close());
  $("present-print").addEventListener("click", () => { document.body.dataset.print = "present"; print(); });
  addEventListener("afterprint", () => { delete document.body.dataset.print; });

  function paint(rebuild) { if (rebuild) drawPlan(); else { L.items.forEach((i) => { i.node = plan.querySelector(`[data-id="${i.id}"]`); }); } paintMoments(); paintMoment(); paintAdvice(); syncUrl(); }
  /* On a phone the optional sizes start closed, unless the link set one of them */
  if (matchMedia("(max-width: 760px)").matches && ["room", "stage", "dance"].every((k) => state[k] === "auto")) $("sim-more").open = false;
  addLine(); fill(); paint(true); setMode(state.mode);
})();
