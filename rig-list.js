// "Build your rig" on the home and rates pages: gear list, running total, saved list and WhatsApp message.
// The picture comes from rig.js (window.ShowmeRig360). If that file is missing, everything here still works without it.
// Prices are read from the HTML (data-price), never stored here.
(() => {
  const COLOURS = ["magenta", "amber", "violet", "blue", "white"];

  function builder(root) {
    const cv = root.querySelector("canvas"), engine = window.ShowmeRig360, idle = { set() {}, front() {}, pulse() {} };
    // the list, the total and the WhatsApp message work with or without the picture
    let stage = idle;
    try { if (engine) stage = engine.mount(root); } catch (e) { stage = idle; }
    const CAP = engine ? engine.caps : {}, noPicture = () => { stage = idle; root.classList.add("no-picture"); };
    if (stage === idle) noPicture();
    const rows = [...root.querySelectorAll("[data-item]")];
    const qty = {}, info = {};
    rows.forEach((r) => {
      const k = r.dataset.item;
      qty[k] = 0;
      info[k] = { name: r.dataset.name, price: r.dataset.price ? +r.dataset.price : null, each: r.hasAttribute("data-each"), row: r };
    });
    const MAX = 100; // a sensible form limit, not a stock figure
    let colour = "magenta", shown = {};
    const PRESETS = {
      party: { par: 4, tstand: 2, mirror: 1, fog: 1 },
      wedding: { par: 8, beam: 2, dmx: 1, mirror: 1, fog: 1 },
      church: { par: 6, beam: 2, dmx: 1, smoke: 1, strobe: 1 },
      grandwedding: { par: 12, beam: 4, cob: 2, mirror: 1, fog: 2, dmx: 1, truss: 1 },
      concert: { par: 12, beam: 6, cob: 2, strobe: 4, fog: 2, dmx: 1, truss: 1 },
      corporate: { par: 8, beam: 2, cob: 4, dmx: 1, screen: 1 },
      birthday: { par: 6, beam: 2, tstand: 2, mirror: 1, fog: 1, strobe: 2 },
      djparty: { par: 8, beam: 4, strobe: 4, fog: 2, mirror: 1, dmx: 1 },
      funeral: { par: 6, cob: 2, dmx: 1 },
    };

    /* The page opens on an example. It only becomes the visitor's list once they change or pick something. */
    let own = false;
    const presetNow = () => Object.keys(PRESETS).find((p) => Object.keys(qty).every((k) => qty[k] === (PRESETS[p][k] || 0)));
    const presetName = (p) => root.querySelector(`[data-preset="${p}"]`).textContent.trim();
    const load = () => {
      const saved = window.showmeList.get();
      own = !!saved;
      if (saved && COLOURS.includes(saved.colour)) { colour = saved.colour; root.querySelector(`[name="wash"][value="${colour}"]`).checked = true; }
      Object.keys(qty).forEach((k) => (qty[k] = saved ? Math.min(MAX, +saved.qty[k] || 0) : PRESETS.wedding[k] || 0));
    };

    /* ---------- controls ---------- */
    const total = root.querySelector("[data-total]"), note = root.querySelector("[data-note]"), sumLabel = root.querySelector("[data-label]"), send = root.querySelector("[data-send]");
    const cedi = (n) => "GH₵" + n.toLocaleString("en-GB");
    const label = (n) => (n === 1 ? "" : " x " + n);

    function sync(changed) {
      let sum = 0; const lines = []; let quoted = false;
      rows.forEach((r) => {
        const k = r.dataset.item, n = qty[k], i = info[k];
        r.classList.toggle("is-on", n > 0);
        const out = r.querySelector("[data-count]"); if (out) out.textContent = n;
        const dec = r.querySelector("[data-dec]"); if (dec) dec.disabled = n === 0;
        const inc = r.querySelector("[data-inc]"); if (inc) inc.disabled = n >= MAX;
        const sw = r.querySelector("input[type=checkbox]"); if (sw) sw.checked = n > 0;
        const sub = r.querySelector(".rig-price"); if (i.each && sub) { i.rate = i.rate || sub.textContent; sub.textContent = i.rate; if (n > 1) { const b = document.createElement("b"); b.textContent = " " + cedi(i.price * n); sub.append(b); } }
        if (!n) return;
        if (i.price === null) quoted = true; else sum += i.price * n;
        lines.push("- " + i.name + label(n) + (k === "par" ? " (" + colour + " wash)" : ""));
      });
      total.textContent = cedi(sum);
      if (quoted) { const s = document.createElement("small"); s.textContent = " + screen"; total.append(s); }
      const preset = presetNow();
      sumLabel.textContent = preset ? "Example setup" : "Your list";
      const beamsNoHaze = qty.beam > 0 && !qty.fog && !qty.smoke;
      const over = own && Object.keys(CAP).some((k) => qty[k] > CAP[k]);
      note.textContent = !lines.length ? "The stage is dark. Add a light to start."
        : !own ? "This is an example. Change it to fit your event. Delivery and setup are quoted on WhatsApp."
        : over ? "The preview is full, so it stops adding lights. Your list and total still count every one. Delivery and setup are quoted on WhatsApp."
        : beamsNoHaze ? "Add fog or smoke and the beams show up in the air. Delivery and setup are quoted on WhatsApp."
        : quoted ? "Gear per event. The LED screen is priced by size, so we quote it with delivery and setup."
        : "Gear per event. Delivery and setup are quoted on WhatsApp.";
      const list = { qty: { ...qty }, colour, lines, total: total.textContent, preset: preset ? presetName(preset) : "" };
      send.href = window.showmeList.href(list);
      if (own) window.showmeList.set(list);
      cards.forEach((c) => c());
      cv.setAttribute("aria-label", lines.length ? "Stage preview with " + lines.map((l) => l.slice(2)).join(", ") + "." : "Stage preview, all lights off.");
      if ((changed === "strobe" || changed === "wall") && qty[changed]) stage.pulse();
      root.querySelectorAll("[data-preset]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.preset === preset));
      });
      const step = Object.keys(qty).reduce((n, k) => n + Math.abs(qty[k] - (shown[k] || 0)), 0); // one light more or less, or a whole new setup?
      try { stage.set(qty, { look: colour, soft: step < 3 }); } catch (e) { noPicture(); }
      shown = { ...qty };
    }
    addEventListener("showme:plan", () => sync());
    addEventListener("showme:list", () => { load(); sync(); });

    /* Gear cards add to this same list. Without JS they keep their own WhatsApp link. */
    const cards = [...document.querySelectorAll("[data-gear]")].map((card) => {
      const k = card.dataset.gear, i = info[k], link = card.querySelector(".text-link"), box = document.createElement("div");
      box.className = "gear-add";
      box.innerHTML = '<button class="btn btn-ghost btn-sm" type="button">Add to my list</button><span class="stepper" hidden><button class="step-btn" type="button">−</button><output aria-live="polite"></output><button class="step-btn" type="button">+</button></span>';
      const [add, dec, inc] = box.querySelectorAll("button"), steps = box.querySelector(".stepper"), out = box.querySelector("output");
      add.setAttribute("aria-label", "Add " + i.name + " to my list");
      dec.setAttribute("aria-label", "Remove one " + i.name); inc.setAttribute("aria-label", "Add one " + i.name);
      if (!i.each) { inc.remove(); steps.classList.add("is-single"); dec.textContent = "Remove"; dec.className = "btn btn-ghost btn-sm"; dec.setAttribute("aria-label", "Remove " + i.name + " from my list"); }
      const change = (n) => {
        if (!own) { Object.keys(qty).forEach((q) => (qty[q] = 0)); own = true; } // drop the example, start their list
        qty[k] = Math.max(0, Math.min(i.each ? MAX : 1, qty[k] + n)); sync();
        if (n > 0 && qty[k] === 1) (i.each ? inc : dec).focus({ preventScroll: true });
        if (!qty[k]) add.focus({ preventScroll: true });
      };
      add.addEventListener("click", () => change(1)); inc.addEventListener("click", () => change(1)); dec.addEventListener("click", () => change(-1));
      link.replaceWith(box);
      return () => { const n = own ? qty[k] : 0; add.hidden = n > 0; steps.hidden = !n; inc.disabled = n >= MAX; out.textContent = i.each ? n : "In your list"; };
    });

    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b || b.dataset.view) return; // looking around never touches the list
      const r = b.closest("[data-item]"); stage.front();
      own = true;
      if (r && b.hasAttribute("data-inc")) { qty[r.dataset.item] = Math.min(MAX, qty[r.dataset.item] + 1); sync(r.dataset.item); }
      if (r && b.hasAttribute("data-dec")) { qty[r.dataset.item] = Math.max(0, qty[r.dataset.item] - 1); sync(); }
      if (b.dataset.preset) { Object.keys(qty).forEach((k) => (qty[k] = PRESETS[b.dataset.preset][k] || 0)); sync(); }
      if (b.hasAttribute("data-clear")) { Object.keys(qty).forEach((k) => (qty[k] = 0)); sync(); }
    });
    root.addEventListener("change", (e) => {
      const t = e.target;
      own = true; stage.front();
      if (t.name === "wash") { colour = t.value; sync(); return; }
      const r = t.closest("[data-item]");
      if (r && t.type === "checkbox") { qty[r.dataset.item] = t.checked ? 1 : 0; sync(r.dataset.item); }
    });

    load();
    sync();
  }

  const root = document.querySelector("[data-rig]");
  if (root) builder(root);
})();
