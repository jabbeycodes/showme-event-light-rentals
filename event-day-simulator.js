/* Event Day Simulator. One file, no library, no build step.
     1. ShowmeSim: plain functions. One state object holds the event and every element on the floor.
        partsOf() turns an element into simple shapes. Both views draw those same shapes from the same positions.
     2. The page: 2D plan (SVG), 360 view (canvas), controls, share, vendor quote.
   All measurements are in metres. x and y are the centre of an element, from the top left corner of the venue floor.
   The focal area is at the top (y = 0) and the main entrance is at the bottom. Rotation is in degrees, clockwise.
   Tested by tools/test_event_day_simulator.mjs. */
(() => {
  "use strict";
  const { min, max, round, ceil, floor, abs, sqrt, hypot, sin, cos, atan2, PI } = Math;
  const RAD = PI / 180, EPS = 1e-6, MARGIN = 3.4, DECK = 0.6;
  const clamp = (v, a, b) => min(b, max(a, v));
  const r2 = (v) => round(v * 100) / 100 + 0;
  const cedi = (n) => "GH₵" + Number(n).toLocaleString("en-US");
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
  const FAMILY = { wedding: "Weddings and parties", church: "Church", corporate: "Corporate", funeral: "Funeral" };
  /* The same guest steps as the lighting cost calculator, so the two tools never disagree. */
  function recommend(s) {
    const cat = PRESETS[s.preset].cat, all = PACKAGES[cat], g = s.guests;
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
  const momentOf = (s) => PRESETS[s.preset].moments.find((m) => m.id === s.moment) || PRESETS[s.preset].moments[0];
  const presetFeatures = (s) => PRESETS[s.preset].features(s.w, s.l, s.guests).map(([kind, x, y, w, h, rot]) => fit(s, make(kind, x, y, { w: w || KINDS[kind].w, h: h || KINDS[kind].h, rot: rot || 0 })));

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
  const RANGE = { guests: [10, 1000], w: [6, 60], l: [6, 80], aisle: [0.6, 4], spacing: [0.3, 3], access: [0, 100] };
  const MAX_ELEMENTS = 340;
  const reflowKeys = ["guests", "w", "l", "seating", "aisle", "spacing"];

  function create(preset = "wedding", keep = {}) {
    const P = PRESETS[preset], s = { preset, venue: P.venue, canopy: P.canopy, w: P.w, l: P.l, guests: P.guests, seating: P.seating, decor: P.decor, custom: ["", "", ""], moment: P.moments[0].id, aisle: 1.8, spacing: 0.9, access: ceil(P.guests / 50), stepfree: true, power: true, rain: false, loadin: "unknown", units: "m", snap: true, vendors: [], checks: [], mode: "client", elements: [], ...keep };
    const f = presetFeatures(s); return finish({ ...s, power: f.some((e) => e.kind === "generator") }, [...f, ...seatPlan(s, f).seats]);
  }
  const shape = (els) => JSON.stringify(els.map((e) => [e.kind, e.x, e.y, e.w, e.h, e.rot, e.locked]));
  /* Every change to the event goes through here. Fixed items keep the places you gave them, seating is laid out again. */
  function change(s, patch) {
    if (patch.preset && patch.preset !== s.preset) return create(patch.preset, { units: s.units, snap: s.snap, vendors: s.vendors, checks: s.checks, mode: s.mode });
    const n = { ...s, ...patch };
    for (const k in RANGE) n[k] = Number.isFinite(+n[k]) ? r2(clamp(+n[k], ...RANGE[k])) : s[k];
    n.guests = round(n.guests); n.access = round(n.access);
    if (patch.decor && !patch.custom) n.custom = ["", "", ""];
    if (patch.venue && patch.venue !== s.venue) {
      const v = VENUES[patch.venue];
      if (!patch.canopy) n.canopy = v.out ? (s.canopy === "none" ? v.canopy : s.canopy) : "none";
    }
    /* the generator tick and the generator on the plan always agree */
    if ("power" in patch && patch.power !== s.elements.some((e) => e.kind === "generator")) return patch.power ? add(n, "generator") : { ...n, elements: relabel(n.elements.filter((e) => e.kind !== "generator")) };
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
    const P = PRESETS[s.preset], ratio = P.l / P.w;
    for (let w = 10; w <= RANGE.w[1]; w += 1) {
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
    return { provided, zone, chairs, units, need, tables: units * S.tables, capacity: plan.capacity, area: r2(s.w * s.l), exits, exitsNeeded: s.guests <= 60 ? 1 : s.guests <= 600 ? 2 : 3, accessNeeded: ceil(s.guests / 50), seatsText: `${units} ${S.noun[units === 1 ? 0 : 1]}`, over: s.guests > plan.capacity, short: max(0, s.guests - provided) };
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
  const missing = (s) => Object.keys(VENDORS).filter((v) => PRESETS[s.preset].needs.includes(v) && !s.vendors.includes(v));

  const size = (s, m) => (s.units === "ft" ? `${round(m * 3.28084 * 10) / 10} ft` : `${r2(m)} m`);
  const floorSize = (s) => (s.units === "ft" ? `${round(s.w * 3.28084)} x ${round(s.l * 3.28084)} ft` : `${s.w} x ${s.l} m`);
  const decorName = (s) => (s.custom.some(Boolean) ? DECOR[s.decor].label + " with your own colours" : DECOR[s.decor].label);
  function summary(s, M = metrics(s)) {
    const P = PRESETS[s.preset], V = VENUES[s.venue], cover = s.canopy === "none" ? "" : ", " + CANOPIES[s.canopy].toLowerCase();
    return { line: `${P.label} for ${s.guests} guests. ${V.label}, ${floorSize(s)}${cover}.`, seats: `${M.seatsText}${M.zone ? `, plus ${M.zone} seats in special areas` : ""}`, decor: decorName(s), venue: `${V.label}, ${floorSize(s)}`, cover: CANOPIES[s.canopy], focal: KINDS[P.focal].label };
  }

  /* ---------- links ---------- */
  /* Elements: code.x.y.w.h.rotation.lock in centimetres, base 36. Usual sizes and trailing blanks are left out. */
  const n36 = (v) => round(v * 100).toString(36), from36 = (t) => (/^-?[0-9a-z]{1,5}$/.test(t || "") ? parseInt(t, 36) / 100 : NaN);
  const pickOne = (o, v, d) => (typeof v === "string" && Object.prototype.hasOwnProperty.call(o, v) ? v : d);
  function encode(s) {
    const q = new URLSearchParams(), keys = (o, a) => Object.keys(o).map((k, i) => (a.includes(k) ? i.toString(36) : "")).join("");
    const put = { p: s.preset, v: s.venue, k: s.canopy, w: n36(s.w), l: n36(s.l), g: s.guests, s: s.seating, d: s.decor, n: s.moment, a: n36(s.aisle), b: n36(s.spacing), x: s.access, o: [s.stepfree, s.power, s.rain, s.units === "ft", s.snap].map(Number).join(""), i: s.loadin };
    for (const k in put) q.set(k, put[k]);
    if (s.custom.some(Boolean)) q.set("c", s.custom.map((c) => c.slice(1).toLowerCase()).join("."));
    if (s.vendors.length) q.set("h", keys(VENDORS, s.vendors)); if (s.checks.length) q.set("t", keys(CHECKLIST, s.checks));
    q.set("e", s.elements.map((e) => { const k = KINDS[e.kind]; return [k.code, n36(e.x), n36(e.y), e.w === k.w ? "" : n36(e.w), e.h === k.h ? "" : n36(e.h), e.rot && !k.wall ? e.rot : "", e.locked ? 1 : ""].join(".").replace(/\.+$/, ""); }).join("_"));
    return q.toString();
  }
  /* Anything can arrive in a link, so every value is checked and a bad one falls back to the preset. A link never sets vendor mode. */
  function decode(search) {
    const q = new URLSearchParams(search), g = (k) => q.get(k), base = create(pickOne(PRESETS, g("p"), "wedding")), s = { ...base };
    const num = (k, key, f = Number) => { const v = q.has(k) && g(k) !== "" ? f(g(k)) : NaN; return Number.isFinite(v) ? r2(clamp(v, ...RANGE[key])) : base[key]; };
    s.venue = pickOne(VENUES, g("v"), base.venue); s.canopy = pickOne(CANOPIES, g("k"), base.canopy); s.seating = pickOne(SEATING, g("s"), base.seating); s.decor = pickOne(DECOR, g("d"), base.decor); s.loadin = pickOne(LOADIN, g("i"), base.loadin);
    s.w = num("w", "w", from36); s.l = num("l", "l", from36); s.guests = round(num("g", "guests")); s.aisle = num("a", "aisle", from36); s.spacing = num("b", "spacing", from36); s.access = round(num("x", "access"));
    if (PRESETS[s.preset].moments.some((m) => m.id === g("n"))) s.moment = g("n");
    if (/^[01]{5}$/.test(g("o") || "")) { const o = [...g("o")].map((v) => v === "1"); [s.stepfree, s.power, s.rain] = o; s.units = o[3] ? "ft" : "m"; s.snap = o[4]; }
    const hex = (g("c") || "").split("."); s.custom = [0, 1, 2].map((i) => (HEX.test("#" + hex[i]) ? "#" + hex[i].toLowerCase() : ""));
    const names = (o, t) => Object.keys(o).filter((k, i) => (t || "").includes(i.toString(36))); s.vendors = names(VENDORS, g("h")); s.checks = names(CHECKLIST, g("t"));
    if (!q.has("e")) { const f = presetFeatures(s); return finish(s, [...f, ...seatPlan(s, f).seats]); }
    const els = g("e").slice(0, 12000).split("_").slice(0, MAX_ELEMENTS).map((t) => t.split(".")).map(([code, x, y, w, h, rot, locked]) => {
      const kind = Object.prototype.hasOwnProperty.call(BY_CODE, code) ? BY_CODE[code] : "", X = from36(x), Y = from36(y); if (!kind || !Number.isFinite(X) || !Number.isFinite(Y)) return null;
      const k = KINDS[kind], len = (t, d) => { const v = from36(t); return Number.isFinite(v) ? clamp(v, 0.4, 40) : d; };
      return make(kind, X, Y, { w: len(w, k.w), h: len(h, k.h), rot: /^\d{1,3}$/.test(rot || "") ? +rot : 0, locked: locked === "1" });
    }).filter(Boolean);
    return finish(s, els);
  }

  /* ---------- people, light, roof: also shared by both views ---------- */
  /* Everyone in the scene, in venue metres: who sits where, and who stands around the moment's focus. */
  function people(s) {
    const m = momentOf(s), dress = PRESETS[s.preset].crowd, provided = guestSeats(s.elements), fill = m.seated * (provided > s.guests ? s.guests / provided : 1), out = [], tone = (n) => dress[floor(noise(n) * dress.length)];
    s.elements.forEach((e, i) => {
      const k = KINDS[e.kind], share = k.seats ? fill : k.host || e.kind === "choir" || e.kind === "clergy" ? 1 : 0; if (!share) return;
      const base = onDeck(s, e) ? DECK : 0, rows = many(e.h, ROW);
      chairsOf(e).forEach(([x, y], j) => { const n = i * 61 + j; if (noise(n) >= share) return; const [wx, wy] = toWorld(e, x, y), riser = e.kind === "choir" ? 0.25 * (floor((y + e.h / 2) / (e.h / rows)) + 1) : 0; out.push({ id: e.id, x: wx, y: wy, lx: x, ly: y, z: base + riser, sit: e.kind !== "cocktail" && e.kind !== "choir", c: k.host ? (j ? "#1D1D26" : "#F6F1E7") : tone(n + 7) }); });
    });
    for (const kind in m.crowd) {
      const e = s.elements.find((q) => q.kind === kind); if (!e) continue;
      const v = m.crowd[kind], k = KINDS[kind], area = (k.flat ? e.w * e.h : (e.w + 2) * 2.4), n = v >= 1 ? v : min(round(v * s.guests), floor(area * 1.7));
      const back = ["pulpit", "lectern", "dj"].includes(kind), cy = inside({ ...e, w: 400, h: 400, y: e.y, x: e.x }, 0, 0) && (() => { const a = -e.rot * RAD; return (s.w / 2 - e.x) * sin(a) + (s.l / 2 - e.y) * cos(a); })(), side = (cy < 0 ? -1 : 1) * (back ? -1 : 1);
      for (let i = 0; i < n; i++) {
        const u = noise(i * 3.1 + 5), t = noise(i * 5.7 + 9); let x, y;
        if (k.flat || kind === "stage") { x = n === 2 ? (i ? 0.32 : -0.32) : (u - 0.5) * (e.w - 0.6); y = n === 2 ? 0 : (t - 0.5) * (e.h - 0.6); }
        else { x = n === 1 ? 0 : (u - 0.5) * (e.w + 1.2); y = side * (e.h / 2 + (n === 1 ? 0.35 : 0.45 + t * (n > 12 ? 2.2 : 1))); }
        const [wx, wy] = toWorld(e, x, y), deck = s.elements.some((q) => q.kind === "stage" && inside(q, wx, wy)); out.push({ id: "", x: wx, y: wy, z: deck ? DECK : 0, sit: false, c: n === 2 && k.flat ? (i ? "#1D1D26" : "#F6F1E7") : tone(i + 91) });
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
      const text = k.auto ? (e.kind === "theatre" ? String(e.count) : e.label.replace(/\D+/, "")) : k.short; let dy = 0;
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

  window.ShowmeSim = { PACKAGES, PRESETS, VENUES, CANOPIES, DECOR, SEATING, KINDS, PALETTE, VENDORS, CHECKLIST, LOADIN, RANGE, MARGIN, create, change, arrange, suggestSize, move, nudge, rotate, resize, lock, remove, duplicate, add, fit, seatsOf, chairsOf, partsOf, seatPlan, metrics, clashes, risks, missing, summary, recommend, gearList, colours, momentOf, focusOf, people, beams, roof, tint, solids, planSvg, corners, bounds, inside, overlap, toWorld, encode, decode, cedi };

  /* ====================================================================== the page */
  const root = typeof document === "undefined" ? null : document.getElementById("sim");
  if (!root) return;
  const $ = (id) => document.getElementById(id), $$ = (q, p = root) => [...p.querySelectorAll(q)];
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const plan = $("sim-plan"), canvas = $("sim-canvas"), live = $("sim-live"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const shared = new URLSearchParams(location.search).get("view") === "1";
  let state = decode(location.search), M = metrics(state), picked = "", editing = !shared, touched = false, past = [];

  let spoken = 0;
  const announce = (text, wait = 400) => { clearTimeout(spoken); spoken = setTimeout(() => { live.textContent = text; }, wait); };
  const chosen = () => state.elements.find((e) => e.id === picked);

  /* One way in for every change: keep the old state for Undo, set the new one, redraw both views. */
  let lastKey = "", lastAt = 0;
  function commit(next, say, key = "") {
    if (next === state) return false;
    const now = Date.now(); if (!key || key !== lastKey || now - lastAt > 900) { past.push(state); if (past.length > 40) past.shift(); } lastKey = key; lastAt = now;
    state = next; touched = true; paintAll(); if (say) announce(say); return true;
  }
  function undo() { if (!past.length) return; state = { ...past.pop(), mode: state.mode }; lastKey = ""; touched = true; paintAll(); announce("Undone.", 50); }

  let urlTimer = 0;
  function syncUrl() { if (!touched) return; clearTimeout(urlTimer); urlTimer = setTimeout(() => { try { history.replaceState(null, "", location.pathname + "?" + encode(state) + location.hash); } catch (e) {} }, 300); }

  /* ---------- controls ---------- */
  const options = (id, o, label = (v) => v.label || v) => $(id).replaceChildren(...Object.keys(o).map((k) => el("option", { value: k, textContent: label(o[k]) })));
  options("f-venue", VENUES); options("f-canopy", CANOPIES); options("f-seating", SEATING); options("f-loadin", LOADIN);
  $("add-kind").replaceChildren(...PALETTE.map((k) => el("option", { value: k, textContent: KINDS[k].label })));
  $("presets").replaceChildren(...Object.entries(PRESETS).map(([k, p]) => { const b = el("button", { type: "button" }, el("b", { textContent: p.label }), el("span", { textContent: p.about })); b.dataset.preset = k; return b; }));
  $("decors").replaceChildren(...Object.entries(DECOR).map(([k, d]) => { const sw = el("i", { ariaHidden: "true" }, ...d.c.map((c) => { const q = el("u"); q.style.background = c; return q; })), b = el("button", { type: "button" }, sw, el("span", { textContent: d.label })); b.dataset.decor = k; return b; }));
  const ticks = (id, o, name) => $(id).replaceChildren(...Object.entries(o).map(([k, t]) => { const i = el("input", { type: "checkbox", value: k }); i.dataset.list = name; return el("label", { className: "tool-check" }, i, el("span", { textContent: t })); }));
  ticks("vendor-list", VENDORS, "vendors"); ticks("setup-list", CHECKLIST, "checks");

  $("presets").addEventListener("click", (e) => { const b = e.target.closest("[data-preset]"); if (!b || b.dataset.preset === state.preset) return; picked = ""; commit(change(state, { preset: b.dataset.preset })); view("aerial"); announce(`${PRESETS[state.preset].label}. ${PRESETS[state.preset].about}`); });
  $("decors").addEventListener("click", (e) => { const b = e.target.closest("[data-decor]"); if (b) commit(change(state, { decor: b.dataset.decor }), DECOR[b.dataset.decor].label + " decor."); });
  $("moments").addEventListener("click", (e) => { const b = e.target.closest("[data-moment]"); if (b) { commit({ ...state, moment: b.dataset.moment }, "", "moment"); const m = momentOf(state); announce(m.name + ". " + m.copy, 100); } });
  for (const [id, key] of [["f-venue", "venue"], ["f-canopy", "canopy"], ["f-seating", "seating"], ["f-loadin", "loadin"]]) $(id).addEventListener("change", (e) => { commit(change(state, { [key]: e.target.value })); announce(`${e.target.selectedOptions[0].textContent}. ${M.seatsText}, ${M.provided} seats.`); });
  const FT = 3.28084, out = (m) => (state.units === "ft" ? round(m * FT * 10) / 10 : r2(m)), into = (v) => (state.units === "ft" ? v / FT : +v);
  const NUMBERS = { "f-guests": ["guests"], "f-access": ["access"], "f-w": ["w", 1], "f-l": ["l", 1], "f-aisle": ["aisle", 1], "f-spacing": ["spacing", 1] };
  for (const id in NUMBERS) {
    const [key, metric] = NUMBERS[id], f = $(id);
    /* wait for a usable number, so typing 150 does not rebuild for 1 and 15 */
    f.addEventListener("input", () => { const v = metric ? into(f.value) : +f.value, [a, b] = RANGE[key]; if (f.value === "" || !(v >= a - 0.02 && v <= b + 0.02)) return; commit(change(state, { [key]: v }), "", key); announce(`${M.seatsText}, ${M.provided} seats. ${M.over ? "Too many guests for this space." : ""}`, 700); });
    f.addEventListener("change", () => { if (f.value !== "") commit(change(state, { [key]: metric ? into(f.value) : +f.value }), "", key); fillForm(true); });
  }
  for (const [id, key] of [["f-stepfree", "stepfree"], ["f-power", "power"], ["f-rain", "rain"], ["f-snap", "snap"]]) $(id).addEventListener("change", (e) => commit(change(state, { [key]: e.target.checked })));
  $$("[data-units]").forEach((b) => b.addEventListener("click", () => commit({ ...state, units: b.dataset.units })));
  $$("[data-colour]").forEach((f) => f.addEventListener("input", () => { const custom = [...state.custom]; custom[+f.dataset.colour] = f.value.toLowerCase(); commit({ ...state, custom }, "", "colour" + f.dataset.colour); }));
  $("colour-reset").addEventListener("click", () => commit({ ...state, custom: ["", "", ""] }, "Back to the template colours."));
  root.addEventListener("change", (e) => { const n = e.target.dataset.list; if (n) commit({ ...state, [n]: $$(`[data-list="${n}"]`).filter((i) => i.checked).map((i) => i.value) }); });
  $("fit-size").addEventListener("click", () => { const z = suggestSize(state); if (!commit(change(state, z), `Space set to ${z.w} by ${z.l} metres.`)) announce("This size already fits.", 50); });
  $$("[data-rearrange]").forEach((b) => b.addEventListener("click", () => commit(arrange(state), "Seating rearranged around your items.")));
  $("reset").addEventListener("click", () => { picked = ""; commit(create(state.preset, { units: state.units, snap: state.snap, vendors: state.vendors, checks: state.checks, mode: state.mode }), PRESETS[state.preset].label + " reset to its starting plan."); view("aerial"); });
  $("undo").addEventListener("click", undo);
  $("add").addEventListener("click", () => { const kind = $("add-kind").value; addKind(kind); });
  $("add-seat").addEventListener("click", () => addKind(state.seating));
  function addKind(kind) { const n = add(state, kind); if (n === state) return announce("The plan is full.", 50); picked = n.elements[n.elements.length - 1].id; commit(n, KINDS[kind].label + " added."); }

  /* tabs */
  const tabs = $$('[role="tab"]');
  function openTab(t, focus) { tabs.forEach((b) => { const on = b === t; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; $(b.getAttribute("aria-controls")).hidden = !on; }); if (focus) t.focus(); }
  tabs.forEach((t, i) => { t.addEventListener("click", () => openTab(t)); t.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); openTab(tabs[(i + d + tabs.length) % tabs.length], true); } else if (e.key === "Home" || e.key === "End") { e.preventDefault(); openTab(tabs[e.key === "Home" ? 0 : tabs.length - 1], true); } }); });

  function fillForm(force) {
    const put = (id, v) => { const f = $(id); if (force || f !== document.activeElement) f.value = v; };
    for (const id in NUMBERS) { const [key, metric] = NUMBERS[id], f = $(id), [a, b] = RANGE[key]; f.min = metric ? out(a) : a; f.max = metric ? out(b) : b; put(id, metric ? out(state[key]) : state[key]); }
    for (const [id, key] of [["f-venue", "venue"], ["f-canopy", "canopy"], ["f-seating", "seating"], ["f-loadin", "loadin"]]) $(id).value = state[key];
    for (const [id, key] of [["f-stepfree", "stepfree"], ["f-power", "power"], ["f-rain", "rain"], ["f-snap", "snap"]]) $(id).checked = state[key];
    colours(state).forEach((c, i) => { $$(`[data-colour="${i}"]`)[0].value = c.toLowerCase(); });
    $("colour-reset").hidden = !state.custom.some(Boolean);
    $$("[data-units]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.units === state.units)); $$("[data-unit]").forEach((n) => (n.textContent = state.units));
    $$("[data-list]").forEach((i) => (i.checked = state[i.dataset.list].includes(i.value)));
    $$("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.preset === state.preset)); $$("[data-decor]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.decor === state.decor));
    $("undo").disabled = !past.length;
  }

  /* ---------- text around the views ---------- */
  const row = (r) => { const li = el("li", { className: "risk" }, el("b", { textContent: r.title }), el("span", { textContent: r.text })); li.dataset.level = r.level; return li; };
  let momentsFor = "";
  function paintText() {
    const P = PRESETS[state.preset], m = momentOf(state), s = summary(state, M), all = risks(state, M), p = recommend(state);
    if (momentsFor !== state.preset) { momentsFor = state.preset; $("moments").replaceChildren(...P.moments.map((q, i) => { const b = el("button", { type: "button" }, el("small", { textContent: "Moment " + (i + 1) }), el("b", { textContent: q.name })); b.dataset.moment = q.id; return b; })); $("tips").replaceChildren(...P.tips.map((t) => el("li", { textContent: t }))); }
    $$("[data-moment]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.moment === m.id));
    $("moment-name").textContent = m.name; $("moment-copy").textContent = m.copy;
    const facts = { guests: state.guests, seats: M.provided, units: M.seatsText, chairs: M.chairs, tables: M.tables, need: `${M.need} ${SEATING[state.seating].noun[M.need === 1 ? 0 : 1]}`, capacity: M.capacity, area: state.units === "ft" ? `${round(M.area * 10.7639).toLocaleString("en-US")} sq ft` : `${M.area} sq m`, exits: `${M.exits} on the plan, ${M.exitsNeeded} needed as a guide`, line: s.line, layout: s.seats, decor: s.decor, venue: s.venue, cover: s.cover, focal: s.focal, event: P.label };
    $$("[data-out]").forEach((n) => (n.textContent = facts[n.dataset.out]));
    root.classList.toggle("is-over", M.over || M.short > 0);
    const bad = all.filter((r) => ["capacity", "short", "clash", "aisle"].includes(r.id)); $("alerts").replaceChildren(...bad.map(row)); $("alerts-box").hidden = !bad.length;
    $("risks").replaceChildren(...all.map(row)); $("risks-none").hidden = all.length > 0; $("risk-count").textContent = all.length ? String(all.length) : "";
    const gone = missing(state); $("missing").textContent = gone.length ? `Still to book for this event: ${list(gone.map((v) => VENDORS[v]))}.` : "The usual vendors for this event are all booked.";
    $("setup-count").textContent = `${state.checks.length} of ${Object.keys(CHECKLIST).length} done`;
    $("power-note").textContent = state.power ? "Generator planned. Keep it outside, downwind of guests, with a cable route away from the aisle." : VENUES[state.venue].out ? "No generator planned. Most outdoor events need one." : "Using venue power. Ask about backup for light-off.";
    $("pkg-name").textContent = p.name; $("pkg-family").textContent = p.family; $("pkg-price").textContent = cedi(p.price); $("pkg-deposit").textContent = cedi(p.price / 2); $("pkg-gear").textContent = gearList(p.kit).join(", ") + ", with DMX controller and complete cabling."; $("pkg-book").href = p.href; $("pkg-book").textContent = `Request the ${p.name} package`;
    const cams = $$('[data-cam="aisle"]')[0]; cams.textContent = state.elements.some((e) => e.kind === "dance") ? "Dance floor" : "Aisle";
  }

  /* ---------- 2D plan ---------- */
  function drawPlan() {
    const had = plan.contains(document.activeElement), [x, y, w, h] = planBox(state); plan.setAttribute("viewBox", `${x} ${y} ${w} ${h}`); plan.style.aspectRatio = `${w} / ${h}`;
    plan.innerHTML = planSvg(state, { selected: picked, editable: editing }); if (had && picked) { const n = node(picked); if (n) n.focus({ preventScroll: true }); }
  }
  const node = (id) => plan.querySelector(`[data-id="${id}"]`);
  function paintPicked() {
    const e = chosen(); if (!e) picked = "";
    $("item").replaceChildren(el("option", { value: "", textContent: "Choose an item" }), ...state.elements.map((q) => el("option", { value: q.id, textContent: q.label + (q.locked ? " (locked)" : "") }))); $("item").value = picked;
    $("item-tools").disabled = $("item-tools").hidden = !e; $("item-hint").hidden = !!e; if (!e) return;
    const wall = KINDS[e.kind].wall, still = e.locked;
    $("item-where").textContent = describe(state, e) + ".";
    $("item-lock").textContent = e.locked ? "Unlock" : "Lock"; $("item-lock").setAttribute("aria-pressed", e.locked);
    $$("[data-move], [data-turn], #item-rot, #item-w, #item-h, [data-size], #item-delete").forEach((n) => (n.disabled = still || (wall && n.matches("[data-turn], #item-rot, #item-h, [data-size^='h']"))));
    const put = (id, v) => { if ($(id) !== document.activeElement) $(id).value = v; }; put("item-rot", e.rot); $("item-rot-out").textContent = e.rot + "°"; put("item-w", out(e.w)); put("item-h", out(e.h));
    $("item-w").min = $("item-h").min = out(0.4); $("item-w").max = $("item-h").max = out(40);
  }
  function pick(id) { if (picked === id) return; const old = node(picked); picked = id; if (old) { old.classList.remove("is-picked"); old.setAttribute("aria-pressed", "false"); } const n = node(id); if (n) { n.classList.add("is-picked"); n.setAttribute("aria-pressed", "true"); } paintPicked(); draw(); }
  $("item").addEventListener("change", (e) => pick(e.target.value));

  const point = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(plan.getScreenCTM().inverse()); return [p.x, p.y]; };
  const over = (e) => { const g = editing && e.target.closest && e.target.closest(".pl"); return g ? state.elements.find((q) => q.id === g.dataset.id) : null; };
  let drag = null;
  plan.addEventListener("pointerdown", (e) => {
    if (e.button || drag) return; const it = over(e); if (!it) { if (editing) pick(""); return; }
    pick(it.id); if (it.locked) return announce(it.label + " is locked. Unlock it to move it.", 50);
    const [x, y] = point(e); drag = { id: it.id, pointer: e.pointerId, dx: x - it.x, dy: y - it.y, before: state, node: node(it.id) }; try { plan.setPointerCapture(e.pointerId); } catch (_) {} drag.node.classList.add("is-drag");
  });
  plan.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pointer) return; const [x, y] = point(e), n = move(state, drag.id, x - drag.dx, y - drag.dy); if (n === state) return;
    /* same state, both views, on every step of the drag */
    state = n; const it = chosen(); drag.node.setAttribute("transform", elementTransform(it)); plan.querySelector(".pl-beams").innerHTML = beamSvg(state); plan.querySelector(".pl-crowd").innerHTML = crowdSvg(state); refresh(); $("item-where").textContent = describe(state, it) + ".";
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.pointer) return; const { before, node: n, id } = drag, after = state; drag = null; n.classList.remove("is-drag"); state = before;
    const a = before.elements.find((q) => q.id === id), b = after.elements.find((q) => q.id === id);
    if (e.type === "pointercancel" || (a.x === b.x && a.y === b.y)) { paintAll(); return; }
    commit(after, describe(after, b));
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => plan.addEventListener(t, drop));
  /* touch-action on SVG children is not honoured everywhere, so also hold the page still while an item is touched */
  plan.addEventListener("touchstart", (e) => { if (over(e) && e.touches.length === 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  plan.addEventListener("focusin", (e) => { const it = over(e); if (it) pick(it.id); });

  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function act(next, id = picked) { const e = chosen(); if (!e) return; if (next === state) return announce(e.locked ? e.label + " is locked." : "No change.", 50); commit(next, "", "item" + id); const n = chosen(); if (n) announce(describe(state, n), 250); }
  const nudgeBy = (d, big) => { const k = (state.snap ? 0.5 : 0.1) * (big ? 4 : 1); act(nudge(state, picked, d[0] * k, d[1] * k)); };
  const turnBy = (deg) => { const e = chosen(); if (e) act(rotate(state, picked, e.rot + deg)); };
  const sizeBy = (key, by) => { const e = chosen(); if (e) act(resize(state, picked, key === "w" ? r2(e.w + by) : e.w, key === "h" ? r2(e.h + by) : e.h)); };
  function dropItem() { const e = chosen(); if (!e) return; const n = remove(state, picked); if (n === state) return announce(e.label + " is locked. Unlock it to delete it.", 50); picked = ""; commit(n, e.label + " deleted. Use Undo to bring it back."); $("item").focus({ preventScroll: true }); }
  function copyItem() { const e = chosen(); if (!e) return; const n = duplicate(state, picked); if (n === state) return announce("The plan is full.", 50); picked = n.elements[n.elements.length - 1].id; commit(n, e.label + " duplicated."); }
  plan.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); return undo(); }
    if (!over(e) || e.ctrlKey || e.metaKey || e.altKey) return; const a = ARROWS[e.key], k = e.key.toLowerCase();
    if (a) { e.preventDefault(); nudgeBy(a, e.shiftKey); } else if (k === "r") { e.preventDefault(); turnBy(e.shiftKey ? -15 : 15); } else if (k === "d") { e.preventDefault(); copyItem(); } else if (k === "l") { e.preventDefault(); act(lock(state, picked)); } else if (k === "delete" || k === "backspace") { e.preventDefault(); dropItem(); } else if (k === "+" || k === "=") { e.preventDefault(); sizeBy("w", 0.5); } else if (k === "-") { e.preventDefault(); sizeBy("w", -0.5); }
  });
  $$("[data-move]").forEach((b) => b.addEventListener("click", (e) => nudgeBy(ARROWS[b.dataset.move], e.shiftKey)));
  $$("[data-turn]").forEach((b) => b.addEventListener("click", () => turnBy(+b.dataset.turn)));
  $$("[data-size]").forEach((b) => b.addEventListener("click", () => sizeBy(b.dataset.size[0], b.dataset.size[1] === "+" ? 0.5 : -0.5)));
  $("item-rot").addEventListener("input", (e) => act(rotate(state, picked, +e.target.value)));
  for (const [id, key] of [["item-w", "w"], ["item-h", "h"]]) $(id).addEventListener("change", (e) => { const v = into(e.target.value), it = chosen(); if (it && v > 0) act(resize(state, picked, key === "w" ? v : it.w, key === "h" ? v : it.h)); e.target.blur(); paintPicked(); });
  $("item-copy").addEventListener("click", copyItem); $("item-lock").addEventListener("click", () => act(lock(state, picked))); $("item-delete").addEventListener("click", dropItem);

  /* ---------- 360 view ---------- */
  const ctx = canvas.getContext("2d"), NEAR = 0.25; let cam = null, geo = null, camName = "aerial", labels = false, frame = 0, tween = 0, VW = 0, VH = 0;
  if (!ctx) $("sim-stage").classList.add("no-picture");
  function refresh() { geo = null; draw(); }
  const focalPoint = () => { const e = state.elements.find((q) => q.kind === PRESETS[state.preset].focal) || state.elements.find((q) => !isSeat(q)); return e ? [e.x, e.y] : [state.w / 2, 2]; };
  const orbit = (eye, t) => { const d = eye.map((v, i) => v - t[i]), dist = hypot(...d); return { t, dist, yaw: atan2(d[0], d[1]), pitch: Math.asin(d[2] / dist) }; };
  function camera(name) {
    const { w: W, l: L } = state, [fx, fy] = focalPoint(), c = W / 2, dance = state.elements.find((e) => e.kind === "dance");
    if (name === "entrance") return orbit([c, L - 0.8, 2.6], [fx, fy, 1.1]);
    if (name === "guest") return orbit([c + W * 0.17, max(fy + 5, L * 0.66), 2.25], [fx, fy, 1.25]);
    if (name === "focal") return orbit([fx + 2.4, fy + 6.6, 2.7], [fx, fy, 1.15]);
    if (name === "aisle") return dance ? orbit([dance.x + dance.w * 0.8, dance.y + dance.h * 1.35 + 1, 3.6], [dance.x, dance.y, 0.6]) : orbit([c, L - 1.2, 1.9], [fx, fy, 1.1]);
    return { t: [c, L * 0.54, 0], yaw: 0.36, pitch: 0.8, dist: max(W * 1.24, L * 1.3) + (VW < 520 ? 2 : 5) };
  }
  function view(name) {
    camName = name; $$("[data-cam]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cam === name)); if (!name) return;
    const from = cam, to = camera(name); cancelAnimationFrame(tween); if (!from || calm.matches) { cam = to; return draw(); }
    const t0 = performance.now(), turn = atan2(sin(to.yaw - from.yaw), cos(to.yaw - from.yaw));
    const go = (now) => { const k = clamp((now - t0) / 520, 0, 1), q = 1 - (1 - k) ** 3, at = (a, b) => a + (b - a) * q; cam = { t: from.t.map((v, i) => at(v, to.t[i])), yaw: from.yaw + turn * q, pitch: at(from.pitch, to.pitch), dist: at(from.dist, to.dist) }; paint3d(); if (k < 1) tween = requestAnimationFrame(go); else cam.yaw = to.yaw; };
    tween = requestAnimationFrame(go);
  }
  const turnView = (dy, dp) => { cancelAnimationFrame(tween); cam = { ...cam, yaw: cam.yaw + dy, pitch: clamp(cam.pitch + dp, 0.03, 1.53) }; if (camName) view(""); draw(); };
  const zoomView = (k) => { cancelAnimationFrame(tween); const d = clamp(cam.dist * k, 2, 160), moved = abs(d - cam.dist) > 0.01; cam = { ...cam, dist: d }; if (camName) view(""); draw(); return moved; };
  function draw() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint3d(); }); }

  function build() {
    const all = solids(state), R = roof(state);
    geo = { low: all.filter((q) => q.low), high: all.filter((q) => !q.low), people: people(state), beams: beams(state), roof: R, trees: scenery(state), chairs: all.reduce((n, q) => n + (q.chair ? 1 : 0), 0) };
    for (const q of [...geo.low, ...geo.high]) q.mid = q.chair ? [q.chair[0], q.chair[1], q.z0 + 0.4] : [...q.poly.reduce((a, p) => [a[0] + p[0] / q.poly.length, a[1] + p[1] / q.poly.length], [0, 0]), (q.z0 + q.z1) / 2];
  }
  function paint3d() {
    if (!ctx || !cam || !VW) return; if (!geo) build();
    const { w: W, l: L } = state, V = VENUES[state.venue], m = momentOf(state), light = tint(state), F = min(VH * 1.05, VW * 0.78), cx = VW / 2, cy = VH / 2;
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
    const memo = new Map(), amb = 0.46 + 0.56 * m.level;
    const shade = (hex, k, lit) => { const b = round(k * 20), key = hex + b + (lit ? "f" : ""); let v = memo.get(key); if (!v) { const base = rgb(hex), l = lit ? max(amb, 0.78) : amb; v = css(base.map((c, i) => clamp(c * l * (b / 20) + light[i] * (lit ? 0.1 : 0.045), 0, 255))); memo.set(key, v); } return v; };
    const rect = (x0, y0, x1, y1, z = 0) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];

    ctx.setTransform(canvas.width / VW, 0, 0, canvas.width / VW, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    /* setting */
    const hor = clamp(cy - F * Math.tan(cam.pitch), -VH, VH * 1.2), sky = ctx.createLinearGradient(0, min(0, hor - VH * 0.9), 0, max(1, hor + 4));
    if (V.out) { const warm = mix([20, 24, 44], [150, 98, 84], m.level * 0.8); sky.addColorStop(0, css(mix([7, 8, 18], [38, 56, 96], m.level))); sky.addColorStop(0.7, css(mix([14, 17, 34], [76, 84, 118], m.level))); sky.addColorStop(1, css(warm)); } else { sky.addColorStop(0, "#08080C"); sky.addColorStop(1, "#15151A"); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH);
    const far = 90; face(rect(W / 2 - far, L / 2 - far, W / 2 + far, L / 2 + far, -0.05), shade(V.around, 0.8));
    if (state.venue === "beach") { face(rect(W / 2 - far, L / 2 - far, W / 2 + far, -3), shade("#2F6F86", 1)); face(rect(W / 2 - far, -3.4, W / 2 + far, -3), shade("#DCEBEE", 1)); }
    if (state.venue === "rooftop") for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI + 0.2, d = 46 + noise(i) * 18, x = W / 2 + cos(a) * d, y = L / 2 + sin(a) * d, w = 4 + noise(i + 2) * 5; prism([[x - w, y - w], [x + w, y - w], [x + w, y + w], [x - w, y + w]], -6, 1 + noise(i + 4) * 9, "#2A3040"); }
    face(rect(0, 0, W, L), shade(V.floor, 1));
    const lines = (n, f) => { for (let i = 1; i < n; i++) face(f(i), "rgb(255 255 255 / .05)"); }, gap = { hall: 1, marquee: 1.2, church: 2, rooftop: 2 }[state.venue]; if (gap) { lines(W / gap, (i) => rect(i * gap - 0.02, 0, i * gap + 0.02, L, 0.005)); if (state.venue === "rooftop") lines(L / gap, (i) => rect(0, i * gap - 0.02, W, i * gap + 0.02, 0.005)); }
    /* walls seen from the inside. A wall between you and the room is left out. */
    if (V.h) for (const [a, b, n] of [[[0, 0], [W, 0], [0, 1]], [[W, 0], [W, L], [-1, 0]], [[W, L], [0, L], [0, -1]], [[0, L], [0, 0], [1, 0]]]) {
      const inward = (eye[0] - a[0]) * n[0] + (eye[1] - a[1]) * n[1] > 0; if (!inward && V.h > 1.2) { face([[...a, 0], [...b, 0], [...b, 0.25], [...a, 0.25]], shade(V.wall, 0.5)); continue; }
      const clear = state.venue === "rooftop"; if (clear) ctx.globalAlpha = 0.35; face([[...a, 0], [...b, 0], [...b, V.h], [...a, V.h]], shade(V.wall, n[1] ? 0.78 : 0.66)); ctx.globalAlpha = 1; if (!inward) continue;
      const len = hypot(b[0] - a[0], b[1] - a[1]), at = (t, z) => [a[0] + (b[0] - a[0]) * t + n[0] * 0.03, a[1] + (b[1] - a[1]) * t + n[1] * 0.03, z], bays = max(2, round(len / 4));
      if (state.venue === "church" && n[0]) for (let i = 0; i < bays; i++) { const t = (i + 0.5) / bays, d = 0.7 / len; face([at(t - d, 1.6), at(t + d, 1.6), at(t + d, 4.4), at(t, 5.3), at(t - d, 4.4)], shade(["#5B7DB8", "#B8893B", "#8E3B4E"][i % 3], 1.15, true)); }
      if (state.venue === "hall") for (let i = 0; i < bays; i++) { const t = (i + 0.5) / bays, d = 0.5 / len; ctx.globalAlpha = 0.14 + m.beam * 0.22; face([at(t - d, 0.1), at(t + d, 0.1), at(t + d * 1.7, V.h - 0.3), at(t - d * 1.7, V.h - 0.3)], css(light)); ctx.globalAlpha = 1; }
      if (state.venue === "marquee") for (let i = 1; i < bays; i++) face([at(i / bays - 0.03 / len, 0), at(i / bays + 0.03 / len, 0), at(i / bays + 0.03 / len, V.h), at(i / bays - 0.03 / len, V.h)], shade("#8E929C", 0.8));
    }
    function prism(poly, z0, z1, hex, lit) {
      const n = poly.length; let mx = 0, my = 0; for (const p of poly) { mx += p[0] / n; my += p[1] / n; }
      for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; let nx = b[1] - a[1], ny = a[0] - b[0]; const ex = (a[0] + b[0]) / 2, ey = (a[1] + b[1]) / 2; if (nx * (ex - mx) + ny * (ey - my) < 0) { nx = -nx; ny = -ny; } if (nx * (eye[0] - ex) + ny * (eye[1] - ey) <= 0) continue; const d = hypot(nx, ny) || 1; face([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], shade(hex, 0.72 + 0.14 * ny / d + 0.08 * nx / d, lit)); }
      if (eye[2] > z1) face(poly.map((p) => [p[0], p[1], z1]), shade(hex, 1, lit)); else if (eye[2] < z0) face(poly.map((p) => [p[0], p[1], z0]), shade(hex, 0.45, lit));
    }
    /* floor pieces and platforms, then pools of light, then everything standing, far to near */
    const lowFirst = geo.low.map((q) => [q.z1 > 0.1 ? 1 : 0, depth(q.mid), q]).sort((a, b) => a[0] - b[0] || (a[0] ? b[1] - a[1] : a[2].z1 - b[2].z1)); for (const [, , q] of lowFirst) prism(q.poly, q.z0, q.z1, q.c, q.focus);
    const under = geo.roof && eye[2] < geo.roof.eave; if (under) drawRoof();
    ctx.globalCompositeOperation = "lighter";
    for (const b of geo.beams) for (const [k, a] of [[1.35, 0.07], [0.8, 0.13]]) { ctx.globalAlpha = a * (0.3 + b.a); face(Array.from({ length: 20 }, (_, i) => [b.to[0] + cos(i / 10 * PI) * b.r * k, b.to[1] + sin(i / 10 * PI) * b.r * k, 0.07]), css(b.c)); }
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    const queue = []; for (const q of geo.high) queue.push([depth(q.mid), 0, q]); for (const p of geo.people) queue.push([depth([p.x, p.y, 0.8]) - 0.12, 1, p]); for (const t of geo.trees) queue.push([depth([t.x, t.y, 1]), 2, t]); if (geo.roof) for (const [x, y] of geo.roof.posts) queue.push([depth([x, y, 1.5]), 3, [x, y]]);
    queue.sort((a, b) => b[0] - a[0]); const simple = geo.chairs > 420;
    for (const [d, type, q] of queue) {
      if (d < -3) continue;
      if (type === 1) person(q); else if (type === 2) tree(q); else if (type === 3) prism([[q[0] - 0.06, q[1] - 0.06], [q[0] + 0.06, q[1] - 0.06], [q[0] + 0.06, q[1] + 0.06], [q[0] - 0.06, q[1] + 0.06]], 0, geo.roof.type === "stretch" ? 2.5 : geo.roof.eave, "#B9B2A6");
      else if (q.chair) { const [x, y, a] = q.chair, c = cos(a), n = sin(a), at = (u, v) => [x + u * c - v * n, y + u * n + v * c], box = (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], seat = () => prism(box(-0.21, -0.2, 0.21, 0.2), q.z0 + (simple ? 0 : 0.36), q.z0 + 0.46, q.c, q.focus), back = () => prism(box(-0.21, 0.17, 0.21, 0.22), q.z0 + (simple ? 0.46 : 0), q.z0 + 0.95, q.c, q.focus); const b = at(0, 0.3), nearBack = depth([b[0], b[1], 0]) < depth([x, y, 0]); if (nearBack) { seat(); back(); } else { back(); seat(); } }
      else prism(q.poly, q.z0, q.z1, q.c, q.focus);
    }
    function person(p) {
      const top = see([p.x, p.y, p.z + (p.sit ? 1.12 : 1.42)]), foot = see([p.x, p.y, p.z + (p.sit ? 0.55 : 0.12)]); if (top[2] < 0.7 || foot[2] < 0.7) return; const a = flat(top), b = flat(foot), k = F / top[2];
      if (a[0] < -40 || a[0] > VW + 40) return; ctx.strokeStyle = shade(p.c, 0.92); ctx.lineCap = "round"; ctx.lineWidth = max(1, 0.34 * k); ctx.beginPath(); ctx.moveTo(a[0], a[1] + 0.12 * k); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.fillStyle = shade(["#5A3A28", "#6E4830", "#4A2F22", "#7A5238"][floor(noise(p.x * 7 + p.y * 3) * 4)], 1.05); ctx.beginPath(); ctx.arc(a[0], a[1] - 0.17 * k, max(0.8, 0.125 * k), 0, 7); ctx.fill();
    }
    function tree(t) {
      const tall = t.type === "palm" ? 5.2 : 2.6; prism([[t.x - 0.12, t.y - 0.12], [t.x + 0.12, t.y - 0.12], [t.x + 0.12, t.y + 0.12], [t.x - 0.12, t.y + 0.12]], 0, tall, "#6B4A33"); const q = see([t.x, t.y, tall]); if (q[2] < 1) return; const [x, y] = flat(q), k = F / q[2];
      if (t.type === "palm") { ctx.strokeStyle = shade("#4F7F45", 1); ctx.lineWidth = max(1, 0.22 * k); ctx.lineCap = "round"; for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI + t.r; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + cos(a) * k, y - 0.7 * k, x + cos(a) * 1.9 * k, y + (0.35 + 0.3 * sin(a)) * k); ctx.stroke(); } return; }
      for (const [dx, dy, r, c] of [[-0.55, 0.1, 0.85, 0.72], [0.55, 0, 0.9, 0.8], [0, -0.6, 1, 0.95]]) { ctx.fillStyle = shade("#41703B", c); ctx.beginPath(); ctx.arc(x + dx * t.r * k, y + dy * t.r * k, r * t.r * k, 0, 7); ctx.fill(); }
    }
    function drawRoof() {
      const R = geo.roof, clear = R.type === "clear", c1 = rgb(colours(state)[0]), cloth = clear ? [190, 215, 235] : mix([236, 230, 218], c1, 0.28);
      const faces = R.faces.map((f) => [f.reduce((n, p) => n + depth(p) / f.length, 0), f]).sort((a, b) => b[0] - a[0]);
      for (const [, f] of faces) { const slope = abs(f[0][2] - f[2][2]); ctx.globalAlpha = 1; face(f, css(cloth.map((v) => v * (0.5 + 0.5 * m.level) * (1 - min(0.3, slope * 0.06))), clear ? 0.05 : under ? 0.42 : 0.12), css(clear ? [215, 230, 240] : [244, 237, 225], clear ? 0.5 : under ? 0.3 : 0.32), 1); }
    }
    if (geo.roof && !under) drawRoof();
    /* beams last, so they glow over the scene */
    ctx.globalCompositeOperation = "lighter";
    for (const b of geo.beams) { const p = see(b.from), t = see([b.to[0], b.to[1], 0.1]); if (p[2] < 0.5 || t[2] < 0.5) continue; const a = flat(p), e = flat(t), k = F / t[2] * b.r * 0.9, dx = e[0] - a[0], dy = e[1] - a[1], d = hypot(dx, dy) || 1, nx = -dy / d * k, ny = dx / d * k, g = ctx.createLinearGradient(a[0], a[1], e[0], e[1]); g.addColorStop(0, css(b.c, 0.5 * b.a)); g.addColorStop(1, css(b.c, 0.03)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a[0] - nx * 0.05, a[1] - ny * 0.05); ctx.lineTo(a[0] + nx * 0.05, a[1] + ny * 0.05); ctx.lineTo(e[0] + nx, e[1] + ny); ctx.lineTo(e[0] - nx, e[1] - ny); ctx.fill(); ctx.fillStyle = css(mix(b.c, [255, 255, 255], 0.5), 0.35 + 0.5 * b.a); ctx.beginPath(); ctx.arc(a[0], a[1], max(2, F / p[2] * 0.14), 0, 7); ctx.fill(); }
    ctx.globalCompositeOperation = "source-over";
    const sel = editing && chosen(); if (sel) face(corners(sel, 0.15).map((p) => [...p, 0.09 + (onDeck(state, sel) ? DECK : 0)]), "", "#FFFFFF", 2.5);
    /* names */
    const named = labels ? state.elements.filter((e) => !isSeat(e) && e.kind !== "light") : sel ? [sel] : []; ctx.font = "600 13px Inter, Arial, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const boxes = [];
    for (const [, e] of named.map((e) => [depth([e.x, e.y, 1]), e]).sort((a, b) => a[0] - b[0])) { const q = see([e.x, e.y, { backdrop: 3.3, light: 3.3, screen: 3.8, toilets: 2.6, entrance: 2.8, exit: 2.8 }[e.kind] || 1.9]); if (q[2] < 1) continue; const [x, y] = flat(q), text = isSeat(e) || e === sel ? e.label : KINDS[e.kind].short, w = ctx.measureText(text).width + 16, box = [x - w / 2, y - 12, x + w / 2, y + 12]; if (e !== sel && boxes.some((b) => b[0] < box[2] && box[0] < b[2] && b[1] < box[3] && box[1] < b[3])) continue; boxes.push(box); ctx.fillStyle = e === sel ? "#C41351" : "rgb(11 11 16 / .82)"; ctx.fillRect(box[0], box[1], w, 24); ctx.fillStyle = "#FFFFFF"; ctx.fillText(text, x, y + 0.5); }
    lastEye = { eye, right, up, fwd, F, cx, cy };
  }
  let lastEye = null;
  const pointers = new Map(); let pinch = 0, travelled = 0;
  canvas.addEventListener("pointerdown", (e) => { if (e.button) return; pointers.set(e.pointerId, [e.clientX, e.clientY]); travelled = 0; pinch = 0; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
  canvas.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pointers.set(e.pointerId, [e.clientX, e.clientY]); travelled += abs(dx) + abs(dy);
    if (pointers.size === 1) { if (travelled > 3) turnView(-dx * 0.0065, dy * 0.005); } else { const [a, b] = [...pointers.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (pinch && d) zoomView(pinch / d); pinch = d; }
  });
  const lift = (e) => { if (!pointers.delete(e.pointerId)) return; pinch = 0; if (e.type === "pointerup" && travelled < 5 && editing && !pointers.size) tapScene(e); };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => canvas.addEventListener(t, lift));
  /* a tap in the 360 view picks the item under it, using the same positions as the plan */
  function tapScene(e) {
    if (!lastEye) return; const r = canvas.getBoundingClientRect(), { eye, right, up, fwd, F, cx, cy } = lastEye, u = (e.clientX - r.left - cx) / F, v = -(e.clientY - r.top - cy) / F, d = [0, 1, 2].map((i) => fwd[i] + right[i] * u + up[i] * v); if (d[2] > -0.01) return;
    for (const z of [1, 0.5, 0]) { const t = (z - eye[2]) / d[2], x = eye[0] + d[0] * t, y = eye[1] + d[1] * t, hit = [...state.elements].filter((q) => inside(q, x, y)).sort((a, b) => a.w * a.h - b.w * b.h)[0]; if (hit && (z === 0 || !KINDS[hit.kind].flat && hit.kind !== "stage")) { pick(hit.id); announce(describe(state, hit), 50); return; } } pick("");
  }
  /* at the zoom limit the page scrolls again */
  canvas.addEventListener("wheel", (e) => { if (zoomView(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016))) e.preventDefault(); }, { passive: false });
  const VIEW = { left: () => turnView(-0.3, 0), right: () => turnView(0.3, 0), up: () => turnView(0, 0.16), down: () => turnView(0, -0.16), in: () => zoomView(0.82), out: () => zoomView(1.22), reset: () => view("aerial") };
  canvas.addEventListener("keydown", (e) => { const k = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", "+": "in", "=": "in", "-": "out", 0: "reset" }[e.key]; if (k && !e.ctrlKey && !e.metaKey) { e.preventDefault(); VIEW[k](); } });
  $$("[data-view]").forEach((b) => b.addEventListener("click", () => VIEW[b.dataset.view]()));
  $$("[data-cam]").forEach((b) => b.addEventListener("click", () => { view(b.dataset.cam); announce(b.textContent + " view.", 50); }));
  $("labels").addEventListener("click", () => { labels = !labels; $("labels").setAttribute("aria-pressed", labels); draw(); });
  new ResizeObserver(() => { const r = canvas.getBoundingClientRect(); if (!r.width) return; const k = min(2, devicePixelRatio || 1); VW = r.width; VH = r.height; canvas.width = round(VW * k); canvas.height = round(VH * k); if (!cam || camName === "aerial") cam = camera("aerial"); paint3d(); }).observe(canvas);

  /* ---------- share ---------- */
  /* Every shared link opens in client mode. view=1 opens it as a clean presentation. */
  const shareUrl = () => location.origin + location.pathname + "?" + encode(state) + "&view=1";
  function shareText() { const s = summary(state, M), p = recommend(state); return `${s.line}\nSeating: ${s.seats}.\nDecor: ${s.decor}.\nSuggested lighting: ShowMe ${p.name} package, ${cedi(p.price)}.`; }
  function paintLinks() {
    const text = shareText() + "\nSee the plan: " + shareUrl(); $("share-wa").href = "https://wa.me/?text=" + encodeURIComponent(text);
    $("ask-wa").href = "https://wa.me/233542087876?text=" + encodeURIComponent("Hello ShowMe Event Light Rentals, I made this plan and I want to check my date.\n" + text); paintQuote();
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { const t = el("textarea", { value: text }); t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (_) {} t.remove(); return ok; }
  }
  const said = (id, text) => { $(id).textContent = text; };
  $("share-copy").addEventListener("click", async (e) => { const url = shareUrl(), b = e.currentTarget; if (await copy(url)) { said("share-say", "Link copied. It opens this exact plan."); b.focus(); } else { $("share-link").hidden = false; $("share-link").value = url; $("share-link").select(); said("share-say", "Copy the link below."); } });
  if (navigator.share) { $("share-native").hidden = false; $("share-native").addEventListener("click", async () => { try { await navigator.share({ title: "Our event plan", text: shareText(), url: shareUrl() }); } catch (e) { if (!e || e.name !== "AbortError") said("share-say", "Sharing did not open. Use Copy link instead."); } }); }

  /* ---------- the sheet: full screen for a client, and on paper ---------- */
  async function sheet(q) {
    const s = summary(state, M), p = recommend(state), P = PRESETS[state.preset], [x, y, w, h] = planBox(state), map = document.createElementNS("http://www.w3.org/2000/svg", "svg"), pic = el("img", { alt: "360 view of the plan" });
    map.setAttribute("viewBox", `${x} ${y} ${w} ${h}`); map.setAttribute("role", "img"); map.setAttribute("aria-label", "Floor plan"); map.innerHTML = planSvg(state, { paper: true });
    const was = picked; picked = ""; paint3d(); try { pic.src = canvas.toDataURL("image/jpeg", 0.88); await pic.decode(); } catch (e) {} picked = was; draw();
    const facts = [["Venue", s.venue], ["Cover", s.cover], ["Seating", s.seats], ["Seats provided", String(M.provided)], ["Focal area", s.focal], ["Decor", s.decor]];
    const table = (caption, rows) => el("table", {}, el("caption", { textContent: caption }), el("tbody", {}, ...rows.map(([a, b]) => el("tr", {}, el("th", { scope: "row", textContent: a }), el("td", { textContent: b })))));
    $("present-body").replaceChildren(el("p", { className: "present-from", textContent: q && q.from ? "Prepared by " + q.from : "ShowMe Event Light Rentals, Event Day Simulator" }), el("h2", { id: "present-title", textContent: P.label + " plan" }), el("p", { className: "lead", textContent: s.line }),
      el("div", { className: "present-views" }, el("figure", {}, map, el("figcaption", { textContent: "Floor plan" })), el("figure", {}, pic, el("figcaption", { textContent: "360 view: " + momentOf(state).name }))),
      table("The plan", facts), el("h3", { textContent: "Moments" }), el("ol", { className: "present-moments" }, ...P.moments.map((m) => el("li", {}, el("b", { textContent: m.name }), " " + m.copy))),
      q && q.rows.length ? table("Quote", [...q.rows.map((r) => [`${r.name || "Item"}${r.qty !== 1 ? ` x ${r.qty}` : ""}`, cedi(r.qty * r.price)]), ["Total", cedi(q.total)], ...(q.pct ? [[`Deposit (${q.pct}%)`, cedi(q.deposit)]] : [])]) : table("Suggested lighting package", [[`${p.name}, ${p.family}`, cedi(p.price) + " per event day"], ["Includes", gearList(p.kit).join(", ")]]),
      el("p", { className: "present-fine", textContent: "A planning guide. Measure the venue and confirm numbers, power and exits before you pay for anything." }));
  }
  const printSheet = () => { document.body.dataset.print = "present"; print(); };
  addEventListener("afterprint", () => { delete document.body.dataset.print; });
  $("print").addEventListener("click", async () => { await sheet(); printSheet(); });
  $("present-close").addEventListener("click", () => $("present").close()); $("present-print").addEventListener("click", printSheet);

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
    if (!open) { $("vendor-title").textContent = SAY[a][0]; $("vendor-text").textContent = SAY[a][1]; $("vendor-retry").hidden = a === "checking"; $("vendor-register").hidden = a !== "locked"; $("vendor-unlock").hidden = a === "checking"; $("vendor-unlock").className = "btn " + (a === "ended" ? "btn-wa" : "btn-ghost"); $("vendor-retry").className = "btn " + (a === "offline" ? "btn-wa" : "btn-ghost"); }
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
  $("vendor-retry").addEventListener("click", async () => { await checkAccess(); announce(access === "open" ? "Vendor tools are open." : SAY[access][0] + ".", 50); });
  function paintMode() {
    const vendor = state.mode === "vendor", open = access === "open"; root.dataset.editing = editing; root.dataset.mode = state.mode;
    $$("[data-mode-to]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.modeTo === state.mode)); $("edit").setAttribute("aria-pressed", editing); $("edit").textContent = editing ? "See the clean view" : "Change this plan";
    $("vendor-locked").hidden = !vendor || open; $("vendor-ready").hidden = $("vendor-open").hidden = !(vendor && open);
  }
  $$("[data-mode-to]").forEach((b) => b.addEventListener("click", () => { const mode = b.dataset.modeTo; if (state.mode === mode) return; state = { ...state, mode }; paintMode(); if (mode === "vendor") { setEditing(true); checkAccess(); } announce(mode === "vendor" ? "Vendor mode." : "Client mode.", 100); }));
  function setEditing(on) { editing = on; if (!on) picked = ""; paintMode(); drawPlan(); paintPicked(); draw(); }
  $("edit").addEventListener("click", () => { setEditing(!editing); announce(editing ? "Editing is on." : "Clean view. Editing tools are hidden.", 50); });

  /* Quote lines stay in this page. They never go into the link, the address bar or any request. */
  const lines = $("q-lines"); let autoLine = null;
  function addLine({ name = "", qty = 1, price = "", focus = false } = {}) {
    const n = lines.childElementCount + 1; if (n > 14) return null;
    const cell = (label, props) => el("label", { className: "tool-field" }, label, el("input", props));
    const li = el("li", { className: "q-line" }, cell("Item", { type: "text", maxLength: 80, className: "q-name", placeholder: "Hall decoration", value: name }), cell("Quantity", { type: "number", min: 0, step: 1, inputMode: "numeric", className: "q-qty", value: qty }), cell("Price each (GH₵)", { type: "number", min: 0, step: 50, inputMode: "decimal", className: "q-price", value: price }), el("button", { type: "button", className: "q-drop", ariaLabel: "Remove item " + n, textContent: "Remove" }));
    lines.append(li); $("q-add").disabled = n >= 14; if (focus) li.querySelector("input").focus(); return li;
  }
  $("q-add").addEventListener("click", () => addLine({ focus: true }));
  lines.addEventListener("click", (e) => { const b = e.target.closest(".q-drop"); if (!b) return; const li = b.closest("li"); if (li === autoLine) autoLine = null; li.remove(); $$(".q-drop", lines).forEach((d, i) => d.setAttribute("aria-label", "Remove item " + (i + 1))); $("q-add").disabled = false; $("q-add").focus(); paintQuote(); });
  $("vendor-open").addEventListener("input", (e) => { if (autoLine && autoLine.contains(e.target)) autoLine = null; paintQuote(); });
  function quote() {
    const val = (r, c) => max(0, Number(r.querySelector(c).value) || 0), rows = $$(".q-line", lines).map((r) => ({ name: r.querySelector(".q-name").value.trim(), qty: val(r, ".q-qty"), price: val(r, ".q-price") })).filter((r) => r.name || r.price), total = round(rows.reduce((n, r) => n + r.qty * r.price, 0) * 100) / 100, pct = clamp(Number($("q-deposit").value) || 0, 0, 100);
    return { from: $("q-business").value.trim(), rows, total, pct, deposit: round(total * pct) / 100 };
  }
  const packageLine = (p) => `ShowMe ${p.name} lighting package`;
  function quoteText() { const q = quote(), s = summary(state, M); return [q.from ? "Quote from " + q.from : "Event quote", s.line, `Seating: ${s.seats}. Decor: ${s.decor}.`, "", ...q.rows.map((r) => `${r.name || "Item"}${r.qty !== 1 ? ` x ${r.qty}` : ""}: ${cedi(r.qty * r.price)}`), "Total: " + cedi(q.total), ...(q.pct ? [`Deposit (${q.pct}%): ${cedi(q.deposit)}`] : []), "", "See the plan: " + shareUrl()].join("\n"); }
  function paintQuote() {
    const p = recommend(state); $("q-listed").textContent = `${p.name} is listed at ${cedi(p.price)} on the packages page.`;
    if (autoLine) { autoLine.querySelector(".q-name").value = packageLine(p); autoLine.querySelector(".q-price").value = p.price; } /* follows the plan until you edit it */
    if (access !== "open") return; const q = quote(); $("q-total").textContent = cedi(q.total); $("q-deposit-out").textContent = cedi(q.deposit); $("q-wa").href = "https://wa.me/?text=" + encodeURIComponent(quoteText());
  }
  const allowed = () => state.mode === "vendor" && access === "open";
  $("q-copy").addEventListener("click", async () => { if (allowed()) said("q-say", await copy(quoteText()) ? "Quote copied with the plan link." : "Copying is blocked here. Use WhatsApp instead."); });
  $("q-present").addEventListener("click", async () => { if (allowed()) { await sheet(quote()); $("present").showModal(); } });
  $("q-print").addEventListener("click", async () => { if (allowed()) { await sheet(quote()); printSheet(); } });

  /* ---------- start ---------- */
  /* The single redraw. State goes in once, both views come out. */
  function paintAll() { M = metrics(state); fillForm(); paintText(); drawPlan(); paintPicked(); refresh(); paintMode(); paintLinks(); syncUrl(); }
  autoLine = addLine({ name: "", price: 0 }); openTab(tabs[0]); view("aerial"); paintAll();
})();
