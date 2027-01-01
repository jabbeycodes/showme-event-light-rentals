/* /invitations: unlock, my events, and the builder. The server checks who you are on every call. */
(() => {
  "use strict";
  const { el, access, api, unlock, eventForm, day, clock, TEMPLATES, DESIGNS, mini } = Invite;
  const box = document.getElementById("tool");
  const lock = () => { access.set(""); start("Locked on this device."); };
  function start(note) { box.replaceChildren(); unlock(box, open, note); }
  async function open() {
    let j;
    try { j = await api("invite/events", { owner: true }); }
    catch (x) {
      if (x.status === 401) { access.set(""); return start("Your access ran out. Ask for a new code to continue."); }
      const wait = x.status === 403;
      return box.replaceChildren(el("h3", { text: wait ? "Your application is still in review" : "Your events did not load" }), el("p", { class: "page-intro", text: x.message }),
        el("div", { class: "cta-row" }, wait ? el("a", { class: "btn btn-wa", href: "/invite?e=sample-wedding", text: "See the live sample" }) : el("button", { class: "btn btn-wa", type: "button", text: "Try again", onclick: open }), el("button", { class: "btn btn-ghost", type: "button", text: "Lock", onclick: lock })));
    }
    const ends = new Date(access.ends()).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    const list = j.events.length ? el("ul", { class: "iv-list iv-my-list" }, ...j.events.map((e) => el("li", { class: "iv-my-card" },
      el("div", { class: "iv-my-main" }, el("strong", { text: e.title }),
        el("small", { text: [TEMPLATES[e.template].name, day(e.event_date, { day: "numeric", month: "short", year: "numeric" }), clock(e.event_time)].join(", ") }),
        el("b", { text: e.headcount + (e.headcount === 1 ? " person confirmed" : " people confirmed") })),
      el("div", { class: "iv-my-acts" },
        el("a", { class: "btn btn-wa btn-sm", href: "/invite-manage?e=" + encodeURIComponent(e.slug), text: "Track guests" }),
        el("a", { class: "btn btn-ghost btn-sm", href: "/invite?e=" + encodeURIComponent(e.slug), text: "View invitation" }))))) :
      el("div", { class: "iv-empty", role: "status" }, el("strong", { text: "No invitations yet." }),
        el("p", { text: "Make your first invitation below. After you share it, come back to My invitations / Track guests to watch replies, headcount, tables and check-ins." }),
        el("a", { class: "btn btn-wa btn-sm", href: "#new-invitation", text: "Make an invitation" }));
    const form = eventForm({ vendor: j.vendor, owner: j.owner, submit: "Create the invitation", onSave: async (data) => {
      const {_photo_file,_photo_remove,...clean}=data; const r = await api("invite/events", { method: "POST", body: clean, owner: true }); if(_photo_file) await api("invite/photo?e="+encodeURIComponent(r.slug),{method:"POST",body:_photo_file,owner:true,raw:true}); location.href = "/invite-manage?e=" + encodeURIComponent(r.slug) + "&new=1";
    } });
    box.replaceChildren(el("div", { class: "iv-who" }, el("p", {}, el("strong", { text: (j.owner && j.owner.name) || (j.vendor && j.vendor.business_name) || "Your account" }), " is unlocked on this device until " + ends + "."), el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Lock", onclick: lock })),
      el("div", { class: "iv-track-head", id: "track-guests" }, el("h3", { text: "My invitations" }), el("p", { class: "hint", text: "Tap Track guests on any invitation to see confirmed headcount, attending and declined replies, pending guests, tables and QR check-in." })), list, el("div", { class: "iv-block", id: "new-invitation" }, el("h3", { text: "New invitation" }), form));
  }

  /* Template gallery: All 80 by default, compact one-line category and style filters plus search. */
  function gallery() {
    const box = document.getElementById("design-gallery"); if (!box) return;
    const stylesOf = (d) => {
      const n = d.name.toLowerCase(), p = d.pattern, s = [];
      if (/afro|kente|ankara|adinkra|mudcloth|blessing|outdooring|palm|chevron|hosanna/.test(n) || ["kente", "adinkra", "mudcloth", "dots", "sunburst", "palm", "chevron"].includes(p)) s.push("Afro");
      if (/gold|luxe|luxury|noir|royal|heritage|glory|deco|starlight|gala|star/.test(n) || ["deco", "stars"].includes(p)) s.push("Luxury");
      if (/floral|botanical|harvest|fiesta|rose|blush/.test(n) || p === "floral") s.push("Floral");
      if (/modern|clean|grid|mono|neon|night|pop|beat|accent|magenta|wave|convention|sky/.test(n) || ["grid", "sunburst", "waves"].includes(p)) s.push("Modern");
      if (/classic|ivory|lace|white|frame|arch|thanksgiving|remembrance|tribute|earth|pastel|confetti|blush|emerald|purple|teal|crimson|ash|black|sage|dove|river|welcome/.test(n) || ["lace", "diamond", "plain"].includes(p)) s.push("Classic");
      return s.length ? s : ["Classic"];
    };
    const all = Object.entries(DESIGNS).flatMap(([cat, list]) => list.map((d) => ({ cat, d, styles: stylesOf(d) })));
    let cat = "all", style = "all", query = "";
    const search = el("input", { class: "iv-design-search", type: "search", inputmode: "search", placeholder: "Search designs, Afro, gold, floral", "aria-label": "Search invitation designs" });
    const cats = el("div", { class: "iv-cats", role: "group", "aria-label": "Invitation category" });
    const styles = el("div", { class: "iv-cats iv-styles", role: "group", "aria-label": "Design style" });
    const count = el("p", { class: "iv-design-count", role: "status" });
    const grid = el("div", { class: "iv-design-gallery" });
    function useDesign(item) {
      const { cat: designCat, d } = item;
      try { localStorage.setItem("showme-invite-design", JSON.stringify({ template: designCat, design: d.id, ...d.colors })); } catch (_) {}
      const form = document.querySelector(".iv-builder");
      if (form) {
        form.elements.template.value = designCat;
        form.querySelector('input[name=template]:checked').dispatchEvent(new Event("change", { bubbles: true }));
        form.elements.design.value = d.id;
        form.querySelector('input[name=design]:checked').dispatchEvent(new Event("change", { bubbles: true }));
      }
      document.getElementById("my-invitations").scrollIntoView({ block: "start" });
    }
    const chip = (label, on, pick) => el("button", { class: "iv-cat" + (on ? " is-on" : ""), type: "button", "aria-pressed": on ? "true" : "false", text: label, onclick: pick });
    function draw() {
      cats.replaceChildren(chip("All", cat === "all", () => { cat = "all"; draw(); }),
        ...Object.entries(TEMPLATES).map(([k, t]) => chip(t.name, k === cat, () => { cat = k; draw(); })));
      styles.replaceChildren(chip("All styles", style === "all", () => { style = "all"; draw(); }),
        ...["Afro", "Luxury", "Floral", "Modern", "Classic"].map((s) => chip(s, s === style, () => { style = s; draw(); })));
      const q = query.trim().toLowerCase();
      const shown = all.filter((item) => (cat === "all" || item.cat === cat) && (style === "all" || item.styles.includes(style)) &&
        (!q || [item.d.name, TEMPLATES[item.cat].name, item.d.pattern, ...item.styles].join(" ").toLowerCase().includes(q)));
      count.textContent = shown.length + (shown.length === 1 ? " design" : " designs");
      grid.replaceChildren(...(shown.length ? shown.map((item) => el("div", { class: "iv-design-card" }, mini(item.cat, item.d.id),
        el("strong", { text: item.d.name }), el("small", { class: "iv-design-meta", text: TEMPLATES[item.cat].name + " · " + item.styles.join(" · ") }),
        el("div", { class: "iv-design-acts" },
          el("a", { class: "btn btn-ghost btn-sm", href: "/invite?e=sample-" + item.cat + "&d=" + item.d.id, text: "Preview" }),
          el("button", { class: "btn btn-wa btn-sm", type: "button", text: "Use this design", onclick: () => useDesign(item) }))))
        : [el("p", { class: "iv-design-empty" }, "No design matches. ", el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Clear filters", onclick: () => { cat = "all"; style = "all"; query = ""; search.value = ""; draw(); } }))]));
    }
    search.addEventListener("input", () => { query = search.value; draw(); });
    box.replaceChildren(el("div", { class: "iv-design-tools" }, search, cats, styles, count), grid); draw();
  }
  gallery();
  access.get() ? open() : start();
})();
