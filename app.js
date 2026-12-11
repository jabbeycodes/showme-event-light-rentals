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
