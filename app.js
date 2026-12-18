// ShowMe Event Light Rentals · scroll reveals + floating WhatsApp button. No dependencies.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  if (saveData) root.classList.add("calm");

  // Reveal on scroll (IntersectionObserver, no scroll listeners)
  const reveals = document.querySelectorAll(".reveal");
  if (reduce || saveData || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  // Hide the floating WhatsApp button while the hero or the final CTA is on screen
  // (those already show a big WhatsApp button, so two would compete).
  const float = document.querySelector(".wa-float");
  const watch = [document.querySelector(".hero-frame"), document.querySelector(".final-card")].filter(Boolean);
  if (float && watch.length && "IntersectionObserver" in window) {
    const visible = new Set();
    const fio = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      float.classList.toggle("is-hidden", visible.size > 0);
    }, { threshold: 0.35 });
    watch.forEach((el) => fio.observe(el));
  }
})();

// Scroll light choreography: beam rig, DMX cue fader, spotlights.
// Decorative only (aria-hidden), off under reduced motion / data saver.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);

  // Spotlights: headline, gear head, rates, Rig panel, events feature, CTA.
  const targets = document.querySelectorAll(
    ".hero-copy, #gear .section-head, #rates .price-rows, .article-panel, .event-feature, .final-card, .contact-card"
  );
  targets.forEach((el) => {
    el.classList.add("spot-target");
    const beam = document.createElement("span");
    beam.className = "spot-beam";
    beam.setAttribute("aria-hidden", "true");
    el.prepend(beam);
  });
  document.querySelectorAll(".price-row").forEach((row, i) => row.style.setProperty("--r", i % 6));
  if (reduce || saveData || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("lit"));
    return;
  }
  const spotIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle("lit", e.isIntersecting));
  }, { threshold: 0.18, rootMargin: "-8% 0px -12% 0px" });
  targets.forEach((el) => spotIO.observe(el));

  // Beam rig + cue fader
  const rig = document.createElement("div");
  rig.className = "beam-rig";
  rig.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 5; i++) {
    const f = document.createElement("span");
    f.className = "beam-fixture";
    rig.append(f);
  }
  document.body.append(rig);
  const fixtures = [...rig.children];

  const fader = document.createElement("div");
  fader.className = "cue-fader";
  fader.setAttribute("aria-hidden", "true");
  fader.innerHTML = '<span class="cue-label">CUE 01</span><span class="cue-track"><span class="cue-fill"></span></span><span>DMX</span>';
  document.body.append(fader);
  const cueLabel = fader.querySelector(".cue-label");
  const sections = [...document.querySelectorAll("main > section, main > .block")];

  let ticking = false, lastY = scrollY;
  const update = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    root.style.setProperty("--scroll", p.toFixed(4));
    // Cue number follows the section crossing mid-viewport.
    let cue = 1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.5) cue = i + 1; });
    // Beams pop on sequentially by cue, off again scrolling back up.
    const litCount = Math.min(fixtures.length, Math.max(2, Math.ceil(cue / Math.max(1, sections.length) * fixtures.length) + 1));
    fixtures.forEach((f, i) => f.classList.toggle("on", i < litCount));
    // Cones sway a few degrees with scroll direction, then settle.
    const dir = Math.sign(scrollY - lastY);
    root.style.setProperty("--beam-angle", (dir * 5) + "deg");
    lastY = scrollY;
    cueLabel.textContent = "CUE " + String(cue).padStart(2, "0");
  };
  addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  addEventListener("resize", update, { passive: true });
  update();
  setInterval(() => root.style.setProperty("--beam-angle", "0deg"), 900);
})();

/* Haptics (Joshua Dec 18): short pulses only, user-gesture first.
   iOS Safari does not support navigator.vibrate, so iPhone gets no buzz;
   Android Chrome does. Reduced motion / data saver disables it. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData || !("vibrate" in navigator)) return;
  let interacted = false, lastPulse = 0;
  const pulse = (ms) => {
    const now = Date.now();
    if (!interacted || now - lastPulse < 600) return;
    lastPulse = now;
    try { navigator.vibrate(ms); } catch (e) {}
  };
  addEventListener("pointerdown", (e) => {
    interacted = true;
    if (e.target.closest("a.btn, .btn-wa, button, summary")) pulse(12);
  }, { passive: true });
  const milestones = [0.25, 0.5, 0.75, 0.98];
  const hit = new Set();
  let ticking = false;
  addEventListener("scroll", () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (max <= 0) return;
      const p = scrollY / max;
      milestones.forEach((m) => {
        if (p >= m && !hit.has(m)) { hit.add(m); pulse(8); }
        if (p < m - 0.05) hit.delete(m);
      });
    });
  }, { passive: true });
})();
