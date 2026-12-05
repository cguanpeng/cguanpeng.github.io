// Footer visit count (partials/footer.liquid), read from GoatCounter, which also does the counting
// (its script is in layouts/base.liquid; it skips localhost). Needs "Allow using the visitor counter"
// in the GoatCounter site settings; until then (or if it's down) the widget stays invisible.
// GoatCounter started counting at the site renewal in December 2026.
(() => {
  const box = document.querySelector("[data-visits]");
  if (!box) return;
  // TOTAL needs a start date: without one GoatCounter answers 0 (its default range left out the
  // site's first days). data-since comes from site.visits.since.
  fetch(`https://cguanpeng.goatcounter.com/counter/TOTAL.json?start=${box.dataset.since}`)
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(({ count }) => {
      const n = Number(String(count).replace(/\D/g, "")); // GoatCounter sends a formatted string
      if (!Number.isFinite(n)) return;
      // The counter text is English on every page (site.visits).
      const template = n === 1 ? box.dataset.one : box.dataset.other;
      box.querySelector("[data-visits-text]").textContent = template.replace("{n}", n.toLocaleString("en"));
      box.style.visibility = "visible"; // its space is reserved, so nothing moves
    })
    .catch(() => {});
})();
