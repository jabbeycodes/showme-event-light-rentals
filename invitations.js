/* /invitations: unlock, my events, and the builder. The server checks approval on every call. */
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
    const list = j.events.length ? el("ul", { class: "iv-list" }, ...j.events.map((e) => el("li", {}, el("a", { href: "/invite-manage?e=" + encodeURIComponent(e.slug) },
      el("strong", { text: e.title }), el("small", { text: [TEMPLATES[e.template].name, day(e.event_date, { day: "numeric", month: "short", year: "numeric" }), clock(e.event_time)].join(", ") }),
      el("b", { text: e.headcount + (e.headcount === 1 ? " person confirmed" : " people confirmed") }))))) : el("p", { class: "page-intro", text: "No events yet. Fill the form below to make your first invitation." });
    const form = eventForm({ vendor: j.vendor, submit: "Create the invitation", onSave: async (data) => {
      const {_photo_file,_photo_remove,...clean}=data; const r = await api("invite/events", { method: "POST", body: clean, owner: true }); if(_photo_file) await api("invite/photo?e="+encodeURIComponent(r.slug),{method:"POST",body:_photo_file,owner:true,raw:true}); location.href = "/invite-manage?e=" + encodeURIComponent(r.slug) + "&new=1";
    } });
    box.replaceChildren(el("div", { class: "iv-who" }, el("p", {}, el("strong", { text: j.vendor.business_name }), " is unlocked on this device until " + ends + "."), el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Lock", onclick: lock })),
      el("h3", { text: "My events" }), list, el("div", { class: "iv-block" }, el("h3", { text: "New invitation" }), form));
  }

  /* Category gallery: click a category, see its four designs as live mini previews. */
  function gallery() {
    const box = document.getElementById("design-gallery"); if (!box) return;
    let cat = "wedding";
    const cats = el("div", { class: "iv-cats", role: "group", "aria-label": "Invitation category" });
    const grid = el("div", { class: "iv-design-gallery" });
    function useDesign(d) {
      try { localStorage.setItem("showme-invite-design", JSON.stringify({ template: cat, design: d.id, ...d.colors })); } catch (_) {}
      const form = document.querySelector(".iv-builder");
      if (form) {
        form.elements.template.value = cat;
        form.querySelector('input[name=template]:checked').dispatchEvent(new Event("change", { bubbles: true }));
        form.elements.design.value = d.id;
        form.querySelector('input[name=design]:checked').dispatchEvent(new Event("change", { bubbles: true }));
      }
      document.getElementById("builder").scrollIntoView({ block: "start" });
    }
    function draw() {
      cats.replaceChildren(...Object.entries(TEMPLATES).map(([k, t]) =>
        el("button", { class: "iv-cat" + (k === cat ? " is-on" : ""), type: "button", "aria-pressed": k === cat ? "true" : "false", text: t.name, onclick: () => { cat = k; draw(); } })));
      grid.replaceChildren(...DESIGNS[cat].map((d) => el("div", { class: "iv-design-card" }, mini(cat, d.id), el("strong", { text: d.name }),
        el("div", { class: "iv-design-acts" },
          el("a", { class: "btn btn-ghost btn-sm", href: "/invite?e=sample-" + cat + "&d=" + d.id, text: "Preview" }),
          el("button", { class: "btn btn-wa btn-sm", type: "button", text: "Use this design", onclick: () => useDesign(d) })))));
    }
    box.replaceChildren(cats, grid); draw();
  }
  gallery();
  access.get() ? open() : start();
})();
