// Back-to-top button (layouts/base.liquid): shown once the page is scrolled down about a screen.
// The scroll is smooth unless the visitor prefers reduced motion (html scroll-behavior in site.css).
(() => {
  const button = document.querySelector("[data-to-top]");
  if (!button) return;
  const update = () => (button.hidden = scrollY < innerHeight * 0.8);
  addEventListener("scroll", update, { passive: true });
  update();
  button.addEventListener("click", () => {
    scrollTo({ top: 0 });
    button.blur();
  });
})();
