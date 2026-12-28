// ShowMe planning tools: wedding budget, lighting package estimator, checklist.
(() => {
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const money = (n) => "GH₵" + Math.round(Number(n) || 0).toLocaleString("en-GH");
  const num = (el) => Math.max(0, Number(el?.value) || 0);
  const track = (name, detail = {}) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...detail });
    try { window.clarity && window.clarity("event", name); } catch (e) {}
  };
  const wa = (text) => "https://wa.me/233542087876?text=" + encodeURIComponent(text);

  /* Wedding budget calculator */
  const budget = $("[data-wedding-budget]");
  if (budget) {
    const fields = $$("[data-budget-field]", budget);
    const presets = {
      intimate: { guests: 80, venue: 8000, catering: 180, drinks: 4000, decor: 6000, media: 6000, attire: 8000, music: 3500, traditional: 15000, rings: 2000, logistics: 2500, lighting: 3000, contingency: 10 },
      classic: { guests: 150, venue: 15000, catering: 250, drinks: 8000, decor: 12000, media: 12000, attire: 15000, music: 6000, traditional: 20000, rings: 3000, logistics: 4000, lighting: 4200, contingency: 10 },
      premium: { guests: 250, venue: 35000, catering: 350, drinks: 18000, decor: 30000, media: 25000, attire: 35000, music: 12000, traditional: 30000, rings: 6000, logistics: 7000, lighting: 6500, contingency: 12 },
    };
    const render = () => {
      const v = Object.fromEntries(fields.map((f) => [f.dataset.budgetField, num(f)]));
      const cateringTotal = v.guests * v.catering;
      const subtotal = v.venue + cateringTotal + v.drinks + v.decor + v.media + v.attire + v.music + v.traditional + v.rings + v.logistics + v.lighting;
      const contingency = subtotal * (v.contingency / 100);
      const total = subtotal + contingency;
      $("[data-budget-total]", budget).textContent = money(total);
      $("[data-budget-per-guest]", budget).textContent = v.guests ? money(total / v.guests) : "—";
      $("[data-budget-catering-total]", budget).textContent = money(cateringTotal);
      $("[data-budget-contingency-total]", budget).textContent = money(contingency);
      $("[data-budget-lighting-share]", budget).textContent = total ? (v.lighting / total * 100).toFixed(1) + "%" : "—";
      $("[data-budget-deposit]", budget).textContent = money(v.lighting / 2);
      const link = $("[data-budget-whatsapp]", budget);
      link.href = wa(`Hello ShowMe Event Light Rentals, I used your Ghana wedding budget calculator.\nGuests: ${v.guests}\nEstimated total wedding budget: ${money(total)}\nLighting allowance: ${money(v.lighting)}\nEvent date: \nVenue: \nPlease recommend the right lighting package. Ref: wedding-budget-calculator`);
    };
    fields.forEach((f) => f.addEventListener("input", render));
    $$("[data-budget-preset]", budget).forEach((b) => b.addEventListener("click", () => {
      const p = presets[b.dataset.budgetPreset];
      fields.forEach((f) => { if (p[f.dataset.budgetField] !== undefined) f.value = p[f.dataset.budgetField]; });
      $$("[data-budget-preset]", budget).forEach((x) => x.classList.toggle("is-active", x === b));
      render(); track("wedding_budget_preset", { preset: b.dataset.budgetPreset });
    }));
    $("[data-budget-whatsapp]", budget).addEventListener("click", () => track("wedding_budget_whatsapp_click"));
    render();
  }

  /* Lighting package estimator */
  const estimator = $("[data-lighting-estimator]");
  if (estimator) {
    const packages = {
      wedding: [
        ["Essential", 2000, 2150, "6 PAR, 2 moving heads, 2 strobes, fog and 1 stand"],
        ["Classic", 3000, 3250, "10 PAR, 4 moving heads, 2 COB, 2 strobes, fog, mirror ball and 2 stands"],
        ["Signature", 4200, 4450, "12 PAR, 6 moving heads, 2 COB, 2 fireworks fountains, 4 strobes, fog, mirror ball and 2 stands"],
        ["Luxury", 6500, 7000, "16 PAR, 8 moving heads, 4 COB, 4 fireworks fountains, 6 strobes, 2 fog, mirror ball, 2 stands and 8m truss"],
        ["Grand Luxury", 8000, 8400, "20 PAR, 10 moving heads, 4 COB, 4 fireworks fountains, 10 strobes, 2 fog, mirror ball, 4 stands and 8m truss"],
      ],
      church: [
        ["Worship", 2200, 2400, "8 PAR, 2 moving heads, 2 COB and 2 stands"],
        ["Revival", 3200, 3450, "12 PAR, 4 moving heads, 4 COB, fog and 2 stands"],
        ["Convention", 5300, 5650, "16 PAR, 6 moving heads, 4 COB, 4 strobes, fog, 2 stands and 8m truss"],
        ["Gospel Concert", 7000, 7600, "20 PAR, 10 moving heads, 4 COB, 8 strobes, 2 fog, 4 stands and 8m truss"],
      ],
      corporate: [
        ["Business", 1800, 2000, "8 PAR, 2 COB and 2 stands"],
        ["Executive", 2800, 2900, "12 PAR, 2 moving heads, 4 COB and 2 stands"],
        ["Prestige", 4500, 4700, "16 PAR, 4 moving heads, 4 COB, 2 stands and 8m truss"],
        ["Gala", 6800, 7150, "20 PAR, 8 moving heads, 4 COB, 4 strobes, 4 fireworks fountains, fog, 4 stands and 8m truss"],
      ],
      concert: [
        ["Live", 3200, 3450, "8 PAR, 4 moving heads, 2 COB, 4 strobes, fog and 2 stands"],
        ["Pro Stage", 5500, 5800, "12 PAR, 6 moving heads, 4 COB, 6 strobes, 2 fog, 2 stands and 8m truss"],
        ["Headliner", 6800, 7000, "16 PAR, 8 moving heads, 4 COB, 8 strobes, 2 fireworks fountains, 2 fog, 2 stands and 8m truss"],
        ["Festival", 8000, 8400, "20 PAR, 10 moving heads, 4 COB, 10 strobes, 4 fireworks fountains, 2 fog, 4 stands and 8m truss"],
      ],
      funeral: [
        ["Tribute", 1800, 2000, "8 PAR, 2 COB and 2 stands"],
        ["Remembrance", 2700, 2900, "12 PAR, 2 moving heads, 4 COB and 2 stands"],
        ["Celebration of Life", 4800, 5100, "20 PAR, 4 moving heads, 4 COB, 4 stands and 8m truss"],
      ],
    };
    const labels = { wedding: "Wedding & Party", church: "Church & Gospel", corporate: "Corporate & Conferences", concert: "Concerts & Festivals", funeral: "Funerals & Memorials" };
    const get = (name) => $(`[data-estimator="${name}"]`, estimator);
    const render = () => {
      const category = get("category").value;
      const guests = num(get("guests"));
      const setting = get("setting").value;
      const impact = get("impact").value;
      const hours = num(get("hours"));
      const pyro = Math.min(20, num(get("pyro")));
      const screen = get("screen").checked;
      const list = packages[category];
      let index = guests <= 80 ? 0 : guests <= 150 ? 1 : guests <= 250 ? 2 : guests <= 400 ? 3 : list.length - 1;
      if (impact === "grand") index += 1;
      if (impact === "simple") index -= 1;
      if (setting === "outdoor" && guests > 150) index += 1;
      index = Math.max(0, Math.min(list.length - 1, index));
      const [name, price, value, contents] = list[index];
      const pyroTotal = pyro * 150;
      const knownTotal = price + pyroTotal;
      $("[data-estimate-name]", estimator).textContent = `${labels[category]} — ${name}`;
      $("[data-estimate-contents]", estimator).textContent = contents + ", DMX controller and complete cabling.";
      $("[data-estimate-price]", estimator).textContent = money(knownTotal) + (screen || hours > 6 ? " + custom items" : "");
      $("[data-estimate-value]", estimator).textContent = `Total value ${money(value + pyroTotal)} · You save ${money(value - price)}`;
      $("[data-estimate-deposit]", estimator).textContent = money(knownTotal / 2);
      $("[data-estimate-balance]", estimator).textContent = money(knownTotal / 2);
      const notes = [];
      if (pyro) notes.push(`${pyro} extra fireworks fountain firing${pyro > 1 ? "s" : ""} at GH₵150 each. Hot pyro cartridges, technician-fired only, venue permission and safety distance required.`);
      if (screen) notes.push("LED screen is priced by size and added after we confirm the screen dimensions and content source.");
      if (hours > 6) notes.push("Packages include up to 6 hours of operation. Extra hours are quoted with the date and venue.");
      if (setting === "outdoor") notes.push("Outdoor setups need a power, weather, cable-route and load-in check before the final quote.");
      $("[data-estimate-notes]", estimator).textContent = notes.join(" ") || "Free setup and dismantling, transportation within the agreed service area, onsite technician, programming and cabling included.";
      const area = get("area").value;
      $("[data-estimate-whatsapp]", estimator).href = wa(`Hello ShowMe Event Light Rentals, I used your lighting cost calculator.\nRecommended package: ${labels[category]} — ${name} (${money(price)})\nGuests: ${guests}\nSetting: ${setting}\nArea: ${area}\nOperating hours: ${hours}\nExtra fireworks fountain firings: ${pyro}\nLED screen: ${screen ? "yes, please quote by size" : "no"}\nKnown total: ${money(knownTotal)}${screen || hours > 6 ? " plus custom items" : ""}\nEvent date: \nVenue: \nPlease confirm availability and the final quote. Ref: lighting-cost-calculator`);
      track("lighting_estimate_view", { category, package: name, value: knownTotal });
    };
    $$("input, select", estimator).forEach((el) => el.addEventListener("input", render));
    $("[data-estimate-whatsapp]", estimator).addEventListener("click", () => track("lighting_estimate_whatsapp_click"));
    render();
  }

  /* Wedding checklist */
  const checklist = $("[data-checklist]");
  if (checklist) {
    const boxes = $$('input[type="checkbox"]', checklist);
    const key = "showme-wedding-checklist-v1";
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) {}
    const render = () => {
      const done = boxes.filter((b) => b.checked).length;
      const pct = boxes.length ? Math.round(done / boxes.length * 100) : 0;
      $("[data-checklist-progress]", checklist).textContent = `${done} of ${boxes.length} done · ${pct}%`;
      $("[data-checklist-bar]", checklist).style.width = pct + "%";
      boxes.forEach((b) => b.closest("li")?.classList.toggle("is-done", b.checked));
    };
    boxes.forEach((b) => {
      b.checked = !!saved[b.value];
      b.addEventListener("change", () => {
        saved[b.value] = b.checked;
        try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {}
        render(); track("wedding_checklist_update", { item: b.value, checked: b.checked });
      });
    });
    $("[data-checklist-print]", checklist)?.addEventListener("click", () => { track("wedding_checklist_print"); window.print(); });
    $("[data-checklist-reset]", checklist)?.addEventListener("click", () => {
      boxes.forEach((b) => { b.checked = false; }); saved = {};
      try { localStorage.removeItem(key); } catch (e) {}
      render();
    });
    render();
  }
})();
