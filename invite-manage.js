/* /invite-manage: one event's guest list, check-in, sharing and details. The owner only, checked by the server on every call. */
(() => {
  "use strict";
  const { el, access, api, busy, field, fault, clearFaults, unlock, eventForm, copy, shareText, wa, day, clock, inviteUrl, TEMPLATES, customOf } = Invite;
  const main = document.getElementById("tool"), q = new URLSearchParams(location.search), slug = q.get("e") || "", E = "?e=" + encodeURIComponent(slug);
  const LABEL = { attending: "Attending", declined: "Not coming", invited: "No reply yet" };
  const own = (path, method, body) => api("invite/" + path, { method, body, owner: true });
  let data = null, stream = null, pending = (q.get("c") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  const people = (n) => n + (n === 1 ? " person" : " people");
  const at = (iso) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });
  const phoneText = (p) => (p ? (/^233\d{9}$/.test(p) ? "0" + p.slice(3) : "+" + p) : "");
  const expired = (x, say) => { say.textContent = x.status === 401 ? "Your access ran out. Reload this page to unlock again." : x.message; };

  function locked(note) { main.replaceChildren(el("h1", { text: "Guest list" }), el("p", { class: "page-intro", text: "Unlock with your email code to manage this event." }), el("div", { class: "iv-block", id: "unlock-box" })); unlock(document.getElementById("unlock-box"), load, note); }
  async function load() {
    if (!slug) return main.replaceChildren(el("h1", { text: "Choose an event" }), el("p", { class: "page-intro", text: "Open a guest list from your events." }), el("div", { class: "cta-row" }, el("a", { class: "btn btn-wa", href: "/invitations#my-invitations", text: "My invitations / Track guests" })));
    if (!access.get()) return locked();
    try { data = await own("manage" + E); draw(); }
    catch (x) {
      if (x.status === 401) { access.set(""); return locked("Your access ran out. Ask for a new code to continue."); }
      main.replaceChildren(el("h1", { text: x.status === 403 ? "Waiting for approval" : x.status === 404 ? "Event not found" : "The guest list did not load" }), el("p", { class: "page-intro", text: x.message }),
        el("div", { class: "cta-row" }, x.status && x.status < 500 ? el("a", { class: "btn btn-wa", href: "/invitations#my-invitations", text: "My invitations / Track guests" }) : el("button", { class: "btn btn-wa", type: "button", text: "Try again", onclick: load })));
    }
  }

  /* ---------- numbers ---------- */
  const stats = el("dl", { class: "iv-stats" }), tables = el("ul", { class: "iv-tables" }), sim = el("a", { class: "btn btn-ghost" }), declinedBox = el("section", { class: "iv-declined", "aria-labelledby": "declined-t" });
  function paintStats() {
    const s = data.stats, cell = (n, t) => el("div", {}, el("dt", { text: t }), el("dd", { text: n }));
    const a = data.analytics || { opens: 0, conversion: 0 };
    stats.replaceChildren(cell(s.headcount, "confirmed people, with extra guests"), cell(s.attending, "attending replies"), cell(s.declined, "cannot attend"), cell(s.waiting, "no reply yet"), cell(s.guests, "total invited"), cell(s.checked_in, "checked in"), cell(a.opens, "invitation opens"), cell(a.conversion + "%", "replies per open"));
    const cu = customOf(data.event);
    if (cu.parts.length) {
      const counts = cu.parts.map((part, i) => data.guests.filter((g) => g.status === "attending" && (!g.parts || g.parts[i] !== false)).reduce((n, g) => n + 1 + g.plus_ones, 0));
      stats.append(...cu.parts.map((part, i) => cell(counts[i], "people for " + part.name)));
    }
    const declined = data.guests.filter((g) => g.status === "declined");
    declinedBox.replaceChildren(el("h2", { id: "declined-t", text: "Cannot attend" + (declined.length ? " (" + declined.length + ")" : "") }),
      declined.length ? el("ul", {}, ...declined.map((g) => el("li", {}, el("strong", { text: g.name }), el("span", { class: g.decline_reason ? "iv-reason" : "", text: g.decline_reason || "No reason given" }))))
        : el("p", { class: "hint", text: "Nobody has said they cannot come yet. Reasons guests give will show here." }));
    const t = new Map();
    for (const g of data.guests) if (g.status === "attending") { const k = g.table_name || ""; t.set(k, (t.get(k) || 0) + 1 + g.plus_ones); }
    const rows = [...t].sort((a, b) => (a[0] === "") - (b[0] === "") || a[0].localeCompare(b[0], "en", { numeric: true }));
    tables.replaceChildren(...rows.map(([k, n]) => el("li", {}, el("span", { text: k || "No table yet" }), el("strong", { text: n }))));
    // The simulator reads the guest number from "g" and the event type from "p". It starts at 10 guests.
    sim.href = "/simulator?p=" + data.event.template + (s.headcount ? "&g=" + s.headcount : "");
    sim.textContent = s.headcount >= 10 ? "Plan the room for " + s.headcount + " in the simulator" : "Plan the room in the simulator";
  }
  const swap = (g, s) => { const i = data.guests.findIndex((x) => x.id === g.id); if (i >= 0) data.guests[i] = g; if (s) data.stats = s; paintStats(); };

  /* ---------- check-in ---------- */
  function door() {
    const code = el("input", { autocomplete: "off", autocapitalize: "characters", spellcheck: "false", maxlength: 12, placeholder: "ABCD 2345" }); code.value = pending;
    const go = el("button", { class: "btn btn-wa", type: "submit", text: "Check in" }), result = el("div", { "aria-live": "assertive" }), form = el("form", { class: "iv-form", novalidate: true }, field("code", "Guest code", code), go), cam = el("div", { class: "iv-cam" });
    const show = (kind, title, lines, action) => result.replaceChildren(el("div", { class: "iv-result " + kind }, el("strong", { text: title }), ...lines.filter(Boolean).map((text) => el("p", { text })), action));
    async function check(value, undo) {
      try {
        const j = await own("checkin" + E, "POST", { code: value, undo: !!undo }), g = j.guest; swap(g, j.stats); list();
        if (undo) return show("", "Undone", [g.name + " is no longer checked in."]);
        const facts = [people(1 + g.plus_ones) + (g.table_name ? ", " + g.table_name : ", no table set"), g.status !== "attending" ? "Their last reply was: " + LABEL[g.status] + "." : "", g.dietary_note ? "Dietary note: " + g.dietary_note : ""];
        const back = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Undo check-in", onclick: () => check(value, true) });
        if (j.already) show("warn", g.name, ["Already checked in at " + at(g.checked_in_at) + ".", ...facts], back); else show("ok", g.name, ["Checked in.", ...facts], back);
        code.value = "";
      } catch (x) { show("warn", "Not checked in", [x.status === 401 ? "Your access ran out. Reload this page to unlock again." : x.message]); }
    }
    form.addEventListener("submit", (e) => { e.preventDefault(); busy(go, "Checking", () => check(code.value)); });
    // Chrome on Android reads QR codes itself. iPhone browsers do not, so the phone's own camera app opens this page with the code filled in.
    const plain = () => cam.replaceChildren(el("p", { class: "hint", text: "To scan on this phone, open its normal camera app and point it at the guest's QR code. The link opens this page with the code filled in." }));
    async function scanner() {
      let ok = false; try { ok = "BarcodeDetector" in window && !!navigator.mediaDevices && (await BarcodeDetector.getSupportedFormats()).includes("qr_code"); } catch (_) {}
      if (!ok) return plain();
      const video = el("video", { playsinline: true, muted: true, hidden: true }), say = el("p", { class: "say", role: "status" }); video.muted = true;
      const stop = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; video.hidden = true; button.textContent = "Scan with the camera"; };
      const button = el("button", { class: "btn btn-ghost", type: "button", text: "Scan with the camera", onclick: async () => {
        if (stream) return stop();
        try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }); } catch (_) { say.textContent = "The camera did not open. Allow camera access, or type the code."; return; }
        video.srcObject = stream; video.hidden = false; await video.play().catch(() => {}); button.textContent = "Stop scanning"; say.textContent = "";
        const reader = new BarcodeDetector({ formats: ["qr_code"] }); let last = "", when = 0;
        while (stream) {
          let raw = ""; try { raw = ((await reader.detect(video))[0] || {}).rawValue || ""; } catch (_) {}
          if (raw && stream && (raw !== last || Date.now() - when > 6000)) {
            last = raw; when = Date.now(); let c = raw, other = false;
            try { const u = new URL(raw); c = u.searchParams.get("c") || ""; other = u.searchParams.get("e") !== slug; } catch (_) {}
            if (other) show("warn", "Not checked in", ["That code is not for this event."]); else await check(c);
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } });
      cam.replaceChildren(button, video, say);
      addEventListener("pagehide", stop);
    }
    scanner();
    if (pending) show("", "Code ready", ["Press Check in to admit this guest."]); pending = "";
    return el("section", { class: "iv-sec", id: "door", "aria-labelledby": "door-t" }, el("h2", { id: "door-t", text: "Check-in" }), el("div", { class: "iv-door" }, el("div", {}, form, cam), result));
  }

  /* ---------- guests ---------- */
  const guests = el("ul", { class: "iv-guests", "data-clarity-mask": "True" }), none = el("p", { class: "say", role: "status" }), find = el("input", { type: "search", autocomplete: "off" });
  const only = el("select", {}, ...[["", "All"], ["attending", "Attending"], ["invited", "No reply yet"], ["declined", "Not coming"], ["in", "Checked in"], ["out", "Attending, not here yet"], ["seat", "Attending, no table"]].map(([v, t]) => el("option", { value: v, text: t })));
  const sort = el("select", {}, el("option", { value: "name", text: "Name" }), el("option", { value: "table", text: "Table" }), el("option", { value: "new", text: "Latest reply" }));
  function editor(g, row) {
    const input = (v, a = {}) => { const i = el("input", { autocomplete: "off", ...a }); i.value = v || ""; return i; };
    const status = el("select", {}, ...Object.entries(LABEL).map(([v, t]) => el("option", { value: v, text: t }))); status.value = g.status;
    const save = el("button", { class: "btn btn-wa btn-sm", type: "submit", text: "Save guest" }), say = el("p", { class: "say", role: "status" }), uid = g.id.slice(0, 8);
    const f = el("form", { class: "iv-edit", novalidate: true }, field("name", "Name", input(g.name, { maxlength: 80 })), field("phone", "Phone", input(phoneText(g.phone), { type: "tel", maxlength: 24 })), field("table_name", "Table", input(g.table_name, { maxlength: 40 })),
      field("status", "Reply", status), field("plus_ones", "Extra guests (up to 3, 4 people in total)", input(String(g.plus_ones), { type: "number", min: 0, max: 3, inputmode: "numeric" })), field("dietary_note", "Dietary note", input(g.dietary_note, { maxlength: 200 })), field("access_note", "Access needs", input(g.access_note, { maxlength: 200 })), field("email", "Email", input(g.email, { type: "email", maxlength: 160 })), field("decline_reason", "Reason they cannot come", input(g.decline_reason, { maxlength: 160 })));
    f.querySelectorAll("[id]").forEach((n) => { n.id = uid + n.id; }); f.querySelectorAll("label").forEach((n) => n.setAttribute("for", uid + n.getAttribute("for"))); f.querySelectorAll("[aria-describedby]").forEach((n) => n.setAttribute("aria-describedby", uid + n.getAttribute("aria-describedby")));
    const remind = g.phone ? el("a", { class: "btn btn-ghost btn-sm", href: wa(message(g.status === "attending" ? "attending" : "invited", g), g.phone), target: "_blank", rel: "noopener", text: "WhatsApp reminder" }) : null;
    const inout = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: g.checked_in_at ? "Undo check-in" : "Check in", onclick: () => busy(inout, "Saving", async () => { try { const j = await own("checkin" + E, "POST", { code: g.checkin_code, undo: !!g.checked_in_at }); swap(j.guest, j.stats); list(g.id); } catch (x) { expired(x, say); } }) });
    const drop = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Remove", onclick: () => { if (confirm("Remove " + g.name + " from the guest list? Their check-in code stops working.")) busy(drop, "Removing", async () => { try { const j = await own("guests" + E + "&id=" + g.id, "DELETE"); data.guests = data.guests.filter((x) => x.id !== g.id); data.stats = j.stats; paintStats(); list(); } catch (x) { expired(x, say); } }); } });
    const personal = g.token ? inviteUrl(slug) + "&g=" + g.token : "";
    const copyPersonal = personal ? el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Copy personal link", onclick: async () => { copyPersonal.textContent = await copy(personal) ? "Copied" : "Copy did not work"; } }) : null;
    const waPersonal = personal && g.phone ? el("a", { class: "btn btn-ghost btn-sm", href: wa("Hello " + g.name + ", you are invited to " + data.event.title + " on " + day(data.event.event_date) + ". Your personal invitation: " + personal, g.phone), target: "_blank", rel: "noopener", text: "WhatsApp personal link" }) : null;
    f.append(el("p", { class: "hint", text: "Personal link greets " + g.name + " by name and fills their reply in." }), el("div", { class: "iv-acts" }, save, inout, remind, copyPersonal, waPersonal, drop), say);
    f.addEventListener("submit", (e) => { e.preventDefault(); clearFaults(f); busy(save, "Saving", async () => {
      const d = Object.fromEntries(new FormData(f)); d.plus_ones = Number(d.plus_ones || 0);
      try { const j = await own("guests" + E + "&id=" + g.id, "PUT", d); swap(j.guest, j.stats); list(g.id, "Saved."); } catch (x) { x.status === 401 ? expired(x, say) : fault(f, x, say); }
    }); });
    row.append(f); return say;
  }
  function list(openId, note) {
    const s = find.value.trim().toLowerCase(), digits = s.replace(/\D/g, "").replace(/^0/, ""), w = only.value;
    const rows = data.guests.filter((g) => (!s || g.name.toLowerCase().includes(s) || g.table_name.toLowerCase().includes(s) || g.checkin_code.toLowerCase() === s.replace(/\s/g, "") || (digits.length > 2 && (g.phone || "").includes(digits)))
      && (!w || (w === "in" ? g.checked_in_at : w === "out" ? g.status === "attending" && !g.checked_in_at : w === "seat" ? g.status === "attending" && !g.table_name : g.status === w)));
    rows.sort((a, b) => sort.value === "new" ? b.updated_at.localeCompare(a.updated_at) : (sort.value === "table" ? (a.table_name === "") - (b.table_name === "") || a.table_name.localeCompare(b.table_name, "en", { numeric: true }) : 0) || a.name.localeCompare(b.name));
    guests.replaceChildren(...rows.map((g) => {
      const d = el("details", {}, el("summary", {}, el("span", {}, el("strong", { text: g.name + (g.plus_ones ? " +" + g.plus_ones : "") }), el("small", { text: [phoneText(g.phone), g.dietary_note, g.status === "declined" && g.decline_reason ? "Reason: " + g.decline_reason : ""].filter(Boolean).join(", ") })),
        el("span", { class: g.status === "attending" ? "iv-yes" : g.status === "declined" ? "iv-no" : "", text: g.checked_in_at ? "Checked in " + at(g.checked_in_at) : LABEL[g.status] }), el("small", { text: g.table_name || (g.status === "attending" ? "No table yet" : "") })));
      let say = null; const fill = () => { if (!say) say = editor(g, d); };
      d.addEventListener("toggle", () => { if (d.open) fill(); }); if (g.id === openId) { d.open = true; fill(); if (note) say.textContent = note; }
      return el("li", {}, d);
    }));
    none.textContent = rows.length ? (rows.length < data.guests.length ? "Showing " + rows.length + " of " + data.guests.length + "." : "") : data.guests.length ? "No guest matches. Clear the search or choose All." : "No guests yet. Share the invitation, or add names below.";
  }
  // name, phone, table. Commas, tabs or semicolons, with quotes allowed and an optional heading row.
  function readRows(text) {
    const rows = [], src = text.replace(/^\ufeff/, ""), sep = /\t/.test(src) ? "\t" : /;/.test(src) && !/,/.test(src) ? ";" : ","; let row = [], cell = "", quoted = false;
    const end = () => { row.push(cell.trim()); cell = ""; }, line = () => { end(); if (row.some(Boolean)) rows.push(row); row = []; };
    for (let i = 0; i < src.length; i++) { const c = src[i]; if (quoted) { if (c === '"') { if (src[i + 1] === '"') { cell += c; i++; } else quoted = false; } else cell += c; } else if (c === '"' && !cell.trim()) { cell = ""; quoted = true; } else if (c === sep) end(); else if (c === "\n" || c === "\r") line(); else cell += c; }
    line(); if (rows.length && /^(full )?names?$|^guests?( name)?$/i.test(rows[0][0])) rows.shift();
    // Spreadsheets drop the first 0 of a Ghana number.
    return rows.map((r) => ({ name: r[0], phone: /^[1-9]\d{8}$/.test(r[1] || "") ? "0" + r[1] : r[1] || "", table_name: r[2] || "" }));
  }
  function guestSection() {
    const name = el("input", { autocomplete: "off", maxlength: 80 }), phone = el("input", { type: "tel", autocomplete: "off", maxlength: 24 }), table = el("input", { autocomplete: "off", maxlength: 40 }), add = el("button", { class: "btn btn-wa", type: "submit", text: "Add guest" }), say = el("p", { class: "say", role: "status" });
    const one = el("form", { class: "iv-add", novalidate: true }, field("name", "Name", name), field("phone", "Phone (optional)", phone), field("table_name", "Table (optional)", table), add, say);
    const again = async (note, out) => { data = await own("manage" + E); paintStats(); list(); out.textContent = note; };
    one.addEventListener("submit", (e) => { e.preventDefault(); clearFaults(one); busy(add, "Adding", async () => { try { const n = name.value.trim(); await own("guests" + E, "POST", { name: n, phone: phone.value, table_name: table.value }); one.reset(); await again(n + " added.", say); name.focus(); } catch (x) { x.status === 401 ? expired(x, say) : fault(one, x, say); } }); });
    const paste = el("textarea", { rows: 6, placeholder: "Ama Mensah, 024 000 0000, Table 1\nKojo Asante, , Table 2" }), file = el("input", { type: "file", accept: ".csv,.txt,text/csv,text/plain" }), load2 = el("button", { class: "btn btn-wa", type: "submit", text: "Add these guests" }), out = el("p", { class: "say", role: "status" });
    const count = () => { const n = readRows(paste.value).length; out.textContent = n ? n + (n === 1 ? " guest ready to add." : " guests ready to add.") : ""; };
    paste.addEventListener("input", count);
    file.addEventListener("change", async () => { const f = file.files[0]; if (!f) return; if (f.size > 300000) { out.textContent = "That file is too large. Export only name, phone and table."; return; } paste.value = await f.text(); count(); });
    const many = el("form", { novalidate: true }, el("div", {}, field("paste", "Paste a list", paste, "One guest on each line: name, phone, table. Copying rows from Excel or Google Sheets works too."), field("file", "Or choose a CSV file", file), load2, out)); many.firstChild.style.cssText = "display:grid;gap:16px;justify-items:start"; many.querySelectorAll(".field").forEach((x) => { x.style.width = "100%"; });
    many.addEventListener("submit", (e) => { e.preventDefault(); busy(load2, "Adding", async () => { const rows = readRows(paste.value); if (!rows.length) { out.textContent = "Paste at least one name first."; return; }
      try { const j = await own("guests" + E, "POST", { guests: rows }); many.reset(); await again(j.added + " added." + (j.skipped ? " " + j.skipped + " skipped because the phone number is already on the list." : ""), out); } catch (x) { expired(x, out); } }); });
    find.addEventListener("input", () => list()); only.addEventListener("change", () => list()); sort.addEventListener("change", () => list());
    return el("section", { class: "iv-sec", id: "guests", "aria-labelledby": "guests-t" }, el("h2", { id: "guests-t", text: "Guests" }), el("div", { class: "iv-filter" }, field("find", "Find by name, phone, table or code", find), field("only", "Show", only), field("sort", "Sort by", sort)), none, guests,
      el("h3", { class: "sub", text: "Add a guest" }), one, el("details", { class: "iv-fold" }, el("summary", { text: "Add many guests at once" }), many),
      el("h3", { class: "sub", text: "People at each table" }), el("p", { class: "hint", text: "Counts guests who replied yes, with their extra guests. Open a guest above to set the table." }), tables, el("div", { class: "cta-row" }, sim));
  }

  /* ---------- messages ---------- */
  function message(kind, g) {
    const e = data.event, hi = g ? "Hello " + g.name + ", " : "Hello, ", when = day(e.event_date) + " at " + clock(e.event_time), where = e.venue + ", " + e.area;
    return kind === "attending" ? hi + "a reminder that " + e.title + " is on " + when + ".\nVenue: " + where + (e.dress_code ? "\nDress code: " + e.dress_code : "") + "\nMap: " + e.map_url + "\n\n" + (g && g.checkin_code ? "Your check-in code is " + g.checkin_code + ". " : "") + "Please have your check-in code ready at the entrance. To see your invitation again: " + inviteUrl(slug)
      : hi + "we have not had your reply for " + e.title + " on " + when + "." + (e.rsvp_deadline ? " Please confirm by " + day(e.rsvp_deadline) + "." : "") + "\n\nIt takes under a minute: " + (g && g.token ? inviteUrl(slug) + "&g=" + g.token : inviteUrl(slug));
  }
  function share() {
    const block = (title, hint, text) => { const b = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Copy text", onclick: async () => { const ok = await copy(text); b.textContent = ok ? "Copied" : "Copy did not work"; setTimeout(() => { b.textContent = "Copy text"; }, 2500); } });
      return el("div", { class: "iv-msg" }, el("h3", { text: title }), el("span", { class: "hint", text: hint }), el("p", { text }), el("div", { class: "iv-acts" }, el("a", { class: "btn btn-wa btn-sm", href: wa(text), target: "_blank", rel: "noopener", text: "Share on WhatsApp" }), b)); };
    return el("section", { class: "iv-sec", id: "share", "aria-labelledby": "share-t" }, el("h2", { id: "share-t", text: "Share and remind" }), block("Invitation", "Anyone with this link can see the invitation and reply.", shareText(data.event)), block("To guests who have not replied", "Use Show: No reply yet above to message them one by one.", message("invited")), block("To guests who are coming", "Send a day or two before.", message("attending")));
  }

  /* ---------- wishes, gallery, contributions, survey, export ---------- */
  function extrasSection() {
    const e = data.event, cu = customOf(e), say = el("p", { class: "say", role: "status" });
    const act = async (kind, id, action, extra) => { try { await own("moderate" + E, "POST", { kind, id, action, ...extra }); data = await own("manage" + E); paintStats(); list(); draw(); } catch (x) { expired(x, say); } };
    const btn = (label, fn) => el("button", { class: "btn btn-ghost btn-sm", type: "button", text: label, onclick: () => busy(event.target, "Saving", fn) });
    const csv = (name, rows) => { const text = rows.map((r) => r.map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\n");
      const a = el("a", { href: URL.createObjectURL(new Blob([text], { type: "text/csv" })), download: name }); document.body.append(a); a.click(); a.remove(); };
    const kids = [el("h2", { id: "extras-t", text: "Wishes, gallery and gifts" }), say];
    // analytics + export + print
    kids.push(el("p", { class: "hint", text: "Opens count every time the invitation page loads. No guest is tracked beyond that count and their own reply." }),
      el("div", { class: "iv-acts" },
        el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Export guests CSV", onclick: () => csv(slug + "-guests.csv", [["Name", "Phone", "Email", "Status", "Extra guests", "Table", "Dietary", "Access", "Decline reason", "Check-in code", "Checked in"], ...data.guests.map((g) => [g.name, phoneText(g.phone), g.email || "", g.status, g.plus_ones, g.table_name, g.dietary_note, g.access_note || "", g.decline_reason, g.checkin_code, g.checked_in_at || ""])]) }),
        el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Export wishes CSV", onclick: () => csv(slug + "-wishes.csv", [["Name", "Message", "Status", "When"], ...(data.wishes || []).map((w) => [w.name, w.message, w.status, w.created_at])]) }),
        el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Export contributions CSV", onclick: () => csv(slug + "-contributions.csv", [["Name", "Amount GHc", "Note", "Received", "When"], ...(data.contribs || []).map((c) => [c.name, c.amount, c.note, c.received ? "yes" : "no", c.created_at])]) }),
        el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Print programme booklet", onclick: () => window.print() })));
    if (cu.custom_domain) kids.push(el("p", { class: "hint", text: "Custom domain requested: " + cu.custom_domain + ". Status: recorded, not live yet. We confirm DNS steps with you before it can point here." }));
    // remembrance + naming helpers
    const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    const calLink = (title, iso) => "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(title) + "&dates=" + iso.replace(/-/g, "") + "/" + addDays(iso, 1).replace(/-/g, "");
    if (e.template === "funeral") kids.push(el("h3", { class: "sub", text: "Remembrance dates from the event date" }),
      el("ul", { class: "iv-tables" }, ...[["One-week observance", addDays(e.event_date, 7)], ["40-day remembrance", addDays(e.event_date, 40)], ["One-year remembrance", addDays(e.event_date, 365)]].map(([label, iso]) =>
        el("li", {}, el("span", { text: label + ": " + day(iso) }), el("a", { href: calLink(e.title + " " + label, iso), target: "_blank", rel: "noopener", text: "Add to calendar" })))));
    if (e.template === "naming" && cu.birth_date) kids.push(el("p", { class: "hint", text: "Eighth day after birth: " + day(addDays(cu.birth_date, 7)) + ". Many families hold the naming or outdooring on the eighth day. " }),
      el("a", { href: calLink(e.title + " eighth day", addDays(cu.birth_date, 7)), target: "_blank", rel: "noopener", text: "Add the eighth day to calendar" }));
    // wishes moderation
    kids.push(el("h3", { class: "sub", text: "Wishes and condolences (" + (data.wishes || []).length + ")" }));
    kids.push((data.wishes || []).length ? el("ul", { class: "iv-mod" }, ...data.wishes.map((w) => el("li", {},
      el("strong", { text: w.name + " · " + w.status }), el("p", { text: w.message }),
      el("div", { class: "iv-acts" }, w.status !== "approved" ? btn("Approve", () => act("wish", w.id, "approve")) : btn("Hide", () => act("wish", w.id, "hide")), btn("Delete", () => act("wish", w.id, "delete"))))))
      : el("p", { class: "hint", text: "No wishes yet. Guests leave them on the invitation and you approve each one here." }));
    // gallery
    const galFile = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp", multiple: true }), galCaption = el("input", { maxlength: 120, placeholder: "Caption for these photos" });
    const galSay = el("p", { class: "say", role: "status" }), galBtn = el("button", { class: "btn btn-wa btn-sm", type: "button", text: "Upload gallery photos" });
    galBtn.addEventListener("click", () => busy(galBtn, "Uploading", async () => {
      const files = [...galFile.files]; if (!files.length) { galSay.textContent = "Choose photos first."; return; }
      try { for (const f of files.slice(0, 20)) { if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 2097152) throw new Error(f.name + " must be JPG, PNG or WebP, up to 2 MB.");
        await api("invite/gallery" + E + "&caption=" + encodeURIComponent(galCaption.value), { method: "POST", body: f, owner: true, raw: true }); }
        data = await own("manage" + E); draw(); } catch (x) { galSay.textContent = x.message; } }));
    kids.push(el("h3", { class: "sub", text: "Photo gallery (" + (data.gallery || []).length + ")" }),
      el("p", { class: "hint", text: "Up to 20 of your photos. Guest photos wait here for your approval when guest uploads are on." }),
      field("gal_files", "Your photos", galFile), field("gal_caption", "Caption (optional)", galCaption), galBtn, galSay,
      (data.gallery || []).length ? el("div", { class: "iv-mod-gallery" }, ...data.gallery.map((g) => el("figure", {},
        el("img", { src: g.url, alt: g.caption || "Gallery photo", loading: "lazy" }),
        el("figcaption", { text: [g.kind === "guest" ? "Guest: " + g.name : "Yours", g.status, g.caption].filter(Boolean).join(" · ") }),
        el("div", { class: "iv-acts" }, g.status !== "approved" ? btn("Approve", () => act("gallery", g.id, "approve")) : btn("Hide", () => act("gallery", g.id, "hide")), btn("Delete", () => act("gallery", g.id, "delete"))))))
        : el("p", { class: "hint", text: "No gallery photos yet." }));
    // contributions
    const a = data.analytics || {};
    kids.push(el("h3", { class: "sub", text: "Contributions" }),
      el("p", { class: "hint", text: "Pledged GH₵" + Number(a.contrib_pledged || 0).toLocaleString("en-GH") + ", received GH₵" + Number(a.contrib_total || 0).toLocaleString("en-GH") + ". Amounts are never shown to guests unless you turn on the public total." }),
      (data.contribs || []).length ? el("ul", { class: "iv-mod" }, ...data.contribs.map((c) => el("li", {},
        el("strong", { text: c.name + " · GH₵" + Number(c.amount).toLocaleString("en-GH") + (c.received ? " · received" : " · pledged") }),
        c.note ? el("p", { text: c.note }) : null,
        el("div", { class: "iv-acts" }, btn(c.received ? "Mark not received" : "Mark received", () => act("contrib", c.id, c.received ? "pending" : "received")), btn("Delete", () => act("contrib", c.id, "delete"))))))
        : el("p", { class: "hint", text: "No pledges yet. Turn on MoMo pledges in Event details, then guests record gifts on the invitation." }));
    // survey
    kids.push(el("h3", { class: "sub", text: "Post-event survey (" + (data.survey || []).length + ")" }),
      (data.survey || []).length ? el("ul", { class: "iv-mod" }, ...data.survey.map((r) => el("li", {},
        el("strong", { text: r.name || "Guest" }), el("p", { text: [r.q1, r.q2, r.q3].filter(Boolean).join(" · ") }),
        el("div", { class: "iv-acts" }, btn("Delete", () => act("survey", r.id, "delete"))))))
        : el("p", { class: "hint", text: "No survey answers yet." }));
    return el("section", { class: "iv-sec", id: "extras", "aria-labelledby": "extras-t" }, ...kids);
  }

  /* ---------- page ---------- */
  function draw() {
    const e = data.event, say = el("p", { class: "say", role: "status", text: q.get("new") ? "Your invitation is ready. Share it, then watch the replies here." : "" });
    const put = (change) => own("manage" + E, "PUT", { ...e, show_vendor: !!e.show_vendor, rsvp_open: !!e.rsvp_open, ...change });
    const toggle = el("button", { class: "btn btn-ghost", type: "button", text: e.rsvp_open ? "Close confirmations" : "Open confirmations again", onclick: () => busy(toggle, "Saving", async () => { try { await put({ rsvp_open: !e.rsvp_open }); q.delete("new"); await load(); } catch (x) { expired(x, say); } }) });
    const state = !e.rsvp_open ? "Confirmations are closed." : e.accepting ? "Confirmations are open" + (e.rsvp_deadline ? " until " + day(e.rsvp_deadline) : "") + "." : "Confirmations closed because the date has passed.";
    const del = el("button", { class: "btn btn-ghost", type: "button", text: "Delete this event", onclick: () => { if (confirm("Delete " + e.title + " and its whole guest list? This cannot be undone.")) busy(del, "Deleting", async () => { try { await own("manage" + E, "DELETE"); location.href = "/invitations#my-invitations"; } catch (x) { expired(x, gone); } }); } }), gone = el("p", { class: "say", role: "status" });
    document.title = e.title + " | Guest list";
    const ready = pending;
    main.replaceChildren(el("h1", { text: e.title }), el("p", { class: "page-intro", text: [TEMPLATES[e.template].name, day(e.event_date), clock(e.event_time), e.venue].join(", ") + ". " + state }), say,
      el("div", { class: "cta-row" }, el("a", { class: "btn btn-wa", href: wa(shareText(e)), target: "_blank", rel: "noopener", text: "Share on WhatsApp" }), el("a", { class: "btn btn-ghost", href: "/invite?e=" + encodeURIComponent(slug), target: "_blank", rel: "noopener", text: "See the invitation" }), toggle), stats, declinedBox,
      el("nav", { class: "iv-jump", "aria-label": "On this page" }, ...[["door", "Check-in"], ["guests", "Guests"], ["share", "Share and remind"], ["extras", "Wishes and gallery"], ["details", "Event details"]].map(([h, t]) => el("a", { class: "text-link", href: "#" + h, text: t }))),
      door(), guestSection(), share(), extrasSection(),
      el("section", { class: "iv-sec", id: "details", "aria-labelledby": "details-t" }, el("h2", { id: "details-t", text: "Event details" }), eventForm({ event: e, vendor: data.vendor, owner: data.owner, submit: "Save the details", onSave: async (d) => { const {_photo_file,_photo_remove,...clean}=d; const saved = await own("manage" + E, "PUT", clean); if (saved.slug && saved.slug !== slug) { location.href = "/invite-manage?e=" + encodeURIComponent(saved.slug); return; } if(_photo_file) await api("invite/photo"+E,{method:"POST",body:_photo_file,owner:true,raw:true}); else if(_photo_remove) await api("invite/photo"+E,{method:"DELETE",owner:true}); q.delete("new"); await load(); window.scrollTo({ top: 0 }); } }),
        el("div", { class: "iv-danger" }, el("p", { class: "hint", text: "Deleting removes the invitation, the replies and every guest's details for good." }), del, gone)));
    paintStats(); list(); if (ready) document.getElementById("door").scrollIntoView({ block: "start" });
  }
  load();
})();
