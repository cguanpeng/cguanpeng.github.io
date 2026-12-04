// Visit counter shown in the footer (partials/footer.liquid). Every page view on cguanpeng.com adds one;
// the count started at the site renewal in December 2026. Anywhere else (npm run dev) it only reads.
// Service: Abacus (https://abacus.jasoncameron.dev), a free counter API with no account; the key is
// created by the first hit. Press kit pages load this too, so their views count without a widget.
(() => {
  const COUNTER = "https://abacus.jasoncameron.dev";
  const KEY = "uc-site-visits-2612/all";
  const live = /(^|\.)cguanpeng\.com$/.test(location.hostname);
  const box = document.querySelector("[data-visits]");

  fetch(`${COUNTER}/${live ? "hit" : "get"}/${KEY}`)
    .then((r) => (r.ok ? r.json() : r.status === 404 ? { value: 0 } : Promise.reject(r.status)))
    .then(({ value }) => {
      if (!box) return;
      box.querySelector("[data-visits-count]").textContent = Number(value).toLocaleString(document.documentElement.lang);
      box.style.visibility = "visible"; // the widget keeps its space while loading, so nothing jumps
    })
    .catch(() => {}); // counter unreachable: the widget just stays invisible
})();
