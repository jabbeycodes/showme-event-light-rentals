// Quote form: saves the enquiry, then opens WhatsApp with the message written.
// If saving fails, WhatsApp still opens, so no customer is ever stuck.
(() => {
  const form = document.getElementById("quote-form");
  if (!form) return;
  const $ = (id) => document.getElementById(id);
  const error = $("quote-error"), done = $("quote-done"), link = $("quote-link");
  const date = $("q-date");

  // Accra is on UTC all year, so the UTC date is today's date there.
  date.min = new Date().toISOString().slice(0, 10);

  // "Get a quote for Glow" picks that package in the form.
  document.querySelectorAll("[data-package]").forEach((a) =>
    a.addEventListener("click", () => { $("q-package").value = a.dataset.package; }));

  const problems = {
    name: "Add your name.",
    phone: "Add a WhatsApp number we can reply to.",
    date: "Pick a date from today onwards.",
    venue: "Add the venue or the area.",
    event_type: "Choose the event type.",
    guests: "Choose the number of guests.",
  };
  const valid = (el) =>
    el.name === "phone" ? el.value.replace(/\D/g, "").length >= 9
    : el.name === "date" ? el.value !== "" && el.value >= date.min
    : el.value.trim() !== "";

  form.addEventListener("input", (e) => {
    if (e.target.getAttribute("aria-invalid") && valid(e.target)) e.target.removeAttribute("aria-invalid");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = [...form.elements].filter((el) => {
      if (!(el.name in problems)) return false;
      const ok = valid(el);
      ok ? el.removeAttribute("aria-invalid") : el.setAttribute("aria-invalid", "true");
      return !ok;
    });
    error.hidden = !bad.length;
    if (bad.length) {
      error.textContent = bad.map((el) => problems[el.name]).join(" ");
      bad[0].focus();
      return;
    }

    const d = Object.fromEntries(new FormData(form));
    const nice = new Date(d.date + "T00:00:00Z").toLocaleDateString("en-GB",
      { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    const text = [
      "Hello ShowMe Event Light Rentals, I want a quote.",
      `Name: ${d.name.trim()}`,
      `Event date: ${nice}`,
      `Venue: ${d.venue.trim()}`,
      `Event type: ${d.event_type}`,
      `Guests: ${d.guests}`,
      `Package: ${d.package}`,
    ].join("\n");
    const url = "https://wa.me/233542087876?text=" + encodeURIComponent(text);

    // keepalive lets the save finish even while the phone switches to WhatsApp.
    fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(d),
      keepalive: true,
    }).catch(() => {});

    link.href = url;
    done.hidden = false;
    // Must run inside the tap, or phones block it as a pop-up.
    const win = window.open(url, "_blank");
    if (win) win.opener = null;
  });
})();
