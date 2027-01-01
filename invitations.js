/* /invitations: unlock, my events, and the builder. The server checks approval on every call. */
(() => {
  "use strict";
  const { el, access, api, unlock, eventForm, day, clock, TEMPLATES } = Invite;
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
      const r = await api("invite/events", { method: "POST", body: data, owner: true }); location.href = "/invite-manage?e=" + encodeURIComponent(r.slug) + "&new=1";
    } });
    box.replaceChildren(el("div", { class: "iv-who" }, el("p", {}, el("strong", { text: j.vendor.business_name }), " is unlocked on this device until " + ends + "."), el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Lock", onclick: lock })),
      el("h3", { text: "My events" }), list, el("div", { class: "iv-block" }, el("h3", { text: "New invitation" }), form));
  }
  access.get() ? open() : start();
})();
