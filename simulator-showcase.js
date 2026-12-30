/* Generated from event-day-simulator.js by tools/build_simulator_showcase.py. Do not edit. */
/* ShowMe's AI Event Simulator. One file, no library, no build step.
     1. ShowmeSim: plain functions. One state object holds the event and every element on the floor.
        partsOf() turns an element into simple shapes. Both views draw those same shapes from the same positions.
     2. The page: 2D plan (SVG), 360 view (canvas), controls, guests and budget, share, vendor quote.
   All measurements are in metres. x and y are the centre of an element, from the top left corner of the venue floor.
   The focal area is at the top (y = 0) and the main entrance is at the bottom. Rotation is in degrees, clockwise.
   Tested by tools/test_event_day_simulator.mjs. */
(() => {
  "use strict";
  const { min, max, round, ceil, floor, abs, sqrt, hypot, sin, cos, atan2, PI } = Math;
  const RAD = PI / 180, EPS = 1e-6, MARGIN = 3.4, DECK = 0.6;
  const clamp = (v, a, b) => min(b, max(a, v));
  const r2 = (v) => round(v * 100) / 100 + 0;
  const cedi = (n) => "GH₵" + Number(n).toLocaleString("en-US", Number.isInteger(+n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
  const noise = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };

  /* ---------- packages ---------- */
  /* Names, prices and contents mirror packages.html. The test fails if either side changes alone.
     kit order: PAR, moving head, COB, strobe, fog, fireworks fountain, mirror ball, T-stand, truss */
  const GEAR = [["PAR light", "PAR lights"], ["moving head", "moving heads"], ["COB spotlight", "COB spotlights"], ["strobe", "strobes"], ["fog machine", "fog machines"], ["fireworks fountain", "fireworks fountains"], ["mirror ball", "mirror balls"], ["T-stand", "T-stands"], ["8m goal-post truss", "8m goal-post trusses"]];
  const PACKAGES = {
    wedding: [["essential", "Essential", 2000, [6, 2, 0, 2, 1, 0, 0, 1, 0]], ["classic", "Classic", 3000, [10, 4, 2, 2, 1, 0, 1, 2, 0]], ["signature", "Signature", 4200, [12, 6, 2, 4, 1, 2, 1, 2, 0]], ["luxury", "Luxury", 6500, [16, 8, 4, 6, 2, 4, 1, 2, 1]], ["grand-luxury", "Grand Luxury", 8000, [20, 10, 4, 10, 2, 4, 1, 4, 1]]],
    church: [["worship", "Worship", 2200, [8, 2, 2, 0, 0, 0, 0, 2, 0]], ["revival", "Revival", 3200, [12, 4, 4, 0, 1, 0, 0, 2, 0]], ["convention", "Convention", 5300, [16, 6, 4, 4, 1, 0, 0, 2, 1]], ["gospel-concert", "Gospel Concert", 7000, [20, 10, 4, 8, 2, 0, 0, 4, 1]]],
    corporate: [["business", "Business", 1800, [8, 0, 2, 0, 0, 0, 0, 2, 0]], ["executive", "Executive", 2800, [12, 2, 4, 0, 0, 0, 0, 2, 0]], ["prestige", "Prestige", 4500, [16, 4, 4, 0, 0, 0, 0, 2, 1]], ["gala", "Gala", 6800, [20, 8, 4, 4, 1, 4, 0, 4, 1]]],
    concert: [["live", "Live", 3200, [8, 4, 2, 4, 1, 0, 0, 2, 0]], ["pro-stage", "Pro Stage", 5500, [12, 6, 4, 6, 2, 0, 0, 2, 1]], ["headliner", "Headliner", 6800, [16, 8, 4, 8, 2, 2, 0, 2, 1]], ["festival", "Festival", 8000, [20, 10, 4, 10, 2, 4, 0, 4, 1]]],
    funeral: [["tribute", "Tribute", 1800, [8, 0, 2, 0, 0, 0, 0, 2, 0]], ["remembrance", "Remembrance", 2700, [12, 2, 4, 0, 0, 0, 0, 2, 0]], ["celebration-of-life", "Celebration of Life", 4800, [20, 4, 4, 0, 0, 0, 0, 4, 1]]],
  };
  const FAMILY = { wedding: "Weddings and parties", concert: "Concerts and festivals", church: "Church", corporate: "Corporate", funeral: "Funeral" };
  /* The same guest steps as the lighting cost calculator, so the two tools never disagree. */
  function recommend(s) {
    const cat = SCENES[s.type].cat, all = PACKAGES[cat], g = s.guests;
    let i = g <= 80 ? 0 : g <= 150 ? 1 : g <= 250 ? 2 : g <= 400 ? 3 : all.length - 1;
    if (VENUES[s.venue].out && g > 150) i++;
    const [slug, name, price, kit] = all[clamp(i, 0, all.length - 1)], id = cat + "-" + slug;
    return { id, cat, family: FAMILY[cat], name, price, kit, href: "/full-service-booking?package=" + id };
  }
  const gearList = (kit) => kit.map((n, i) => (n ? `${n} ${GEAR[i][n > 1 ? 1 : 0]}` : "")).filter(Boolean);

  /* ---------- venues, canopies, decor ---------- */
  const VENUES = {
    hall: { label: "Event hall", out: false, canopy: "none", floor: "#5A4636", around: "#15151A", wall: "#6A5F58", h: 4.6 },
    garden: { label: "Garden", out: true, canopy: "stretch", floor: "#3B5A35", around: "#22361F", wall: "#2F5A2C", h: 0.9 },
    beach: { label: "Beach", out: true, canopy: "stretch", floor: "#A48A62", around: "#8A7350", wall: "", h: 0 },
    rooftop: { label: "Rooftop", out: true, canopy: "clear", floor: "#50545E", around: "#101218", wall: "#7C93A8", h: 1.1 },
    church: { label: "Church auditorium", out: false, canopy: "none", floor: "#56303A", around: "#131318", wall: "#8B8273", h: 6.4 },
    compound: { label: "Family compound", out: true, canopy: "aframe", floor: "#7A5038", around: "#4A3224", wall: "#B08A66", h: 2.1 },
    marquee: { label: "Marquee", out: true, canopy: "aframe", floor: "#6A645C", around: "#26381F", wall: "#D8D3C8", h: 2.4 },
  };
  const CANOPIES = { none: "No canopy", aframe: "A-frame canopy", dome: "Dome canopy", stretch: "Stretch tent", pagoda: "Pagoda tents", clear: "Clear roof" };
  /* c: primary (cloth and drapes), secondary (chairs), accent (flowers, trim, light). back: how the backdrop is built. */
  const DECOR = {
    whitegold: { label: "White and gold", c: ["#F3EAD8", "#FFFFFF", "#D4A84B"], back: "drape" },
    blackgold: { label: "Black and gold", c: ["#1B1A1F", "#4A4335", "#D9A83F"], back: "panel" },
    blush: { label: "Blush", c: ["#E9C7C0", "#F7EDE8", "#B76E79"], back: "arch" },
    purple: { label: "Royal purple", c: ["#4B2A86", "#E7DDF5", "#D4AF37"], back: "drape" },
    emerald: { label: "Emerald", c: ["#0F6B4F", "#EAF2EC", "#D8B04C"], back: "arch" },
    rustic: { label: "Rustic", c: ["#8A5A34", "#EADBC3", "#6F8054"], back: "wood" },
    modern: { label: "Modern minimal", c: ["#E9E9E6", "#2B2D33", "#C41351"], back: "panel" },
    kente: { label: "Kente inspired", c: ["#E0A526", "#1F7A3D", "#C2272D"], back: "weave" },
    ghana: { label: "Traditional Ghana", c: ["#B5651D", "#F1DDB2", "#7A1F1F"], back: "weave" },
    church: { label: "Church white", c: ["#FFFFFF", "#DCE3EE", "#5B7DB8"], back: "drape" },
    funeral: { label: "Funeral black, red and white", c: ["#17171A", "#F4F2EE", "#B3141E"], back: "drape" },
  };
  const HEX = /^#[0-9a-f]{6}$/i;
  const colours = (s) => DECOR[s.decor].c.map((c, i) => s.custom[i] || c);
  const MATERIAL = { wood: "#8A6238", dark: "#26262E", steel: "#8E929C", white: "#EDEAE2", green: "#4B7A43", glass: "#BFD9F2", stone: "#B9B2A6", gold: "#C9A24E", deck: "#37333A" };
  const paint = (s, token) => { const i = ["c1", "c2", "c3"].indexOf(token); return i >= 0 ? colours(s)[i] : MATERIAL[token] || token; };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, a) => (a === undefined ? `rgb(${c.map(round).join()})` : `rgb(${c.map(round).join(" ")} / ${a})`);

  /* ---------- element kinds ---------- */
  /* code: two letters for links. rows: chairs in rows. seats: counts towards guest seating. host: seats for the hosts, not guests.
     wall: slides along the venue edge. out: may sit just outside the venue. flat: lies on the floor, so it never blocks. */
  const KINDS = {
    stage: { label: "Stage or platform", short: "Platform", code: "st", w: 8, h: 3.5 },
    sweetheart: { label: "Sweetheart table", short: "Couple", code: "sw", w: 2.4, h: 1.7, host: true },
    headtable: { label: "Head table", short: "Head table", code: "ht", w: 6, h: 1.7, seats: true },
    couple: { label: "Couple's seats", short: "Couple", code: "cp", w: 3, h: 1.6, host: true },
    backdrop: { label: "Backdrop", short: "Backdrop", code: "bd", w: 6, h: 0.5 },
    dance: { label: "Dance floor", short: "Dance floor", code: "df", w: 5, h: 5, flat: true },
    aisle: { label: "Aisle runner", short: "Aisle", code: "ai", w: 1.5, h: 8, flat: true },
    cake: { label: "Cake table", short: "Cake", code: "ck", w: 1.4, h: 1.4 },
    gifts: { label: "Gift table", short: "Gifts", code: "gf", w: 1.8, h: 0.9 },
    dj: { label: "DJ and sound", short: "DJ", code: "dj", w: 2.6, h: 1.4 },
    speakers: { label: "Speaker stack", short: "Spk", code: "sp", w: 0.8, h: 0.8 },
    light: { label: "Lighting position", short: "Light", code: "lt", w: 0.8, h: 0.8 },
    booth: { label: "Photo booth", short: "Photos", code: "pb", w: 2.4, h: 1.8 },
    catering: { label: "Catering line", short: "Food", code: "ct", w: 4, h: 1 },
    bar: { label: "Bar", short: "Bar", code: "br", w: 3, h: 1.1 },
    dowry: { label: "Dowry display", short: "Dowry gifts", code: "dw", w: 4, h: 1.5 },
    altar: { label: "Altar", short: "Altar", code: "al", w: 2.4, h: 1 },
    pulpit: { label: "Pulpit", short: "Pulpit", code: "pu", w: 0.9, h: 0.8 },
    lectern: { label: "Lectern", short: "Speaker", code: "le", w: 0.9, h: 0.8 },
    choir: { label: "Choir risers", short: "Choir", code: "ch", w: 4.8, h: 2.7, rows: true },
    clergy: { label: "Clergy seats", short: "Clergy", code: "cl", w: 3.6, h: 1.8, rows: true },
    family: { label: "Family seating", short: "Family", code: "fa", w: 4.8, h: 2.7, rows: true, seats: true },
    vip: { label: "VIP seating", short: "VIP", code: "vi", w: 4.8, h: 1.8, rows: true, seats: true },
    mourners: { label: "Chief mourners", short: "Mourners", code: "mo", w: 4.8, h: 2.7, rows: true, seats: true },
    coffin: { label: "Coffin area", short: "Coffin", code: "cf", w: 2.8, h: 1.6 },
    portrait: { label: "Portrait stand", short: "Portrait", code: "po", w: 1.3, h: 0.7 },
    screen: { label: "Presentation screen", short: "Screen", code: "sc", w: 5, h: 0.4 },
    registration: { label: "Registration desk", short: "Register", code: "rg", w: 2.8, h: 1.1 },
    loungeset: { label: "Lounge set", short: "Lounge", code: "ls", w: 3.4, h: 2.6, seats: true },
    entrance: { label: "Main entrance", short: "Entrance", code: "en", w: 2.4, h: 0.4, wall: true },
    exit: { label: "Exit", short: "Exit", code: "ex", w: 1.6, h: 0.4, wall: true },
    pool: { label: "Swimming pool", short: "Pool", code: "pl", w: 8, h: 4 },
    display: { label: "Product display", short: "Product", code: "dp", w: 1.6, h: 1 },
    generator: { label: "Generator", short: "Power", code: "ge", w: 2.4, h: 1.3, out: true },
    toilets: { label: "Toilets", short: "WC", code: "wc", w: 2.6, h: 1.8, out: true },
    parking: { label: "Parking", short: "Parking", code: "pk", w: 5, h: 2.6, out: true },
  };
  /* Seating styles. noun: how we count them. */
  const SEATING = {
    round: { label: "Round banquet, tables of 10", noun: ["round table of 10", "round tables of 10"], code: "ro", w: 2.8, h: 2.8, tables: 1 },
    rect: { label: "Rectangular banquet, tables of 8", noun: ["long table of 8", "long tables of 8"], code: "re", w: 2.4, h: 2.2, tables: 1 },
    theatre: { label: "Theatre rows", noun: ["block of chairs", "blocks of chairs"], code: "th", w: 5.5, h: 3.6, tables: 0 },
    cabaret: { label: "Cabaret, 6 facing the front", noun: ["cabaret table of 6", "cabaret tables of 6"], code: "ca", w: 2.8, h: 2.8, tables: 1 },
    classroom: { label: "Classroom, desks in rows", noun: ["desk row of 6", "desk rows of 6"], code: "cr", w: 3.6, h: 1.4, tables: 2 },
    ushape: { label: "U-shape, 24 per U", noun: ["U-shape of 24", "U-shapes of 24"], code: "us", w: 6, h: 5.4, tables: 10 },
    cocktail: { label: "Cocktail, high tables for 5", noun: ["high table for 5", "high tables for 5"], code: "ht", w: 1.8, h: 1.8, tables: 1 },
    lounge: { label: "Lounge sets of 5", noun: ["lounge set of 5", "lounge sets of 5"], code: "lo", w: 3.4, h: 2.6, tables: 1 },
  };
  for (const k in SEATING) KINDS[k] = { ...SEATING[k], short: "", label: { round: "Round table", rect: "Long table", theatre: "Chair block", cabaret: "Cabaret table", classroom: "Desk row", ushape: "U-shape", cocktail: "High table", lounge: "Lounge" }[k], code: "s" + k[0] + k[1], seats: true, auto: true };
  const BY_CODE = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [v.code, k]));
  const PALETTE = Object.keys(KINDS).filter((k) => !KINDS[k].auto);
  const isSeat = (e) => !!KINDS[e.kind].auto;

  const many = (space, each) => max(1, floor(space / each + EPS));
  const COL = { theatre: 0.55 }, ROW = 0.9;
  /* Seats follow size, so a longer table or a wider block really holds more people. */
  function seatsOf({ kind, w, h }) {
    if (KINDS[kind].rows || kind === "theatre") return many(w, COL[kind] || 0.6) * many(h, ROW);
    switch (kind) {
      case "round": return clamp(round(PI * (w - 1) / 0.565), 2, 20);
      case "cabaret": return clamp(round(PI * (w - 1) / 0.565 * 0.6), 2, 12);
      case "rect": return many(w, 0.6) * 2;
      case "classroom": return many(w, 0.6);
      case "ushape": return many(w - 1.2, 0.6) + 2 * many(h - 0.6, 0.6);
      case "cocktail": return clamp(round((w - 1.1) * PI / 0.44), 2, 12);
      case "lounge": case "loungeset": return 2 + many(w - 1.3, 0.7);
      case "headtable": return many(w, 0.65);
      case "sweetheart": case "couple": return 2;
      default: return 0;
    }
  }
  /* Where people sit or stand at an element: [x, y, facing] in the element's own space. Facing 0 looks at the focal area. */
  function chairsOf(e) {
    const { kind, w, h } = e, n = seatsOf(e), out = [], face = (x, y) => [x, y, atan2(-x, y) / RAD];
    if (KINDS[kind].rows || kind === "theatre") {
      const cw = COL[kind] || 0.6, cols = many(w, cw), rows = many(h, ROW), px = w / cols, py = h / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push([(c + 0.5) * px - w / 2, (r + 0.5) * py - h / 2 + 0.08, 0]);
      return out;
    }
    const line = (count, len, f) => { for (let i = 0; i < count; i++) out.push(f(((i + 0.5) / count - 0.5) * len)); };
    switch (kind) {
      case "round": case "cocktail": for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI, R = w / 2 - (kind === "round" ? 0.25 : 0.3); out.push(face(cos(a) * R, sin(a) * R)); } break;
      case "cabaret": for (let i = 0; i < n; i++) { const a = (-18 + 216 * i / max(1, n - 1)) * RAD, R = w / 2 - 0.25; out.push(face(cos(a) * R, sin(a) * R)); } break;
      case "rect": line(n / 2, w, (x) => [x, -h / 2 + 0.3, 180]); line(n / 2, w, (x) => [x, h / 2 - 0.3, 0]); break;
      case "classroom": line(n, w, (x) => [x, h / 2 - 0.35, 0]); break;
      case "ushape": { const side = many(h - 0.6, 0.6); line(side, h - 0.6, (y) => [-w / 2 + 0.3, y - 0.3, 90]); line(side, h - 0.6, (y) => [w / 2 - 0.3, y - 0.3, 270]); line(n - 2 * side, w - 1.2, (x) => [x, h / 2 - 0.3, 0]); break; }
      case "lounge": case "loungeset": line(n - 2, w - 1.3, (x) => [x, h / 2 - 0.45, 0]); out.push([-w / 2 + 0.45, -h / 2 + 0.75, 90], [w / 2 - 0.45, -h / 2 + 0.75, 270]); break;
      case "sweetheart": case "couple": case "headtable": line(n, kind === "headtable" ? w : min(w, 1.5), (x) => [x, kind === "couple" ? 0 : -h / 2 + 0.35, 180]); break;
    }
    return out;
  }
  const hasChairs = (kind) => !["cocktail", "lounge", "loungeset", "couple"].includes(kind);

  /* The shapes of an element in its own space. t: r (rectangle) or c (circle). z0 to z1 is the height, c the colour. */
  function partsOf(e, s) {
    const { kind, w, h } = e, p = [];
    const R = (x, y, bw, bh, z0, z1, c, o) => p.push({ t: "r", x, y, w: max(0.05, bw), h: max(0.05, bh), z0, z1, c, ...o });
    const C = (x, y, r, z0, z1, c, o) => p.push({ t: "c", x, y, r: max(0.05, r), z0, z1, c, ...o });
    const flowers = (x, y, z, r = 0.16) => C(x, y, r, z, z + r * 2, "c3");
    const low = { low: true };
    if (KINDS[kind].rows) {
      if (kind === "choir") { const rows = many(h, ROW), d = h / rows; for (let i = 0; i < rows; i++) R(0, -h / 2 + (i + 0.5) * d, w, d, 0, 0.25 * (i + 1), "deck", low); }
      else R(0, 0, w, h, 0, 0.03, kind === "mourners" ? "c3" : "c1", low);
      return p;
    }
    switch (kind) {
      case "round": C(0, 0, w / 2 - 0.5, 0, 0.75, "c1"); C(0, 0, (w / 2 - 0.5) * 0.45, 0.75, 0.77, "c3"); flowers(0, 0, 0.77, 0.2); break;
      case "cabaret": C(0, 0, w / 2 - 0.5, 0, 0.75, "c1"); C(0, 0, 0.12, 0.75, 1, "c3"); break;
      case "rect": R(0, 0, w, h - 1.2, 0, 0.75, "c1"); R(0, 0, w, 0.28, 0.75, 0.77, "c3"); flowers(-w / 4, 0, 0.77, 0.13); flowers(w / 4, 0, 0.77, 0.13); break;
      case "classroom": R(0, -h / 2 + 0.3, w, 0.5, 0, 0.75, "c1"); R(0, -h / 2 + 0.08, w, 0.06, 0.3, 0.75, "c3"); break;
      case "ushape": R(-w / 2 + 0.95, -0.3, 0.7, h - 0.6, 0, 0.75, "c1"); R(w / 2 - 0.95, -0.3, 0.7, h - 0.6, 0, 0.75, "c1"); R(0, h / 2 - 0.95, w - 2.6, 0.7, 0, 0.75, "c1"); flowers(0, h / 2 - 0.95, 0.75, 0.14); break;
      case "cocktail": C(0, 0, (w - 1.1) / 2, 0, 1.1, "c1"); flowers(0, 0, 1.1, 0.1); break;
      case "lounge": case "loungeset":
        R(0, h / 2 - 0.45, w - 1.2, 0.8, 0, 0.42, "c1"); R(0, h / 2 - 0.1, w - 1.2, 0.16, 0.42, 0.85, "c1");
        R(-w / 2 + 0.45, -h / 2 + 0.75, 0.8, 0.85, 0, 0.42, "c2"); R(w / 2 - 0.45, -h / 2 + 0.75, 0.8, 0.85, 0, 0.42, "c2"); R(0, -0.15, 1, 0.6, 0, 0.36, "c3"); break;
      case "stage": R(0, 0, w, h, 0, DECK, "deck", low); R(0, h / 2 - 0.04, w, 0.08, 0, DECK, "c1", low); R(0, h / 2 + 0.2, min(1.8, w / 3), 0.4, 0, 0.3, "deck", low); break;
      case "sweetheart": case "headtable": R(0, h / 2 - 0.45, w, 0.8, 0, 0.76, "c1"); R(0, h / 2 - 0.03, w, 0.06, 0.4, 0.78, "c3"); for (let x = -w / 2 + 0.5; x <= w / 2 - 0.4; x += 1.4) flowers(x, h / 2 - 0.4, 0.76); break;
      case "couple": for (const x of [-0.42, 0.42]) { R(x, 0, 0.7, 0.65, 0, 0.48, "c1"); R(x, -0.36, 0.76, 0.12, 0, 1.65, "c3"); } for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) { C(x, 0.1, 0.18, 0, 0.8, "c2"); flowers(x, 0.1, 0.8, 0.24); } break;
      case "backdrop": {
        const style = s ? DECOR[s.decor].back : "drape", n = clamp(round(w / (style === "panel" ? 1.4 : style === "weave" ? 0.35 : 0.6)), 3, 40), d = w / n, seq = { drape: ["c1", "c2"], arch: ["c1", "c1", "c2"], panel: ["c1", "c2", "c1"], wood: ["c1", "wood"], weave: ["c1", "c2", "c1", "c3"] }[style];
        for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1, top = style === "arch" ? 1.9 + 1.5 * sqrt(max(0, 1 - t * t)) : style === "panel" ? (i % 2 ? 2.5 : 3.1) : 3; if (style === "weave") { R(-w / 2 + (i + 0.5) * d, 0, d, h * 0.5, 0, 1.5, seq[i % 4]); R(-w / 2 + (i + 0.5) * d, 0, d, h * 0.5, 1.5, 3, seq[(i + 2) % 4]); } else R(-w / 2 + (i + 0.5) * d, 0, d, h * 0.5, 0, top, seq[i % seq.length]); }
        for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) { C(x, h * 0.3, 0.2, 0, 0.6, "c2"); flowers(x, h * 0.3, 0.6, 0.28); }
        if (style === "drape" || style === "wood") R(0, h * 0.3, w, 0.08, 2.75, 3.05, "c3");
        if (s && s.preset === "church") { R(0, h * 0.4, 0.16, 0.08, 1.1, 2.9, "gold"); R(0, h * 0.4, 0.95, 0.08, 2.2, 2.36, "gold"); }
        break;
      }
      case "dance": { const n = clamp(round(w), 2, 12), m = clamp(round(h), 2, 12), a = w / n, b = h / m; R(0, 0, w, h, 0, 0.03, "c3", low); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) R(-w / 2 + (i + 0.5) * a, -h / 2 + (j + 0.5) * b, a - 0.06, b - 0.06, 0.03, 0.05, (i + j) % 2 ? "#1C1B22" : "#E8E3DA", low); break; }
      case "aisle": R(0, 0, w, h, 0, 0.03, "c3", low); R(0, 0, w * 0.8, h, 0.03, 0.04, "c1", low); break;
      case "cake": C(0, 0, min(w, h) / 2 - 0.05, 0, 0.75, "c1"); C(0, 0, min(w, h) * 0.25, 0.75, 1.05, "white"); C(0, 0, min(w, h) * 0.18, 1.05, 1.35, "c3"); C(0, 0, min(w, h) * 0.11, 1.35, 1.65, "white"); break;
      case "gifts": R(0, 0, w, h, 0, 0.75, "c1"); R(-w / 4, 0, 0.42, 0.4, 0.75, 1.1, "c3"); R(w / 6, 0.05, 0.5, 0.36, 0.75, 1, "c2"); break;
      case "dj": R(0, 0, w - 1.2, h * 0.6, 0, 1, "dark"); R(0, h * 0.3 + 0.02, w - 1.2, 0.05, 0.1, 0.95, "c3"); R(-w / 2 + 0.28, 0, 0.5, 0.5, 0, 1.9, "dark"); R(w / 2 - 0.28, 0, 0.5, 0.5, 0, 1.9, "dark"); break;
      case "speakers": R(0, 0, w, h * 0.8, 0, 2.1, "dark"); R(0, h * 0.4, w * 0.7, 0.05, 0.3, 1.8, "steel"); break;
      case "light": R(0, 0, 0.1, 0.1, 0, 3, "steel"); R(0, 0, w, 0.12, 2.9, 3.02, "steel"); R(-w / 2 + 0.12, 0, 0.24, 0.24, 2.65, 2.95, "c3"); R(w / 2 - 0.12, 0, 0.24, 0.24, 2.65, 2.95, "c3"); break;
      case "booth": R(0, -h / 2 + 0.08, w, 0.12, 0, 2.3, "c1"); R(0, 0, w, h, 0, 0.03, "c2", low); C(w / 2 - 0.3, h / 2 - 0.3, 0.1, 0, 1.5, "dark"); C(-w / 2 + 0.3, -h / 2 + 0.4, 0.2, 0, 1.2, "c3"); break;
      case "catering": R(0, 0, w, h, 0, 0.85, "c1"); for (let x = -w / 2 + 0.5; x <= w / 2 - 0.4; x += 0.8) R(x, 0, 0.55, 0.45, 0.85, 1.12, "steel"); break;
      case "bar": R(0, 0, w, h * 0.55, 0, 1.12, "wood"); R(0, h * 0.28, w, 0.06, 0.2, 1, "c3"); R(0, -h / 2 + 0.12, w * 0.8, 0.2, 0, 1.7, "dark"); break;
      case "dowry": R(0, 0, w, h * 0.75, 0, 0.6, "c1"); for (let i = 0, n = many(w, 0.65); i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; if (i % 3 === 1) R(x, 0, 0.42, 0.4, 0.6, 1.05, "c2"); else C(x, 0, 0.22, 0.6, i % 3 ? 0.85 : 1.15, i % 2 ? "c3" : "gold"); } break;
      case "altar": R(0, 0, w, h * 0.8, 0, 1, "c1"); R(0, h * 0.41, w * 0.3, 0.04, 0.1, 1.01, "c3"); C(-w / 3, 0, 0.06, 1, 1.4, "gold"); C(w / 3, 0, 0.06, 1, 1.4, "gold"); break;
      case "pulpit": R(0, 0, w * 0.8, h * 0.7, 0, 1.2, "wood"); R(0, h * 0.36, w * 0.4, 0.04, 0.3, 1.1, "c3"); break;
      case "lectern": R(0, 0, w * 0.55, h * 0.5, 0, 1.15, "dark"); R(0, h * 0.27, w * 0.4, 0.04, 0.6, 1.05, "c3"); break;
      case "coffin": R(0, 0, w, h, 0, 0.05, "c3", low); R(0, 0, w * 0.72, h * 0.42, 0.05, 0.55, "c2"); R(0, 0, w * 0.68, h * 0.38, 0.55, 1.05, "wood"); R(0, 0, w * 0.25, h * 0.2, 1.05, 1.2, "c3"); for (const x of [-w / 2 + 0.18, w / 2 - 0.18]) { C(x, 0, 0.12, 0, 0.8, "c2"); flowers(x, 0, 0.8, 0.22); } break;
      case "portrait": R(0, 0, w * 0.85, 0.1, 0.7, 2.1, "gold"); R(0, 0.06, w * 0.68, 0.06, 0.85, 1.95, "#5B5148"); R(0, -0.05, 0.1, 0.3, 0, 0.7, "dark"); C(-w / 2 + 0.15, h * 0.25, 0.15, 0, 0.5, "c3"); C(w / 2 - 0.15, h * 0.25, 0.15, 0, 0.5, "c3"); break;
      case "screen": R(0, 0, w, h * 0.4, 0.7, 0.7 + min(3, w * 0.56), "dark"); R(0, h * 0.24, w * 0.95, 0.04, 0.8, 0.6 + min(3, w * 0.56), "glass"); break;
      case "registration": R(0, 0, w, h * 0.65, 0, 0.78, "c1"); R(0, h * 0.33, w, 0.05, 0.15, 0.7, "c3"); R(-w / 4, 0, 0.35, 0.25, 0.78, 0.98, "dark"); break;
      case "entrance": case "exit": R(-w / 2 + 0.09, 0, 0.18, h, 0, 2.4, kind === "exit" ? "green" : "c3"); R(w / 2 - 0.09, 0, 0.18, h, 0, 2.4, kind === "exit" ? "green" : "c3"); R(0, 0, w, h * 0.7, 2.2, 2.45, kind === "exit" ? "green" : "c3"); break;
      case "pool": R(0, 0, w, h, 0, 0.12, "stone", low); R(0, 0, w - 0.7, h - 0.7, 0.12, 0.14, "#2E8FB0", low); R(0, 0, w - 1.6, h - 1.6, 0.14, 0.15, "#49A9C6", low); break;
      case "display": R(0, 0, w, h, 0, 0.8, "c1"); R(0, h / 2, w, 0.05, 0.1, 0.7, "c3"); R(0, 0, w * 0.5, h * 0.5, 0.8, 1.35, "c3"); break;
      case "generator": R(0, 0, w, h, 0.1, 1.35, "#B8892B"); R(w / 4, 0, 0.5, h * 0.8, 1.35, 1.5, "dark"); break;
      case "toilets": for (const x of [-w / 4, w / 4]) { R(x, 0, w / 2 - 0.15, h, 0, 2.3, "#5B7F95"); R(x, h / 2, w / 4, 0.05, 0.1, 2, "white"); } break;
      case "parking": R(0, 0, w, h, 0, 0.02, "#3A3B42", low); for (let i = 0, n = many(w, 2.5); i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; R(x, 0, 1.6, h - 0.5, 0.15, 0.85, i % 2 ? "#8B2F33" : "#A9B0B8"); R(x, 0.1, 1.4, (h - 0.5) * 0.55, 0.85, 1.35, "dark"); } break;
    }
    return p;
  }

  /* ---------- geometry shared by both views and by the checks ---------- */
  const toWorld = (e, x, y) => { const c = cos(e.rot * RAD), n = sin(e.rot * RAD); return [e.x + x * c - y * n, e.y + x * n + y * c]; };
  const corners = (e, pad = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toWorld(e, a * (e.w / 2 + pad), b * (e.h / 2 + pad)));
  const inside = (e, x, y, pad = 0) => { const c = cos(-e.rot * RAD), n = sin(-e.rot * RAD), dx = x - e.x, dy = y - e.y; return abs(dx * c - dy * n) <= e.w / 2 + pad && abs(dx * n + dy * c) <= e.h / 2 + pad; };
  const bounds = (e) => { const c = abs(cos(e.rot * RAD)), n = abs(sin(e.rot * RAD)); return [e.w * c + e.h * n, e.w * n + e.h * c]; };
  function overlap(a, b, pad = 0) {
    const A = corners(a, pad), B = corners(b);
    for (const r of [a.rot, a.rot + 90, b.rot, b.rot + 90]) {
      const x = cos(r * RAD), y = sin(r * RAD), pa = A.map((p) => p[0] * x + p[1] * y), pb = B.map((p) => p[0] * x + p[1] * y);
      if (max(...pa) <= min(...pb) + 0.02 || max(...pb) <= min(...pa) + 0.02) return false;
    }
    return true;
  }
  /* Keeps an element inside the venue. Doors stay on the edge. Generator, toilets and parking may sit just outside. */
  function fit(s, e) {
    const k = KINDS[e.kind], W = s.w, L = s.l; e = { ...e, w: r2(e.w), h: r2(e.h), rot: ((round(e.rot) % 360) + 360) % 360 };
    if (k.wall) {
      const x = clamp(e.x, 0, W), y = clamp(e.y, 0, L), side = [[y, "t"], [L - y, "b"], [x, "l"], [W - x, "r"]].sort((a, b) => a[0] - b[0])[0][1], flat = side === "t" || side === "b", half = e.w / 2;
      return { ...e, rot: flat ? 0 : 90, x: r2(flat ? clamp(x, half, max(half, W - half)) : side === "l" ? 0 : W), y: r2(flat ? (side === "t" ? 0 : L) : clamp(y, half, max(half, L - half))) };
    }
    const [bw, bh] = bounds(e), m = k.out ? MARGIN - 0.2 : 0, hold = (v, size, len) => (size > len + 2 * m ? len / 2 : clamp(v, size / 2 - m, len + m - size / 2));
    return { ...e, x: r2(hold(e.x, bw, W)), y: r2(hold(e.y, bh, L)) };
  }
  const make = (kind, x, y, o = {}) => ({ id: "", kind, label: KINDS[kind].label, x, y, w: KINDS[kind].w, h: KINDS[kind].h, rot: 0, locked: false, ...o });
  /* Ids and labels are given in order, so a shared link gives the same names back. */
  function relabel(els) {
    const seen = {}, total = {}; let seat = 0;
    els.forEach((e) => (total[e.kind] = (total[e.kind] || 0) + 1));
    return els.map((e) => {
      const n = (seen[e.kind] = (seen[e.kind] || 0) + 1), k = KINDS[e.kind], out = { ...e, label: k.auto ? `${k.label} ${++seat}` : total[e.kind] > 1 ? `${k.label} ${n}` : k.label };
      const count = seatsOf(e); if (count) out.count = count; return out;
    });
  }
  const withIds = (els) => { const used = new Set(els.map((e) => e.id).filter(Boolean)); let n = 1; return els.map((e) => { if (e.id) return e; while (used.has("e" + n)) n++; used.add("e" + n); return { ...e, id: "e" + n }; }); };
  const finish = (s, els) => ({ ...s, elements: relabel(withIds(els.map((e) => fit(s, e)))) });

  /* ---------- presets ---------- */
  /* features(W, L, guests): the fixed items for this event, as [kind, x, y, w, h, rotation].
     moment: [id, name, what happens, light level, light colour, beam strength, share seated, standing crowd, focus]
     standing crowd: below 1 is a share of the guests, 1 or more is a number of people. */
  const doors = (W, L) => [["entrance", W / 2, L], ["exit", 0, L * 0.62], ["exit", W, L * 0.62]];
  const PRESETS = {
    wedding: {
      label: "Wedding", cat: "wedding", focal: "sweetheart", venue: "hall", canopy: "none", seating: "round", decor: "whitegold", guests: 150, w: 25, l: 21, crowd: ["#F1E7D6", "#A33B52", "#2E4D6B", "#C08A3E", "#4E6B4A"],
      about: "Couple at the front, dance floor in the middle, round tables all around.",
      needs: ["venue", "decor", "catering", "dj", "mc", "photo", "seats"],
      tips: ["Keep the dance floor between the couple and the tables, so nobody misses the first dance.", "Put the photo booth near the entrance. It keeps early guests busy.", "Warm light on the couple helps the camera. Save the moving beams for the dancing."],
      features(W, L, g) {
        const c = W / 2, d = clamp(round(sqrt(g * 0.23)), 3, min(10, W * 0.32, L * 0.36)), y = 3.6 + d / 2, foot = y + d / 2;
        return [["dance", c, y, d, d], ["aisle", c, (foot + L) / 2 + 0.1, 1.5, max(2, L - foot - 0.6)], ["backdrop", c, 0.5, min(7, W * 0.4)], ["sweetheart", c, 2], ["cake", c + min(4.6, W * 0.2), 1.8], ["gifts", c - min(4.6, W * 0.2), 1.6], ["dj", W - 2, 1.4], ["light", c - d / 2 - 1, 3.6], ["light", c + d / 2 + 1, 3.6], ["light", c - d / 2 - 1, foot], ["light", c + d / 2 + 1, foot], ["booth", 1.6, L - 1.3], ["bar", W - 1.9, L - 0.9, 3, 1.1], ["catering", 0.8, L * 0.36, 4, 1, 90], ...doors(W, L), ["generator", W + 1.7, 2.2, 2.4, 1.3, 90], ["toilets", W + 1.8, L - 2]];
      },
      moments: [
        ["arrival", "Guest arrival", "Guests come in to warm light, find their tables and stop at the photo booth.", 0.8, "warm", 0.25, 0.4, { entrance: 0.08, booth: 6, bar: 6 }, ["entrance", "booth"]],
        ["ceremony", "Ceremony", "The room is seated. Soft, still light holds on the couple and the backdrop.", 0.62, "white", 0.5, 1, { sweetheart: 3 }, ["sweetheart", "backdrop"]],
        ["entrance", "Grand entrance", "The room dims and the light walks the couple down the aisle.", 0.38, "accent", 0.9, 1, { aisle: 2 }, ["aisle", "entrance"]],
        ["firstdance", "First dance", "One pool of light in the middle of a dark room. Two people in it.", 0.25, "warm", 1, 0.95, { dance: 2 }, ["dance"]],
        ["party", "Open dance floor", "Tables empty, the DJ takes over and every beam points at the floor.", 0.2, "accent", 1, 0.3, { dance: 0.5, dj: 1, bar: 6 }, ["dance", "dj"]],
        ["cake", "Cake and closing", "Light comes back up for the cake, the thank you and the last photos.", 0.7, "warm", 0.45, 0.85, { cake: 6 }, ["cake", "sweetheart"]],
      ],
    },
    traditional: {
      label: "Traditional marriage", cat: "wedding", focal: "dowry", venue: "compound", canopy: "stretch", seating: "rect", decor: "kente", guests: 120, w: 24, l: 19, crowd: ["#E0A526", "#1F7A3D", "#C2272D", "#F1E7D6", "#4B2A86"],
      about: "Two families face each other across the dowry display, with the couple at the front.",
      needs: ["venue", "decor", "catering", "dj", "mc", "photo", "canopy", "seats", "generator"],
      tips: ["Seat the two families facing each other, with the dowry display between them.", "Leave space in front of the couple for the okyeame, the gifts and the photographers.", "Keep the canopy sides high enough for the bride's entrance and for air."],
      features(W, L) {
        const c = W / 2, side = min(6.2, W * 0.27);
        return [["aisle", c, L / 2 + 3.4, 1.5, max(2, L - 7.6)], ["backdrop", c, 0.5, min(5.2, W * 0.24)], ["couple", c, 1.9], ["dowry", c, 4.7, min(4.2, W * 0.2)], ["family", c - side, 4, 5.4, 2.7, 90], ["family", c + side, 4, 5.4, 2.7, 270], ["gifts", c + min(3.7, W * 0.155), 0.9], ["dj", W - 2, 1.4], ["light", c - 2.9, 2.6], ["light", c + 2.9, 2.6], ["light", 0.9, 0.9], ["light", W - 0.9, L * 0.45], ["catering", 2.6, L - 0.9, 4, 1], ["bar", W - 2.2, L - 0.9], ...doors(W, L), ["generator", W + 1.7, 2.2, 2.4, 1.3, 90], ["toilets", W + 1.8, L - 2], ["parking", -1.8, L - 2.7, 5, 2.6, 90]];
      },
      moments: [
        ["arrival", "Family arrival", "The two families arrive, greet and take their seats facing each other.", 0.85, "white", 0.2, 0.55, { entrance: 0.1 }, ["entrance", "family"]],
        ["knocking", "Knocking and introductions", "The spokespeople stand and the families introduce themselves.", 0.75, "white", 0.4, 0.95, { dowry: 4 }, ["family"]],
        ["dowry", "Presentation of gifts", "The dowry items are shown and accepted. Light stays on the display.", 0.6, "warm", 0.75, 0.95, { dowry: 8 }, ["dowry"]],
        ["bride", "Bride's entrance", "The bride comes down the aisle with her friends, dancing all the way.", 0.45, "accent", 0.95, 0.9, { aisle: 8 }, ["aisle", "entrance"]],
        ["blessing", "Rings and blessing", "The couple sit together while the elders pray over them.", 0.6, "warm", 0.7, 1, { couple: 4 }, ["couple", "backdrop"]],
        ["feast", "Food and highlife", "Plates go round, the band or DJ plays and people dance in the open space.", 0.5, "accent", 0.7, 0.6, { aisle: 0.15, catering: 10, dj: 1 }, ["catering", "aisle", "dj"]],
      ],
    },
    funeral: {
      label: "Funeral", cat: "funeral", focal: "coffin", venue: "compound", canopy: "aframe", seating: "theatre", decor: "funeral", guests: 200, w: 26, l: 20, crowd: ["#17171A", "#17171A", "#8E1219", "#EDEAE2", "#2A2A30"],
      about: "Coffin and portrait at the front, chief mourners beside them, quiet rows behind.",
      needs: ["venue", "decor", "catering", "dj", "mc", "photo", "canopy", "seats", "toilets", "security"],
      tips: ["Keep a wide, clear way past the coffin so the viewing line never stops.", "Seat the chief mourners beside the family, close enough to be greeted.", "Use still, soft light. No strobes, fog or moving beams."],
      features(W, L) {
        const c = W / 2, side = min(7, W * 0.27);
        return [["aisle", c, L / 2 + 2.3, 1.8, max(2, L - 5.4)], ["backdrop", c, 0.5, min(6, W * 0.32)], ["coffin", c, 2.5], ["portrait", c - 3.2, 1.6], ["lectern", c + 3.1, 1.9], ["mourners", c - side, 3.1, 4.8, 2.7, 90], ["clergy", c + side, 3.1, 3.6, 1.8, 270], ["speakers", 1, 0.9], ["speakers", W - 1, 0.9], ["light", c - 4, 0.8], ["light", c + 4, 0.8], ["registration", c - 4.6, L - 1], ["catering", W - 2.8, L - 0.9, 4, 1], ...doors(W, L), ["generator", W + 1.7, 2.2, 2.4, 1.3, 90], ["toilets", W + 1.8, L - 2], ["parking", -1.8, L - 2.7, 5, 2.6, 90]];
      },
      moments: [
        ["arrival", "Family arrival", "The family takes its place. Guests sign in and sit down quietly.", 0.7, "white", 0.2, 0.5, { entrance: 0.06, registration: 5 }, ["mourners", "registration"]],
        ["viewing", "Viewing", "Guests file past the coffin and greet the chief mourners.", 0.55, "white", 0.5, 0.75, { coffin: 10 }, ["coffin", "portrait"]],
        ["tributes", "Tributes", "One steady light on the speaker and the portrait. The rest stays low.", 0.45, "warm", 0.6, 1, { lectern: 1 }, ["lectern", "portrait"]],
        ["farewell", "Final farewell", "The closing prayer. Everyone turns to the coffin and the way out is clear.", 0.35, "white", 0.75, 1, { coffin: 6 }, ["coffin", "aisle"]],
      ],
    },
    church: {
      label: "Church program", cat: "church", focal: "altar", venue: "church", canopy: "none", seating: "theatre", decor: "church", guests: 250, w: 28, l: 23, crowd: ["#EDEAE2", "#5B7DB8", "#C08A3E", "#7A3B52", "#33405A"],
      about: "Altar and pulpit on a low platform, choir and clergy at the sides, rows for the congregation.",
      needs: ["venue", "decor", "dj", "mc", "photo", "security"],
      tips: ["Light the preacher's face first. Colour behind comes second.", "Keep the choir where they can see the pulpit and hear the keyboard.", "Leave the front of the platform clear for the altar call."],
      features(W, L) {
        const c = W / 2, sw = min(12, W * 0.44), side = (W - sw) / 2, cw = max(1.8, min(5.4, side - 1.6));
        return [["stage", c, 2.5, sw, 4.2], ["aisle", c, L / 2 + 3.2, 1.8, max(2, L - 7.2)], ["backdrop", c, 0.7, min(6, sw * 0.6)], ["altar", c, 2.2], ["pulpit", c + sw * 0.28, 3.5], ["clergy", side / 2, 2.4, min(4.2, cw), 1.8], ["choir", W - side / 2, 2.4, cw, 2.7], ["speakers", c - sw / 2 - 0.6, 4.9], ["speakers", c + sw / 2 + 0.6, 4.9], ["light", c - sw / 2 + 0.6, 0.9], ["light", c + sw / 2 - 0.6, 0.9], ["light", 0.7, L * 0.3], ["light", W - 0.7, L * 0.3], ["dj", W - 2, L - 1.2], ["registration", c - 4.4, L - 1], ...doors(W, L), ["toilets", W + 1.8, L - 4], ["parking", -1.8, L - 2.7, 5, 2.6, 90]];
      },
      moments: [
        ["gathering", "Gathering", "House light is up. Ushers seat people and visitors are welcomed.", 0.9, "white", 0.15, 0.55, { entrance: 0.06, registration: 3 }, ["entrance"]],
        ["worship", "Praise and worship", "Colour rises behind the choir and the whole room stands to sing.", 0.42, "accent", 0.9, 1, { altar: 5 }, ["choir", "altar"]],
        ["message", "Message", "Clear, still light on the pulpit. Nothing moves behind the preacher.", 0.7, "white", 0.5, 1, { pulpit: 1 }, ["pulpit"]],
        ["altarcall", "Altar call", "People come forward. The light softens around the front.", 0.45, "warm", 0.7, 0.85, { stage: 0.08 }, ["altar", "stage"]],
        ["benediction", "Benediction", "Light lifts for the blessing, then opens the way to the doors.", 0.85, "white", 0.3, 0.9, { pulpit: 1 }, ["pulpit", "aisle"]],
      ],
    },
    corporate: {
      label: "Corporate event", cat: "corporate", focal: "screen", venue: "hall", canopy: "none", seating: "cabaret", decor: "modern", guests: 100, w: 25, l: 22, crowd: ["#2B2D33", "#33405A", "#E9E9E6", "#5E646E", "#C41351"],
      about: "Screen and low stage at the front, cabaret tables with every seat facing it, registration at the door.",
      needs: ["venue", "decor", "catering", "dj", "mc", "photo", "seats", "security"],
      tips: ["Cabaret seating keeps every back off the screen.", "Place registration inside the door with room for a short queue.", "Keep bright light off the screen and even light on the speaker."],
      features(W, L) {
        const c = W / 2, sw = min(8, W * 0.36);
        return [["stage", c, 2, sw, 3], ["screen", c, 0.9, min(5, sw * 0.65)], ["lectern", c + sw * 0.36, 2.5], ["speakers", c - sw / 2 - 0.8, 1.6], ["speakers", c + sw / 2 + 0.8, 1.6], ["light", c - sw / 2 - 0.8, 3.6], ["light", c + sw / 2 + 0.8, 3.6], ["dj", W - 2, L - 1.2], ["registration", c - 4.2, L - 1.1, 3], ["catering", 0.8, L * 0.4, 4, 1, 90], ["booth", 1.8, L - 1.3], ...doors(W, L), ["generator", W + 1.7, 2.2, 2.4, 1.3, 90], ["toilets", W + 1.8, L - 2]];
      },
      moments: [
        ["registration", "Registration", "Guests check in, collect badges and get coffee.", 0.9, "white", 0.15, 0.35, { registration: 0.12, catering: 8 }, ["registration", "entrance"]],
        ["opening", "Opening session", "The room settles and the host opens from the stage.", 0.65, "white", 0.5, 1, { lectern: 1 }, ["stage", "lectern"]],
        ["keynote", "Keynote", "Room light drops so the screen reads well. The speaker stays lit.", 0.38, "white", 0.7, 1, { lectern: 1 }, ["screen", "lectern"]],
        ["awards", "Awards", "Brand colour comes up and winners walk to the stage.", 0.45, "accent", 0.95, 0.95, { stage: 5 }, ["stage"]],
        ["networking", "Networking", "Light lifts and people move between the food, the tables and the photo wall.", 0.75, "warm", 0.3, 0.4, { catering: 0.14, booth: 8 }, ["catering", "booth"]],
      ],
    },
    birthday: {
      label: "Birthday", cat: "wedding", focal: "cake", venue: "garden", canopy: "pagoda", seating: "cocktail", decor: "blackgold", guests: 80, w: 20, l: 20, crowd: ["#D9A83F", "#1B1A1F", "#C41351", "#F1E7D6", "#2E6B78"],
      about: "The cake is the star, with lounge corners, high tables and a small dance floor.",
      needs: ["venue", "decor", "catering", "dj", "photo", "canopy", "generator", "toilets"],
      tips: ["Put the cake in front of the backdrop so every photo looks finished.", "Mix lounge sets for older guests with high tables for everyone else.", "Keep the bar away from the cake so the queue stays out of the photos."],
      features(W, L, g) {
        const c = W / 2, d = clamp(round(sqrt(g * 0.23)), 3, min(8, W * 0.34, L * 0.36));
        return [["dance", c, 4.6 + d / 2, d, d], ["backdrop", c, 0.5, min(5, W * 0.4)], ["cake", c, 2.2, 1.8, 1.8], ["gifts", c - 3.2, 1.6], ["loungeset", 2.2, 5, 3.4, 2.6, 90], ["loungeset", W - 2.2, 5, 3.4, 2.6, 270], ["dj", W - 2.4, 1.4], ["light", c - d / 2 - 0.9, 4.2], ["light", c + d / 2 + 0.9, 4.2], ["light", 0.8, 0.8], ["booth", 1.6, L - 1.3], ["bar", W - 2, L - 0.9], ["catering", 0.8, L * 0.52, 3.2, 1, 90], ...doors(W, L), ["generator", W + 1.7, 2.2, 2.4, 1.3, 90], ["toilets", W + 1.8, L - 2]];
      },
      moments: [
        ["arrival", "Guest arrival", "Drinks in hand, photos first. Warm light over the garden.", 0.75, "warm", 0.3, 0.45, { entrance: 0.08, booth: 6, bar: 6 }, ["booth", "bar"]],
        ["celebrant", "Celebrant's entrance", "The light finds the celebrant at the entrance and follows them in.", 0.35, "accent", 0.95, 0.75, { entrance: 5 }, ["entrance", "dance"]],
        ["toast", "Toast", "Glasses up. The room gathers in front of the cake.", 0.55, "warm", 0.6, 0.6, { dance: 0.2 }, ["cake", "dance"]],
        ["cake", "Cake cutting", "Clean, bright light on the cake and the faces around it.", 0.65, "white", 0.85, 0.65, { cake: 9 }, ["cake", "backdrop"]],
        ["party", "Open dance floor", "Colour takes over and the dance floor fills.", 0.2, "accent", 1, 0.3, { dance: 0.5, dj: 1, bar: 5 }, ["dance", "dj"]],
      ],
    },
  };
  const MOMENT = (m) => ({ id: m[0], name: m[1], copy: m[2], level: m[3], tint: m[4], beam: m[5], seated: m[6], crowd: m[7], focus: m[8] });
  for (const k in PRESETS) PRESETS[k].moments = PRESETS[k].moments.map(MOMENT);
  /* ---------- event types ---------- */
  /* The six presets above are the scenes. Every event type in the list is one of them, or a scene with its own seating,
     decor, order of the day and starting budget. on and off change which budget lines start ticked, cost changes a starting
     figure, pri says what matters most. */
  const without = (base, ...kinds) => (W, L, g) => PRESETS[base].features(W, L, g).filter((f) => !kinds.includes(f[0]));
  const plus = (f, more) => (W, L, g) => [...f(W, L, g), ...more(W, L, g)];
  const concertStage = (W, L) => {
    const c = W / 2, sw = min(14, W * 0.46);
    return [["stage", c, 2.6, sw, 4.4], ["screen", c, 0.8, min(6, sw * 0.5)], ["dance", c, 7.9, sw * 0.8, 4.4], ["speakers", c - sw / 2 - 1, 3], ["speakers", c + sw / 2 + 1, 3], ["light", c - sw / 2 + 0.7, 0.9], ["light", c + sw / 2 - 0.7, 0.9], ["light", c - sw / 2 - 1, 5.4], ["light", c + sw / 2 + 1, 5.4], ["vip", W - 1.6, L * 0.4, 4.8, 1.8, 270], ["dj", W - 2, L - 1.2], ["bar", 2.2, L - 0.9], ["catering", 0.8, L * 0.42, 4, 1, 90], ["registration", c - 4.4, L - 1], ...doors(W, L), ["generator", W + 1.7, 2.2, 2.4, 1.3, 90], ["toilets", W + 1.8, L - 2], ["parking", -1.8, L - 2.7, 5, 2.6, 90]];
  };
  const PRI = { must: "Must have", nice: "Nice to have", opt: "Optional" };
  const BASE_PRI = { corporate: { led: "must", stage: "must" }, birthday: { cake: "must", attire: "nice" }, church: { decor: "nice" }, funeral: { cloth: "nice", portrait: "must" } };
  const TYPE_LIST = {
    wedding: ["wedding", "Weddings and family"], traditional: ["traditional", "Weddings and family"],
    engagement: ["wedding", "Weddings and family", {
      label: "Engagement", venue: "garden", canopy: "stretch", decor: "blush", guests: 80, w: 24, l: 22,
      about: "The couple at the front, a small dance floor, round tables under a stretch tent.", features: without("wedding", "booth"),
      tips: ["Keep the ring moment short and well lit, so every phone gets the picture.", "Leave space beside the couple for both sets of parents.", "A small guest list feels full in a small space. Do not over-size the tent."],
      off: ["registration", "officiant", "car", "planner", "elders", "video", "tradlist"], cost: { decor: 7000, attire: 3000 },
      moments: [["arrival", "Guest arrival", "Warm light and soft music while friends and family find a seat.", 0.8, "warm", 0.25, 0.45, { entrance: 0.08, bar: 5 }, ["entrance", "bar"]], ["welcome", "Welcome and prayer", "The families greet each other and an elder prays for the couple.", 0.7, "white", 0.4, 1, { sweetheart: 3 }, ["sweetheart"]], ["ring", "The ring", "The room goes quiet and one light holds on the couple.", 0.35, "warm", 1, 1, { dance: 2 }, ["dance"]], ["toast", "Toast and cake", "Glasses up, cake cut, photos with both families.", 0.65, "warm", 0.5, 0.85, { cake: 8 }, ["cake"]], ["party", "Dancing", "Colour comes up and friends fill the floor.", 0.25, "accent", 1, 0.35, { dance: 0.5, dj: 1 }, ["dance", "dj"]]],
    }],
    bridal: ["birthday", "Weddings and family", {
      label: "Bridal shower", rites: "Shower extras", focal: "backdrop", canopy: "stretch", seating: "lounge", decor: "blush", guests: 30, w: 18, l: 18,
      about: "Lounge corners around a flower backdrop, with games, gifts and photos.", features: without("birthday", "dance", "toilets"),
      needs: ["venue", "decor", "catering", "photo", "canopy", "generator"],
      tips: ["Put the bride's seat in front of the backdrop, facing the light.", "Keep one clear space in the middle for games.", "Lounge seats and low tables keep a small group close."],
      off: ["kids", "attire", "balloons", "dj"], on: ["smallchops", "favours"], cost: { decor: 3000, cake: 800 }, pri: { attire: "opt" },
      moments: [["arrival", "Guest arrival", "Friends arrive, take a drink and stop at the photo corner.", 0.85, "warm", 0.2, 0.5, { entrance: 4, booth: 5 }, ["booth", "entrance"]], ["games", "Games and stories", "Everyone gathers round for games and stories about the bride.", 0.7, "accent", 0.45, 0.9, { backdrop: 3 }, ["backdrop"]], ["gifts", "Gifts", "The bride opens her gifts while the photographer works.", 0.75, "warm", 0.6, 0.95, { gifts: 4 }, ["gifts"]], ["cake", "Cake and photos", "Bright, soft light on the cake and the whole group.", 0.7, "white", 0.8, 0.6, { cake: 10 }, ["cake", "backdrop"]]],
    }],
    babyshower: ["birthday", "Weddings and family", {
      label: "Baby shower", rites: "Shower extras", focal: "gifts", venue: "hall", canopy: "none", seating: "round", decor: "whitegold", guests: 50, w: 20, l: 19,
      about: "Gift table and cake at the front, round tables for games and food.", features: without("birthday", "dance", "bar", "generator", "toilets", "loungeset"),
      needs: ["venue", "decor", "catering", "photo", "seats"],
      tips: ["Give the parents to be a comfortable seat near the gift table.", "Keep the music low enough for people to talk.", "Plan the food early in the programme. Nobody should wait long to eat."],
      off: ["kids", "attire", "makeup", "dj"], on: ["smallchops", "favours"], cost: { decor: 3000, hall: 5000, cake: 900 },
      moments: [["arrival", "Guest arrival", "Guests bring gifts to the table and find a seat.", 0.85, "warm", 0.2, 0.55, { entrance: 5, gifts: 4 }, ["entrance", "gifts"]], ["games", "Games and advice", "Guessing games, laughter and advice from the mothers in the room.", 0.75, "white", 0.4, 1, { backdrop: 2 }, ["backdrop"]], ["gifts", "Opening gifts", "The parents open gifts while everyone watches.", 0.65, "warm", 0.7, 1, { gifts: 3 }, ["gifts"]], ["cake", "Cake and photos", "Clean light on the cake and the family photo.", 0.7, "white", 0.85, 0.7, { cake: 9 }, ["cake", "backdrop"]]],
    }],
    naming: ["birthday", "Weddings and family", {
      label: "Naming ceremony", rites: "Naming ceremony", focal: "couple", venue: "compound", canopy: "aframe", seating: "round", decor: "ghana", guests: 80, w: 22, l: 20,
      about: "The parents and baby at the front, family close by, round tables under a canopy.",
      features: plus(without("birthday", "dance", "bar", "booth", "loungeset", "cake"), (W) => [["couple", W / 2, 2], ["cake", W / 2 + 3.4, 1.8], ["family", 2.2, 4.4, 4.8, 2.7, 90]]),
      needs: ["venue", "decor", "catering", "photo", "canopy", "seats", "generator"],
      tips: ["Seat the elders where they can hear the name being given.", "Keep strong light and loud sound away from the baby.", "Set the naming items on a small table before the family arrives."],
      off: ["kids", "balloons", "favours", "attire", "makeup", "dj"], on: ["naming"], cost: { decor: 2500 }, pri: { naming: "must", cake: "nice" },
      moments: [["arrival", "Family arrival", "Both families arrive, greet and take their seats.", 0.85, "white", 0.2, 0.55, { entrance: 0.1 }, ["entrance", "family"]], ["naming", "Prayer and naming", "An elder or minister prays, and the name is given and announced.", 0.65, "white", 0.7, 1, { couple: 4 }, ["couple"]], ["blessings", "Blessings", "Elders and family bless the child and the parents.", 0.6, "warm", 0.6, 1, { couple: 7 }, ["couple", "family"]], ["gifts", "Gifts and photos", "Guests present their gifts and take photos with the family.", 0.75, "warm", 0.5, 0.75, { gifts: 6 }, ["gifts", "backdrop"]], ["food", "Food and music", "Plates go round and people celebrate together.", 0.8, "accent", 0.35, 0.7, { catering: 10 }, ["catering"]]],
    }],
    anniversary: ["wedding", "Weddings and family", {
      label: "Anniversary", decor: "emerald", guests: 100, w: 24, l: 20,
      about: "The couple at the front with room for tributes, a dance floor and round tables.",
      tips: ["Put old photos near the entrance. People will stand there and talk.", "Choose one or two speakers for tributes, and brief them.", "Play a song from the couple's own wedding for the first dance."],
      off: ["registration", "officiant", "rings", "car", "elders", "tradlist"], cost: { decor: 7000, attire: 3000, photo: 2500, video: 2500 }, pri: { attire: "nice" },
      moments: [["arrival", "Guest arrival", "Guests come in to warm light and photos from over the years.", 0.8, "warm", 0.25, 0.4, { entrance: 0.08, booth: 6 }, ["entrance", "booth"]], ["entrance", "The couple arrive", "Everyone stands as the couple walk in together.", 0.42, "accent", 0.9, 1, { aisle: 2 }, ["aisle"]], ["tributes", "Tributes and vows", "Family speak, and the couple renew their promises.", 0.55, "white", 0.6, 1, { sweetheart: 3 }, ["sweetheart"]], ["cake", "Cake and toast", "Glasses up and the cake is cut.", 0.68, "warm", 0.5, 0.85, { cake: 6 }, ["cake"]], ["dance", "Their dance", "The couple open the floor, then everyone joins them.", 0.28, "warm", 1, 0.5, { dance: 0.35, dj: 1 }, ["dance"]]],
    }],
    birthday: ["birthday", "Parties"],
    houseparty: ["birthday", "Parties", {
      label: "House party", rites: "Party extras", focal: "dance", venue: "compound", canopy: "aframe", decor: "modern", guests: 50, w: 17, l: 18,
      about: "A dance floor in the compound, high tables around it, food and drinks at the back.", features: without("birthday", "cake", "gifts", "backdrop", "booth", "toilets", "loungeset"),
      needs: ["catering", "dj", "canopy", "generator", "security"],
      tips: ["Tell the neighbours early, and agree when the music goes down.", "Turn the speakers in towards the dance floor, away from the street.", "Lock the rooms you do not want guests to use."],
      off: ["kids", "attire", "makeup", "balloons", "favours", "invites", "photo", "wrapping", "cake", "flowers"], cost: { decor: 1200, sound: 1500, dj: 1500 }, pri: { dj: "must", decor: "opt", photo: "opt" },
      moments: [["arrival", "Guests arrive", "Music low, drinks out, people meet in the compound.", 0.7, "warm", 0.3, 0.5, { entrance: 5, bar: 8 }, ["bar", "entrance"]], ["food", "Food is ready", "The grill is on and people help themselves.", 0.65, "warm", 0.35, 0.6, { catering: 9 }, ["catering"]], ["party", "The floor fills", "Lights drop, colour comes up and the DJ takes over.", 0.2, "accent", 1, 0.25, { dance: 0.55, dj: 1 }, ["dance", "dj"]], ["last", "Last songs", "Light lifts slowly and people say goodbye.", 0.6, "warm", 0.4, 0.4, { dance: 6 }, ["dance"]]],
    }],
    pool: ["birthday", "Parties", {
      label: "Pool party", rites: "Party extras", focal: "pool", seating: "lounge", decor: "modern", guests: 60, w: 26, l: 24,
      about: "The pool is the centre, with lounge sets, a bar and food kept well back from the water.",
      features: plus(without("birthday", "dance", "cake", "gifts", "backdrop", "loungeset"), (W) => [["pool", W / 2, 6, min(10, W * 0.4), 5]]),
      needs: ["venue", "catering", "dj", "canopy", "generator", "toilets", "security"],
      tips: ["Book a lifeguard, even when most guests say they will not swim.", "Keep cables, speakers and lights well away from the water.", "Serve drinks in plastic. Broken glass closes a pool."],
      off: ["kids", "attire", "makeup", "balloons", "favours", "invites", "cake", "flowers", "wrapping"], cost: { decor: 1500 }, pri: { dj: "must", decor: "opt" },
      moments: [["arrival", "Guests arrive", "Towels down, drinks in hand, music by the water.", 0.9, "white", 0.15, 0.5, { entrance: 4, bar: 6 }, ["bar", "pool"]], ["swim", "Pool time", "People swim and sit along the edge while a lifeguard watches.", 0.85, "white", 0.3, 0.35, { pool: 14 }, ["pool"]], ["food", "Food by the pool", "The grill opens and people settle on the lounges.", 0.7, "warm", 0.35, 0.8, { catering: 8 }, ["catering"]], ["glow", "Evening glow", "The water picks up the colour and the DJ lifts the mood.", 0.25, "accent", 1, 0.45, { pool: 10, dj: 1 }, ["pool", "dj"]]],
    }],
    picnic: ["birthday", "Parties", {
      label: "Outdoor picnic", rites: "Picnic extras", focal: "catering", canopy: "stretch", seating: "rect", decor: "rustic", guests: 40, w: 19, l: 18,
      about: "Long shared tables on the grass, food in easy reach and space for games.", features: without("birthday", "dance", "bar", "dj", "cake", "booth", "loungeset"),
      needs: ["venue", "catering", "canopy", "seats", "toilets"],
      tips: ["Choose shade first, then the view.", "Bring more water and ice than you think you need.", "Take bins and bags, and leave the ground clean."],
      off: ["kids", "attire", "makeup", "balloons", "invites", "cake", "photo", "sound", "wrapping"], cost: { decor: 1000, hall: 2000, catering: 120 }, pri: { decor: "opt", photo: "opt", light: "opt", sound: "nice" },
      moments: [["arrival", "Setting out", "Baskets open, blankets down and everyone finds a place.", 0.95, "white", 0.15, 0.5, { entrance: 4 }, ["entrance"]], ["lunch", "Shared lunch", "Long tables, passed plates and plenty of water.", 0.9, "white", 0.25, 0.95, { catering: 4 }, ["catering"]], ["gifts", "Games and gifts", "Games on the grass and small gifts for the winners.", 0.85, "warm", 0.3, 0.5, { gifts: 7 }, ["gifts"]], ["sunset", "Golden light", "One last photo together as the light turns warm.", 0.6, "warm", 0.5, 0.6, { backdrop: 12 }, ["backdrop"]]],
    }],
    graduation: ["birthday", "Parties", {
      label: "Graduation party", rites: "Celebration extras", focal: "backdrop", venue: "hall", canopy: "none", seating: "round", decor: "blackgold", guests: 100, w: 24, l: 21,
      about: "A photo backdrop for the graduate, round tables for family and a dance floor.", features: without("birthday", "loungeset", "generator", "toilets"),
      needs: ["venue", "decor", "catering", "dj", "photo", "seats"],
      tips: ["Leave space at the backdrop for the whole family in one photo.", "Ask one teacher or parent to speak, and keep it short.", "Print the graduate's name large. It will be in every picture."],
      off: ["kids", "balloons", "favours"], on: ["mc"], cost: { hall: 8000, mc: 1200 },
      moments: [["arrival", "Guest arrival", "Family and friends arrive and take photos at the booth.", 0.8, "warm", 0.25, 0.5, { entrance: 0.06, booth: 6 }, ["entrance", "booth"]], ["entrance", "The graduate arrives", "Gown on, light up and the whole room cheering.", 0.4, "accent", 0.95, 0.85, { entrance: 4 }, ["entrance"]], ["speeches", "Speeches and thanks", "Parents speak and the graduate says thank you.", 0.65, "white", 0.55, 1, { backdrop: 2 }, ["backdrop"]], ["cake", "Cake and family photo", "Bright, even light for the picture everyone keeps.", 0.75, "white", 0.8, 0.7, { cake: 12 }, ["cake", "backdrop"]], ["party", "Dancing", "The DJ takes over and the floor fills.", 0.22, "accent", 1, 0.3, { dance: 0.5, dj: 1 }, ["dance", "dj"]]],
    }],
    church: ["church", "Faith and farewell"], funeral: ["funeral", "Faith and farewell"],
    concert: ["corporate", "Stage shows", {
      label: "Concert", rites: "Artists and promotion", cat: "concert", focal: "stage", seating: "theatre", decor: "blackgold", guests: 300, w: 34, l: 32, crowd: ["#D9A83F", "#1B1A1F", "#C41351", "#2E6B78", "#F1E7D6"],
      about: "A full stage with screen and speakers, a standing area in front and rows behind.", features: concertStage,
      needs: ["venue", "dj", "mc", "photo", "security", "toilets", "generator"],
      tips: ["Keep a clear gap between the stage and the crowd for security.", "Put the sound desk where the engineer hears what the crowd hears.", "Agree the running order and the sound check with every artist in writing."],
      off: ["catering", "drinks", "badges", "branding", "decor", "flowers", "invites", "linen", "tables", "planner"], on: ["band", "firstaid"], cost: { band: 10000, sound: 6000, stage: 5000 }, pri: { light: "must", band: "must", sound: "must", mc: "nice", publicity: "must", catering: "opt", drinks: "opt", decor: "opt", flowers: "opt" },
      moments: [["doors", "Doors open", "House light up, music low, people find their place.", 0.85, "white", 0.2, 0.4, { entrance: 0.05, bar: 8 }, ["entrance", "bar"]], ["opening", "Opening act", "The first act warms up the room.", 0.45, "accent", 0.7, 0.8, { dance: 0.1, stage: 3 }, ["stage"]], ["headline", "Headline act", "Full light, full sound and the standing area packed.", 0.15, "accent", 1, 0.7, { dance: 0.25, stage: 5 }, ["stage", "dance"]], ["encore", "Encore", "One more song with every light on the crowd.", 0.3, "warm", 1, 0.75, { dance: 0.3, stage: 6 }, ["dance"]]],
    }],
    festival: ["corporate", "Stage shows", {
      label: "Festival", rites: "Artists and promotion", cat: "concert", focal: "stage", venue: "garden", canopy: "pagoda", seating: "cocktail", decor: "kente", guests: 400, w: 44, l: 40, crowd: ["#E0A526", "#1F7A3D", "#C2272D", "#F1E7D6", "#4B2A86"],
      about: "An open-air stage, food and drinks at the sides and tents for shade.", features: concertStage,
      needs: ["venue", "catering", "dj", "mc", "photo", "canopy", "security", "toilets", "generator"],
      tips: ["Walk the ground with security and mark the ways out before you place anything.", "Put water, toilets and first aid where people can see them.", "Plan for rain on the stage as well as on the crowd."],
      off: ["catering", "drinks", "badges", "decor", "flowers", "invites", "linen", "planner"], on: ["band", "cultural", "firstaid"], cost: { band: 10000, sound: 6000, stage: 5000 }, pri: { light: "must", band: "must", publicity: "must", firstaid: "must", cultural: "nice", catering: "opt", drinks: "opt", decor: "opt", flowers: "opt" },
      moments: [["gates", "Gates open", "People come in, look round the stalls and find shade.", 0.95, "white", 0.15, 0.3, { entrance: 0.04, catering: 10 }, ["entrance", "catering"]], ["culture", "Drums and dance", "Drummers and dancers take the stage in full colour.", 0.7, "warm", 0.5, 0.5, { stage: 9, dance: 0.08 }, ["stage"]], ["headline", "Headline act", "The biggest crowd of the day in front of the stage.", 0.2, "accent", 1, 0.35, { dance: 0.2, stage: 5 }, ["stage", "dance"]], ["closing", "Closing", "One last song, then light up so everyone gets out safely.", 0.65, "warm", 0.6, 0.4, { dance: 0.1, stage: 8 }, ["stage", "entrance"]]],
    }],
    corporate: ["corporate", "Business and community"],
    launch: ["corporate", "Business and community", {
      label: "Product launch", focal: "display", seating: "theatre", decor: "blackgold", guests: 120, w: 25, l: 22,
      about: "The product on the stage beside the screen, rows facing it and a demo corner at the back.", features: plus(without("corporate", "generator"), (W) => [["display", W / 2 - min(8, W * 0.36) * 0.3, 2.6]]),
      tips: ["Keep the product covered until the reveal, and rehearse it once.", "Give the press a clear line to the stage.", "Put someone who knows the product at the demo table."],
      off: ["planner"], on: ["livestream", "materials"], cost: { branding: 6000 }, pri: { branding: "must", publicity: "must", livestream: "nice" },
      moments: [["registration", "Guests and press arrive", "Badges, drinks and first photos at the brand wall.", 0.9, "white", 0.15, 0.4, { registration: 0.1, booth: 6 }, ["registration", "booth"]], ["story", "The story", "The host explains the problem the product solves.", 0.5, "white", 0.6, 1, { lectern: 1 }, ["lectern", "screen"]], ["reveal", "The reveal", "The room goes dark, then every light finds the product.", 0.15, "accent", 1, 1, { display: 2 }, ["display"]], ["demo", "Try it", "Light lifts and people come up to see it for themselves.", 0.8, "warm", 0.4, 0.45, { display: 12, catering: 8 }, ["display", "catering"]]],
    }],
    conference: ["corporate", "Business and community", {
      label: "Conference", focal: "lectern", seating: "classroom", decor: "whitegold", guests: 150, w: 28, l: 28,
      about: "Desks in rows facing a stage and screen, with registration and coffee at the back.",
      tips: ["Give every desk a power point, or say clearly where to charge.", "Leave time between sessions. People need to move and talk.", "Test every speaker's slides on the real screen."],
      on: ["materials", "wifi"], off: ["flowers"], cost: { branding: 3000 }, pri: { badges: "must", wifi: "nice", materials: "nice", decor: "opt", flowers: "opt" },
      moments: [["registration", "Registration", "People sign in, collect badges and get coffee.", 0.95, "white", 0.15, 0.35, { registration: 0.12, catering: 8 }, ["registration"]], ["opening", "Opening", "The host welcomes everyone and sets out the day.", 0.7, "white", 0.5, 1, { lectern: 1 }, ["lectern"]], ["sessions", "Sessions", "Room light drops a little so the slides read well.", 0.5, "white", 0.6, 1, { lectern: 2 }, ["screen"]], ["panel", "Panel and questions", "Speakers sit together and take questions from the floor.", 0.65, "warm", 0.6, 0.95, { stage: 5 }, ["stage"]], ["networking", "Networking", "Food, business cards and new contacts.", 0.85, "warm", 0.3, 0.4, { catering: 0.14, booth: 6 }, ["catering"]]],
    }],
    gala: ["corporate", "Business and community", {
      label: "Dinner or gala", focal: "stage", seating: "round", decor: "blackgold", guests: 150, w: 28, l: 26,
      about: "A stage for speeches, a dance floor in front and round tables set for dinner.",
      features: plus(without("corporate", "generator"), (W) => [["dance", W / 2, 7, 5, 5]]),
      tips: ["Serve the first course before the first speech.", "Light the tables low and warm, and the stage a little brighter.", "Print table numbers people can read from the door."],
      off: ["badges", "publicity", "permits", "led"], on: ["waiters", "smallchops"], cost: { catering: 280, decor: 9000 }, pri: { decor: "must", led: "nice", waiters: "nice", band: "nice", linen: "must" },
      moments: [["arrival", "Welcome drinks", "Guests arrive, take photos and find their table.", 0.8, "warm", 0.3, 0.4, { entrance: 0.06, booth: 8 }, ["entrance", "booth"]], ["dinner", "Dinner", "Low, warm light on the tables and quiet music.", 0.55, "warm", 0.3, 1, { catering: 5 }, ["catering"]], ["speeches", "Speeches", "Tables dim a little and the stage comes up.", 0.45, "white", 0.7, 1, { lectern: 1 }, ["lectern"]], ["awards", "Awards and thanks", "Winners walk to the stage in full light.", 0.4, "accent", 0.95, 0.95, { stage: 5 }, ["stage"]], ["dance", "Dancing", "The floor opens and the evening turns into a party.", 0.2, "accent", 1, 0.45, { dance: 0.3, dj: 1 }, ["dance"]]],
    }],
    school: ["corporate", "Business and community", {
      label: "School event", rites: "Programme and awards", focal: "stage", venue: "compound", canopy: "aframe", seating: "theatre", decor: "emerald", guests: 250, w: 30, l: 28,
      about: "A low stage under canopies on the school grounds, with rows for pupils and parents.",
      needs: ["venue", "decor", "catering", "mc", "photo", "canopy", "seats", "generator", "toilets", "security"],
      tips: ["Seat the youngest pupils at the front, with a teacher at each row.", "Give children water and shade before anything else.", "Check the microphone height for small speakers."],
      off: ["badges", "publicity", "permits", "planner", "led", "branding", "flowers"], on: ["printing"], cost: { catering: 80, drinks: 15, decor: 2500, mc: 800, photo: 1500, video: 1500 }, pri: { led: "nice", water: "must", printing: "nice", video: "opt" },
      moments: [["arrival", "Parents arrive", "Teachers guide families to their seats.", 0.95, "white", 0.15, 0.55, { entrance: 0.05, registration: 4 }, ["entrance", "registration"]], ["opening", "Opening and anthem", "Everyone stands, then the head welcomes the school.", 0.85, "white", 0.4, 1, { lectern: 1 }, ["lectern"]], ["shows", "Performances", "Choir, drama and dance from the pupils.", 0.6, "accent", 0.8, 1, { stage: 10 }, ["stage"]], ["prizes", "Prize giving", "Names are called and prizes are handed out.", 0.75, "warm", 0.6, 1, { stage: 4 }, ["stage", "lectern"]]],
    }],
    charity: ["corporate", "Business and community", {
      label: "Charity event", rites: "Cause and promotion", focal: "lectern", seating: "round", decor: "purple", guests: 120, w: 26, l: 24,
      about: "Round tables facing a stage and screen, so the story and the pledges stay in view.", features: without("corporate", "generator"),
      tips: ["Show one real story, with permission, instead of many numbers.", "Make giving easy: a mobile money number on every table.", "Ask suppliers for part of the cost as a gift, and thank them by name."],
      off: ["badges", "planner", "permits"], on: ["printing"], cost: { catering: 150, decor: 3000, branding: 2000, publicity: 1500 }, pri: { branding: "nice", decor: "nice", led: "nice" },
      moments: [["arrival", "Guest arrival", "Guests sign in and read about the cause.", 0.85, "warm", 0.2, 0.45, { registration: 8, entrance: 5 }, ["registration"]], ["story", "The story", "The room dims for the film and the first speaker.", 0.35, "white", 0.7, 1, { lectern: 1 }, ["screen", "lectern"]], ["pledges", "Pledges", "Light comes up so the host can see every hand.", 0.7, "accent", 0.6, 1, { stage: 3 }, ["stage"]], ["thanks", "Thanks and food", "Donors are thanked and people share a meal.", 0.8, "warm", 0.3, 0.7, { catering: 9 }, ["catering"]]],
    }],
    custom: ["birthday", "Something else", {
      label: "Custom event", rites: "Event extras", focal: "backdrop", venue: "hall", canopy: "none", seating: "round", decor: "whitegold", guests: 100, w: 24, l: 21,
      about: "A simple starting plan. Name it, then change anything.", features: without("birthday", "cake", "gifts", "loungeset", "booth", "generator", "toilets"),
      needs: ["venue", "decor", "catering", "dj", "mc", "photo", "seats"],
      tips: ["Give the event a name first. It goes on the cover of your master map.", "Switch off the budget lines you do not need.", "Add anything special under Your own items."],
      off: ["kids", "balloons", "attire", "makeup", "favours", "wrapping", "cake"], on: ["mc"], pri: { cake: "nice" },
      moments: [["arrival", "Guest arrival", "People arrive, settle in and greet each other.", 0.8, "warm", 0.25, 0.5, { entrance: 0.08, bar: 5 }, ["entrance"]], ["welcome", "Welcome", "The host opens and thanks everyone for coming.", 0.7, "white", 0.5, 1, { backdrop: 1 }, ["backdrop"]], ["main", "Main programme", "Light holds on the front while the main part happens.", 0.5, "white", 0.8, 1, { backdrop: 4 }, ["backdrop", "dance"]], ["food", "Food and music", "Plates go round and people move and talk.", 0.75, "warm", 0.35, 0.65, { catering: 9 }, ["catering"]], ["closing", "Closing", "A last word, a last song and a clear way out.", 0.6, "accent", 0.6, 0.7, { dance: 0.15, dj: 1 }, ["dance"]]],
    }],
  };
  const SCENES = Object.fromEntries(Object.entries(TYPE_LIST).map(([id, [base, group, o = {}]]) => [id, { ...PRESETS[base], on: [], off: [], cost: {}, ...o, base, group, pri: { ...BASE_PRI[base], ...o.pri }, moments: o.moments ? o.moments.map(MOMENT) : PRESETS[base].moments }]));
  const momentOf = (s) => SCENES[s.type].moments.find((m) => m.id === s.moment) || SCENES[s.type].moments[0];
  const presetFeatures = (s) => SCENES[s.type].features(s.w, s.l, s.guests).map(([kind, x, y, w, h, rot]) => fit(s, make(kind, x, y, { w: w || KINDS[kind].w, h: h || KINDS[kind].h, rot: rot || 0 })));

  /* ---------- seating ---------- */
  const guestSeats = (els) => els.reduce((n, e) => n + (KINDS[e.kind].seats ? seatsOf(e) : 0), 0);
  /* Fills the floor in lines on both sides of the centre aisle, keeping clear of everything already placed.
     Closest seats to the focal area go first. capacity is what the floor could hold in this style. */
  function seatPlan(s, features, keep = []) {
    const { w: W, l: L, aisle, spacing: gap } = s, c = W / 2, kind = s.seating; let { w, h } = SEATING[kind];
    const front = features.filter((e) => e.y < L * 0.3 && ["stage", "backdrop", "sweetheart", "headtable", "couple", "altar", "coffin", "screen", "cake"].includes(e.kind)).reduce((y, e) => max(y, e.y + bounds(e)[1] / 2), 0) + 0.8;
    if (kind === "theatre") { const usable = c - 0.8 - aisle / 2, per = usable > 8.6 ? 2 : 1; w = clamp(floor((usable - (per - 1) * gap) / per / 0.55 + EPS), 3, 14) * 0.55; }
    const blocks = [...features, ...keep].filter((e) => !(KINDS[e.kind].out && (e.x < 0 || e.x > W || e.y < 0 || e.y > L))).map((e) => {
      const k = KINDS[e.kind];
      return k.wall ? { e: { ...e, h: 3 }, pad: 0.2 } : { e, pad: k.flat ? (e.kind === "aisle" ? 0 : 0.5) : isSeat(e) ? gap : e.kind === "light" ? 0.15 : 0.6 };
    });
    const free = (x, y) => { const me = { x, y, w, h, rot: 0 }, reach = hypot(w, h) / 2; return !blocks.some(({ e, pad }) => hypot(e.x - x, e.y - y) < reach + hypot(e.w, e.h) / 2 + pad * 1.5 && overlap(e, me, pad)); };
    const xs = []; for (let x = aisle / 2 + w / 2; c + x + w / 2 <= W - 0.4 + EPS; x += w + gap) xs.push(x);
    if (!xs.length && w <= W - 0.8) xs.push(0);
    let spots = [];
    for (let shift = 0; shift < h + gap; shift += 0.4) {
      const now = [];
      for (let y = front + h / 2 + shift; y + h / 2 <= L - 0.5 + EPS; y += h + gap) for (const x of xs) for (const q of x ? [-1, 1] : [1]) if (free(c + q * x, y)) now.push([c + q * x, y]);
      if (now.length > spots.length) spots = now;
    }
    const each = seatsOf({ kind, w, h }), held = guestSeats(features) + guestSeats(keep);
    spots.sort(kind === "theatre" ? (a, b) => a[1] - b[1] || abs(a[0] - c) - abs(b[0] - c) || a[0] - b[0] : (a, b) => hypot((a[0] - c) * 0.9, a[1] - front) - hypot((b[0] - c) * 0.9, b[1] - front) || a[1] - b[1] || a[0] - b[0]);
    const need = max(0, s.guests - held), used = spots.slice(0, ceil(need / each));
    let seats = used.map(([x, y]) => make(kind, x, y, { w, h }));
    if (kind === "theatre" && used.length) { /* finish the last line evenly instead of leaving one full block on one side */
      const lastY = used[used.length - 1][1], row = spots.filter((p) => p[1] === lastY), before = seats.filter((e) => e.y !== lastY), left = need - before.length * each, cols = round(w / 0.55), rows = clamp(ceil(left / (cols * row.length)), 1, 4), nh = rows * ROW;
      seats = [...before, ...row.map(([x, y]) => make(kind, x, y - h / 2 + nh / 2, { w, h: nh }))];
    }
    return { seats, capacity: held + spots.length * each, each, need };
  }

  /* ---------- state ---------- */
  const VENDORS = { venue: "Venue", decor: "Decorator", catering: "Caterer", dj: "DJ and sound", mc: "MC", photo: "Photo and video", planner: "Planner", generator: "Generator", canopy: "Canopy", seats: "Chairs and tables", toilets: "Mobile toilets", security: "Security and parking" };
  const CHECKLIST = { measure: "Venue measured, ceiling height included", power: "Power points and load confirmed", loadin: "Load-in route and gate access agreed", canopy: "Canopy and chairs up before decor starts", stage: "Focal area built and checked", tables: "Tables, chairs and linen set", sound: "Sound and microphones tested", lights: "Lights focused on the focal area", exits: "Exits and aisles walked and clear", access: "Step-free route tested", food: "Catering area, water and bins ready", rain: "Rain plan agreed with the venue" };
  const LOADIN = { unknown: "Not confirmed yet", drive: "Vehicle can reach the venue door", carry: "Short carry from the gate", hard: "Stairs, long carry or narrow gate" };
  const RANGE = { guests: [10, 5000], w: [6, 100], l: [6, 120], aisle: [0.6, 4], spacing: [0.3, 3], access: [0, 100] };
  const MAX_ELEMENTS = 1300, LONG_LINK = 7000;
  const reflowKeys = ["guests", "w", "l", "seating", "aisle", "spacing"];

  function create(type = "wedding", keep = {}) {
    const P = SCENES[type], s = { type, preset: P.base, venue: P.venue, canopy: P.canopy, w: P.w, l: P.l, guests: P.guests, seating: P.seating, decor: P.decor, custom: ["", "", ""], moment: P.moments[0].id, aisle: 1.8, spacing: 0.9, access: ceil(P.guests / 50), stepfree: true, power: true, rain: false, loadin: "unknown", units: "m", snap: true, vendors: [], checks: [], mode: "client", elements: [], ...keep };
    const f = presetFeatures(s); return finish({ ...s, power: f.some((e) => e.kind === "generator") }, [...f, ...seatPlan(s, f).seats]);
  }
  const shape = (els) => JSON.stringify(els.map((e) => [e.kind, e.x, e.y, e.w, e.h, e.rot, e.locked]));
  /* Every change to the event goes through here. Fixed items keep the places you gave them, seating is laid out again. */
  function change(s, patch) {
    const to = patch.type || patch.preset; if (to && to !== s.type) return create(to, { units: s.units, snap: s.snap, vendors: s.vendors, checks: s.checks, mode: s.mode });
    const n = { ...s, ...patch };
    for (const k in RANGE) n[k] = Number.isFinite(+n[k]) ? r2(clamp(+n[k], ...RANGE[k])) : s[k];
    n.guests = round(n.guests); n.access = round(n.access);
    if (patch.decor && !patch.custom) n.custom = ["", "", ""];
    if (patch.venue && patch.venue !== s.venue) {
      const v = VENUES[patch.venue];
      if (!patch.canopy) n.canopy = v.out ? (s.canopy === "none" ? v.canopy : s.canopy) : "none";
    }
    /* the generator tick and the generator on the plan always agree */
    if ("power" in patch && patch.power !== s.elements.some((e) => e.kind === "generator")) return patch.power ? add(n, "generator") : { ...n, power: n.elements.some((e) => e.kind === "generator" && e.locked), elements: relabel(n.elements.filter((e) => e.kind !== "generator" || e.locked)) };
    return reflowKeys.some((k) => n[k] !== s[k]) ? arrange(n, s) : n;
  }
  function arrange(n, old = n) {
    const was = old.elements.filter((e) => !isSeat(e)), same = shape(was) === shape(presetFeatures(old));
    const f = same ? presetFeatures(n).map((e, i) => ({ ...e, id: was[i].id })) : was.map((e) => (e.locked && inside({ x: n.w / 2, y: n.l / 2, w: n.w, h: n.l, rot: 0 }, e.x, e.y) ? e : fit(n, { ...e, x: e.x * n.w / old.w, y: e.y * n.l / old.l })));
    const keep = old.elements.filter((e) => e.kind === n.seating && e.locked).map((e) => fit(n, e));
    return finish(n, [...f, ...keep, ...seatPlan(n, f, keep).seats]);
  }
  /* The smallest easy size, in steps, that seats everyone in this style. */
  function suggestSize(s) {
    const P = SCENES[s.type], ratio = P.l / P.w;
    /* half a square metre each is the tightest anyone can sit, so there is no point trying anything smaller */
    for (let w = max(10, floor(sqrt(s.guests * 0.5 / ratio))); w <= RANGE.w[1]; w += w < 40 ? 1 : 2) {
      const n = { ...s, w, l: clamp(round(w * ratio), ...RANGE.l) }, f = presetFeatures(n);
      if (seatPlan(n, f).capacity >= s.guests && !clashes({ ...n, elements: f }).length) return { w: n.w, l: n.l };
    }
    return { w: RANGE.w[1], l: RANGE.l[1] };
  }

  /* ---------- editing one element ---------- */
  const edit = (s, id, f) => { const e = s.elements.find((q) => q.id === id); if (!e) return s; const n = f(e); return n === e ? s : { ...s, elements: relabel(s.elements.map((q) => (q === e ? fit(s, n) : q))) }; };
  const free = (f) => (e) => (e.locked ? e : f(e));
  const step = (s, v) => (s.snap ? round(v * 2) / 2 : round(v * 10) / 10);
  const move = (s, id, x, y) => edit(s, id, free((e) => ({ ...e, x: step(s, x), y: step(s, y) })));
  const nudge = (s, id, dx, dy) => edit(s, id, free((e) => ({ ...e, x: e.x + dx, y: e.y + dy })));
  const rotate = (s, id, deg) => edit(s, id, free((e) => (KINDS[e.kind].wall ? e : { ...e, rot: deg })));
  const resize = (s, id, w, h) => edit(s, id, free((e) => ({ ...e, w: clamp(+w || e.w, 0.4, 40), h: KINDS[e.kind].wall ? e.h : clamp(+h || e.h, 0.4, 40) })));
  const lock = (s, id, on) => edit(s, id, (e) => ({ ...e, locked: on === undefined ? !e.locked : !!on }));
  const remove = (s, id) => { const e = s.elements.find((q) => q.id === id); if (!e || e.locked) return s; const left = s.elements.filter((q) => q !== e); return { ...s, power: e.kind === "generator" ? left.some((q) => q.kind === "generator") : s.power, elements: relabel(left) }; };
  function duplicate(s, id) {
    const e = s.elements.find((q) => q.id === id); if (!e || s.elements.length >= MAX_ELEMENTS) return s;
    return finish(s, [...s.elements, spot(s, { ...e, id: "", locked: false }, e.x, e.y)]);
  }
  function add(s, kind) {
    if (!KINDS[kind] || s.elements.length >= MAX_ELEMENTS) return s;
    const k = KINDS[kind], from = k.out ? [s.w + 2, s.l / 2] : k.wall ? [s.w, s.l / 3] : [s.w / 2, s.l * 0.45];
    return finish({ ...s, power: s.power || kind === "generator" }, [...s.elements, spot(s, make(kind, 0, 0), ...from)]);
  }
  /* The nearest free place to a point, searching outwards in half metres. */
  function spot(s, e, x, y) {
    const others = s.elements.filter((q) => KINDS[e.kind].wall === KINDS[q.kind].wall && !["aisle"].includes(q.kind));
    for (let r = 0; r <= 14; r += 0.5) for (let a = 0; a < 16; a++) {
      const n = fit(s, { ...e, x: x + cos(a * PI / 8) * r, y: y + sin(a * PI / 8) * r });
      if (!others.some((q) => overlap(q, n, 0.1))) return n; if (!r) break;
    }
    return fit(s, { ...e, x: x + 1, y: y + 1 });
  }

  /* ---------- checks ---------- */
  const onDeck = (s, e) => e.kind !== "stage" && !KINDS[e.kind].flat && s.elements.some((q) => q.kind === "stage" && inside(q, e.x, e.y));
  function clashes(s) {
    const solid = s.elements.filter((e) => !["light", "stage"].includes(e.kind) && !KINDS[e.kind].wall), out = [], decks = s.elements.filter((e) => e.kind === "stage");
    solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => { if (a.kind === "aisle" && b.kind === "dance" || a.kind === "dance" && b.kind === "aisle") return; if (hypot(a.x - b.x, a.y - b.y) < (hypot(a.w, a.h) + hypot(b.w, b.h)) / 2 && overlap(a, b)) out.push([a, b]); }));
    for (const d of decks) for (const e of solid) if (!inside(d, e.x, e.y) && overlap(d, e)) out.push([d, e]);
    return out;
  }
  function metrics(s) {
    const features = s.elements.filter((e) => !isSeat(e)), seats = s.elements.filter(isSeat), plan = seatPlan(s, features), S = SEATING[s.seating];
    const provided = guestSeats(s.elements), zone = guestSeats(features), chairs = s.elements.reduce((n, e) => n + (hasChairs(e.kind) ? seatsOf(e) : 0), 0);
    const units = seats.length, need = ceil(max(0, s.guests - zone) / plan.each), exits = s.elements.filter((e) => KINDS[e.kind].wall).length;
    return { provided, zone, chairs, units, need, tables: units * S.tables, capacity: plan.capacity, area: r2(s.w * s.l), exits, exitsNeeded: s.guests <= 60 ? 1 : s.guests <= 600 ? 2 : s.guests <= 1000 ? 3 : 4, accessNeeded: ceil(s.guests / 50), seatsText: `${units} ${S.noun[units === 1 ? 0 : 1]}`, over: s.guests > plan.capacity, short: max(0, s.guests - provided) };
  }
  const hsl = (hex) => { const [r, g, b] = rgb(hex).map((v) => v / 255), a = max(r, g, b), i = min(r, g, b), l = (a + i) / 2, d = a - i; return [!d ? 0 : (a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, d ? d / (1 - abs(2 * l - 1)) : 0, l]; };
  const loud = (hex) => { const [h, sat, l] = hsl(hex); return sat > 0.5 && l > 0.28 && l < 0.85 && !(h < 12 || h > 350) && !(h > 34 && h < 52); };
  function risks(s, M = metrics(s)) {
    const out = [], V = VENUES[s.venue], has = (k) => s.elements.some((e) => e.kind === k), put = (id, level, title, text) => out.push({ id, level, title, text }), len = (m) => size(s, m);
    if (M.over) put("capacity", "high", "Too many guests for this space", `This layout holds about ${M.capacity} in this seating style and you have ${s.guests}. Choose a larger space, another seating style or fewer guests.`);
    else if (M.short) put("short", "high", `${M.short} ${M.short === 1 ? "guest has" : "guests have"} no seat`, "Add seating or use Rearrange seating.");
    const hit = clashes(s); if (hit.length) put("clash", "high", hit.length === 1 ? "Two items overlap" : `${hit.length} overlaps on the plan`, `${hit[0][0].label} and ${hit[0][1].label} share the same floor. Move one, or rearrange the seating.`);
    if (s.aisle < 1.2) put("aisle", "high", "The main aisle is too narrow", `${len(s.aisle)} is tight for a wheelchair or a full tray. Plan at least ${len(1.2)}.`);
    if (s.spacing < 0.6) put("spacing", "mid", "Tables are very close", `${len(s.spacing)} between chairs is hard to serve. Try ${len(0.9)}.`);
    if (M.exits < M.exitsNeeded) put("exits", "high", M.exits === 1 ? "Only one way out" : `${M.exits || "No"} ways out`, `For ${s.guests} guests, plan at least ${M.exitsNeeded} separate exits. Confirm the fire rules with the venue.`);
    if (V.out && s.canopy === "none" && s.venue !== "marquee") put("canopy", "high", "No cover outdoors", "Sun or rain can stop the event. Add a canopy or agree an indoor space.");
    if (V.out && !s.rain) put("rain", "mid", "No rain plan yet", "Agree who decides to move or cover the event, and what happens to the sound and lights.");
    if (!V.out && s.canopy !== "none") put("indoor", "mid", "Canopy inside a building", "Check the ceiling height and the fixing points first.");
    if (V.out && !s.power) put("power", "high", "No generator outdoors", "Lights, sound and catering need steady power. Book a generator or confirm the venue supply in writing.");
    const gen = s.elements.find((e) => e.kind === "generator"); if (gen && !V.out && gen.x > 0 && gen.x < s.w && gen.y > 0 && gen.y < s.l) put("fumes", "high", "Generator is inside the venue", "Exhaust fumes are dangerous indoors. Move it outside.");
    if (s.venue === "beach") put("wind", "mid", "Beach wind and sand", "Weigh down the canopy, backdrop and light stands. Keep cables and mixers off the sand.");
    if (s.venue === "rooftop") put("roof", "mid", "Rooftop limits", "Ask about weight limits, lift size and wind before you hire a canopy or platform.");
    if (s.preset === "funeral" && (!["funeral", "blackgold", "church"].includes(s.decor) || colours(s).some(loud))) put("tone", "mid", "Party colours at a funeral", "Black, red and white is the usual dress. Check these colours with the family.");
    if (s.preset === "church" && (s.decor === "funeral" || s.custom.some((c) => c && loud(c)))) put("tone", "mid", "Decor may not suit the church", "Check these colours with the church office before you order.");
    if (s.preset === "funeral" && (has("dance") || has("bar"))) put("solemn", "mid", "Party items at a funeral", "The plan has a dance floor or bar. Confirm that the family wants them.");
    if (!s.stepfree) put("stepfree", "high", "No step-free way in", "Elders and wheelchair users need a ramp or a level door.");
    if (s.access < M.accessNeeded) put("access", "mid", "Few accessible seats", `As a guide, keep at least ${M.accessNeeded} easy-to-reach ${M.accessNeeded === 1 ? "seat" : "seats"} near the entrance for ${s.guests} guests.`);
    if (V.out && s.guests > 100 && !has("toilets")) put("toilets", "mid", "No toilets on the plan", "Ask what the venue has. Add mobile toilets if you need them.");
    if (s.loadin === "hard") put("loadin", "mid", "Difficult load-in", "Tell every vendor about the stairs or carry. Allow extra hands.");
    const gone = missing(s); if (gone.length) put("vendors", "low", `${gone.length} ${gone.length === 1 ? "vendor" : "vendors"} still to book`, `${list(gone.map((v) => VENDORS[v]))}.`);
    const rank = { high: 0, mid: 1, low: 2 }; return out.sort((a, b) => rank[a.level] - rank[b.level]);
  }
  const missing = (s) => Object.keys(VENDORS).filter((v) => SCENES[s.type].needs.includes(v) && !s.vendors.includes(v));

  const size = (s, m) => (s.units === "ft" ? `${round(m * 3.28084 * 10) / 10} ft` : `${r2(m)} m`);
  const floorSize = (s) => (s.units === "ft" ? `${round(s.w * 3.28084)} x ${round(s.l * 3.28084)} ft` : `${s.w} x ${s.l} m`);
  const decorName = (s) => (s.custom.some(Boolean) ? DECOR[s.decor].label + " with your own colours" : DECOR[s.decor].label);
  function summary(s, M = metrics(s)) {
    const P = SCENES[s.type], V = VENUES[s.venue], cover = s.canopy === "none" ? "" : ", " + CANOPIES[s.canopy].toLowerCase();
    return { line: `${P.label} for ${s.guests} guests. ${V.label}, ${floorSize(s)}${cover}.`, seats: `${M.seatsText}${M.zone ? `, plus ${M.zone} seats in special areas` : ""}`, decor: decorName(s), venue: `${V.label}, ${floorSize(s)}`, cover: CANOPIES[s.canopy], focal: KINDS[P.focal].label };
  }

  /* ---------- links ---------- */
  /* Elements: code.x.y.w.h.rotation.lock in centimetres, base 36. Usual sizes and trailing blanks are left out. */
  const n36 = (v) => round(v * 100).toString(36), from36 = (t) => (/^-?[0-9a-z]{1,5}$/.test(t || "") ? parseInt(t, 36) / 100 : NaN);
  const pickOne = (o, v, d) => (typeof v === "string" && Object.prototype.hasOwnProperty.call(o, v) ? v : d);
  function encode(s) {
    const q = new URLSearchParams(), keys = (o, a) => Object.keys(o).map((k, i) => (a.includes(k) ? i.toString(36) : "")).join("");
    const put = { p: s.type, v: s.venue, k: s.canopy, w: n36(s.w), l: n36(s.l), g: s.guests, s: s.seating, d: s.decor, n: s.moment, a: n36(s.aisle), b: n36(s.spacing), x: s.access, o: [s.stepfree, s.power, s.rain, s.units === "ft", s.snap].map(Number).join(""), i: s.loadin };
    for (const k in put) q.set(k, put[k]);
    if (s.custom.some(Boolean)) q.set("c", s.custom.map((c) => c.slice(1).toLowerCase()).join("."));
    if (s.vendors.length) q.set("h", keys(VENDORS, s.vendors)); if (s.checks.length) q.set("t", keys(CHECKLIST, s.checks));
    const pack = (els) => els.map((e) => { const k = KINDS[e.kind]; return [k.code, n36(e.x), n36(e.y), e.w === k.w ? "" : n36(e.w), e.h === k.h ? "" : n36(e.h), e.rot && !k.wall ? e.rot : "", e.locked ? 1 : ""].join(".").replace(/\.+$/, ""); }).join("_");
    /* hundreds of tables would make a link too long to send. Then only fixed and locked items travel and the rest is laid out again */
    const every = pack(s.elements), long = every.length > LONG_LINK; q.set("e", long ? pack(s.elements.filter((e) => !isSeat(e) || e.locked)) : every); if (long) q.set("z", 1);
    return q.toString();
  }
  /* Anything can arrive in a link, so every value is checked and a bad one falls back to the preset. A link never sets vendor mode. */
  function decode(search) {
    const q = new URLSearchParams(search), g = (k) => q.get(k), base = create(pickOne(SCENES, g("p"), "wedding")), s = { ...base };
    const num = (k, key, f = Number) => { const v = q.has(k) && g(k) !== "" ? f(g(k)) : NaN; return Number.isFinite(v) ? r2(clamp(v, ...RANGE[key])) : base[key]; };
    s.venue = pickOne(VENUES, g("v"), base.venue); s.canopy = pickOne(CANOPIES, g("k"), base.canopy); s.seating = pickOne(SEATING, g("s"), base.seating); s.decor = pickOne(DECOR, g("d"), base.decor); s.loadin = pickOne(LOADIN, g("i"), base.loadin);
    s.w = num("w", "w", from36); s.l = num("l", "l", from36); s.guests = round(num("g", "guests")); s.aisle = num("a", "aisle", from36); s.spacing = num("b", "spacing", from36); s.access = round(num("x", "access"));
    if (SCENES[s.type].moments.some((m) => m.id === g("n"))) s.moment = g("n");
    if (/^[01]{5}$/.test(g("o") || "")) { const o = [...g("o")].map((v) => v === "1"); [s.stepfree, s.power, s.rain] = o; s.units = o[3] ? "ft" : "m"; s.snap = o[4]; }
    const hex = (g("c") || "").split("."); s.custom = [0, 1, 2].map((i) => (HEX.test("#" + hex[i]) ? "#" + hex[i].toLowerCase() : ""));
    const names = (o, t) => Object.keys(o).filter((k, i) => (t || "").includes(i.toString(36))); s.vendors = names(VENDORS, g("h")); s.checks = names(CHECKLIST, g("t"));
    if (!q.has("e")) { const f = presetFeatures(s); return finish(s, [...f, ...seatPlan(s, f).seats]); }
    const els = g("e").slice(0, 16000).split("_").slice(0, MAX_ELEMENTS).map((t) => t.split(".")).map(([code, x, y, w, h, rot, locked]) => {
      const kind = Object.prototype.hasOwnProperty.call(BY_CODE, code) ? BY_CODE[code] : "", X = from36(x), Y = from36(y); if (!kind || !Number.isFinite(X) || !Number.isFinite(Y)) return null;
      const k = KINDS[kind], len = (t, d) => { const v = from36(t); return Number.isFinite(v) ? clamp(v, 0.4, 40) : d; };
      return make(kind, X, Y, { w: len(w, k.w), h: len(h, k.h), rot: /^\d{1,3}$/.test(rot || "") ? +rot : 0, locked: locked === "1" });
    }).filter(Boolean);
    if (g("z") === "1") { const f = els.filter((e) => !isSeat(e)).map((e) => fit(s, e)), kept = els.filter((e) => e.kind === s.seating && e.locked).map((e) => fit(s, e)); return finish(s, [...f, ...kept, ...seatPlan(s, f, kept).seats]); }
    return finish(s, els);
  }

  /* ---------- event master map: names, date, place and theme ---------- */
  /* These belong to the planner, like the budget: saved in the browser, never in the page address. A share link carries the
     short ones after the # mark, which browsers do not send to any server. The phone number and the long notes never travel. */
  const THEMES = { elegant: "Elegant", classic: "Classic", modern: "Modern", traditional: "Traditional Ghanaian", royal: "Royal", garden: "Garden", rustic: "Rustic", minimal: "Minimal", vintage: "Vintage", glam: "Glamorous", solemn: "Solemn and respectful", custom: "Something else" };
  /* title: the fields that become the big heading, best choice first. fields: [id, label] for this kind of event. */
  const EVENTS = {
    wedding: { label: "Wedding", kicker: "The wedding of", title: [["bride", "groom"]], fields: [["bride", "Bride"], ["groom", "Groom"]], host: "Host or planner", flow: "Moments of the day", ready: { stage: "Couple's table and backdrop built and checked", lights: "Lights focused on the couple and the dance floor" } },
    traditional: { label: "Traditional marriage", kicker: "The traditional marriage of", title: [["bride", "groom"]], fields: [["bride", "Bride"], ["groom", "Groom"], ["bridefamily", "Bride's family"], ["groomfamily", "Groom's family"]], host: "Host or planner", flow: "Order of the ceremony", ready: { stage: "Couple's seats and gift display ready", sound: "Microphones tested for both family spokespeople", lights: "Lights focused on the couple and the gifts" } },
    funeral: { label: "Funeral", kicker: "In loving memory of", title: [["deceased"], ["family"]], fields: [["deceased", "Name of the deceased"], ["family", "Family name"], ["mourner", "Chief mourner or host"]], host: "Planner", flow: "Order of the day", ready: { stage: "Coffin area, portrait and wreaths in place", sound: "Microphone tested for prayers and tributes", lights: "Steady light on the portrait and the lectern" } },
    church: { label: "Church program", kicker: "Church program", title: [["programme"], ["church"]], fields: [["programme", "Programme title"], ["church", "Church"], ["pastor", "Host pastor or minister"]], host: "Planner or coordinator", flow: "Order of service", ready: { stage: "Altar, pulpit and choir area ready", sound: "Pulpit, choir and band microphones tested", lights: "Lights focused on the pulpit and the choir" } },
    corporate: { label: "Corporate event", kicker: "Corporate event", title: [["event"], ["company"]], fields: [["event", "Event title"], ["company", "Company"], ["contact", "Host or contact person"]], host: "Planner", flow: "Run of the event", ready: { stage: "Stage, screen and branding checked", sound: "Slides, microphones and sound tested", lights: "Speaker lit, screen kept clear of light" } },
    birthday: { label: "Birthday", kicker: "Celebrating", title: [["celebrant"]], fields: [["celebrant", "Celebrant"], ["age", "Age they are turning"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Moments of the day", ready: { stage: "Cake table and backdrop built and checked", lights: "Lights focused on the cake and the dance floor" } },
    naming: { label: "Naming ceremony", kicker: "The naming ceremony of", title: [["baby"], ["parents"]], fields: [["baby", "Baby's name"], ["parents", "Parents"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Order of the ceremony", ready: { stage: "Naming table and family seats ready", lights: "Soft light on the family and the baby" } },
    engagement: { label: "Engagement", kicker: "The engagement of", title: [["bride", "groom"]], fields: [["bride", "Bride to be"], ["groom", "Groom to be"]], host: "Host or planner", flow: "Moments of the day", ready: { stage: "Couple's table and backdrop built and checked", lights: "Lights focused on the couple" } },
    bridal: { label: "Bridal shower", kicker: "A bridal shower for", title: [["bride"]], fields: [["bride", "Bride to be"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Moments of the day", ready: { stage: "Backdrop and bride's seat ready", lights: "Soft light on the backdrop" } },
    babyshower: { label: "Baby shower", kicker: "A baby shower for", title: [["parents"]], fields: [["parents", "Parents to be"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Moments of the day", ready: { stage: "Gift table and cake table ready", lights: "Soft light on the gifts and the cake" } },
    anniversary: { label: "Anniversary", kicker: "Celebrating the marriage of", title: [["bride", "groom"]], fields: [["bride", "Wife"], ["groom", "Husband"], ["years", "Years together"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Moments of the day", ready: { stage: "Couple's table and backdrop built and checked", lights: "Lights focused on the couple and the dance floor" } },
    graduation: { label: "Graduation party", kicker: "Celebrating the graduation of", title: [["celebrant"]], fields: [["celebrant", "Graduate"], ["school", "School or programme"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Moments of the day", ready: { stage: "Photo backdrop built and checked", lights: "Lights focused on the backdrop and the dance floor" } },
    houseparty: { label: "House party", kicker: "House party", title: [["eventtitle"], ["hostedby"]], fields: [["eventtitle", "Party name"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Moments of the day", ready: { stage: "Dance floor clear and level", lights: "Lights focused on the dance floor" } },
    pool: { label: "Pool party", kicker: "Pool party", title: [["eventtitle"], ["hostedby"]], fields: [["eventtitle", "Party name"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Moments of the day", ready: { stage: "Pool checked, edges dry and lifeguard in place", lights: "Lights and cables kept away from the water" } },
    picnic: { label: "Outdoor picnic", kicker: "Outdoor picnic", title: [["eventtitle"], ["hostedby"]], fields: [["eventtitle", "Picnic name"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Moments of the day", ready: { stage: "Tables, shade and food area ready", lights: "Lights ready for the evening" } },
    concert: { label: "Concert", kicker: "Live in concert", title: [["event"], ["artists"]], fields: [["event", "Show title"], ["artists", "Artists"], ["company", "Organiser"], ["contact", "Contact person"]], host: "Production manager", flow: "Running order", ready: { stage: "Stage, screen and barriers checked", sound: "Sound check done with every artist", lights: "Lights programmed and tested" } },
    festival: { label: "Festival", kicker: "Festival", title: [["event"], ["company"]], fields: [["event", "Festival name"], ["artists", "Artists"], ["company", "Organiser"], ["contact", "Contact person"]], host: "Production manager", flow: "Running order", ready: { stage: "Stage and barriers checked and covered for rain", sound: "Sound check done with every artist", lights: "Lights programmed and tested" } },
    launch: { label: "Product launch", kicker: "Product launch", title: [["event"], ["company"]], fields: [["event", "Product or launch name"], ["company", "Company"], ["contact", "Host or contact person"]], host: "Planner", flow: "Run of the event", ready: { stage: "Stage, screen and product display checked", sound: "Slides, microphones and sound tested", lights: "Reveal light rehearsed" } },
    conference: { label: "Conference", kicker: "Conference", title: [["event"], ["company"]], fields: [["event", "Conference title"], ["company", "Organiser"], ["contact", "Host or contact person"]], host: "Planner", flow: "Programme", ready: { stage: "Stage, screen and branding checked", sound: "Slides, microphones and sound tested", lights: "Speaker lit, screen kept clear of light" } },
    gala: { label: "Dinner or gala", kicker: "An evening with", title: [["event"], ["company"]], fields: [["event", "Dinner or gala title"], ["company", "Hosted by"], ["contact", "Contact person"]], host: "Planner", flow: "Run of the evening", ready: { stage: "Stage and dance floor built and checked", lights: "Warm light on the tables, stage lit" } },
    school: { label: "School event", kicker: "School event", title: [["event"], ["school"]], fields: [["event", "Event title"], ["school", "School"], ["contact", "Head or coordinator"]], host: "Planner", flow: "Programme", ready: { stage: "Stage and steps checked for children", sound: "Microphones tested at the right height", lights: "Lights focused on the stage" } },
    charity: { label: "Charity event", kicker: "In support of", title: [["cause"], ["event"]], fields: [["cause", "Cause or charity"], ["event", "Event title"], ["contact", "Host or contact person"]], host: "Planner", flow: "Run of the event", ready: { stage: "Stage, screen and film checked", sound: "Microphones and film sound tested", lights: "Speaker lit, screen kept clear of light" } },
    custom: { label: "Custom event", kicker: "", title: [["eventtitle"]], fields: [["eventtitle", "Event name"], ["hostedby", "Hosted by"]], host: "Planner", flow: "Order of the day", ready: {} },
  };
  const NOTES = [["decor", "Decor style"], ["special", "Special customizations"], ["requests", "Special requests"], ["notes", "Notes"]];
  const SHORT = [...new Set(Object.values(EVENTS).flatMap((e) => e.fields.map((f) => f[0])))], LINKED = ["date", "place", "area", "theme", "style", "styleown", "host", ...SHORT];
  const DETAIL_MAX = Object.fromEntries([...LINKED.map((k) => [k, 80]), ["age", 3], ["years", 3], ["phone", 30], ...NOTES.map(([k]) => [k, 400])]);
  const realDate = (t) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || ""); if (!m) return null; const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return +m[1] >= 1900 && d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? d : null; };
  /* Written out by hand so every browser prints the same words, and in UTC so no time zone can move the day. */
  function niceDate(t) {
    const d = realDate(t); if (!d) return "";
    return `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getUTCDay()]} ${d.getUTCDate()} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }
  /* Details come back from the browser or from a link, so only known fields survive, as short plain text. */
  function cleanDetails(raw) {
    const D = {}; if (!raw || typeof raw !== "object") return D;
    for (const k in DETAIL_MAX) {
      if (!Object.prototype.hasOwnProperty.call(raw, k) || typeof raw[k] !== "string") continue;
      const long = NOTES.some((n) => n[0] === k), v = raw[k].replace(/\r\n?/g, "\n").replace(long ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]+/g, " ").replace(/\s*\n\s*/g, "\n").trim().slice(0, DETAIL_MAX[k]).trim();
      if (v) D[k] = v;
    }
    if (!realDate(D.date)) delete D.date; if (D.style && !pickOne(THEMES, D.style, "")) delete D.style; for (const k of ["age", "years"]) if (D[k] && !/^\d+$/.test(D[k])) delete D[k];
    return D;
  }
  const eventOf = (s) => EVENTS[s.type];
  /* What to call the event in a sentence. A custom event is called what the planner called it. */
  const eventName = (s, D) => (s.type === "custom" && cleanDetails(D).eventtitle) || EVENTS[s.type].label;
  /* Everything the cover says. Empty fields never reach it, so there is no blank row to hide. */
  function masterMap(s, raw) {
    const D = cleanDetails(raw), E = eventOf(s), at = E.title.findIndex((g) => g.some((k) => D[k])), used = at < 0 ? [] : E.title[at], named = at >= 0;
    const style = D.style === "custom" ? D.styleown || "" : D.style ? THEMES[D.style] : "", place = [D.place, D.area].filter(Boolean).join(", "), date = niceDate(D.date);
    const facts = [["Event", s.type === "custom" && named ? "" : E.label], ["Date", date], ["Venue", place], ["Guests", s.guests.toLocaleString("en-US")], ...E.fields.filter(([k]) => !used.includes(k)).map(([k, label]) => [k === "age" ? "Turning" : label, D[k]]), ["Theme", D.theme], ["Theme style", style], [E.host, D.host], ["Contact", D.phone]].filter((f) => f[1]);
    return { label: E.label, flow: E.flow, named, kicker: at === 0 ? E.kicker : named ? E.label : "", title: named ? used.map((k) => D[k]).filter(Boolean).join(" & ") : E.label + " plan", date, place, facts, notes: NOTES.map(([k, label]) => [label, D[k]]).filter((n) => n[1]), moments: SCENES[s.type].moments.map((m) => [m.name, m.copy]), any: Object.keys(D).length > 0 };
  }
  function encodeDetails(s, raw) {
    const D = cleanDetails(raw), mine = eventOf(s).fields.map((f) => f[0]), q = new URLSearchParams();
    for (const k of LINKED) if (D[k] && (!SHORT.includes(k) || mine.includes(k)) && (k !== "styleown" || D.style === "custom")) q.set(k, D[k]);
    /* the last mark keeps chat apps from cutting a full stop off the end of a name */
    return q.toString() && "map=1&" + q + "&end=1";
  }
  function decodeDetails(hash) { const q = new URLSearchParams(String(hash || "").replace(/^#/, "").slice(0, 6000)); return q.get("map") === "1" ? cleanDetails(Object.fromEntries(LINKED.filter((k) => q.has(k)).map((k) => [k, q.get(k)]))) : null; }
  /* What a short link may show, and nothing else: the layout, and the names, date, place and theme if the planner wants them on it. */
  function publicPlan(s, raw, names = false) {
    const m = masterMap(s, raw), q = new URLSearchParams(names ? encodeDetails(s, raw) : ""); q.delete("map"); q.delete("end");
    return { type: s.type, title: names && m.named ? m.title : "", query: encode(s), details: Object.fromEntries(q) };
  }
  /* Where a visitor came from, as one broad word. The address itself is never sent. */
  function arrivedFrom(referrer, utm, here) {
    const u = { whatsapp: "whatsapp", wa: "whatsapp", facebook: "social", fb: "social", instagram: "social", ig: "social", tiktok: "social", x: "social", google: "search", bing: "search", email: "email", newsletter: "email", qr: "print", flyer: "print", poster: "print" }, k = String(utm || "").trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(u, k)) return u[k]; const h = (/^[a-z-]+:\/\/([^/:?#]+)/i.exec(referrer || "") || [])[1]; if (!h) return "direct"; if (h === here) return "site";
    return /(^|\.)(whatsapp\.com|wa\.me)$|^com\.whatsapp/.test(h) ? "whatsapp" : /(^|\.)(facebook\.com|instagram\.com|tiktok\.com|x\.com|t\.co|linkedin\.com|youtube\.com)$/.test(h) ? "social" : /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com)$/.test(h) ? "search" : "other";
  }
  const setupList = (s) => ({ ...CHECKLIST, ...eventOf(s).ready });
  /* The vendors this event needs plus any booked beyond that, booked ones first. */
  const vendorList = (s) => Object.keys(VENDORS).filter((k) => s.vendors.includes(k) || SCENES[s.type].needs.includes(k)).map((k) => ({ label: VENDORS[k], done: s.vendors.includes(k) })).sort((a, b) => b.done - a.done);
  const setupRows = (s) => Object.entries(setupList(s)).filter(([k]) => s.checks.includes(k) || !((k === "rain" && !VENUES[s.venue].out) || (k === "canopy" && s.canopy === "none"))).map(([k, label]) => ({ label, done: s.checks.includes(k) }));
  /* A plain name for any colour, so a client can say it out loud: the nearest one on this list. */
  const COLOUR_NAMES = { White: "#FFFFFF", Ivory: "#F3EAD8", Champagne: "#F1DDB2", Sand: "#EADBC3", Silver: "#C4C7CC", "Pale blue": "#DCE3EE", "Off white": "#F3F3EF", "Light grey": "#E6E6E4", Mint: "#C4E8D2", Lilac: "#E7DDF5", Blush: "#E9C7C0", Rose: "#B76E79", Grey: "#80848C", Charcoal: "#2B2D33", Black: "#111114", Gold: "#D6AA42", Bronze: "#8A5A34", Copper: "#B5651D", Orange: "#E8761E", Yellow: "#F4D03F", Red: "#C41E24", Wine: "#7A1F1F", Magenta: "#C41351", Purple: "#4B2A86", Lavender: "#9A7FD1", Navy: "#1B2A55", "Royal blue": "#2450C8", "Sky blue": "#6FB1E8", "Steel blue": "#5B7DB8", Teal: "#16808A", Emerald: "#0F6B4F", Green: "#2E8B3D", Sage: "#8FA67F", Olive: "#6F8054", "Dark brown": "#4A3224" };
  const colourName = (hex) => { const c = rgb(hex); return Object.entries(COLOUR_NAMES).map(([n, h]) => [n, hypot(...rgb(h).map((v, i) => v - c[i]))]).sort((a, b) => a[1] - b[1])[0][0]; };
  const swatches = (s) => colours(s).map((hex, i) => ({ use: ["Primary", "Secondary", "Accent"][i], hex: hex.toUpperCase(), name: colourName(hex) }));

  /* ---------- people, light, roof: also shared by both views ---------- */
  /* Everyone in the scene, in venue metres: who sits where, and who stands around the moment's focus. */
  function people(s) {
    const m = momentOf(s), dress = SCENES[s.type].crowd, provided = guestSeats(s.elements); let standing = 0; const fill = m.seated * (provided > s.guests ? s.guests / provided : 1), out = [], tone = (n) => dress[floor(noise(n) * dress.length)];
    s.elements.forEach((e, i) => {
      const k = KINDS[e.kind], share = k.seats ? fill : k.host || e.kind === "choir" || e.kind === "clergy" ? 1 : 0; if (!share) return;
      const base = onDeck(s, e) ? DECK : 0, rows = many(e.h, ROW);
      chairsOf(e).forEach(([x, y], j) => { const n = i * 61 + j; if (noise(n) >= share) return; const [wx, wy] = toWorld(e, x, y), riser = e.kind === "choir" ? 0.25 * (floor((y + e.h / 2) / (e.h / rows)) + 1) : 0; out.push({ id: e.id, k: e.id + "." + j, x: wx, y: wy, lx: x, ly: y, z: base + riser, sit: e.kind !== "cocktail" && e.kind !== "choir", c: k.host ? (j ? "#1D1D26" : "#F6F1E7") : tone(n + 7) }); });
    });
    for (const kind in m.crowd) {
      const e = s.elements.find((q) => q.kind === kind); if (!e) continue;
      const v = m.crowd[kind], k = KINDS[kind], area = (k.flat ? e.w * e.h : (e.w + 2) * 2.4), n = v >= 1 ? v : min(round(v * s.guests), floor(area * 1.7));
      const back = ["pulpit", "lectern", "dj"].includes(kind), cy = inside({ ...e, w: 400, h: 400, y: e.y, x: e.x }, 0, 0) && (() => { const a = -e.rot * RAD; return (s.w / 2 - e.x) * sin(a) + (s.l / 2 - e.y) * cos(a); })(), side = (cy < 0 ? -1 : 1) * (back ? -1 : 1);
      for (let i = 0; i < n; i++) {
        const u = noise(i * 3.1 + 5), t = noise(i * 5.7 + 9); let x, y;
        if (k.flat || kind === "stage") { x = n === 2 ? (i ? 0.32 : -0.32) : (u - 0.5) * (e.w - 0.6); y = n === 2 ? 0 : (t - 0.5) * (e.h - 0.6); }
        else { x = n === 1 ? 0 : (u - 0.5) * (e.w + 1.2); y = side * (e.h / 2 + (n === 1 ? 0.35 : 0.45 + t * (n > 12 ? 2.2 : 1))); }
        const [wx, wy] = toWorld(e, x, y), deck = s.elements.some((q) => q.kind === "stage" && inside(q, wx, wy)); out.push({ id: "", k: "s" + standing++, dance: kind === "dance" || kind === "aisle", x: wx, y: wy, z: deck ? DECK : 0, sit: false, c: n === 2 && k.flat ? (i ? "#1D1D26" : "#F6F1E7") : tone(i + 91) });
      }
    }
    return out;
  }
  const focusOf = (s) => { const m = momentOf(s); return s.elements.filter((e) => m.focus.includes(e.kind)); };
  function tint(s) {
    const lift = (c) => { const m = max(...c, 1); return c.map((v) => v * 255 / m); }, c3 = lift(rgb(colours(s)[2])), base = { warm: [255, 190, 120], white: [255, 238, 214] }[momentOf(s).tint];
    return base ? mix(base, c3, 0.3) : c3;
  }
  /* Each lighting position aims at the moment's focus. */
  function beams(s) {
    const m = momentOf(s), aim = focusOf(s), lights = s.elements.filter((e) => e.kind === "light"), col = tint(s), alt = mix(col, rgb(colours(s)[0]).map((v) => max(v, 90)), 0.45);
    return lights.map((e, i) => { const t = aim.length ? aim[i % aim.length] : { x: s.w / 2, y: s.l / 2 }; return { from: [e.x, e.y, 2.8 + (onDeck(s, e) ? DECK : 0)], to: [t.x, t.y, 0.05], r: clamp((t.w ? min(t.w, t.h) : 2) * 0.5, 0.9, 2.4), c: i % 2 ? alt : col, a: m.beam }; });
  }
  /* Roof faces and posts. The plan draws the same faces from above. */
  function roof(s) {
    const W = s.w, L = s.l, type = s.canopy === "none" ? (s.venue === "marquee" ? "aframe" : "") : s.canopy; if (!type) return null;
    const faces = [], posts = [], x0 = -0.2, y0 = -0.2, w = W + 0.4, l = L + 0.4, eave = 3.1;
    const postLine = (nx, ny) => { for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) if (!i || !j || i === nx || j === ny) posts.push([x0 + w * i / nx, y0 + l * j / ny]); };
    if (type === "aframe" || type === "clear") {
      const n = type === "clear" ? max(1, round(w / 20)) : max(1, round(w / 10)), b = w / n, up = clamp(b * 0.24, 1.2, 3.4), k = max(2, round(l / 5));
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = x0 + i * b, t = y0 + l * j / k, u = y0 + l * (j + 1) / k; faces.push([[a, t, eave], [a + b / 2, t, eave + up], [a + b / 2, u, eave + up], [a, u, eave]], [[a + b / 2, t, eave + up], [a + b, t, eave], [a + b, u, eave], [a + b / 2, u, eave + up]]); }
      postLine(n, k);
    } else if (type === "dome") {
      const n = 10, k = max(2, round(l / 5)), up = clamp(w * 0.2, 2, 6), z = (i) => eave + up * sin(PI * i / n), x = (i) => x0 + w / 2 - cos(PI * i / n) * w / 2;
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const t = y0 + l * j / k, u = y0 + l * (j + 1) / k; faces.push([[x(i), t, z(i)], [x(i + 1), t, z(i + 1)], [x(i + 1), u, z(i + 1)], [x(i), u, z(i)]]); }
      postLine(1, k);
    } else if (type === "stretch") {
      const n = 8, z = (i, j) => { const a = i / n, b = j / n, edge = min(a, 1 - a, b, 1 - b); return 2.4 + 2.5 * sin(PI * min(0.5, edge * 1.6)) + 0.55 * cos(a * 4 * PI) * cos(b * 4 * PI); }, P = (i, j) => { const pull = (t) => 0.5 * sin(PI * t); return [x0 + w * i / n + (i === 0 ? pull(j / n) : i === n ? -pull(j / n) : 0), y0 + l * j / n + (j === 0 ? pull(i / n) : j === n ? -pull(i / n) : 0), z(i, j)]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) faces.push([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
      postLine(2, 2);
    } else {
      const nx = max(1, round(w / 7)), ny = max(1, round(l / 7)), b = w / nx, d = l / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const a = x0 + i * b, t = y0 + j * d, m = [a + b / 2, t + d / 2], out = [[a, t], [a + b, t], [a + b, t + d], [a, t + d]], mid = out.map(([x, y]) => [m[0] + (x - m[0]) * 0.35, m[1] + (y - m[1]) * 0.35, eave + 0.9]);
        for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; faces.push([[...out[q], eave], [...out[r], eave], mid[r], mid[q]], [mid[q], mid[r], [...m, eave + 2.9]]); }
      }
      postLine(nx, ny);
    }
    return { type, faces, posts, eave };
  }
  /* Trees and palms outside the edge, so the two views agree on the setting too. */
  function scenery(s) {
    const type = { garden: "tree", marquee: "tree", beach: "palm", compound: "tree" }[s.venue]; if (!type) return [];
    const out = [], n = s.venue === "compound" ? 2 : 4; for (let i = 0; i < n; i++) { const t = (i + 0.3 + noise(i) * 0.4) / n; out.push({ type, x: -2.3 - noise(i + 3) * 0.6, y: t * s.l * (s.venue === "compound" ? 0.55 : 1), r: 1 + noise(i + 5) * 0.5 }); if (n > 2) out.push({ type, x: t * s.w, y: -2.3, r: 1 + noise(i + 8) * 0.5 }); }
    return out;
  }
  /* The 360 view's solids: the same parts as the plan, turned into venue metres with a height. */
  function solids(s) {
    const focus = new Set(focusOf(s).map((e) => e.id)), out = [];
    for (const e of s.elements) {
      const base = onDeck(s, e) ? DECK : 0, common = { id: e.id, focus: focus.has(e.id) };
      for (const p of partsOf(e, s)) {
        const n = p.r > 0.5 ? 14 : 8, local = p.t === "c" ? Array.from({ length: n }, (_, i) => [p.x + cos(i / n * 2 * PI) * p.r, p.y + sin(i / n * 2 * PI) * p.r]) : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [p.x + a * p.w / 2, p.y + b * p.h / 2]);
        out.push({ ...common, poly: local.map(([x, y]) => toWorld(e, x, y)), z0: p.z0 + base, z1: p.z1 + base, c: paint(s, p.c), low: !!p.low });
      }
      if (hasChairs(e.kind)) for (const [x, y, a] of chairsOf(e)) { if (e.kind === "choir") continue; const [wx, wy] = toWorld(e, x, y); out.push({ ...common, chair: [wx, wy, (e.rot + a) * RAD], z0: base, z1: base + 0.9, c: paint(s, "c2") }); }
    }
    return out;
  }

  /* ---------- guests ---------- */
  const cleanGuests = (v, old = 100) => (v !== "" && v !== null && Number.isFinite(+v) ? clamp(round(+v), ...RANGE.guests) : old);
  /* The plus and minus buttons land on round numbers and take bigger steps for bigger crowds. */
  function stepGuests(g, dir) {
    const by = dir > 0 ? (g >= 1000 ? 100 : g >= 500 ? 50 : 10) : g > 1000 ? 100 : g > 500 ? 50 : 10;
    return cleanGuests(dir > 0 ? floor(g / by) * by + by : ceil(g / by) * by - by, g);
  }

  /* ---------- budget ---------- */
  /* A budget is only what the planner changed. Everything else is worked out from the plan each time, so new guest
     numbers move the automatic lines and can never overwrite a number somebody typed.
     Amounts live in the page and in this browser. They are never part of the state, so they can never reach a link.
     r is a market range taken from published guides. A line without r is a round starter figure, and the page says so. */
  const RITES = { wedding: "Rings, church and registration", traditional: "Marriage list and rings", funeral: "Funeral arrangements", church: "Service and ministry", corporate: "Brand and programme", birthday: "Celebration extras" };
  const GROUPS = { food: "Food and drinks", venue: "Venue", space: "Canopy, chairs and tables", decor: "Decor and flowers", light: "Lighting and screens", sound: "Sound and entertainment", rites: "Ceremony", media: "Photo and video", look: "Attire and beauty", team: "Team on the day", site: "Power, safety and comfort", move: "Transport", extras: "Invitations, gifts and thank yous", own: "Your own items" };
  const groupName = (s, g) => (g === "rites" ? SCENES[s.type].rites || RITES[s.preset] : GROUPS[g]);
  const LETTER = { wedding: "w", traditional: "t", funeral: "f", church: "c", corporate: "o", birthday: "b" };
  const VENUE_COST = { hall: 12000, garden: 8000, beach: 8000, rooftop: 10000, church: 3000, compound: 1000, marquee: 8000 };
  const CANOPY_COST = { aframe: 800, dome: 2500, stretch: 3000, pagoda: 700, clear: 5000 };
  /* [id, group, name, quantity, price each, on by default, what one is, extras]
     Letters stand for events: w wedding, t traditional, f funeral, c church, o corporate, b birthday.
     A list of letters says where a line starts switched on. only says where it is offered at all. */
  const COSTS = [
    ["catering", "food", "Food and catering", (c) => c.g, { w: 200, t: 180, f: 150, c: 150, o: 220, b: 170 }, "wtfob", "guest", { r: [150, 400], svc: 1 }],
    ["drinks", "food", "Drinks", (c) => c.g, { w: 40, t: 35, f: 25, c: 20, o: 35, b: 45 }, "wtfob", "guest", { svc: 1 }],
    ["water", "food", "Water and ice", (c) => c.g, 8, "wtfcob", "guest"],
    ["cake", "food", "Cake", 1, { w: 2500, t: 1500, o: 1500, b: 1200 }, (c) => c.has("cake"), "cake", { only: "wtob" }],
    ["smallchops", "food", "Small chops and starters", (c) => c.g, 35, "", "guest", { svc: 1 }],
    ["vendormeals", "food", "Meals for vendors and crew", (c) => c.crew, 60, "wtfcob", "crew member"],
    ["corkage", "food", "Corkage for your own drinks", 1, 1000, "", "event", { only: "wtob" }],
    ["hall", "venue", "Venue hire", 1, (c) => VENUE_COST[c.s.venue], (c) => c.s.venue !== "compound" && !(c.p === "c" && c.s.venue === "church"), "event"],
    ["permits", "venue", "Permits and licences", 1, 800, (c) => c.p === "o" || c.s.venue === "beach", "event"],
    ["overtime", "venue", "Overtime and extra hours", 1, 1000, "", "event"],
    ["canopy", "space", "Canopy or tent", (c) => max(1, ceil(c.s.w * c.s.l / (c.s.canopy === "pagoda" ? 50 : 100))), (c) => CANOPY_COST[c.s.canopy] || 800, (c) => c.s.canopy !== "none", (c) => (c.s.canopy === "pagoda" ? "50 sq m" : "100 sq m")],
    ["chairs", "space", "Chairs", (c) => c.chairs || c.g, 15, (c) => c.chairs > 0, "chair"],
    ["tables", "space", "Tables", (c) => c.tables || 1, 40, (c) => c.tables > 0, "table"],
    ["linen", "space", "Table linen and settings", (c) => c.tables || 1, 60, (c) => c.tables > 0, "table"],
    ["lounge", "space", "Lounge sets", (c) => c.lounge || 1, 600, (c) => c.lounge > 0, "set"],
    ["dance", "space", "Dance floor hire", 1, 1500, (c) => c.has("dance"), "event", { only: "wtob" }],
    ["stage", "space", "Stage or platform hire", 1, 2500, (c) => c.has("stage") && c.p !== "c", "event"],
    ["raincover", "space", "Rain cover and side walls", 1, 1500, "", "event", { only: (c) => c.out }],
    ["decor", "decor", "Decor and backdrop", 1, { w: 12000, t: 8000, f: 5000, c: 2500, o: 5000, b: 3000 }, "wtfcob", "event", { r: { w: [12000, 40000] } }],
    ["flowers", "decor", "Flowers and centrepieces", (c) => c.tables || 6, (c) => (c.p === "w" || c.p === "t" ? 150 : 80), "wtfcob", "table or stand"],
    ["balloons", "decor", "Balloon backdrop", 1, 1000, "b", "backdrop", { only: "wtcob", from: 1000 }],
    ["draping", "decor", "Ceiling draping", 1, 3000, "", "event"],
    ["light", "light", "ShowMe lighting package", 1, 0, "wtfcob", "event day"],
    ["led", "light", "LED screen", 1, 2500, (c) => c.has("screen"), "screen", { r: [1300, 8500] }],
    ["sound", "sound", "Sound system and microphones", (c) => ceil(c.g / 400), 2000, "wtfcob", "400 guests"],
    ["dj", "sound", "DJ", 1, 2500, (c) => c.has("dj") && "wtob".includes(c.p), "event", { only: "wtfob" }],
    ["mc", "sound", "MC", 1, (c) => (c.p === "f" ? 1000 : 2000), "wtfo", "event"],
    ["band", "sound", "Live band or artiste", 1, 6000, "", "event"],
    ["cultural", "sound", "Drummers and cultural troupe", 1, 2000, "t", "group", { only: "wtfo" }],
    ["rings", "rites", "Rings", 1, { w: 3000, t: 1500 }, "wt", "pair", { only: "wt" }],
    ["registration", "rites", "Marriage registration", 1, 1000, "wt", "couple", { only: "wt", r: [500, 1500] }],
    ["officiant", "rites", "Officiant and church offering", 1, 1000, "wf", "event", { only: "wtf" }],
    ["tradlist", "rites", "Traditional marriage list", 1, 15000, "", "list", { only: "w", r: [10000, 30000] }],
    ["tirinsa", "rites", "Tiri nsa, the head drinks", 1, 2500, "t", "family", { only: "t" }],
    ["akonta", "rites", "Akonta sekan, for the bride's brothers", 1, 1000, "t", "family", { only: "t" }],
    ["dowry", "rites", "Gifts and dowry items", 1, 9000, "t", "list", { only: "t" }],
    ["parents", "rites", "Drinks and envelopes for parents and elders", 1, 1500, "t", "family", { only: "t" }],
    ["okyeame", "rites", "Okyeame, the family spokesperson", 1, 800, "t", "family", { only: "t" }],
    ["coffin", "rites", "Coffin or casket", 1, 7000, "f", "coffin", { only: "f" }],
    ["morgue", "rites", "Morgue and preparation", 1, 3000, "f", "family", { only: "f" }],
    ["burial", "rites", "Burial plot and permit", 1, 4000, "f", "plot", { only: "f" }],
    ["hearse", "rites", "Hearse and burial transport", 1, 2500, "f", "day", { only: "f" }],
    ["portrait", "rites", "Portrait and obituary posters", 1, 1200, "f", "set", { only: "f" }],
    ["wreaths", "rites", "Wreaths", 3, 300, "f", "wreath", { only: "f" }],
    ["thanksgiving", "rites", "Thanksgiving service", 1, 3000, "f", "service", { only: "f" }],
    ["speaker", "rites", { c: "Guest minister and honorarium", o: "Guest speaker" }, 1, 2000, "c", "person", { only: "co" }],
    ["choir", "rites", "Choir and instrumentalists", 1, 1200, "c", "group", { only: "cf" }],
    ["communion", "rites", "Communion and offering materials", 1, 400, "", "service", { only: "c" }],
    ["publicity", "rites", { c: "Publicity and flyers", o: "Promotion and adverts" }, 1, (c) => (c.p === "o" ? 3000 : 1000), "co", "event", { only: "co" }],
    ["branding", "rites", "Branding and banners", 1, 4000, "o", "event", { only: "co" }],
    ["badges", "rites", "Registration desk and badges", (c) => c.g, 15, "o", "guest", { only: "o" }],
    ["materials", "rites", "Folders and conference materials", (c) => c.g, 25, "", "guest", { only: "o" }],
    ["wifi", "rites", "Event internet", 1, 500, "", "event", { only: "o" }],
    ["kids", "rites", "Children's games and entertainment", 1, 1200, "b", "event", { only: "bwc" }],
    ["naming", "rites", "Naming ceremony items", 1, 800, "", "set", { only: "b" }],
    ["photo", "media", "Photography", 1, { w: 4000, t: 3000, f: 2000, c: 1500, o: 3000, b: 1500 }, "wtfob", "event"],
    ["video", "media", "Video", 1, { w: 4000, t: 3000, f: 2000, c: 1500, o: 3000, b: 1500 }, "wtfo", "event"],
    ["livestream", "media", "Livestream", 1, 1500, "c", "event"],
    ["drone", "media", "Drone filming", 1, 1500, "", "event"],
    ["attire", "look", { w: "Outfits for the couple", t: "Outfits for the couple", b: "Celebrant's outfit" }, 1, { w: 8000, t: 3000, b: 1000 }, "wtb", "set", { only: "wtb" }],
    ["kente", "look", "Kente", 1, 5000, "t", "set", { only: "wt" }],
    ["makeup", "look", "Makeup and hair", 1, { w: 2000, t: 1500, b: 600 }, "wtb", "person", { only: "wtb" }],
    ["party", "look", "Bridal party outfits", 1, 3000, "", "group", { only: "w" }],
    ["cloth", "look", { w: "Family cloth", t: "Family cloth", f: "Mourning cloth for the family" }, 20, 150, "f", "person", { only: "wtf" }],
    ["planner", "team", "Planner or coordinator", 1, 5000, "wo", "event"],
    ["ushers", "team", "Ushers and protocol", (c) => max(2, ceil(c.g / 50)), 150, "wtfcob", "50 guests"],
    ["security", "team", "Security", (c) => max(2, ceil(c.g / 100)), 200, "wtfcob", "100 guests"],
    ["setup", "team", "Setup and takedown crew", (c) => max(3, ceil(c.g / 50)), 150, "wtfcob", "50 guests"],
    ["cleaning", "team", "Cleaning", (c) => max(2, ceil(c.g / 100)), 150, "wtfcob", "100 guests"],
    ["waiters", "team", "Waiters", (c) => max(2, ceil(c.g / 25)), 100, "", "25 guests", { only: "wtfob" }],
    ["generator", "site", "Generator", (c) => max(1, c.count("generator")), 1500, (c) => c.s.power, "generator", { stay: 1 }],
    ["fuel", "site", "Generator fuel", (c) => max(1, c.count("generator")), 600, (c) => c.s.power, "generator", { stay: 1 }],
    ["toilets", "site", "Mobile toilets", (c) => ceil(c.g / 75), 400, (c) => c.out && c.has("toilets"), "75 guests"],
    ["parking", "site", "Parking attendants", (c) => max(1, ceil(c.g / 150)), 100, (c) => c.g >= 100, "150 guests"],
    ["firstaid", "site", "First aid", 1, 800, (c) => c.g >= 200, "event"],
    ["lifeguard", "site", "Lifeguard", 1, 400, (c) => c.has("pool"), "event", { only: (c) => c.has("pool") }],
    ["fans", "site", "Fans or air coolers", (c) => ceil(c.g / 75), 150, "", "75 guests"],
    ["elders", "move", "Transport for elders and family", 1, 800, "wtf", "day"],
    ["buses", "move", "Buses for guests", (c) => max(1, ceil(c.g / 120)), 1200, "f", "120 guests"],
    ["car", "move", "Car for the couple", 1, 1500, "w", "day", { only: "wt" }],
    ["vendormove", "move", "Vendor and crew transport", 1, 1000, "wtfcob", "event"],
    ["rooms", "move", "Rooms for out of town crew", 1, 1500, "", "night"],
    ["invites", "extras", "Invitations", (c) => ceil(c.g / 2), 10, "wtob", "2 guests"],
    ["printing", "extras", { f: "Order of day booklets", c: "Programme sheets", d: "Programmes and printing" }, (c) => c.g, (c) => (c.p === "f" ? 15 : 5), "fco", "guest"],
    ["favours", "extras", { b: "Party packs", d: "Favours and souvenirs" }, (c) => c.g, 20, "b", "guest"],
    ["booth", "extras", "Photo booth", 1, 1500, (c) => c.has("booth"), "event"],
    ["wrapping", "extras", "Gift wrapping", 1, 300, "wt", "event", { only: "wtb" }],
    ["airtime", "extras", "Airtime and data", 1, 300, "wtfcob", "event"],
    ["tips", "extras", "Tips and appreciation", 1, (c) => (c.p === "w" || c.p === "f" ? 1500 : 800), "wtfcob", "event"],
  ].map(([id, group, name, qty, unit, on, per, x = {}]) => ({ id, group, name, qty, unit, on, per, ...x }));
  const COST_IDS = new Set(COSTS.map((d) => d.id)), OWN_MAX = 30, MONEY = 1e8;
  const amount = (v, top = MONEY) => clamp(round((Number(v) || 0) * 100) / 100, 0, top);
  /* fit holds what was changed to reach the target. It sits under everything the planner typed or ticked, and it is worked
     out again from the full plan each time, so it can always be taken away. */
  const noFit = () => ({ off: [], tier: {}, pkg: "", booth: null });
  const newBudget = () => ({ edits: {}, own: [], svc: 10, cont: 10, deposit: 50, paid: 0, target: 0, ticket: 0, pkg: "", skip: [], tier: {}, auto: true, fit: noFit() });
  /* Saved budgets come back from the browser, so check every field before using it. */
  function cleanBudget(raw) {
    const B = newBudget(); if (!raw || typeof raw !== "object") return B;
    const text = (v, n) => (typeof v === "string" ? v.slice(0, n) : ""), num = (v, top) => (typeof v === "number" && Number.isFinite(v) ? amount(v, top) : undefined);
    for (const [k, top] of [["svc", 30], ["cont", 30], ["deposit", 100], ["paid", MONEY], ["target", MONEY], ["ticket", 1e6]]) { const v = num(raw[k], top); if (v !== undefined) B[k] = v; }
    if (raw.edits && typeof raw.edits === "object") for (const id of Object.keys(raw.edits)) {
      const e = raw.edits[id], o = {}; if (!COST_IDS.has(id) || !e || typeof e !== "object") continue;
      const q = num(e.qty, 1e6), u = num(e.unit); if (q !== undefined) o.qty = q; if (u !== undefined && id !== "light") o.unit = u; if (typeof e.on === "boolean" && id !== "generator") o.on = e.on; if (text(e.note, 160)) o.note = text(e.note, 160); if (pickOne(PRI, e.pri, "")) o.pri = e.pri;
      if (Object.keys(o).length) B.edits[id] = o;
    }
    if (Array.isArray(raw.own)) raw.own.slice(0, OWN_MAX).forEach((e, i) => { if (e && typeof e === "object") B.own.push({ id: "own" + (i + 1), name: text(e.name, 80), qty: num(e.qty, 1e6) ?? 1, unit: num(e.unit) ?? 0, on: e.on !== false, note: text(e.note, 160), ...(pickOne(PRI, e.pri, "") ? { pri: e.pri } : {}) }); });
    B.pkg = text(raw.pkg, 60); if (Array.isArray(raw.skip)) B.skip = raw.skip.filter((v) => typeof v === "string").slice(0, 40);
    const tiers = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k, v]) => Object.prototype.hasOwnProperty.call(LEVELS, k) && [SIMPLE, 1, RICH].includes(v)));
    B.tier = tiers(raw.tier); if (typeof raw.auto === "boolean") B.auto = raw.auto;
    if (raw.fit && typeof raw.fit === "object") { const f = raw.fit, b = f.booth; B.fit = { off: Array.isArray(f.off) ? f.off.filter((id) => COST_IDS.has(id)) : [], tier: tiers(f.tier), pkg: text(f.pkg, 60), booth: Array.isArray(b) && b.length === 3 && b.every(Number.isFinite) ? b : null }; }
    return B;
  }
  /* Back to the starting estimates. Prices, quantities and ticks go. What only the planner knows stays: own items, notes,
     the limit, the ticket price and what is already paid. */
  function resetEstimates(B) {
    const edits = {}; for (const id in B.edits) { const { note, pri } = B.edits[id]; if (note || pri) edits[id] = { ...(note ? { note } : {}), ...(pri ? { pri } : {}) }; }
    return { ...newBudget(), edits, own: B.own.map((e) => ({ ...e })), target: B.target, auto: B.auto, ticket: B.ticket, paid: B.paid };
  }
  function costContext(s) {
    const S = SEATING[s.seating], n = {}; let zone = 0;
    for (const e of s.elements) { n[e.kind] = (n[e.kind] || 0) + 1; if (KINDS[e.kind].seats && !KINDS[e.kind].auto) zone += seatsOf(e); }
    const units = s.seating === "theatre" ? 0 : ceil(max(0, s.guests - zone) / seatsOf({ kind: s.seating, w: S.w, h: S.h })), sofa = s.seating === "lounge";
    return { s, g: s.guests, p: LETTER[s.preset], out: VENUES[s.venue].out, has: (k) => !!n[k], count: (k) => n[k] || 0, crew: 8 + ceil(s.guests / 50), tables: sofa ? 0 : units * S.tables, lounge: (sofa ? units : 0) + (n.loungeset || 0), chairs: sofa ? 0 : s.seating === "cocktail" ? ceil(s.guests * 0.3) : s.guests };
  }
  /* The real ShowMe package on the lighting line: the one that fits, or another real one the planner picked. */
  function packageFor(s, B) {
    const fit = recommend(s), cat = fit.cat, find = (id) => id && PACKAGES[cat].find((p) => cat + "-" + p[0] === id), own = B && (find(B.pkg) || find(B.fit.pkg)), id = own && cat + "-" + own[0];
    return own ? { ...fit, id, name: own[1], price: own[2], kit: own[3], href: "/full-service-booking?package=" + id } : fit;
  }
  /* What matters most. The planner can change any of these on the line itself. */
  const MUST = "catering water hall canopy chairs tables sound generator fuel toilets security setup cleaning vendormeals vendormove registration rings tirinsa akonta dowry parents okyeame attire coffin morgue burial hearse permits lifeguard officiant".split(" ");
  const NICE = "drinks cake decor flowers linen light dj mc photo video ushers tips planner stage led dance lounge portrait wreaths thanksgiving speaker choir branding badges publicity elders buses firstaid parking makeup kente printing tradlist raincover".split(" ");
  const priorityOf = (s, id) => SCENES[s.type].pri[id] || (MUST.includes(id) ? "must" : NICE.includes(id) ? "nice" : "opt");
  /* Lines that come in a simpler or richer version. Fixed fees, wages and family lists do not. */
  const SIMPLE = 0.75, RICH = 1.25, LEVELS = {
    catering: ["Choose a simpler menu", "Choose a richer menu"], drinks: ["Serve fewer kinds of drinks", "Offer a wider choice of drinks"], cake: ["Order a smaller cake", "Order a bigger cake"], hall: ["Look for a lower priced venue", "Look at a better venue"], canopy: ["Use a plainer canopy", "Use a better canopy"], linen: ["Use plain table linen", "Use better table settings"],
    decor: ["Simplify the decor", "Add more decor"], flowers: ["Use smaller centrepieces", "Use fuller flowers"], stage: ["Use a smaller stage", "Use a bigger stage"], sound: ["Hire a smaller sound system", "Hire a stronger sound system"], dj: ["Book a newer DJ", "Book a more experienced DJ"], mc: ["Book a newer MC", "Book a more experienced MC"], band: ["Book a smaller band", "Book a bigger band"],
    photo: ["Book fewer photo hours", "Book more photo hours"], video: ["Book a shorter video", "Book a fuller video"], attire: ["Spend less on outfits", "Spend more on outfits"], makeup: ["Book simpler makeup", "Book fuller makeup"], coffin: ["Choose a simpler coffin", "Choose a finer coffin"], branding: ["Print fewer banners", "Add more branding"], favours: ["Give smaller gifts", "Give better gifts"], planner: ["Hire a planner for fewer days", "Hire a planner for longer"],
  };
  /* A published range or a usual starting price is the floor: a simpler menu never drops below what food really costs. */
  function levelPrice(unit, level, range, from) {
    if (level === 1) return unit; const v = unit * level, by = v < 100 ? 5 : v < 1000 ? 10 : 50, near = round(v / by) * by;
    return level < 1 ? min(unit, max(near, range ? range[0] : from || 0)) : max(unit, range ? min(near, range[1]) : near);
  }
  function budgetLines(s, B = newBudget()) {
    const c = costContext(s), S = SCENES[s.type], give = (v) => (typeof v === "function" ? v(c) : v && typeof v === "object" && !Array.isArray(v) ? v[c.p] ?? v.d : v), at = (v, none) => (typeof v === "string" ? v.includes(c.p) : v === undefined ? none : !!v(c)), out = [];
    for (const d of COSTS) {
      if (!at(d.only, true)) continue;
      const e = B.edits[d.id] || {}, start = S.on.includes(d.id) || (!S.off.includes(d.id) && at(d.on, false)), listed = d.id === "light", pack = listed && packageFor(s, B), range = Array.isArray(d.r) ? d.r : d.r ? d.r[c.p] || null : null, fitted = B.fit.off.includes(d.id) && e.on === undefined;
      const level = LEVELS[d.id] ? B.tier[d.id] ?? B.fit.tier[d.id] ?? 1 : 1, full = listed ? pack.price : S.cost[d.id] ?? give(d.unit), autoQty = give(d.qty), autoUnit = levelPrice(full, level, range, d.from), qty = e.qty ?? autoQty, unit = listed ? autoUnit : e.unit ?? autoUnit, on = e.on ?? (start && !fitted);
      out.push({ id: d.id, group: d.group, name: listed ? `ShowMe ${pack.name} lighting package` : give(d.name), per: give(d.per), qty, unit, autoQty, autoUnit, on, start, shown: start || !!d.stay || Object.keys(e).length > 0, range, from: d.from || 0, full, level: e.unit === undefined ? level : 1, fitted: fitted && start, pri: e.pri || priorityOf(s, d.id), svc: !!d.svc, listed, scales: typeof d.qty === "function", edited: { qty: e.qty !== undefined, unit: e.unit !== undefined, on: e.on !== undefined }, note: e.note || "", total: on ? amount(qty * unit) : 0 });
    }
    for (const e of B.own) out.push({ pri: "must", ...e, group: "own", full: 0, level: 1, fitted: false, per: "item", autoQty: 1, autoUnit: 0, start: true, shown: true, range: null, from: 0, svc: false, listed: false, own: true, scales: false, edited: { qty: true, unit: true, on: false }, total: e.on ? amount(e.qty * e.unit) : 0 });
    return out;
  }
  /* Worked-out amounts are whole cedis. Pesewas only show when somebody typed them. */
  function budgetTotals(s, B = newBudget(), lines = budgetLines(s, B)) {
    const sum = (f) => amount(lines.reduce((n, l) => n + (f(l) ? l.total : 0), 0)), items = sum(() => true), service = round(sum((l) => l.svc) * B.svc / 100), subtotal = amount(items + service), contingency = round(subtotal * B.cont / 100), total = amount(subtotal + contingency);
    const deposit = round(total * B.deposit / 100), groups = Object.keys(GROUPS).map((id) => ({ id, name: groupName(s, id), total: sum((l) => l.group === id), on: lines.filter((l) => l.group === id && l.on).length })).filter((g) => g.on || g.total);
    const real = sum((l) => l.listed || l.own || l.edited.unit);
    return { items, service, subtotal, contingency, total, perGuest: round(total / max(1, s.guests)), deposit, balance: amount(total - deposit), paid: B.paid, remaining: amount(max(0, total - B.paid)), depositLeft: amount(max(0, deposit - B.paid)), left: round((B.target - total) * 100) / 100, over: B.target > 0 && total > B.target, groups, quoted: items ? real / items : 0 };
  }
  /* What more people really cost: the same plan and prices, priced again for a bigger crowd. */
  const moreGuests = (s, B, n) => round((budgetTotals({ ...s, guests: s.guests + n }, B).total - budgetTotals(s, B).total) * 100) / 100;
  function styleCosts(s, B = newBudget()) {
    const f = s.elements.filter((e) => !isSeat(e)), now = budgetTotals(s, B).total;
    return Object.keys(SEATING).map((k) => { const n = { ...s, seating: k }, l = budgetLines(n, B), seats = amount(l.filter((q) => ["chairs", "tables", "linen", "lounge", "flowers"].includes(q.id)).reduce((t, q) => t + q.total, 0)), total = budgetTotals(n, B, l).total; return { id: k, label: SEATING[k].label, seats, total, change: amount(abs(total - now)) * (total < now ? -1 : 1), fits: seatPlan(n, f).capacity >= s.guests }; });
  }
  /* What people forget. fix: lines to switch on. do: something to change on the plan or in the budget. */
  function reminders(s, B, lines = budgetLines(s, B)) {
    const off = (id) => { const l = lines.find((q) => q.id === id); return !!l && !l.on; }, c = costContext(s), out = [], put = (id, title, text, o = {}) => { if (!B.skip.includes(id)) out.push({ id, title, text, ...o }); }, feed = !off("catering");
    if (!s.power) put("generator", "No backup power", c.out ? "Outdoor lights, sound and catering need steady power." : "Light-off can stop the music and the lights. Ask what the venue has, or budget for a generator.", { do: "power", label: "Add a generator" });
    if (c.out && off("raincover")) put("rain", "No money set aside for rain", "Side walls or a rain cover cost less than losing the day.", { fix: ["raincover"], label: "Add rain cover" });
    if (c.out && off("toilets") && s.guests >= 60) put("toilets", "Toilets", `Can ${s.guests} people use what the venue has? If not, add mobile toilets.`, { fix: ["toilets"], label: "Add toilets" });
    if (off("vendormeals")) put("vendormeals", "Vendors need to eat", "Crew on site all day usually expect a plate.", { fix: ["vendormeals"], label: "Add vendor meals" });
    if (feed && !B.svc) put("svc", "Service charge", "Caterers and venues often add 10 to 15% to the food bill.", { do: "svc", label: "Add 10% service" });
    if (B.cont < 10) put("cont", "Small safety cushion", "Planners usually keep 10% aside for prices that move and people who turn up.", { do: "cont", label: "Set contingency to 10%" });
    if (feed) put("creep", `Plan for ${ceil(s.guests * 0.06)} extra people`, `Numbers often grow about 6% between the RSVP and the day. For this plan that adds about ${cedi(round(moreGuests(s, B, ceil(s.guests * 0.06))))}.`, { do: "creep", label: `Plan for ${s.guests + ceil(s.guests * 0.06)}` });
    if (s.preset === "wedding" && off("tradlist")) put("tradlist", "Traditional marriage is its own budget", "The list, drinks and gifts commonly run GH₵10,000 to 30,000. The bride's family gives the actual list.", { fix: ["tradlist"], label: "Add the marriage list" });
    if ("wtf".includes(c.p) && off("elders")) put("elders", "Getting the elders there", "Someone usually pays for the car that brings the elders and takes them home.", { fix: ["elders"], label: "Add elder transport" });
    if (off("tips")) put("tips", "Tips and appreciation", "Small envelopes on the day add up. Put a number on them now.", { fix: ["tips"], label: "Add tips" });
    if (s.guests >= 100 && off("firstaid")) put("firstaid", "First aid", "Know who helps if someone feels faint in the heat.", { fix: ["firstaid"], label: "Add first aid" });
    if ((c.p === "o" || c.p === "c") && c.out && off("permits")) put("permits", "Permits", "Public and outdoor events may need clearance. Ask the assembly and the police early.", { fix: ["permits"], label: "Add permits" });
    if (off("overtime") && !off("hall")) put("overtime", "Overtime", "Events run late. Ask the venue, the DJ and the crew what an extra hour costs.", { fix: ["overtime"], label: "Add overtime" });
    if (!B.edits.vendormove && !off("vendormove")) put("vendormove", "Vendor transport", "Ask every vendor if transport is inside the price, above all outside Accra.");
    return out;
  }
  /* A score out of 100 made of plain questions, so there is always a clear next step. */
  function readiness(s, B, lines = budgetLines(s, B), T = budgetTotals(s, B, lines), problems = risks(s)) {
    const on = (id) => lines.some((l) => l.id === id && l.on), high = problems.filter((r) => r.level === "high").length, quoted = min(1, T.quoted / 0.6);
    const steps = [
      { id: "target", points: 10, got: B.target > 0 ? 10 : 0, text: "Set your target budget" },
      { id: "inside", points: 20, got: B.target > 0 && !T.over ? 20 : 0, text: "Bring the total inside your target" },
      { id: "quotes", points: 25, got: round(25 * quoted), text: "Swap the starter estimates for real quotes, biggest lines first" },
      { id: "cushion", points: 10, got: B.cont >= 10 ? 10 : round(B.cont), text: "Keep 10% aside for surprises" },
      { id: "plan", points: 20, got: high ? 0 : 20, text: "Fix the warnings on the plan" },
      { id: "power", points: 10, got: on("generator") ? 10 : 0, text: "Budget for backup power" },
      { id: "care", points: 5, got: on("vendormeals") && on("security") && on("tips") ? 5 : 0, text: "Cover vendor meals, security and tips" },
    ];
    return { score: steps.reduce((n, q) => n + q.got, 0), steps, next: steps.filter((q) => q.got < q.points).sort((a, b) => (b.points - b.got) - (a.points - a.got))[0] || null };
  }
  /* Which budget lines pay for an item on the plan, and so for each moment. */
  const PAYS = { stage: ["stage"], sweetheart: ["decor"], headtable: ["decor"], couple: ["decor", "attire"], backdrop: ["decor"], dance: ["dance", "dj"], aisle: ["decor"], cake: ["cake"], gifts: ["favours", "wrapping"], dj: ["dj", "sound"], speakers: ["sound"], light: ["light"], booth: ["booth"], catering: ["catering"], bar: ["drinks"], dowry: ["dowry", "tirinsa"], altar: ["decor", "officiant"], pulpit: ["speaker", "sound"], lectern: ["sound", "mc"], choir: ["choir"], clergy: ["officiant", "speaker"], family: ["elders", "chairs"], vip: ["chairs"], mourners: ["cloth", "elders"], coffin: ["coffin", "wreaths"], portrait: ["portrait"], screen: ["led"], registration: ["badges", "printing"], loungeset: ["lounge"], entrance: ["ushers"], pool: ["lifeguard"], display: ["branding"], generator: ["generator", "fuel"], toilets: ["toilets"], parking: ["parking"], theatre: ["chairs"], lounge: ["lounge"] };
  const linesFor = (kinds, lines) => { const ids = [...new Set(kinds.flatMap((k) => PAYS[k] || (KINDS[k].auto ? ["tables", "chairs", "linen"] : [])))]; return ids.map((id) => lines.find((l) => l.id === id)).filter((l) => l && l.on); };
  const momentLines = (s, lines) => linesFor([...momentOf(s).focus, "light"], lines);
  /* ---------- target budget ---------- */
  const share = (part, all) => { const p = abs(part) / all * 100; return p && p < 1 ? "under 1%" : round(p) + "%"; };
  /* How far the plan is from the target, in one sentence. */
  function deviation(B, T) {
    if (!B.target) return { state: "none", short: "No target yet", text: "Set a target budget and the plan adjusts to it." };
    const gap = cedi(abs(T.left)), p = share(T.left, B.target);
    return T.left < 0 ? { state: "over", short: `${gap} over`, text: `${gap} over your target (${p})` } : T.left ? { state: "under", short: `${gap} left`, text: `${gap} under your target (${p})` } : { state: "even", short: "On target", text: "Exactly on your target" };
  }
  const RANK = { opt: 0, nice: 1, must: 2 }, KEEP = ["mc", "drinks", "dj", "cake", "photo", "light", "decor"];
  const cheaperPackages = (s, B) => { const now = packageFor(s, B); return PACKAGES[now.cat].filter((p) => p[2] < now.price).reverse().map((p) => now.cat + "-" + p[0]); };
  /* Trims the recommended plan until it fits: optional lines go first, then simpler versions, then lights step down, then
     nice to have lines. Must have lines are never removed. Anything typed or ticked by hand is left alone. Afterwards
     every cut that turned out not to be needed is put back, the most important first. */
  function fitBudget(s, B) {
    const base = { ...B, fit: noFit() }; if (!B.target) return base;
    const build = (steps) => { const f = noFit(); for (const [op, id] of steps) if (op === "off") f.off.push(id); else if (op === "tier") f.tier[id] = SIMPLE; else f.pkg = id; for (const id of f.off) delete f.tier[id]; return { ...B, fit: f }; };
    const total = (steps) => budgetTotals(s, build(steps)).total; if (total([]) <= B.target) return base;
    const free = budgetLines(s, base).filter((l) => l.on && !l.own && l.id !== "generator" && l.id !== "fuel" && !l.edited.on && !l.edited.qty && !l.edited.unit), size = (a, b) => b.total - a.total, pri = (p) => free.filter((l) => l.pri === p).sort(size);
    const simpler = (p) => pri(p).filter((l) => LEVELS[l.id] && B.tier[l.id] === undefined && levelPrice(l.full, SIMPLE, l.range, l.from) < l.unit).map((l) => ["tier", l.id]), light = free.find((l) => l.listed), off = (a) => a.map((l) => ["off", l.id]);
    const nice = pri("nice").filter((l) => !(l.listed && B.pkg)), order = [...off(pri("opt")), ...simpler("nice"), ...(light && !B.pkg ? cheaperPackages(s, base).map((id) => ["pkg", id]) : []), ...simpler("must"), ...off(nice.filter((l) => !KEEP.includes(l.id))), ...off(KEEP.map((id) => nice.find((l) => l.id === id)).filter(Boolean))];
    let used = []; for (const step of order) { used.push(step); if (total(used) <= B.target) break; }
    if (total(used) <= B.target) for (const step of [...used].reverse()) { const less = used.filter((q) => q !== step); if (total(less) <= B.target) used = less; }
    return build(used);
  }
  /* The same, with the plan kept in step: a photo booth that is cut leaves the floor, and comes back when there is money. */
  function fitPlan(s, B) {
    const spot = B.fit.booth; let n = s;
    if (spot && !s.elements.some((e) => e.kind === "booth")) { const a = add(s, "booth"), e = a.elements[a.elements.length - 1]; if (a !== s) n = edit(a, e.id, (q) => ({ ...q, x: spot[0], y: spot[1], rot: spot[2] })); }
    const out = fitBudget(n, B), booth = n.elements.filter((e) => e.kind === "booth");
    if (out.fit.off.includes("booth") && booth.length && !booth.some((e) => e.locked)) { out.fit.booth = [booth[0].x, booth[0].y, booth[0].rot]; for (const e of booth) n = remove(n, e.id); }
    return [n, out];
  }
  function fitReport(s, B) {
    const f = B.fit, names = budgetLines(s, B), name = (id) => (id === "booth" ? "Photo booth" : (names.find((l) => l.id === id) || {}).name), must = names.filter((l) => l.on && l.pri === "must").length;
    return { any: !!(f.off.length || Object.keys(f.tier).length || f.pkg), off: f.off.filter((id) => (B.edits[id] || {}).on === undefined).map(name).filter(Boolean), simpler: Object.keys(f.tier).filter((id) => B.tier[id] === undefined).map(name).filter(Boolean), pkg: f.pkg && !B.pkg && names.some((l) => l.listed && l.on) ? packageFor(s, B).name : "", must };
  }
  /* One tap changes that move the plan towards the target. Cuts start with what matters least, additions with what matters most.
     change is the real difference in the total, service charge and contingency included. */
  function applyIdea(s, B, { op, id, value }) {
    const n = { ...B, edits: { ...B.edits }, tier: { ...B.tier } };
    if (op === "off" || op === "on") { n.edits[id] = { ...(B.edits[id] || {}), on: op === "on" }; if (id === "booth") { const b = s.elements.filter((e) => e.kind === "booth"); if (op === "on" && !b.length) s = add(s, "booth"); if (op === "off") for (const e of b) s = remove(s, e.id); } }
    if (op === "tier") n.tier[id] = value; if (op === "pkg") n.pkg = value; if (op === "cont") n.cont = value; if (op === "seat") s = change(s, { seating: value }); if (op === "guests") s = change(s, { guests: value });
    return [s, n];
  }
  function ideas(s, B, lines = budgetLines(s, B), T = budgetTotals(s, B, lines)) {
    if (!B.target || !T.left) return []; const cut = T.left < 0, out = [];
    const put = (pri, title, idea) => { const [n, b] = applyIdea(s, B, idea), change = round((budgetTotals(n, b).total - T.total) * 100) / 100; if (cut ? change < 0 : change > 0 && change <= T.left) out.push({ key: idea.op + (idea.id || ""), pri, title, change, ...idea }); };
    const light = lines.find((l) => l.listed), all = PACKAGES[SCENES[s.type].cat], at = all.findIndex((p) => p[2] === light.unit);
    for (const l of lines) {
      if (l.own || l.listed || l.id === "generator" || l.id === "fuel") continue; const level = LEVELS[l.id] && !l.edited.unit;
      if (cut && l.on) { if (level && l.level > SIMPLE && levelPrice(l.full, SIMPLE, l.range, l.from) < l.unit && l.pri !== "opt") put(l.pri, LEVELS[l.id][0], { op: "tier", id: l.id, value: l.level > 1 ? 1 : SIMPLE }); else if (l.pri !== "must") put(l.pri, `Leave out: ${l.name}`, { op: "off", id: l.id }); }
      if (!cut && !l.on && !l.edited.on && (l.fitted || l.pri !== "opt" || l.start || ["smallchops", "favours", "band", "drone", "draping", "livestream", "booth"].includes(l.id))) put(l.pri, `Add: ${l.name}`, { op: "on", id: l.id });
      if (!cut && l.on && level && l.level < RICH) put(l.level < 1 ? l.pri : l.pri === "must" ? "nice" : l.pri, l.level < 1 ? `Go back to the standard: ${l.name}` : LEVELS[l.id][1], { op: "tier", id: l.id, value: l.level < 1 ? 1 : RICH });
    }
    if (light.on && cut && at > 0) put(light.pri, `Use the ${all[at - 1][1]} lighting package`, { op: "pkg", value: SCENES[s.type].cat + "-" + all[at - 1][0] });
    if (light.on && !cut && at < all.length - 1) put("nice", `Move up to the ${all[at + 1][1]} lighting package`, { op: "pkg", value: SCENES[s.type].cat + "-" + all[at + 1][0] });
    if (cut) {
      const seat = styleCosts(s, B).filter((c) => c.fits && c.change < 0).sort((a, b) => a.change - b.change)[0]; if (seat) put("nice", `Change the seating to ${seat.label.toLowerCase()}`, { op: "seat", value: seat.id });
      const each = moreGuests(s, B, 10) / 10, fewer = each > 0 ? clamp(ceil(-T.left / each / 5) * 5, 5, max(5, floor(s.guests * 0.2 / 5) * 5)) : 0; if (fewer && s.guests - fewer >= RANGE.guests[0]) put("must", `Invite ${fewer} fewer people`, { op: "guests", value: s.guests - fewer });
    } else if (B.cont < 10) put("must", "Set 10% aside for surprises", { op: "cont", value: 10 });
    return out.sort((a, b) => (cut ? RANK[a.pri] - RANK[b.pri] : RANK[b.pri] - RANK[a.pri]) || abs(b.change) - abs(a.change));
  }
  /* What the money goes on by priority, and what was left out of the usual list for this event. */
  function prioritySummary(s, B, lines = budgetLines(s, B)) {
    return { rows: Object.keys(PRI).map((id) => { const mine = lines.filter((l) => l.on && l.pri === id); return { id, label: PRI[id], count: mine.length, total: amount(mine.reduce((n, l) => n + l.total, 0)) }; }), out: [...lines.filter((l) => l.start && !l.on).map((l) => l.name), ...(B.fit.booth ? ["Photo booth"] : [])] };
  }
  const breakEven = (total, price) => (price > 0 ? ceil(total / price) : 0);
  const qtyText = (l) => (l.qty === 1 ? "" : ` (${l.qty.toLocaleString("en-US")} x ${cedi(l.unit)})`);
  /* The answer the planner looks for first: one list, used at the top and at the end of the printed budget. */
  function budgetSummary(s, B, T = budgetTotals(s, B)) {
    return [
      ["Subtotal (all budget items)", T.items], [`Service charge (${B.svc}%)`, T.service], [`Contingency (${B.cont}%)`, T.contingency], ["Total overall cost", T.total, "is-total"],
      [`Deposit to plan for (${B.deposit}%)`, T.deposit], ["Balance after deposit", T.balance], ["Paid so far", T.paid], ["Still to pay", T.remaining], ["Cost per guest", T.perGuest],
      ...(B.target ? [["Target budget", B.target], [T.over ? "Over target by" : "Under target by", `${cedi(abs(T.left))} (${share(T.left, B.target)})`, T.over ? "is-over" : ""]] : []),
    ].map(([label, value, cls = ""]) => ({ label, value: typeof value === "string" ? value : cedi(value), cls }));
  }
  function budgetText(s, B, title) {
    const lines = budgetLines(s, B), T = budgetTotals(s, B, lines);
    return [`${title || SCENES[s.type].label} budget for ${s.guests} guests`, "", ...T.groups.filter((g) => g.total).map((g) => `${g.name}: ${cedi(g.total)}`), ...(T.service ? [`Service charge (${B.svc}%): ${cedi(T.service)}`] : []), `Contingency (${B.cont}%): ${cedi(T.contingency)}`, "", `Total: ${cedi(T.total)}`, `Per guest: ${cedi(T.perGuest)}`, ...(B.target ? [`Target: ${cedi(B.target)}`, deviation(B, T).text] : []), "", ...prioritySummary(s, B, lines).rows.map((r) => `${r.label}: ${cedi(r.total)}`), "", "Planning estimate. Confirm every price with your vendors."].join("\n");
  }
  /* A leading =, +, - or @ would run as a formula in a spreadsheet, so typed text is made safe. */
  function budgetCsv(s, B) {
    const cell = (v) => { const t = String(v), q = typeof v === "string" && /^[=+\-@\t\r]/.test(t) ? "'" + t : t; return /[",\n\r]/.test(q) ? '"' + q.replace(/"/g, '""') + '"' : q; }, lines = budgetLines(s, B), T = budgetTotals(s, B, lines);
    return [["Category", "Item", "Quantity", "Price each (GHS)", "Total (GHS)", "Price source", "Priority", "Note"], ...lines.filter((l) => l.on).map((l) => [groupName(s, l.group), l.name || "Item", l.qty, l.unit, l.total, l.listed ? "ShowMe listed price" : l.edited.unit ? "Your price" : "Starter estimate", PRI[l.pri], l.note]), ["", `Service charge ${B.svc}%`, "", "", T.service, "", "", ""], ["", `Contingency ${B.cont}%`, "", "", T.contingency, "", "", ""], ["", "Total", "", "", T.total, "", "", ""], ["", "Per guest", "", "", T.perGuest, "", "", ""]].map((r) => r.map(cell).join(",")).join("\r\n");
  }

  /* ---------- how the 360 view moves ---------- */
  /* The same feel as the rig builder (rig.js): slow turn, momentum that fades, eased turns and zoom, one play button.
     v is a plain object, so the rules can be tested without a canvas. */
  const TURN = { spin: 0.16, fade: 3.4, stop: 0.02, ease: 9, zoom: 12, top: 6 }, PITCH = [0.05, 1.45];
  const ease = (dt, k) => 1 - Math.exp(-min(0.4, dt) * k);
  const motion = {
    start: (still) => ({ t: [0, 0, 0], yaw: 0.36, pitch: 0.8, dist: 30, zoomTo: 30, vel: 0, velP: 0, spin: !still, live: !still, goal: null, fly: null, clock: 2.4, sway: 0 }),
    playing: (v) => v.spin || v.live,
    /* play starts the turn, the people and the light together. pause stops all of it */
    toggle(v) { const on = !motion.playing(v); return Object.assign(v, { spin: on, live: on, vel: 0, velP: 0, goal: null }); },
    halt: (v) => Object.assign(v, { spin: false, live: false, vel: 0, velP: 0 }),
    turning: (v) => !!v.goal || !!v.fly || abs(v.vel) > TURN.stop || abs(v.velP) > TURN.stop || v.dist !== v.zoomTo,
    /* a finger or mouse turns the view and leaves speed behind for the release */
    drag(v, dyaw, dpitch, dt) {
      const top = (n) => clamp(n, -TURN.top, TURN.top); v.yaw += dyaw; v.pitch = clamp(v.pitch + dpitch, ...PITCH);
      v.vel = v.vel * 0.6 + top(dyaw / dt) * 0.4; v.velP = v.velP * 0.6 + top(dpitch / dt) * 0.4; return v;
    },
    /* held: a finger is down. close: the camera stands inside the room, so it looks left and right instead of going round */
    step(v, dt, { held = false, close = false } = {}) {
      if (v.live) v.clock += dt;
      if (v.fly) {
        const f = v.fly; f.at = min(1, f.at + dt / f.time); const k = f.at < 0.5 ? 4 * f.at ** 3 : 1 - (-2 * f.at + 2) ** 3 / 2, mid = (a, b) => a + (b - a) * k;
        v.t = f.from.t.map((n, i) => mid(n, f.to.t[i])); v.yaw = mid(f.from.yaw, f.to.yaw); v.pitch = mid(f.from.pitch, f.to.pitch); v.dist = v.zoomTo = mid(f.from.dist, f.to.dist);
        if (f.at === 1) { v.fly = null; v.sway = 0; } return v;
      }
      if (v.dist !== v.zoomTo) { v.dist += (v.zoomTo - v.dist) * ease(dt, TURN.zoom); if (abs(v.zoomTo - v.dist) < 0.02) v.dist = v.zoomTo; }
      if (v.goal) { const a = v.goal[0] - v.yaw, b = v.goal[1] - v.pitch, k = ease(dt, TURN.ease); v.yaw += a * k; v.pitch += b * k; if (abs(a) + abs(b) < 0.004) { [v.yaw, v.pitch] = v.goal; v.goal = null; } }
      else if (!held && (abs(v.vel) > TURN.stop || abs(v.velP) > TURN.stop)) {
        v.yaw += v.vel * dt; v.pitch = clamp(v.pitch + v.velP * dt, ...PITCH); const k = Math.exp(-dt * TURN.fade); v.vel *= k; v.velP *= k;
        if (abs(v.vel) <= TURN.stop) v.vel = 0; if (abs(v.velP) <= TURN.stop || v.pitch === PITCH[0] || v.pitch === PITCH[1]) v.velP = 0;
      } else if (v.spin && !held) { v.sway += dt; v.yaw += close ? cos(v.sway * 0.35) * 0.13 * dt : TURN.spin * dt; }
      return v;
    },
  };
  /* How much people move and light sweeps at a moment. Funerals stay still, and only the lively moments sweep. */
  function liveliness(s) { const m = momentOf(s), quiet = s.preset === "funeral"; return { sway: quiet ? 0.12 : 0.35 + 0.65 * m.beam, sweep: quiet ? 0 : m.tint === "accent" ? 1.3 * m.beam : 0.12, pulse: quiet ? 0.03 : m.tint === "accent" ? 0.2 : 0.07 }; }

  /* ---------- the plan, as SVG text, for the screen and for paper ---------- */
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const f2 = (v) => String(r2(v));
  const planBox = (s) => [-MARGIN, -MARGIN, s.w + 2 * MARGIN, s.l + 2 * MARGIN];
  function crowdSvg(s, all = people(s)) { return all.filter((p) => !p.id).map((p) => `<circle cx="${f2(p.x)}" cy="${f2(p.y)}" r=".2" fill="${p.c}" stroke="#0B0B10" stroke-width=".05"/>`).join(""); }
  function beamSvg(s) {
    return beams(s).map((b) => { const dx = b.to[0] - b.from[0], dy = b.to[1] - b.from[1], d = hypot(dx, dy) || 1, nx = -dy / d * b.r, ny = dx / d * b.r; return `<path d="M${f2(b.from[0])} ${f2(b.from[1])}L${f2(b.to[0] + nx)} ${f2(b.to[1] + ny)}A${f2(b.r)} ${f2(b.r)} 0 0 0 ${f2(b.to[0] - nx)} ${f2(b.to[1] - ny)}Z" fill="${css(b.c)}" opacity="${r2(0.08 + b.a * 0.2)}"/>`; }).join("");
  }
  const elementTransform = (e) => `translate(${f2(e.x)} ${f2(e.y)}) rotate(${e.rot})`;
  function planSvg(s, { selected = "", editable = false, paper = false } = {}) {
    const V = VENUES[s.venue], [bx, by, bw, bh] = planBox(s), m = momentOf(s), font = max(0.62, bw * 0.0245), dim = (h) => css(mix(rgb(h), [8, 8, 12], (1 - m.level) * 0.45)), floorC = paper ? "#FFFFFF" : dim(V.floor), focus = new Set(focusOf(s).map((e) => e.id)), all = people(s), sat = {};
    all.forEach((p) => { if (p.id) (sat[p.id] = sat[p.id] || []).push(p); });
    let out = `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${paper ? "#F3F1EC" : dim(V.around)}"/>`;
    if (s.venue === "beach") out += `<rect x="${bx}" y="${by}" width="${bw}" height="1.5" fill="${paper ? "#CFE2EA" : dim("#2F6F86")}"/>`;
    out += scenery(s).map((t) => `<circle cx="${f2(t.x)}" cy="${f2(t.y)}" r="${f2(t.r)}" fill="${paper ? "#D5E0CF" : dim("#3E6B38")}"/>`).join("");
    let grid = ""; for (let x = 1; x < s.w; x++) grid += `M${x} 0V${s.l}`; for (let y = 1; y < s.l; y++) grid += `M0 ${y}H${s.w}`;
    const edge = V.wall && !paper ? V.wall : paper ? "#444" : "#D9C39A";
    out += `<rect class="pl-floor" width="${s.w}" height="${s.l}" fill="${floorC}"/><path d="${grid}" stroke="${paper ? "#E3DFD7" : "rgb(255 255 255 / .07)"}" stroke-width=".04" fill="none"/><rect width="${s.w}" height="${s.l}" fill="none" stroke="${edge}" stroke-width="${V.h > 1.5 ? 0.3 : 0.16}" ${V.h ? "" : 'stroke-dasharray=".6 .4"'}/>`;
    if (!paper) out += `<g class="pl-beams">${beamSvg(s)}</g>`;
    const order = (e) => (e.kind === "aisle" ? 0 : e.kind === "dance" || e.kind === "stage" ? 1 : isSeat(e) ? 2 : 3);
    for (const e of [...s.elements].sort((a, b) => order(a) - order(b))) {
      const k = KINDS[e.kind], seatsHere = chairsOf(e), stroke = paper ? "#55504A" : "rgb(11 11 16 / .55)"; let g = "";
      const pad = max(0, bw * 0.03 - min(e.w, e.h) / 2);
      g += `<rect class="pl-hit" x="${f2(-e.w / 2 - pad)}" y="${f2(-e.h / 2 - pad)}" width="${f2(e.w + pad * 2)}" height="${f2(e.h + pad * 2)}" fill="transparent"/>`;
      const box = (p) => (p.t === "c" ? `<circle cx="${f2(p.x)}" cy="${f2(p.y)}" r="${f2(p.r)}"` : `<rect x="${f2(p.x - p.w / 2)}" y="${f2(p.y - p.h / 2)}" width="${f2(p.w)}" height="${f2(p.h)}"`) + ` fill="${paint(s, p.c)}" stroke="${stroke}" stroke-width=".04"/>`;
      const parts = partsOf(e, s).sort((a, b) => a.z1 - b.z1); g += parts.filter((p) => p.low).map(box).join("");
      if (seatsHere.length && hasChairs(e.kind)) g += `<path d="${seatsHere.map(([x, y]) => `M${f2(x)} ${f2(y)}h.01`).join("")}" stroke="${stroke}" stroke-width=".5" stroke-linecap="round" fill="none"/><path d="${seatsHere.map(([x, y]) => `M${f2(x)} ${f2(y)}h.01`).join("")}" stroke="${paint(s, "c2")}" stroke-width=".42" stroke-linecap="round" fill="none"/>`;
      g += parts.filter((p) => !p.low).map(box).join("");
      if (sat[e.id]) { const by = {}; for (const p of sat[e.id]) (by[p.c] = by[p.c] || []).push(p); for (const c in by) g += `<path d="${by[c].map((p) => `M${f2(p.lx)} ${f2(p.ly)}h.01`).join("")}" stroke="${c}" stroke-width=".27" stroke-linecap="round" fill="none"/>`; }
      if (focus.has(e.id)) g += `<rect class="pl-focus" x="${f2(-e.w / 2 - 0.15)}" y="${f2(-e.h / 2 - 0.15)}" width="${f2(e.w + 0.3)}" height="${f2(e.h + 0.3)}" rx=".2" fill="none" stroke="${paper ? "#A60F44" : css(tint(s))}" stroke-width=".14"/>`;
      if (editable) g += `<rect class="pl-ring" x="${f2(-e.w / 2 - 0.2)}" y="${f2(-e.h / 2 - 0.2)}" width="${f2(e.w + 0.4)}" height="${f2(e.h + 0.4)}" rx=".2" fill="none"/>`;
      if (e.locked) g += `<g class="pl-lock" transform="translate(${f2(e.w / 2)} ${f2(-e.h / 2)}) rotate(${-e.rot})"><circle r=".42" fill="#0B0B10"/><path d="M-.18-.02h.36v.24h-.36zM-.1-.02v-.1a.1.1 0 0 1 .2 0v.1" fill="none" stroke="#F4EDE1" stroke-width=".07"/></g>`;
      const text = k.auto ? (e.kind === "theatre" ? String(e.count) : e.label.replace(/\D+/, "")) : k.short + (e.label.startsWith(k.label + " ") ? e.label.slice(k.label.length) : ""); let dy = 0;
      if (k.wall) dy = 0; else if (!k.auto && min(e.w, e.h) < font * 1.4 && !["dance", "aisle"].includes(e.kind)) dy = bounds(e)[1] / 2 + font * 0.75;
      if (e.kind === "backdrop" || e.kind === "portrait" || e.kind === "screen") dy = e.y - bounds(e)[1] / 2 < 1 ? -e.y - font * 0.75 : -bounds(e)[1] / 2 - font * 0.7;
      const aside = e.kind === "stage" && !e.rot && e.w > 5 ? -e.w * 0.32 : 0; if (aside) dy = e.h / 2 - font * 0.8;
      const wide = !k.auto && !k.wall && bounds(e)[0] < text.length * font * 0.55 && !dy ? 0.82 : 1, [tx, ty] = [aside, k.wall ? (e.y <= 0.01 ? -font * 0.9 : e.y >= s.l - 0.01 ? font * 1.1 : 0) : dy];
      if (e.kind !== "light" && e.kind !== "speakers") g += `<text transform="rotate(${-e.rot}) translate(${k.wall && e.rot ? (e.x < 1 ? -font * 0.4 : font * 0.4) : tx} ${f2(ty)})" ${k.wall && e.rot ? `text-anchor="${e.x < 1 ? "end" : "start"}"` : 'text-anchor="middle"'} dominant-baseline="central" font-size="${f2(font * wide * (k.auto ? 0.9 : 1))}" fill="${paper ? "#111" : "#FFFFFF"}" stroke="${paper ? "#FFF" : "#0B0B10"}" stroke-width="${f2(font * 0.24)}" paint-order="stroke" stroke-linejoin="round" font-weight="650" font-family="Inter, Arial, sans-serif">${esc(text)}</text>`;
      const live = editable ? ` tabindex="${!k.auto || e.id === selected ? 0 : -1}" role="button" aria-pressed="${e.id === selected}" aria-label="${esc(describe(s, e))}"` : "";
      out += `<g class="pl${e.id === selected ? " is-picked" : ""}${e.locked ? " is-locked" : ""}" data-id="${e.id}" data-kind="${e.kind}" transform="${elementTransform(e)}"${live}>${g}</g>`;
    }
    out += `<g class="pl-crowd" pointer-events="none">${crowdSvg(s, all)}</g>`;
    const R = roof(s);
    if (R) out += `<path class="pl-roof" pointer-events="none" d="${R.faces.map((f) => "M" + f.map((p) => `${f2(p[0])} ${f2(p[1])}`).join("L") + "Z").join("")}" fill="none" stroke="${paper ? "#8A8174" : "#F4EDE1"}" stroke-opacity="${paper ? 0.6 : 0.24}" stroke-width=".06" stroke-dasharray=".35 .25"/>`;
    return out;
  }
  const describe = (s, e) => `${e.label}${e.count ? `, ${e.count} ${e.kind === "cocktail" ? "places" : "seats"}` : ""}, ${size(s, e.x)} from the left, ${size(s, e.y)} from the front${e.rot && !KINDS[e.kind].wall ? `, turned ${e.rot} degrees` : ""}${e.locked ? ", locked" : ""}`;


  (() => {
  // Isolated, read-only showcase. No form, network, storage, conversion events or user data.
  const surface = document.getElementById("sim-showcase");
  if (!surface) return;
  const canvas = surface.querySelector("canvas"), fallback = surface.querySelector("video"), toggle = surface.querySelector("[data-showcase-toggle]");
  const title = surface.querySelector("[data-showcase-title]"), meta = surface.querySelector("[data-showcase-meta]"), index = surface.querySelector("[data-showcase-index]");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scenarios = [
    ["Wedding", "p=wedding&v=hall&k=none&s=round&d=whitegold&g=150&n=firstdance"],
    ["Traditional marriage", "p=traditional&v=compound&k=stretch&s=rect&d=kente&g=120&n=dowry"],
    ["Garden celebration", "p=engagement&v=garden&k=pagoda&s=cabaret&d=emerald&g=100"],
    ["Conference", "p=conference&v=marquee&k=aframe&s=classroom&d=modern&g=150"],
    ["Pool party", "p=pool&v=beach&k=dome&s=lounge&d=blush&g=60&n=food"],
    ["Rooftop gala", "p=gala&v=rooftop&k=clear&s=cocktail&d=blackgold&g=150"],
    ["Church programme", "p=church&v=church&k=none&s=theatre&d=church&g=250"],
    ["Corporate event", "p=corporate&v=hall&k=none&s=ushape&d=purple&g=96"]
  ];
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), saver = !!navigator.connection?.saveData;
  const pointers = new Map(), touchIDs = new Set();
  const touchNative = ("ontouchstart" in window) || (navigator.maxTouchPoints||0)>0;
  const prevent = e => { if(e.cancelable!==false)e.preventDefault(); };
  let auto = !calm.matches && !saver, visible = false, dragging = false, lastInput = -Infinity, orbitElapsed = 0, active = 0, dirty = true, raf = 0, last = 0, state = decode(scenarios[0][1]);
  const ORBIT_SECONDS = 4.5, RESUME_MS = 4500;
  let fitDist = 30, pinch = null;
  const still = () => !auto, cam = motion.start(true), NEAR = 0.25, cap = min(touchNative ? 1 : 1.5, devicePixelRatio || 1), editing = false, labels = false, chosen = () => null;
  let lastEye = null, placed = false, geo = null, VW = 0, VH = 0, walk = false, walking = false, crowdNow = [], beamsNow = [], mood = null, stir = 1, power = 1, memo = new Map();
  const updateToggle = () => { toggle.textContent = auto ? "Pause" : "Play"; toggle.setAttribute("aria-label", auto ? "Pause automatic venue changes" : "Play automatic venue changes"); toggle.setAttribute("aria-pressed", String(!auto)); };
  const updateAngle = () => {
    const yaw = (round(cam.yaw / RAD) % 360 + 360) % 360, pitch = round(cam.pitch/RAD), zoom = round(100*fitDist/cam.zoomTo);
    if(canvas.getAttribute("aria-valuenow")!==String(yaw))canvas.setAttribute("aria-valuenow",String(yaw));
    const value=yaw+"° rotation, "+pitch+"° elevation, "+zoom+"% zoom";
    if(canvas.getAttribute("aria-valuetext")!==value)canvas.setAttribute("aria-valuetext",value);
    if(surface.dataset.pitch!==String(pitch))surface.dataset.pitch=String(pitch);if(surface.dataset.zoom!==String(zoom))surface.dataset.zoom=String(zoom);
  };
  function zoomBy(factor) { cam.zoomTo=clamp(cam.zoomTo*factor,fitDist*.62,fitDist*1.65);cam.vel=cam.velP=0;changed(performance.now());updateAngle(); }
  const pair=()=>{const [a,b]=[...pointers.values()];return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:max(12,hypot(a.x-b.x,a.y-b.y))}:null;};
  function setScene(i, now) {
    active = i % scenarios.length; orbitElapsed = 0; state = decode(scenarios[active][1]);
    geo = null; mood = null; beamsNow = []; crowdNow = []; walk = false; walking = false; power = 1;
    const W = state.w, L = state.l, first = !placed, ratio = cam.zoomTo/fitDist;
    fitDist = max(W * 1.24, L * 1.3) + (VW < 520 ? 2 : 5);
    const dist=fitDist*(first?1:clamp(ratio,.62,1.65));
    Object.assign(cam, {t:[W/2,L*.54,0],yaw:first?0.36:cam.yaw,pitch:first?0.8:cam.pitch,dist,zoomTo:dist,vel:0,velP:0,goal:null,fly:null,clock:2.4,spin:false,live:false});
    title.textContent = scenarios[active][0];
    meta.textContent = VENUES[state.venue].label+" · "+DECOR[state.decor].label+" · "+state.guests+" guests";
    index.textContent = (active+1)+" / "+scenarios.length;
    surface.dataset.scene = String(active+1); updateAngle(); dirty=true;
  }
  function wake() { if(!raf && visible && !document.hidden && (auto || dirty || dragging || motion.turning(cam))) raf=requestAnimationFrame(tick); }
  function tick(now) {
    raf=0;
    const dt=last ? clamp((now-last)/1000,0.001,.1) : .04;
    if(!dirty && !dragging && now-last<42) { wake(); return; }
    last=now;
    const idle = now-lastInput>RESUME_MS && !dragging;
    if(!dirty && !motion.turning(cam) && !(auto&&idle)){wake();return;}
    // Complete an entire turn before advancing the scene. Time only advances while visible and not interacting.
    cam.spin=false; cam.live=auto && idle; stir=cam.live ? 1 : 0;
    motion.step(cam,dt,{held:!!dragging,close:false});
    if(auto && idle && !motion.turning(cam)) {
      const turn = min(dt, ORBIT_SECONDS-orbitElapsed);
      cam.yaw += (2*PI/ORBIT_SECONDS)*turn; orbitElapsed += turn;
      if(orbitElapsed >= ORBIT_SECONDS-0.000001) setScene(active+1,now);
    }
    if(!geo){build();if(touchNative){geo.simple=true;geo.plain=max(geo.plain,35);}} settle(dt); paint3d(); dirty=false;
    updateAngle(); wake();
  }
  function changed(now) { lastInput=now;orbitElapsed=0;cam.spin=false;dirty=true;wake(); }
  function resize() { if(resize3d()) { placed=true;dirty=true;wake(); } }
  function begin(id,x,y){
    if(pointers.size>=2 || pointers.has(id))return false;
    pointers.set(id,{x,y});dragging=true;pinch=pair();
    cam.vel=cam.velP=0;changed(performance.now());canvas.classList.add("is-dragging");
    return true;
  }
  function move(points){
    let dx=0,dy=0,changedPoint=false;
    for(const {id,x,y} of points){
      const p=pointers.get(id);if(!p)continue;
      dx+=x-p.x;dy+=y-p.y;p.x=x;p.y=y;changedPoint=true;
    }
    if(!changedPoint)return;
    const next=pair();
    if(next&&pinch){zoomBy(pinch.d/next.d);pinch=next;}
    else if(!next){
      cam.yaw -= dx*2*PI/max(1,VW);
      cam.pitch=clamp(cam.pitch+dy*PI/max(1,VH)*.75,.20,PITCH[1]);
      cam.vel=cam.velP=0;
    }
    changed(performance.now());updateAngle();
  }
  function end(id){
    if(!pointers.delete(id))return;
    pinch=pair();dragging=pointers.size>0;
    if(!dragging)canvas.classList.remove("is-dragging");
    changed(performance.now());
  }
  // iOS and in-app WebKit can still start a scroll on pointer gestures.
  // Native touch events cancel scrolling before it begins, and never run in parallel with touch pointers.
  if(touchNative){
    const touches=e=>Array.from(e.changedTouches||[]);
    const point=t=>({id:"t"+t.identifier,x:t.clientX,y:t.clientY});
    canvas.addEventListener("touchstart",e=>{
      prevent(e);
      for(const t of touches(e)){const p=point(t);if(begin(p.id,p.x,p.y))touchIDs.add(p.id);}
    },{passive:false});
    canvas.addEventListener("touchmove",e=>{
      if(!touchIDs.size)return;prevent(e);move(touches(e).map(point));
    },{passive:false});
    // Keep scrolling disabled for a gesture that started on the preview even if the finger leaves its bounds.
    document.addEventListener("touchmove",e=>{
      if(Array.from(e.touches||[]).some(t=>touchIDs.has("t"+t.identifier)))prevent(e);
    },{passive:false,capture:true});
    function touchEnd(e){
      for(const t of touches(e)){const id="t"+t.identifier;if(touchIDs.delete(id))end(id);}
    }
    document.addEventListener("touchend",touchEnd,{capture:true});
    document.addEventListener("touchcancel",touchEnd,{capture:true});
    for(const event of ["gesturestart","gesturechange","gestureend"])canvas.addEventListener(event,prevent,{passive:false});
  }
  canvas.addEventListener("pointerdown",e=>{
    if((touchNative&&e.pointerType==="touch")||(e.pointerType==="mouse"&&e.button!==0))return;
    if(e.pointerType==="touch")prevent(e);
    if(begin(e.pointerId,e.clientX,e.clientY)){try{canvas.setPointerCapture(e.pointerId);}catch(_){}}
  });
  canvas.addEventListener("pointermove",e=>{
    if(touchNative&&e.pointerType==="touch")return;
    if(pointers.has(e.pointerId)&&e.pointerType==="touch")prevent(e);
    move([{id:e.pointerId,x:e.clientX,y:e.clientY}]);
  });
  ["pointerup","pointercancel","lostpointercapture"].forEach(event=>canvas.addEventListener(event,e=>{if(!(touchNative&&e.pointerType==="touch"))end(e.pointerId);}));
  canvas.addEventListener("wheel",e=>{e.preventDefault();zoomBy(Math.exp(clamp(e.deltaY,-150,150)*.003));},{passive:false});
  canvas.addEventListener("keydown",e=>{
    const d={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];
    if(d){e.preventDefault();cam.yaw+=d[0]*RAD;cam.pitch=clamp(cam.pitch+d[1]*RAD,.20,PITCH[1]);cam.vel=cam.velP=0;changed(performance.now());updateAngle();return;}
    if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();zoomBy(e.key==="-"?1.2:1/1.2);}
    if(e.key==="Home"){e.preventDefault();cam.yaw=.36;cam.pitch=.8;cam.zoomTo=fitDist;changed(performance.now());updateAngle();}
  });
  surface.querySelector("[data-showcase-zoom-in]").addEventListener("click",()=>zoomBy(1/1.2));
  surface.querySelector("[data-showcase-zoom-out]").addEventListener("click",()=>zoomBy(1.2));
  toggle.addEventListener("click",()=>{auto=!auto;cam.spin=cam.live=false;cam.vel=cam.velP=0;orbitElapsed=0;updateToggle();dirty=true;wake();});
  const setVisible=on=>{visible=on;last=0;if(on){dirty=true;wake();}else if(raf){cancelAnimationFrame(raf);raf=0;}};
  try {
    surface.classList.add("has-showcase");fallback.pause();fallback.hidden=true;canvas.hidden=false;toggle.hidden=false;
    updateToggle();resize3d();setScene(0,performance.now());placed=true;
    // First frame ready immediately, including reduced-motion and data-saver visitors.
    if(!geo){build();if(touchNative){geo.simple=true;geo.plain=max(geo.plain,35);}}settle(.1);paint3d();
    if("IntersectionObserver" in window)new IntersectionObserver(([e])=>setVisible(e.isIntersecting),{threshold:.1}).observe(surface);else setVisible(true);
    if("ResizeObserver" in window)new ResizeObserver(resize).observe(canvas);else addEventListener("resize",resize);
    document.addEventListener("visibilitychange",()=>{last=0;if(document.hidden){for(const id of [...pointers.keys()])end(id);touchIDs.clear();}else{dirty=true;wake();}});
    calm.addEventListener?.("change",e=>{if(e.matches){auto=false;cam.spin=cam.live=false;cam.vel=cam.velP=0;updateToggle();dirty=true;wake();}});
  } catch(e) { surface.classList.remove("has-showcase");canvas.hidden=true;toggle.hidden=true;fallback.hidden=false;console.warn("Showcase fallback:",e); }

  function settle(dt) {
    const m = momentOf(state), life = liveliness(state), goal = [m.level, m.beam, ...tint(state), life.sway, life.sweep, life.pulse], slowly = still() ? 1 : ease(dt, 3.2); let far = 0;
    if (!mood) mood = { v: goal, moving: false }; else { mood.v = mood.v.map((v, i) => { const d = goal[i] - v; far += abs(d) / (i > 1 && i < 5 ? 255 : 1); return v + d * slowly; }); mood.moving = far > 0.004; if (!mood.moving) mood.v = goal; if (far) memo.clear(); }
    if (power < 1) { power = min(1, power + dt * 1.6); memo.clear(); }
    beamsNow.forEach((b, i) => { const to = geo.beams[i]; b.to = b.to.map((v, j) => v + (to.to[j] - v) * slowly); b.c = b.c.map((v, j) => v + (to.c[j] - v) * slowly); b.r += (to.r - b.r) * slowly; b.a += (to.a - b.a) * slowly; b.from = to.from; });
    if (walking) { walking = false; const step = still() ? 1 : ease(dt, 3); for (const p of crowdNow) { const dx = p.tx - p.x, dy = p.ty - p.y, d = p.to - p.on; if (abs(dx) + abs(dy) + abs(d) < 0.02) { p.x = p.tx; p.y = p.ty; p.z = p.tz; p.on = p.to; continue; } walking = true; p.x += dx * step; p.y += dy * step; p.z += (p.tz - p.z) * step; p.on += d * step; } if (!walking) geo.queue = geo.queue.filter((q) => q.type !== 1 || q.q.on > 0); }
  }
  function build() {
    const all = solids(state), R = roof(state), low = [], queue = []; let chairs = 0; memo.clear();
    for (const q of all) { const mid = q.chair ? [q.chair[0], q.chair[1], q.z0 + 0.4] : [0, 1].map((i) => q.poly.reduce((n, p) => n + p[i], 0) / q.poly.length).concat((q.z0 + q.z1) / 2), item = { d: 0, type: q.chair ? 4 : 0, q, mid }; if (q.chair) chairs++; (q.low ? low : queue).push(item); }
    /* on a new moment the same guests walk to their new places. Any other change puts them there at once */
    const before = walk && !still() ? new Map(crowdNow.map((p) => [p.k, p])) : null, now = people(state).map((p, i) => ({ ...p, tx: p.x, ty: p.y, tz: p.z, on: 1, to: 1, ph: noise(i + 3) * 6.28 }));
    if (before) { for (const p of now) { const o = before.get(p.k); if (o) { p.x = o.x; p.y = o.y; p.z = o.z; p.on = o.on; before.delete(p.k); } else p.on = 0; } for (const o of before.values()) now.push({ ...o, to: 0 }); }
    walking = !!before; walk = false; crowdNow = now; const beam = beams(state); if (beamsNow.length !== beam.length) beamsNow = beam.map((b) => ({ ...b }));
    for (const p of now) queue.push({ d: 0, type: 1, q: p, mid: [p.x, p.y, 0.8] }); for (const t of scenery(state)) queue.push({ d: 0, type: 2, q: t, mid: [t.x, t.y, 1] }); if (R) for (const [x, y] of R.posts) queue.push({ d: 0, type: 3, q: [x, y], mid: [x, y, 1.5] });
    /* small far-off chairs are drawn simply. The bigger the event, the sooner that starts */
    geo = { low, queue, beams: beam, roof: R, chairs, simple: chairs > 420, plain: chairs <= 160 ? 0 : chairs <= 420 ? 14 : chairs <= 1200 ? 26 : 60 };
  }
  function resize3d() { const r = canvas.getBoundingClientRect(); if (!r.width) return false; const k = min(cap, devicePixelRatio || 1); VW = r.width; VH = r.height; const w = round(VW * k), h = round(VH * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } return true; }
  function paint3d() {
    if (!ctx || !placed || !VW) return; if (!geo) build(); if (!mood) settle(0.016);
    const { w: W, l: L } = state, V = VENUES[state.venue], [level, glow, l0, l1, l2, lively, sweep, pulse] = mood.v, up01 = 0.35 + 0.65 * power, light = [l0, l1, l2], F = min(VH * 1.05, VW * 0.78), cx = VW / 2, cy = VH / 2, clock = cam.clock;
    const sy = sin(cam.yaw), cyw = cos(cam.yaw), sp = sin(cam.pitch), cp = cos(cam.pitch), eye = [cam.t[0] + cam.dist * sy * cp, cam.t[1] + cam.dist * cyw * cp, max(0.4, cam.t[2] + cam.dist * sp)];
    const right = [cyw, -sy, 0], up = [-sy * sp, -cyw * sp, cp], fwd = [-sy * cp, -cyw * cp, -sp];
    const see = (p) => { const a = p[0] - eye[0], b = p[1] - eye[1], c = p[2] - eye[2]; return [a * right[0] + b * right[1], a * up[0] + b * up[1] + c * up[2], a * fwd[0] + b * fwd[1] + c * fwd[2]]; };
    const flat = (q) => [cx + F * q[0] / q[2], cy - F * q[1] / q[2]];
    const depth = (p) => (p[0] - eye[0]) * fwd[0] + (p[1] - eye[1]) * fwd[1] + (p[2] - eye[2]) * fwd[2];
    /* one polygon in venue metres: into camera space, cut at the lens, onto the canvas */
    function face(pts, fill, line, width = 1) {
      let q = pts.map(see); if (q.some((p) => p[2] < NEAR)) { const o = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if (a[2] >= NEAR) o.push(a); if (a[2] >= NEAR !== b[2] >= NEAR) { const t = (NEAR - a[2]) / (b[2] - a[2]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); } } q = o; }
      if (q.length < 3) return; ctx.beginPath(); q.forEach((p, i) => { const [x, y] = flat(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = width; ctx.stroke(); }
    }
    const amb = (0.56 + 0.49 * level) * up01;
    const shade = (hex, k, lit) => { const b = round(k * 20), key = hex + b + (lit ? "f" : ""); let v = memo.get(key); if (!v) { const base = rgb(hex), l = lit ? max(amb, 0.88 * up01) : amb; v = css(base.map((c, i) => clamp(c * l * (b / 20) + light[i] * (lit ? 0.1 : 0.045), 0, 255))); memo.set(key, v); } return v; };
    const rect = (x0, y0, x1, y1, z = 0) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];

    ctx.setTransform(canvas.width / VW, 0, 0, canvas.width / VW, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    /* setting */
    const hor = clamp(cy - F * Math.tan(cam.pitch), -VH, VH * 1.2), sky = ctx.createLinearGradient(0, min(0, hor - VH * 0.9), 0, max(1, hor + 4));
    if (V.out) { const warm = mix([20, 24, 44], [150, 98, 84], level * 0.8); sky.addColorStop(0, css(mix([7, 8, 18], [38, 56, 96], level))); sky.addColorStop(0.7, css(mix([14, 17, 34], [76, 84, 118], level))); sky.addColorStop(1, css(warm)); } else { sky.addColorStop(0, "#08080C"); sky.addColorStop(1, "#15151A"); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH);
    const far = max(90, W, L); face(rect(W / 2 - far, L / 2 - far, W / 2 + far, L / 2 + far, -0.05), shade(V.around, 0.66));
    if (state.venue === "beach") { face(rect(W / 2 - far, L / 2 - far, W / 2 + far, -3), shade("#2F6F86", 1)); face(rect(W / 2 - far, -3.4, W / 2 + far, -3), shade("#DCEBEE", 1)); }
    if (state.venue === "rooftop") for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI + 0.2, d = max(W, L) * 0.5 + 34 + noise(i) * 18, x = W / 2 + cos(a) * d, y = L / 2 + sin(a) * d, w = 4 + noise(i + 2) * 5; prism([[x - w, y - w], [x + w, y - w], [x + w, y + w], [x - w, y + w]], -6, 1 + noise(i + 4) * 9, "#2A3040"); }
    face(rect(0, 0, W, L), shade(V.floor, 1.06), css(mix(rgb(V.floor), [244, 237, 225], 0.17), 0.72), 1.1);
    const lines = (n, f) => { for (let i = 1; i < n; i++) face(f(i), "rgb(255 255 255 / .05)"); }, gap = { hall: 1, marquee: 1.2, church: 2, rooftop: 2 }[state.venue]; if (gap) { lines(W / gap, (i) => rect(i * gap - 0.02, 0, i * gap + 0.02, L, 0.005)); if (state.venue === "rooftop") lines(L / gap, (i) => rect(0, i * gap - 0.02, W, i * gap + 0.02, 0.005)); }
    /* walls seen from the inside. A wall between you and the room is left out. */
    if (V.h) for (const [a, b, n] of [[[0, 0], [W, 0], [0, 1]], [[W, 0], [W, L], [-1, 0]], [[W, L], [0, L], [0, -1]], [[0, L], [0, 0], [1, 0]]]) {
      const inward = (eye[0] - a[0]) * n[0] + (eye[1] - a[1]) * n[1] > 0; if (!inward && V.h > 1.2) { face([[...a, 0], [...b, 0], [...b, 0.25], [...a, 0.25]], shade(V.wall, 0.5)); continue; }
      const clear = state.venue === "rooftop"; if (clear) ctx.globalAlpha = 0.35; face([[...a, 0], [...b, 0], [...b, V.h], [...a, V.h]], shade(V.wall, n[1] ? 0.78 : 0.66)); ctx.globalAlpha = 1; if (!inward) continue;
      const len = hypot(b[0] - a[0], b[1] - a[1]), at = (t, z) => [a[0] + (b[0] - a[0]) * t + n[0] * 0.03, a[1] + (b[1] - a[1]) * t + n[1] * 0.03, z], bays = max(2, round(len / 4));
      if (state.venue === "church" && n[0]) for (let i = 0; i < bays; i++) { const t = (i + 0.5) / bays, d = 0.7 / len; face([at(t - d, 1.6), at(t + d, 1.6), at(t + d, 4.4), at(t, 5.3), at(t - d, 4.4)], shade(["#5B7DB8", "#B8893B", "#8E3B4E"][i % 3], 1.15, true)); }
      if (state.venue === "hall") for (let i = 0; i < bays; i++) { const t = (i + 0.5) / bays, d = 0.5 / len; ctx.globalAlpha = (0.14 + glow * 0.22) * power * (1 - pulse * stir * (0.5 + 0.5 * sin(clock * 1.1 + i * 0.9))); face([at(t - d, 0.1), at(t + d, 0.1), at(t + d * 1.7, V.h - 0.3), at(t - d * 1.7, V.h - 0.3)], css(light)); ctx.globalAlpha = 1; }
      if (state.venue === "marquee") for (let i = 1; i < bays; i++) face([at(i / bays - 0.03 / len, 0), at(i / bays + 0.03 / len, 0), at(i / bays + 0.03 / len, V.h), at(i / bays - 0.03 / len, V.h)], shade("#8E929C", 0.8));
    }
    function prism(poly, z0, z1, hex, lit) {
      const n = poly.length; let mx = 0, my = 0; for (const p of poly) { mx += p[0] / n; my += p[1] / n; }
      for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; let nx = b[1] - a[1], ny = a[0] - b[0]; const ex = (a[0] + b[0]) / 2, ey = (a[1] + b[1]) / 2; if (nx * (ex - mx) + ny * (ey - my) < 0) { nx = -nx; ny = -ny; } if (nx * (eye[0] - ex) + ny * (eye[1] - ey) <= 0) continue; const d = hypot(nx, ny) || 1; face([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], shade(hex, 0.72 + 0.14 * ny / d + 0.08 * nx / d, lit)); }
      if (eye[2] > z1) face(poly.map((p) => [p[0], p[1], z1]), shade(hex, 1, lit)); else if (eye[2] < z0) face(poly.map((p) => [p[0], p[1], z0]), shade(hex, 0.45, lit));
    }
    /* where each beam lands right now: its aim plus a slow sweep, and a soft swell in strength */
    const shine = beamsNow.map((b, i) => ({ ...b, to: [b.to[0] + cos(clock * 0.75 + i * 1.7) * sweep * stir, b.to[1] + sin(clock * 0.6 + i * 2.3) * sweep * stir], a: b.a * power * (1 - pulse * stir * (0.5 + 0.5 * sin(clock * 1.5 + i * 1.3))) }));
    /* floor pieces and platforms, then pools of light, then everything standing, far to near */
    for (const q of geo.low) q.d = depth(q.mid); geo.low.sort((a, b) => (a.q.z1 > 0.1) - (b.q.z1 > 0.1) || (a.q.z1 > 0.1 ? b.d - a.d : a.q.z1 - b.q.z1)); for (const { q } of geo.low) prism(q.poly, q.z0, q.z1, q.c, q.focus);
    const under = geo.roof && eye[2] < geo.roof.eave; if (under) drawRoof();
    ctx.globalCompositeOperation = "lighter";
    for (const b of shine) for (const [k, a] of [[1.55, 0.035], [1.1, 0.08], [0.65, 0.14], [0.27, 0.1]]) { ctx.globalAlpha = a * (0.3 + b.a); face(Array.from({ length: 20 }, (_, i) => [b.to[0] + cos(i / 10 * PI) * b.r * k, b.to[1] + sin(i / 10 * PI) * b.r * k, 0.07]), css(b.c)); }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    /* the list keeps its order between frames, so sorting it again is nearly free */
    const queue = geo.queue; for (const o of queue) { const m = o.mid; if (o.type === 1) { m[0] = o.q.x; m[1] = o.q.y; } o.d = (m[0] - eye[0]) * fwd[0] + (m[1] - eye[1]) * fwd[1] + (m[2] - eye[2]) * fwd[2] - (o.type === 1 ? 0.12 : 0); } queue.sort((a, b) => b.d - a.d);
    for (const { d, type, q } of queue) {
      if (d < -3) continue;
      if (type === 1) person(q); else if (type === 4) chair(q, d); else if (type === 2) tree(q); else if (type === 3) prism([[q[0] - 0.06, q[1] - 0.06], [q[0] + 0.06, q[1] - 0.06], [q[0] + 0.06, q[1] + 0.06], [q[0] - 0.06, q[1] + 0.06]], 0, geo.roof.type === "stretch" ? 2.5 : geo.roof.eave, "#B9B2A6");
      else prism(q.poly, q.z0, q.z1, q.c, q.focus);
    }
    function chair(q, d) {
      const [x, y, a] = q.chair, c = cos(a), n = sin(a);
      if (d > NEAR && F / d < geo.plain) { /* a seat and a back as two flat blocks */
        const s = see([x, y, q.z0 + 0.46]); if (s[2] < 0.7) return; const k = F / s[2], X = cx + s[0] * k, Y = cy - s[1] * k; if (X < -20 || X > VW + 20 || Y < -20 || Y > VH + 20) return;
        const b = see([x - 0.2 * n, y + 0.2 * c, q.z0 + 0.46]), kb = F / b[2], bx = cx + b[0] * kb, by = cy - b[1] * kb, w = 0.42 * k, seat = () => { ctx.fillStyle = shade(q.c, 1, q.focus); ctx.fillRect(X - w / 2, Y - 0.2 * k * sp, w, max(1, 0.4 * k * sp + 0.1 * k * cp)); }, back = () => { ctx.fillStyle = shade(q.c, 0.78, q.focus); ctx.fillRect(bx - w / 2, by - 0.48 * k * cp, w, max(1, 0.5 * k * cp)); };
        if (b[2] < s[2]) { seat(); back(); } else { back(); seat(); } return;
      }
      const at = (u, v) => [x + u * c - v * n, y + u * n + v * c], box = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], seat = () => prism(box(-0.21, -0.2, 0.21, 0.2), q.z0 + (geo.simple ? 0 : 0.36), q.z0 + 0.46, q.c, q.focus), back = () => prism(box(-0.21, 0.17, 0.21, 0.22), q.z0 + (geo.simple ? 0.46 : 0), q.z0 + 0.95, q.c, q.focus), b = at(0, 0.3), nearBack = depth([b[0], b[1], 0]) < depth([x, y, 0]); if (nearBack) { seat(); back(); } else { back(); seat(); }
    }
    /* people breathe when seated, shift their weight when standing and bounce on the dance floor */
    function person(p) {
      if (p.on <= 0.02) return; const s = lively * stir, dx = s * (p.sit ? 0.022 * sin(clock * 0.9 + p.ph) : p.dance ? 0.1 * sin(clock * 1.55 + p.ph) : 0.05 * sin(clock * 1.2 + p.ph)), dz = p.sit ? 0 : s * (p.dance ? 0.17 * abs(sin(clock * 3.1 + p.ph * 0.4)) : 0.035 * abs(sin(clock * 1.9 + p.ph))), z = p.z + dz;
      const top = see([p.x + dx * cyw, p.y - dx * sy, z + (p.sit ? 1.12 : 1.42) * p.on]), foot = see([p.x, p.y, z + (p.sit ? 0.55 : 0.12) * p.on]); if (top[2] < 0.7 || foot[2] < 0.7) return; const a = flat(top), b = flat(foot), k = F / top[2] * p.on;
      if (a[0] < -40 || a[0] > VW + 40 || a[1] > VH + 40) return; const skin = shade(["#5A3A28", "#6E4830", "#4A2F22", "#7A5238"][floor(noise(p.tx * 7 + p.ty * 3) * 4)], 1.05);
      if (k < 9) { const w = max(1, 0.34 * k), h = max(1.2, 0.26 * k); ctx.fillStyle = shade(p.c, 0.92); ctx.fillRect(a[0] - w / 2, a[1], w, max(1, b[1] - a[1])); ctx.fillStyle = skin; ctx.fillRect(a[0] - h / 2, a[1] - h, h, h); return; }
      ctx.strokeStyle = shade(p.c, 0.92); ctx.lineCap = "round"; ctx.lineWidth = max(1, 0.34 * k); ctx.beginPath(); ctx.moveTo(a[0], a[1] + 0.12 * k); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(a[0], a[1] - 0.17 * k, max(0.8, 0.125 * k), 0, 7); ctx.fill();
    }
    function tree(t) {
      const tall = t.type === "palm" ? 5.2 : 2.6; prism([[t.x - 0.12, t.y - 0.12], [t.x + 0.12, t.y - 0.12], [t.x + 0.12, t.y + 0.12], [t.x - 0.12, t.y + 0.12]], 0, tall, "#6B4A33"); const q = see([t.x, t.y, tall]); if (q[2] < 1) return; const [x, y] = flat(q), k = F / q[2];
      if (t.type === "palm") { ctx.strokeStyle = shade("#4F7F45", 1); ctx.lineWidth = max(1, 0.22 * k); ctx.lineCap = "round"; for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI + t.r; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + cos(a) * k, y - 0.7 * k, x + cos(a) * 1.9 * k, y + (0.35 + 0.3 * sin(a) + 0.08 * stir * sin(clock + i)) * k); ctx.stroke(); } return; }
      for (const [dx, dy, r, c] of [[-0.55, 0.1, 0.85, 0.72], [0.55, 0, 0.9, 0.8], [0, -0.6, 1, 0.95]]) { ctx.fillStyle = shade("#41703B", c); ctx.beginPath(); ctx.arc(x + dx * t.r * k, y + dy * t.r * k, r * t.r * k, 0, 7); ctx.fill(); }
    }
    function drawRoof() {
      const R = geo.roof, clear = R.type === "clear", c1 = rgb(colours(state)[0]), cloth = clear ? [190, 215, 235] : mix([236, 230, 218], c1, 0.28);
      const faces = R.faces.map((f) => [f.reduce((n, p) => n + depth(p) / f.length, 0), f]).sort((a, b) => b[0] - a[0]);
      for (const [, f] of faces) { const slope = abs(f[0][2] - f[2][2]); ctx.globalAlpha = 1; face(f, css(cloth.map((v) => v * (0.5 + 0.5 * level) * (1 - min(0.3, slope * 0.06))), clear ? 0.04 : under ? 0.38 : 0.075), css(clear ? [215, 230, 240] : [244, 237, 225], clear ? 0.35 : under ? 0.24 : 0.20), 1); }
    }
    if (geo.roof && !under) drawRoof();
    /* beams last, so they glow over the scene */
    ctx.globalCompositeOperation = "lighter";
    for (const b of shine) { const p = see(b.from), t = see([b.to[0], b.to[1], 0.1]); if (p[2] < 0.5 || t[2] < 0.5) continue; const a = flat(p), e = flat(t), k = F / t[2] * b.r * 0.9, dx = e[0] - a[0], dy = e[1] - a[1], d = hypot(dx, dy) || 1, nx = -dy / d * k, ny = dx / d * k, g = ctx.createLinearGradient(a[0], a[1], e[0], e[1]); g.addColorStop(0, css(b.c, 0.5 * b.a)); g.addColorStop(1, css(b.c, 0.03)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a[0] - nx * 0.05, a[1] - ny * 0.05); ctx.lineTo(a[0] + nx * 0.05, a[1] + ny * 0.05); ctx.lineTo(e[0] + nx, e[1] + ny); ctx.lineTo(e[0] - nx, e[1] - ny); ctx.fill(); ctx.fillStyle = css(mix(b.c, [255, 255, 255], 0.5), 0.35 + 0.5 * b.a); ctx.beginPath(); ctx.arc(a[0], a[1], max(2, F / p[2] * 0.14), 0, 7); ctx.fill(); }
    ctx.globalCompositeOperation = "source-over";
    const sel = editing && chosen(); if (sel) face(corners(sel, 0.15).map((p) => [...p, 0.09 + (onDeck(state, sel) ? DECK : 0)]), "", "#FFFFFF", 2.5);
    /* names */
    const named = labels ? state.elements.filter((e) => !isSeat(e) && e.kind !== "light") : sel ? [sel] : []; ctx.font = "600 13px Inter, Arial, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const boxes = [];
    for (const [, e] of named.map((e) => [depth([e.x, e.y, 1]), e]).sort((a, b) => a[0] - b[0])) { const q = see([e.x, e.y, { backdrop: 3.3, light: 3.3, screen: 3.8, toilets: 2.6, entrance: 2.8, exit: 2.8 }[e.kind] || 1.9]); if (q[2] < 1) continue; const [x, y] = flat(q), text = isSeat(e) || e === sel ? e.label : KINDS[e.kind].short, w = ctx.measureText(text).width + 16, box = [x - w / 2, y - 12, x + w / 2, y + 12]; if (e !== sel && boxes.some((b) => b[0] < box[2] && box[0] < b[2] && b[1] < box[3] && box[1] < b[3])) continue; boxes.push(box); ctx.fillStyle = e === sel ? "#C41351" : "rgb(11 11 16 / .82)"; ctx.fillRect(box[0], box[1], w, 24); ctx.fillStyle = "#FFFFFF"; ctx.fillText(text, x, y + 0.5); }
    lastEye = { eye, right, up, fwd, F, cx, cy };
  }



  })();
})();
