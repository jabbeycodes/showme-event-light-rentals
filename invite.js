/* Guest page: shows one invitation and takes the reply. No account, no tracking. */
(() => {
  "use strict";
  const { el, render, api, busy, field, fault, clearFaults, vendorSlug, day, clock, TEMPLATES, DESIGNS, DECLINE_REASONS, classFor, styleFor, openingCover, musicButton, countdownText, customOf } = Invite;
  const main = document.getElementById("main"), params = new URLSearchParams(location.search), slug = params.get("e") || "", guestToken = params.get("g") || "", KEY = "showme-rsvp:" + slug;
  let event = null, kept = null, replyForm = null, replyBox = null; // kept: the reply made on this phone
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
    replyForm = null;
    box.replaceChildren(body); if (focus) { body.focus({ preventScroll: true }); box.scrollIntoView({ block: "start" }); }
  }
  function form(box, edit, preset, demo) {
    const name = el("input", { autocomplete: "name", maxlength: 80, required: true }), phone = el("input", { type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 24 });
    const plus = el("select", {}, ...Array.from({ length: 4 }, (_, i) => el("option", { value: i, text: i === 0 ? "Just me (1 person)" : "Me and " + i + " more (" + (i + 1) + " people)" })));
    const note = el("input", { maxlength: 200, autocomplete: "off" }), trap = el("input", { name: "website", tabindex: "-1", autocomplete: "off" });
    const email = el("input", { type: "email", inputmode: "email", autocomplete: "email", maxlength: 160 });
    const accessNote = el("input", { maxlength: 200, autocomplete: "off", placeholder: "Step-free entry, sign language, large print" });
    const cu = customOf(event);
    const partChecks = cu.parts.map((part, i) => { const input = el("input", { type: "checkbox", name: "part_" + i }); input.checked = true;
      return el("label", { class: "inv-choice" }, input, el("span", { text: part.name + (part.date ? ", " + day(part.date) : "") })); });
    const choice = (v, text) => el("label", { class: "inv-choice" }, el("input", { type: "radio", name: "attending", value: v, required: true }), el("span", { text }));
    const extra = el("div", { class: "field-set", hidden: true, style: "display:grid;gap:20px" }, field("plus_ones", "How many people are coming with you?", plus, "Up to 4 people in total, including you."),
      partChecks.length ? el("fieldset", { class: "inv-reasons" }, el("legend", { text: "Which parts will you attend?" }), ...partChecks) : null,
      field("dietary_note", "Allergy or dietary note (optional)", note, "For example: no groundnuts, vegetarian."),
      field("access_note", "Access needs (optional)", accessNote, "Tell the host anything that helps you take part."));
    const reasonText = el("input", { maxlength: 120, autocomplete: "off", placeholder: "Anything you want the host to know" });
    const reasonChoice = (v, text) => el("label", { class: "inv-choice" }, el("input", { type: "radio", name: "decline_reason_choice", value: v }), el("span", { text }));
    const declineExtra = el("div", { class: "field-set", hidden: true, style: "display:grid;gap:20px" },
      el("fieldset", { class: "inv-reasons" }, el("legend", { text: "Reason you cannot come (optional)" }), ...DECLINE_REASONS.map((r) => reasonChoice(r, r)), reasonChoice("", "Prefer not to say")),
      field("decline_reason", "Add a short note (optional)", reasonText));
    const send = el("button", { class: "inv-btn", type: "submit", disabled: !!demo, text: demo ? "Sample only, replies are off" : edit ? "Save my reply" : "Send my reply" }), say = el("p", { role: "alert" });
    const f = el("form", { novalidate: true, "data-clarity-mask": "True" }, el("fieldset", {}, el("legend", { text: "Are you coming?" }), choice("yes", "Attending"), choice("no", "Cannot attend")),
      field("name", "Your full name", name, "First and last name, so the host can find you at the entrance."), field("phone", "Phone number (optional)", phone, "Helps the host find you on the guest list and send a reminder."),
      field("email", "Email for your confirmation (optional)", email, "We email your reply and check-in code. Nothing else."), extra, declineExtra,
      el("label", { class: "inv-trap", "aria-hidden": "true" }, "Website", trap), send, say,
      el("p", { class: "inv-small" }, "Your reply goes to the host who runs this guest list. ", el("a", { href: "/privacy#invitations", text: "How we handle it" }), "."));
    const sync = () => { extra.hidden = f.elements.attending.value !== "yes"; declineExtra.hidden = f.elements.attending.value !== "no"; if (f.elements.attending.value) say.textContent = ""; };
    if (!edit && event.guest) { name.value = event.guest.name || ""; if (event.guest.status === "attending" || event.guest.status === "declined") { f.elements.attending.value = event.guest.status === "attending" ? "yes" : "no"; plus.value = Math.min(3, event.guest.plus_ones || 0); }
      partChecks.forEach((label, i) => { const input = label.querySelector("input"); if (event.guest.parts && typeof event.guest.parts[i] === "boolean") input.checked = event.guest.parts[i]; }); }
    if (edit && kept) { name.value = kept.name || ""; phone.value = kept.phone || ""; email.value = kept.email || ""; plus.value = Math.min(3, kept.plus_ones || 0); note.value = kept.dietary_note || ""; accessNote.value = kept.access_note || ""; f.elements.attending.value = kept.status === "attending" ? "yes" : "no";
      const saved = kept.decline_reason || "", split = saved.indexOf(": "), preset = split > 0 ? saved.slice(0, split) : saved;
      if (DECLINE_REASONS.includes(preset)) { f.elements.decline_reason_choice.value = preset; reasonText.value = split > 0 ? saved.slice(split + 2) : ""; }
      else if (saved) reasonText.value = saved; }
    if (preset === "yes" || preset === "no") f.elements.attending.value = preset;
    sync(); f.addEventListener("change", sync); replyForm = f;
    f.addEventListener("submit", (e) => { e.preventDefault(); if (demo) { say.textContent = "This is a sample, so no reply was sent. Make your own invitation to take real replies."; return; } clearFaults(f); say.textContent = ""; busy(send, "Sending", async () => {
      const a = f.elements.attending.value;
      if (!a) { say.textContent = "Please choose if you are coming."; f.querySelector("[name=attending]").focus(); return; }
      if (name.value.trim().split(/\s+/).filter((w) => /\p{L}/u.test(w)).length < 2) return fault(f, { field: "name", message: "Please add your full name, first and last name." }, say);
      try {
        const picked = f.elements.decline_reason_choice.value || "", extra2 = reasonText.value.trim();
        const decline_reason = a === "yes" ? "" : [picked, extra2].filter(Boolean).join(": ").slice(0, 160);
        const parts = {}; partChecks.forEach((label, i) => { parts[i] = label.querySelector("input").checked; });
        const j = await api("invite/rsvp", { method: "POST", body: { e: slug, g: guestToken, name: name.value, phone: phone.value, email: email.value, attending: a === "yes", plus_ones: a === "yes" ? Number(plus.value) : 0, dietary_note: note.value, access_note: accessNote.value, parts, decline_reason, website: trap.value, ...(edit && kept ? { code: kept.code } : {}) } });
        keep({ code: j.code, name: j.reply.name, status: j.reply.status, plus_ones: j.reply.plus_ones, dietary_note: note.value, access_note: accessNote.value, decline_reason: j.reply.decline_reason || "", phone: phone.value, email: email.value }); ticket(box, true);
      } catch (x) { fault(f, x, say); }
    }); });
    box.replaceChildren(el("h2", { text: edit ? "Change your reply" : "Will you join us?" }),
      demo ? el("p", { class: "inv-demo-note", text: "Sample invitation. Try Attending or Cannot attend below to see how guests reply with their full name and party size, up to 4 people in total. Replies are turned off here, so nothing is sent." }) : null, f);
    if (edit) box.scrollIntoView({ block: "start" });
  }
  function extras() {
    if (event.sample) return null;
    const cu = customOf(event), blocks = [];
    const card = (title, ...kids) => el("section", { class: "inv-extra-card" }, el("h2", { text: title }), ...kids);
    const trapField = () => el("label", { class: "inv-trap", "aria-hidden": "true" }, "Website", el("input", { name: "website", tabindex: "-1", autocomplete: "off" }));
    if (cu.wishes_on && cu.show.wishes) {
      const name = el("input", { maxlength: 80, autocomplete: "name" }), message = el("textarea", { maxlength: 500, rows: 3 });
      if (event.guest) name.value = event.guest.name || "";
      const say = el("p", { role: "status" }), send = el("button", { class: "inv-btn", type: "submit", text: event.template === "funeral" ? "Send condolence" : "Send wish" });
      const f = el("form", { novalidate: true }, field("wish_name", "Your full name", name), field("wish_message", event.template === "funeral" ? "Your condolence or tribute" : "Your wish", message), trapField(), send, say,
        el("p", { class: "inv-small", text: "The host checks each message before it shows on the wall." }));
      f.addEventListener("submit", (e) => { e.preventDefault(); busy(send, "Sending", async () => {
        try { const j = await api("invite/wish?e=" + encodeURIComponent(slug), { method: "POST", body: { name: name.value, message: message.value, website: f.elements.website.value } });
          say.textContent = j.message; message.value = ""; } catch (x) { say.textContent = x.message; } }); });
      blocks.push(card(event.template === "funeral" ? "Leave a condolence" : "Leave a wish", f));
    }
    if (cu.contrib_on && cu.show.contrib) {
      const label = { gift: "MoMo gift", nsawa: "Nsawa", offering: "Offering" }[cu.contrib_label];
      const name = el("input", { maxlength: 80, autocomplete: "name" }), amount = el("input", { type: "number", inputmode: "decimal", min: 1, max: 1000000 }), note = el("input", { maxlength: 200 });
      if (event.guest) name.value = event.guest.name || "";
      const say = el("p", { role: "status" }), send = el("button", { class: "inv-btn", type: "submit", text: "Record my " + label.toLowerCase() });
      const f = el("form", { novalidate: true }, el("p", { class: "inv-small", text: "Send the MoMo using the details on the invitation, then record it here so the host can thank you. Your amount is private unless the host shows a total." }),
        field("contrib_name", "Your full name", name), field("contrib_amount", "Amount in cedis (GH₵)", amount), field("contrib_note", "Note (optional)", note), trapField(), send, say);
      f.addEventListener("submit", (e) => { e.preventDefault(); busy(send, "Saving", async () => {
        try { const j = await api("invite/contrib?e=" + encodeURIComponent(slug), { method: "POST", body: { name: name.value, amount: Number(amount.value), note: note.value, website: f.elements.website.value } });
          say.textContent = j.message; amount.value = ""; note.value = ""; } catch (x) { say.textContent = x.message; } }); });
      blocks.push(card(label, f));
    }
    if (cu.guest_photos_on) {
      const name = el("input", { maxlength: 80, autocomplete: "name" }), caption = el("input", { maxlength: 120 }), file = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp" });
      if (event.guest) name.value = event.guest.name || "";
      const say = el("p", { role: "status" }), send = el("button", { class: "inv-btn", type: "submit", text: "Share photo" });
      const f = el("form", { novalidate: true }, el("p", { class: "inv-small", text: "Photos show in the gallery only after the host approves them. Please only share photos you have the right to share." }),
        field("photo_name", "Your full name", name), field("photo_file", "Photo, JPG PNG or WebP up to 2 MB", file), field("photo_caption", "Caption (optional)", caption), send, say);
      f.addEventListener("submit", (e) => { e.preventDefault(); const chosen = file.files[0];
        if (!chosen) { say.textContent = "Choose a photo first."; return; }
        if (!["image/jpeg", "image/png", "image/webp"].includes(chosen.type) || chosen.size > 2097152) { say.textContent = "Use a JPG, PNG or WebP photo, up to 2 MB."; return; }
        busy(send, "Uploading", async () => { try {
          const j = await api("invite/guest-photo?e=" + encodeURIComponent(slug) + "&name=" + encodeURIComponent(name.value) + "&caption=" + encodeURIComponent(caption.value), { method: "POST", body: chosen, raw: true });
          say.textContent = j.message; file.value = ""; caption.value = ""; } catch (x) { say.textContent = x.message; } }); });
      blocks.push(card("Share your photos", f));
    }
    if (cu.survey_on) {
      const name = el("input", { maxlength: 80, autocomplete: "name" });
      const q1 = el("textarea", { maxlength: 300, rows: 2 }), q2 = el("textarea", { maxlength: 300, rows: 2 }), q3 = el("textarea", { maxlength: 300, rows: 2 });
      const say = el("p", { role: "status" }), send = el("button", { class: "inv-btn", type: "submit", text: "Send survey" });
      const f = el("form", { novalidate: true }, field("survey_name", "Your name (optional)", name),
        field("survey_q1", "How was the event overall?", q1), field("survey_q2", "What did you enjoy most?", q2), field("survey_q3", "What should the host do better next time?", q3), trapField(), send, say);
      f.addEventListener("submit", (e) => { e.preventDefault(); busy(send, "Sending", async () => {
        try { const j = await api("invite/survey?e=" + encodeURIComponent(slug), { method: "POST", body: { name: name.value, q1: q1.value, q2: q2.value, q3: q3.value, website: f.elements.website.value } });
          say.textContent = j.message; q1.value = q2.value = q3.value = ""; } catch (x) { say.textContent = x.message; } }); });
      blocks.push(card("Tell the host how it went", f));
    }
    {
      const phone = el("input", { type: "tel", inputmode: "tel", maxlength: 24 }), code = el("input", { maxlength: 12, autocapitalize: "characters", placeholder: "ABCD 2345" });
      const say = el("p", { role: "status" }), send = el("button", { class: "inv-btn quiet", type: "submit", text: "Find my table" });
      const f = el("form", { novalidate: true }, field("table_phone", "Your phone number", phone), field("table_code", "Or your check-in code", code), trapField(), send, say);
      f.addEventListener("submit", (e) => { e.preventDefault(); busy(send, "Looking", async () => {
        try { const j = await api("invite/table?e=" + encodeURIComponent(slug), { method: "POST", body: { phone: phone.value, code: code.value, website: f.elements.website.value } });
          say.textContent = j.guest.table_name ? j.guest.name + ", your table is " + j.guest.table_name + "." : j.guest.name + ", no table is set for you yet. Please ask an usher."; }
        catch (x) { say.textContent = x.message; } }); });
      blocks.push(card("Find my table", f));
    }
    return blocks.length ? el("div", { class: "inv-extras " + classFor(event), style: styleFor(event) }, ...blocks) : null;
  }
  async function load() {
    if (!slug) return problem("This link is not complete", "Open the full invitation link from your message again.");
    main.replaceChildren(el("div", { class: "inv-wait" }, el("p", { role: "status", text: "Opening your invitation" })));
    try { event = (await api("invite/event?e=" + encodeURIComponent(slug) + (guestToken ? "&g=" + encodeURIComponent(guestToken) : ""))).event; }
    catch (x) { return x.status === 404 ? problem("We could not find this invitation", "The link may be cut short, or the host may have removed it. Ask them to send it again.") : problem("The invitation did not open", x.message, true); }
    document.title = event.title + " | " + day(event.event_date, { day: "numeric", month: "long", year: "numeric" });
    if (event.sample) { const wanted = new URLSearchParams(location.search).get("d"), found = (DESIGNS[event.template] || []).find((d) => d.id === wanted); if (found) event = { ...event, design: found.id, ...found.colors }; }
    const box = el("div", { class: "inv-reply-in", id: "reply" }), reply = el("section", { class: "inv-reply " + classFor(event), style: styleFor(event), "aria-label": "Your reply" }, box);
    const cu = customOf(event);
    if (event.sample) form(box, false, null, true);
    else if (cu.save_the_date) box.append(el("h2", { text: "Save the date" }), el("p", { text: "Keep " + day(event.event_date) + " free. The full invitation and replies will open here soon. Share this link with family so nobody books that day." }));
    else if (cu.archive_mode) box.append(el("h2", { text: "Thank you" }), el("p", { text: cu.thank_you || "Thank you for celebrating with us. The gallery and wishes stay here as a keepsake." }));
    else if (kept) ticket(box, false);
    else if (event.rsvp_open) form(box, false);
    else box.append(el("h2", { text: "Confirmations are closed" }), el("p", { text: "Please contact the host if you still need to tell them something." }));
    const foot = el("footer", { class: "inv-foot" }), v = event.vendor;
    if (v) foot.append(el("p", {}, "Invitation by ", v.directory ? el("a", { href: "/vendor?v=" + vendorSlug(v.name), text: v.name }) : el("strong", { text: v.name })));
    else if (event.host) foot.append(el("p", {}, "Hosted by ", el("strong", { text: event.host.name })));
    if (!cu.white_label) foot.append(el("p", {}, el("a", { href: "/invitations", text: "Made with ShowMe invitations" })));
    const music = musicButton(event);
    const largeBtn = el("button", { class: "inv-btn quiet", type: "button", "aria-pressed": cu.large_text ? "true" : "false", text: cu.large_text ? "Normal text" : "Large text" });
    largeBtn.addEventListener("click", () => { const on = main.classList.toggle("inv-large-all"); largeBtn.textContent = on || cu.large_text && !on ? "Normal text" : "Large text"; largeBtn.setAttribute("aria-pressed", on ? "true" : "false"); });
    const saveBtn = el("button", { class: "inv-btn quiet", type: "button", text: "Save invitation" });
    saveBtn.addEventListener("click", async () => { const url = location.origin + "/invite?e=" + encodeURIComponent(slug);
      if (navigator.share) { try { await navigator.share({ title: event.title, text: "You are invited: " + event.title, url }); return; } catch (_) {} }
      window.print(); });
    const printBtn = el("button", { class: "inv-btn quiet", type: "button", text: "Print keepsake" });
    printBtn.addEventListener("click", () => window.print());
    const toolbar = el("div", { class: "inv-toolbar" }, largeBtn, saveBtn, printBtn);
    /* Accept / decline appears only after tap-to-open completes: a pair of buttons
       at the top of the revealed invitation and a sticky bar on mobile. Neither
       is shown on the cover or during the opening animation. Tapping one scrolls
       to the reply form with that choice already picked. */
    replyBox = box;
    const canReply = event.sample || (event.rsvp_open && !cu.save_the_date && !cu.archive_mode);
    const goReply = (choice) => {
      if (!replyForm && kept && event.rsvp_open) form(box, true, choice);
      else if (replyForm && (choice === "yes" || choice === "no")) { replyForm.elements.attending.value = choice; replyForm.dispatchEvent(new Event("change", { bubbles: true })); }
      reply.scrollIntoView({ block: "start" });
      const nameInput = replyForm && replyForm.elements.name;
      if (nameInput) setTimeout(() => nameInput.focus({ preventScroll: true }), 400);
    };
    const replyActions = () => el("div", { class: "inv-reply-actions" },
      el("button", { class: "inv-btn inv-reply-yes", type: "button", text: "Attending", onclick: () => goReply("yes") }),
      el("button", { class: "inv-btn quiet inv-reply-no", type: "button", text: "Cannot attend", onclick: () => goReply("no") }));
    const changeBtn = () => el("div", { class: "inv-reply-actions inv-reply-actions-one" },
      el("button", { class: "inv-btn", type: "button", text: "Change my reply", onclick: () => goReply() }));
    const cta = canReply ? el("section", { class: "inv-rsvp-cta " + classFor(event), style: styleFor(event), "aria-label": "Reply to this invitation" },
      el("p", { class: "inv-rsvp-cta-q", text: kept && !event.sample ? "You have replied. Need to change it?" : event.sample ? "Will you join us? Try the reply" : "Will you join us?" }),
      kept && !event.sample ? changeBtn() : replyActions()) : null;
    document.querySelectorAll(".inv-rsvp-bar").forEach((n) => n.remove());
    const bar = canReply ? el("div", { class: "inv-rsvp-bar " + classFor(event), style: styleFor(event), "aria-label": "Reply to this invitation" },
      kept && !event.sample ? changeBtn() : replyActions()) : null;
    const replyChoices = [cta, bar].filter(Boolean);
    const setReplyChoicesAwaiting = (awaiting) => replyChoices.forEach((node) => {
      node.classList.toggle("is-awaiting-open", awaiting);
      node.toggleAttribute("inert", awaiting);
      if (awaiting) node.setAttribute("aria-hidden", "true"); else node.removeAttribute("aria-hidden");
    });
    const cover = openingCover(event, () => {
      setReplyChoicesAwaiting(false);
      if (music && music.getAttribute("aria-pressed") !== "true") music.click();
    });
    if (cover) setReplyChoicesAwaiting(true);
    const extraBlocks = extras();
    main.replaceChildren(...(event.sample ? [el("p", { class: "inv-sample" }, "Sample invitation. The people and places are not real. ", el("a", { href: "/invitations#builder", text: "Make your own" }))] : []), toolbar, ...(cta ? [cta] : []), render(event), reply, ...(extraBlocks ? [extraBlocks] : []), foot);
    if (bar) { document.body.append(bar);
      /* The bar steps aside while the reply form itself is on screen. */
      if ("IntersectionObserver" in window) new IntersectionObserver((rows) => { bar.classList.toggle("is-hidden", rows[0].isIntersecting); if (music) music.classList.toggle("is-hidden", rows[0].isIntersecting); }, { threshold: 0.12 }).observe(reply); }
    if (music) { music.classList.add("inv-music-float"); document.body.append(music); }
    main.querySelectorAll("[data-lightbox]").forEach((img) => img.addEventListener("click", () => {
      const dlg = el("div", { class: "inv-lightbox", role: "dialog", "aria-label": "Photo" }, el("img", { src: img.getAttribute("data-lightbox"), alt: img.alt }),
        el("button", { class: "inv-btn", type: "button", text: "Close", onclick: () => dlg.remove() }));
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.remove(); }); document.body.append(dlg); }));
    main.querySelectorAll("[data-video]").forEach((btn) => btn.addEventListener("click", () => {
      const [kind, id] = btn.getAttribute("data-video").split(":");
      const frame = el("iframe", { src: kind === "yt" ? "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?rel=0" : "https://player.vimeo.com/video/" + encodeURIComponent(id) + "",
        title: "Event video", allow: "encrypted-media; picture-in-picture", allowfullscreen: true, loading: "lazy" });
      btn.replaceWith(frame); }));
    const tick = () => main.querySelectorAll("[data-countdown]").forEach((n) => { n.textContent = countdownText(event); });
    if (main.querySelector("[data-countdown]")) setInterval(tick, 1000);
    if (cover) document.body.append(cover);
  }
  load();
})();
