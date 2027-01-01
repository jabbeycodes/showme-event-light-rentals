/* Guest page: shows one invitation and takes the reply. No account, no tracking. */
(() => {
  "use strict";
  const { el, render, api, busy, field, fault, clearFaults, vendorSlug, day, clock, TEMPLATES, DESIGNS, DECLINE_REASONS, classFor, styleFor, openingCover, musicButton, countdownText } = Invite;
  const main = document.getElementById("main"), slug = new URLSearchParams(location.search).get("e") || "", KEY = "showme-rsvp:" + slug;
  let event = null, kept = null; // the reply made on this phone
  try { kept = JSON.parse(localStorage.getItem(KEY)); if (!kept || typeof kept.code !== "string") kept = null; } catch (_) {}
  const keep = (r) => { kept = r; try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (_) {} };

  function problem(title, text, retry) {
    main.replaceChildren(el("div", { class: "inv-wait" }, el("h1", { text: title }), el("p", { text }), retry ? el("button", { class: "inv-btn quiet", type: "button", text: "Try again", onclick: load }) : null));
  }
  function ticket(box, focus) {
    const yes = kept.status === "attending", people = 1 + (kept.plus_ones || 0), again = el("button", { class: "inv-btn quiet", type: "button", text: "Change my reply", onclick: () => form(box, true) });
    const body = el("div", { class: "inv-ticket", tabindex: "-1" }, el("h2", { text: "Thank you, " + kept.name }));
    if (yes) {
      const canvas = el("canvas", { role: "img", "aria-label": "QR check-in code " + kept.code });
      body.append(el("p", { text: people === 1 ? "You replied for 1 person." : "You replied for " + people + " people, including you." }), el("p", { text: "Show this code at the entrance:" }), canvas, el("p", { class: "inv-code", text: kept.code.slice(0, 4) + " " + kept.code.slice(4) }),
        el("p", { class: "inv-small", text: "Take a screenshot now. This phone also remembers it: open the same invitation link to see it again." }));
      try { drawQR(location.origin + "/invite-manage?e=" + encodeURIComponent(slug) + "&c=" + kept.code, canvas, 260); } catch (_) { canvas.remove(); }
    } else { body.append(el("p", { text: "We have told the host you cannot come." })); if (kept.decline_reason) body.append(el("p", { class: "inv-small", text: "Reason you gave: " + kept.decline_reason })); }
    if (event.rsvp_open) body.append(again);
    box.replaceChildren(body); if (focus) { body.focus({ preventScroll: true }); box.scrollIntoView({ block: "start" }); }
  }
  function form(box, edit) {
    const name = el("input", { autocomplete: "name", maxlength: 80, required: true }), phone = el("input", { type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 24 });
    const plus = el("select", {}, ...Array.from({ length: 4 }, (_, i) => el("option", { value: i, text: i === 0 ? "Just me (1 person)" : "Me and " + i + " more (" + (i + 1) + " people)" })));
    const note = el("input", { maxlength: 200, autocomplete: "off" }), trap = el("input", { name: "website", tabindex: "-1", autocomplete: "off" });
    const choice = (v, text) => el("label", { class: "inv-choice" }, el("input", { type: "radio", name: "attending", value: v, required: true }), el("span", { text }));
    const extra = el("div", { class: "field-set", hidden: true, style: "display:grid;gap:20px" }, field("plus_ones", "How many people are coming with you?", plus, "Up to 4 people in total, including you."), field("dietary_note", "Allergy or dietary note (optional)", note, "For example: no groundnuts, vegetarian."));
    const reasonText = el("input", { maxlength: 120, autocomplete: "off", placeholder: "Anything you want the host to know" });
    const reasonChoice = (v, text) => el("label", { class: "inv-choice" }, el("input", { type: "radio", name: "decline_reason_choice", value: v }), el("span", { text }));
    const declineExtra = el("div", { class: "field-set", hidden: true, style: "display:grid;gap:20px" },
      el("fieldset", { class: "inv-reasons" }, el("legend", { text: "Reason you cannot come (optional)" }), ...DECLINE_REASONS.map((r) => reasonChoice(r, r)), reasonChoice("", "Prefer not to say")),
      field("decline_reason", "Add a short note (optional)", reasonText));
    const send = el("button", { class: "inv-btn", type: "submit", text: edit ? "Save my reply" : "Send my reply" }), say = el("p", { role: "alert" });
    const f = el("form", { novalidate: true, "data-clarity-mask": "True" }, el("fieldset", {}, el("legend", { text: "Are you coming?" }), choice("yes", "Attending"), choice("no", "Cannot attend")),
      field("name", "Your full name", name, "First and last name, so the host can find you at the entrance."), field("phone", "Phone number (optional)", phone, "Helps the host find you on the guest list and send a reminder."), extra, declineExtra,
      el("label", { class: "inv-trap", "aria-hidden": "true" }, "Website", trap), send, say,
      el("p", { class: "inv-small" }, "Your reply goes to the host who runs this guest list. ", el("a", { href: "/privacy#invitations", text: "How we handle it" }), "."));
    const sync = () => { extra.hidden = f.elements.attending.value !== "yes"; declineExtra.hidden = f.elements.attending.value !== "no"; if (f.elements.attending.value) say.textContent = ""; };
    if (edit && kept) { name.value = kept.name || ""; phone.value = kept.phone || ""; plus.value = Math.min(3, kept.plus_ones || 0); note.value = kept.dietary_note || ""; f.elements.attending.value = kept.status === "attending" ? "yes" : "no";
      const saved = kept.decline_reason || "", split = saved.indexOf(": "), preset = split > 0 ? saved.slice(0, split) : saved;
      if (DECLINE_REASONS.includes(preset)) { f.elements.decline_reason_choice.value = preset; reasonText.value = split > 0 ? saved.slice(split + 2) : ""; }
      else if (saved) reasonText.value = saved; }
    sync(); f.addEventListener("change", sync);
    f.addEventListener("submit", (e) => { e.preventDefault(); clearFaults(f); say.textContent = ""; busy(send, "Sending", async () => {
      const a = f.elements.attending.value;
      if (!a) { say.textContent = "Please choose if you are coming."; f.querySelector("[name=attending]").focus(); return; }
      if (name.value.trim().split(/\s+/).filter((w) => /\p{L}/u.test(w)).length < 2) return fault(f, { field: "name", message: "Please add your full name, first and last name." }, say);
      try {
        const picked = f.elements.decline_reason_choice.value || "", extra2 = reasonText.value.trim();
        const decline_reason = a === "yes" ? "" : [picked, extra2].filter(Boolean).join(": ").slice(0, 160);
        const j = await api("invite/rsvp", { method: "POST", body: { e: slug, name: name.value, phone: phone.value, attending: a === "yes", plus_ones: a === "yes" ? Number(plus.value) : 0, dietary_note: note.value, decline_reason, website: trap.value, ...(edit && kept ? { code: kept.code } : {}) } });
        keep({ code: j.code, name: j.reply.name, status: j.reply.status, plus_ones: j.reply.plus_ones, dietary_note: note.value, decline_reason: j.reply.decline_reason || "", phone: phone.value }); ticket(box, true);
      } catch (x) { fault(f, x, say); }
    }); });
    box.replaceChildren(el("h2", { text: edit ? "Change your reply" : "Will you join us?" }), f);
    if (edit) box.scrollIntoView({ block: "start" });
  }
  async function load() {
    if (!slug) return problem("This link is not complete", "Open the full invitation link from your message again.");
    main.replaceChildren(el("div", { class: "inv-wait" }, el("p", { role: "status", text: "Opening your invitation" })));
    try { event = (await api("invite/event?e=" + encodeURIComponent(slug))).event; }
    catch (x) { return x.status === 404 ? problem("We could not find this invitation", "The link may be cut short, or the host may have removed it. Ask them to send it again.") : problem("The invitation did not open", x.message, true); }
    document.title = event.title + " | " + day(event.event_date, { day: "numeric", month: "long", year: "numeric" });
    if (event.sample) { const wanted = new URLSearchParams(location.search).get("d"), found = (DESIGNS[event.template] || []).find((d) => d.id === wanted); if (found) event = { ...event, design: found.id, ...found.colors }; }
    const box = el("div", { class: "inv-reply-in", id: "reply" }), reply = el("section", { class: "inv-reply " + classFor(event), style: styleFor(event), "aria-label": "Your reply" }, box);
    if (event.sample) box.append(el("h2", { text: "Will you join us?" }), el("p", { text: "Guests add their full name, choose attending or cannot attend, and say how many are coming with them, up to 4 people in total. No account. They get a check-in code to show at the entrance. Confirmations are turned off on this sample." }));
    else if (kept) ticket(box, false);
    else if (event.rsvp_open) form(box, false);
    else box.append(el("h2", { text: "Confirmations are closed" }), el("p", { text: "Please contact the host if you still need to tell them something." }));
    const foot = el("footer", { class: "inv-foot" }), v = event.vendor;
    if (v) foot.append(el("p", {}, "Invitation by ", v.directory ? el("a", { href: "/vendor?v=" + vendorSlug(v.name), text: v.name }) : el("strong", { text: v.name })));
    else if (event.host) foot.append(el("p", {}, "Hosted by ", el("strong", { text: event.host.name })));
    foot.append(el("p", {}, el("a", { href: "/invitations", text: "Made with ShowMe invitations" })));
    const music = musicButton(event);
    main.replaceChildren(...(event.sample ? [el("p", { class: "inv-sample" }, "Sample invitation. The people and places are not real. ", el("a", { href: "/invitations#builder", text: "Make your own" }))] : []), render(event), reply, foot);
    if (music) main.querySelector(".inv").append(el("div", { class: "inv-music-row" }, music));
    const tick = () => main.querySelectorAll("[data-countdown]").forEach((n) => { n.textContent = countdownText(event); });
    if (main.querySelector("[data-countdown]")) setInterval(tick, 1000);
    const cover = openingCover(event, (toReply) => { if (toReply) reply.scrollIntoView({ block: "start" }); });
    if (cover) document.body.append(cover);
  }
  load();
})();
